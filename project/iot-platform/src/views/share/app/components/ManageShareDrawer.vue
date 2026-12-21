<script setup>
import { ref, watch, computed } from 'vue'
import { App } from 'antdv-next'
import DirectShareConfig from './manageShare/DirectShareConfig.vue'
import ExistDistributionList from './manageShare/ExistDistributionList.vue'
import BatchSummary from './manageShare/BatchSummary.vue'
import AddDeviceShareButton from './manageShare/AddDeviceShareButton.vue'
import {
  getShareAppDetail,
  exportAvailableDevice,
  addDeviceShare,
} from '@/api/share/app.js'
import { saveAs } from '@/utils/download'
import { useAppStore } from '@/stores/app.js'

const props = defineProps({
  row: { type: Object, default: null },
  titlePrefix: { type: String, default: '管理分润' },
  showDistributionType: { type: Boolean, default: false },
  // 平台代企业操作：本次操作归属企业（App分润=App企业；分润再分配=获利企业）
  companyId: { type: String, default: '' },
  companyName: { type: String, default: '' },
  // 首行归属企业标签文案
  companyLabel: { type: String, default: 'App 企业' },
})

const visible = defineModel({ type: Boolean, default: false })
const emit = defineEmits(['refresh'])

const { message } = App.useApp()
const appStore = useAppStore()
const isPlatform = computed(() => appStore.isPlatform)

const batchId = computed(() => props.row?.id || '')

// 本次操作归属企业：优先使用外部传入（App分润传分出企业、再分润传获利企业）
const scopeCompanyId = computed(() => props.companyId || '')
const scopeCompanyName = computed(() => props.companyName || props.row?.fromCompanyName || props.row?.fromCompanyId || '')

// ── 详情 ──
const detail = ref(null)
const detailLoading = ref(false)

const drawerTitle = computed(() => {
  const name = detail.value?.productName || ''
  return name ? `${props.titlePrefix} - ${name}` : props.titlePrefix
})

async function loadDetail() {
  if (!batchId.value) return
  detailLoading.value = true
  try {
    const res = await getShareAppDetail(batchId.value)
    if (res.code === 0) detail.value = res.data || {}
  } finally { detailLoading.value = false }
}

// ── 分销分润 ──
const availableDeviceCount = computed(() => detail.value?.availableDeviceCount ?? 0)
const noAvailableDevice = computed(() => availableDeviceCount.value <= 0)

const downloading = ref(false)

async function handleDownloadDevice() {
  if (!batchId.value) return
  downloading.value = true
  try {
    const res = await exportAvailableDevice(batchId.value)
    saveAs(res)
  } catch (e) {
    message.error('下载失败')
    console.error('下载可分配设备失败:', e)
  } finally {
    downloading.value = false
  }
}

// ── 子组件变更回调 ──
const existListRef = ref(null)

function handleChildChanged() {
  loadDetail()
  existListRef.value?.loadList()
  emit('refresh')
}

function handleExistDeleted({ id }) {
  handleChildChanged()
}

function handleExistRateUpdated({ id, shareRate }) {
  // rate updated via modal, refresh lists
}

// 分销分润 Modal 提交
// deviceSharingSubmitting：请求进行中标志，回传给 AddDeviceShareButton 禁用按钮，
// 防止快速连点造成重复提交（后端另有企业级 Redis 互斥锁兜底）
const deviceSharingSubmitting = ref(false)

async function handleDeviceShareSubmit(data) {
  if (deviceSharingSubmitting.value) return
  deviceSharingSubmitting.value = true
  try {
    const apiData = {
      deviceShareConfig: {
        shareDeviceType: data.shareDeviceType,
        companyId: data.companyId,
        companyType: data.companyType,
        shareRate: data.shareRate,
        serviceRates: data.serviceRates,
        deviceFile: data.deviceFile,
        distributionId: data.distributionId,
        distributionNo: data.distributionNo,
      },
      batchId: batchId.value,
    }
    const res = await addDeviceShare(apiData)
    if (res.code === 0) {
      message.success('添加成功')
      handleChildChanged()
    }
  } catch {
    // error handled by interceptor
  } finally {
    deviceSharingSubmitting.value = false
  }
}

watch(visible, (val) => {
  if (val && batchId.value) {
    detail.value = {}
    loadDetail()
  }
})
</script>

<template>
  <a-drawer v-model:open="visible" :title="drawerTitle" :size="'60%'" destroy-on-hidden>
    <a-spin :spinning="detailLoading">
      <!-- 归属企业（平台代企业操作） -->
      <div v-if="isPlatform" class="mb-16">
        <div class="font-600">{{ companyLabel }}</div>
        <div class="text-14 color-#333">{{ scopeCompanyName || '—' }}</div>
        <div class="text-12 color-#999">{{ scopeCompanyId }}</div>
      </div>
      <BatchSummary :data="detail" :loading="detailLoading" />

      <!-- 直接分润 -->
      <DirectShareConfig :batch-id="batchId" :company-id="scopeCompanyId" @changed="handleChildChanged" />

      <a-divider />

      <!-- 分销分润 -->
      <h4 class="mb-12 font-600">分销分润</h4>
      <a-alert type="info" :closable="false" class="mb-16"
        title="支持分润企业再对下级分润。可指定设备或按《设备分销》关系选择。" />
      <!-- 已配置分润 -->
      <ExistDistributionList ref="existListRef" :batch-id="batchId" :company-id="scopeCompanyId"
        @deleted="handleExistDeleted" @rate-updated="handleExistRateUpdated" />

      <AddDeviceShareButton
        :batch-id="batchId"
        :company-id="scopeCompanyId"
        :available-device-count="availableDeviceCount"
        :disabled="noAvailableDevice"
        :loading="deviceSharingSubmitting"
        :show-distribution-type="showDistributionType"
        @submit="handleDeviceShareSubmit"
      />
    </a-spin>
  </a-drawer>
</template>

<style scoped></style>

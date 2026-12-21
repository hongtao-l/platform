<script setup>
import { ref, watch, computed } from 'vue'
import { App } from 'antdv-next'
import DirectShareConfig from './manageShare/DirectShareConfig.vue'
import ExistDistributionList from './manageShare/ExistDistributionList.vue'
import BatchSummary from './manageShare/BatchSummary.vue'
import ProductDeviceTable from './manageShare/ProductDeviceTable.vue'
import AddDeviceShareButton from './manageShare/AddDeviceShareButton.vue'
import {
  getShareAppDetail,
  addDeviceShare,
} from '@/api/share/app.js'

const props = defineProps({
  row: { type: Object, default: null },
  deviceSource: { type: Number, default: 1 },
  deviceScope: { type: Number, default: 1 },
  showDistributionType: { type: Boolean, default: false },
  // 平台代企业操作：所属 App 企业（分出方），用于关联企业、产品数据源
  companyId: { type: String, default: '' },
})

const visible = defineModel({ type: Boolean, default: false })
const emit = defineEmits(['refresh'])

const { message } = App.useApp()

const batchId = computed(() => props.row?.id || '')

// 多产品时从 batches 中提取所有批次ID
const batchIds = computed(() => {
  const batches = props.row?.batches
  if (batches && batches.length > 0) {
    return batches.map(b => b.id)
  }
  return batchId.value ? [batchId.value] : []
})

// 多产品：productDeviceList 有多条记录
const isMultiProduct = computed(() => {
  const list = props.row?.productDeviceList
  return list && list.length > 1
})

// ── 详情 ──
const detail = ref(null)
const detailLoading = ref(false)

const drawerTitle = computed(() => {
  if (isMultiProduct.value) {
    return '管理分润（多产品）'
  }
  const name = detail.value?.productName || ''
  return name ? `管理分润 - ${name}` : '管理分润'
})

async function loadDetail() {
  // 多产品时，从 row.productDeviceList 直接构建展示数据
  if (isMultiProduct.value && props.row?.productDeviceList) {
    detail.value = {
      ...props.row,
      productDeviceList: props.row.productDeviceList,
    }
    return
  }
  if (!batchId.value) return
  detailLoading.value = true
  try {
    const res = await getShareAppDetail(batchId.value)
    if (res.code === 0) detail.value = res.data || {}
  } finally { detailLoading.value = false }
}

// ── 分销分润 ──
const availableDeviceCount = computed(() => {
  if (isMultiProduct.value) {
    const list = props.row?.productDeviceList || []
    return list.reduce((sum, p) => sum + (p.licenseCount || 0), 0)
  }
  return detail.value?.availableDeviceCount ?? 0
})
const noAvailableDevice = computed(() => availableDeviceCount.value <= 0)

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
    }
    if (batchIds.value.length > 0) {
      apiData.batchIds = batchIds.value
    } else {
      apiData.batchId = batchId.value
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
      <BatchSummary v-if="!isMultiProduct" :data="detail" :loading="detailLoading" />
      <ProductDeviceTable v-else :data="detail" :loading="detailLoading" :multi-product="isMultiProduct" />

      <!-- 直接分润 -->
      <DirectShareConfig :batch-id="batchId" :batch-ids="batchIds" :company-id="row?.fromCompanyId || companyId"
        @changed="handleChildChanged" />

      <a-divider />

      <!-- 分销分润 -->
      <h4 class="mb-12 font-600">分销分润</h4>
      <a-alert type="info" :closable="false" class="mb-16"
        title="支持分润企业再对下级分润。可指定设备或按《设备分销》关系选择。" />
      <!-- 已配置分润 -->
      <ExistDistributionList ref="existListRef" :batch-id="batchId" :batch-ids="batchIds"
        :company-id="row?.fromCompanyId || companyId" @deleted="handleExistDeleted" @rate-updated="handleExistRateUpdated" />

      <AddDeviceShareButton
        :batch-id="batchId"
        :batch-ids="batchIds"
        :available-device-count="availableDeviceCount"
        :disabled="noAvailableDevice"
        :loading="deviceSharingSubmitting"
        :show-distribution-type="showDistributionType"
        :company-id="row?.fromCompanyId || companyId"
        @submit="handleDeviceShareSubmit"
      />
    </a-spin>
  </a-drawer>
</template>

<style scoped></style>

<template>
  <a-drawer
    v-model:open="visible"
    :title="`操作明细 — ${drawerDate} ${operationTypeLabel(operationType)}`"
    :size="'60%'"
    destroy-on-hidden
    @close="handleClose"
  >
    <a-table :data-source="detailData" :columns="columns" bordered :loading="detailLoading"
      :locale="{ emptyText: '暂无明细数据' }" :scroll="{ x: 1000 }"
      :pagination="tablePagination" @change="handleDetailPageChange">
      <template #bodyCell="{ column, record }">
        <!-- License -->
        <template v-if="column.key === 'license'">
          <div class="double-row-cell">
            <a-button type="link" size="small" class="link-btn" @click="openLicenseDetail(record.license)">
              <template #icon><SettingOutlined /></template>{{ record.license }}
            </a-button>
            <span v-if="record.businessType === 2 && record.iccid" class="sub-text mono-text">{{ record.iccid }}</span>
          </div>
        </template>

        <!-- 操作类型 -->
        <template v-else-if="column.key === 'businessType'">
          <a-tag :color="operationTypeTag(record.businessType)">{{ operationTypeLabel(record.businessType) }}</a-tag>
        </template>

        <!-- 产品信息 -->
        <template v-else-if="column.key === 'product'">
          <div class="double-row-cell">
            <div class="main-text">{{ record.productName || '-' }}</div>
            <div class="sub-text">{{ record.productId || '-' }}</div>
          </div>
        </template>

        <!-- 产测账号 -->
        <template v-else-if="column.key === 'testAccount'">
          {{ record.testAccount || '-' }}
        </template>

        <!-- 所属企业 -->
        <template v-else-if="column.key === 'company'">
          <div class="double-row-cell">
            <div class="main-text">{{ record.companyName || '-' }}</div>
            <div class="sub-text">{{ record.companyId || '-' }}</div>
          </div>
        </template>

        <!-- 操作状态 -->
        <template v-else-if="column.key === 'status'">
          <a-tag v-if="record.status === 1" color="processing">处理中</a-tag>
          <a-tag v-else-if="record.status === 2" color="error">失败</a-tag>
          <a-tag v-else-if="record.status === 3" color="success">成功</a-tag>
        </template>

        <!-- 操作时间 -->
        <template v-else-if="column.key === 'createdAt'">
          <span v-if="record.createdAt" class="text-13">{{ dayjs.unix(record.createdAt).format('YYYY-MM-DD HH:mm:ss') }}</span>
          <span v-else class="color-#909399">—</span>
        </template>
      </template>
    </a-table>

    <template #footer>
      <div class="flex justify-end gap-8">
        <a-button :loading="exportLoading" @click="handleExport">
          <template #icon><DownloadOutlined /></template>
          导出
        </a-button>
      </div>
    </template>
  </a-drawer>
</template>

<script setup>
import { ref, watch, computed } from 'vue'
import { useRouter } from 'vue-router'
import { App } from 'antdv-next'
import { DownloadOutlined, SettingOutlined } from '@antdv-next/icons'
import dayjs from 'dayjs'
import { useAppStore } from '@/stores/app.js'
import { getProdTestResetDailyDetail, exportProdTestResetDailyDetail } from '@/api/production/prodTestAfterSales.js'
import { operationTypeLabel, operationTypeTag } from '../constants'

const { message } = App.useApp()
const router = useRouter()
const appStore = useAppStore()
const isPlatform = computed(() => appStore.isPlatform)

const props = defineProps({
  date: { type: String, default: '' },
  operationType: { type: Number, default: 0 },
  filters: { type: Object, default: () => ({}) },
})

const emit = defineEmits(['close'])

const visible = ref(false)
const detailData = ref([])
const detailTotal = ref(0)
const detailPage = ref(1)
const detailPageSize = ref(20)
const detailLoading = ref(false)
const exportLoading = ref(false)

const drawerDate = computed(() => props.date)

const columns = computed(() => {
  const cols = [
    { key: 'license', title: 'License', width: 200 },
    { key: 'businessType', title: '操作类型', width: 110 },
    { key: 'product', title: '产品信息', width: 180 },
    { key: 'testAccount', title: '产测账号', width: 140 },
  ]
  if (isPlatform.value) {
    cols.push({ key: 'company', title: '所属企业', width: 180 })
  }
  cols.push(
    { key: 'status', title: '操作状态', width: 100, align: 'center' },
    { key: 'createdAt', title: '操作时间', width: 170, align: 'center' },
  )
  return cols
})

watch(() => props.date, (val) => {
  if (val) {
    visible.value = true
    detailPage.value = 1
    fetchDetail()
  }
})

async function fetchDetail() {
  detailLoading.value = true
  try {
    const params = {
      date: props.date,
      ...props.filters,
      page: detailPage.value,
      pageSize: detailPageSize.value,
    }
    if (props.operationType) params.businessType = props.operationType
    const res = await getProdTestResetDailyDetail(params)
    if (res.code === 0) {
      detailData.value = res.data.list ?? []
      detailTotal.value = res.data.page?.totalCount ?? 0
    }
  } catch {
    message.error('加载明细失败')
  } finally {
    detailLoading.value = false
  }
}

// 分页变化回调（a-table @change 首参为 pager 对象）
function handleDetailPageChange(pager) {
  detailPage.value = pager.current
  detailPageSize.value = pager.pageSize
  fetchDetail()
}

// a-table 内置分页（纯配置，翻页事件走 @change）
const tablePagination = computed(() => ({
  current: detailPage.value,
  pageSize: detailPageSize.value,
  total: detailTotal.value,
  pageSizeOptions: ['20', '50', '100'],
  showSizeChanger: true,
  showTotal: (t) => `共${t}条记录`,
}))

async function handleExport() {
  exportLoading.value = true
  try {
    const params = { date: props.date, ...props.filters }
    if (props.operationType) params.businessType = props.operationType
    const res = await exportProdTestResetDailyDetail(params)
    if (res.code === 0 && res.data?.fileUrl) {
      window.open(res.data.fileUrl, '_blank')
      message.success('导出成功')
    } else {
      message.error('导出失败，请稍后重试')
    }
  } catch {
    message.error('导出失败，请稍后重试')
  } finally {
    exportLoading.value = false
  }
}

function openLicenseDetail(license) {
  const route = router.resolve({ path: '/production/license-query', query: { license } })
  window.open(route.href, '_blank')
}

function handleClose() {
  visible.value = false
  emit('close')
}
</script>

<style scoped>
.double-row-cell { display: flex; flex-direction: column; gap: 3px; }
.main-text { font-size: 14px; font-weight: 500; color: #303133; }
.sub-text { font-size: 12px; color: #909399; }
.mono-text { font-family: 'Courier New', monospace; }
.text-13 { font-size: 13px; }
.link-btn { padding: 0; height: auto; }
</style>

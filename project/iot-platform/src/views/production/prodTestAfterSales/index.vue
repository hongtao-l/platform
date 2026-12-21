<template>
  <hm-container>
    <a-alert
      title="温馨提示"
      type="info"
      :closable="true"
      show-icon
      class="mb-16"
      description="当前仅展示企业在平台产测工具对设备进行的置新、流量置空操作数据"
    />

    <a-card hoverable>
      <SearchForm @search="handleSearch" />

      <div class="toolbar">
        <a-segmented v-model:value="viewMode" :options="viewOptions" />
        <a-button v-hasPermi="'production:prodTestAfterSales:export'" :loading="exportLoading" @click="handleExport">
          <template #icon><DownloadOutlined /></template>
          导出
        </a-button>
      </div>

      <div v-if="loadError" class="empty-state">
        <p class="empty-text">加载失败，请重试</p>
        <a-button type="primary" class="mt-12" @click="fetchData">
          <template #icon><ReloadOutlined /></template>
          重新加载
        </a-button>
      </div>

      <template v-else>
        <div class="total-info">共 <strong>{{ total }}</strong> {{ totalUnit }}</div>
        <a-table :data-source="tableData" :columns="columns" bordered :loading="loading"
          :locale="{ emptyText: emptyDescription }" :scroll="{ x: 1000 }"
          :pagination="tablePagination" @change="handlePageChange">
          <template #bodyCell="{ column, record }">
            <!-- 列表视图：License -->
            <template v-if="column.key === 'license'">
              <div class="double-row-cell">
                <a-button type="link" size="small" class="link-btn" @click="openLicenseDetail(record.license)">
                  <template #icon><SettingOutlined /></template>{{ record.license }}
                </a-button>
                <span v-if="record.businessType === 2 && record.iccid" class="sub-text mono-text">{{ record.iccid }}</span>
              </div>
            </template>

            <!-- 操作类型 -->
            <template v-else-if="column.key === 'businessType' || column.key === 'operationType'">
              <a-tag :color="operationTypeTag(record[column.key])">{{ operationTypeLabel(record[column.key]) }}</a-tag>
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

            <!-- 汇总视图：设备总数 -->
            <template v-else-if="column.key === 'totalCount'">
              {{ record.totalCount }}
            </template>

            <!-- 汇总视图：操作日期 -->
            <template v-else-if="column.key === 'operationDate'">
              <div class="double-row-cell">
                <!-- 当地日期 = UTC日期 + 8小时 -->
                <div class="main-text">{{ utcToLocalDate(record.operationDate) }}</div>
                <div class="sub-text">UTC {{ record.operationDate }}</div>
              </div>
            </template>

            <!-- 汇总视图：查看设备 -->
            <template v-else-if="column.key === 'action'">
              <a-button type="link" size="small" @click="openDetailDrawer(record)"><template #icon><EyeOutlined /></template>查看设备</a-button>
            </template>
          </template>
        </a-table>
      </template>
    </a-card>

    <DailyDetailDrawer
      ref="detailDrawerRef"
      :date="detailDate"
      :operation-type="detailOperationType"
      :filters="searchParams"
      @close="detailDate = ''; detailOperationType = 0"
    />
  </hm-container>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import { App } from 'antdv-next'
import { ReloadOutlined, DownloadOutlined, EyeOutlined, SettingOutlined } from '@antdv-next/icons'
import dayjs from 'dayjs'
import { useAppStore } from '@/stores/app.js'
import {
  getProdTestResetRecordList,
  getProdTestResetDailySummary,
  exportProdTestResetRecordList,
  exportProdTestResetDailySummary,
} from '@/api/production/prodTestAfterSales.js'
import SearchForm from './components/SearchForm.vue'
import DailyDetailDrawer from './components/DailyDetailDrawer.vue'
import hmContainer from '@/layouts/hmContainer.vue'
import { operationTypeLabel, operationTypeTag } from './constants'

const { message } = App.useApp()
const router = useRouter()
const appStore = useAppStore()
const isPlatform = computed(() => appStore.isPlatform)

const viewOptions = [
  { label: '按天汇总', value: 'summary' },
  { label: '列表视图', value: 'list' },
]
const viewMode = ref('summary')

const tableData = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(20)
const loading = ref(false)
const loadError = ref(false)
const exportLoading = ref(false)
const searchParams = ref({})
const hasSearched = ref(false)

const detailDate = ref('')
const detailOperationType = ref(0)
const detailDrawerRef = ref(null)

const totalUnit = computed(() => (viewMode.value === 'list' ? '条记录' : '天'))

const emptyDescription = computed(() => {
  return hasSearched.value ? '暂无符合条件的数据' : '暂无数据'
})

const columns = computed(() => {
  if (viewMode.value === 'list') {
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
  }
  const cols = [
    { key: 'totalCount', title: '设备总数', width: 100, align: 'center' },
    { key: 'operationType', title: '操作类型', width: 130 },
    { key: 'operationDate', title: '操作日期', width: 160, align: 'center' },
  ]
  if (isPlatform.value) {
    cols.splice(1, 0, { key: 'company', title: '所属企业', width: 180 })
  }
  cols.push({ key: 'action', title: '操作', width: 100, align: 'center' })
  return cols
})

// UTC 日期字符串(YYYY-MM-DD) → 当地日期(+8)，如 "2026-08-04" → "2026-08-04"（东八区）
function utcToLocalDate(utcDate) {
  if (!utcDate) return '-'
  return dayjs(utcDate + 'T00:00:00Z').add(8, 'hour').format('YYYY-MM-DD')
}

fetchData()

// 视图切换时重新请求
watch(viewMode, () => {
  page.value = 1
  fetchData()
})

async function fetchData() {
  loading.value = true
  loadError.value = false
  try {
    const params = { ...searchParams.value, page: page.value, pageSize: pageSize.value }
    const api = viewMode.value === 'list' ? getProdTestResetRecordList : getProdTestResetDailySummary
    const res = await api(params)
    if (res.code === 0) {
      tableData.value = res.data.list ?? []
      total.value = res.data.page?.totalCount ?? 0
    } else {
      if (hasSearched.value) { message.error('查询失败，请重试') } else { loadError.value = true }
    }
  } catch (e) {
    if (hasSearched.value) { message.error('查询失败，请重试') } else { loadError.value = true }
  } finally {
    loading.value = false
  }
}

// 分页变化回调（a-table @change 首参为 pager 对象）
function handlePageChange(pager) {
  page.value = pager.current
  pageSize.value = pager.pageSize
  fetchData()
}

// a-table 内置分页（纯配置，翻页事件走 @change）
const tablePagination = computed(() => ({
  current: page.value,
  pageSize: pageSize.value,
  total: total.value,
  pageSizeOptions: ['20', '50', '100'],
  showSizeChanger: true,
  showTotal: (t) => `共${t}条记录`,
}))

function handleSearch(params) {
  page.value = 1
  searchParams.value = params
  hasSearched.value = true
  fetchData()
}

function openLicenseDetail(license) {
  const route = router.resolve({ path: '/production/license-query', query: { license } })
  window.open(route.href, '_blank')
}

function openDetailDrawer(row) {
  detailDate.value = row.operationDate
  detailOperationType.value = row.operationType || 0
}

async function handleExport() {
  exportLoading.value = true
  try {
    const api = viewMode.value === 'list' ? exportProdTestResetRecordList : exportProdTestResetDailySummary
    const res = await api({ ...searchParams.value })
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
</script>

<style scoped>
.toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 16px;
  margin-bottom: 8px;
}

.total-info {
  padding: 4px 0 8px;
  font-size: 14px;
  color: #606266;
}
.total-info strong { color: #303133; }

.double-row-cell { display: flex; flex-direction: column; gap: 3px; }
.main-text { font-size: 14px; font-weight: 500; color: #303133; }
.sub-text { font-size: 12px; color: #909399; }
.mono-text { font-family: 'Courier New', monospace; }
.text-13 { font-size: 13px; }
.link-btn { padding: 0; height: auto; }

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 60px 0;
}
.empty-text { font-size: 15px; color: #909399; margin-bottom: 6px; }
</style>

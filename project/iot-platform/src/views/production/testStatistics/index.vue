<template>
  <hm-container>
    <a-alert
      type="info"
      :closable="true"
      show-icon
      class="mb-16"
      title="当前仅展示企业在平台产测工具上产生的产测生产数据；未使用平台产测工具的工单不产生统计数据"
    />

    <a-card hoverable>
      <SearchForm @search="handleSearch" />

      <div class="toolbar">
        <a-button v-hasPermi="'production:testStatistics:export'" :loading="exportLoading" @click="handleExport">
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
        <div class="total-info">共 <strong>{{ total }}</strong> 条记录</div>
        <a-table
          :data-source="tableData"
          :columns="columns"
          bordered
          :loading="loading"
          :locale="{ emptyText: emptyDescription }"
          :scroll="{ x: scrollX }"
          :pagination="tablePagination"
          @change="handlePageChange"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'testAccount'">
              <div class="double-row-cell">
                <div class="main-text">{{ record.testAccount || '-' }}</div>
                <div class="sub-text">{{ record.groupName || '-' }}</div>
              </div>
            </template>

            <template v-else-if="column.key === 'date'">
              {{ record.date || '-' }}
            </template>

            <template v-else-if="column.key === 'testDeviceCount'">
              <div class="double-row-cell">
                <div class="main-text">{{ record.testDeviceCount || 0 }}</div>
                <div class="sub-text">{{ testTimesText(record.testCount) }}</div>
              </div>
            </template>

            <template v-else-if="column.key === 'passDeviceCount'">
              <div class="double-row-cell">
                <div class="main-text">{{ record.passDeviceCount || 0 }}</div>
                <div class="sub-text">{{ passTimesText(record.passCount) }}</div>
              </div>
            </template>

            <template v-else-if="column.key === 'failDeviceCount'">
              <div class="double-row-cell">
                <div class="main-text">{{ record.failDeviceCount || 0 }}</div>
                <div class="sub-text">{{ failTimesText(record.failCount) }}</div>
              </div>
            </template>

            <template v-else-if="column.key === 'company'">
              <div class="double-row-cell">
                <div class="main-text">{{ record.companyName || '-' }}</div>
                <div class="sub-text">{{ record.companyId || '-' }}</div>
              </div>
            </template>

            <template v-else-if="column.key === 'action'">
              <a-button type="link" size="small" class="link-btn" @click="openDetail(record)">
                <template #icon><EyeOutlined /></template>查看详情
              </a-button>
            </template>
          </template>
        </a-table>
      </template>
    </a-card>

    <LicenseDetailDrawer
      v-model:open="detailOpen"
      :uid="detailUid"
      :account="detailAccount"
      :date="detailDate"
    />
  </hm-container>
</template>

<script setup>
import { ref, computed } from 'vue'
import { App } from 'antdv-next'
import { DownloadOutlined, ReloadOutlined, EyeOutlined } from '@antdv-next/icons'
import { useAppStore } from '@/stores/app.js'
import {
  getProduceTestStatisticsList,
  exportProduceTestStatisticsList,
} from '@/api/production/testStatistics.js'
import SearchForm from './components/SearchForm.vue'
import LicenseDetailDrawer from './components/LicenseDetailDrawer.vue'
import hmContainer from '@/layouts/hmContainer.vue'
import {
  buildColumns,
  sumLeafWidth,
  testTimesText,
  passTimesText,
  failTimesText,
} from './helper.js'

const { message } = App.useApp()
const appStore = useAppStore()
const isPlatform = computed(() => appStore.isPlatform)

const tableData = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(20)
const loading = ref(false)
const loadError = ref(false)
const exportLoading = ref(false)
const searchParams = ref({})
const hasSearched = ref(false)

const detailOpen = ref(false)
const detailUid = ref('')
const detailAccount = ref('')
const detailDate = ref('')

const emptyDescription = computed(() => (hasSearched.value ? '暂无符合条件的数据' : '暂无数据'))

// 列定义（分组表头 + 双口径）见 ./helper.js；此处只按角色切换「所属企业」列
const columns = computed(() => buildColumns(isPlatform.value))

// 有 fixed 列时必须配 scroll.x（否则固定列错位）。
// 分组表头父列没有 width，必须递归到叶子列求和（helper.sumLeafWidth）
const scrollX = computed(() => sumLeafWidth(columns.value))

const tablePagination = computed(() => ({
  current: page.value,
  pageSize: pageSize.value,
  total: total.value,
  pageSizeOptions: ['20', '50', '100'],
  showSizeChanger: true,
  showTotal: (t) => `共${t}条记录`,
}))

fetchData()

async function fetchData() {
  loading.value = true
  loadError.value = false
  try {
    const params = { ...searchParams.value, page: page.value, pageSize: pageSize.value }
    const res = await getProduceTestStatisticsList(params)
    if (res.code === 0) {
      tableData.value = res.data.list ?? []
      total.value = res.data.page?.totalCount ?? 0
    } else {
      if (hasSearched.value) { message.error('查询失败，请重试') } else { loadError.value = true }
    }
  } catch {
    if (hasSearched.value) { message.error('查询失败，请重试') } else { loadError.value = true }
  } finally {
    loading.value = false
  }
}

function handlePageChange(pager) {
  page.value = pager.current
  pageSize.value = pager.pageSize
  fetchData()
}

function handleSearch(params) {
  page.value = 1
  searchParams.value = params
  hasSearched.value = true
  fetchData()
}

function openDetail(record) {
  detailUid.value = record.uid
  detailAccount.value = record.testAccount
  detailDate.value = record.date
  detailOpen.value = true
}

async function handleExport() {
  exportLoading.value = true
  try {
    // 导出沿用当前筛选条件，不带分页（RULE-010）
    const res = await exportProduceTestStatisticsList({ ...searchParams.value })
    if (res.code === 0 && res.data?.fileUrl) {
      window.open(res.data.fileUrl, '_blank')
      message.success('产测统计数据导出成功，请查看下载列表')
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
  justify-content: flex-end;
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
.link-btn { padding: 0; height: auto; }
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 60px 0;
}
.empty-text { font-size: 15px; color: #909399; margin-bottom: 6px; }
</style>

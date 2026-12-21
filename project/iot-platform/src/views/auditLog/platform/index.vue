<template>
  <hmContainer>
    <a-card>
    <a-tabs v-model:active-key="activeTab" @change="handleTabChange" :items="tabItems">
      <template #contentRender="{ item }">
        <!-- Tab 1: 平台日志 -->
        <template v-if="item.key === 'platform'">
          <a-card>
            <SearchVue
              :module-tree="moduleTree"
              @search="handlePlatformSearch"
              @reset="handlePlatformReset"
            />
          </a-card>
          <a-card class="mt-12">
            <a-table :data-source="platformList" :columns="platformColumns" bordered :loading="platformLoading"
              row-key="id" :scroll="{ x: 1170 }" :pagination="platformPagination"
              @change="handlePlatformTableChange">
              <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'createdAt'">
                  {{ formatTime(record.createdAt) }}
                </template>
                <template v-else-if="column.key === 'operator'">
                  <div class="font-bold">{{ record.operatorName }}</div>
                  <div class="text-gray-400" style="font-size: 12px">{{ record.operatorAccount }}</div>
                </template>
                <template v-else-if="column.key === 'opType'">
                  <a-tag :color="opTypeColorMap[getOpTypeTag(record.operationType)?.type || '']">
                    {{ getOpTypeLabel(record.operationType) }}
                  </a-tag>
                </template>
                <template v-else-if="column.key === 'target'">
                  <div class="font-bold">{{ record.targetName }}</div>
                  <div class="text-gray-400 font-mono" style="font-size: 12px">{{ record.targetId }}</div>
                </template>
                <template v-else-if="column.key === 'action'">
                  <a-button type="link" size="small" class="p-0" @click="showDetail(record.id)">
                    <template #icon><ProfileOutlined /></template>查看详情
                  </a-button>
                </template>
              </template>
            </a-table>
          </a-card>
        </template>

        <!-- Tab 2: 企业日志 -->
        <template v-else-if="item.key === 'company'">
          <a-card>
            <a-form :model="companySearchForm" layout="inline">
              <a-form-item>
                <companySelect v-model="companySearchForm.companyId" />
              </a-form-item>
              <a-form-item>
                <a-button type="primary" @click="handleCompanySearch">
                  <template #icon><SearchOutlined /></template>查询
                </a-button>
                <a-button class="ml-8" @click="handleCompanyReset">
                  <template #icon><ReloadOutlined /></template>重置
                </a-button>
              </a-form-item>
            </a-form>
          </a-card>
          <a-card class="mt-12">
            <a-table :data-source="companyList" :columns="companyColumns" bordered :loading="companyLoading"
              row-key="companyId" :scroll="{ x: 580 }" :pagination="companyPagination"
              @change="handleCompanyTableChange">
              <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'logCount'">
                  {{ record.logCount }}
                </template>
                <template v-else-if="column.key === 'action'">
                  <a-button type="link" size="small" class="p-0" @click="goCompanyDetail(record)">
                    <template #icon><EyeOutlined /></template>查看日志
                  </a-button>
                </template>
              </template>
            </a-table>
          </a-card>
        </template>
      </template>
    </a-tabs>
    </a-card>

    <OpLogDetailDrawer ref="detailDrawerRef" />
  </hmContainer>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import dayjs from 'dayjs'
import { SearchOutlined, ReloadOutlined, ProfileOutlined, EyeOutlined } from '@antdv-next/icons'
import companySelect from '@/components/searchSelect/companySelect.vue'
import SearchVue from './search.vue'
import OpLogDetailDrawer from '../components/OpLogDetailDrawer.vue'
import {
  getPlatformLogListAPI,
  getCompanySummaryAPI,
  getModuleTreeAPI,
} from '@/api/auditLog.js'
import { getOpTypeLabel, getOpTypeTag } from '@/utils/operationType.js'

const router = useRouter()
const activeTab = ref('platform')
const tabItems = [
  { key: 'platform', label: '平台日志' },
  { key: 'company', label: '企业日志' },
]
const moduleTree = ref([])
const detailDrawerRef = ref(null)

// --- 平台日志 ---
const platformList = ref([])
const platformPage = ref(1)
const platformPageSize = ref(10)
const platformTotal = ref(0)
const platformLoading = ref(false)
const platformSearchParams = ref({})

// a-table 内置分页（skill：pagination 只做配置，翻页走 a-table @change）
const platformPagination = computed(() => ({
  current: platformPage.value,
  pageSize: platformPageSize.value,
  total: platformTotal.value,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50', '100'],
  showTotal: (t) => `共 ${t} 条`,
}))

// 分页变化回调（skill：@change 首参为 pager 对象）
function handlePlatformTableChange(pager) {
  if (pager.current !== platformPage.value) platformPage.value = pager.current
  if (pager.pageSize !== platformPageSize.value) platformPageSize.value = pager.pageSize
  getPlatformList()
}

// --- 企业汇总 ---
const companyList = ref([])
const companyPage = ref(1)
const companyPageSize = ref(10)
const companyTotal = ref(0)
const companyLoading = ref(false)
const companySearchForm = reactive({
  companyId: '',
})

// a-table 内置分页（有 @change 排序回调驱动分页，此配置不带 onChange）
const companyPagination = computed(() => ({
  current: companyPage.value,
  pageSize: companyPageSize.value,
  total: companyTotal.value,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50', '100'],
  showTotal: (t) => `共 ${t} 条`,
}))
const companySortOrder = ref(undefined)

// el-tag type(warning/danger/success) → antd tag color
const opTypeColorMap = { warning: 'gold', danger: 'red', success: 'green', '': 'default' }

const platformColumns = [
  { title: '操作时间', key: 'createdAt', width: 170 },
  { title: '操作人', key: 'operator', width: 140 },
  { title: 'IP 地址', dataIndex: 'ipAddress', key: 'ipAddress', width: 130 },
  { title: '操作模块', dataIndex: 'modulePath', key: 'modulePath', width: 140 },
  { title: '操作类型', key: 'opType', width: 100 },
  { title: '操作对象', key: 'target', width: 180 },
  { title: '操作摘要', dataIndex: 'summary', key: 'summary', width: 200, ellipsis: true },
  { title: '操作', key: 'action', width: 90, fixed: 'right' },
]

const companyColumns = [
  { title: '企业名称', dataIndex: 'companyName', key: 'companyName', width: 200 },
  { title: '企业 ID', dataIndex: 'companyId', key: 'companyId', width: 160 },
  { title: '日志条数', key: 'logCount', width: 120, sorter: true },
  { title: '操作', key: 'action', width: 100, fixed: 'right' },
]

function formatTime(timestamp) {
  return timestamp ? dayjs.unix(timestamp).format('YYYY-MM-DD HH:mm:ss') : '-'
}

function showDetail(id) {
  detailDrawerRef.value.open(id)
}

// --- 初始化 ---
onMounted(async () => {
  try {
    const res = await getModuleTreeAPI()
    if (res.code === 0) moduleTree.value = res.data.tree
  } catch { /* 模块树加载失败不影响主功能 */ }
  getPlatformList()
})

function handleTabChange(name) {
  if (name === 'platform' && platformList.value.length === 0) {
    getPlatformList()
  } else if (name === 'company' && companyList.value.length === 0) {
    getCompanySummary()
  }
}

// --- 平台日志 ---
async function getPlatformList() {
  platformLoading.value = true
  try {
    const res = await getPlatformLogListAPI({
      ...platformSearchParams.value,
      page: platformPage.value,
      pageSize: platformPageSize.value,
    })
    if (res.code === 0) {
      platformList.value = res.data.list || []
      platformTotal.value = res.data.page?.totalCount || 0
    }
  } catch {
    /* handled by request interceptor */
  } finally {
    platformLoading.value = false
  }
}

function handlePlatformSearch(params) {
  platformSearchParams.value = params
  platformPage.value = 1
  getPlatformList()
}

function handlePlatformReset() {
  platformSearchParams.value = {}
  platformPage.value = 1
  getPlatformList()
}

// --- 企业汇总 ---
async function getCompanySummary() {
  companyLoading.value = true
  try {
    const params = {
      page: companyPage.value,
      pageSize: companyPageSize.value,
    }
    if (companySearchForm.companyId) {
      params.searchType = 'id'
      params.companyId = companySearchForm.companyId
    }
    if (companySortOrder.value) {
      params.order = companySortOrder.value
    }
    const res = await getCompanySummaryAPI(params)
    if (res.code === 0) {
      companyList.value = res.data.list || []
      companyTotal.value = res.data.page?.totalCount || 0
    }
  } catch {
    /* handled by request interceptor */
  } finally {
    companyLoading.value = false
  }
}

function handleCompanySearch() {
  companyPage.value = 1
  getCompanySummary()
}

function handleCompanyReset() {
  companySearchForm.companyId = ''
  companyPage.value = 1
  getCompanySummary()
}

// antd Table change 事件：分页 + sorter 变化 → 记录并刷新（仅排序时重置到第一页）
function handleCompanyTableChange(pagination, filters, sorter) {
  companyPage.value = pagination?.current || companyPage.value
  companyPageSize.value = pagination?.pageSize || companyPageSize.value
  if (sorter?.field) {
    companySortOrder.value = sorter?.order || undefined
    companyPage.value = 1
  }
  getCompanySummary()
}

function goCompanyDetail(row) {
  router.push({ path: `/audit-log/platform/company/${row.companyId}` })
}
</script>

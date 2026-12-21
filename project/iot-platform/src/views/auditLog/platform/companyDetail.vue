<template>
  <hmContainer hide-title>
    <a-card>
      <editHeader :title="pageTitle" />
    </a-card>

    <a-card class="mt-12">
      <SearchVue
        :module-tree="moduleTree"
        @search="handleSearch"
        @reset="handleReset"
      />
    </a-card>

    <a-card class="mt-12">
      <a-table :data-source="list" :columns="columns" bordered :loading="loading" row-key="id"
        :scroll="{ x: 1300 }" :pagination="tablePagination" @change="handleTableChange">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'createdAt'">
            {{ formatTime(record.createdAt) }}
          </template>
          <template v-else-if="column.key === 'operator'">
            <div class="font-bold">{{ record.operatorName }}</div>
            <div class="text-gray-400" style="font-size: 12px">{{ record.operatorAccount }}</div>
          </template>
          <template v-else-if="column.key === 'company'">
            <div class="font-bold">{{ record.companyName }}</div>
            <div class="text-gray-400 font-mono" style="font-size: 12px">{{ record.companyId }}</div>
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

    <OpLogDetailDrawer ref="detailDrawerRef" :show-company="true" />
  </hmContainer>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import dayjs from 'dayjs'
import { ProfileOutlined } from '@antdv-next/icons'
import editHeader from '@/components/editHeader/index.vue'
import SearchVue from './search.vue'
import OpLogDetailDrawer from '../components/OpLogDetailDrawer.vue'
import { getCompanyLogListAPI, getModuleTreeAPI } from '@/api/auditLog.js'
import { getCompanyDetailAPI } from '@/api/company.js'
import { getOpTypeLabel, getOpTypeTag } from '@/utils/operationType.js'

const route = useRoute()
const companyId = computed(() => route.params.companyId)
const companyName = ref('')

const pageTitle = computed(() => {
  return companyName.value ? `${companyName.value} 操作日志` : '企业日志明细'
})

const moduleTree = ref([])
const list = ref([])
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)
const loading = ref(false)
const searchParams = ref({})
const detailDrawerRef = ref(null)

// a-table 内置分页（skill：pagination 只做配置，翻页走 a-table @change）
const tablePagination = computed(() => ({
  current: page.value,
  pageSize: pageSize.value,
  total: total.value,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50', '100'],
  showTotal: (t) => `共 ${t} 条`,
}))

// 分页/排序变化回调（skill：@change 首参为 pager 对象）
function handleTableChange(pager) {
  if (pager.current !== page.value) page.value = pager.current
  if (pager.pageSize !== pageSize.value) pageSize.value = pager.pageSize
  getList()
}

// el-tag type(warning/danger/success) → antd tag color
const opTypeColorMap = { warning: 'gold', danger: 'red', success: 'green', '': 'default' }

const columns = [
  { title: '操作时间', key: 'createdAt', width: 170 },
  { title: '操作人', key: 'operator', width: 140 },
  { title: 'IP 地址', dataIndex: 'ipAddress', key: 'ipAddress', width: 130 },
  { title: '所属企业', key: 'company', width: 160 },
  { title: '操作模块', dataIndex: 'modulePath', key: 'modulePath', width: 140 },
  { title: '操作类型', key: 'opType', width: 100 },
  { title: '操作对象', key: 'target', width: 180 },
  { title: '操作摘要', dataIndex: 'summary', key: 'summary', width: 200, ellipsis: true },
  { title: '操作', key: 'action', width: 90, fixed: 'right' },
]

function formatTime(timestamp) {
  return timestamp ? dayjs.unix(timestamp).format('YYYY-MM-DD HH:mm:ss') : '-'
}

function showDetail(id) {
  detailDrawerRef.value.open(id)
}

async function fetchCompanyName() {
  try {
    const res = await getCompanyDetailAPI({ companyId: companyId.value })
    if (res.code === 0 && res.data) {
      companyName.value = res.data.name || ''
    }
  } catch { /* 企业详情查询失败不影响主功能 */ }
}

async function getList() {
  loading.value = true
  try {
    const res = await getCompanyLogListAPI({
      companyId: companyId.value,
      ...searchParams.value,
      page: page.value,
      pageSize: pageSize.value,
    })
    if (res.code === 0) {
      list.value = res.data.list || []
      total.value = res.data.page?.totalCount || 0
    }
  } catch {
    /* handled by request interceptor */
  } finally {
    loading.value = false
  }
}

function handleSearch(params) {
  searchParams.value = params
  page.value = 1
  getList()
}

function handleReset() {
  searchParams.value = {}
  page.value = 1
  getList()
}

onMounted(async () => {
  await fetchCompanyName()
  try {
    const res = await getModuleTreeAPI()
    if (res.code === 0) moduleTree.value = res.data.tree
  } catch { /* 模块树加载失败不影响主功能 */ }
  getList()
})
</script>

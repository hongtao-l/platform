<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { App } from 'antdv-next'
import { PlusOutlined, SearchOutlined, ReloadOutlined, EyeOutlined, SettingOutlined, EditOutlined, DeleteOutlined } from '@antdv-next/icons'
import {
  pageAlgorithm,
  deleteAlgorithm
} from '@/api/algorithm'
import AlgorithmDialog from './AlgorithmDialog.vue'
import ServiceBindDrawer from './ServiceBindDrawer.vue'
import EventBindDrawer from './EventBindDrawer.vue'

const { message, modal } = App.useApp()
const router = useRouter()

const algorithmTypeOptions = [
  { value: 0, label: '全部' },
  { value: 1, label: '设备端' },
  { value: 2, label: '平台' }
]

const columns = [
  { key: 'code', title: '算法ID（AIIOTTYPE）', width: 180 },
  { key: 'icon', title: '图标', width: 70, align: 'center' },
  { key: 'name', title: '算法名称', width: 160 },
  { key: 'type', title: '算法类型', width: 100, align: 'center' },
  { key: 'descr', title: '描述', width: 200, ellipsis: true },
  { key: 'capability', title: '关联能力', width: 100, align: 'center' },
  { key: 'event', title: '关联事件', width: 100, align: 'center' },
  { key: 'service', title: '关联服务', width: 100, align: 'center' },
  { key: 'action', title: '操作', width: 180, align: 'center', fixed: 'right' }
]

const loading = ref(false)
const tableData = ref([])

const searchForm = reactive({
  keyword: '',
  algorithmType: 0
})

const pagin = reactive({ page: 1, pageSize: 20, total: 0 })

// a-table 内置分页（skill：pagination 只做配置，翻页走 a-table @change）
const tablePagination = computed(() => ({
  current: pagin.page,
  pageSize: pagin.pageSize,
  total: pagin.total,
  showSizeChanger: true,
  showQuickJumper: true,
  showTotal: (t) => `共 ${t} 条`,
}))

const dialogVisible = ref(false)
const dialogMode = ref('add')
const dialogData = ref(null)

const serviceDrawerVisible = ref(false)
const serviceAiiotType = ref(null)

const eventDrawerVisible = ref(false)
const eventAiiotType = ref(null)

function isImageUrl(icon) {
  if (!icon) return false
  return /^https?:\/\//.test(icon) || /\.(png|jpe?g|gif|svg|webp)$/i.test(icon)
}

async function loadList() {
  loading.value = true
  try {
    const res = await pageAlgorithm({
      keyword: searchForm.keyword || undefined,
      algorithmType: searchForm.algorithmType || 0,
      page: pagin.page,
      pageSize: pagin.pageSize
    })
    if (res.code === 0) {
      tableData.value = res.data.list || []
      pagin.total = res.data.page?.totalCount || 0
    }
  } finally {
    loading.value = false
  }
}

function handleSearch() {
  pagin.page = 1
  loadList()
}

function handleReset() {
  searchForm.keyword = ''
  searchForm.algorithmType = 0
  handleSearch()
}

function handleAdd() {
  dialogMode.value = 'add'
  dialogData.value = null
  dialogVisible.value = true
}

function handleEdit(row) {
  dialogMode.value = 'edit'
  dialogData.value = row
  dialogVisible.value = true
}

function handleDelete(row) {
  modal.confirm({
    title: '删除确认',
    content: `确认删除算法「${row.AIIoTName || row.AIIoTType}」？\n\n删除后将同时清除该算法与所有服务、事件的关联关系。`,
    okText: '确认删除',
    okButtonProps: { danger: true },
    cancelText: '取消',
    onOk: async () => {
      const res = await deleteAlgorithm(row.id)
      if (res.code === 0) {
        message.success('已删除')
        loadList()
      }
    }
  })
}

function handleServiceBind(row) {
  serviceAiiotType.value = row.AIIoTType
  serviceDrawerVisible.value = true
}

function handleEventBind(row) {
  eventAiiotType.value = row.AIIoTType
  eventDrawerVisible.value = true
}

function goCapabilityDetail(aiiotType) {
  router.push(`/algorithm/capability/${aiiotType}`)
}

function handleTableChange(pager) {
  pagin.page = pager.current
  pagin.pageSize = pager.pageSize
  loadList()
}
function handleDialogSuccess() { dialogVisible.value = false; loadList() }
function handleServiceDrawerSuccess() { serviceDrawerVisible.value = false; loadList() }
function handleEventDrawerSuccess() { eventDrawerVisible.value = false; loadList() }

onMounted(() => { loadList() })
</script>

<template>
  <div class="algorithm-tab">
    <div class="search-bar">
      <div class="search-left">
        <a-input v-model:value="searchForm.keyword" placeholder="搜索 AIIoTType / 名称" allow-clear style="width: 240px" @press-enter="handleSearch">
          <template #prefix><SearchOutlined /></template>
        </a-input>
        <a-select v-model:value="searchForm.algorithmType" placeholder="算法类型" allow-clear style="width: 140px" :options="algorithmTypeOptions" />
        <a-button type="primary" @click="handleSearch"><template #icon><SearchOutlined /></template>查询</a-button>
        <a-button @click="handleReset"><template #icon><ReloadOutlined /></template>重置</a-button>
      </div>
      <div class="search-right">
        <a-button type="primary" @click="handleAdd">
          <template #icon><PlusOutlined /></template>
          添加算法
        </a-button>
      </div>
    </div>

    <a-table
      v-if="loading || tableData.length > 0"
      :data-source="tableData" :columns="columns" :loading="loading" bordered
      style="width: 100%" row-key="id" :scroll="{ x: 1000 }"
      :pagination="tablePagination" @change="handleTableChange">
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'code'">
          <a-tag color="default" class="code-tag">{{ record.AIIoTType }}</a-tag>
        </template>
        <template v-else-if="column.key === 'icon'">
          <img v-if="isImageUrl(record.icon)" :src="record.icon" class="algo-icon-img" />
          <span v-else class="algo-icon-emoji">{{ record.icon || '📦' }}</span>
        </template>
        <template v-else-if="column.key === 'name'">
          <span class="algo-name">{{ record.AIIoTName || '—' }}</span>
        </template>
        <template v-else-if="column.key === 'type'">
          <a-tag :color="record.algorithmType === 2 ? 'warning' : 'default'">{{ record.algorithmType === 2 ? '平台' : '设备端' }}</a-tag>
        </template>
        <template v-else-if="column.key === 'descr'">
          <span class="descr-text">{{ record.descr || '—' }}</span>
        </template>
        <template v-else-if="column.key === 'capability'">
          <a-button type="link" @click="goCapabilityDetail(record.AIIoTType)"><template #icon><EyeOutlined /></template>{{ record.capabilityCount || 0 }}</a-button>
        </template>
        <template v-else-if="column.key === 'event'">
          <template v-if="record.eventCount > 0">
            <a-tag color="success" style="cursor: pointer" @click="handleEventBind(record)">{{ record.eventCount }}</a-tag>
          </template>
          <a-button v-else type="link" @click="handleEventBind(record)"><template #icon><SettingOutlined /></template>配置</a-button>
        </template>
        <template v-else-if="column.key === 'service'">
          <template v-if="record.serviceIDs && record.serviceIDs.length > 0">
            <span class="svc-count-link" @click="handleServiceBind(record)">{{ record.serviceIDs.length }}</span>
          </template>
          <a-button v-else type="link" @click="handleServiceBind(record)"><template #icon><SettingOutlined /></template>配置</a-button>
        </template>
        <template v-else-if="column.key === 'action'">
          <a-button type="link" @click="handleEdit(record)"><template #icon><EditOutlined /></template>编辑</a-button>
          <a-divider type="vertical" />
          <a-button type="link" danger @click="handleDelete(record)"><template #icon><DeleteOutlined /></template>删除</a-button>
        </template>
      </template>
    </a-table>

    <a-empty
      v-if="!loading && tableData.length === 0"
      :description="searchForm.keyword || searchForm.algorithmType ? '未找到匹配的算法' : '暂无算法数据'">
      <a-button v-if="!searchForm.keyword && !searchForm.algorithmType" type="primary" @click="handleAdd"><template #icon><PlusOutlined /></template>添加算法</a-button>
    </a-empty>

    <AlgorithmDialog v-model="dialogVisible" :mode="dialogMode" :data="dialogData" @success="handleDialogSuccess" />
    <ServiceBindDrawer v-model="serviceDrawerVisible" :aiiotType="serviceAiiotType" @success="handleServiceDrawerSuccess" />
    <EventBindDrawer v-model="eventDrawerVisible" :aiiotType="eventAiiotType" @success="handleEventDrawerSuccess" />
  </div>
</template>

<style scoped>
.algorithm-tab { padding: 4px 0; }
.search-bar { display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; }
.search-left { display: flex; align-items: center; gap: 10px; }
.search-right { flex-shrink: 0; }
.code-tag { font-family: 'Menlo', 'Monaco', monospace; font-weight: 500; }
.algo-icon-img { width: 28px; height: 28px; object-fit: contain; border-radius: 4px; }
.algo-icon-emoji { font-size: 18px; }
.algo-name { font-weight: 600; color: #303133; }
.descr-text { font-size: 13px; color: #909399; }
.svc-count-link { color: #1677ff; cursor: pointer; text-decoration: underline; }
</style>

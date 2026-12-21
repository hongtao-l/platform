<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { App } from 'antdv-next'
import { PlusOutlined, SearchOutlined, ReloadOutlined, EditOutlined, DeleteOutlined } from '@antdv-next/icons'
import {
  pageEvent,
  deleteEvent
} from '@/api/algorithm'
import EventDialog from './EventDialog.vue'

const { message, modal } = App.useApp()

const loading = ref(false)
const tableData = ref([])

const searchForm = reactive({ keyword: '' })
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

const columns = [
  { key: 'code', title: '事件ID', width: 110 },
  { key: 'name', title: '事件名称', width: 160 },
  { key: 'descr', title: '描述', width: 220, ellipsis: true },
  { key: 'pushText', title: '推送文案', width: 240, ellipsis: true },
  { key: 'action', title: '操作', width: 140, align: 'center', fixed: 'right' }
]

const dialogVisible = ref(false)
const dialogMode = ref('add')
const dialogData = ref(null)

async function loadList() {
  loading.value = true
  try {
    const res = await pageEvent({ keyword: searchForm.keyword || undefined, page: pagin.page, pageSize: pagin.pageSize })
    if (res.code === 0) {
      tableData.value = res.data.list || []
      pagin.total = res.data.page?.totalCount || 0
    }
  } finally { loading.value = false }
}

function handleSearch() { pagin.page = 1; loadList() }
function handleReset() { searchForm.keyword = ''; handleSearch() }
function handleAdd() { dialogMode.value = 'add'; dialogData.value = null; dialogVisible.value = true }
function handleEdit(row) { dialogMode.value = 'edit'; dialogData.value = row; dialogVisible.value = true }

function handleDelete(row) {
  modal.confirm({
    title: '删除确认',
    content: `确认删除事件「${row.eventName || row.eventId}」？`,
    okText: '确认删除',
    okButtonProps: { danger: true },
    cancelText: '取消',
    onOk: async () => {
      const res = await deleteEvent(row.id)
      if (res.code === 0) { message.success('已删除'); loadList() }
    }
  })
}

function handleTableChange(pager) {
  pagin.page = pager.current
  pagin.pageSize = pager.pageSize
  loadList()
}

function handleDialogSuccess() { dialogVisible.value = false; loadList() }

onMounted(() => { loadList() })
</script>

<template>
  <div class="event-tab">
    <div class="search-bar">
      <div class="search-left">
        <a-input v-model:value="searchForm.keyword" placeholder="搜索 EventID / 名称" allow-clear style="width: 240px" @press-enter="handleSearch">
          <template #prefix><SearchOutlined /></template>
        </a-input>
        <a-button type="primary" @click="handleSearch"><template #icon><SearchOutlined /></template>查询</a-button>
        <a-button @click="handleReset"><template #icon><ReloadOutlined /></template>重置</a-button>
      </div>
      <div class="search-right">
        <a-button type="primary" @click="handleAdd">
          <template #icon><PlusOutlined /></template>
          添加事件
        </a-button>
      </div>
    </div>

    <a-table
      v-if="loading || tableData.length > 0"
      :data-source="tableData" :columns="columns" :loading="loading" bordered
      style="width: 100%" row-key="id" :scroll="{ x: 900 }"
      :pagination="tablePagination" @change="handleTableChange">
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'code'">
          <a-tag color="default" class="code-tag">{{ record.eventId }}</a-tag>
        </template>
        <template v-else-if="column.key === 'name'">
          <span class="event-name">{{ record.eventName || '—' }}</span>
        </template>
        <template v-else-if="column.key === 'descr'">
          <span class="remark-text">{{ record.descr || '—' }}</span>
        </template>
        <template v-else-if="column.key === 'pushText'">
          <span class="push-text">{{ record.pushText || '—' }}</span>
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
      :description="searchForm.keyword ? '未找到匹配的事件' : '暂无事件数据'">
      <a-button v-if="!searchForm.keyword" type="primary" @click="handleAdd"><template #icon><PlusOutlined /></template>添加事件</a-button>
    </a-empty>

    <EventDialog v-model="dialogVisible" :mode="dialogMode" :data="dialogData" @success="handleDialogSuccess" />
  </div>
</template>

<style scoped>
.event-tab { padding: 4px 0; }
.search-bar { display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; }
.search-left { display: flex; align-items: center; gap: 10px; }
.search-right { flex-shrink: 0; }
.code-tag { font-family: 'Menlo', 'Monaco', monospace; font-weight: 500; }
.event-name { font-weight: 600; color: #303133; }
.remark-text { font-size: 13px; color: #909399; }
.push-text { font-size: 13px; color: #909399; }
</style>

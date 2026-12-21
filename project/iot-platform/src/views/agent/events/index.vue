<template>
  <div class="trigger-event-page">
    <!-- Header -->
    <div class="flex items-center justify-between mb-16">
      <span class="text-16 font-600">触发事件管理</span>
    </div>

    <!-- 工具栏 -->
    <div class="toolbar">
      <a-input
        v-model:value="keyword"
        placeholder="搜索事件ID或事件名称"
        allow-clear
        style="width: 280px"
        @clear="handleSearch"
        @press-enter="handleSearch"
      >
        <template #prefix><SearchOutlined /></template>
      </a-input>
      <a-button type="primary" style="margin-left: 12px" @click="handleSearch"><template #icon><SearchOutlined /></template>搜索</a-button>
      <div style="flex: 1" />
      <a-button v-hasPermi="'agent:events:add'" type="primary" @click="showAddDialog"><template #icon><PlusOutlined /></template>添加事件</a-button>
    </div>

    <!-- 表格 -->
    <a-table
      :data-source="tableData"
      :loading="loading"
      :columns="columns"
      row-key="eventId"
      bordered
      :pagination="tablePagination"
      @change="handleTableChange"
      style="margin-top: 16px"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'eventId'">
          <a-tag color="default">{{ record.eventId }}</a-tag>
        </template>
        <template v-else-if="column.key === 'appliedAgentCount'">
          <a-button
            v-if="record.appliedAgentCount > 0"
            type="link"
            size="small"
            class="p-0"
            @click="showAppliedAgents(record)"
          ><template #icon><EyeOutlined /></template>{{ record.appliedAgentCount }}</a-button>
          <span v-else>0</span>
        </template>
        <template v-else-if="column.key === 'action'">
          <a-tooltip
            :title="record.appliedAgentCount > 0 ? `该事件被 ${record.appliedAgentCount} 个Agent使用，无法移除` : ''"
            :disabled="record.appliedAgentCount === 0"
          >
            <a-button
              type="link"
              size="small"
              danger
              class="p-0"
              :disabled="record.appliedAgentCount > 0"
              @click="handleRemove(record)"
            ><template #icon><DeleteOutlined /></template>移除</a-button>
          </a-tooltip>
        </template>
      </template>
    </a-table>

    <!-- 添加事件穿梭框 -->
    <a-modal
      v-model:open="addDialogVisible"
      title="添加事件（从事件库选取）"
      width="700px"
      :mask="{ closable: false }"
      destroy-on-hidden
    >
      <a-transfer
        v-model:target-keys="selectedEventIds"
        :data-source="transferData"
        :titles="['事件库（可选）', '已选事件']"
        :render="(item) => item.title"
        show-search
        :filter-option="filterMethod"
        :styles="{ section: { width: '300px', minHeight: '400px' } }"
      />
      <template #footer>
        <a-button @click="addDialogVisible = false"><template #icon><CloseOutlined /></template>取消</a-button>
        <a-button type="primary" :loading="saving" @click="handleBatchAdd">
          <template #icon><CheckOutlined /></template>
          确定（共选取 {{ selectedEventIds.length }} 个事件）
        </a-button>
      </template>
    </a-modal>

    <!-- 已应用Agent弹窗 -->
    <a-modal
      v-model:open="appliedDialogVisible"
      :title="`已应用Agent - ${currentEvent?.eventName || ''}`"
      width="500px"
      destroy-on-hidden
    >
      <a-table
        :data-source="appliedAgents"
        :columns="appliedColumns"
        row-key="agentId"
        bordered
        size="small"
        :pagination="false"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'status'">
            <a-tag :color="statusColorMap[record.status] || 'default'">
              {{ statusMap[record.status] || '未知' }}
            </a-tag>
          </template>
        </template>
      </a-table>
      <a-empty v-if="appliedAgents.length === 0" description="暂无Agent引用" />
    </a-modal>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { App } from 'antdv-next'
import { SearchOutlined, PlusOutlined, CloseOutlined, CheckOutlined, EyeOutlined, DeleteOutlined } from '@antdv-next/icons'
import {
  listAgentTriggerEvent,
  listAllAgentTriggerEvent,
  batchAddAgentTriggerEvent,
  removeAgentTriggerEvent,
  getAppliedAgents,
} from '@/api/agent/triggerEvents.js'
import { listAllEvent } from '@/api/algorithm.js'

const { message, modal } = App.useApp()

const loading = ref(false)
const saving = ref(false)
const keyword = ref('')
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)
const tableData = ref([])

// a-table 内置分页（skill：pagination 只做配置，翻页走 a-table @change）
const tablePagination = computed(() => ({
  current: page.value,
  pageSize: pageSize.value,
  total: total.value,
  showSizeChanger: true,
  showTotal: (t) => `共 ${t} 条`,
}))

// 分页/排序变化回调（skill：@change 首参为 pager 对象）
function handleTableChange(pager) {
  if (pager.current !== page.value) page.value = pager.current
  if (pager.pageSize !== pageSize.value) pageSize.value = pager.pageSize
  fetchData()
}

const addDialogVisible = ref(false)
const eventLibrary = ref([])
const selectedEventIds = ref([])
const transferData = ref([])

const statusMap = { 0: '草稿', 1: '已发布', 2: '已下线' }
const statusColorMap = { 0: 'default', 1: 'success', 2: 'error' }

// 已应用Agent弹窗
const appliedDialogVisible = ref(false)
const currentEvent = ref(null)
const appliedAgents = ref([])

const columns = [
  { title: '事件ID', key: 'eventId', width: 120, align: 'center' },
  { title: '事件名称', key: 'eventName', dataIndex: 'eventName', width: 160 },
  { title: '已应用Agent', key: 'appliedAgentCount', width: 130, align: 'center' },
  { title: '事件描述', key: 'description', dataIndex: 'description', width: 200, ellipsis: true },
  { title: '操作', key: 'action', width: 80, align: 'center' },
]

const appliedColumns = [
  { title: 'Agent名称', key: 'name', dataIndex: 'name', width: 160 },
  { title: 'Agent ID', key: 'agentId', dataIndex: 'agentId', width: 120 },
  { title: '状态', key: 'status', width: 80, align: 'center' },
]

async function fetchData() {
  loading.value = true
  try {
    const res = await listAgentTriggerEvent({
      keyword: keyword.value,
      page: page.value,
      pageSize: pageSize.value,
    })
    if (res.code === 0 || res.code === 200) {
      tableData.value = res.data?.list || []
      total.value = res.data?.total || 0
    }
  } catch (e) {
    message.error(e.message || e)
  } finally {
    loading.value = false
  }
}

function handleSearch() {
  page.value = 1
  fetchData()
}

async function loadEventLibrary() {
  try {
    const [libRes, existingRes] = await Promise.all([
      listAllEvent(),
      listAllAgentTriggerEvent(),
    ])

    if (libRes.code === 0 || libRes.code === 200) {
      const allEvents = (libRes.data || []).map((e) => ({
        ...e,
        eventId: e.eventId ?? e.event_id,
        eventName: e.eventName || e.event_name || '',
      }))

      // 已保存在触发事件表的 eventId 集合（统一按字符串比较，避免数字/字符串类型差异误判）
      let existingIds = new Set()
      if (existingRes.code === 0 || existingRes.code === 200) {
        const existingList = existingRes.data?.list || existingRes.data || []
        existingIds = new Set(existingList.map((e) => String(e.eventId)))
      }

      eventLibrary.value = allEvents
      // 左侧只展示未被保存过的事件
      transferData.value = allEvents
        .filter((e) => !existingIds.has(String(e.eventId)))
        .map((e) => ({
          key: e.eventId,
          title: `${e.eventId} - ${e.eventName}`,
          ...e,
        }))
    }
  } catch (e) {
    message.error('加载事件库失败: ' + (e.message || e))
  }
}

function filterMethod(input, item) {
  return item.title.toLowerCase().includes(input.toLowerCase())
}

function showAddDialog() {
  selectedEventIds.value = []
  addDialogVisible.value = true
}

// 打开弹窗时加载事件库（文档：禁止 @after-open-change，统一 watch open）
watch(addDialogVisible, (val) => {
  if (val) {
    loadEventLibrary()
  }
})

async function handleBatchAdd() {
  saving.value = true
  try {
    const events = selectedEventIds.value.map((eventId) => {
      const libEvent = eventLibrary.value.find((e) => String(e.eventId ?? e.event_id) === String(eventId))
      return {
        eventId,
        eventName: libEvent?.eventName || libEvent?.event_name || String(eventId),
        description: libEvent?.descr || libEvent?.description || '',
      }
    })
    const res = await batchAddAgentTriggerEvent({ events })
    if (res.code === 0 || res.code === 200) {
      message.success(`成功选取 ${events.length} 个事件`)
      addDialogVisible.value = false
      page.value = 1
      fetchData()
    }
  } catch (e) {
    message.error(e.message || e)
  } finally {
    saving.value = false
  }
}

function handleRemove(row) {
  modal.confirm({
    title: '提示',
    content: `确认移除事件「${row.eventName}」？`,
    okText: '确定',
    cancelText: '取消',
    okButtonProps: { danger: true },
    onOk: async () => {
      try {
        const res = await removeAgentTriggerEvent(row.eventId)
        if (res.code === 0 || res.code === 200) {
          message.success('移除成功')
          fetchData()
        }
      } catch (e) {
        message.error(e.message || e)
      }
    },
  })
}

async function showAppliedAgents(row) {
  currentEvent.value = row
  appliedDialogVisible.value = true
  try {
    const res = await getAppliedAgents(row.eventId)
    if (res.code === 0 || res.code === 200) {
      appliedAgents.value = res.data?.list || []
    }
  } catch (e) {
    message.error(e.message || e)
  }
}

onMounted(() => {
  fetchData()
})
</script>

<style scoped>
.trigger-event-page {
  padding: 16px;
}
.toolbar {
  display: flex;
  align-items: center;
}
</style>

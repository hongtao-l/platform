<script setup>
import { computed, onMounted, ref } from 'vue'
import { App } from 'antdv-next'
import { ReloadOutlined } from '@antdv-next/icons'
import { getConversationMessages, getConversations } from '@/api/customer/ent/csAgent.js'

const props = defineProps({ agentId: { type: Number, required: true } })
const { message } = App.useApp()

const list = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(20)
const status = ref('')
const loading = ref(false)

const statusOptions = [
  { value: '', label: '全部状态' },
  { value: 'active', label: '进行中' },
  { value: 'waiting', label: '等待中' },
  { value: 'closed', label: '已关闭' },
]

const columns = [
  { title: '会话 ID', dataIndex: 'sessionId', key: 'sessionId', width: 240 },
  { title: '消息数', dataIndex: 'messageCount', key: 'messageCount', width: 100, align: 'center' },
  { title: '状态', key: 'status', width: 120, align: 'center' },
  { title: '转人工', key: 'isEscalated', width: 100, align: 'center' },
  { title: '开始时间', key: 'startedAt', width: 170 },
  { title: '最后消息', key: 'lastMessageAt', width: 170 },
  { title: '操作', key: 'action', width: 100, align: 'center' },
]

const pagination = computed(() => ({
  current: page.value,
  pageSize: pageSize.value,
  total: total.value,
  showTotal: (t) => `共 ${t} 条`,
  onChange: (cur, size) => {
    page.value = cur
    pageSize.value = size
    fetchList()
  },
}))

function formatTs(ts) {
  if (!ts) return '-'
  const d = new Date(ts * 1000)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`
}

function statusText(value) {
  return { active: '进行中', waiting: '等待中', closed: '已关闭' }[value] || value || '-'
}

function statusColor(value) {
  if (value === 'active') return 'green'
  if (value === 'waiting') return 'gold'
  return 'default'
}

async function fetchList() {
  loading.value = true
  try {
    const res = await getConversations(props.agentId, status.value || undefined, page.value, pageSize.value)
    if (res.code !== 0) return
    list.value = res.data?.list || []
    total.value = res.data?.total || 0
  } finally {
    loading.value = false
  }
}

function handleFilter() {
  page.value = 1
  fetchList()
}

const drawerOpen = ref(false)
const drawerLoading = ref(false)
const messages = ref([])
const activeSession = ref(null)

async function openMessages(record) {
  activeSession.value = record
  drawerOpen.value = true
  drawerLoading.value = true
  try {
    const res = await getConversationMessages(props.agentId, record.sessionId)
    if (res.code !== 0) return
    messages.value = res.data?.list || []
  } finally {
    drawerLoading.value = false
  }
}

onMounted(fetchList)
</script>

<template>
  <div>
    <a-alert
      class="mb-12"
      type="warning"
      show-icon
      :closable="false"
      message="TODO：功能开发中"
    />
    <div class="flex items-center gap-12 mb-12">
      <a-select v-model:value="status" :options="statusOptions" style="width: 150px" @change="handleFilter" />
      <a-button type="primary" @click="handleFilter">查询</a-button>
      <a-button @click="status = ''; handleFilter()">
        <template #icon><ReloadOutlined /></template>
        重置
      </a-button>
    </div>

    <a-table :data-source="list" :columns="columns" :loading="loading" row-key="id" bordered size="middle" :pagination="pagination">
      <template #emptyText>暂无对话记录</template>
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'status'">
          <a-tag :color="statusColor(record.status)">{{ statusText(record.status) }}</a-tag>
        </template>
        <template v-else-if="column.key === 'isEscalated'">
          <a-tag v-if="record.isEscalated" color="red">已转人工</a-tag>
          <span v-else>-</span>
        </template>
        <template v-else-if="column.key === 'startedAt'">{{ formatTs(record.startedAt) }}</template>
        <template v-else-if="column.key === 'lastMessageAt'">{{ formatTs(record.lastMessageAt) }}</template>
        <template v-else-if="column.key === 'action'">
          <a-button type="link" size="small" class="p-0" @click="openMessages(record)">查看消息</a-button>
        </template>
      </template>
    </a-table>

    <a-drawer v-model:open="drawerOpen" placement="right" :size="560" :title="`会话详情 · ${activeSession?.sessionId || ''}`" :mask="{ closable: false }">
      <a-spin :spinning="drawerLoading">
        <div v-for="msg in messages" :key="msg.id" class="msg-row" :class="{ 'msg-user': msg.role === 'user' }">
          <div class="msg-bubble">
            <div>{{ msg.content }}</div>
            <div class="msg-time">{{ formatTs(msg.createdAt) }}</div>
          </div>
        </div>
        <a-empty v-if="!drawerLoading && !messages.length" description="暂无消息" />
      </a-spin>
    </a-drawer>
  </div>
</template>

<style scoped>
.msg-row {
  display: flex;
  justify-content: flex-start;
  margin-bottom: 12px;
}
.msg-row.msg-user {
  justify-content: flex-end;
}
.msg-bubble {
  max-width: 75%;
  padding: 10px 14px;
  border-radius: 12px;
  background: #f0f2f5;
  font-size: 14px;
  line-height: 1.5;
  word-break: break-word;
}
.msg-user .msg-bubble {
  background: #1677ff;
  color: #fff;
}
.msg-time {
  font-size: 11px;
  opacity: 0.7;
  margin-top: 4px;
}
</style>

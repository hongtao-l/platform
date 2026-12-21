<script setup>
import { computed, h, onMounted, reactive, ref } from 'vue'
import { App } from 'antdv-next'
import dayjs from 'dayjs'
import {
  assignSession,
  getAvailableSeats,
  getCsSessionMessages,
  getSessionList,
} from '@/api/customer/ent/csStats.js'
import { getSessionTags } from '@/api/customer/ent/csSeat.js'

const { message } = App.useApp()

const filter = reactive({ status: '', keyword: '' })
const list = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(20)
const loading = ref(false)

const statusCards = [
  { value: 'AI', label: '智能体接待' },
  { value: 'Waiting', label: '排队中' },
  { value: 'Human', label: '人工服务' },
  { value: 'Closed', label: '已结束' },
]

// ---------- 标签筛选 ----------
const availableTags = ref([])
const tagFilter = ref(null)

const tagOptions = computed(() =>
  availableTags.value.map((tag) => ({ value: tag.id, label: tag.name }))
)

function tagOptionRender({ option }) {
  const tag = availableTags.value.find((t) => t.id === option.value)
  return h('div', { class: 'flex items-center gap-6' }, [
    h('span', {
      style: {
        display: 'inline-block',
        width: '12px',
        height: '12px',
        borderRadius: '3px',
        background: tag?.color || '#E3F2FD',
        flexShrink: 0,
      },
    }),
    h('span', option.label),
  ])
}

async function loadTags() {
  const res = await getSessionTags({})
  if (res.code !== 0) return
  availableTags.value = res.data?.list || []
}

const columns = [
  { title: 'ID', key: 'sessionId', width: 70 },
  { title: '智能体', key: 'agent', width: 130 },
  { title: '用户', key: 'client', width: 200 },
  { title: '状态', key: 'status', width: 120 },
  { title: '标签', key: 'tags', width: 160 },
  { title: '客服', key: 'seat', width: 180 },
  { title: '消息数', dataIndex: 'messageCount', key: 'messageCount', width: 70, align: 'center' },
  { title: '开始时间', key: 'startedAt', width: 150 },
  { title: '最后消息', key: 'lastMessageAt', width: 150 },
  { title: '操作', key: 'action', fixed: 'right', width: 140, align: 'center' },
]

const tablePagination = computed(() => ({
  current: page.value,
  pageSize: pageSize.value,
  total: total.value,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50', '100'],
  showTotal: (t) => `共 ${t} 条`,
  onChange: (cur, size) => {
    page.value = cur
    pageSize.value = size
    fetchList()
  },
}))

const statusCounts = ref({ AI: 0, Waiting: 0, Human: 0, Closed: 0 })

// 优先使用后端返回的全量状态计数（对齐原版），缺失时回退当前页统计
function setStatusCounts(counts, rows) {
  if (counts) {
    statusCounts.value = {
      AI: Number(counts.AI || 0),
      Waiting: Number(counts.Waiting || 0),
      Human: Number(counts.Human || 0),
      Closed: Number(counts.Closed || 0),
    }
    return
  }
  const fallback = { AI: 0, Waiting: 0, Human: 0, Closed: 0 }
  for (const s of rows) {
    if (fallback[s.status] !== undefined) fallback[s.status] += 1
  }
  statusCounts.value = fallback
}

function formatTs(ts) {
  if (!ts) return '-'
  const d = dayjs(ts * 1000)
  return d.isValid() ? d.format('YYYY-MM-DD HH:mm:ss') : String(ts)
}

function formatShortTime(ts) {
  if (!ts) return '-'
  const d = dayjs(ts * 1000)
  return d.isValid() ? d.format('MM-DD HH:mm:ss') : String(ts)
}

function statusText(status) {
  return { AI: '智能体接待', Waiting: '排队中', Human: '人工服务', Closed: '已结束' }[status] || status || '-'
}

function statusColor(status) {
  return { AI: 'blue', Waiting: 'gold', Human: 'green', Closed: 'default' }[status] || 'default'
}

function roleLabel(role) {
  return { user: '用户', assistant: '客服/AI', system: '系统' }[role] || role || '-'
}

function sessionIdLabel(record) {
  const id = record?.sessionId || ''
  return id ? id.slice(-12) : '-'
}

function clientLabel(info) {
  if (!info) return '-'
  const uid = info.UID || info.uid || ''
  const lang = info.language || ''
  return [uid, lang].filter(Boolean).join(' · ') || '-'
}

function seatDisplay(record) {
  return record.seatDisplayName || record.assignedSeatId || ''
}

function toggleStatus(status) {
  filter.status = filter.status === status ? '' : status
  handleSearch()
}

async function fetchList() {
  loading.value = true
  try {
    const res = await getSessionList({
      status: filter.status || undefined,
      tagId: tagFilter.value || undefined,
      keyword: filter.keyword || undefined,
      page: page.value,
      pageSize: pageSize.value,
    })
    if (res.code !== 0) return
    const rows = res.data?.list || []
    list.value = rows
    total.value = Number(res.data?.total || 0)
    setStatusCounts(res.data?.statusCounts, rows)
  } finally {
    loading.value = false
  }
}

function handleSearch() {
  page.value = 1
  fetchList()
}

function handleReset() {
  filter.status = ''
  filter.keyword = ''
  tagFilter.value = null
  page.value = 1
  fetchList()
}

function handleRefresh() {
  loadTags()
  handleSearch()
}

// ---------- 查看消息 ----------
const msgOpen = ref(false)
const msgLoading = ref(false)
const messages = ref([])
const msgSession = ref(null)

async function openMessages(record) {
  msgSession.value = record
  messages.value = []
  msgOpen.value = true
  msgLoading.value = true
  try {
    const res = await getCsSessionMessages({ sessionId: record.sessionId })
    if (res.code !== 0) return
    messages.value = res.data?.list || []
  } finally {
    msgLoading.value = false
  }
}

// ---------- 指派客服 ----------
const assignOpen = ref(false)
const assignSaving = ref(false)
const assignSeatsLoading = ref(false)
const assignSeats = ref([])
const assignSessionRecord = ref(null)

async function openAssign(record) {
  assignSessionRecord.value = record
  assignSeats.value = []
  assignOpen.value = true
  assignSeatsLoading.value = true
  try {
    const res = await getAvailableSeats({ limit: 200 })
    if (res.code !== 0) return
    assignSeats.value = res.data?.list || []
  } finally {
    assignSeatsLoading.value = false
  }
}

async function submitAssign(seat) {
  if (!seat?.seatId) return
  assignSaving.value = true
  try {
    const res = await assignSession(assignSessionRecord.value?.sessionId, seat.seatId)
    if (res.code !== 0) return
    message.success('指派成功')
    assignOpen.value = false
    fetchList()
  } finally {
    assignSaving.value = false
  }
}

function seatName(seat) {
  return seat.name || `客服 ${seat.seatId}`
}

onMounted(() => {
  fetchList()
  loadTags()
})
</script>

<template>
  <hmContainer>
    <!-- 页头 -->
    <div class="page-header" style="justify-content: flex-end">
      <a-button :loading="loading" @click="handleRefresh">刷新</a-button>
    </div>

    <!-- 状态汇总卡片 -->
    <div class="status-cards">
      <div
        v-for="s in statusCards"
        :key="s.value"
        class="status-card"
        :class="[s.value.toLowerCase(), { active: filter.status === s.value }]"
        @click="toggleStatus(s.value)"
      >
        <div class="sc-count">{{ statusCounts[s.value] || 0 }}</div>
        <div class="sc-label">{{ s.label }}</div>
      </div>
    </div>

    <!-- 标签筛选 -->
    <div class="filter-row">
      <span class="filter-label">标签:</span>
      <a-select
        v-model:value="tagFilter"
        :options="tagOptions"
        :option-render="tagOptionRender"
        placeholder="全部"
        size="small"
        allow-clear
        style="width: 180px"
        @change="handleSearch"
      />
      <a-input
        v-model:value="filter.keyword"
        placeholder="会话 ID"
        size="small"
        allow-clear
        style="width: 200px"
        @press-enter="handleSearch"
      />
      <a-button type="primary" size="small" :loading="loading" @click="handleSearch">查询</a-button>
      <a-button size="small" @click="handleReset">重置</a-button>
    </div>

    <!-- 会话表格 -->
    <div class="table-card">
      <a-table
        :data-source="list"
        :columns="columns"
        :loading="loading"
        row-key="sessionId"
        size="middle"
        :scroll="{ x: 1450 }"
        :pagination="tablePagination"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'sessionId'">
            <span class="session-link" :title="record.sessionId" @click.stop="openMessages(record)">
              {{ sessionIdLabel(record) }}
            </span>
          </template>
          <template v-else-if="column.key === 'agent'">
            {{ record.agentName || record.agentId || '-' }}
          </template>
          <template v-else-if="column.key === 'client'">
            <span class="client-cell">{{ clientLabel(record.clientInfo) }}</span>
          </template>
          <template v-else-if="column.key === 'status'">
            <a-tag :color="statusColor(record.status)" :bordered="false">{{ statusText(record.status) }}</a-tag>
          </template>
          <template v-else-if="column.key === 'tags'">
            <template v-if="record.sessionTags?.length">
              <span
                v-for="tag in record.sessionTags"
                :key="tag.id"
                class="tag-chip"
                :style="{ backgroundColor: tag.color || '#E3F2FD' }"
              >{{ tag.name }}</span>
            </template>
            <span v-else class="muted">-</span>
          </template>
          <template v-else-if="column.key === 'seat'">
            <div
              v-if="(record.status === 'Human' || record.status === 'Closed') && seatDisplay(record)"
              class="seat-cell"
            >
              <span class="seat-dot" :class="(record.seatStatus || '').toLowerCase()" />
              <span class="seat-name">{{ seatDisplay(record) }}</span>
            </div>
            <span v-else-if="record.status === 'AI'" class="ai-tag">AI 自动回复</span>
            <span v-else-if="record.status === 'Waiting'" class="waiting-tag">等待指派</span>
            <span v-else class="muted">-</span>
          </template>
          <template v-else-if="column.key === 'startedAt'">{{ formatShortTime(record.startedAt) }}</template>
          <template v-else-if="column.key === 'lastMessageAt'">{{ formatShortTime(record.lastMessageAt) }}</template>
          <template v-else-if="column.key === 'action'">
            <a-space :size="8">
              <a-button type="link" size="small" class="p-0" @click="openMessages(record)">查看</a-button>
              <a-button
                v-if="record.status !== 'Closed'"
                type="link"
                size="small"
                class="p-0"
                @click.stop="openAssign(record)"
              >
                {{ record.status === 'Human' ? '重新指派' : '指派' }}
              </a-button>
            </a-space>
          </template>
        </template>
        <template #emptyText>
          <a-empty v-if="!loading" description="暂无会话" />
        </template>
      </a-table>
    </div>

    <!-- 会话消息 -->
    <a-drawer
      v-model:open="msgOpen"
      placement="right"
      :size="680"
      :title="`会话 #${msgSession?.sessionId ? sessionIdLabel(msgSession) : ''}`"
      :mask-closable="false"
    >
      <a-spin :spinning="msgLoading">
        <div v-if="msgSession" class="md-meta">
          <a-tag :color="statusColor(msgSession.status)" :bordered="false">{{ statusText(msgSession.status) }}</a-tag>
          <span class="md-agent">{{ msgSession.agentName || msgSession.agentId || '-' }}</span>
          <span v-if="seatDisplay(msgSession)" class="md-seat">客服 {{ seatDisplay(msgSession) }}</span>
          <span class="md-time">{{ formatTs(msgSession.startedAt) }}</span>
          <span
            v-for="tag in msgSession.sessionTags || []"
            :key="tag.id"
            class="tag-chip"
            :style="{ backgroundColor: tag.color || '#E3F2FD' }"
          >{{ tag.name }}</span>
        </div>

        <div v-if="messages.length" class="md-messages">
          <div v-for="(m, i) in messages" :key="m.id || i" class="md-msg" :class="m.role">
            <!-- 系统 -->
            <div v-if="m.role === 'system'" class="md-system">{{ m.content }}</div>
            <!-- 用户 -->
            <template v-else-if="m.role === 'user'">
              <div class="md-avatar md-avatar-user">U</div>
              <div class="md-body">
                <div class="md-bubble md-bubble-user">{{ m.content }}</div>
                <div class="md-msg-time">{{ formatTs(m.createdAt) }}</div>
              </div>
            </template>
            <!-- 客服 / AI -->
            <template v-else>
              <div class="md-body md-body-right">
                <div class="md-bubble md-bubble-agent">{{ m.content }}</div>
                <div class="md-msg-time md-msg-time-right">
                  <span class="md-sender">{{ roleLabel(m.role) }}</span>
                  {{ formatTs(m.createdAt) }}
                </div>
              </div>
              <div class="md-avatar md-avatar-agent">A</div>
            </template>
          </div>
        </div>
        <div v-else-if="!msgLoading" class="md-empty">暂无消息记录</div>
      </a-spin>
    </a-drawer>

    <!-- 指派客服 -->
    <a-modal v-model:open="assignOpen" title="指派客服" :width="500" :mask="{ closable: false }">
      <div v-if="assignSessionRecord" class="assign-info">
        <span>会话 {{ sessionIdLabel(assignSessionRecord) }}</span>
        <a-tag :color="statusColor(assignSessionRecord.status)" :bordered="false">
          {{ statusText(assignSessionRecord.status) }}
        </a-tag>
        <span v-if="seatDisplay(assignSessionRecord)" class="assign-current">
          当前客服：{{ seatDisplay(assignSessionRecord) }}
        </span>
      </div>

      <div v-if="assignSeatsLoading" class="seats-hint">正在加载可用客服…</div>
      <div v-else-if="assignSeats.length === 0" class="seats-hint">暂无在线客服</div>
      <div v-else class="seats-list">
        <div
          v-for="seat in assignSeats"
          :key="seat.seatId"
          class="seat-row"
          :class="{ current: assignSessionRecord?.assignedSeatId === seat.seatId }"
        >
          <div class="seat-row-left">
            <div class="seat-avatar">{{ seatName(seat).charAt(0).toUpperCase() }}</div>
            <div>
              <div class="seat-row-name">{{ seatName(seat) }}</div>
              <div class="seat-row-load">当前负载 {{ seat.currentLoad ?? 0 }}{{ seat.status ? ` · ${seat.status}` : '' }}</div>
            </div>
          </div>
          <a-button
            type="primary"
            size="small"
            :loading="assignSaving"
            :disabled="assignSessionRecord?.assignedSeatId === seat.seatId"
            @click="submitAssign(seat)"
          >
            {{ assignSessionRecord?.assignedSeatId === seat.seatId ? '当前客服' : '指派' }}
          </a-button>
        </div>
      </div>

      <template #footer>
        <a-button @click="assignOpen = false">取消</a-button>
      </template>
    </a-modal>
  </hmContainer>
</template>

<style scoped>
.page-header {
  display: flex;
  justify-content: flex-end;
  align-items: flex-start;
  margin-bottom: 24px;
}

/* 状态汇总卡片 */
.status-cards {
  display: flex;
  gap: 12px;
  margin-bottom: 20px;
}
.status-card {
  flex: 1;
  padding: 16px 20px;
  background: #fff;
  border-radius: 12px;
  text-align: center;
  cursor: pointer;
  transition: all 0.2s;
  border: 2px solid transparent;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
}
.status-card:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
}
.status-card.active {
  border-color: #1677ff;
}
.status-card.active .sc-count {
  color: rgba(0, 0, 0, 0.88);
}
.sc-count {
  font-size: 32px;
  font-weight: 800;
  color: rgba(0, 0, 0, 0.65);
  line-height: 1.1;
}
.status-card.ai .sc-count {
  color: #1677ff;
}
.status-card.waiting .sc-count {
  color: #faad14;
}
.status-card.human .sc-count {
  color: #52c41a;
}
.status-card.closed .sc-count {
  color: rgba(0, 0, 0, 0.45);
}
.sc-label {
  font-size: 12px;
  color: rgba(0, 0, 0, 0.45);
  margin-top: 4px;
  font-weight: 500;
}

/* 筛选区 */
.filter-row {
  display: flex;
  gap: 12px;
  align-items: center;
  flex-wrap: wrap;
  margin-bottom: 12px;
}
.filter-label {
  font-size: 12px;
  color: rgba(0, 0, 0, 0.45);
}

/* 表格卡片 */
.table-card {
  background: #fff;
  border-radius: 12px;
  padding: 4px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.04);
}
.session-link {
  color: #1677ff;
  cursor: pointer;
  font-weight: 600;
  font-family: 'SF Mono', 'Menlo', monospace;
  font-size: 12px;
}
.session-link:hover {
  text-decoration: underline;
}
.client-cell {
  font-size: 12px;
  color: rgba(0, 0, 0, 0.65);
  font-family: 'SF Mono', 'Menlo', monospace;
}
.tag-chip {
  color: rgba(0, 0, 0, 0.88);
  padding: 1px 6px;
  border-radius: 3px;
  font-size: 11px;
  display: inline-block;
  margin-right: 4px;
}
.seat-cell {
  display: flex;
  align-items: center;
  gap: 8px;
}
.seat-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
  background: rgba(0, 0, 0, 0.45);
}
.seat-dot.online {
  background: #52c41a;
}
.seat-dot.offline {
  background: rgba(0, 0, 0, 0.45);
}
.seat-dot.busy {
  background: #faad14;
}
.seat-name {
  font-weight: 600;
  color: rgba(0, 0, 0, 0.88);
}
.ai-tag {
  font-size: 12px;
  color: #1677ff;
  font-weight: 600;
}
.waiting-tag {
  font-size: 12px;
  color: #faad14;
  font-weight: 600;
}
.muted {
  color: rgba(0, 0, 0, 0.45);
}

/* 会话消息 */
.md-meta {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 16px;
  font-size: 12px;
  color: rgba(0, 0, 0, 0.45);
  flex-wrap: wrap;
}
.md-agent {
  font-weight: 600;
  color: rgba(0, 0, 0, 0.88);
}
.md-seat {
  color: rgba(0, 0, 0, 0.65);
}
.md-time {
  margin-left: auto;
}
.md-messages {
  max-height: 55vh;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 4px 0;
  min-height: 200px;
}
.md-empty {
  text-align: center;
  color: rgba(0, 0, 0, 0.45);
  padding: 40px 0;
  font-size: 13px;
}
.md-msg {
  display: flex;
  align-items: flex-end;
  gap: 8px;
  max-width: 80%;
}
.md-msg.user {
  align-self: flex-start;
}
.md-msg.assistant {
  align-self: flex-end;
}
.md-msg.system {
  align-self: center;
  max-width: 90%;
}
.md-avatar {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  font-weight: 700;
}
.md-avatar-user {
  background: #f0f0f0;
  color: rgba(0, 0, 0, 0.65);
}
.md-avatar-agent {
  background: #1677ff;
  color: #fff;
}
.md-body {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.md-body-right {
  align-items: flex-end;
}
.md-bubble {
  padding: 10px 14px;
  font-size: 13px;
  line-height: 1.6;
  word-break: break-word;
  white-space: pre-wrap;
}
.md-bubble-user {
  background: #f5f5f5;
  color: rgba(0, 0, 0, 0.88);
  border-radius: 14px 14px 14px 4px;
}
.md-bubble-agent {
  background: #1677ff;
  color: #fff;
  border-radius: 14px 14px 4px 14px;
}
.md-msg-time {
  font-size: 9px;
  color: rgba(0, 0, 0, 0.45);
}
.md-msg-time-right {
  text-align: right;
}
.md-sender {
  font-weight: 600;
  color: rgba(0, 0, 0, 0.45);
  margin-right: 4px;
}
.md-system {
  padding: 4px 14px;
  background: #f0f0f0;
  border-radius: 16px;
  font-size: 10px;
  font-weight: 600;
  color: rgba(0, 0, 0, 0.65);
  text-transform: uppercase;
  letter-spacing: 0.03em;
}

/* 指派弹窗 */
.assign-info {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 16px;
  font-size: 14px;
  font-weight: 600;
  color: rgba(0, 0, 0, 0.88);
}
.assign-current {
  font-size: 12px;
  color: rgba(0, 0, 0, 0.45);
  font-weight: 400;
}
.seats-hint {
  text-align: center;
  padding: 32px;
  color: rgba(0, 0, 0, 0.45);
  font-size: 13px;
}
.seats-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.seat-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  background: #f9fafb;
  border-radius: 10px;
  transition: background 0.15s;
}
.seat-row:hover {
  background: #f0f0f0;
}
.seat-row.current {
  background: #e0f2fe;
}
.seat-row-left {
  display: flex;
  align-items: center;
  gap: 12px;
}
.seat-avatar {
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: linear-gradient(135deg, #1677ff, #4096ff);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  font-weight: 700;
}
.seat-row-name {
  font-size: 14px;
  font-weight: 600;
  color: rgba(0, 0, 0, 0.88);
}
.seat-row-load {
  font-size: 11px;
  color: rgba(0, 0, 0, 0.45);
  margin-top: 2px;
}
</style>

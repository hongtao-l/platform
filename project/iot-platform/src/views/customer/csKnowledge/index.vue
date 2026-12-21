<script setup>
import { computed, onMounted, ref } from 'vue'
import { App } from 'antdv-next'
import dayjs from 'dayjs'
import { getAgentList } from '@/api/customer/ent/csAgent.js'
import {
  getKnowledgeCandidates,
  publishKnowledgeCandidates,
  reviewKnowledgeCandidate,
} from '@/api/customer/ent/csKnowledge.js'

const { message, modal } = App.useApp()

// 智能体列表：用于筛选与「名称」列映射
const agents = ref([])
const agentFilter = ref(undefined)

const agentOptions = computed(() => agents.value.map((a) => ({ value: a.id, label: a.name })))
const agentNameMap = computed(() => new Map(agents.value.map((a) => [a.id, a.name])))

function agentNameOf(id) {
  return agentNameMap.value.get(id) || '-'
}

const candidates = ref([])
const loading = ref(false)
const total = ref(0)
const page = ref(1)
const pageSize = ref(20)
const statusFilter = ref('')
const publishing = ref(false)

const statusOptions = [
  { value: 'pending', label: '待审核' },
  { value: 'approved', label: '已批准' },
  { value: 'rejected', label: '已拒绝' },
  { value: 'published', label: '已发布' },
]

const columns = [
  { title: '名称', key: 'agentName', width: 140 },
  { title: '问题', key: 'rawQ' },
  { title: '回答', key: 'rawA' },
  { title: '状态', key: 'status', width: 100 },
  { title: '提取时间', key: 'createdAt', width: 170 },
  { title: '操作', key: 'action', width: 120, fixed: 'right' },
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
    fetchCandidates()
  },
}))

function formatTs(ts) {
  return ts ? dayjs(ts * 1000).format('YYYY-MM-DD HH:mm:ss') : '-'
}

function statusColor(status) {
  return { pending: 'gold', approved: 'green', rejected: 'red', published: 'blue' }[status] || 'default'
}

function statusLabel(status) {
  return { pending: '待审核', approved: '已批准', rejected: '已拒绝', published: '已发布' }[status] || status || '-'
}

async function fetchAgents() {
  const res = await getAgentList({ page: 1, pageSize: 100 })
  if (res.code !== 0) return
  agents.value = res.data?.list || []
}

async function fetchCandidates() {
  loading.value = true
  try {
    const res = await getKnowledgeCandidates({
      agentId: agentFilter.value || undefined,
      status: statusFilter.value || undefined,
      page: page.value,
      pageSize: pageSize.value,
    })
    if (res.code !== 0) return
    candidates.value = res.data?.list || []
    total.value = Number(res.data?.total || 0)
  } finally {
    loading.value = false
  }
}

function handleSearch() {
  page.value = 1
  fetchCandidates()
}

// ---------- 审核 ----------
const reviewOpen = ref(false)
const reviewSaving = ref(false)
const reviewTarget = ref(null)
const editedQ = ref('')
const editedA = ref('')

function openReview(record) {
  reviewTarget.value = record
  editedQ.value = record.rawQ || ''
  editedA.value = record.rawA || ''
  reviewOpen.value = true
}

async function handleReview(action) {
  if (!reviewTarget.value) return
  reviewSaving.value = true
  try {
    const res = await reviewKnowledgeCandidate({
      candidateId: reviewTarget.value.id,
      action,
      editedQ: editedQ.value !== reviewTarget.value.rawQ ? editedQ.value : undefined,
      editedA: editedA.value !== reviewTarget.value.rawA ? editedA.value : undefined,
    })
    if (res.code !== 0) return
    message.success(action === 'approve' ? '已批准' : '已拒绝')
    reviewOpen.value = false
    fetchCandidates()
  } finally {
    reviewSaving.value = false
  }
}

// ---------- 发布 ----------
function handlePublish() {
  modal.confirm({
    title: '发布确认',
    content: '确认将所有已批准的知识发布到向量数据库？',
    okText: '确定',
    cancelText: '取消',
    onOk: async () => {
      publishing.value = true
      try {
        const res = await publishKnowledgeCandidates([])
        if (res.code !== 0) return
        const d = res.data || {}
        message.success(`发布完成：成功 ${d.successCount || 0} 条，失败 ${d.failCount || 0} 条`)
        fetchCandidates()
      } finally {
        publishing.value = false
      }
    },
  })
}

onMounted(() => {
  fetchAgents()
  fetchCandidates()
})
</script>

<template>
  <hmContainer :padding="false">
    <div class="page-container">
      <div class="toolbar">
        <a-select
          v-model:value="agentFilter"
          :options="agentOptions"
          placeholder="智能体筛选"
          allow-clear
          show-search
          option-filter-prop="label"
          class="agent-select"
          @change="handleSearch"
        />
        <a-select
          v-model:value="statusFilter"
          :options="statusOptions"
          placeholder="状态筛选"
          allow-clear
          class="status-select"
          @change="handleSearch"
        />
        <a-button type="primary" :loading="publishing" @click="handlePublish">一键发布已批准知识</a-button>
      </div>

      <a-table
        :data-source="candidates"
        :columns="columns"
        :loading="loading"
        row-key="id"
        :scroll="{ x: 1000 }"
        :pagination="tablePagination"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'agentName'">
            <span>{{ agentNameOf(record.agentId) }}</span>
          </template>
          <template v-else-if="column.key === 'rawQ'">
            <span class="truncate-text">{{ record.rawQ || '-' }}</span>
          </template>
          <template v-else-if="column.key === 'rawA'">
            <span class="truncate-text">{{ record.rawA || '-' }}</span>
          </template>
          <template v-else-if="column.key === 'status'">
            <a-tag :color="statusColor(record.status)">{{ statusLabel(record.status) }}</a-tag>
          </template>
          <template v-else-if="column.key === 'createdAt'">{{ formatTs(record.createdAt) }}</template>
          <template v-else-if="column.key === 'action'">
            <a-button v-if="record.status === 'pending'" type="primary" link size="small" class="p-0" @click="openReview(record)">
              审核
            </a-button>
            <span v-else class="text-muted">—</span>
          </template>
        </template>
        <template #emptyText>
          <a-empty v-if="!loading" description="暂无知识候选" />
        </template>
      </a-table>

      <!-- 审核弹窗 -->
      <a-modal v-model:open="reviewOpen" title="审核知识条目" :width="600" destroy-on-hidden>
        <div v-if="reviewTarget" class="review-agent-info">
          来源智能体：<a-tag>{{ agentNameOf(reviewTarget.agentId) }}</a-tag>
        </div>
        <a-form layout="vertical">
          <a-form-item label="问题">
            <a-textarea v-model:value="editedQ" :rows="3" />
          </a-form-item>
          <a-form-item label="回答">
            <a-textarea v-model:value="editedA" :rows="5" />
          </a-form-item>
        </a-form>
        <template #footer>
          <a-button danger :loading="reviewSaving" @click="handleReview('reject')">拒绝</a-button>
          <a-button type="primary" :loading="reviewSaving" @click="handleReview('approve')">批准</a-button>
        </template>
      </a-modal>
    </div>
  </hmContainer>
</template>

<style scoped>
.page-container { padding: 24px; }
.toolbar { display: flex; gap: 12px; margin-bottom: 16px; align-items: center; }
.agent-select { width: 180px; }
.status-select { width: 140px; }
.truncate-text { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.text-muted { color: #999; }
.review-agent-info { margin-bottom: 16px; font-size: 14px; color: #606266; }
</style>

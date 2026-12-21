<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { App } from 'antdv-next'
import { DeleteOutlined, ReloadOutlined } from '@antdv-next/icons'
import dayjs from 'dayjs'
import {
  deleteKnowledgeFile,
  getFileChunks,
  getKnowledgeCandidates,
  getKnowledgeClusters,
  getKnowledgeClusterSummary,
  getKnowledgeFiles,
  publishKnowledgeCandidates,
  reviewKnowledgeCandidate,
  uploadKnowledgeFile,
} from '@/api/customer/ent/csKnowledge.js'

const props = defineProps({
  agentId: { type: Number, default: 0 },
  showTabs: { type: Boolean, default: true },
  activeTab: { type: String, default: 'files' },
})

const { message, modal } = App.useApp()
const innerTab = ref(props.activeTab)

// ---------- 文件 ----------
const fileLoading = ref(false)
const files = ref([])
const fileTotal = ref(0)
const filePage = ref(1)
const filePageSize = ref(20)
const fileKeyword = ref('')

const filePagination = computed(() => ({
  current: filePage.value,
  pageSize: filePageSize.value,
  total: fileTotal.value,
  showSizeChanger: true,
  showTotal: (t) => `共 ${t} 个文件`,
  onChange: (cur, size) => {
    filePage.value = cur
    filePageSize.value = size
    fetchFiles()
  },
}))

const fileColumns = [
  { title: '文件名', dataIndex: 'filename', key: 'filename', width: 240 },
  { title: '格式', dataIndex: 'fileFormat', key: 'fileFormat', width: 80, align: 'center' },
  { title: '大小', key: 'fileSize', width: 100, align: 'center' },
  { title: '来源', dataIndex: 'knowledgeSource', key: 'knowledgeSource', width: 100, align: 'center' },
  { title: '状态', key: 'status', width: 130, align: 'center' },
  { title: '上传时间', key: 'uploadedAt', width: 170 },
  { title: '操作', key: 'action', width: 160 },
]

const statusColor = {
  completed: 'green',
  processing: 'blue',
  uploading: 'blue',
  failed: 'red',
}

async function fetchFiles() {
  if (!props.agentId) return
  fileLoading.value = true
  try {
    const res = await getKnowledgeFiles({
      agentId: props.agentId,
      keyword: fileKeyword.value || undefined,
      page: filePage.value,
      pageSize: filePageSize.value,
    })
    if (res.code !== 0) return
    files.value = res.data?.list || []
    fileTotal.value = res.data?.total || 0
  } finally {
    fileLoading.value = false
  }
}

function formatTs(ts) {
  return ts ? dayjs(ts * 1000).format('YYYY-MM-DD HH:mm:ss') : '-'
}

function formatSize(size) {
  if (!size) return '0 B'
  if (size < 1024) return `${size} B`
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`
  return `${(size / 1024 / 1024).toFixed(1)} MB`
}

function handleDeleteFile(record) {
  modal.confirm({
    title: `确认删除文件「${record.filename}」？`,
    content: '文件及其全部分块将被删除。',
    okText: '删除',
    okButtonProps: { danger: true },
    cancelText: '取消',
    onOk: async () => {
      const res = await deleteKnowledgeFile(props.agentId, record.id)
      if (res.code !== 0) return
      message.success('已删除')
      fetchFiles()
    },
  })
}

// 分块
const chunkOpen = ref(false)
const chunkLoading = ref(false)
const chunks = ref([])
const chunkFile = ref(null)

// 上传
const uploading = ref(false)

async function handleUpload({ file }) {
  if (!props.agentId) {
    message.warning('请先选择智能体')
    return false
  }
  uploading.value = true
  try {
    const res = await uploadKnowledgeFile(props.agentId, file)
    if (res.code !== 0) return false
    if (res.data?.status === 'failed') message.warning(res.data?.message || '解析失败')
    else message.success(`上传成功，分块 ${res.data?.chunks || 0} 个`)
    fetchFiles()
  } finally {
    uploading.value = false
  }
  return false
}

async function openChunks(record) {
  chunkFile.value = record
  chunkOpen.value = true
  chunkLoading.value = true
  try {
    const res = await getFileChunks(props.agentId, record.id)
    if (res.code !== 0) return
    chunks.value = res.data?.list || []
  } finally {
    chunkLoading.value = false
  }
}

// ---------- 知识审核 ----------
const candidateLoading = ref(false)
const candidates = ref([])
const candidateTotal = ref(0)
const candidatePage = ref(1)
const candidatePageSize = ref(20)
const candidateStatus = ref('')

const candidatePagination = computed(() => ({
  current: candidatePage.value,
  pageSize: candidatePageSize.value,
  total: candidateTotal.value,
  showTotal: (t) => `共 ${t} 条`,
  onChange: (cur, size) => {
    candidatePage.value = cur
    candidatePageSize.value = size
    fetchCandidates()
  },
}))

const candidateColumns = [
  { title: '问题', dataIndex: 'rawQ', key: 'rawQ', ellipsis: true },
  { title: '答案', dataIndex: 'rawA', key: 'rawA', ellipsis: true },
  { title: '状态', key: 'status', width: 100, align: 'center' },
  { title: '创建时间', key: 'createdAt', width: 170 },
  { title: '操作', key: 'action', width: 160 },
]

const candidateStatusOptions = [
  { value: '', label: '全部' },
  { value: 'pending', label: '待审核' },
  { value: 'approved', label: '已通过' },
  { value: 'rejected', label: '已驳回' },
  { value: 'published', label: '已发布' },
]

async function fetchCandidates() {
  candidateLoading.value = true
  try {
    const res = await getKnowledgeCandidates({
      status: candidateStatus.value || undefined,
      page: candidatePage.value,
      pageSize: candidatePageSize.value,
    })
    if (res.code !== 0) return
    candidates.value = res.data?.list || []
    candidateTotal.value = res.data?.total || 0
  } finally {
    candidateLoading.value = false
  }
}

const reviewOpen = ref(false)
const reviewSaving = ref(false)
const reviewForm = reactive({ candidateId: 0, action: 'approve', editedQ: '', editedA: '' })

function openReview(record, action) {
  reviewForm.candidateId = record.id
  reviewForm.action = action
  reviewForm.editedQ = record.rawQ
  reviewForm.editedA = record.rawA
  reviewOpen.value = true
}

async function submitReview() {
  reviewSaving.value = true
  try {
    const res = await reviewKnowledgeCandidate({ ...reviewForm })
    if (res.code !== 0) return
    message.success(reviewForm.action === 'approve' ? '已通过' : '已驳回')
    reviewOpen.value = false
    fetchCandidates()
  } finally {
    reviewSaving.value = false
  }
}

const publishing = ref(false)

async function handlePublish() {
  publishing.value = true
  try {
    const res = await publishKnowledgeCandidates([])
    if (res.code !== 0) return
    const d = res.data || {}
    message.success(`发布完成：成功 ${d.successCount || 0}，失败 ${d.failCount || 0}`)
    fetchCandidates()
  } finally {
    publishing.value = false
  }
}

// ---------- 聚类 ----------
const clusterLoading = ref(false)
const clusters = ref([])
const clusterColumns = [
  { title: '代表问题', dataIndex: 'representativeQuestion', key: 'representativeQuestion', ellipsis: true },
  { title: '出现次数', dataIndex: 'sessionCount', key: 'sessionCount', width: 110, align: 'center' },
  { title: '摘要', key: 'summary', width: 360, ellipsis: true },
  { title: '操作', key: 'action', width: 110 },
]

async function fetchClusters() {
  clusterLoading.value = true
  try {
    const res = await getKnowledgeClusters({})
    if (res.code !== 0) return
    clusters.value = res.data?.list || []
  } finally {
    clusterLoading.value = false
  }
}

async function requestSummary(record) {
  const res = await getKnowledgeClusterSummary(record.clusterId)
  if (res.code !== 0) return
  record.summary = res.data?.summary || ''
}

function handleTabChange(key) {
  if (key === 'review') fetchCandidates()
  if (key === 'cluster') fetchClusters()
}

watch(
  () => props.activeTab,
  (key) => {
    if (key === innerTab.value) return
    innerTab.value = key
    handleTabChange(key)
  },
)

watch(
  () => props.agentId,
  () => {
    filePage.value = 1
    fetchFiles()
  },
)

onMounted(fetchFiles)
</script>

<template>
  <div>
    <a-tabs v-model:active-key="innerTab" :class="{ 'panel-no-tabs': !showTabs }" @change="handleTabChange">
      <a-tab-pane key="files" tab="知识文件">
        <div class="flex items-center gap-12 mb-12">
          <a-input
            v-model:value="fileKeyword"
            placeholder="文件名"
            allow-clear
            style="width: 220px"
            @press-enter="filePage = 1; fetchFiles()"
          />
          <a-button type="primary" @click="filePage = 1; fetchFiles()">查询</a-button>
          <a-button @click="fileKeyword = ''; filePage = 1; fetchFiles()">
            <template #icon><ReloadOutlined /></template>
            重置
          </a-button>
          <div class="flex-1"></div>
          <a-upload :show-upload-list="false" :custom-request="handleUpload" accept=".txt,.md,.csv,.json">
            <a-button type="primary" :loading="uploading">上传文件</a-button>
          </a-upload>
        </div>
        <a-table
          :data-source="files"
          :columns="fileColumns"
          :loading="fileLoading"
          row-key="id"
          bordered
          size="middle"
          :pagination="filePagination"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'fileSize'">{{ formatSize(record.fileSize) }}</template>
            <template v-else-if="column.key === 'status'">
              <a-tag :color="statusColor[record.status] || 'default'">
                {{ record.status }} {{ record.progressPercent ? `${record.progressPercent}%` : '' }}
              </a-tag>
            </template>
            <template v-else-if="column.key === 'uploadedAt'">{{ formatTs(record.uploadedAt) }}</template>
            <template v-else-if="column.key === 'action'">
              <a-space :size="8">
                <a-button type="link" size="small" class="p-0" @click="openChunks(record)">分块</a-button>
                <a-button type="link" size="small" class="p-0" danger @click="handleDeleteFile(record)">
                  <template #icon><DeleteOutlined /></template>
                  删除
                </a-button>
              </a-space>
            </template>
          </template>
          <template #emptyText>
            <a-empty v-if="!fileLoading" description="暂无知识文件" />
          </template>
        </a-table>
      </a-tab-pane>

      <a-tab-pane key="review" tab="知识审核">
        <div class="flex items-center gap-12 mb-12">
          <a-select v-model:value="candidateStatus" :options="candidateStatusOptions" style="width: 140px" @change="candidatePage = 1; fetchCandidates()" />
          <a-button type="primary" @click="candidatePage = 1; fetchCandidates()">刷新</a-button>
          <div class="flex-1"></div>
          <a-button type="primary" :loading="publishing" @click="handlePublish">发布全部已通过</a-button>
        </div>
        <a-table
          :data-source="candidates"
          :columns="candidateColumns"
          :loading="candidateLoading"
          row-key="id"
          bordered
          size="middle"
          :pagination="candidatePagination"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'status'">
              <a-tag>{{ record.status }}</a-tag>
            </template>
            <template v-else-if="column.key === 'createdAt'">{{ formatTs(record.createdAt) }}</template>
            <template v-else-if="column.key === 'action'">
              <a-space :size="8">
                <a-button type="link" size="small" class="p-0" @click="openReview(record, 'approve')">通过</a-button>
                <a-button type="link" size="small" class="p-0" danger @click="openReview(record, 'reject')">驳回</a-button>
              </a-space>
            </template>
          </template>
          <template #emptyText>
            <a-empty v-if="!candidateLoading" description="暂无知识候选" />
          </template>
        </a-table>
      </a-tab-pane>

      <a-tab-pane key="cluster" tab="盲区聚类">
        <div class="flex items-center gap-12 mb-12">
          <a-button type="primary" @click="fetchClusters">重新分析</a-button>
        </div>
        <a-table
          :data-source="clusters"
          :columns="clusterColumns"
          :loading="clusterLoading"
          row-key="clusterId"
          bordered
          size="middle"
          :pagination="false"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'action'">
              <a-button type="link" size="small" class="p-0" @click="requestSummary(record)">生成摘要</a-button>
            </template>
          </template>
          <template #emptyText>
            <a-empty v-if="!clusterLoading" description="暂无聚类数据" />
          </template>
        </a-table>
      </a-tab-pane>
    </a-tabs>

    <a-drawer v-model:open="chunkOpen" placement="right" :size="720" :title="`分块预览 - ${chunkFile?.filename || ''}`" :mask="{ closable: false }">
      <a-spin :spinning="chunkLoading">
        <div v-for="c in chunks" :key="c.id" class="mb-12">
          <div class="mb-4" style="color: #999; font-size: 12px">#{{ c.chunkIndex }} · {{ c.charCount }} 字符</div>
          <div style="white-space: pre-wrap; background: #fafafa; padding: 8px; border-radius: 4px">{{ c.content }}</div>
        </div>
        <a-empty v-if="!chunkLoading && !chunks.length" description="暂无分块" />
      </a-spin>
    </a-drawer>

    <a-modal v-model:open="reviewOpen" :title="reviewForm.action === 'approve' ? '通过知识候选' : '驳回知识候选'" :width="620">
      <a-form layout="vertical">
        <a-form-item label="问题">
          <a-textarea v-model:value="reviewForm.editedQ" :rows="2" :disabled="reviewForm.action === 'reject'" />
        </a-form-item>
        <a-form-item label="答案">
          <a-textarea v-model:value="reviewForm.editedA" :rows="5" :disabled="reviewForm.action === 'reject'" />
        </a-form-item>
      </a-form>
      <template #footer>
        <a-space>
          <a-button @click="reviewOpen = false">取消</a-button>
          <a-button type="primary" :loading="reviewSaving" @click="submitReview">确定</a-button>
        </a-space>
      </template>
    </a-modal>
  </div>
</template>

<style scoped>
/* 由父页面提供 tab 导航时隐藏内部 tabs 头部，避免「卡片 + 多 Tab」的聚合感 */
.panel-no-tabs :deep(.ant-tabs-nav) { display: none; }
.panel-no-tabs :deep(.ant-tabs-content-holder) { margin-top: 0; }
</style>

<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { App } from 'antdv-next'
import { DeleteOutlined, InboxOutlined, ReloadOutlined, UploadOutlined } from '@antdv-next/icons'
import {
  deleteKnowledgeFile,
  getFileChunks,
  getFileProgress,
  getKnowledgeFiles,
  uploadKnowledgeFile,
} from '@/api/customer/ent/csKnowledge.js'

const props = defineProps({ agentId: { type: Number, required: true } })
const { message, modal } = App.useApp()

const files = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(20)
const keyword = ref('')
const loading = ref(false)
const sourceFilter = ref('')

const columns = [
  { title: '文件名', dataIndex: 'filename', key: 'filename' },
  { title: '大小', key: 'fileSize', width: 100 },
  { title: '格式', dataIndex: 'fileFormat', key: 'fileFormat', width: 80 },
  { title: '来源', key: 'source', width: 100 },
  { title: '切分策略', key: 'chunkingStrategy', width: 130 },
  { title: '状态', key: 'status', width: 160 },
  { title: '上传时间', key: 'uploadedAt', width: 170 },
  { title: '操作', key: 'action', width: 160, align: 'center' },
]

const pagination = computed(() => ({
  current: page.value,
  pageSize: pageSize.value,
  total: total.value,
  showTotal: (t) => `共 ${t} 条`,
  onChange: (cur, size) => {
    page.value = cur
    pageSize.value = size
    fetchFiles()
  },
}))

const filteredFiles = computed(() => {
  if (!sourceFilter.value) return files.value
  return files.value.filter((f) => (f.knowledgeSource || 'enterprise') === sourceFilter.value)
})

function formatSize(size) {
  const n = Number(size || 0)
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`
  return `${(n / 1024 / 1024).toFixed(1)} MB`
}

function formatTs(ts) {
  if (!ts) return '-'
  const d = new Date(ts * 1000)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`
}

function sourceText(source) {
  return { enterprise: '手动上传', admin: '平台导入', qa: 'QA' }[source] || source || '-'
}

function statusColor(status) {
  if (status === 'completed') return 'green'
  if (status === 'failed') return 'red'
  return 'gold'
}

function statusText(file) {
  if (file.status === 'uploading' || file.status === 'processing') {
    return file.progressPercent ? `处理中 ${file.progressPercent}%` : file.processingStep || '处理中'
  }
  if (file.status === 'completed') return '已完成'
  if (file.status === 'failed') return '失败'
  return file.status || '-'
}

async function fetchFiles() {
  loading.value = true
  try {
    const res = await getKnowledgeFiles({
      agentId: props.agentId,
      keyword: keyword.value || undefined,
      page: page.value,
      pageSize: pageSize.value,
    })
    if (res.code !== 0) return
    files.value = res.data?.list || []
    total.value = res.data?.total || 0
    ensurePolling()
  } finally {
    loading.value = false
  }
}

function handleSearch() {
  page.value = 1
  fetchFiles()
}

// ---------- 进度轮询 ----------
let pollTimer = null
const polling = ref(false)

function hasProcessing() {
  return files.value.some((f) => f.status === 'uploading' || f.status === 'processing')
}

function ensurePolling() {
  if (!hasProcessing()) {
    stopPolling()
    return
  }
  if (pollTimer) return
  pollTimer = setInterval(async () => {
    if (!hasProcessing()) {
      stopPolling()
      return
    }
    for (const file of files.value.filter((f) => f.status === 'uploading' || f.status === 'processing')) {
      try {
        const res = await getFileProgress(props.agentId, file.id)
        if (res.code !== 0) continue
        file.status = res.data?.status || file.status
        file.processingStep = res.data?.processingStep || ''
        file.progressPercent = res.data?.progressPercent || 0
        file.errorMessage = res.data?.errorMessage || ''
      } catch {
        // 轮询失败忽略
      }
    }
    if (!hasProcessing()) stopPolling()
  }, 3000)
}

function stopPolling() {
  if (pollTimer) {
    clearInterval(pollTimer)
    pollTimer = null
  }
}

onMounted(fetchFiles)
onUnmounted(stopPolling)

// ---------- 上传 ----------
const uploadOpen = ref(false)
const uploading = ref(false)
const pendingFiles = ref([])
const chunkingStrategy = ref('recursive')
const chunkSize = ref(500)
const chunkOverlap = ref(50)

const strategyOptions = [
  { value: 'recursive', label: '递归切分（推荐）' },
  { value: 'fixed', label: '固定长度切分' },
  { value: 'paragraph', label: '按段落切分' },
  { value: 'sentence', label: '按句子切分' },
  { value: 'table_row', label: '按表格行切分（CSV）' },
]

const overlapMax = computed(() => Math.floor(chunkSize.value * 0.5))
const overlapError = computed(() => chunkOverlap.value > overlapMax.value)

function openUpload() {
  pendingFiles.value = []
  chunkingStrategy.value = 'recursive'
  chunkSize.value = 500
  chunkOverlap.value = 50
  uploadOpen.value = true
}

function handleFileSelect(file) {
  const name = (file.name || '').toLowerCase()
  if (!/\.(txt|md|csv|json)$/.test(name)) {
    message.warning('当前仅支持 txt / md / csv / json')
    return false
  }
  pendingFiles.value.push(file)
  return false
}

function removePending(index) {
  pendingFiles.value.splice(index, 1)
}

async function submitUpload() {
  if (!pendingFiles.value.length) {
    message.warning('请选择文件')
    return
  }
  if (overlapError.value) {
    message.warning('重叠长度不能超过分块长度的一半')
    return
  }
  uploading.value = true
  let success = 0
  let failed = 0
  try {
    for (const file of pendingFiles.value) {
      try {
        const res = await uploadKnowledgeFile(props.agentId, file, {
          chunkingStrategy: chunkingStrategy.value,
          chunkSize: chunkSize.value,
          chunkOverlap: chunkOverlap.value,
        })
        if (res.code === 0 && res.data?.status !== 'failed') success++
        else failed++
      } catch {
        failed++
      }
    }
    message.info(`上传完成：成功 ${success}，失败 ${failed}`)
    uploadOpen.value = false
    page.value = 1
    await fetchFiles()
  } finally {
    uploading.value = false
  }
}

// ---------- 分块查看 ----------
const chunksOpen = ref(false)
const chunksLoading = ref(false)
const chunks = ref([])
const chunksFile = ref(null)

async function showChunks(file) {
  if (file.status !== 'completed') {
    message.warning('文件尚未处理完成')
    return
  }
  chunksFile.value = file
  chunksOpen.value = true
  chunksLoading.value = true
  try {
    const res = await getFileChunks(props.agentId, file.id)
    if (res.code !== 0) return
    chunks.value = res.data?.list || []
  } finally {
    chunksLoading.value = false
  }
}

// ---------- 删除 ----------
function removeFile(file) {
  modal.confirm({
    title: '确认删除',
    content: `确定删除知识文件「${file.filename}」吗？`,
    okText: '确定',
    cancelText: '取消',
    okButtonProps: { danger: true },
    onOk: async () => {
      const res = await deleteKnowledgeFile(props.agentId, file.id)
      if (res.code !== 0) return
      message.success('已删除')
      fetchFiles()
    },
  })
}
</script>

<template>
  <div>
    <a-alert
      type="info"
      show-icon
      message="当前支持 txt / md / csv / json；上传后会按选择的策略切分并写入向量库。"
      style="margin-bottom: 12px"
    />

    <div class="flex items-center gap-12 mb-12 flex-wrap">
      <a-button type="primary" @click="openUpload">
        <template #icon><UploadOutlined /></template>
        上传文件
      </a-button>
      <a-select
        v-model:value="sourceFilter"
        :options="[
          { value: '', label: '全部来源' },
          { value: 'enterprise', label: '手动上传' },
          { value: 'admin', label: '平台导入' },
        ]"
        style="width: 150px"
      />
      <a-input v-model:value="keyword" placeholder="按文件名搜索" allow-clear style="width: 220px" @press-enter="handleSearch" />
      <a-button type="primary" @click="handleSearch">查询</a-button>
      <a-button @click="keyword = ''; handleSearch()">
        <template #icon><ReloadOutlined /></template>
        重置
      </a-button>
    </div>

    <a-table :data-source="filteredFiles" :columns="columns" :loading="loading" row-key="id" bordered size="middle" :pagination="pagination">
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'fileSize'">{{ formatSize(record.fileSize) }}</template>
        <template v-else-if="column.key === 'source'">{{ sourceText(record.knowledgeSource) }}</template>
        <template v-else-if="column.key === 'chunkingStrategy'">{{ record.chunkingStrategy || '-' }}</template>
        <template v-else-if="column.key === 'status'">
          <a-tooltip :title="record.errorMessage || ''">
            <a-tag :color="statusColor(record.status)">{{ statusText(record) }}</a-tag>
          </a-tooltip>
        </template>
        <template v-else-if="column.key === 'uploadedAt'">{{ formatTs(record.uploadedAt) }}</template>
        <template v-else-if="column.key === 'action'">
          <a-space :size="4">
            <a-button type="link" size="small" class="p-0" :disabled="record.status !== 'completed'" @click="showChunks(record)">
              查看分块
            </a-button>
            <a-button type="link" size="small" class="p-0" danger @click="removeFile(record)">
              <template #icon><DeleteOutlined /></template>
              删除
            </a-button>
          </a-space>
        </template>
      </template>
    </a-table>

    <a-modal v-model:open="uploadOpen" title="上传知识文件" :width="640" :mask="{ closable: false }">
      <a-upload-dragger :multiple="true" :before-upload="handleFileSelect" accept=".txt,.md,.csv,.json" :show-upload-list="false">
        <p class="ant-upload-drag-icon"><InboxOutlined /></p>
        <p class="ant-upload-text">点击或拖拽文件到此处</p>
        <p class="ant-upload-hint">支持 txt / md / csv / json，可多选</p>
      </a-upload-dragger>

      <div v-if="pendingFiles.length" class="pending-list">
        <div v-for="(file, index) in pendingFiles" :key="index" class="pending-item">
          <span>{{ file.name }}</span>
          <a-button type="link" size="small" danger @click="removePending(index)">移除</a-button>
        </div>
      </div>

      <a-form layout="vertical" style="margin-top: 16px">
        <a-form-item label="切分策略">
          <a-select v-model:value="chunkingStrategy" :options="strategyOptions" />
        </a-form-item>
        <div class="flex gap-16">
          <a-form-item label="分块长度" style="flex: 1">
            <a-input-number v-model:value="chunkSize" :min="100" :max="2000" :step="100" style="width: 100%" />
          </a-form-item>
          <a-form-item label="重叠长度" style="flex: 1">
            <a-input-number v-model:value="chunkOverlap" :min="0" :max="overlapMax" :step="10" style="width: 100%" />
            <div v-if="overlapError" class="error-text">重叠长度不能超过分块长度的一半</div>
          </a-form-item>
        </div>
      </a-form>
      <template #footer>
        <a-space>
          <a-button @click="uploadOpen = false">取消</a-button>
          <a-button type="primary" :loading="uploading" :disabled="!pendingFiles.length || overlapError" @click="submitUpload">
            上传
          </a-button>
        </a-space>
      </template>
    </a-modal>

    <a-drawer v-model:open="chunksOpen" placement="right" :size="720" :title="`分块预览 · ${chunksFile?.filename || ''}`" :mask="{ closable: false }">
      <a-spin :spinning="chunksLoading">
        <div v-for="chunk in chunks" :key="chunk.id" class="chunk-item">
          <div class="chunk-meta">
            <span>#{{ chunk.chunkIndex }}</span>
            <span>{{ chunk.charCount }} 字符</span>
          </div>
          <div class="chunk-content">{{ chunk.content }}</div>
        </div>
        <a-empty v-if="!chunksLoading && !chunks.length" description="暂无分块" />
      </a-spin>
    </a-drawer>
  </div>
</template>

<style scoped>
.pending-list {
  margin-top: 12px;
  max-height: 150px;
  overflow-y: auto;
}
.pending-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 4px 8px;
  font-size: 13px;
  border-bottom: 1px solid #f0f0f0;
}
.error-text {
  color: #ff4d4f;
  font-size: 12px;
  margin-top: 4px;
}
.chunk-item {
  border: 1px solid #f0f0f0;
  border-radius: 8px;
  padding: 12px;
  margin-bottom: 8px;
}
.chunk-meta {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  color: #8a8d93;
  margin-bottom: 6px;
}
.chunk-content {
  font-size: 13px;
  color: #606266;
  line-height: 1.6;
  white-space: pre-wrap;
  word-break: break-word;
}
</style>

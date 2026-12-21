<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { App } from 'antdv-next'
import { DeleteOutlined, ReloadOutlined, UploadOutlined } from '@antdv-next/icons'
import dayjs from 'dayjs'
import {
  deleteKnowledgeFile,
  getKnowledgeFiles,
  uploadKnowledgeFile,
} from '@/api/customer/admin/csKnowledge.js'

const props = defineProps({ agentId: { type: Number, required: true } })
const { message, modal } = App.useApp()

const loading = ref(false)
const files = ref([])
const prevStatus = ref(new Map())
let pollTimer = null
const POLL_INTERVAL_MS = 3000

const statusText = {
  uploading: '上传中',
  processing: '处理中',
  completed: '完成',
  failed: '失败',
}
const statusColor = {
  uploading: 'blue',
  processing: 'blue',
  completed: 'green',
  failed: 'red',
}

const columns = [
  { title: '文件名', dataIndex: 'filename', key: 'filename', ellipsis: true },
  { title: '大小', key: 'fileSize', width: 100, align: 'center' },
  { title: '格式', dataIndex: 'fileFormat', key: 'fileFormat', width: 80, align: 'center' },
  { title: '分块策略', key: 'chunkingStrategy', width: 150 },
  { title: '状态', key: 'status', width: 120, align: 'center' },
  { title: '上传时间', key: 'uploadedAt', width: 170 },
  { title: '操作', key: 'action', width: 80, align: 'center' },
]

function formatSize(bytes) {
  if (!bytes) return '0 B'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

function formatTs(ts) {
  return ts ? dayjs(ts * 1000).format('YYYY-MM-DD HH:mm:ss') : '-'
}

async function fetchFiles() {
  loading.value = true
  try {
    const pageSize = 100
    let page = 1
    let all = []
    let total = 0
    for (;;) {
      const res = await getKnowledgeFiles({ agentId: props.agentId, page, pageSize })
      if (res.code !== 0) return
      const chunk = res.data?.list || []
      total = Number(res.data?.total || 0)
      all = all.concat(chunk)
      if (!chunk.length || all.length >= total || page >= 100) break
      page++
    }
    let processing = false
    for (const file of all) {
      const prev = prevStatus.value.get(file.id)
      if (prev && prev !== 'completed' && file.status === 'completed') {
        message.success(`「${file.filename}」向量化完成`)
      } else if (prev && prev !== 'failed' && file.status === 'failed') {
        message.error(`「${file.filename}」向量化失败：${file.errorMessage || '请稍后重试'}`)
      }
      prevStatus.value.set(file.id, file.status)
      if (file.status === 'uploading' || file.status === 'processing') processing = true
    }
    files.value = all
    if (!processing) stopPolling()
  } finally {
    loading.value = false
  }
}

function startPolling() {
  stopPolling()
  pollTimer = setInterval(() => fetchFiles(), POLL_INTERVAL_MS)
}

function stopPolling() {
  if (pollTimer !== null) {
    clearInterval(pollTimer)
    pollTimer = null
  }
}

function handleDelete(record) {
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

// ---------- 上传 ----------
const uploadOpen = ref(false)
const uploadMode = ref('single')
const selectedFile = ref(null)
const batchFiles = ref([])
const batchFileType = ref('')
const chunkingStrategy = ref('recursive')
const chunkSize = ref(500)
const chunkOverlap = ref(50)
const uploading = ref(false)
const uploadProgress = ref({ current: 0, total: 0 })

const uploadModeOptions = [
  { value: 'single', label: '单文件上传' },
  { value: 'batch', label: '批量上传' },
]

const fileTypes = [
  { value: '.pdf,.docx', label: '文档类（PDF、DOCX）', accept: '.pdf,.docx' },
  { value: '.txt', label: '纯文本（TXT）', accept: '.txt' },
  { value: '.csv,.xlsx', label: '表格类（CSV、XLSX）', accept: '.csv,.xlsx' },
]

const commonStrategies = [
  { value: 'recursive', label: '递归字符分块', desc: '智能递归分割，优先按段落、句子等自然边界切分', recommended: true },
  { value: 'fixed', label: '固定大小分块', desc: '按固定字符数切分，适用于结构均匀的纯文本' },
  { value: 'paragraph', label: '按段落分块', desc: '按空行分割，适用于段落结构清晰的文档' },
  { value: 'sentence', label: '按句子分块', desc: '按句号、问号、感叹号分割，适用于细粒度检索' },
  { value: 'table_row', label: '按表格行分块', desc: '每行数据作为独立分块，适用于 CSV、Excel' },
]
const excelStrategies = [
  { value: 'table_row_with_header', label: '按行分块（含表头）', desc: '每行拼接表头字段名，最适合 FAQ 类表格', recommended: true },
  { value: 'table_row', label: '按行分块（纯数据）', desc: '每行作为独立分块，不含表头' },
  { value: 'table_sheet', label: '按工作表分块', desc: '每个工作表作为一个分块' },
  { value: 'recursive', label: '递归字符分块', desc: '转为文本后按字符递归分割' },
]
const docStrategies = [
  { value: 'recursive', label: '递归字符分块', desc: '智能递归分割，最适合大多数文档', recommended: true },
  { value: 'paragraph', label: '按段落分块', desc: '按空行分割，适合章节结构清晰的文档' },
  { value: 'sentence', label: '按句子分块', desc: '按标点分割，适合 FAQ 类文档' },
  { value: 'fixed', label: '固定大小分块', desc: '按固定字符数切分' },
]

function fileExt(name) {
  return `.${String(name || '').split('.').pop()?.toLowerCase() || ''}`
}

const batchAccept = computed(() => {
  const found = fileTypes.find((t) => t.value === batchFileType.value)
  return found ? found.accept : '.pdf,.txt,.docx,.csv,.xlsx'
})

const currentStrategies = computed(() => {
  if (uploadMode.value === 'batch') {
    if (batchFileType.value === '.csv,.xlsx') return excelStrategies
    if (batchFileType.value === '.pdf,.docx') return docStrategies
    return commonStrategies
  }
  if (!selectedFile.value) return commonStrategies
  const ext = fileExt(selectedFile.value.name)
  if (ext === '.xlsx' || ext === '.csv') return excelStrategies
  if (ext === '.docx' || ext === '.pdf') return docStrategies
  return commonStrategies
})

const showChunkParams = computed(
  () => !['table_row', 'table_row_with_header', 'table_sheet'].includes(chunkingStrategy.value),
)
const overlapMax = computed(() => Math.floor(chunkSize.value * 0.5))

function resetUpload() {
  uploadMode.value = 'single'
  selectedFile.value = null
  batchFiles.value = []
  batchFileType.value = ''
  chunkingStrategy.value = 'recursive'
  chunkSize.value = 500
  chunkOverlap.value = 50
  uploadProgress.value = { current: 0, total: 0 }
}

function openUpload() {
  resetUpload()
  uploadOpen.value = true
}

function onSelectSingle(file) {
  selectedFile.value = file
  const ext = fileExt(file.name)
  chunkingStrategy.value = ext === '.xlsx' || ext === '.csv' ? 'table_row_with_header' : 'recursive'
  return false
}

function onFileTypeChange() {
  batchFiles.value = []
  chunkingStrategy.value = batchFileType.value === '.csv,.xlsx' ? 'table_row_with_header' : 'recursive'
}

function onSelectBatch(file) {
  batchFiles.value.push(file)
  return false
}

function removeBatchFile(index) {
  batchFiles.value.splice(index, 1)
}

async function doUpload(file) {
  return uploadKnowledgeFile(props.agentId, file, {
    chunkingStrategy: chunkingStrategy.value,
    chunkSize: chunkSize.value,
    chunkOverlap: chunkOverlap.value,
  })
}

async function submitUpload() {
  if (uploadMode.value === 'single') {
    if (!selectedFile.value) {
      message.warning('请选择文件')
      return
    }
  } else {
    if (!batchFileType.value) {
      message.warning('请先选择文件类型')
      return
    }
    if (!batchFiles.value.length) {
      message.warning('请选择文件')
      return
    }
  }
  if (chunkOverlap.value > overlapMax.value) {
    message.error('重叠大小不能超过分块大小的 50%')
    return
  }
  uploading.value = true
  try {
    if (uploadMode.value === 'single') {
      const res = await doUpload(selectedFile.value)
      if (res.code !== 0) return
      message.info('已加入处理队列')
    } else {
      const total = batchFiles.value.length
      uploadProgress.value = { current: 0, total }
      let success = 0
      for (const file of batchFiles.value) {
        uploadProgress.value.current++
        const res = await doUpload(file)
        if (res.code === 0) success++
      }
      message.info(`已入队 ${success}，失败 ${total - success}`)
    }
    uploadOpen.value = false
    await fetchFiles()
    startPolling()
  } finally {
    uploading.value = false
  }
}

onMounted(async () => {
  await fetchFiles()
  if (files.value.some((f) => f.status === 'uploading' || f.status === 'processing')) startPolling()
})

onBeforeUnmount(stopPolling)
</script>

<template>
  <div>
    <a-alert
      type="info"
      show-icon
      message="仅支持简体中文知识库，其他语言内容无法正确识别和检索"
      class="mb-12"
    />
    <div class="flex items-center gap-12 mb-12">
      <a-button type="primary" @click="openUpload">
        <template #icon><UploadOutlined /></template>
        上传文件
      </a-button>
      <a-button @click="fetchFiles">
        <template #icon><ReloadOutlined /></template>
        刷新
      </a-button>
    </div>

    <a-table
      :data-source="files"
      :columns="columns"
      :loading="loading"
      row-key="id"
      bordered
      size="small"
      :pagination="false"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'fileSize'">{{ formatSize(record.fileSize) }}</template>
        <template v-else-if="column.key === 'chunkingStrategy'">{{ record.chunkingStrategy || 'recursive' }}</template>
        <template v-else-if="column.key === 'status'">
          <a-tooltip v-if="record.status === 'failed' && record.errorMessage" :title="record.errorMessage">
            <a-tag :color="statusColor[record.status] || 'default'">{{ statusText[record.status] || record.status }}</a-tag>
          </a-tooltip>
          <a-tag v-else :color="statusColor[record.status] || 'default'">
            {{ statusText[record.status] || record.status }}
          </a-tag>
        </template>
        <template v-else-if="column.key === 'uploadedAt'">{{ formatTs(record.uploadedAt) }}</template>
        <template v-else-if="column.key === 'action'">
          <a-button type="link" size="small" class="p-0" danger @click="handleDelete(record)">
            <template #icon><DeleteOutlined /></template>
          </a-button>
        </template>
      </template>
      <template #emptyText>
        <a-empty v-if="!loading" description="暂无知识库文件" />
      </template>
    </a-table>

    <a-modal
      v-model:open="uploadOpen"
      title="上传知识库文件"
      :width="640"
      :mask="{ closable: false }"
      destroy-on-hidden
    >
      <a-alert
        type="info"
        show-icon
        message="仅支持简体中文知识库，其他语言内容无法正确识别和检索"
        class="mb-16"
      />
      <a-radio-group v-model:value="uploadMode" :options="uploadModeOptions" option-type="button" class="mb-16" />

      <template v-if="uploadMode === 'single'">
        <div class="section-label">选择文件</div>
        <a-upload-dragger :show-upload-list="false" :before-upload="onSelectSingle" accept=".pdf,.txt,.docx,.csv,.xlsx">
          <div v-if="selectedFile" style="padding: 16px">
            <div style="font-size: 14px">{{ selectedFile.name }}</div>
            <div class="c-secondary" style="font-size: 12px; margin-top: 4px">点击重新选择</div>
          </div>
          <div v-else style="padding: 24px">
            <div style="font-size: 14px">将文件拖到此处，或点击选择</div>
            <div class="c-secondary" style="font-size: 12px; margin-top: 4px">
              仅支持简体中文知识库 · PDF、TXT、DOCX、CSV、XLSX
            </div>
          </div>
        </a-upload-dragger>
      </template>

      <template v-else>
        <div class="section-label">1. 选择文件类型</div>
        <a-radio-group v-model:value="batchFileType" :options="fileTypes" option-type="button" @change="onFileTypeChange" />
        <template v-if="batchFileType">
          <div class="section-label mt-16">2. 选择文件（可多选）</div>
          <a-upload-dragger :show-upload-list="false" :before-upload="onSelectBatch" :accept="batchAccept" multiple>
            <div style="padding: 20px">
              <div style="font-size: 14px">将文件拖到此处，或点击选择（支持多选）</div>
              <div class="c-secondary" style="font-size: 12px; margin-top: 4px">已选 {{ batchFiles.length }} 个文件</div>
            </div>
          </a-upload-dragger>
          <div v-if="batchFiles.length" class="mt-8" style="max-height: 150px; overflow-y: auto">
            <div
              v-for="(f, idx) in batchFiles"
              :key="idx"
              class="flex items-center justify-between"
              style="padding: 4px 8px; font-size: 13px; border-bottom: 1px solid #f0f0f0"
            >
              <span>{{ f.name }}</span>
              <a-button type="link" size="small" danger class="p-0" @click="removeBatchFile(idx)">移除</a-button>
            </div>
          </div>
        </template>
      </template>

      <template v-if="uploadMode === 'single' ? selectedFile : batchFileType">
        <div class="section-label mt-16">
          分块策略
          <span class="c-secondary" style="font-weight: 400; font-size: 12px">（已根据文件类型推荐）</span>
        </div>
        <a-radio-group v-model:value="chunkingStrategy" style="width: 100%">
          <div v-for="s in currentStrategies" :key="s.value" style="display: flex; align-items: flex-start; gap: 8px; padding: 6px 0">
            <a-radio :value="s.value">{{ s.label }}</a-radio>
            <a-tag v-if="s.recommended" color="green" style="margin-top: 2px">推荐</a-tag>
            <span class="c-secondary" style="font-size: 12px; margin-top: 4px">{{ s.desc }}</span>
          </div>
        </a-radio-group>
      </template>

      <template v-if="showChunkParams && (uploadMode === 'single' ? selectedFile : batchFileType)">
        <div class="section-label mt-16">参数配置</div>
        <a-row :gutter="24">
          <a-col :span="12">
            <div class="c-secondary mb-8" style="font-size: 13px">分块大小 (chunk_size)</div>
            <a-input-number v-model:value="chunkSize" :min="100" :max="2000" :step="100" style="width: 100%" />
          </a-col>
          <a-col :span="12">
            <div class="c-secondary mb-8" style="font-size: 13px">重叠大小 (chunk_overlap)</div>
            <a-input-number v-model:value="chunkOverlap" :min="0" :max="overlapMax" :step="10" style="width: 100%" />
            <div v-if="chunkOverlap > overlapMax" class="c-error" style="font-size: 12px; margin-top: 4px">
              重叠大小不能超过分块大小的 50%（最大 {{ overlapMax }}）
            </div>
          </a-col>
        </a-row>
      </template>

      <div v-if="uploading && uploadMode === 'batch'" class="mt-12">
        <a-progress
          :percent="Math.round((uploadProgress.current / (uploadProgress.total || 1)) * 100)"
          :format="() => `${uploadProgress.current} / ${uploadProgress.total}`"
        />
      </div>

      <template #footer>
        <a-space>
          <a-button @click="uploadOpen = false">取消</a-button>
          <a-button type="primary" :loading="uploading" @click="submitUpload">
            {{ uploadMode === 'batch' ? `上传 (${batchFiles.length})` : '上传' }}
          </a-button>
        </a-space>
      </template>
    </a-modal>
  </div>
</template>

<style scoped>
.section-label {
  font-size: 14px;
  font-weight: 600;
  margin-bottom: 8px;
}
.c-error {
  color: #ff4d4f;
}
</style>

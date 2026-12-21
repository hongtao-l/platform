<template>
  <!-- 紧凑模式：小按钮 + 文件列表，适合回复框等轻量场景 -->
  <div v-if="compact" class="batch-upload-compact">
    <a-upload
      class="batch-upload"
      multiple
      :action="action"
      :headers="uploadHeader"
      :accept="accept || undefined"
      :max-count="maxCount > 0 ? maxCount : undefined"
      :disabled="disabled"
      :before-upload="beforeUpload"
      @change="handleChange"
      @remove="handleRemove"
      v-model:file-list="innerFiles"
    >
      <a-button v-if="showTrigger" type="text" size="small" :disabled="disabled">
        <template #icon><component :is="Icons.PaperClipOutlined" /></template>
        添加附件
      </a-button>
    </a-upload>
    <div v-if="compactTip" class="batch-upload-compact-tip">{{ compactTip }}</div>
  </div>

  <!-- 默认拖拽模式 -->
  <a-upload-dragger
    v-else
    class="batch-upload"
    multiple
    :action="action"
    :headers="uploadHeader"
    :accept="accept || undefined"
    :max-count="maxCount > 0 ? maxCount : undefined"
    :disabled="disabled"
    :before-upload="beforeUpload"
    @change="handleChange"
    @remove="handleRemove"
    v-model:file-list="innerFiles"
  >
    <template v-if="showTrigger">
      <component :is="Icons[icon] || Icons.UploadOutlined" class="batch-upload-icon" />
      <div class="batch-upload-text">{{ buttonText }}</div>
      <div class="batch-upload-tip" v-if="tipText">{{ tipText }}</div>
    </template>
  </a-upload-dragger>
</template>

<script setup>
import { useAppStore } from '@/stores/app'
import { App } from 'antdv-next'
import * as Icons from '@antdv-next/icons'

const { message } = App.useApp()
const appStore = useAppStore()

const props = defineProps({
  // 后端返回的 URL 数组，如 ["https://cos.xxx/a/b/截图1.png", ...]
  modelValue: {
    type: Array,
    default: () => []
  },
  accept: { type: String, default: '' },
  // 紧凑模式：按钮触发 + 文件列表，不展示大面积拖拽区
  compact: { type: Boolean, default: false },
  maxCount: { type: Number, default: 0 },
  maxSize: { type: Number, default: 0 },
  buttonText: { type: String, default: '点击或拖拽文件上传' },
  icon: { type: String, default: 'UploadOutlined' },
  disabled: { type: Boolean, default: false },
  // 上传接口，默认公共 COS 上传
  uploadUrl: { type: String, default: '/common/uploadCos' }
})

const emit = defineEmits(['update:modelValue'])

// ---------- 上传地址 & 鉴权头 ----------
const action = computed(() => `${import.meta.env.VITE_APP_BASE_API}${props.uploadUrl}`)
const uploadHeader = computed(() => ({ Authorization: appStore.requestToken }))

// ---------- URL → 文件名 ----------
function getFileName(url) {
  const raw = String(url).split('/').pop() || String(url)
  try { return decodeURIComponent(raw) } catch { return raw }
}

// ---------- 内部 fileList（给 a-upload 展示用）----------
const innerFiles = ref([])
let sourceClock = false   // 防止 watch 循环：组件自己更新时跳过外部同步
let exceededShown = false // 超限提示只弹一次

// 外部 modelValue 变化 → 同步到内部 fileList
watch(() => props.modelValue, (urls) => {
  if (sourceClock) { sourceClock = false; return }
  const list = (urls || [])
  // 构建新 fileList，保留已有文件的 uid
  const newFiles = list.map((url, i) => {
    const exist = innerFiles.value.find(f => f.url === url && f.status === 'done')
    if (exist) return exist
    return {
      uid: url,
      name: getFileName(url),
      url,
      status: 'done'
    }
  })
  innerFiles.value = newFiles
}, { immediate: true, deep: true })

// ---------- 提示文本 ----------
const tipText = computed(() => {
  const parts = []
  if (props.accept) {
    const formats = props.accept.split(',').map(s => s.replace(/\./g, '').trim()).join('/')
    parts.push(`支持 ${formats} 格式`)
  }
  if (props.maxSize > 0) parts.push(`单文件≤${props.maxSize}MB`)
  if (props.maxCount > 0) parts.push(`最多${props.maxCount}个`)
  return parts.join('，')
})

const showTrigger = computed(() => {
  if (props.disabled) return false
  if (props.maxCount > 0 && innerFiles.value.filter(f => f.status === 'done').length >= props.maxCount) return false
  return true
})

// 紧凑模式提示：只提示数量/大小，不提示格式
const compactTip = computed(() => {
  const parts = []
  if (props.maxSize > 0) parts.push(`单个≤${props.maxSize}MB`)
  if (props.maxCount > 0) parts.push(`最多${props.maxCount}个`)
  return parts.join('，')
})

// ---------- 事件处理 ----------
function beforeUpload(file) {
  // 格式校验
  if (props.accept) {
    const ext = '.' + file.name.split('.').pop()
    if (!props.accept.split(',').map(s => s.trim()).includes(ext)) {
      const acceptList = props.accept.split(',').map(s => s.replace(/\./g, '').trim()).join('、')
      message.error(`请上传${acceptList}格式的文件`)
      return false
    }
  }
  // 大小校验
  if (props.maxSize > 0 && file.size > props.maxSize * 1024 * 1024) {
    message.warning(`文件大小不能超过 ${props.maxSize}MB`)
    return false
  }
  return true
}

// antdv upload 的 change 事件在每次上传阶段变化时触发，file.status==='done' 表示上传成功
// 此时 file.response 为后端响应
function handleChange({ file, fileList }) {
  // 超过数量限制：antd max-count 会截断/丢弃多余文件，此处仅提示
  if (props.maxCount > 0 && fileList.length > props.maxCount) {
    if (!exceededShown) {
      message.warning(`最多上传 ${props.maxCount} 个文件`)
      exceededShown = true
    }
  } else {
    exceededShown = false
  }
  if (file.status !== 'done') return
  const res = file.response
  if (res && res.code !== 0) {
    message.error(res.message || '上传失败')
    // 移除失败的文件
    innerFiles.value = innerFiles.value.filter(f => f.uid !== file.uid)
    return
  }
  // 获取上传后的 URL 并更新 modelValue
  const rawUrl = res?.data?.fileUrl || res?.data
  if (rawUrl) {
    const url = new URL(rawUrl, location.origin).href
    file.url = url
  }

  sourceClock = true
  const urls = innerFiles.value
    .filter(f => f.url && f.status === 'done')
    .map(f => f.url)
  emit('update:modelValue', urls)
}

function handleRemove(file) {
  sourceClock = true
  const urls = innerFiles.value
    .filter(f => f.uid !== file.uid && f.status === 'done' && f.url)
    .map(f => f.url)
  emit('update:modelValue', urls)
}
</script>

<style scoped>
.batch-upload :deep(.ant-upload) {
  width: 100%;
}

/* 紧凑模式 */
.batch-upload-compact {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
}
.batch-upload-compact :deep(.ant-upload-list) {
  margin-top: 4px;
}
.batch-upload-compact-tip {
  font-size: 12px;
  line-height: 18px;
  color: #bfbfbf;
}

.batch-upload :deep(.ant-upload-drag) {
  width: 100%;
  padding: 24px 16px;
  border: 2px dashed #d9d9d9;
  border-radius: 6px;
  text-align: center;
  cursor: pointer;
  transition: border-color 0.2s;
}

.batch-upload :deep(.ant-upload-drag:hover) {
  border-color: #1677ff;
}

.batch-upload-icon {
  font-size: 40px;
  color: #bfbfbf;
  margin-bottom: 8px;
}

.batch-upload-text {
  font-size: 14px;
  color: #666;
  margin-bottom: 4px;
}

.batch-upload-tip {
  font-size: 12px;
  color: #bfbfbf;
}
</style>

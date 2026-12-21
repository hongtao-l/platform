<template>
  <a-drawer
    :open="open"
    title="发起调试"
    :size="560"
    destroy-on-hidden
    @update:open="(val) => emit('update:open', val)"
    @after-close="handleClosed"
  >
    <div class="debug-run-content">
      <!-- 已配置区域 -->
      <div class="region-info" v-if="(props.regionModels || []).length > 0">
        <div class="region-label">调试区域</div>
        <a-tag
          v-for="rm in props.regionModels"
          :key="rm.CBID"
          style="margin-right: 6px; margin-bottom: 4px"
        >
          {{ rm.RegionName }}
        </a-tag>
      </div>

      <!-- 模拟抓图 -->
      <a-form layout="vertical">
        <a-form-item label="模拟抓图">
          <uploadDragOnceFile
            v-model="uploadedUrl"
            accept="png,jpg,jpeg,gif,webp"
            label="点击或拖拽上传图片"
            hint="支持 jpg/png 等图片格式"
            :splicing-domain="false"
            @success="handleUploadSuccess"
          />
        </a-form-item>
      </a-form>

      <!-- 系统提示词 -->
      <a-form layout="vertical">
        <a-form-item label="系统提示词">
          <a-textarea
            v-model:value="customPrompt"
            :rows="6"
            placeholder="当前 Agent 的系统提示词"
          />
        </a-form-item>
      </a-form>

      <!-- Start debug -->
      <div class="debug-action">
        <a-button type="primary" :loading="debugLoading" @click="handleStartDebug"><template #icon><PlayCircleOutlined /></template>开始调试</a-button>
      </div>

      <!-- Debug result -->
      <div v-if="debugResult" class="debug-result">
        <a-divider />
        <div class="result-title">调试结果</div>
        <pre class="result-content">{{ debugResult.content || debugResult.output || '无结果' }}</pre>
        <a-descriptions
          :items="resultDescriptions"
          :column="3"
          bordered
          size="small"
          style="margin-top: 12px"
        />
      </div>

      <!-- Disclaimer -->
      <div class="disclaimer">
        <a-alert type="warning" :closable="false" show-icon title="内容由AI生成，仅供参考" />
      </div>
    </div>
  </a-drawer>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { App } from 'antdv-next'
import { PlayCircleOutlined } from '@antdv-next/icons'
import { useAppStore } from '@/stores/app.js'
import { runAgentDebug } from '@/api/agent/debug.js'
import uploadDragOnceFile from '@/components/upload/uploadDragOnceFile.vue'

const appStore = useAppStore()

const props = defineProps({
  open: { type: Boolean, default: false },
  agentId: { type: String, default: '' },
  eventPrompt: { type: String, default: '' },
  regionModels: { type: Array, default: () => [] },
})

const emit = defineEmits(['update:open', 'success'])

const { message } = App.useApp()

const debugLoading = ref(false)
const debugResult = ref(null)
const uploadedUrl = ref('')
const uploadedFileName = ref('')
const customPrompt = ref('')

watch(() => props.open, (val) => {
  if (val) {
    customPrompt.value = props.eventPrompt
  }
})

const resultDescriptions = computed(() => {
  if (!debugResult.value) return []
  return [
    { key: 'tokenUsage', label: 'Token 消耗', content: debugResult.value.tokenUsage ?? '-' },
    { key: 'latency', label: '延迟', content: debugResult.value.latency ? debugResult.value.latency + 'ms' : '-' },
    { key: 'traceId', label: 'Trace ID', content: debugResult.value.traceId || '-' },
  ]
})

// 全局拖拽上传组件回调：上传成功时记录文件名
function handleUploadSuccess(file) {
  uploadedFileName.value = file?.name || file?.originFileObj?.name || ''
}

async function handleStartDebug() {
  if (!uploadedUrl.value) {
    message.warning('请先上传图片')
    return
  }
  debugLoading.value = true
  debugResult.value = null
  try {
    const res = await runAgentDebug({ agentId: props.agentId, imageUrl: uploadedUrl.value, imageName: uploadedFileName.value, prompt: customPrompt.value })
    if (res.code === 0 || res.code === 200) {
      debugResult.value = res.data
      emit('success')
    }
  } catch (e) {
    message.error(e.message || e)
  } finally {
    debugLoading.value = false
  }
}

function handleClosed() {
  uploadedUrl.value = ''
  uploadedFileName.value = ''
  debugResult.value = null
  debugLoading.value = false
  customPrompt.value = ''
}

defineExpose({})
</script>

<style scoped>
.debug-run-content {
  padding: 0 8px;
}
.region-info {
  margin-bottom: 16px;
  padding: 12px;
  background: #f5f7fa;
  border-radius: 4px;
}
.region-label {
  font-size: 13px;
  color: #606266;
  margin-bottom: 8px;
}
.debug-action {
  margin-top: 16px;
  text-align: center;
}
.debug-result {
  margin-top: 16px;
}
.result-title {
  font-size: 14px;
  font-weight: 500;
  color: #303133;
  margin-bottom: 8px;
}
.result-content {
  background: #f5f7fa;
  padding: 12px;
  border-radius: 4px;
  font-size: 13px;
  white-space: pre-wrap;
  word-break: break-all;
  max-height: 300px;
  overflow-y: auto;
}
.disclaimer {
  margin-top: 16px;
}
</style>

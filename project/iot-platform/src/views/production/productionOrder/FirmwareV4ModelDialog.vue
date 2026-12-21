<template>
  <a-modal v-model:open="visible" title="产品物模型（V4）" :width="800" :footer="null" destroy-on-hidden>
    <div class="toolbar">
      <span class="tip">V4 物模型 JSON（只读）</span>
      <a-button size="small" @click="handleCopy">复制</a-button>
    </div>
    <pre class="model-json">{{ modelText || '暂无物模型配置' }}</pre>
  </a-modal>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { App } from 'antdv-next'

const props = defineProps({
  open: { type: Boolean, default: false },
  config: { type: [String, Object], default: '' }
})
const emit = defineEmits(['update:open'])
const { message } = App.useApp()

const visible = ref(false)

watch(() => props.open, val => { visible.value = val }, { immediate: true })
watch(visible, val => emit('update:open', val))

const modelText = computed(() => {
  const raw = props.config
  if (!raw) return ''
  try {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw
    return JSON.stringify(parsed, null, 2)
  } catch (e) {
    return typeof raw === 'string' ? raw : JSON.stringify(raw, null, 2)
  }
})

async function handleCopy() {
  if (!modelText.value) return
  try {
    await navigator.clipboard.writeText(modelText.value)
    message.success('已复制')
  } catch (e) {
    message.warning('复制失败，请手动选择文本复制')
  }
}
</script>

<style scoped>
.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}
.tip {
  font-size: 12px;
  color: #94a3b8;
}
.model-json {
  max-height: 560px;
  overflow: auto;
  margin: 0;
  padding: 12px;
  background: #0f172a;
  color: #e2e8f0;
  border-radius: 8px;
  font-size: 12px;
  line-height: 1.6;
  font-family: monospace;
  white-space: pre-wrap;
  word-break: break-all;
}
</style>

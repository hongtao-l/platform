<template>
  <a-modal
    v-model:open="visible"
    title="设备影子配置 (JSON)"
    :width="700"
    :mask="{ closable: false }"
    destroy-on-hidden
  >
    <a-textarea
      :rows="22"
      :value="formattedJson"
      readonly
      class="json-viewer"
    />

    <template #footer>
      <a-button @click="visible = false"><template #icon><CloseOutlined /></template>关闭</a-button>
      <a-button type="primary" @click="copyJson">
        <template #icon><CopyOutlined /></template>
        复制 JSON
      </a-button>
    </template>
  </a-modal>
</template>

<script setup>
import { computed } from 'vue'
import { App } from 'antdv-next'
import { CopyOutlined, CloseOutlined } from '@antdv-next/icons'
import { useClipboard } from '@vueuse/core'

const { message } = App.useApp()

const props = defineProps({
  jsonData: { type: Object, default: () => ({}) },
})

const visible = defineModel('visible', { type: Boolean, default: false })

const { copy: clipboardCopy } = useClipboard()

const formattedJson = computed(() => {
  try {
    return JSON.stringify(props.jsonData, null, 2)
  } catch {
    return '{}'
  }
})

function copyJson() {
  clipboardCopy(formattedJson.value)
  message.success('已复制到剪贴板')
}
</script>

<style scoped>
.json-viewer :deep(.ant-input) {
  font-family: 'Cascadia Code', 'Fira Code', 'JetBrains Mono', Consolas, monospace;
  font-size: 13px;
  line-height: 1.6;
  color: #303133;
  background: #f7f8fa;
  border-radius: 6px;
  resize: none;
}
</style>

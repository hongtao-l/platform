<template>
  <a-modal
    :open="open"
    title="编辑预计 Token"
    width="440px"
    :mask="{ closable: false }"
    destroy-on-hidden
    @update:open="(val) => emit('update:open', val)"
  >
    <a-alert
      type="info"
      :closable="false"
      show-icon
      style="margin-bottom: 20px"
      title="可多次调试Agent获取token使用情况，作为填写预计token依据"
    />

    <a-form layout="vertical">
      <a-form-item label="预计输入 Token（百万）">
        <a-input-number
          v-model:value="inputTokens"
          :min="0"
          :step="0.01"
          :precision="2"
          style="width: 100%"
        />
      </a-form-item>
      <a-form-item label="预计输出 Token（百万）">
        <a-input-number
          v-model:value="outputTokens"
          :min="0"
          :step="0.01"
          :precision="2"
          style="width: 100%"
        />
      </a-form-item>
    </a-form>

    <template #footer>
      <a-button @click="emit('update:open', false)"><template #icon><CloseOutlined /></template>取消</a-button>
      <a-button type="primary" @click="handleSave"><template #icon><CheckOutlined /></template>确定</a-button>
    </template>
  </a-modal>
</template>

<script setup>
import { ref, watch } from 'vue'
import { CloseOutlined, CheckOutlined } from '@antdv-next/icons'

const props = defineProps({
  open: { type: Boolean, default: false },
  row: { type: Object, default: () => ({}) },
})

const emit = defineEmits(['update:open', 'save'])

const inputTokens = ref(0)
const outputTokens = ref(0)

watch(() => props.open, (val) => {
  if (val) {
    inputTokens.value = props.row?.estimatedInputTokens || 0
    outputTokens.value = props.row?.estimatedOutputTokens || 0
  }
})

function handleSave() {
  emit('save', {
    inputTokens: inputTokens.value,
    outputTokens: outputTokens.value,
  })
  emit('update:open', false)
}
</script>

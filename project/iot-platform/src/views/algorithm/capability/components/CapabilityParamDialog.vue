<script setup>
import { ref, reactive, watch } from 'vue'
import { App } from 'antdv-next'
import { CloseOutlined, SaveOutlined } from '@antdv-next/icons'
import { updateAlgorithmCapability } from '@/api/algorithm.js'

const modelValue = defineModel('modelValue', { default: false })
const props = defineProps({
  capability: { type: Object, default: null },
})

const emit = defineEmits(['success'])

const { message } = App.useApp()

const submitting = ref(false)
const form = reactive({
  capabilityJson: '',
})

const capabilityTypeMap = { 1: '属性', 2: '服务', 3: '事件' }

// 打开弹窗时回显能力参数（统一 watch(modelValue)，勿依赖 watch(() => props.capability) 引用变化）
watch(modelValue, (val) => {
  if (val && props.capability) {
    try {
      const parsed = props.capability.capabilityJson ? JSON.parse(props.capability.capabilityJson) : {}
      form.capabilityJson = JSON.stringify(parsed, null, 2)
    } catch {
      form.capabilityJson = props.capability.capabilityJson || ''
    }
  }
})

async function handleSubmit() {
  if (!props.capability) return
  submitting.value = true
  try {
    const res = await updateAlgorithmCapability({
      id: props.capability.id,
      capabilityJson: form.capabilityJson,
    })
    if (res.code === 0) {
      message.success('更新成功')
      modelValue.value = false
      emit('success')
    }
  } catch {
    /* ignore */
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <a-modal
    v-model:open="modelValue"
    title="编辑能力参数"
    :width="840"
    :mask="{ closable: false }"
    destroy-on-hidden
  >
    <a-form v-if="capability" :disabled="submitting" :label-col="{ flex: '90px' }">
      <a-form-item label="类型">
        <a-tag>{{ capabilityTypeMap[capability.capabilityType] || '未知' }}</a-tag>
      </a-form-item>
      <a-form-item label="名称">
        <a-input :value="capability.capabilityName" disabled />
      </a-form-item>
      <a-form-item label="标识符">
        <a-input :value="capability.identifier" disabled />
      </a-form-item>
      <a-form-item label="数据定义">
        <a-textarea
          v-model:value="form.capabilityJson"
          :rows="12"
          placeholder="请输入 JSON 格式的能力定义"
        />
      </a-form-item>
    </a-form>

    <template #footer>
      <a-button @click="modelValue = false"><template #icon><CloseOutlined /></template>取消</a-button>
      <a-button type="primary" :loading="submitting" @click="handleSubmit"><template #icon><SaveOutlined /></template>保存</a-button>
    </template>
  </a-modal>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { App } from 'antdv-next'
import { updateAgent } from '@/api/customer/ent/csAgent.js'

const props = defineProps({ agent: { type: Object, required: true } })
const emit = defineEmits(['refresh'])
const { message } = App.useApp()

const systemPrompt = ref('')
const strategy = ref('')
const clarificationText = ref('')
const savingPrompt = ref(false)
const savingStrategy = ref(false)

const strategyOptions = [
  { value: '', label: '不设置' },
  { value: 'always_ask', label: '总是先确认需求' },
  { value: 'ask_if_low_confidence', label: '不确定时澄清' },
  { value: 'never_ask', label: '不反问' },
]

const previewText = computed(() => clarificationText.value.trim())

watch(
  () => props.agent,
  (agent) => {
    if (!agent) return
    systemPrompt.value = agent.systemPrompt || ''
    strategy.value = agent.clarificationStrategy || ''
    clarificationText.value = agent.clarificationText || ''
  },
  { immediate: true }
)

async function saveSystemPrompt() {
  savingPrompt.value = true
  try {
    const res = await updateAgent({ id: props.agent.id, systemPrompt: systemPrompt.value })
    if (res.code !== 0) return
    message.success('系统提示词已保存')
    emit('refresh')
  } finally {
    savingPrompt.value = false
  }
}

async function saveStrategy() {
  savingStrategy.value = true
  try {
    const res = await updateAgent({
      id: props.agent.id,
      clarificationStrategy: strategy.value,
      clarificationText: clarificationText.value,
    })
    if (res.code !== 0) return
    message.success('追问策略已保存')
    emit('refresh')
  } finally {
    savingStrategy.value = false
  }
}
</script>

<template>
  <div style="max-width: 760px">
    <h4 class="section-title">系统提示词</h4>
    <a-textarea v-model:value="systemPrompt" :rows="8" placeholder="请输入系统提示词" />
    <a-button type="primary" :loading="savingPrompt" style="margin-top: 12px" @click="saveSystemPrompt">
      保存系统提示词
    </a-button>

    <a-divider />

    <h4 class="section-title">追问策略</h4>
    <a-radio-group v-model:value="strategy" class="strategy-group">
      <a-radio v-for="opt in strategyOptions" :key="opt.value" :value="opt.value">{{ opt.label }}</a-radio>
    </a-radio-group>

    <div class="field-block">
      <div class="field-label">追问话术（可选）</div>
      <a-textarea v-model:value="clarificationText" :rows="4" placeholder="配置该策略下 AI 的追问话术模板" />
    </div>

    <div v-if="previewText" class="preview-box">{{ previewText }}</div>

    <a-button type="primary" :loading="savingStrategy" style="margin-top: 12px" @click="saveStrategy">
      保存追问策略
    </a-button>
  </div>
</template>

<style scoped>
.section-title {
  margin: 0 0 12px;
}
.strategy-group {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.preview-box {
  margin-top: 12px;
  padding: 12px;
  background: #f5f7fa;
  border-radius: 8px;
  font-size: 13px;
  color: #606266;
  white-space: pre-wrap;
}
.field-block {
  margin-top: 16px;
}
.field-label {
  font-size: 13px;
  color: #606266;
  margin-bottom: 6px;
}
</style>

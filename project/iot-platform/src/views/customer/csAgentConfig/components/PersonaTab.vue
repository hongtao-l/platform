<script setup>
import { ref, watch } from 'vue'
import { App } from 'antdv-next'
import { updateAgent } from '@/api/customer/ent/csAgent.js'

const props = defineProps({ agent: { type: Object, required: true } })
const emit = defineEmits(['refresh'])
const { message } = App.useApp()

const persona = ref('')
const saving = ref(false)

const templates = [
  {
    title: '专业客服',
    text: '你是一名专业的售后客服，名叫小智。你耐心、细致、有礼貌，始终以解决问题为首要目标。你会先确认用户的问题，然后提供清晰的解决方案。',
  },
  {
    title: '活泼助手',
    text: '你是一个活泼开朗的智能助手，名叫乐乐。你喜欢用轻松幽默的方式和用户交流，能让用户感到愉快和放松。',
  },
  {
    title: '严谨顾问',
    text: '你是一位严谨的技术顾问，名叫明哲。你说话简洁准确，注重逻辑和数据，适合处理专业技术问题。',
  },
]

watch(
  () => props.agent,
  (agent) => {
    if (agent) persona.value = agent.persona || ''
  },
  { immediate: true }
)

async function handleSave() {
  saving.value = true
  try {
    const res = await updateAgent({ id: props.agent.id, persona: persona.value })
    if (res.code !== 0) return
    message.success('人格设定已保存')
    emit('refresh')
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <div style="max-width: 760px">
    <p class="tab-desc">人格设定定义了智能体的角色定位、说话风格和行为特征，是影响对话体验的核心配置。</p>

    <div class="mb-16">
      <div class="section-label">快速模板</div>
      <a-space :size="8" wrap>
        <a-button v-for="tpl in templates" :key="tpl.title" size="small" shape="round" @click="persona = tpl.text">
          {{ tpl.title }}
        </a-button>
      </a-space>
    </div>

    <a-textarea
      v-model:value="persona"
      :rows="8"
      placeholder="描述智能体的角色、名字、性格特点、语气风格、专业领域等..."
      style="margin-bottom: 16px"
    />

    <a-button type="primary" :loading="saving" @click="handleSave">保存</a-button>
  </div>
</template>

<style scoped>
.tab-desc {
  color: #86868b;
  font-size: 14px;
  margin: 0 0 20px;
}
.section-label {
  font-size: 13px;
  color: #86868b;
  margin-bottom: 8px;
}
</style>

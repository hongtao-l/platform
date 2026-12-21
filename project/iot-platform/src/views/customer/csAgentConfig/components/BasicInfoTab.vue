<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { App } from 'antdv-next'
import { CopyOutlined, DeleteOutlined, PlusOutlined } from '@antdv-next/icons'
import {
  deleteAgentI18n,
  getAgentI18nList,
  getSuggestedQuestions,
  saveAgentI18n,
  saveSuggestedQuestions,
  updateAgent,
} from '@/api/customer/ent/csAgent.js'
import { getWidgetBaseUrl } from '@/api/customer/ent/csSettings.js'
import { normalizeWidgetBaseUrl } from '@/utils/widgetUrl.js'

const props = defineProps({ agent: { type: Object, required: true } })
const emit = defineEmits(['refresh'])
const { message, modal } = App.useApp()

const widgetBaseUrl = ref('')
const form = reactive({
  name: '',
  description: '',
  memoryRounds: 5,
  maxAiRounds: 10,
  idleTimeoutMinutes: 30,
  welcomeMessage: '',
  openingMessage: '',
})
const questions = ref([])
const saving = ref(false)

const widgetUrl = computed(() => {
  const fallback = `${window.location.protocol}//${window.location.hostname}:8000`
  const base = normalizeWidgetBaseUrl(widgetBaseUrl.value) || normalizeWidgetBaseUrl(fallback)
  return base ? `${base}/widget/${props.agent.uid}` : ''
})

watch(
  () => props.agent,
  (agent) => {
    if (!agent) return
    form.name = agent.name || ''
    form.description = agent.description || ''
    form.memoryRounds = agent.memoryRounds ?? 5
    form.maxAiRounds = agent.maxAiRounds ?? 10
    form.idleTimeoutMinutes = agent.idleTimeoutMinutes ?? 30
    form.welcomeMessage = agent.welcomeMessage || ''
    form.openingMessage = agent.openingMessage || ''
    loadQuestions()
  },
  { immediate: true }
)

onMounted(async () => {
  try {
    const res = await getWidgetBaseUrl()
    if (res.code === 0) widgetBaseUrl.value = res.data?.baseUrl || ''
  } catch {
    widgetBaseUrl.value = ''
  }
})

async function loadQuestions() {
  try {
    const res = await getSuggestedQuestions(props.agent.id)
    if (res.code !== 0) return
    questions.value = (res.data?.list || []).map((q) => ({ questionText: q.questionText, sortOrder: q.sortOrder }))
  } catch {
    questions.value = []
  }
}

function addQuestion() {
  if (questions.value.length >= 6) {
    message.warning('最多 6 条推荐问题')
    return
  }
  questions.value.push({ questionText: '', sortOrder: questions.value.length })
}

function removeQuestion(index) {
  questions.value.splice(index, 1)
  questions.value.forEach((q, i) => (q.sortOrder = i))
}

function moveQuestion(index, direction) {
  const target = index + direction
  if (target < 0 || target >= questions.value.length) return
  const list = questions.value
  ;[list[index], list[target]] = [list[target], list[index]]
  list.forEach((q, i) => (q.sortOrder = i))
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text)
    message.success('已复制')
  } catch {
    message.warning('复制失败，请手动复制')
  }
}

async function handleSave() {
  if (!form.name.trim()) {
    message.warning('请输入智能体名称')
    return
  }
  saving.value = true
  try {
    const res = await updateAgent({
      id: props.agent.id,
      name: form.name.trim(),
      description: form.description,
      memoryRounds: form.memoryRounds,
      maxAiRounds: form.maxAiRounds,
      idleTimeoutMinutes: form.idleTimeoutMinutes,
      welcomeMessage: form.welcomeMessage,
      openingMessage: form.openingMessage,
    })
    if (res.code !== 0) return
    const validQuestions = questions.value
      .map((q, i) => ({ questionText: q.questionText.trim(), sortOrder: i }))
      .filter((q) => q.questionText)
    const sqRes = await saveSuggestedQuestions(props.agent.id, validQuestions)
    if (sqRes.code !== 0) return
    message.success('保存成功')
    emit('refresh')
  } finally {
    saving.value = false
  }
}

// ---------- 多语言配置 ----------
const languages = [
  { code: 'zh', label: '中文' },
  { code: 'en', label: 'English' },
]
const i18nOpen = ref(false)
const i18nLoading = ref(false)
const i18nSaving = ref(false)
const i18nLang = ref('zh')
const i18nForms = reactive({
  zh: { name: '', welcomeMessage: '', openingMessage: '', configured: false },
  en: { name: '', welcomeMessage: '', openingMessage: '', configured: false },
})

async function openI18n() {
  i18nOpen.value = true
  i18nLang.value = 'zh'
  i18nLoading.value = true
  try {
    const res = await getAgentI18nList(props.agent.id)
    if (res.code !== 0) return
    for (const lang of languages) {
      i18nForms[lang.code] = { name: '', welcomeMessage: '', openingMessage: '', configured: false }
    }
    for (const item of res.data?.list || []) {
      if (!i18nForms[item.language]) continue
      i18nForms[item.language] = {
        name: item.name || '',
        welcomeMessage: item.welcomeMessage || '',
        openingMessage: item.openingMessage || '',
        configured: true,
      }
    }
  } finally {
    i18nLoading.value = false
  }
}

async function saveI18n(lang) {
  const data = i18nForms[lang]
  i18nSaving.value = true
  try {
    const res = await saveAgentI18n({
      agentId: props.agent.id,
      language: lang,
      name: data.name,
      welcomeMessage: data.welcomeMessage,
      openingMessage: data.openingMessage,
    })
    if (res.code !== 0) return
    data.configured = true
    message.success('保存成功')
  } finally {
    i18nSaving.value = false
  }
}

function clearI18n(lang) {
  modal.confirm({
    title: '确认清除该语言配置？',
    okText: '确定',
    cancelText: '取消',
    okButtonProps: { danger: true },
    onOk: async () => {
      const res = await deleteAgentI18n(props.agent.id, lang)
      if (res.code !== 0) return
      i18nForms[lang] = { name: '', welcomeMessage: '', openingMessage: '', configured: false }
      message.success('已清除')
    },
  })
}
</script>

<template>
  <div style="max-width: 760px">
    <div class="url-box">
      <div class="url-label">智能体访问地址</div>
      <div class="flex items-center gap-12 mt-8">
        <span class="url-text">{{ widgetUrl }}</span>
        <a-button size="small" type="link" class="p-0" @click="copyText(widgetUrl)">
          <template #icon><CopyOutlined /></template>
          复制
        </a-button>
        <a :href="widgetUrl" target="_blank">打开</a>
      </div>
    </div>

    <a-form layout="vertical">
      <a-form-item label="名称" required>
        <a-input v-model:value="form.name" :maxlength="100" />
      </a-form-item>
      <a-form-item label="描述">
        <a-textarea v-model:value="form.description" :rows="2" :maxlength="500" />
      </a-form-item>
      <a-form-item label="记忆轮数">
        <a-input-number v-model:value="form.memoryRounds" :min="1" :max="30" />
      </a-form-item>
      <a-form-item label="最大 AI 轮数">
        <div class="flex items-center gap-8">
          <a-input-number v-model:value="form.maxAiRounds" :min="1" :max="100" />
          <span class="hint">单次会话 AI 最多回复轮数</span>
        </div>
      </a-form-item>
      <a-form-item label="空闲自动关闭（分钟）">
        <div class="flex items-center gap-8">
          <a-input-number v-model:value="form.idleTimeoutMinutes" :min="0" :max="1440" />
          <span class="hint">0 表示不自动关闭</span>
        </div>
      </a-form-item>
      <a-form-item label="欢迎语">
        <a-textarea v-model:value="form.welcomeMessage" :rows="3" placeholder="进入会话时展示的欢迎语" />
      </a-form-item>
      <a-form-item label="开场白">
        <a-textarea v-model:value="form.openingMessage" :rows="4" placeholder="AI 主动发送的第一条消息（可选）" />
      </a-form-item>

      <a-form-item label="推荐问题">
        <div style="width: 100%">
          <div v-for="(q, index) in questions" :key="index" class="flex items-center gap-8 mb-8">
            <a-input v-model:value="q.questionText" :maxlength="200" placeholder="请输入推荐问题" />
            <a-button size="small" :disabled="index === 0" @click="moveQuestion(index, -1)">↑</a-button>
            <a-button size="small" :disabled="index === questions.length - 1" @click="moveQuestion(index, 1)">↓</a-button>
            <a-button size="small" danger @click="removeQuestion(index)">
              <template #icon><DeleteOutlined /></template>
            </a-button>
          </div>
          <a-button v-if="questions.length < 6" size="small" @click="addQuestion">
            <template #icon><PlusOutlined /></template>
            添加问题
          </a-button>
        </div>
      </a-form-item>

      <a-form-item label="多语言配置">
        <a-button @click="openI18n">配置名称 / 欢迎语 / 开场白</a-button>
      </a-form-item>

      <a-form-item>
        <a-button type="primary" :loading="saving" @click="handleSave">保存</a-button>
      </a-form-item>
    </a-form>
  </div>

  <a-modal v-model:open="i18nOpen" title="多语言配置" :width="620" :footer="null" :mask="{ closable: false }">
    <a-spin :spinning="i18nLoading">
      <a-tabs v-model:active-key="i18nLang">
        <a-tab-pane v-for="lang in languages" :key="lang.code">
          <template #tab>
            <span>{{ lang.label }}</span>
            <a-tag :color="i18nForms[lang.code].configured ? 'green' : 'default'" class="ml-8">
              {{ i18nForms[lang.code].configured ? '已配置' : '未配置' }}
            </a-tag>
          </template>
          <a-form layout="vertical">
            <a-form-item label="名称">
              <a-input v-model:value="i18nForms[lang.code].name" :placeholder="form.name" />
            </a-form-item>
            <a-form-item label="欢迎语">
              <a-textarea v-model:value="i18nForms[lang.code].welcomeMessage" :rows="3" :placeholder="form.welcomeMessage" />
            </a-form-item>
            <a-form-item label="开场白">
              <a-textarea v-model:value="i18nForms[lang.code].openingMessage" :rows="3" :placeholder="form.openingMessage" />
            </a-form-item>
          </a-form>
          <div class="flex items-center justify-end gap-8">
            <a-button v-if="i18nForms[lang.code].configured" danger :loading="i18nSaving" @click="clearI18n(lang.code)">
              清除
            </a-button>
            <a-button type="primary" :loading="i18nSaving" @click="saveI18n(lang.code)">保存</a-button>
          </div>
        </a-tab-pane>
      </a-tabs>
    </a-spin>
  </a-modal>
</template>

<style scoped>
.url-box {
  border: 1px solid #e5e5ea;
  border-radius: 12px;
  padding: 16px 20px;
  margin-bottom: 20px;
}
.url-label {
  font-size: 12px;
  color: #86868b;
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: 0.5px;
}
.url-text {
  font-size: 13px;
  font-family: 'SF Mono', Menlo, monospace;
  word-break: break-all;
}
.hint {
  font-size: 12px;
  color: #8a8d93;
}
</style>

<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import dayjs from 'dayjs'
import { App } from 'antdv-next'
import { DeleteOutlined, EditOutlined, PlusOutlined } from '@antdv-next/icons'
import {
  createExternalAPIKey,
  createLLMConfig,
  createSensitiveWord,
  createTranslationConfig,
  deleteExternalAPIKey,
  deleteExternalSystem,
  deleteLLMConfig,
  deleteSensitiveWord,
  deleteTranslationConfig,
  getExternalAPIKeys,
  getExternalSystems,
  getLLMConfigs,
  getS3Config,
  getSensitiveWords,
  getSMTPConfig,
  getTranslationConfigs,
  getTranslationLLM,
  getVectorConfig,
  getWidgetBaseUrl,
  saveExternalSystem,
  saveS3Config,
  saveSMTPConfig,
  saveTranslationLLM,
  saveVectorConfig,
  saveWidgetBaseUrl,
  toggleExternalAPIKey,
  updateLLMConfig,
  updateSensitiveWord,
  updateTranslationConfig,
  verifyExternalSystem,
  verifyLLMConfig,
  verifyS3Config,
  verifyTranslationConfig,
  verifyVectorConfig,
} from '@/api/customer/admin/csSettings.js'
import { listCsModelPrices, saveCsModelPrice } from '@/api/customer/csBillingAdmin.js'
import { testSMTP } from '@/api/customer/admin/csAdmin.js'

const props = defineProps({ onlyTab: { type: String, default: '' } })
const { message, modal } = App.useApp()
const route = useRoute()
const activeTab = ref(props.onlyTab || route.meta?.tab || (typeof route.query.tab === 'string' && route.query.tab ? route.query.tab : 'llm'))
watch(
  () => [route.meta?.tab, route.query.tab],
  ([metaTab, queryTab]) => {
    const tab = metaTab || (typeof queryTab === 'string' ? queryTab : '')
    if (tab) activeTab.value = tab
  }
)
watch(
  () => props.onlyTab,
  (tab) => {
    if (tab) activeTab.value = tab
  }
)
const loading = ref(false)

// ---------- LLM ----------
const llmList = ref([])
const providerOptions = ['阿里云', '火山云', '腾讯云'].map((v) => ({ value: v, label: v }))
const llmLoading = ref(false)
const llmOpen = ref(false)
const llmSaving = ref(false)
const llmMode = ref('create')
const llmForm = reactive({ id: 0, providerType: '', modelName: '', apiKey: '', endpointUrl: '' })

const llmColumns = [
  { title: '服务商类型', dataIndex: 'providerType', key: 'providerType', width: 140 },
  { title: '模型名称', dataIndex: 'modelName', key: 'modelName', width: 180 },
  { title: '接口地址', dataIndex: 'endpointUrl', key: 'endpointUrl', ellipsis: true },
  { title: '状态', key: 'status', width: 110, align: 'center' },
  { title: '创建时间', key: 'createdAt', width: 180 },
  { title: '操作', key: 'action', width: 360 },
]

async function fetchLLM() {
  llmLoading.value = true
  try {
    const res = await getLLMConfigs({})
    if (res.code === 0) llmList.value = res.data?.list || []
  } finally {
    llmLoading.value = false
  }
}

function openLLMCreate() {
  llmMode.value = 'create'
  Object.assign(llmForm, { id: 0, providerType: '', modelName: '', apiKey: '', endpointUrl: '' })
  llmOpen.value = true
}

function openLLMEdit(record) {
  llmMode.value = 'edit'
  Object.assign(llmForm, {
    id: record.id,
    providerType: record.providerType,
    modelName: record.modelName,
    apiKey: '',
    endpointUrl: record.endpointUrl,
  })
  llmOpen.value = true
}

async function saveLLM() {
  if (!llmForm.providerType || !llmForm.modelName || !llmForm.endpointUrl) {
    message.warning('请填写服务商、模型与端点')
    return
  }
  llmSaving.value = true
  try {
    const res = llmMode.value === 'create' ? await createLLMConfig(llmForm) : await updateLLMConfig(llmForm)
    if (res.code !== 0) return
    message.success('已保存')
    llmOpen.value = false
    fetchLLM()
  } finally {
    llmSaving.value = false
  }
}

async function verifyLLM(record) {
  const res = await verifyLLMConfig(record.id)
  if (res.code !== 0) return
  if (res.data?.success) {
    message.success(res.data?.message || '已验证')
  } else {
    message.error(res.data?.message || '验证失败')
  }
  fetchLLM()
}

function removeLLM(record) {
  modal.confirm({
    title: `删除大模型配置「${record.modelName}」？`,
    okButtonProps: { danger: true },
    onOk: async () => {
      const res = await deleteLLMConfig(record.id)
      if (res.code !== 0) return
      message.success('已删除')
      fetchLLM()
    },
  })
}

// ---------- LLM 定价 ----------
const priceDrawerOpen = ref(false)
const priceLoading = ref(false)
const priceSaving = ref(false)
const priceModel = reactive({ id: 0, provider: '', model: '', inputPrice: 0, outputPrice: 0 })

async function openModelPrice(record) {
  priceModel.id = 0
  priceModel.provider = record.providerType || ''
  priceModel.model = record.modelName || ''
  priceModel.inputPrice = 0
  priceModel.outputPrice = 0
  priceDrawerOpen.value = true
  priceLoading.value = true
  try {
    const res = await listCsModelPrices({
      page: 1,
      pageSize: 1,
      provider: priceModel.provider,
      model: priceModel.model,
    })
    if (res.code !== 0) return
    const row = (res.data?.list || [])[0]
    if (row) {
      priceModel.id = row.id
      priceModel.inputPrice = (row.inputPrice || 0) / 100
      priceModel.outputPrice = (row.outputPrice || 0) / 100
    }
  } finally {
    priceLoading.value = false
  }
}

async function savePrice() {
  priceSaving.value = true
  try {
    const res = await saveCsModelPrice({
      id: priceModel.id || undefined,
      provider: priceModel.provider,
      model: priceModel.model,
      inputPrice: Math.round(Number(priceModel.inputPrice || 0) * 100),
      outputPrice: Math.round(Number(priceModel.outputPrice || 0) * 100),
    })
    if (res.code !== 0) {
      message.error(res.message || '保存失败')
      return
    }
    message.success('已保存')
    priceDrawerOpen.value = false
  } finally {
    priceSaving.value = false
  }
}

// ---------- 向量库 ----------
const vector = reactive({
  id: 0,
  connectionUrl: '',
  apiKey: '',
  databaseName: '',
  embeddingMode: 'vdb',
  embeddingModel: '',
  status: 'unverified',
  hasApiKey: false,
})

async function fetchVector() {
  const res = await getVectorConfig()
  if (res.code !== 0) return
  Object.assign(vector, res.data || {})
  vector.apiKey = ''
}

async function saveVector() {
  const res = await saveVectorConfig({ ...vector })
  if (res.code !== 0) return
  message.success('保存成功')
  fetchVector()
}

async function verifyVector() {
  const res = await verifyVectorConfig()
  if (res.code !== 0) return
  if (res.data?.success) {
    message.success(res.data?.message || '连通性验证成功')
  } else {
    message.error(res.data?.message || '连通性验证失败')
  }
  fetchVector()
}

// ---------- S3 ----------
const s3 = reactive({
  id: 0,
  provider: 'aws',
  endpointUrl: '',
  region: 'us-east-1',
  bucketName: '',
  accessKey: '',
  secretKey: '',
  status: 'unverified',
  hasAccessKey: false,
  hasSecretKey: false,
})

async function fetchS3() {
  const res = await getS3Config()
  if (res.code !== 0) return
  Object.assign(s3, res.data || {})
  s3.accessKey = ''
  s3.secretKey = ''
}

const s3EndpointPlaceholder = computed(() => {
  const map = {
    aws: '如 https://s3.us-east-1.amazonaws.com',
    tencent: '如 cos.ap-nanjing.myqcloud.com',
    aliyun: '如 oss-cn-hangzhou.aliyuncs.com',
    minio: '如 http://localhost:9000',
  }
  return map[s3.provider] || ''
})

async function saveS3() {
  const res = await saveS3Config({ ...s3 })
  if (res.code !== 0) return
  message.success('保存成功')
  fetchS3()
}

async function verifyS3() {
  const res = await verifyS3Config()
  if (res.code !== 0) return
  if (res.data?.success) {
    message.success(res.data?.message || '连通性验证成功')
  } else {
    message.error(res.data?.message || '连通性验证失败')
  }
  fetchS3()
}

// ---------- 敏感词 ----------
const words = ref([])
const wordLoading = ref(false)
const wordOpen = ref(false)
const wordSaving = ref(false)
const wordMode = ref('create')
const wordForm = reactive({ id: 0, word: '' })

const wordColumns = [
  { title: '敏感词', dataIndex: 'word', key: 'word' },
  { title: '创建时间', key: 'createdAt' },
  { title: '操作', key: 'action', width: 180 },
]

async function fetchWords() {
  wordLoading.value = true
  try {
    const res = await getSensitiveWords({})
    if (res.code === 0) words.value = res.data?.list || []
  } finally {
    wordLoading.value = false
  }
}

function openWordCreate() {
  wordMode.value = 'create'
  Object.assign(wordForm, { id: 0, word: '' })
  wordOpen.value = true
}

function openWordEdit(record) {
  wordMode.value = 'edit'
  Object.assign(wordForm, { id: record.id, word: record.word })
  wordOpen.value = true
}

async function saveWord() {
  if (!wordForm.word.trim()) {
    message.warning('请输入敏感词')
    return
  }
  wordSaving.value = true
  try {
    const res =
      wordMode.value === 'create'
        ? await createSensitiveWord(wordForm.word.trim())
        : await updateSensitiveWord(wordForm.id, wordForm.word.trim())
    if (res.code !== 0) return
    message.success(wordMode.value === 'create' ? '创建成功' : '更新成功')
    wordOpen.value = false
    fetchWords()
  } finally {
    wordSaving.value = false
  }
}

function removeWord(record) {
  modal.confirm({
    title: '确认删除',
    content: `确定删除敏感词「${record.word}」吗？`,
    okText: '确定',
    cancelText: '取消',
    onOk: async () => {
      const res = await deleteSensitiveWord(record.id)
      if (res.code !== 0) return
      message.success('删除成功')
      fetchWords()
    },
  })
}

// ---------- 翻译 ----------
const translations = ref([])
const translationLLMId = ref(undefined)
const translationOpen = ref(false)
const translationSaving = ref(false)
const translationMode = ref('create')
const translationForm = reactive({ id: 0, providerType: '', apiKey: '', endpointUrl: '' })

const translationProviders = [
  { value: 'google', label: 'Google翻译' },
  { value: 'youdao', label: '有道翻译' },
  { value: 'baidu', label: '百度翻译' },
]

function translationProviderLabel(type) {
  return translationProviders.find((o) => o.value === type)?.label ?? type
}

function translationProviderColor(type) {
  const map = { youdao: 'green', baidu: 'orange' }
  return map[type] || 'default'
}

const translationColumns = [
  { title: 'ID', dataIndex: 'id', key: 'id', width: 70 },
  { title: '提供方类型', dataIndex: 'providerType', key: 'providerType', width: 130 },
  { title: '接口地址', dataIndex: 'endpointUrl', key: 'endpointUrl', ellipsis: true },
  { title: '验证状态', key: 'isVerified', width: 100, align: 'center' },
  { title: '启用状态', key: 'isEnabled', width: 100, align: 'center' },
  { title: '创建时间', key: 'createdAt', width: 180 },
  { title: '操作', key: 'action', width: 280 },
]

async function fetchTranslations() {
  const [list, llm] = await Promise.all([getTranslationConfigs(), getTranslationLLM()])
  if (list.code === 0) translations.value = list.data?.list || []
  if (llm.code === 0) translationLLMId.value = llm.data?.llmConfigId || undefined
}

function openTranslationCreate() {
  translationMode.value = 'create'
  Object.assign(translationForm, { id: 0, providerType: '', apiKey: '', endpointUrl: '' })
  translationOpen.value = true
}

function openTranslationEdit(record) {
  translationMode.value = 'edit'
  Object.assign(translationForm, {
    id: record.id,
    providerType: record.providerType,
    apiKey: '',
    endpointUrl: record.endpointUrl,
  })
  translationOpen.value = true
}

async function saveTranslation() {
  if (!translationForm.providerType || !translationForm.endpointUrl) {
    message.warning('请填写提供方类型与接口地址')
    return
  }
  if (translationMode.value === 'create' && !translationForm.apiKey) {
    message.warning('请输入 API 密钥')
    return
  }
  translationSaving.value = true
  try {
    const res =
      translationMode.value === 'create'
        ? await createTranslationConfig({
            providerType: translationForm.providerType,
            apiKey: translationForm.apiKey,
            endpointUrl: translationForm.endpointUrl,
          })
        : await updateTranslationConfig({
            id: translationForm.id,
            endpointUrl: translationForm.endpointUrl,
            ...(translationForm.apiKey ? { apiKey: translationForm.apiKey } : {}),
          })
    if (res.code !== 0) return
    message.success(translationMode.value === 'create' ? '创建成功' : '更新成功')
    translationOpen.value = false
    fetchTranslations()
  } finally {
    translationSaving.value = false
  }
}

async function toggleTranslationEnabled(record) {
  const res = await updateTranslationConfig({ id: record.id, isEnabled: !record.isEnabled })
  if (res.code !== 0) return
  message.success(record.isEnabled ? '已禁用' : '已启用')
  fetchTranslations()
}

async function verifyTranslation(record) {
  const res = await verifyTranslationConfig(record.id)
  if (res.code !== 0) return
  if (res.data?.success) {
    message.success('连通性验证成功')
  } else {
    message.warning(`验证失败: ${res.data?.message || ''}`)
  }
  fetchTranslations()
}

function removeTranslation(record) {
  modal.confirm({
    title: '确认删除',
    content: `确定删除「${translationProviderLabel(record.providerType)}」配置吗？`,
    okText: '确定',
    cancelText: '取消',
    onOk: async () => {
      const res = await deleteTranslationConfig(record.id)
      if (res.code !== 0) return
      message.success('删除成功')
      fetchTranslations()
    },
  })
}

async function saveTranslationLlm() {
  const res = await saveTranslationLLM(translationLLMId.value || 0)
  if (res.code !== 0) return
  message.success('翻译大模型配置已保存')
}

// ---------- 外部系统 ----------
const systems = ref([])
const systemOpen = ref(false)
const systemSaving = ref(false)
const systemForm = reactive({ id: 0, regionCode: 'cn', systemType: 'device', serverUrl: '', credentials: '' })

const systemColumns = [
  { title: '区域', dataIndex: 'regionCode', key: 'regionCode', width: 90, align: 'center' },
  { title: '类型', dataIndex: 'systemType', key: 'systemType', width: 110, align: 'center' },
  { title: '服务地址', dataIndex: 'serverUrl', key: 'serverUrl', ellipsis: true },
  { title: '已验证', key: 'isVerified', width: 90, align: 'center' },
  { title: '操作', key: 'action', width: 220 },
]

async function fetchSystems() {
  const res = await getExternalSystems()
  if (res.code === 0) systems.value = res.data?.list || []
}

function openSystemCreate() {
  Object.assign(systemForm, { id: 0, regionCode: 'cn', systemType: 'device', serverUrl: '', credentials: '' })
  systemOpen.value = true
}

function openSystemEdit(record) {
  Object.assign(systemForm, {
    id: record.id,
    regionCode: record.regionCode,
    systemType: record.systemType,
    serverUrl: record.serverUrl,
    credentials: '',
  })
  systemOpen.value = true
}

async function saveSystem() {
  if (!systemForm.serverUrl) {
    message.warning('请填写服务地址')
    return
  }
  systemSaving.value = true
  try {
    const res = await saveExternalSystem(systemForm)
    if (res.code !== 0) return
    message.success('已保存')
    systemOpen.value = false
    fetchSystems()
  } finally {
    systemSaving.value = false
  }
}

async function verifySystem(record) {
  const res = await verifyExternalSystem(record.id)
  if (res.code !== 0) return
  message.success(res.data?.message || '已验证')
  fetchSystems()
}

async function removeSystem(record) {
  const res = await deleteExternalSystem(record.id)
  if (res.code !== 0) return
  message.success('已删除')
  fetchSystems()
}

// ---------- API Key ----------
const apiKeys = ref([])
const keyOpen = ref(false)
const keySaving = ref(false)
const keyForm = reactive({ systemName: '', systemId: '', externalSystemConfigId: undefined })
const keyPlainOpen = ref(false)
const keyPlain = ref('')

const keyColumns = [
  { title: '系统名称', dataIndex: 'systemName', key: 'systemName', width: 180 },
  { title: '系统标识', dataIndex: 'systemId', key: 'systemId', width: 160 },
  { title: 'Key 前缀', dataIndex: 'keyPrefix', key: 'keyPrefix', width: 130 },
  { title: '状态', key: 'status', width: 90, align: 'center' },
  { title: '操作', key: 'action', width: 200 },
]

async function fetchKeys() {
  const res = await getExternalAPIKeys()
  if (res.code === 0) apiKeys.value = res.data?.list || []
}

async function createKey() {
  if (!keyForm.systemName || !keyForm.systemId) {
    message.warning('请填写系统名称与标识')
    return
  }
  keySaving.value = true
  try {
    const res = await createExternalAPIKey(keyForm)
    if (res.code !== 0) return
    keyPlain.value = res.data?.apiKey || ''
    keyPlainOpen.value = true
    keyOpen.value = false
    keyForm.systemName = ''
    keyForm.systemId = ''
    fetchKeys()
  } finally {
    keySaving.value = false
  }
}

async function toggleKey(record) {
  const res = await toggleExternalAPIKey(record.id, !record.isActive)
  if (res.code !== 0) return
  message.success('已更新')
  fetchKeys()
}

async function removeKey(record) {
  const res = await deleteExternalAPIKey(record.id)
  if (res.code !== 0) return
  message.success('已删除')
  fetchKeys()
}

async function copyKey() {
  try {
    await navigator.clipboard.writeText(keyPlain.value)
    message.success('已复制')
  } catch {
    message.warning('复制失败，请手动复制')
  }
}

// ---------- SMTP ----------
const smtp = reactive({
  id: 0,
  smtpHost: '',
  smtpPort: 465,
  senderEmail: '',
  senderName: '',
  credential: '',
  useTls: true,
  enabled: false,
  hasCredential: false,
})

async function fetchSMTP() {
  const res = await getSMTPConfig()
  if (res.code !== 0) return
  Object.assign(smtp, res.data || {})
  smtp.credential = ''
}

async function saveSMTP() {
  if (!smtp.smtpHost || !smtp.senderEmail) {
    message.warning('请填写 SMTP 主机与发件邮箱')
    return
  }
  if (!smtp.id && !smtp.credential.trim()) {
    message.error('首次配置必须填写发件凭证')
    return
  }
  const res = await saveSMTPConfig({ ...smtp })
  if (res.code !== 0) return
  message.success('保存成功')
  fetchSMTP()
}

const smtpTestOpen = ref(false)
const smtpTestTo = ref('')
const smtpTesting = ref(false)

function openSMTPTest() {
  if (!smtp.id) {
    message.warning('请先保存 SMTP 配置')
    return
  }
  smtpTestTo.value = smtp.senderEmail
  smtpTestOpen.value = true
}

async function submitSMTPTest() {
  const to = smtpTestTo.value.trim()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
    message.warning('邮箱格式不正确')
    return
  }
  smtpTesting.value = true
  try {
    const res = await testSMTP(to)
    if (res.code !== 0) return
    if (res.data?.success) {
      message.success(res.data?.message || '测试邮件已发送')
    } else {
      message.error(res.data?.message || '测试邮件发送失败')
    }
    smtpTestOpen.value = false
  } finally {
    smtpTesting.value = false
  }
}

// ---------- Widget ----------
const widgetBaseUrl = ref('')

async function fetchWidget() {
  const res = await getWidgetBaseUrl()
  if (res.code === 0) widgetBaseUrl.value = res.data?.baseUrl || ''
}

async function saveWidget() {
  if (!widgetBaseUrl.value.trim()) {
    message.warning('请输入 Widget 基础地址')
    return
  }
  const res = await saveWidgetBaseUrl(widgetBaseUrl.value.trim())
  if (res.code !== 0) return
  message.success('已保存')
}

function handleTabChange(key) {
  if (key === 'llm') fetchLLM()
  if (key === 'vector') fetchVector()
  if (key === 's3') fetchS3()
  if (key === 'word') fetchWords()
  if (key === 'translation') fetchTranslations()
  if (key === 'system') fetchSystems()
  if (key === 'key') fetchKeys()
  if (key === 'smtp') fetchSMTP()
  if (key === 'widget') fetchWidget()
}

onMounted(() => {
  loading.value = true
  Promise.all([fetchLLM(), fetchVector(), fetchS3(), fetchWords(), fetchTranslations(), fetchSystems(), fetchKeys(), fetchSMTP(), fetchWidget()]).finally(
    () => {
      loading.value = false
    },
  )
})
</script>

<template>
  <hmContainer>
    <a-card variant="borderless">
      <a-tabs v-model:active-key="activeTab" :class="{ 'single-tab': !!props.onlyTab }" @change="handleTabChange">
        <a-tab-pane key="llm" tab="LLM 配置" v-if="!props.onlyTab || props.onlyTab === 'llm'">
          <div class="flex items-center mb-12">
            <h2 v-if="props.onlyTab" class="m-0 flex-1">大模型配置管理</h2>
            <div v-else class="flex-1"></div>
            <a-button type="primary" @click="openLLMCreate">
              <template #icon><PlusOutlined /></template>
              新增
            </a-button>
          </div>
          <a-table :data-source="llmList" :columns="llmColumns" :loading="llmLoading" row-key="id" bordered size="middle" :pagination="false">
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'status'">
                <a-tag :color="record.status === 'verified' ? 'green' : record.status === 'failed' ? 'red' : 'default'">
                  {{ record.status === 'verified' ? '已验证' : record.status === 'failed' ? '失败' : '未验证' }}
                </a-tag>
              </template>
              <template v-else-if="column.key === 'createdAt'">
                {{ record.createdAt ? dayjs(record.createdAt * 1000).format('YYYY-MM-DD HH:mm:ss') : '-' }}
              </template>
              <template v-else-if="column.key === 'action'">
                <a-space :size="8">
                  <a-button type="link" size="small" class="p-0" @click="openLLMEdit(record)">
                    <template #icon><EditOutlined /></template>
                    编辑
                  </a-button>
                  <a-button type="link" size="small" class="p-0" danger @click="removeLLM(record)">
                    <template #icon><DeleteOutlined /></template>
                    删除
                  </a-button>
                  <a-button type="link" size="small" class="p-0" @click="verifyLLM(record)">验证连通性</a-button>
                  <a-button type="link" size="small" class="p-0" @click="openModelPrice(record)">定价</a-button>
                </a-space>
              </template>
              <template v-else>{{ record[column.dataIndex] }}</template>
            </template>
          </a-table>
        </a-tab-pane>

        <a-tab-pane key="vector" tab="向量数据库配置" v-if="!props.onlyTab || props.onlyTab === 'vector'">
          <h2 v-if="props.onlyTab" class="mb-12">向量数据库配置</h2>
          <a-form layout="vertical" style="max-width: 640px">
            <a-form-item label="连接地址" required>
              <a-input v-model:value="vector.connectionUrl" placeholder="请输入连接地址" />
            </a-form-item>
            <a-form-item label="API 密钥" required>
              <a-input-password v-model:value="vector.apiKey" placeholder="请输入 API 密钥" />
            </a-form-item>
            <a-form-item label="数据库名称" required>
              <a-input v-model:value="vector.databaseName" placeholder="请输入数据库名称" />
            </a-form-item>
            <a-divider title-placement="start">Embedding 配置</a-divider>
            <a-form-item label="Embedding 模式">
              <a-select
                v-model:value="vector.embeddingMode"
                :options="[
                  { value: 'vdb', label: 'VDB 内置（腾讯向量数据库自动 embedding）' },
                  { value: 'local', label: '本地模型（自管理 embedding，适用于不支持 embedding 的节点）' },
                ]"
              />
            </a-form-item>
            <a-form-item v-if="vector.embeddingMode === 'local'" label="模型名称">
              <a-input v-model:value="vector.embeddingModel" placeholder="paraphrase-multilingual-MiniLM-L12-v2" />
              <div style="font-size: 12px; color: #999; margin-top: 4px">
                默认使用 paraphrase-multilingual-MiniLM-L12-v2（中英双语，384 维，约 470MB）。首次启动自动下载，设置环境变量 EMBEDDING_MODEL_DIR 可指定缓存目录。
              </div>
            </a-form-item>
            <a-space>
              <a-button type="primary" @click="saveVector">保存</a-button>
              <a-button @click="verifyVector">验证连通性</a-button>
              <a-tag :color="vector.status === 'verified' ? 'green' : vector.status === 'failed' ? 'red' : 'default'">
                {{ vector.status === 'verified' ? '已验证' : vector.status === 'failed' ? '验证失败' : '未验证' }}
              </a-tag>
            </a-space>
          </a-form>
        </a-tab-pane>

        <a-tab-pane key="s3" tab="S3 存储配置" v-if="!props.onlyTab || props.onlyTab === 's3'">
          <h2 v-if="props.onlyTab" class="mb-12">S3 存储配置</h2>
          <p style="color: #666; margin: 4px 0 20px; font-size: 14px">配置对象存储服务，知识库文件将上传到此存储</p>
          <div v-if="s3.status" class="mb-12">
            <a-tag :color="s3.status === 'verified' ? 'green' : s3.status === 'failed' ? 'red' : 'default'">
              {{ s3.status === 'verified' ? '已验证' : s3.status === 'failed' ? '验证失败' : '未验证' }}
            </a-tag>
          </div>
          <a-form layout="vertical" style="max-width: 640px">
            <a-form-item label="云厂商" required>
              <a-select
                v-model:value="s3.provider"
                :options="[
                  { value: 'aws', label: 'AWS S3' },
                  { value: 'tencent', label: '腾讯云 COS' },
                  { value: 'aliyun', label: '阿里云 OSS' },
                  { value: 'minio', label: 'MinIO' },
                ]"
              />
            </a-form-item>
            <a-form-item label="Endpoint URL" required>
              <a-input v-model:value="s3.endpointUrl" :placeholder="s3EndpointPlaceholder" />
            </a-form-item>
            <a-form-item label="Region" required>
              <a-input v-model:value="s3.region" placeholder="如 us-east-1、ap-nanjing" />
            </a-form-item>
            <a-form-item label="Bucket 名称" required>
              <a-input v-model:value="s3.bucketName" placeholder="请输入 Bucket 名称" />
            </a-form-item>
            <a-form-item label="Access Key" required>
              <a-input-password v-model:value="s3.accessKey" placeholder="请输入 Access Key" />
            </a-form-item>
            <a-form-item label="Secret Key" required>
              <a-input-password v-model:value="s3.secretKey" placeholder="请输入 Secret Key" />
            </a-form-item>
            <a-space>
              <a-button type="primary" @click="saveS3">保存</a-button>
              <a-button @click="verifyS3">验证连通性</a-button>
            </a-space>
          </a-form>
        </a-tab-pane>

        <a-tab-pane key="word" tab="敏感词管理" v-if="!props.onlyTab || props.onlyTab === 'word'">
          <div class="flex items-center mb-12">
            <h2 v-if="props.onlyTab" class="m-0 flex-1">敏感词管理</h2>
            <div v-else class="flex-1"></div>
            <a-button type="primary" @click="openWordCreate">
              <template #icon><PlusOutlined /></template>
              新增
            </a-button>
          </div>
          <a-table :data-source="words" :columns="wordColumns" :loading="wordLoading" row-key="id" bordered size="middle" :pagination="{ pageSize: 20 }">
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'createdAt'">
                {{ record.createdAt ? dayjs(record.createdAt * 1000).format('YYYY-MM-DD HH:mm:ss') : '-' }}
              </template>
              <template v-else-if="column.key === 'action'">
                <a-space :size="8">
                  <a-button type="link" size="small" class="p-0" @click="openWordEdit(record)">编辑</a-button>
                  <a-button type="link" size="small" class="p-0" danger @click="removeWord(record)">删除</a-button>
                </a-space>
              </template>
            </template>
          </a-table>
        </a-tab-pane>

        <a-tab-pane key="translation" tab="翻译API配置" v-if="!props.onlyTab || props.onlyTab === 'translation'">
          <div class="flex items-center mb-12">
            <h2 v-if="props.onlyTab" class="m-0 flex-1">翻译API配置</h2>
            <div v-else class="flex-1"></div>
            <a-button type="primary" @click="openTranslationCreate">
              <template #icon><PlusOutlined /></template>
              新增配置
            </a-button>
          </div>
          <a-table :data-source="translations" :columns="translationColumns" row-key="id" bordered size="middle" :pagination="false">
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'providerType'">
                <a-tag :color="translationProviderColor(record.providerType)">{{ translationProviderLabel(record.providerType) }}</a-tag>
              </template>
              <template v-else-if="column.key === 'isVerified'">
                <a-tag :color="record.isVerified ? 'green' : 'default'">{{ record.isVerified ? '已验证' : '未验证' }}</a-tag>
              </template>
              <template v-else-if="column.key === 'isEnabled'">
                <a-switch :checked="record.isEnabled" @change="toggleTranslationEnabled(record)" />
              </template>
              <template v-else-if="column.key === 'createdAt'">
                {{ record.createdAt ? dayjs(record.createdAt * 1000).format('YYYY-MM-DD HH:mm:ss') : '-' }}
              </template>
              <template v-else-if="column.key === 'action'">
                <a-space :size="8">
                  <a-button type="link" size="small" class="p-0" @click="verifyTranslation(record)">验证连通</a-button>
                  <a-button type="link" size="small" class="p-0" @click="openTranslationEdit(record)">编辑</a-button>
                  <a-button type="link" size="small" class="p-0" danger @click="removeTranslation(record)">删除</a-button>
                </a-space>
              </template>
            </template>
          </a-table>

          <h2 style="margin: 24px 0 16px">翻译大模型配置</h2>
          <a-card>
            <p style="margin-bottom: 12px; color: #606266; font-size: 14px">
              选择一个已有的大模型配置作为翻译专用大模型。留空则使用智能客服自身的大模型进行翻译。
            </p>
            <div class="flex items-center gap-12">
              <a-select
                v-model:value="translationLLMId"
                :options="llmList.map((x) => ({ value: x.id, label: `${x.providerType} - ${x.modelName}` }))"
                placeholder="请选择大模型（留空使用默认）"
                style="width: 400px"
                allow-clear
              />
              <a-button type="primary" @click="saveTranslationLlm">保存</a-button>
            </div>
          </a-card>
        </a-tab-pane>

        <a-tab-pane key="system" tab="外部系统" v-if="!props.onlyTab || props.onlyTab === 'system'">
          <div class="flex items-center mb-12">
            <div class="flex-1"></div>
            <a-button type="primary" @click="openSystemCreate">
              <template #icon><PlusOutlined /></template>
              新增
            </a-button>
          </div>
          <a-table :data-source="systems" :columns="systemColumns" row-key="id" bordered size="middle" :pagination="false">
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'isVerified'">
                <a-tag :color="record.isVerified ? 'green' : 'default'">{{ record.isVerified ? '是' : '否' }}</a-tag>
              </template>
              <template v-else-if="column.key === 'action'">
                <a-space :size="8">
                  <a-button type="link" size="small" class="p-0" @click="openSystemEdit(record)">编辑</a-button>
                  <a-button type="link" size="small" class="p-0" @click="verifySystem(record)">验证</a-button>
                  <a-button type="link" size="small" class="p-0" danger @click="removeSystem(record)">删除</a-button>
                </a-space>
              </template>
            </template>
          </a-table>
        </a-tab-pane>

        <a-tab-pane key="key" tab="第三方 API Key" v-if="!props.onlyTab || props.onlyTab === 'key'">
          <div class="flex items-center mb-12">
            <div class="flex-1"></div>
            <a-button type="primary" @click="keyOpen = true">
              <template #icon><PlusOutlined /></template>
              签发 Key
            </a-button>
          </div>
          <a-table :data-source="apiKeys" :columns="keyColumns" row-key="id" bordered size="middle" :pagination="false">
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'status'">
                <a-tag :color="record.isActive ? 'green' : 'red'">{{ record.isActive ? '启用' : '停用' }}</a-tag>
              </template>
              <template v-else-if="column.key === 'action'">
                <a-space :size="8">
                  <a-button type="link" size="small" class="p-0" @click="toggleKey(record)">
                    {{ record.isActive ? '停用' : '启用' }}
                  </a-button>
                  <a-button type="link" size="small" class="p-0" danger @click="removeKey(record)">删除</a-button>
                </a-space>
              </template>
            </template>
          </a-table>
        </a-tab-pane>

        <a-tab-pane key="smtp" tab="邮件发件人配置" v-if="!props.onlyTab || props.onlyTab === 'smtp'">
          <h2 v-if="props.onlyTab" class="mb-12">邮件发件人配置</h2>
          <p style="color: #666; margin: 0 0 20px; font-size: 14px">配置默认组兜底告警邮件的发件人。仅平台管理员可编辑。</p>
          <a-form layout="vertical" style="max-width: 640px">
            <a-form-item label="SMTP 服务器" required>
              <a-input v-model:value="smtp.smtpHost" placeholder="如 smtp.example.com" />
            </a-form-item>
            <a-form-item label="端口" required>
              <a-input-number v-model:value="smtp.smtpPort" :min="1" :max="65535" style="width: 100%" />
            </a-form-item>
            <a-form-item label="发件人邮箱" required>
              <a-input v-model:value="smtp.senderEmail" placeholder="如 alerts@example.com" />
            </a-form-item>
            <a-form-item label="发件人名称" required>
              <a-input v-model:value="smtp.senderName" placeholder="如 ServiceAgent 告警" />
            </a-form-item>
            <a-form-item label="发件凭证">
              <a-input-password
                v-model:value="smtp.credential"
                :placeholder="smtp.hasCredential ? '保留为空表示不修改已加密凭证' : '请输入 SMTP 密码或授权码'"
              />
            </a-form-item>
            <a-form-item label="启用 TLS">
              <a-switch v-model:checked="smtp.useTls" />
            </a-form-item>
            <a-form-item label="启用配置">
              <a-switch v-model:checked="smtp.enabled" />
              <span style="margin-left: 12px; color: #999; font-size: 12px">关闭后将跳过邮件发送，仅记录日志</span>
            </a-form-item>
            <a-space>
              <a-button type="primary" @click="saveSMTP">保存</a-button>
              <a-button :loading="smtpTesting" @click="openSMTPTest">测试连接</a-button>
            </a-space>
          </a-form>
        </a-tab-pane>

        <a-tab-pane key="widget" tab="Widget" v-if="!props.onlyTab || props.onlyTab === 'widget'">
          <a-form layout="vertical" style="max-width: 640px">
            <a-form-item label="Widget 基础地址">
              <a-input v-model:value="widgetBaseUrl" placeholder="https://cs.example.com/widget" />
            </a-form-item>
            <a-button type="primary" @click="saveWidget">保存</a-button>
          </a-form>
        </a-tab-pane>
      </a-tabs>
    </a-card>

    <!-- LLM 弹窗 -->
    <a-modal v-model:open="llmOpen" :title="llmMode === 'create' ? '新增大模型配置' : '编辑大模型配置'" :width="560">
      <a-form layout="vertical">
        <a-form-item label="服务商类型" required>
          <a-select v-model:value="llmForm.providerType" placeholder="请选择服务商" :options="providerOptions" />
        </a-form-item>
        <a-form-item label="模型名称" required>
          <a-input v-model:value="llmForm.modelName" placeholder="请输入模型名称" />
        </a-form-item>
        <a-form-item :label="`API 密钥${llmMode === 'edit' ? '（留空表示不修改）' : ''}`" required>
          <a-input-password v-model:value="llmForm.apiKey" placeholder="请输入 API 密钥" />
        </a-form-item>
        <a-form-item label="接口地址" required>
          <a-input v-model:value="llmForm.endpointUrl" placeholder="请输入接口地址" />
        </a-form-item>
      </a-form>
      <template #footer>
        <a-space>
          <a-button @click="llmOpen = false">取消</a-button>
          <a-button type="primary" :loading="llmSaving" @click="saveLLM">保存</a-button>
        </a-space>
      </template>
    </a-modal>

    <!-- LLM 定价抽屉 -->
    <a-drawer
      v-model:open="priceDrawerOpen"
      placement="right"
      :size="460"
      title="模型定价"
      :mask="{ closable: false }"
    >
      <a-spin :spinning="priceLoading">
        <a-form layout="vertical">
          <a-form-item label="模型">
            <a-input :value="`${priceModel.provider} / ${priceModel.model}`" disabled />
          </a-form-item>
          <a-form-item label="输入价（元/百万 token）">
            <a-input-number v-model:value="priceModel.inputPrice" :min="0" :precision="2" style="width: 100%" />
          </a-form-item>
          <a-form-item label="输出价（元/百万 token）">
            <a-input-number v-model:value="priceModel.outputPrice" :min="0" :precision="2" style="width: 100%" />
          </a-form-item>
        </a-form>
      </a-spin>
      <template #footer>
        <a-space>
          <a-button @click="priceDrawerOpen = false">取消</a-button>
          <a-button type="primary" :loading="priceSaving" @click="savePrice">保存</a-button>
        </a-space>
      </template>
    </a-drawer>

    <!-- 翻译弹窗 -->
    <a-modal v-model:open="translationOpen" :title="translationMode === 'create' ? '新增翻译API配置' : '编辑翻译API配置'" :width="500">
      <a-form layout="vertical">
        <a-form-item label="提供方类型">
          <a-select
            v-model:value="translationForm.providerType"
            placeholder="请选择提供方"
            :options="translationProviders"
            :disabled="translationMode === 'edit'"
          />
        </a-form-item>
        <a-form-item label="API 密钥">
          <a-textarea
            v-model:value="translationForm.apiKey"
            :rows="3"
            :placeholder="translationMode === 'edit' ? '留空则不修改' : '请输入 API 密钥'"
          />
        </a-form-item>
        <a-form-item label="接口地址">
          <a-input v-model:value="translationForm.endpointUrl" placeholder="https://api.example.com/translate" />
        </a-form-item>
      </a-form>
      <template #footer>
        <a-space>
          <a-button @click="translationOpen = false">取消</a-button>
          <a-button type="primary" :loading="translationSaving" @click="saveTranslation">确定</a-button>
        </a-space>
      </template>
    </a-modal>

    <!-- 敏感词弹窗 -->
    <a-modal v-model:open="wordOpen" :title="wordMode === 'create' ? '新增敏感词' : '编辑敏感词'" :width="400">
      <a-form layout="vertical">
        <a-form-item label="敏感词" required>
          <a-input v-model:value="wordForm.word" placeholder="请输入敏感词" />
        </a-form-item>
      </a-form>
      <template #footer>
        <a-space>
          <a-button @click="wordOpen = false">取消</a-button>
          <a-button type="primary" :loading="wordSaving" @click="saveWord">确定</a-button>
        </a-space>
      </template>
    </a-modal>

    <!-- SMTP 测试弹窗 -->
    <a-modal v-model:open="smtpTestOpen" title="测试 SMTP 连接" :width="420">
      <a-input v-model:value="smtpTestTo" placeholder="请输入接收测试邮件的邮箱地址" @press-enter="submitSMTPTest" />
      <template #footer>
        <a-space>
          <a-button @click="smtpTestOpen = false">取消</a-button>
          <a-button type="primary" :loading="smtpTesting" @click="submitSMTPTest">发送</a-button>
        </a-space>
      </template>
    </a-modal>

    <!-- 外部系统弹窗 -->
    <a-modal v-model:open="systemOpen" :title="systemForm.id ? '编辑外部系统' : '新增外部系统'" :width="560">
      <a-form layout="vertical">
        <a-form-item label="区域编码">
          <a-input v-model:value="systemForm.regionCode" />
        </a-form-item>
        <a-form-item label="系统类型">
          <a-select
            v-model:value="systemForm.systemType"
            :options="[
              { value: 'device', label: '设备' },
              { value: 'order', label: '订单' },
              { value: 'auth', label: '鉴权' },
            ]"
          />
        </a-form-item>
        <a-form-item label="服务地址">
          <a-input v-model:value="systemForm.serverUrl" />
        </a-form-item>
        <a-form-item :label="`凭据${systemForm.id ? '（留空表示不修改）' : ''}`">
          <a-input-password v-model:value="systemForm.credentials" />
        </a-form-item>
      </a-form>
      <template #footer>
        <a-space>
          <a-button @click="systemOpen = false">取消</a-button>
          <a-button type="primary" :loading="systemSaving" @click="saveSystem">保存</a-button>
        </a-space>
      </template>
    </a-modal>

    <!-- 签发 Key -->
    <a-modal v-model:open="keyOpen" title="签发第三方 API Key" :width="520">
      <a-form layout="vertical">
        <a-form-item label="系统名称">
          <a-input v-model:value="keyForm.systemName" />
        </a-form-item>
        <a-form-item label="系统标识">
          <a-input v-model:value="keyForm.systemId" />
        </a-form-item>
        <a-form-item label="关联外部系统 ID（可选）">
          <a-input-number v-model:value="keyForm.externalSystemConfigId" :min="0" style="width: 100%" />
        </a-form-item>
      </a-form>
      <template #footer>
        <a-space>
          <a-button @click="keyOpen = false">取消</a-button>
          <a-button type="primary" :loading="keySaving" @click="createKey">签发</a-button>
        </a-space>
      </template>
    </a-modal>

    <a-modal v-model:open="keyPlainOpen" title="API Key（仅显示一次）" :width="560">
      <a-alert type="warning" show-icon message="请立即复制保存，关闭后无法查看明文。" class="mb-12" />
      <a-input :value="keyPlain" readonly style="font-family: monospace" />
      <template #footer>
        <a-space>
          <a-button @click="keyPlainOpen = false">关闭</a-button>
          <a-button type="primary" @click="copyKey">复制</a-button>
        </a-space>
      </template>
    </a-modal>
  </hmContainer>
</template>

<style scoped>
.single-tab :deep(.ant-tabs-nav) {
  display: none;
}
</style>

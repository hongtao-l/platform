<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { App } from 'antdv-next'
import {
  CheckOutlined,
  CloseOutlined,
  CopyOutlined,
  DeleteOutlined,
  EditOutlined,
  EyeOutlined,
  MoreOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
  SendOutlined,
} from '@antdv-next/icons'
import dayjs from 'dayjs'
import {
  createAgent,
  createAgentShare,
  deleteAgent,
  deleteAgentShare,
  generateAgentApiKey,
  getAgentAuditLogs,
  getAgentCallbacks,
  getAgentShares,
  getAgentList,
  getCallbackLogs,
  getConversationMessages,
  getConversations,
  getSuggestedQuestions,
  saveAgentCallbacks,
  saveSuggestedQuestions,
  testAgentCallback,
  updateAgent,
} from '@/api/customer/ent/csAgent.js'
import {
  createExternalAPIConfig,
  deleteExternalAPIConfig,
  getExternalAPIConfigs,
  updateExternalAPIConfig,
  verifyExternalAPIConfig,
} from '@/api/customer/ent/csTools.js'
import AppPlatformCascader from '@/components/select/appPlatformCascader.vue'
import { getAllAppWithPlatforms } from '@/api/app'
import { platformTypeKV } from '@/views/applicationService/merchant/enmu.js'

const { message, modal } = App.useApp()
const router = useRouter()

const list = ref([])
const loading = ref(false)
const total = ref(0)
const page = ref(1)
const pageSize = ref(20)
const keyword = ref('')

function formatTs(ts) {
  return ts ? dayjs(ts * 1000).format('YYYY-MM-DD HH:mm:ss') : '-'
}

function getInitial(name) {
  return name ? name.charAt(0).toUpperCase() : '?'
}

const cardMenuItems = [
  { key: 'config', label: '配置' },
  { key: 'edit', label: '编辑' },
  { key: 'suggested', label: '推荐问题' },
  { key: 'share', label: '共享' },
  { key: 'callback', label: '回调' },
  { key: 'cbLog', label: '回调日志' },
  { key: 'conv', label: '会话（TODO）' },
  { key: 'api', label: '外部 API' },
  { key: 'audit', label: '审计' },
  { key: 'apiKey', label: 'API Key' },
  { type: 'divider' },
  { key: 'delete', label: '删除', danger: true },
]

function handleCardAction(key, record) {
  if (key === 'config') goConfig(record)
  else if (key === 'edit') openEdit(record)
  else if (key === 'suggested') openSuggested(record)
  else if (key === 'share') openShare(record)
  else if (key === 'callback') openCallback(record)
  else if (key === 'cbLog') openCallbackLogs(record)
  else if (key === 'conv') openConversations(record)
  else if (key === 'api') openExternalApis(record)
  else if (key === 'audit') openAudit(record)
  else if (key === 'apiKey') handleGenerateKey(record)
  else if (key === 'delete') handleDelete(record)
}

function handlePageChange(cur, size) {
  page.value = cur
  pageSize.value = size
  fetchList()
}

async function fetchList() {
  loading.value = true
  try {
    const res = await getAgentList({
      page: page.value,
      pageSize: pageSize.value,
      keyword: keyword.value || undefined,
    })
    if (res.code !== 0) return
    list.value = res.data?.list || []
    total.value = res.data?.total || 0
  } finally {
    loading.value = false
  }
}

function handleSearch() {
  page.value = 1
  fetchList()
}

function handleReset() {
  keyword.value = ''
  page.value = 1
  fetchList()
}

// ---------- 新增 / 编辑 ----------
const formOpen = ref(false)
const formMode = ref('create')
const formSaving = ref(false)
const formRef = ref()
const form = reactive({
  id: 0,
  name: '',
  description: '',
  systemPrompt: '',
  memoryRounds: 10,
  maxAiRounds: 10,
  idleTimeoutMinutes: 30,
  welcomeMessage: '',
  openingMessage: '',
  persona: '',
  clarificationStrategy: '',
  clarificationText: '',
  callbackEnabled: false,
  callbackTimeout: 15,
  appIds: [],
  defaultAppId: '',
})

const formRules = {
  name: [{ required: true, message: '请输入智能体名称', trigger: 'blur' }],
}

const strategyOptions = [
  { value: '', label: '不设置' },
  { value: 'always_ask', label: '总是先确认需求' },
  { value: 'ask_if_low_confidence', label: '不确定时澄清' },
  { value: 'never_ask', label: '不反问' },
]

function resetForm() {
  Object.assign(form, {
    id: 0,
    name: '',
    description: '',
    systemPrompt: '',
    memoryRounds: 10,
    maxAiRounds: 10,
    idleTimeoutMinutes: 30,
    welcomeMessage: '',
    openingMessage: '',
    persona: '',
    clarificationStrategy: '',
    clarificationText: '',
    callbackEnabled: false,
    callbackTimeout: 15,
    appIds: [],
    defaultAppId: '',
  })
}

function openCreate() {
  formMode.value = 'create'
  resetForm()
  formOpen.value = true
}

function openEdit(record) {
  formMode.value = 'edit'
  Object.assign(form, {
    id: record.id,
    name: record.name,
    description: record.description,
    systemPrompt: record.systemPrompt,
    memoryRounds: record.memoryRounds,
    maxAiRounds: record.maxAiRounds,
    idleTimeoutMinutes: record.idleTimeoutMinutes,
    welcomeMessage: record.welcomeMessage,
    openingMessage: record.openingMessage,
    persona: record.persona,
    clarificationStrategy: record.clarificationStrategy || '',
    clarificationText: record.clarificationText,
    callbackEnabled: !!record.callbackEnabled,
    callbackTimeout: record.callbackTimeout || 15,
    appIds: Array.isArray(record.appIds) ? [...record.appIds] : [],
    defaultAppId: record.defaultAppId || '',
  })
  formOpen.value = true
}

// AppID → 「应用名 - 平台」标签，避免默认 App 下拉只显示原始 AppID
const appLabels = ref({})

async function loadAppLabels() {
  try {
    const res = await getAllAppWithPlatforms()
    if (res.code !== 0 || !Array.isArray(res.data)) return
    const map = {}
    for (const app of res.data) {
      for (const p of app.platforms || []) {
        const id = p.appId ?? p.id
        if (!id) continue
        const platform = platformTypeKV[p.platformType]
        map[id] = platform ? `${app.appName} - ${platform}` : app.appName
      }
    }
    appLabels.value = map
  } catch {
    /* 应用列表加载失败时回退显示 AppID */
  }
}

const appIdOptions = computed(() =>
  (form.appIds || []).map((id) => ({ value: id, label: appLabels.value[id] || id })),
)

watch(
  () => form.appIds,
  (ids) => {
    if (!ids || !ids.length) {
      form.defaultAppId = ''
      return
    }
    if (!ids.includes(form.defaultAppId)) form.defaultAppId = ids[0]
  },
)

async function handleSave() {
  await formRef.value.validate()
  formSaving.value = true
  try {
    const payload = {
      ...form,
      scope: '',
      // 默认 AppID 必须是已选 AppID；未选 App 时一并置空
      defaultAppId: form.appIds.length ? (form.defaultAppId || form.appIds[0]) : '',
    }
    const res = formMode.value === 'create' ? await createAgent(payload) : await updateAgent(payload)
    if (res.code !== 0) return
    message.success(formMode.value === 'create' ? '创建成功' : '保存成功')
    formOpen.value = false
    fetchList()
  } finally {
    formSaving.value = false
  }
}

function goConfig(record) {
  router.push(`/customer/cs-agent-config/${record.id}`)
}

function handleDelete(record) {  modal.confirm({
    title: `确认删除智能体「${record.name}」？`,
    okText: '删除',
    okButtonProps: { danger: true },
    cancelText: '取消',
    onOk: async () => {
      const res = await deleteAgent(record.id)
      if (res.code !== 0) return
      message.success('已删除')
      fetchList()
    },
  })
}

// ---------- API Key ----------
const apiKeyOpen = ref(false)
const apiKeyValue = ref('')
const apiKeyPrefix = ref('')

async function handleGenerateKey(record) {
  modal.confirm({
    title: `为「${record.name}」生成新的 API Key？`,
    content: '重新生成后旧 Key 立即失效。',
    okText: '生成',
    cancelText: '取消',
    onOk: async () => {
      const res = await generateAgentApiKey(record.id)
      if (res.code !== 0) return
      apiKeyValue.value = res.data?.apiKey || ''
      apiKeyPrefix.value = res.data?.prefix || ''
      apiKeyOpen.value = true
      fetchList()
    },
  })
}

async function copyApiKey() {
  try {
    await navigator.clipboard.writeText(apiKeyValue.value)
    message.success('已复制')
  } catch {
    message.warning('复制失败，请手动选择复制')
  }
}

// ---------- 推荐问题 ----------
const sqOpen = ref(false)
const sqSaving = ref(false)
const sqAgent = ref(null)
const sqList = ref([])

async function openSuggested(record) {
  sqAgent.value = record
  const res = await getSuggestedQuestions(record.id)
  if (res.code !== 0) return
  sqList.value = (res.data?.list || []).map((q) => ({ questionText: q.questionText, sortOrder: q.sortOrder }))
  if (!sqList.value.length) sqList.value = [{ questionText: '', sortOrder: 0 }]
  sqOpen.value = true
}

function addSuggested() {
  if (sqList.value.length >= 6) {
    message.warning('最多 6 条推荐问题')
    return
  }
  sqList.value.push({ questionText: '', sortOrder: sqList.value.length })
}

function removeSuggested(index) {
  sqList.value.splice(index, 1)
}

async function saveSuggested() {
  const questions = sqList.value
    .map((q, i) => ({ questionText: q.questionText.trim(), sortOrder: i }))
    .filter((q) => q.questionText)
  sqSaving.value = true
  try {
    const res = await saveSuggestedQuestions(sqAgent.value.id, questions)
    if (res.code !== 0) return
    message.success('已保存')
    sqOpen.value = false
  } finally {
    sqSaving.value = false
  }
}

// ---------- 共享 ----------
const shareOpen = ref(false)
const shareLoading = ref(false)
const shareAgent = ref(null)
const shareList = ref([])
const shareUserId = ref('')

const shareColumns = [
  { title: '用户', key: 'user' },
  { title: '邮箱', key: 'email', width: 180 },
  { title: '操作', key: 'op', width: 90 },
]

async function openShare(record) {
  shareAgent.value = record
  shareOpen.value = true
  await fetchShares()
}

async function fetchShares() {
  shareLoading.value = true
  try {
    const res = await getAgentShares(shareAgent.value.id)
    if (res.code !== 0) return
    shareList.value = res.data?.list || []
  } finally {
    shareLoading.value = false
  }
}

async function addShare() {
  const userId = Number(shareUserId.value)
  if (!userId) {
    message.warning('请输入用户 ID')
    return
  }
  const res = await createAgentShare(shareAgent.value.id, userId)
  if (res.code !== 0) return
  message.success('已共享')
  shareUserId.value = ''
  fetchShares()
}

async function removeShare(item) {
  const res = await deleteAgentShare(shareAgent.value.id, item.userId)
  if (res.code !== 0) return
  message.success('已取消共享')
  fetchShares()
}

// ---------- 区域回调 ----------
const callbackOpen = ref(false)
const callbackSaving = ref(false)
const callbackAgent = ref(null)
const callbackList = ref([])

async function openCallback(record) {
  callbackAgent.value = record
  const res = await getAgentCallbacks(record.id)
  if (res.code !== 0) return
  callbackList.value = res.data?.list || []
  if (!callbackList.value.length) callbackList.value = [{ regionCode: 'cn', callbackUrl: '' }]
  callbackOpen.value = true
}

function addCallback() {
  callbackList.value.push({ regionCode: '', callbackUrl: '' })
}

function removeCallback(index) {
  callbackList.value.splice(index, 1)
}

async function saveCallback() {
  const configs = callbackList.value.filter((c) => c.regionCode.trim())
  callbackSaving.value = true
  try {
    const res = await saveAgentCallbacks(callbackAgent.value.id, configs)
    if (res.code !== 0) return
    message.success('已保存')
    callbackOpen.value = false
    fetchList()
  } finally {
    callbackSaving.value = false
  }
}

// ---------- 审计 ----------
const auditOpen = ref(false)
const auditLoading = ref(false)
const auditList = ref([])
const auditTotal = ref(0)
const auditPage = ref(1)
const auditPageSize = ref(20)
const auditAgent = ref(null)

const auditColumns = [
  { title: '操作', dataIndex: 'operationType', key: 'operationType', width: 180 },
  { title: '操作人', dataIndex: 'username', key: 'username', width: 140 },
  { title: '时间', key: 'createdAt', width: 170 },
  { title: '变更内容', dataIndex: 'changes', key: 'changes', ellipsis: true },
]

const auditPagination = computed(() => ({
  current: auditPage.value,
  pageSize: auditPageSize.value,
  total: auditTotal.value,
  onChange: (cur, size) => {
    auditPage.value = cur
    auditPageSize.value = size
    fetchAudit()
  },
}))

async function openAudit(record) {
  auditAgent.value = record
  auditPage.value = 1
  auditOpen.value = true
  await fetchAudit()
}

async function fetchAudit() {
  auditLoading.value = true
  try {
    const res = await getAgentAuditLogs(auditAgent.value.id, auditPage.value, auditPageSize.value)
    if (res.code !== 0) return
    auditList.value = res.data?.list || []
    auditTotal.value = res.data?.total || 0
  } finally {
    auditLoading.value = false
  }
}

// ---------- 回调日志 ----------
const cbLogOpen = ref(false)
const cbLogLoading = ref(false)
const cbLogList = ref([])
const cbLogTotal = ref(0)
const cbLogPage = ref(1)
const cbLogPageSize = ref(20)
const cbLogAgent = ref(null)
const cbTesting = ref(false)

const cbLogColumns = [
  { title: '事件', dataIndex: 'eventType', key: 'eventType', width: 120 },
  { title: '地址', dataIndex: 'requestUrl', key: 'requestUrl', ellipsis: true },
  { title: '状态', key: 'status', width: 110, align: 'center' },
  { title: 'HTTP', dataIndex: 'responseStatus', key: 'responseStatus', width: 80, align: 'center' },
  { title: '耗时(ms)', dataIndex: 'elapsedMs', key: 'elapsedMs', width: 100, align: 'center' },
  { title: '时间', key: 'createdAt', width: 170 },
]

const cbLogPagination = computed(() => ({
  current: cbLogPage.value,
  pageSize: cbLogPageSize.value,
  total: cbLogTotal.value,
  onChange: (cur, size) => {
    cbLogPage.value = cur
    cbLogPageSize.value = size
    fetchCallbackLogs()
  },
}))

async function openCallbackLogs(record) {
  cbLogAgent.value = record
  cbLogPage.value = 1
  cbLogOpen.value = true
  await fetchCallbackLogs()
}

async function fetchCallbackLogs() {
  cbLogLoading.value = true
  try {
    const res = await getCallbackLogs(cbLogAgent.value.id, '', cbLogPage.value, cbLogPageSize.value)
    if (res.code !== 0) return
    cbLogList.value = res.data?.list || []
    cbLogTotal.value = res.data?.total || 0
  } finally {
    cbLogLoading.value = false
  }
}

async function sendTestCallback() {
  cbTesting.value = true
  try {
    const res = await testAgentCallback(cbLogAgent.value.id)
    if (res.code !== 0) return
    const d = res.data || {}
    if (d.success) message.success(`测试成功：HTTP ${d.statusCode}，${d.elapsedMs}ms`)
    else message.warning(`测试失败：${d.message || '未知错误'}`)
    fetchCallbackLogs()
  } finally {
    cbTesting.value = false
  }
}

// ---------- 会话查看 ----------
const convOpen = ref(false)
const convLoading = ref(false)
const convList = ref([])
const convTotal = ref(0)
const convPage = ref(1)
const convPageSize = ref(20)
const convAgent = ref(null)

const convColumns = [
  { title: '会话ID', dataIndex: 'sessionId', key: 'sessionId', width: 220 },
  { title: '状态', dataIndex: 'status', key: 'status', width: 100, align: 'center' },
  { title: '升级', key: 'escalated', width: 80, align: 'center' },
  { title: '评分', dataIndex: 'aiRating', key: 'aiRating', width: 80, align: 'center' },
  { title: '消息数', dataIndex: 'messageCount', key: 'messageCount', width: 90, align: 'center' },
  { title: '开始时间', key: 'startedAt', width: 170 },
  { title: '操作', key: 'action', width: 100 },
]

const convPagination = computed(() => ({
  current: convPage.value,
  pageSize: convPageSize.value,
  total: convTotal.value,
  onChange: (cur, size) => {
    convPage.value = cur
    convPageSize.value = size
    fetchConversations()
  },
}))

async function openConversations(record) {
  convAgent.value = record
  convPage.value = 1
  convOpen.value = true
  await fetchConversations()
}

async function fetchConversations() {
  convLoading.value = true
  try {
    const res = await getConversations(convAgent.value.id, '', convPage.value, convPageSize.value)
    if (res.code !== 0) return
    convList.value = res.data?.list || []
    convTotal.value = res.data?.total || 0
  } finally {
    convLoading.value = false
  }
}

const messagesOpen = ref(false)
const messagesLoading = ref(false)
const messages = ref([])
const messagesSession = ref(null)

async function openMessages(record) {
  messagesSession.value = record
  messagesOpen.value = true
  messagesLoading.value = true
  try {
    const res = await getConversationMessages(convAgent.value.id, record.sessionId)
    if (res.code !== 0) return
    messages.value = res.data?.list || []
  } finally {
    messagesLoading.value = false
  }
}

// ---------- 外部 API 配置 ----------
const apiOpen = ref(false)
const apiLoading = ref(false)
const apiAgent = ref(null)
const apiList = ref([])
const apiColumns = [
  { title: '类型', dataIndex: 'serviceType', key: 'serviceType', width: 100, align: 'center' },
  { title: '端点', dataIndex: 'endpointUrl', key: 'endpointUrl', ellipsis: true },
  { title: '已验证', key: 'isVerified', width: 90, align: 'center' },
  { title: '操作', key: 'action', width: 200 },
]

const apiFormOpen = ref(false)
const apiSaving = ref(false)
const apiForm = reactive({ id: 0, agentId: 0, serviceType: 'device', endpointUrl: '', authHeader: '' })

async function openExternalApis(record) {
  apiAgent.value = record
  apiOpen.value = true
  await fetchExternalApis()
}

async function fetchExternalApis() {
  apiLoading.value = true
  try {
    const res = await getExternalAPIConfigs(apiAgent.value.id)
    if (res.code === 0) apiList.value = res.data?.list || []
  } finally {
    apiLoading.value = false
  }
}

function openApiCreate() {
  Object.assign(apiForm, { id: 0, agentId: apiAgent.value.id, serviceType: 'device', endpointUrl: '', authHeader: '' })
  apiFormOpen.value = true
}

function openApiEdit(record) {
  Object.assign(apiForm, {
    id: record.id,
    agentId: apiAgent.value.id,
    serviceType: record.serviceType,
    endpointUrl: record.endpointUrl,
    authHeader: '',
  })
  apiFormOpen.value = true
}

async function saveExternalApi() {
  if (!apiForm.endpointUrl) {
    message.warning('请填写端点地址')
    return
  }
  apiSaving.value = true
  try {
    const res = apiForm.id ? await updateExternalAPIConfig(apiForm) : await createExternalAPIConfig(apiForm)
    if (res.code !== 0) return
    message.success('已保存')
    apiFormOpen.value = false
    fetchExternalApis()
  } finally {
    apiSaving.value = false
  }
}

async function verifyExternalApi(record) {
  const res = await verifyExternalAPIConfig(record.id)
  if (res.code !== 0) return
  message.success(res.data?.message || '已验证')
  fetchExternalApis()
}

function removeExternalApi(record) {
  modal.confirm({
    title: '确认删除该外部 API 配置？',
    okButtonProps: { danger: true },
    onOk: async () => {
      const res = await deleteExternalAPIConfig(record.id)
      if (res.code !== 0) return
      message.success('已删除')
      fetchExternalApis()
    },
  })
}

onMounted(() => {
  fetchList()
  loadAppLabels()
})
</script>

<template>
  <hmContainer>
    <div class="agent-page">
      <!-- Page Header -->
      <div class="page-header" style="justify-content: flex-end">
        <a-button type="primary" @click="openCreate">
          <template #icon><PlusOutlined /></template>
          新建智能体
        </a-button>
      </div>

      <!-- Toolbar -->
      <div class="toolbar">
        <div class="search-wrap">
          <a-input
            v-model:value="keyword"
            placeholder="智能体名称 / 描述"
            allow-clear
            style="width: 100%"
            @press-enter="handleSearch"
          >
            <template #prefix><SearchOutlined /></template>
          </a-input>
        </div>
        <span class="search-count">共 {{ total }} 个</span>
        <a-button type="primary" @click="handleSearch">
          <template #icon><SearchOutlined /></template>
          查询
        </a-button>
        <a-button @click="handleReset">
          <template #icon><ReloadOutlined /></template>
          重置
        </a-button>
      </div>

      <!-- Loading -->
      <div v-if="loading" class="loading-state">
        <a-spin />
        <span>加载中...</span>
      </div>

      <!-- Empty -->
      <div v-else-if="!list.length" class="empty-state">
        <a-empty description="暂无智能体">
          <a-button type="primary" @click="openCreate">
            <template #icon><PlusOutlined /></template>
            新建第一个智能体
          </a-button>
        </a-empty>
      </div>

      <!-- Agent Grid -->
      <template v-else>
        <div class="agent-grid">
          <a-card
            v-for="record in list"
            :key="record.id"
            hoverable
            variant="borderless"
            class="agent-card"
            :styles="{ body: { padding: '20px' } }"
            @click="goConfig(record)"
          >
            <div class="card-top">
              <div class="card-avatar">{{ getInitial(record.name) }}</div>
              <div class="card-info">
                <h3 class="card-name">{{ record.name }}</h3>
                <span class="card-version">
                  ID: {{ record.id }} · 记忆 {{ record.memoryRounds ?? '-' }} 轮 · 最大 {{ record.maxAiRounds ?? '-' }} 轮
                </span>
              </div>
              <a-dropdown
                :trigger="['click']"
                placement="bottomRight"
                :menu="{ items: cardMenuItems, onClick: ({ key }) => handleCardAction(key, record) }"
              >
                <a-button type="text" size="small" title="更多操作" @click.stop>
                  <template #icon><MoreOutlined /></template>
                </a-button>
              </a-dropdown>
            </div>
            <p class="card-desc">{{ record.description || '暂无描述' }}</p>
            <div class="card-footer">
              <span class="card-date">更新于 {{ formatTs(record.updatedAt) }}</span>
              <a-badge
                :status="record.callbackEnabled ? 'success' : 'default'"
                :text="record.callbackEnabled ? '回调启用' : '回调关闭'"
              />
            </div>
          </a-card>
        </div>

        <div class="page-pagination">
          <a-pagination
            :current="page"
            :page-size="pageSize"
            :total="total"
            show-size-changer
            :page-size-options="['10', '20', '50', '100']"
            :show-total="(t) => `共 ${t} 条`"
            @change="handlePageChange"
          />
        </div>
      </template>
    </div>

    <!-- 新增/编辑 -->
    <a-drawer
      v-model:open="formOpen"
      placement="right"
      :size="640"
      :title="formMode === 'create' ? '新建智能体' : '编辑智能体'"
      :mask-closable="false"
    >
      <a-form ref="formRef" :model="form" :rules="formRules" layout="vertical">
        <a-form-item label="所属 App">
          <AppPlatformCascader
            multiple
            v-model:identifier="form.appIds"
            placeholder="请选择所属应用（同一应用下的平台实例 AppID）"
          />
        </a-form-item>
        <a-form-item v-if="form.appIds.length" label="默认 AppID">
          <a-select v-model:value="form.defaultAppId" :options="appIdOptions" placeholder="默认取第一个" allow-clear />
        </a-form-item>
        <a-form-item label="名称" name="name">
          <a-input v-model:value="form.name" :maxlength="200" placeholder="智能体名称" />
        </a-form-item>
        <a-form-item label="描述">
          <a-textarea v-model:value="form.description" :rows="2" :maxlength="1000" />
        </a-form-item>
        <a-form-item label="系统提示词">
          <a-textarea v-model:value="form.systemPrompt" :rows="5" />
        </a-form-item>
        <div class="grid grid-cols-3 gap-12">
          <a-form-item label="记忆轮数（1-30）">
            <a-input-number v-model:value="form.memoryRounds" :min="1" :max="30" style="width: 100%" />
          </a-form-item>
          <a-form-item label="最大 AI 轮数">
            <a-input-number v-model:value="form.maxAiRounds" :min="1" :max="100" style="width: 100%" />
          </a-form-item>
          <a-form-item label="空闲超时（分钟）">
            <a-input-number v-model:value="form.idleTimeoutMinutes" :min="0" :max="1440" style="width: 100%" />
          </a-form-item>
        </div>
        <a-form-item label="欢迎语">
          <a-textarea v-model:value="form.welcomeMessage" :rows="2" />
        </a-form-item>
        <a-form-item label="开场白">
          <a-textarea v-model:value="form.openingMessage" :rows="2" />
        </a-form-item>
        <a-form-item label="人设">
          <a-textarea v-model:value="form.persona" :rows="2" />
        </a-form-item>
        <a-form-item label="澄清策略">
          <a-select v-model:value="form.clarificationStrategy" :options="strategyOptions" />
        </a-form-item>
        <a-form-item label="澄清话术">
          <a-textarea v-model:value="form.clarificationText" :rows="2" />
        </a-form-item>
        <div class="grid grid-cols-2 gap-12">
          <a-form-item label="启用第三方回调">
            <a-switch v-model:checked="form.callbackEnabled" />
          </a-form-item>
          <a-form-item label="回调超时（秒）">
            <a-input-number v-model:value="form.callbackTimeout" :min="1" :max="30" style="width: 100%" />
          </a-form-item>
        </div>
      </a-form>
      <template #footer>
        <a-space>
          <a-button @click="formOpen = false">
            <template #icon><CloseOutlined /></template>
            取消
          </a-button>
          <a-button type="primary" :loading="formSaving" @click="handleSave">
            <template #icon><CheckOutlined /></template>
            保存
          </a-button>
        </a-space>
      </template>
    </a-drawer>

    <!-- API Key -->
    <a-modal v-model:open="apiKeyOpen" title="API Key（仅显示一次）" :width="560">
      <a-alert type="warning" show-icon title="请立即复制保存，关闭后无法再次查看明文。" class="mb-12" />
      <a-input :value="apiKeyValue" readonly style="font-family: monospace" />
      <template #footer>
        <a-space>
          <a-button @click="apiKeyOpen = false">
            <template #icon><CloseOutlined /></template>
            关闭
          </a-button>
          <a-button type="primary" @click="copyApiKey">
            <template #icon><CopyOutlined /></template>
            复制
          </a-button>
        </a-space>
      </template>
    </a-modal>

    <!-- 推荐问题 -->
    <a-drawer v-model:open="sqOpen" placement="right" :size="560" title="推荐问题（最多 6 条）" :mask-closable="false">
      <div v-for="(item, index) in sqList" :key="index" class="flex items-center gap-8 mb-12">
        <a-input v-model:value="item.questionText" :maxlength="500" :placeholder="`问题 ${index + 1}`" />
        <a-button danger @click="removeSuggested(index)">
          <template #icon><DeleteOutlined /></template>
          删除
        </a-button>
      </div>
      <a-button block :disabled="sqList.length >= 6" @click="addSuggested">
        <template #icon><PlusOutlined /></template>
        添加问题
      </a-button>
      <template #footer>
        <a-space>
          <a-button @click="sqOpen = false">
            <template #icon><CloseOutlined /></template>
            取消
          </a-button>
          <a-button type="primary" :loading="sqSaving" @click="saveSuggested">
            <template #icon><CheckOutlined /></template>
            保存
          </a-button>
        </a-space>
      </template>
    </a-drawer>

    <!-- 共享 -->
    <a-drawer v-model:open="shareOpen" placement="right" :size="560" title="共享智能体" :mask-closable="false">
      <div class="flex items-center gap-8 mb-12">
        <a-input v-model:value="shareUserId" placeholder="输入企业内用户 ID" />
        <a-button type="primary" @click="addShare">
          <template #icon><PlusOutlined /></template>
          添加
        </a-button>
      </div>
      <a-table :data-source="shareList" :columns="shareColumns" :loading="shareLoading" row-key="id" size="small" :pagination="false">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'user'">{{ record.name || record.username || record.userId }}</template>
          <template v-else-if="column.key === 'email'">{{ record.email || '-' }}</template>
          <template v-else-if="column.key === 'op'">
            <a-button type="link" size="small" danger class="p-0" @click="removeShare(record)">
              <template #icon><DeleteOutlined /></template>
              移除
            </a-button>
          </template>
        </template>
      </a-table>
    </a-drawer>

    <!-- 区域回调 -->
    <a-drawer v-model:open="callbackOpen" placement="right" :size="560" title="区域回调地址" :mask-closable="false">
      <div v-for="(item, index) in callbackList" :key="index" class="flex items-center gap-8 mb-12">
        <a-input v-model:value="item.regionCode" placeholder="区域编码，如 cn" style="width: 130px" />
        <a-input v-model:value="item.callbackUrl" placeholder="回调 URL，留空表示禁用" />
        <a-button danger @click="removeCallback(index)">
          <template #icon><DeleteOutlined /></template>
          删除
        </a-button>
      </div>
      <a-button block @click="addCallback">
        <template #icon><PlusOutlined /></template>
        添加区域
      </a-button>
      <template #footer>
        <a-space>
          <a-button @click="callbackOpen = false">
            <template #icon><CloseOutlined /></template>
            取消
          </a-button>
          <a-button type="primary" :loading="callbackSaving" @click="saveCallback">
            <template #icon><CheckOutlined /></template>
            保存
          </a-button>
        </a-space>
      </template>
    </a-drawer>

    <!-- 审计 -->
    <a-drawer v-model:open="auditOpen" placement="right" :size="720" title="操作审计" :mask-closable="false">
      <a-table
        :data-source="auditList"
        :columns="auditColumns"
        :loading="auditLoading"
        row-key="id"
        size="small"
        :pagination="auditPagination"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'createdAt'">{{ formatTs(record.createdAt) }}</template>
          <template v-else-if="column.key === 'changes'">
            <span style="font-family: monospace; font-size: 12px">{{ record.changes || '-' }}</span>
          </template>
        </template>
      </a-table>
    </a-drawer>

    <!-- 回调日志 -->
    <a-drawer v-model:open="cbLogOpen" placement="right" :size="820" title="回调日志" :mask-closable="false">
      <div class="flex items-center gap-12 mb-12">
        <a-button type="primary" :loading="cbTesting" @click="sendTestCallback">
          <template #icon><SendOutlined /></template>
          发送测试回调
        </a-button>
        <a-button @click="fetchCallbackLogs">
          <template #icon><ReloadOutlined /></template>
          刷新
        </a-button>
      </div>
      <a-table
        :data-source="cbLogList"
        :columns="cbLogColumns"
        :loading="cbLogLoading"
        row-key="id"
        size="small"
        :pagination="cbLogPagination"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'status'">
            <a-tag :color="record.status === 'success' ? 'green' : 'red'">{{ record.status }}</a-tag>
          </template>
          <template v-else-if="column.key === 'createdAt'">{{ formatTs(record.createdAt) }}</template>
        </template>
        <template #emptyText>
          <a-empty v-if="!cbLogLoading" description="暂无回调记录" />
        </template>
      </a-table>
    </a-drawer>

    <!-- 会话 -->
    <a-drawer v-model:open="convOpen" placement="right" :size="900" title="会话记录" :mask-closable="false">
      <a-alert
        class="mb-12"
        type="warning"
        show-icon
        :closable="false"
        message="TODO：功能开发中"
      />
      <a-table
        :data-source="convList"
        :columns="convColumns"
        :loading="convLoading"
        row-key="id"
        size="small"
        :pagination="convPagination"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'status'">
            <a-tag>{{ record.status }}</a-tag>
          </template>
          <template v-else-if="column.key === 'escalated'">
            <a-tag :color="record.isEscalated ? 'red' : 'default'">{{ record.isEscalated ? '是' : '否' }}</a-tag>
          </template>
          <template v-else-if="column.key === 'startedAt'">{{ formatTs(record.startedAt) }}</template>
          <template v-else-if="column.key === 'action'">
            <a-button type="link" size="small" class="p-0" @click="openMessages(record)">
              <template #icon><EyeOutlined /></template>
              消息
            </a-button>
          </template>
        </template>
        <template #emptyText>
          <a-empty v-if="!convLoading" description="暂无会话" />
        </template>
      </a-table>
    </a-drawer>

    <a-modal v-model:open="messagesOpen" :title="`会话消息 - ${messagesSession?.sessionId || ''}`" :width="760" :footer="null" :z-index="1300">
      <a-spin :spinning="messagesLoading">
        <div v-for="m in messages" :key="m.id" class="mb-12">
          <div style="color: #999; font-size: 12px">
            {{ m.role === 'user' ? '用户' : m.role === 'assistant' ? 'AI' : m.role }} · {{ formatTs(m.createdAt) }}
          </div>
          <div
            :style="{
              whiteSpace: 'pre-wrap',
              background: m.role === 'user' ? '#e6f4ff' : '#fafafa',
              padding: '8px',
              borderRadius: '4px',
            }"
          >{{ m.content }}</div>
        </div>
        <a-empty v-if="!messagesLoading && !messages.length" description="暂无消息" />
      </a-spin>
    </a-modal>
    <!-- 外部 API -->
    <a-drawer v-model:open="apiOpen" placement="right" :size="760" title="外部 API 配置" :mask-closable="false">
      <div class="flex items-center mb-12">
        <div class="flex-1"></div>
        <a-button type="primary" @click="openApiCreate">
          <template #icon><PlusOutlined /></template>
          新增配置
        </a-button>
      </div>
      <a-table :data-source="apiList" :columns="apiColumns" :loading="apiLoading" row-key="id" size="small" :pagination="false">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'isVerified'">
            <a-tag :color="record.isVerified ? 'green' : 'default'">{{ record.isVerified ? '是' : '否' }}</a-tag>
          </template>
          <template v-else-if="column.key === 'action'">
            <a-space :size="8">
              <a-button type="link" size="small" class="p-0" @click="openApiEdit(record)">
                <template #icon><EditOutlined /></template>
                编辑
              </a-button>
              <a-button type="link" size="small" class="p-0" @click="verifyExternalApi(record)">
                <template #icon><CheckOutlined /></template>
                验证
              </a-button>
              <a-button type="link" size="small" class="p-0" danger @click="removeExternalApi(record)">
                <template #icon><DeleteOutlined /></template>
                删除
              </a-button>
            </a-space>
          </template>
        </template>
      </a-table>
    </a-drawer>

    <a-modal v-model:open="apiFormOpen" :title="apiForm.id ? '编辑外部 API' : '新增外部 API'" :width="560" :z-index="1300">
      <a-form layout="vertical">
        <a-form-item label="服务类型">
          <a-select
            v-model:value="apiForm.serviceType"
            :options="[
              { value: 'device', label: '设备' },
              { value: 'order', label: '订单' },
              { value: 'auth', label: '鉴权' },
            ]"
          />
        </a-form-item>
        <a-form-item label="端点地址">
          <a-input v-model:value="apiForm.endpointUrl" />
        </a-form-item>
        <a-form-item :label="`鉴权头${apiForm.id ? '（留空表示不修改）' : ''}`">
          <a-input-password v-model:value="apiForm.authHeader" />
        </a-form-item>
      </a-form>
      <template #footer>
        <a-space>
          <a-button @click="apiFormOpen = false">
            <template #icon><CloseOutlined /></template>
            取消
          </a-button>
          <a-button type="primary" :loading="apiSaving" @click="saveExternalApi">
            <template #icon><CheckOutlined /></template>
            保存
          </a-button>
        </a-space>
      </template>
    </a-modal>
  </hmContainer>
</template>

<style scoped>
.agent-page { max-width: 100%; }

.page-header {
  display: flex; align-items: flex-start; justify-content: flex-end; margin-bottom: 28px;
}

.toolbar { display: flex; align-items: center; gap: 12px; margin-bottom: 20px; }
.search-wrap { flex: 1; min-width: 0; }
.search-count { font-size: 11px; font-weight: 700; color: rgba(0, 0, 0, 0.45); white-space: nowrap; }

.loading-state {
  display: flex; align-items: center; justify-content: center; gap: 10px;
  padding: 80px 0; color: rgba(0, 0, 0, 0.45); font-size: 14px;
}

.empty-state { text-align: center; padding: 80px 0; color: rgba(0, 0, 0, 0.45); }

.agent-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 16px; }

.agent-card { cursor: pointer; }

.card-top { display: flex; align-items: center; gap: 12px; margin-bottom: 12px; }
.card-avatar {
  width: 40px; height: 40px; border-radius: 10px; flex-shrink: 0;
  background: linear-gradient(135deg, #1677ff, #4096ff); color: #fff;
  display: flex; align-items: center; justify-content: center;
  font-size: 16px; font-weight: 800;
}
.card-info { flex: 1; min-width: 0; }
.card-name {
  margin: 0; font-size: 15px; font-weight: 700; color: rgba(0, 0, 0, 0.88);
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.card-version {
  font-size: 10px; color: rgba(0, 0, 0, 0.45); font-weight: 600;
  display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}

.card-desc {
  font-size: 13px; color: rgba(0, 0, 0, 0.65); line-height: 1.5; margin: 0 0 14px;
  overflow: hidden; text-overflow: ellipsis; display: -webkit-box;
  -webkit-line-clamp: 2; -webkit-box-orient: vertical; min-height: 39px;
}

.card-footer {
  display: flex; align-items: center; justify-content: space-between; gap: 8px;
  padding-top: 12px; border-top: 1px solid rgba(0, 0, 0, 0.04);
}
.card-date { font-size: 11px; color: rgba(0, 0, 0, 0.45); font-weight: 500; }

.page-pagination { display: flex; justify-content: flex-end; margin-top: 20px; }
</style>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { App } from 'antdv-next'
import { DeleteOutlined, EditOutlined, PlusOutlined, ReloadOutlined, SyncOutlined } from '@antdv-next/icons'
import dayjs from 'dayjs'
import AgentKnowledgePanel from './components/AgentKnowledgePanel.vue'
import { clearAgentTestChat, getCsEnterpriseOptions, testAgentChat } from '@/api/customer/admin/csAdmin.js'
import { getLLMConfigs } from '@/api/customer/admin/csSettings.js'
import {
  createAgent,
  deleteAgent,
  getAgentList,
  getSyncedCompanies,
  syncAgentTemplate,
  unsyncAgentTemplate,
  updateAgent,
} from '@/api/customer/admin/csAgent.js'

const { message, modal } = App.useApp()

const list = ref([])
const loading = ref(false)
const total = ref(0)
const page = ref(1)
const pageSize = ref(20)
const keyword = ref('')

const pagination = computed(() => ({
  current: page.value,
  pageSize: pageSize.value,
  total: total.value,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50', '100'],
  showTotal: (t) => `共 ${t} 条`,
  onChange: (cur, size) => {
    page.value = cur
    pageSize.value = size
    fetchList()
  },
}))

const columns = [
  { title: '名称', dataIndex: 'name', key: 'name', width: 220 },
  { title: '描述', dataIndex: 'description', key: 'description', ellipsis: true },
  { title: 'LLM 配置', key: 'llm', width: 220 },
  { title: '记忆轮数', dataIndex: 'memoryRounds', key: 'memoryRounds', width: 100, align: 'center' },
  { title: '已同步企业', key: 'syncedEnterpriseCount', width: 120, align: 'center' },
  { title: '创建时间', key: 'createdAt', width: 170 },
  // 5 个文字按钮（编辑/同步企业/知识库/测试/删除）需足够宽度，否则会被挤压换行/裁切
  { title: '操作', key: 'action', width: 340, fixed: 'right', align: 'center' },
]

function formatTs(ts) {
  return ts ? dayjs(ts * 1000).format('YYYY-MM-DD HH:mm:ss') : '-'
}

async function fetchList() {
  loading.value = true
  try {
    const res = await getAgentList({
      page: page.value,
      pageSize: pageSize.value,
      scope: 'template',
      keyword: keyword.value || undefined,
    })
    if (res.code !== 0) return
    list.value = res.data?.list || []
    total.value = res.data?.total || 0
  } finally {
    loading.value = false
  }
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
  llmConfigId: undefined,
  systemPrompt: '',
  memoryRounds: 5,
  welcomeMessage: '',
})

const formRules = {
  name: [{ required: true, message: '请输入智能体名称', trigger: 'blur' }],
}

const llmOptions = ref([])

async function fetchLLMOptions() {
  if (llmOptions.value.length) return
  try {
    const res = await getLLMConfigs()
    if (res.code !== 0) return
    llmOptions.value = (res.data?.list || [])
      .filter((item) => item.status === 'verified')
      .map((item) => ({
        value: item.id,
        label: `${item.providerType} / ${item.modelName}`,
      }))
  } catch {
    // 模型列表拉取失败不阻塞表单填写
  }
}

function resetForm() {
  Object.assign(form, {
    id: 0,
    name: '',
    description: '',
    llmConfigId: undefined,
    systemPrompt: '',
    memoryRounds: 5,
    welcomeMessage: '',
  })
}

function openCreate() {
  formMode.value = 'create'
  resetForm()
  formOpen.value = true
  fetchLLMOptions()
}

function openEdit(record) {
  formMode.value = 'edit'
  Object.assign(form, {
    id: record.id,
    name: record.name,
    description: record.description,
    llmConfigId: record.llmConfigId || undefined,
    systemPrompt: record.systemPrompt,
    memoryRounds: record.memoryRounds,
    welcomeMessage: record.welcomeMessage,
  })
  formOpen.value = true
  fetchLLMOptions()
}

async function handleSave() {
  await formRef.value.validate()
  formSaving.value = true
  try {
    const payload = {
      name: form.name,
      description: form.description || undefined,
      llmConfigId: form.llmConfigId || undefined,
      systemPrompt: form.systemPrompt || undefined,
      memoryRounds: form.memoryRounds,
      welcomeMessage: form.welcomeMessage || undefined,
    }
    const res =
      formMode.value === 'create'
        ? await createAgent({ ...payload, scope: 'template' })
        : await updateAgent({ id: form.id, ...payload })
    if (res.code !== 0) return
    message.success(formMode.value === 'create' ? '创建成功' : '保存成功')
    formOpen.value = false
    fetchList()
  } finally {
    formSaving.value = false
  }
}

function handleDelete(record) {
  modal.confirm({
    title: `确认删除模板「${record.name}」？`,
    content: '已同步到企业的副本不会被删除。',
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

// ---------- 同步 ----------
const syncOpen = ref(false)
const syncSaving = ref(false)
const syncAgent = ref(null)
const syncEnterpriseIds = ref([])
const syncSearchText = ref('')
const enterpriseOptions = ref([])
const enterpriseLoading = ref(false)
const syncedList = ref([])
const syncedLoading = ref(false)

const syncedCompanyIds = computed(() => new Set(syncedList.value.map((item) => String(item.companyId))))

const filteredEnterprises = computed(() => {
  const keyword = syncSearchText.value.trim().toLowerCase()
  if (!keyword) return enterpriseOptions.value
  return enterpriseOptions.value.filter((item) => item.label.toLowerCase().includes(keyword))
})

const selectedEnterprises = computed(() =>
  syncEnterpriseIds.value.map((id) => {
    const found = enterpriseOptions.value.find((item) => item.value === id)
    return { id, name: found?.label || id }
  }),
)


const knowledgeOpen = ref(false)
const knowledgeAgent = ref(null)

function openKnowledge(record) {
  knowledgeAgent.value = record
  knowledgeOpen.value = true
}

async function fetchEnterpriseOptions() {
  if (enterpriseOptions.value.length) return
  enterpriseLoading.value = true
  try {
    const res = await getCsEnterpriseOptions({})
    if (res.code !== 0) return
    enterpriseOptions.value = (res.data?.list || []).map((item) => ({
      value: String(item.companyId),
      label: item.name || String(item.companyId),
    }))
  } finally {
    enterpriseLoading.value = false
  }
}

function addEnterprise(id) {
  if (syncedCompanyIds.value.has(id) || syncEnterpriseIds.value.includes(id)) return
  syncEnterpriseIds.value.push(id)
}

function removeEnterprise(id) {
  syncEnterpriseIds.value = syncEnterpriseIds.value.filter((item) => item !== id)
}

// ---------- 测试对话 ----------
const testOpen = ref(false)
const testAgent = ref(null)
const testMessages = ref([])
const testInput = ref('')
const testSending = ref(false)

function openTest(record) {
  testAgent.value = record
  testMessages.value = []
  testInput.value = ''
  testOpen.value = true
}

async function sendTestMessage() {
  const content = testInput.value.trim()
  if (!content) return
  testMessages.value.push({ role: 'user', content })
  testInput.value = ''
  testSending.value = true
  try {
    const res = await testAgentChat(testAgent.value.id, content)
    if (res.code !== 0) return
    testMessages.value.push({ role: 'assistant', content: res.data?.reply || '' })
  } finally {
    testSending.value = false
  }
}

async function clearTest() {
  await clearAgentTestChat(testAgent.value.id)
  testMessages.value = []
}

async function openSync(record) {
  syncAgent.value = record
  syncEnterpriseIds.value = []
  syncSearchText.value = ''
  syncOpen.value = true
  await Promise.all([fetchSynced(), fetchEnterpriseOptions()])
}

async function fetchSynced() {
  syncedLoading.value = true
  try {
    const res = await getSyncedCompanies(syncAgent.value.id)
    if (res.code !== 0) return
    syncedList.value = res.data?.list || []
  } finally {
    syncedLoading.value = false
  }
}

async function handleSync() {
  if (!syncEnterpriseIds.value.length) {
    message.warning('请选择至少一个企业')
    return
  }
  syncSaving.value = true
  try {
    const res = await syncAgentTemplate(syncAgent.value.id, syncEnterpriseIds.value)
    if (res.code !== 0) return
    const data = res.data || {}
    message.success(`同步完成：成功 ${data.synced || 0}，跳过 ${data.skipped || 0}`)
    if (data.failed?.length) message.warning(`失败：${data.failed.join('；')}`)
    syncEnterpriseIds.value = []
    fetchSynced()
    fetchList()
  } finally {
    syncSaving.value = false
  }
}

function handleUnsync(item) {
  modal.confirm({
    title: '解除同步关系',
    content: `解除与「${item.companyName || item.companyId}」的同步关系后：该企业将无法再使用本模板的知识库内容；AI 对话将不再检索管理端共享的知识；企业自行上传的知识库不受影响。`,
    okText: '确定解除',
    okButtonProps: { danger: true },
    cancelText: '取消',
    onOk: async () => {
      const res = await unsyncAgentTemplate(syncAgent.value.id, item.companyId)
      if (res.code !== 0) return
      message.success('已解除同步')
      fetchSynced()
      fetchList()
    },
  })
}

onMounted(fetchList)
</script>

<template>
  <hmContainer>
    <div class="flex items-center gap-12 mb-12">
      <a-input
        v-model:value="keyword"
        placeholder="模板名称 / 描述"
        allow-clear
        style="width: 260px"
        @press-enter="fetchList"
      />
      <a-button type="primary" @click="fetchList">查询</a-button>
      <a-button @click="keyword = ''; page = 1; fetchList()">
        <template #icon><ReloadOutlined /></template>
        重置
      </a-button>
      <div class="flex-1"></div>
      <a-button type="primary" @click="openCreate">
        <template #icon><PlusOutlined /></template>
        创建智能体
      </a-button>
    </div>

    <a-card variant="borderless">
      <a-table
        :data-source="list"
        :columns="columns"
        :loading="loading"
        row-key="id"
        bordered
        size="middle"
        :scroll="{ x: 1200 }"
        :pagination="pagination"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'llm'">
            {{ record.llmProviderType && record.llmModelName ? `${record.llmProviderType} / ${record.llmModelName}` : '-' }}
          </template>
          <template v-else-if="column.key === 'syncedEnterpriseCount'">{{ record.syncedEnterpriseCount ?? 0 }}</template>
          <template v-else-if="column.key === 'createdAt'">{{ formatTs(record.createdAt) }}</template>
          <template v-else-if="column.key === 'action'">
            <a-space :size="8">
              <a-button type="link" size="small" class="p-0" @click="openEdit(record)">
                <template #icon><EditOutlined /></template>
                编辑
              </a-button>
              <a-button type="link" size="small" class="p-0" @click="openSync(record)">
                <template #icon><SyncOutlined /></template>
                同步
              </a-button>
              <a-button type="link" size="small" class="p-0" @click="openKnowledge(record)">知识库</a-button>
              <a-button type="link" size="small" class="p-0" @click="openTest(record)">测试</a-button>
              <a-button type="link" size="small" class="p-0" danger @click="handleDelete(record)">
                <template #icon><DeleteOutlined /></template>
                删除
              </a-button>
            </a-space>
          </template>
        </template>
        <template #emptyText>
          <a-empty v-if="!loading" description="暂无模板" />
        </template>
      </a-table>
    </a-card>

    <a-drawer
      v-model:open="formOpen"
      placement="right"
      :size="640"
      :title="formMode === 'create' ? '创建智能体' : '编辑智能体'"
      :mask="{ closable: false }"
    >
      <a-form ref="formRef" :model="form" :rules="formRules" layout="vertical">
        <a-form-item label="名称" name="name">
          <a-input v-model:value="form.name" :maxlength="200" placeholder="请输入智能体名称" />
        </a-form-item>
        <a-form-item label="描述">
          <a-textarea v-model:value="form.description" :rows="2" :maxlength="1000" placeholder="智能体描述（可选）" />
        </a-form-item>
        <a-form-item label="LLM 配置">
          <a-select
            v-model:value="form.llmConfigId"
            :options="llmOptions"
            allow-clear
            show-search
            option-filter-prop="label"
            placeholder="请选择已验证的模型配置"
            style="width: 100%"
          />
        </a-form-item>
        <a-form-item label="系统提示词">
          <a-textarea v-model:value="form.systemPrompt" :rows="5" placeholder="系统提示词（可选）" />
        </a-form-item>
        <a-form-item label="记忆轮数">
          <a-input-number v-model:value="form.memoryRounds" :min="1" :max="30" style="width: 100%" />
        </a-form-item>
        <a-form-item label="欢迎语">
          <a-textarea v-model:value="form.welcomeMessage" :rows="2" placeholder="欢迎语（可选）" />
        </a-form-item>
      </a-form>
      <template #footer>
        <a-space>
          <a-button @click="formOpen = false">取消</a-button>
          <a-button type="primary" :loading="formSaving" @click="handleSave">确定</a-button>
        </a-space>
      </template>
    </a-drawer>

    <a-modal
      v-model:open="syncOpen"
      :title="`同步「${syncAgent?.name || ''}」至企业`"
      :width="760"
      :mask="{ closable: false }"
      destroy-on-hidden
    >
      <a-spin :spinning="syncedLoading">
        <div class="sync-info-box">
          <div class="sync-info-title">同步内容说明</div>
          <div class="sync-info-item"><span class="sync-info-icon">✓</span>智能体配置（名称、描述、系统提示词、记忆轮数、欢迎语、人格设定等），同步后企业端可自行修改</div>
          <div class="sync-info-item"><span class="sync-info-icon">✓</span>知识库共享引用（企业端自动获得管理端知识库的检索权限，无需复制数据）</div>
          <div class="sync-info-item"><span class="sync-info-icon">✓</span>管理端后续新增或删除知识库文件，已同步企业会实时生效</div>
          <div class="sync-info-item"><span class="sync-info-icon">✓</span>企业端可自行上传补充知识库，仅该企业可见</div>
        </div>

        <div v-if="syncedList.length" class="mb-16">
          <div class="sync-section-title">已同步企业</div>
          <div class="flex flex-wrap gap-8">
            <a-tag
              v-for="item in syncedList"
              :key="item.companyId"
              closable
              @close="handleUnsync(item)"
            >
              {{ item.companyName || item.companyId }}
            </a-tag>
          </div>
          <a-divider class="mt-12 mb-0" />
        </div>

        <div class="sync-section-title">选择要同步的企业</div>
        <div class="transfer-box">
          <div class="transfer-panel">
            <div class="transfer-panel-header">待选企业</div>
            <div style="padding: 8px 10px">
              <a-input v-model:value="syncSearchText" placeholder="搜索企业名称..." allow-clear size="small" />
            </div>
            <div class="transfer-panel-list">
              <div
                v-for="ent in filteredEnterprises"
                :key="ent.value"
                class="transfer-item"
                :class="{ disabled: syncedCompanyIds.has(ent.value) }"
                @click="addEnterprise(ent.value)"
              >
                <span>{{ ent.label }}</span>
                <a-tag v-if="syncedCompanyIds.has(ent.value)" color="default">已同步</a-tag>
                <a-tag v-else-if="syncEnterpriseIds.includes(ent.value)" color="green">已选</a-tag>
                <span v-else class="transfer-plus">+</span>
              </div>
              <div v-if="!filteredEnterprises.length" class="transfer-empty">
                {{ enterpriseLoading ? '加载中...' : '无匹配企业' }}
              </div>
            </div>
          </div>
          <div class="transfer-panel">
            <div class="transfer-panel-header">
              已选企业 <span style="color: #999; font-weight: 400">({{ syncEnterpriseIds.length }})</span>
            </div>
            <div class="transfer-panel-list">
              <div v-if="!selectedEnterprises.length" class="transfer-empty">从左侧点击添加</div>
              <div
                v-for="ent in selectedEnterprises"
                :key="ent.id"
                class="transfer-item selected-item"
                @click="removeEnterprise(ent.id)"
              >
                <span>{{ ent.name }}</span>
                <span class="transfer-remove">×</span>
              </div>
            </div>
          </div>
        </div>
      </a-spin>
      <template #footer>
        <a-space>
          <a-button @click="syncOpen = false">取消</a-button>
          <a-button
            type="primary"
            :loading="syncSaving"
            :disabled="!syncEnterpriseIds.length"
            @click="handleSync"
          >
            同步 ({{ syncEnterpriseIds.length }})
          </a-button>
        </a-space>
      </template>
    </a-modal>

    <a-drawer v-model:open="knowledgeOpen" placement="right" :size="1200" :title="`知识库 - ${knowledgeAgent?.name || ''}`" :mask="{ closable: false }">
      <AgentKnowledgePanel v-if="knowledgeAgent" :agent-id="knowledgeAgent.id" />
    </a-drawer>

    <a-drawer v-model:open="testOpen" placement="right" :size="640" :title="`测试对话 - ${testAgent?.name || ''}`" :mask="{ closable: false }">
      <div class="flex flex-col" style="height: 100%">
        <div class="flex-1" style="overflow-y: auto">
          <div v-for="(m, i) in testMessages" :key="i" class="mb-12">
            <div style="color: #999; font-size: 12px">{{ m.role === 'user' ? '我' : 'AI' }}</div>
            <div :style="{ whiteSpace: 'pre-wrap', background: m.role === 'user' ? '#e6f4ff' : '#fafafa', padding: '8px', borderRadius: '4px' }">{{ m.content }}</div>
          </div>
          <a-empty v-if="!testMessages.length" description="发送消息开始测试" />
        </div>
        <div class="flex items-center gap-8 mt-12">
          <a-input v-model:value="testInput" placeholder="输入消息" @press-enter="sendTestMessage" />
          <a-button type="primary" :loading="testSending" @click="sendTestMessage">发送</a-button>
          <a-button @click="clearTest">清空</a-button>
        </div>
      </div>
    </a-drawer>
  </hmContainer>
</template>

<style scoped>
.sync-info-box {
  background: #f6f8fc;
  border: 1px solid #e4e9f2;
  border-radius: 8px;
  padding: 14px 16px;
  margin-bottom: 16px;
}
.sync-info-title {
  font-size: 13px;
  font-weight: 600;
  margin-bottom: 8px;
}
.sync-info-item {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  font-size: 13px;
  line-height: 1.6;
}
.sync-info-icon {
  flex-shrink: 0;
  width: 16px;
  text-align: center;
  font-size: 12px;
  margin-top: 1px;
}
.sync-section-title {
  font-size: 14px;
  font-weight: 600;
  margin-bottom: 10px;
}
.transfer-box {
  display: flex;
  gap: 12px;
  height: 320px;
}
.transfer-panel {
  flex: 1;
  border: 1px solid #e5e5ea;
  border-radius: 10px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: #fff;
}
.transfer-panel-header {
  padding: 10px 12px;
  font-size: 13px;
  font-weight: 600;
  border-bottom: 1px solid #f0f0f0;
  background: #fafafa;
}
.transfer-panel-list {
  flex: 1;
  overflow-y: auto;
  padding: 4px 0;
}
.transfer-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 12px;
  font-size: 13px;
  cursor: pointer;
  transition: background 0.15s;
}
.transfer-item:hover {
  background: #f5f7fa;
}
.transfer-item.disabled {
  color: #c0c4cc;
  cursor: not-allowed;
}
.transfer-item.disabled:hover {
  background: transparent;
}
.transfer-item.selected-item:hover {
  background: #fef0f0;
}
.transfer-plus {
  color: #bbb;
  font-size: 16px;
  line-height: 1;
}
.transfer-remove {
  color: #f56c6c;
  font-size: 16px;
  line-height: 1;
}
.transfer-empty {
  text-align: center;
  color: #ccc;
  padding: 40px 0;
  font-size: 13px;
}
</style>

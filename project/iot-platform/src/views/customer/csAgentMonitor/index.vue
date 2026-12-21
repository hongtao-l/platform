<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { App } from 'antdv-next'
import { ReloadOutlined, SearchOutlined } from '@antdv-next/icons'
import dayjs from 'dayjs'
import {
  bindAgentTool,
  getAgentDetail,
  getAgentList,
  getAgentTools,
  unbindAgentTool,
} from '@/api/customer/admin/csAgent.js'
import { getToolCallLogs } from '@/api/customer/admin/csTools.js'

const { message, modal } = App.useApp()

function formatTs(ts) {
  return ts ? dayjs(ts * 1000).format('YYYY-MM-DD HH:mm:ss') : '-'
}

// ---------- 列表 ----------
const list = ref([])
const loading = ref(false)
const total = ref(0)
const page = ref(1)
const pageSize = ref(20)
const filters = reactive({ username: '', agentName: '' })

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
  { title: '所属用户名', dataIndex: 'ownerUsername', key: 'ownerUsername', width: 160 },
  { title: 'LLM服务商', dataIndex: 'llmProviderType', key: 'llmProviderType', width: 140 },
  { title: '模型名称', dataIndex: 'llmModelName', key: 'llmModelName', width: 180 },
  { title: '记忆轮数', dataIndex: 'memoryRounds', key: 'memoryRounds', width: 100, align: 'center' },
  { title: '创建时间', key: 'createdAt', width: 170 },
  { title: '更新时间', key: 'updatedAt', width: 170 },
  { title: '操作', key: 'action', width: 120, fixed: 'right', align: 'center' },
]

async function fetchList() {
  loading.value = true
  try {
    const res = await getAgentList({
      scope: 'monitor',
      username: filters.username || undefined,
      agentName: filters.agentName || undefined,
      page: page.value,
      pageSize: pageSize.value,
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
  filters.username = ''
  filters.agentName = ''
  page.value = 1
  fetchList()
}

// ---------- 详情抽屉（只读） ----------
const detailOpen = ref(false)
const detailTab = ref('basic')
const detailId = ref(0)
const detail = ref({})
const detailLoading = ref(false)

const detailTabItems = [
  { key: 'basic', label: '基本信息' },
  { key: 'tools', label: '工具（TODO）' },
  { key: 'logs', label: '调用日志（TODO）' },
]

const baseItems = computed(() => {
  const d = detail.value || {}
  return [
    { key: 'name', label: '名称', content: d.name || '-' },
    { key: 'description', label: '描述', content: d.description || '-' },
    { key: 'ownerUsername', label: '所属用户', content: d.ownerUsername || '-' },
    { key: 'llmProviderType', label: 'LLM 服务商', content: d.llmProviderType || '-' },
    { key: 'llmModelName', label: '模型名称', content: d.llmModelName || '-' },
    { key: 'memoryRounds', label: '记忆轮数', content: d.memoryRounds ?? '-' },
    { key: 'systemPrompt', label: '系统提示词', content: d.systemPrompt || '-', span: 2 },
    { key: 'welcomeMessage', label: '欢迎语', content: d.welcomeMessage || '-', span: 2 },
    { key: 'clarificationStrategy', label: '追问策略', content: d.clarificationStrategy || '-' },
    { key: 'clarificationText', label: '追问文本', content: d.clarificationText || '-' },
    { key: 'createdAt', label: '创建时间', content: formatTs(d.createdAt) },
    { key: 'updatedAt', label: '更新时间', content: formatTs(d.updatedAt) },
  ]
})

async function fetchDetail(id) {
  detailLoading.value = true
  try {
    const res = await getAgentDetail(id)
    if (res.code !== 0 || !res.data) return
    detail.value = res.data
  } finally {
    detailLoading.value = false
  }
}

function openDetail(record) {
  detailId.value = record.id
  detail.value = { ...record }
  detailTab.value = 'basic'
  detailOpen.value = true
  fetchDetail(record.id)
  toolLogPage.value = 1
  toolLogFilter.toolName = ''
  toolLogFilter.timeRange = null
  fetchTools()
  fetchToolLogs()
}

function customRow(record) {
  return {
    style: { cursor: 'pointer' },
    onClick: () => openDetail(record),
  }
}

// ---------- 工具 ----------
const toolsLoading = ref(false)
const tools = ref([])
const bindToolOpen = ref(false)
const bindToolIDs = ref([])
const toolColumns = [
  { title: '工具名称', dataIndex: 'name', key: 'name', width: 200 },
  { title: '类型', dataIndex: 'toolType', key: 'toolType', width: 120 },
  { title: '描述', dataIndex: 'description', key: 'description', ellipsis: true },
  { title: '状态', key: 'bound', width: 100, align: 'center' },
  { title: '操作', key: 'action', width: 100, align: 'center' },
]

const unboundToolOptions = computed(() =>
  tools.value
    .filter((t) => !t.bound)
    .map((t) => ({ value: t.id, label: `${t.name}${t.toolType ? `（${t.toolType}）` : ''}` })),
)

async function fetchTools() {
  if (!detailId.value) return
  toolsLoading.value = true
  try {
    const res = await getAgentTools(detailId.value)
    if (res.code !== 0) return
    tools.value = res.data?.list || []
  } finally {
    toolsLoading.value = false
  }
}

function openBindTool() {
  bindToolIDs.value = []
  bindToolOpen.value = true
}

async function submitBindTool() {
  if (!bindToolIDs.value.length) {
    message.warning('请选择要绑定的工具')
    return
  }
  for (const toolId of bindToolIDs.value) {
    const res = await bindAgentTool(detailId.value, toolId)
    if (res.code !== 0) return
  }
  message.success('绑定成功')
  bindToolOpen.value = false
  fetchTools()
}

async function bindSingleTool(record) {
  const res = await bindAgentTool(detailId.value, record.id)
  if (res.code !== 0) return
  message.success('绑定成功')
  fetchTools()
}

function handleUnbindTool(record) {  modal.confirm({
    title: '确认解绑',
    content: `确定要解绑工具「${record.name}」吗？`,
    okText: '确定',
    cancelText: '取消',
    okButtonProps: { danger: true },
    onOk: async () => {
      const res = await unbindAgentTool(detailId.value, record.id)
      if (res.code !== 0) return
      message.success('解绑成功')
      fetchTools()
    },
  })
}

// ---------- 工具调用日志 ----------
const toolLogs = ref([])
const toolLogLoading = ref(false)
const toolLogTotal = ref(0)
const toolLogPage = ref(1)
const toolLogPageSize = ref(10)
const toolLogFilter = reactive({ toolName: '', timeRange: null })

const toolLogColumns = [
  { title: '工具名称', dataIndex: 'toolName', key: 'toolName', width: 180 },
  { title: '状态', key: 'status', width: 100, align: 'center' },
  { title: '耗时(ms)', dataIndex: 'durationMs', key: 'durationMs', width: 100, align: 'center' },
  { title: '错误信息', dataIndex: 'errorMessage', key: 'errorMessage', ellipsis: true },
  { title: '时间', key: 'createdAt', width: 170 },
]

const toolLogPagination = computed(() => ({
  current: toolLogPage.value,
  pageSize: toolLogPageSize.value,
  total: toolLogTotal.value,
  showTotal: (t) => `共 ${t} 条`,
  onChange: (cur, size) => {
    toolLogPage.value = cur
    toolLogPageSize.value = size
    fetchToolLogs()
  },
}))

async function fetchToolLogs() {
  if (!detailId.value) return
  toolLogLoading.value = true
  try {
    const params = {}
    if (toolLogFilter.toolName.trim()) params.toolName = toolLogFilter.toolName.trim()
    if (toolLogFilter.timeRange?.length === 2) {
      params.startTime = dayjs(toolLogFilter.timeRange[0]).unix()
      params.endTime = dayjs(toolLogFilter.timeRange[1]).unix()
    }
    const res = await getToolCallLogs(detailId.value, toolLogPage.value, toolLogPageSize.value, params)
    if (res.code !== 0) return
    toolLogs.value = res.data?.list || []
    toolLogTotal.value = res.data?.total || 0
  } finally {
    toolLogLoading.value = false
  }
}

function handleToolLogSearch() {
  toolLogPage.value = 1
  fetchToolLogs()
}

onMounted(() => {
  fetchList()
})
</script>

<template>
  <hmContainer>
    <div class="flex items-center gap-12 mb-12">
      <a-input
        v-model:value="filters.username"
        placeholder="用户名筛选"
        allow-clear
        style="width: 180px"
        @press-enter="handleSearch"
      />
      <a-input
        v-model:value="filters.agentName"
        placeholder="智能体名称筛选"
        allow-clear
        style="width: 180px"
        @press-enter="handleSearch"
      />
      <a-button type="primary" @click="handleSearch">
        <template #icon><SearchOutlined /></template>
        搜索
      </a-button>
      <a-button @click="handleReset">
        <template #icon><ReloadOutlined /></template>
        重置
      </a-button>
    </div>

    <a-card variant="borderless">
      <a-table
        :data-source="list"
        :columns="columns"
        :loading="loading"
        :custom-row="customRow"
        row-key="id"
        bordered
        size="middle"
        :scroll="{ x: 1320 }"
        :pagination="pagination"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'ownerUsername'">{{ record.ownerUsername || '-' }}</template>
          <template v-else-if="column.key === 'llmProviderType'">{{ record.llmProviderType || '-' }}</template>
          <template v-else-if="column.key === 'llmModelName'">{{ record.llmModelName || '-' }}</template>
          <template v-else-if="column.key === 'createdAt'">{{ formatTs(record.createdAt) }}</template>
          <template v-else-if="column.key === 'updatedAt'">{{ formatTs(record.updatedAt) }}</template>
          <template v-else-if="column.key === 'action'">
            <a-button type="link" size="small" class="p-0" @click.stop="openDetail(record)">查看详情</a-button>
          </template>
        </template>
        <template #emptyText>
          <a-empty v-if="!loading" description="暂无智能体" />
        </template>
      </a-table>
    </a-card>

    <a-drawer v-model:open="detailOpen" placement="right" :size="960" title="智能体详情">
      <a-spin :spinning="detailLoading">
        <a-tabs v-model:active-key="detailTab" :items="detailTabItems">
          <template #contentRender="{ item }">
            <template v-if="item.key === 'basic'">
              <a-descriptions :items="baseItems" :column="2" bordered size="small">
                <template #contentRender="{ item: dItem }">
                  <template v-if="dItem.key === 'systemPrompt'">
                    <div style="white-space: pre-wrap">{{ dItem.content }}</div>
                  </template>
                  <template v-else>{{ dItem.content }}</template>
                </template>
              </a-descriptions>
            </template>

            <template v-else-if="item.key === 'tools'">
              <a-alert
                class="mb-12"
                type="warning"
                show-icon
                :closable="false"
                message="TODO：功能开发中"
              />
              <div class="flex items-center mb-8">
                <div class="flex-1"></div>
                <a-button size="small" type="primary" @click="openBindTool">绑定工具</a-button>
              </div>
              <a-table
                :data-source="tools"
                :columns="toolColumns"
                :loading="toolsLoading"
                row-key="id"
                bordered
                size="small"
                :pagination="false"
              >
                <template #bodyCell="{ column, record }">
                  <template v-if="column.key === 'bound'">
                    <a-tag :color="record.bound ? 'green' : 'default'">
                      {{ record.bound ? '已绑定' : '未绑定' }}
                    </a-tag>
                  </template>
                  <template v-else-if="column.key === 'action'">
                    <a-button
                      v-if="record.bound"
                      type="link"
                      size="small"
                      class="p-0"
                      danger
                      @click.stop="handleUnbindTool(record)"
                    >
                      解绑
                    </a-button>
                    <a-button v-else type="link" size="small" class="p-0" @click.stop="bindSingleTool(record)">
                      绑定
                    </a-button>
                  </template>
                </template>
                <template #emptyText>
                  <a-empty v-if="!toolsLoading" description="暂无工具" />
                </template>
              </a-table>
              <a-modal v-model:open="bindToolOpen" title="绑定工具" :width="560" :mask="{ closable: false }">
                <a-form layout="vertical">
                  <a-form-item label="选择工具">
                    <a-select
                      v-model:value="bindToolIDs"
                      mode="multiple"
                      :options="unboundToolOptions"
                      placeholder="可多选"
                      show-search
                      option-filter-prop="label"
                    />
                    <div v-if="!unboundToolOptions.length" class="text-12 text-gray-500 mt-8">暂无可绑定的工具</div>
                  </a-form-item>
                </a-form>
                <template #footer>
                  <a-space>
                    <a-button @click="bindToolOpen = false">取消</a-button>
                    <a-button type="primary" :disabled="!unboundToolOptions.length" @click="submitBindTool">绑定</a-button>
                  </a-space>
                </template>
              </a-modal>
            </template>

            <template v-else-if="item.key === 'logs'">
              <a-alert
                class="mb-12"
                type="warning"
                show-icon
                :closable="false"
                message="TODO：功能开发中"
              />
              <div class="flex items-center gap-12 mb-12">
                <a-input
                  v-model:value="toolLogFilter.toolName"
                  placeholder="工具名称"
                  allow-clear
                  style="width: 180px"
                  @press-enter="handleToolLogSearch"
                />
                <a-range-picker
                  v-model:value="toolLogFilter.timeRange"
                  show-time
                  :placeholder="['开始时间', '结束时间']"
                  @change="handleToolLogSearch"
                />
                <a-button type="primary" @click="handleToolLogSearch">
                  <template #icon><SearchOutlined /></template>
                  查询
                </a-button>
              </div>
              <a-table
                :data-source="toolLogs"
                :columns="toolLogColumns"
                :loading="toolLogLoading"
                row-key="id"
                bordered
                size="small"
                :pagination="toolLogPagination"
              >
                <template #bodyCell="{ column, record }">
                  <template v-if="column.key === 'status'">
                    <a-tag :color="record.status === 'success' ? 'green' : record.status === 'failed' ? 'red' : 'default'">
                      {{ record.status || '-' }}
                    </a-tag>
                  </template>
                  <template v-else-if="column.key === 'createdAt'">{{ formatTs(record.createdAt) }}</template>
                </template>
                <template #emptyText>
                  <a-empty v-if="!toolLogLoading" description="暂无调用日志" />
                </template>
              </a-table>
            </template>
          </template>
        </a-tabs>
      </a-spin>
    </a-drawer>
  </hmContainer>
</template>

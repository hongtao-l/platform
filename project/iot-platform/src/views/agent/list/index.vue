<template>
  <hm-container>
    <a-card variant="borderless">
      <div class="flex items-center justify-end mb-16">
        <a-button v-hasPermi="'agent:list:add'" type="primary" @click="handleCreate"><template #icon>
            <PlusOutlined />
          </template>创建 Agent</a-button>
      </div>

      <!-- Search bar -->
      <a-form :model="searchParams" layout="inline" class="search-bar" @submit.prevent>
        <a-form-item>
          <a-input v-model:value="searchParams.keyword" placeholder="请输入关键词搜索" allow-clear style="width: 260px"
            @press-enter="handleSearch" @change="(e) => { if (!e.target.value) handleSearch() }">
            <template #prefix>
              <SearchOutlined />
            </template>
          </a-input>
        </a-form-item>
        <a-form-item>
          <a-select v-model:value="searchParams.status" placeholder="状态筛选" allow-clear style="width: 140px"
            :options="statusOptions" @change="handleSearch" />
        </a-form-item>
        <a-form-item>
          <a-space size="small">
            <a-button type="primary" @click="handleSearch"><template #icon>
                <SearchOutlined />
              </template>查询</a-button>
            <a-button @click="handleReset"><template #icon>
                <ReloadOutlined />
              </template>重置</a-button>
          </a-space>
        </a-form-item>
      </a-form>

      <!-- Table -->
      <a-table :loading="loading" :data-source="tableData" :columns="columns" row-key="agentId" bordered
        :scroll="{ x: 1100 }" :pagination="false">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'name'">
            <a-button type="link" size="small" class="p-0" @click="goConfig(record)"><template #icon><EyeOutlined /></template>{{ record.agentName || record.name
              || '-' }}</a-button>
          </template>
          <template v-else-if="column.key === 'agentId'">
            <a-space :size="4">
              <a-tag color="default">{{ record.agentId || '-' }}</a-tag>
              <a-button v-if="record.agentId" type="link" size="small" class="p-0" @click="copyText(record.agentId)">
                <template #icon>
                  <CopyOutlined />
                </template>
              </a-button>
            </a-space>
          </template>
          <template v-else-if="column.key === 'status'">
            <a-tag :color="statusColorMap[record.status] || 'default'">
              {{ statusMap[record.status] || '未知' }}
            </a-tag>
          </template>
          <template v-else-if="column.key === 'updatedAt'">
            {{ fmtTime(record.updatedAt) }}
          </template>
          <template v-else-if="column.key === 'regionInfo'">
            {{ record.regionInfo || '-' }}
          </template>
          <template v-else-if="column.key === 'tokens'">
            <div class="token-cell">
              <div v-if="record.estimatedInputTokens != null || record.estimatedOutputTokens != null"
                class="token-lines">
                <div>输入:{{ fmtMillion(record.estimatedInputTokens) }}</div>
                <div>输出:{{ fmtMillion(record.estimatedOutputTokens) }}</div>
              </div>
              <span v-else>-</span>
              <a-button type="link" size="small" class="p-0" @click="handleEditTokens(record)">
                <template #icon>
                  <EditOutlined />
                </template>
              </a-button>
            </div>
          </template>
          <template v-else-if="column.key === 'cost'">
            <div v-if="record.estimatedInputTokens > 0 || record.estimatedOutputTokens > 0" class="cost-lines">
              <div class="cost-total">&yen;{{ fmtCost(record.totalCost) }}</div>
              <div class="cost-note" v-if="!record.inputPrice && !record.outputPrice"
                style="color:#909399;font-size:12px">未配置计费模型</div>
              <template v-else>
                <div class="cost-detail" v-if="record.estimatedInputTokens > 0 && record.inputPrice">
                  {{ fmtMillion(record.estimatedInputTokens) }} &times; &yen;{{ fmtPrice(record.inputPrice) }}/百万token =
                  &yen;{{ fmtCost(record.estimatedInputTokens * record.inputPrice) }}
                </div>
                <div class="cost-detail" v-if="record.estimatedOutputTokens > 0 && record.outputPrice">
                  {{ fmtMillion(record.estimatedOutputTokens) }} &times; &yen;{{ fmtPrice(record.outputPrice) }}/百万token
                  = &yen;{{ fmtCost(record.estimatedOutputTokens * record.outputPrice) }}
                </div>
              </template>
            </div>
            <span v-else>-</span>
          </template>
          <template v-else-if="column.key === 'action'">
            <a-space :size="4">
              <a-button type="link" size="small" class="p-0" @click="goConfig(record)"><template #icon>
                  <SettingOutlined />
                </template>配置</a-button>
              <a-button v-hasPermi="'agent:list:publish'" v-if="record.status === 0" type="link" size="small" class="p-0"
                @click="handlePublish(record)"><template #icon>
                  <RocketOutlined />
                </template>发布</a-button>
              <a-button v-if="record.status === 1" type="link" size="small" class="p-0"
                @click="handleOffline(record)"><template #icon>
                  <StopOutlined />
                </template>下线</a-button>
              <a-button v-hasPermi="'agent:list:publish'" v-if="record.status === 2" type="link" size="small" class="p-0"
                @click="handleRepublish(record)"><template #icon>
                  <RocketOutlined />
                </template>重新发布</a-button>
              <a-button v-hasPermi="'agent:list:delete'" v-if="record.status !== 1 && record.referenceCount === 0" type="link" size="small" class="p-0"
                danger @click="handleDelete(record)"><template #icon>
                  <DeleteOutlined />
                </template>删除</a-button>
            </a-space>
          </template>
        </template>
      </a-table>

      <!-- Empty state -->
      <a-empty v-if="!loading && tableData.length === 0 && !isSearchEmpty" description="暂无 Agent 数据，请创建 Agent" />
      <a-empty v-if="!loading && tableData.length === 0 && isSearchEmpty" description="未搜索到匹配的 Agent" />

      <!-- Skeleton loading -->
      <a-skeleton v-if="loading && tableData.length === 0" :paragraph="{ rows: 6 }" active />

      <div v-if="tableData.length > 0" class="pagination-wrap">
        共 {{ tableData.length }} 条记录
      </div>
    </a-card>

    <TokenEditDialog v-model:open="tokenEditVisible" :row="tokenEditRow" @save="handleTokenSave" />
  </hm-container>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { App } from 'antdv-next'
import { SearchOutlined, ReloadOutlined, PlusOutlined, CopyOutlined, EditOutlined, SettingOutlined, RocketOutlined, StopOutlined, DeleteOutlined, EyeOutlined } from '@antdv-next/icons'
import dayjs from 'dayjs'
import {
  getAgentList,
  publishAgent,
  offlineAgent,
  republishAgent,
  deleteAgent,
  updateEstimatedTokens,
} from '@/api/agent/index.js'
import TokenEditDialog from './components/TokenEditDialog.vue'

const { message, modal } = App.useApp()

const router = useRouter()

const statusMap = { 0: '草稿', 1: '已发布', 2: '已下线' }
const statusColorMap = { 0: 'default', 1: 'success', 2: 'error' }

const statusOptions = [
  { label: '全部', value: null },
  { label: '草稿', value: 0 },
  { label: '已发布', value: 1 },
  { label: '已下线', value: 2 },
]

const loading = ref(false)
const tableData = ref([])
const isSearchEmpty = ref(false)

const searchParams = reactive({
  keyword: '',
  status: null,
})

const columns = [
  { title: 'Agent 名称', key: 'name', width: 160 },
  { title: 'Agent ID', key: 'agentId', width: 160 },
  { title: '状态', key: 'status', width: 100, align: 'center' },
  { title: '更新时间', key: 'updatedAt', width: 170 },
  { title: '服务区域', key: 'regionInfo', width: 160 },
  { title: '预计 Token', key: 'tokens', width: 180 },
  { title: '总成本', key: 'cost', width: 260 },
  { title: '操作', key: 'action', width: 220, align: 'center', fixed: 'right' },
]

function fmtTime(ts) {
  if (!ts) return '-'
  return dayjs(ts).format('YYYY-MM-DD HH:mm:ss')
}

function fmtMillion(val) {
  if (val == null) return '-'
  return val.toFixed(2) + '百万'
}

function fmtCost(val) {
  if (val == null) return '-'
  return val.toFixed(4)
}

function fmtPrice(val) {
  if (val == null) return '-'
  return val.toFixed(4)
}

function copyText(text) {
  navigator.clipboard.writeText(text).then(() => {
    message.success('已复制')
  }).catch(() => {
    message.error('复制失败')
  })
}

async function fetchList() {
  loading.value = true
  isSearchEmpty.value = false
  try {
    const payload = { page: 1, pageSize: 999 }
    if (searchParams.keyword) payload.keyword = searchParams.keyword
    if (searchParams.status != null && searchParams.status !== '') {
      payload.status = searchParams.status
    }
    const res = await getAgentList(payload)
    if (res.code === 0 || res.code === 200) {
      tableData.value = res.data?.list || []
      if (tableData.value.length === 0 && (searchParams.keyword || searchParams.status != null)) {
        isSearchEmpty.value = true
      }
    }
  } catch (e) {
    message.error(e.message || e)
  } finally {
    loading.value = false
  }
}

function handleSearch() {
  fetchList()
}

function handleReset() {
  searchParams.keyword = ''
  searchParams.status = null
  fetchList()
}

function handleCreate() {
  router.push('/agent/config/new')
}

function goConfig(row) {
  router.push(`/agent/config/${row.agentId || row.id}`)
}

function handlePublish(row) {
  modal.confirm({
    title: '提示',
    content: '确认发布该 Agent？发布后将正式生效。',
    okText: '确定',
    cancelText: '取消',
    onOk: async () => {
      try {
        const res = await publishAgent({ agentId: row.agentId || row.id })
        if (res.code !== 0 && res.code !== 200) return
        message.success('发布成功')
        fetchList()
      } catch (e) {
        message.error(e.message || e)
      }
    },
  })
}

function handleOffline(row) {
  modal.confirm({
    title: '提示',
    content: '确认下线该 Agent？下线后将停止服务。',
    okText: '确定',
    cancelText: '取消',
    onOk: async () => {
      try {
        const res = await offlineAgent({ agentId: row.agentId || row.id })
        if (res.code !== 0 && res.code !== 200) return
        message.success('已下线')
        fetchList()
      } catch (e) {
        message.error(e.message || e)
      }
    },
  })
}

function handleRepublish(row) {
  modal.confirm({
    title: '提示',
    content: '确认重新发布该 Agent？',
    okText: '确定',
    cancelText: '取消',
    onOk: async () => {
      try {
        const res = await republishAgent({ agentId: row.agentId || row.id })
        if (res.code !== 0 && res.code !== 200) return
        message.success('重新发布成功')
        fetchList()
      } catch (e) {
        message.error(e.message || e)
      }
    },
  })
}

function handleDelete(row) {
  modal.confirm({
    title: '提示',
    content: '确认删除该 Agent？删除后不可恢复。',
    okText: '确定',
    cancelText: '取消',
    okButtonProps: { danger: true },
    onOk: async () => {
      try {
        const res = await deleteAgent(row.agentId || row.id)
        if (res.code !== 0 && res.code !== 200) return
        message.success('已删除')
        fetchList()
      } catch (e) {
        message.error(e.message || e)
      }
    },
  })
}

// Token Edit
const tokenEditVisible = ref(false)
const tokenEditRow = ref(null)

function handleEditTokens(row) {
  tokenEditRow.value = row
  tokenEditVisible.value = true
}

async function handleTokenSave(data) {
  try {
    const agentId = tokenEditRow.value?.agentId || tokenEditRow.value?.id
    const res = await updateEstimatedTokens({
      agentId,
      estimatedInputTokens: data.inputTokens,
      estimatedOutputTokens: data.outputTokens,
    })
    if (res.code !== 0 && res.code !== 200) return
    message.success('已更新预计 Token')
    fetchList()
  } catch (e) {
    message.error(e.message || e)
  }
}

onMounted(() => {
  fetchList()
})
</script>

<style scoped>
.search-bar {
  margin-bottom: 16px;
}

.pagination-wrap {
  text-align: right;
  margin-top: 12px;
  font-size: 13px;
  color: #909399;
}

.token-cell {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.token-lines {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.cost-lines {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.cost-total {
  font-weight: 700;
  font-size: 15px;
  color: #303133;
}

.cost-detail {
  font-size: 12px;
  color: #909399;
}
</style>

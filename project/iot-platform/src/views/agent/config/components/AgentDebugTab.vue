<template>
  <div class="agent-debug-tab">
    <!-- Query bar -->
    <div class="debug-query-bar">
      <div class="query-left">
        <a-space :size="12" wrap>
          <a-range-picker
            v-model:value="queryParams.dateRange"
            value-format="YYYY-MM-DD"
            format="YYYY-MM-DD"
            style="width: 260px"
          />
          <a-select
            v-model:value="queryParams.status"
            placeholder="状态筛选"
            allow-clear
            style="width: 140px"
            :options="statusOptions"
            @change="handleQuery"
          />
          <a-button type="primary" @click="handleQuery"><template #icon><SearchOutlined /></template>查询</a-button>
          <a-button @click="handleReset"><template #icon><ReloadOutlined /></template>重置</a-button>
        </a-space>
      </div>
      <div class="query-right">
        <a-button type="primary" @click="openDebugDrawer"><template #icon><BugOutlined /></template>发起调试</a-button>
      </div>
    </div>

    <!-- Statistics cards -->
    <a-row :gutter="16" class="statistics-row">
      <a-col :span="8">
        <div class="stat-card">
          <div class="stat-label">调用次数</div>
          <div class="stat-value">{{ statCallCount }}</div>
        </div>
      </a-col>
      <a-col :span="8">
        <div class="stat-card">
          <div class="stat-label">输入 Token 总计</div>
          <div class="stat-value">{{ statInputTokens }}</div>
        </div>
      </a-col>
      <a-col :span="8">
        <div class="stat-card">
          <div class="stat-label">输出 Token 总计</div>
          <div class="stat-value">{{ statOutputTokens }}</div>
        </div>
      </a-col>
    </a-row>

    <!-- Debug records table -->
    <div class="table-wrap">
      <a-table
        :loading="loading"
        :data-source="tableData"
        :columns="columns"
        row-key="id"
        bordered
        :scroll="{ x: 1520 }"
        :pagination="false"
        style="width: 100%"
      >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'inputContent'">
          <a-popover v-if="record.inputContent" placement="top" :styles="{ body: { width: '500px' } }">
            <template #content>
              <div class="popover-body">{{ record.inputContent }}</div>
            </template>
            <div class="cell-clamp">{{ record.inputContent }}</div>
          </a-popover>
          <span v-else>-</span>
        </template>
        <template v-else-if="column.key === 'outputContent'">
          <a-popover v-if="record.outputContent" placement="top" :styles="{ body: { width: '500px' } }">
            <template #content>
              <div class="popover-body">{{ record.outputContent }}</div>
            </template>
            <div class="cell-clamp">{{ record.outputContent }}</div>
          </a-popover>
          <span v-else>-</span>
        </template>
        <template v-else-if="column.key === 'status'">
          <a-tag :color="record.status === 1 ? 'success' : 'error'">
            {{ record.status === 1 ? '成功' : '失败' }}
          </a-tag>
        </template>
      </template>
      <template #emptyText>
        <a-empty description='暂无调试记录，请点击"发起调试"' />
      </template>
      </a-table>
    </div>

    <!-- Debug run drawer -->
    <DebugRunDrawer
      v-model:open="debugDrawerVisible"
      :agent-id="agentId"
      :event-prompt="eventPrompt"
      :region-models="regionModels"
      @success="handleQuery"
    />
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { App } from 'antdv-next'
import { SearchOutlined, ReloadOutlined, BugOutlined } from '@antdv-next/icons'
import dayjs from 'dayjs'
import { getAgentDebugList, getAgentDebugStatistics } from '@/api/agent/debug.js'
import DebugRunDrawer from './DebugRunDrawer.vue'

const props = defineProps({
  agentId: { type: String, default: '' },
  eventPrompt: { type: String, default: '' },
  regionModels: { type: Array, default: () => [] },
})

const { message } = App.useApp()

const loading = ref(false)
const tableData = ref([])
const debugDrawerVisible = ref(false)

const statCallCount = ref(0)
const statInputTokens = ref(0)
const statOutputTokens = ref(0)

const queryParams = reactive({
  dateRange: [],
  status: null,
})

const statusOptions = [
  { label: '全部', value: null },
  { label: '成功', value: 1 },
  { label: '失败', value: 2 },
]

const columns = [
  { title: '时间', key: 'createdAt', dataIndex: 'createdAt', width: 170 },
  { title: '图片', key: 'imageName', dataIndex: 'imageName', width: 120 },
  { title: '输入内容', key: 'inputContent', width: 260 },
  { title: '输出内容', key: 'outputContent', width: 300 },
  { title: '输入 Token', key: 'inputTokens', dataIndex: 'inputTokens', width: 110, align: 'right' },
  { title: '输出 Token', key: 'outputTokens', dataIndex: 'outputTokens', width: 110, align: 'right' },
  { title: '区域', key: 'regionName', dataIndex: 'regionName', width: 100, align: 'center' },
  { title: '状态', key: 'status', width: 90, align: 'center' },
  { title: '延迟', key: 'latency', dataIndex: 'latency', width: 100, align: 'right' },
  { title: 'Trace ID', key: 'traceId', dataIndex: 'traceId', width: 160 },
]

function fmtTime(ts) {
  if (!ts) return '-'
  if (typeof ts === 'number') return dayjs.unix(ts).format('YYYY-MM-DD HH:mm:ss')
  return dayjs(ts).format('YYYY-MM-DD HH:mm:ss')
}

// 日期区间参数（后端契约：startDate/endDate，格式 YYYY-MM-DD）
function dateRangeParams() {
  const params = {}
  if (queryParams.dateRange && queryParams.dateRange.length === 2) {
    params.startDate = queryParams.dateRange[0]
    params.endDate = queryParams.dateRange[1]
  }
  return params
}

async function fetchList() {
  loading.value = true
  try {
    const payload = { agentId: props.agentId, page: 1, pageSize: 999, ...dateRangeParams() }
    if (queryParams.status != null && queryParams.status !== '') {
      payload.status = queryParams.status
    }
    const res = await getAgentDebugList(payload)
    if (res.code === 0 || res.code === 200) {
      tableData.value = res.data?.list || []
    }
  } catch (e) {
    message.error(e.message || e)
  } finally {
    loading.value = false
  }
}

async function fetchStatistics() {
  try {
    const res = await getAgentDebugStatistics({ agentId: props.agentId, ...dateRangeParams() })
    if (res.code === 0 || res.code === 200) {
      statCallCount.value = res.data?.totalCount || 0
      statInputTokens.value = res.data?.totalInputTokens || 0
      statOutputTokens.value = res.data?.totalOutputTokens || 0
    }
  } catch (e) {
    // ignore
  }
}

function handleQuery() {
  fetchList()
  fetchStatistics()
}

function handleReset() {
  queryParams.dateRange = []
  queryParams.status = null
  handleQuery()
}

function openDebugDrawer() {
  debugDrawerVisible.value = true
}

onMounted(() => {
  if (props.agentId) {
    handleQuery()
  }
})
</script>

<style scoped>
.agent-debug-tab {
  padding: 4px 0;
}
.debug-query-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}
.query-left {
  display: flex;
  align-items: center;
}
.query-right {
  flex-shrink: 0;
}
.statistics-row {
  margin-bottom: 16px;
}
.stat-card {
  background: #f5f7fa;
  border: 1px solid #ebeef5;
  border-radius: 6px;
  padding: 16px 20px;
  text-align: center;
}
.stat-label {
  font-size: 13px;
  color: #909399;
  margin-bottom: 8px;
}
.stat-value {
  font-size: 24px;
  font-weight: 600;
  color: #303133;
}
.table-wrap {
  margin-top: 16px;
}
.cell-clamp {
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: 12px;
  line-height: 1.5;
  color: #303133;
  white-space: pre-wrap;
  word-break: break-all;
  cursor: default;
}
.popover-body {
  max-height: 400px;
  overflow-y: auto;
  white-space: pre-wrap;
  word-break: break-all;
  font-size: 13px;
  line-height: 1.6;
  color: #303133;
}
</style>

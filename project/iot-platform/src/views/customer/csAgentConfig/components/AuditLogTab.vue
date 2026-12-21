<script setup>
import { computed, onMounted, ref } from 'vue'
import { ReloadOutlined } from '@antdv-next/icons'
import { getAgentAuditLogs } from '@/api/customer/ent/csAgent.js'

const props = defineProps({ agentId: { type: Number, required: true } })

const list = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(20)
const loading = ref(false)

const columns = [
  { title: '操作', dataIndex: 'operationType', key: 'operationType', width: 180 },
  { title: '操作人', key: 'username', width: 140 },
  { title: '变更内容', key: 'changes' },
  { title: '操作时间', key: 'createdAt', width: 180 },
]

const pagination = computed(() => ({
  current: page.value,
  pageSize: pageSize.value,
  total: total.value,
  showTotal: (t) => `共 ${t} 条`,
  onChange: (cur, size) => {
    page.value = cur
    pageSize.value = size
    fetchLogs()
  },
}))

function formatTs(ts) {
  if (!ts) return '-'
  const d = new Date(ts * 1000)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}:${String(d.getSeconds()).padStart(2, '0')}`
}

function prettyChanges(changes) {
  if (!changes) return '-'
  try {
    return JSON.stringify(JSON.parse(changes), null, 2)
  } catch {
    return changes
  }
}

async function fetchLogs() {
  loading.value = true
  try {
    const res = await getAgentAuditLogs(props.agentId, page.value, pageSize.value)
    if (res.code !== 0) return
    list.value = res.data?.list || []
    total.value = res.data?.total || 0
  } finally {
    loading.value = false
  }
}

onMounted(fetchLogs)
</script>

<template>
  <div>
    <div class="flex items-center mb-12">
      <a-button @click="fetchLogs">
        <template #icon><ReloadOutlined /></template>
        刷新
      </a-button>
    </div>

    <a-table :data-source="list" :columns="columns" :loading="loading" row-key="id" bordered size="middle" :pagination="pagination">
      <template #emptyText>暂无审计日志</template>
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'username'">{{ record.username || `用户#${record.userId}` }}</template>
        <template v-else-if="column.key === 'changes'">
          <pre v-if="record.changes" class="changes-block">{{ prettyChanges(record.changes) }}</pre>
          <span v-else>-</span>
        </template>
        <template v-else-if="column.key === 'createdAt'">{{ formatTs(record.createdAt) }}</template>
      </template>
    </a-table>
  </div>
</template>

<style scoped>
.changes-block {
  margin: 0;
  max-height: 160px;
  overflow: auto;
  background: #f7f7f9;
  border-radius: 6px;
  padding: 8px;
  font-size: 12px;
  font-family: 'SF Mono', Menlo, monospace;
  white-space: pre-wrap;
  word-break: break-word;
}
</style>

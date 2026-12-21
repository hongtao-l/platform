<script setup>
import { ref, reactive, onMounted } from 'vue'
import { App } from 'antdv-next'
import dayjs from 'dayjs'
import { listCsAdminTokenBills, rebillCsTokenBill } from '@/api/customer/csBillingAdmin.js'
import { getCsEnterpriseOptions } from '@/api/customer/admin/csAdmin.js'
import { getAllAppWithPlatforms } from '@/api/app'
import { platformTypeKV } from '@/views/applicationService/merchant/enmu.js'

const { message, modal } = App.useApp()
const loading = ref(false)
const list = ref([])
const total = ref(0)
const query = reactive({ page: 1, pageSize: 20 })
const companyId = ref(undefined)
const companyOptions = ref([])
const appId = ref('')
const range = ref([])
const deductStatus = ref(undefined)

async function fetchCompanyOptions() {
  const res = await getCsEnterpriseOptions({})
  if (res.code !== 0) return
  companyOptions.value = (res.data?.list || []).map((item) => ({
    value: item.companyId,
    label: item.name || item.companyId,
  }))
}

// AppID → 「应用名 - 平台」标签，避免账单列表只显示原始 AppID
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

function appLabel(id) {
  if (!id) return '—'
  return appLabels.value[id] || id
}

function money(v) {
  return `¥${(Number(v || 0) / 100).toFixed(2)}`
}
function formatTs(ts) {
  return ts ? dayjs(ts * 1000).format('YYYY-MM-DD HH:mm:ss') : '-'
}
function deductText(s) {
  return { 0: '未扣款', 1: '扣款成功', 2: '扣款失败' }[s] ?? '-'
}
function deductColor(s) {
  return { 0: 'default', 1: 'green', 2: 'red' }[s] || 'default'
}

async function fetchList() {
  loading.value = true
  try {
    const data = {
      page: query.page,
      pageSize: query.pageSize,
      companyId: companyId.value || undefined,
      appId: appId.value || undefined,
      deductStatus: deductStatus.value,
    }
    if (range.value && range.value.length === 2) {
      data.startDate = range.value[0].format('YYYY-MM-DD')
      data.endDate = range.value[1].format('YYYY-MM-DD')
    }
    const res = await listCsAdminTokenBills(data)
    if (res.code !== 0) {
      message.error(res.message || '查询失败')
      return
    }
    list.value = res.data?.list || []
    total.value = res.data?.total || 0
  } finally {
    loading.value = false
  }
}

function handleRebill(row) {
  modal.confirm({
    title: '重新出账',
    content: `将按当前用量和价格重算 ${row.billDate} 的账单，并补扣/退还差额，是否继续？`,
    okText: '确认重新出账',
    cancelText: '取消',
    async onOk() {
      const res = await rebillCsTokenBill({ billId: row.id })
      if (res.code !== 0) {
        message.error(res.message || '重新出账失败')
        return
      }
      const d = res.data || {}
      message.success(`重新出账完成：${money(d.oldAmount)} → ${money(d.newAmount)}，差额 ${money(d.diff)}`)
      fetchList()
    },
  })
}

const columns = [
  { title: '账单日', dataIndex: 'billDate', key: 'billDate', width: 120 },
  { title: '企业ID', dataIndex: 'companyId', key: 'companyId', width: 180 },
  { title: '应用', dataIndex: 'appId', key: 'appId', ellipsis: true },
  { title: '输入 Token', dataIndex: 'inputTokens', key: 'inputTokens', align: 'right' },
  { title: '输出 Token', dataIndex: 'outputTokens', key: 'outputTokens', align: 'right' },
  { title: '金额', dataIndex: 'totalAmount', key: 'totalAmount', align: 'right', width: 120 },
  { title: '扣款状态', key: 'deductStatus', width: 110 },
  { title: '扣款时间', key: 'deductTime', width: 170 },
  { title: '失败原因', key: 'failReason', ellipsis: true },
  { title: '操作', key: 'action', width: 120, fixed: 'right' },
]

onMounted(() => {
  fetchList()
  fetchCompanyOptions()
  loadAppLabels()
})
</script>

<template>
  <hmContainer>
    <div class="flex items-center gap-8 mb-12 flex-wrap">
      <a-select
        v-model:value="companyId"
        placeholder="企业"
        allow-clear
        show-search
        option-filter-prop="label"
        :options="companyOptions"
        style="width: 200px"
        @change="query.page = 1; fetchList()"
      />
      <a-input v-model:value="appId" placeholder="AppID" allow-clear style="width: 180px" @press-enter="query.page = 1; fetchList()" />
      <a-range-picker v-model:value="range" @change="query.page = 1; fetchList()" />
      <a-select
        v-model:value="deductStatus"
        placeholder="扣款状态"
        allow-clear
        style="width: 140px"
        :options="[
          { value: 0, label: '未扣款' },
          { value: 1, label: '扣款成功' },
          { value: 2, label: '扣款失败' },
        ]"
        @change="query.page = 1; fetchList()"
      />
      <a-button type="primary" @click="query.page = 1; fetchList()">查询</a-button>
    </div>

    <a-card variant="borderless">
      <a-table
        :data-source="list"
        :columns="columns"
        :loading="loading"
        row-key="id"
        bordered
        size="middle"
        :scroll="{ x: 1500 }"
        :pagination="{
          current: query.page,
          pageSize: query.pageSize,
          total,
          showSizeChanger: true,
          showTotal: (t) => `共 ${t} 条`,
          onChange: (p, ps) => { query.page = p; query.pageSize = ps; fetchList() },
        }"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'appId'">
            <a-tooltip v-if="record.appId" :title="record.appId">
              <span>{{ appLabel(record.appId) }}</span>
            </a-tooltip>
            <span v-else>—</span>
          </template>
          <template v-else-if="column.key === 'totalAmount'">{{ money(record.totalAmount) }}</template>
          <template v-else-if="column.key === 'deductStatus'">
            <a-tag :color="deductColor(record.deductStatus)">{{ deductText(record.deductStatus) }}</a-tag>
          </template>
          <template v-else-if="column.key === 'deductTime'">{{ formatTs(record.deductTime) }}</template>
          <template v-else-if="column.key === 'failReason'">{{ record.failReason || '—' }}</template>
          <template v-else-if="column.key === 'action'">
            <a-button type="link" size="small" class="p-0" @click="handleRebill(record)">重新出账</a-button>
          </template>
        </template>
      </a-table>
    </a-card>
  </hmContainer>
</template>

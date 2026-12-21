<script setup>
import { ref, computed } from 'vue'
import { SearchOutlined, ReloadOutlined } from '@antdv-next/icons'
import { getMallOrderList } from '@/api/serviceMall.js'
import { fmtUnix } from '@/utils/index.js'
import { useAppStore } from '@/stores/app.js'
import { platformTypeKV, Ragionkv } from '@/views/applicationService/merchant/enmu.js'
import CompanySelect from '@/components/searchSelect/companySelect.vue'

const appStore = useAppStore()

const loading = ref(false)
const tableData = ref([])
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)

const searchForm = ref({ orderNo: '', payStatus: 0, companyId: '' })

const payStatusOptions = [
  { label: '全部', value: 0 },
  { label: '已支付', value: 1 },
  { label: '已退款', value: 2 },
]

const payStatusMap = {
  1: { text: '已支付', color: 'green' },
  2: { text: '已退款', color: 'red' },
}

const openStatusMap = {
  0: { text: '待开通', color: 'default' },
  1: { text: '开通中', color: 'processing' },
  2: { text: '已开通', color: 'green' },
  3: { text: '开通失败', color: 'red' },
}

async function getList() {
  loading.value = true
  try {
    const params = { page: page.value, pageSize: pageSize.value }
    if (searchForm.value.orderNo) params.orderNo = searchForm.value.orderNo
    if (searchForm.value.payStatus) params.payStatus = searchForm.value.payStatus
    if (appStore.isPlatform && searchForm.value.companyId) params.companyId = searchForm.value.companyId
    const res = await getMallOrderList(params)
    if (res.code === 0) {
      tableData.value = res.data?.list || []
      total.value = res.data?.page?.totalCount || 0
    }
  } catch { /* ignore */ } finally {
    loading.value = false
  }
}

function handleSearch() {
  page.value = 1
  getList()
}

function handleReset() {
  searchForm.value = { orderNo: '', payStatus: 0, companyId: '' }
  handleSearch()
}

function formatAmount(amount, currency) {
  const symbol = currency === 'USD' ? '$' : '¥'
  return symbol + ((Number(amount) || 0) / 100).toLocaleString('zh-CN', {
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  })
}

const tablePagination = computed(() => ({
  current: page.value,
  pageSize: pageSize.value,
  total: total.value,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50', '100'],
  showTotal: (t) => `共 ${t} 条`,
}))

function handleTableChange(pager) {
  page.value = pager.current
  pageSize.value = pager.pageSize
  getList()
}

const columns = computed(() => {
  const base = [
    { title: '商城订单号', key: 'orderNo', width: 200 },
  ]
  if (appStore.isPlatform) {
    base.push({ title: '下单企业', key: 'company', width: 200 })
  }
  base.push(
    { title: 'App 信息', key: 'app', width: 230 },
    { title: '订单金额', key: 'amount', width: 130, align: 'right' },
    { title: '支付状态', key: 'payStatus', width: 110, align: 'center' },
    { title: '支付时间', key: 'paidAt', width: 170 },
    { title: '服务明细', key: 'itemCount', width: 100, align: 'center' },
    { title: '同步时间', key: 'syncedAt', width: 170 },
  )
  return base
})

const itemColumns = [
  { title: '服务 SKU', key: 'sku', width: 220 },
  { title: '开通时长', dataIndex: 'durationDays', key: 'durationDays', width: 100 },
  { title: 'License', dataIndex: 'license', key: 'license', width: 180 },
  { title: '设备 ID', dataIndex: 'did', key: 'did', width: 180 },
  { title: '开通状态', key: 'openStatus', width: 110, align: 'center' },
]

getList()
</script>

<template>
  <hmContainer>
    <a-card variant="borderless">
      <div class="text-18 font-600 mb-16">商城订单</div>

      <a-alert type="info" show-icon :closable="false" class="mb-16"
        message="商城订单由 SaaS 主动推送至平台，平台侧只读、不参与支付；一个订单可包含多个服务 SKU 明细，开通记录按「订单号 + 服务 SKU + License/did」关联。" />

      <a-form layout="inline" class="mb-16 flex-wrap" @submit.prevent>
        <a-form-item>
          <a-input v-model:value="searchForm.orderNo" placeholder="商城订单号" allow-clear style="width: 220px" />
        </a-form-item>
        <a-form-item>
          <a-select v-model:value="searchForm.payStatus" style="width: 140px" :options="payStatusOptions" />
        </a-form-item>
        <a-form-item v-if="appStore.isPlatform">
          <CompanySelect v-model="searchForm.companyId" :search-width="240" />
        </a-form-item>
        <a-form-item>
          <a-space size="small">
            <a-button type="primary" @click="handleSearch">
              <template #icon><SearchOutlined /></template>查询
            </a-button>
            <a-button @click="handleReset">
              <template #icon><ReloadOutlined /></template>重置
            </a-button>
          </a-space>
        </a-form-item>
      </a-form>

      <a-table :data-source="tableData" :loading="loading" bordered :columns="columns" row-key="orderNo"
        :pagination="tablePagination" :scroll="{ x: 1200 }" @change="handleTableChange">
        <template #expandedRowRender="{ record }">
          <a-table :data-source="record.items || []" :columns="itemColumns"
            :row-key="(r) => `${r.skuId}-${r.license}-${r.did}`" size="small"
            :pagination="false" bordered>
            <template #bodyCell="{ column, record: item }">
              <template v-if="column.key === 'sku'">
                <div>{{ item.skuName }}</div>
                <div class="text-12 color-#999 font-mono">{{ item.skuId }}</div>
              </template>
              <template v-else-if="column.key === 'durationDays'">
                {{ item.durationDays }} 天
              </template>
              <template v-else-if="column.key === 'openStatus'">
                <a-tag :color="openStatusMap[item.openStatus]?.color || 'default'">
                  {{ openStatusMap[item.openStatus]?.text || '待开通' }}
                </a-tag>
              </template>
            </template>
          </a-table>
        </template>
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'orderNo'">
            <span class="font-mono">{{ record.orderNo }}</span>
          </template>
          <template v-else-if="column.key === 'company'">
            <div>{{ record.companyName }}</div>
            <div class="text-12 color-#999">{{ record.companyId }}</div>
          </template>
          <template v-else-if="column.key === 'app'">
            <div v-if="record.appId">
              {{ record.appName || '—' }}-{{ Ragionkv[record.appRegion] || '—' }}-{{ platformTypeKV[record.appPlatformType] || '—' }}
            </div>
            <div v-else>—</div>
            <div class="text-12 color-#999 font-mono">{{ record.appId || '—' }}</div>
          </template>
          <template v-else-if="column.key === 'amount'">
            {{ formatAmount(record.amount, record.currency) }}
          </template>
          <template v-else-if="column.key === 'payStatus'">
            <a-tag :color="payStatusMap[record.payStatus]?.color || 'default'">
              {{ payStatusMap[record.payStatus]?.text || '-' }}
            </a-tag>
          </template>
          <template v-else-if="column.key === 'paidAt'">
            {{ record.paidAt ? fmtUnix(record.paidAt) : '—' }}
          </template>
          <template v-else-if="column.key === 'itemCount'">
            {{ record.itemCount || 0 }} 项
          </template>
          <template v-else-if="column.key === 'syncedAt'">
            {{ fmtUnix(record.syncedAt) }}
          </template>
        </template>
      </a-table>
    </a-card>
  </hmContainer>
</template>

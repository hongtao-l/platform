<script setup>
import { DownloadOutlined } from '@antdv-next/icons'

import { ref, watch, computed } from 'vue'
import { saveAs } from '@/utils/download'
import { getBillDetail, exportBillDetail } from '@/api/share/adProfit.js'

const props = defineProps({
  visible: { type: Boolean, default: false },
  billId: { type: Number, default: 0 },
  bill: { type: Object, default: null },
})

defineEmits(['close'])

const loading = ref(false)
const details = ref([])
const totalAmount = ref(0)
const exporting = ref(false)

watch(() => props.visible, async (val) => {
  if (!val || !props.billId) return
  // 人工冲账无国家明细，不请求接口，清空历史数据
  if (props.bill?.billType === 2) {
    details.value = []
    totalAmount.value = 0
    return
  }
  loading.value = true
  try {
    const res = await getBillDetail({ billId: props.billId })
    if (res.code === 0) {
      details.value = res.data?.list || []
      totalAmount.value = res.data?.totalAmount || 0
    }
  } finally {
    loading.value = false
  }
})

const billTypeMap = { 1: '系统出账', 2: '人工冲账' }
function formatCurrency(val) { return val != null ? (Number(val) / 100).toFixed(2) : '0.00' }
function currencySymbol(row) { return row?.currency === 'CNY' ? '¥' : '$' }

// 导出国家收益明细 CSV（收入视角：文件名为分润来源企业）
async function handleExportDetail() {
  if (!details.value.length || exporting.value) return
  exporting.value = true
  try {
    const blob = await exportBillDetail({ billId: props.billId })
    const name = props.bill?.fromCompanyName || props.bill?.fromCompanyId || ''
    saveAs(blob, `国家收益明细-${props.bill?.date || ''}-${name}.csv`)
  } catch { /* handled by request interceptor */ } finally {
    exporting.value = false
  }
}
function companyText(row) {
  if (!row) return '-'
  const name = row.fromCompanyName
  const id = row.fromCompanyId
  return name && id ? `${name}（${id}）` : (name || id || '-')
}
function appText(row) {
  if (!row) return '-'
  const name = row.appName
  const id = row.appIdentifier
  return name && id ? `${name}（${id}）` : (name || id || '-')
}

const detailColumns = [
  { key: 'country', title: '国家', dataIndex: 'countryName', width: 100, ellipsis: true },
  { key: 'activeDevice', title: '活跃设备数', width: 130 },
  { key: 'totalIncome', title: '广告总收益', width: 130, ellipsis: true },
  { key: 'shareRate', title: '分润比例', width: 100 },
  { key: 'shareAmount', title: '分润金额', width: 130, ellipsis: true, sorter: (a, b) => (Number(a.shareAmount) || 0) - (Number(b.shareAmount) || 0) },
]

// 摘要区用 :items 数组（禁止 a-descriptions-item 子组件）
const summaryItems = computed(() => {
  const b = props.bill || {}
  return [
    { key: 'date', label: '账单日期', content: b.date || '-' },
    { key: 'company', label: '分润对象', content: companyText(b) },
    { key: 'app', label: '分润 App', content: appText(b) },
    {
      key: 'totalIncome', label: '上级总收益',
      content: b.billType === 2 ? '-' : `${currencySymbol(b)}${formatCurrency(b.totalIncome)}`,
    },
    {
      key: 'shareAmount', label: '分润金额',
      content: `${currencySymbol(b)}${formatCurrency(b.shareAmount)}`,
      contentClassName: b.shareAmount < 0 ? 'amount-negative' : 'amount-text',
    },
    { key: 'billType', label: '出账方式', content: billTypeMap[b.billType] || '-' },
    { key: 'remark', label: '备注', content: b.remark || '-', span: 2 },
  ]
})
</script>

<template>
  <a-drawer :open="visible" title="账单明细" :size="650" :mask="{ closable: false }" @close="$emit('close')">
    <template v-if="bill">
      <a-descriptions :items="summaryItems" :column="2" bordered size="small" class="summary-wrap">
        <template #contentRender="{ item }">
          <span v-if="item.key === 'shareAmount'"
            :class="item.contentClassName">{{ item.content }}</span>
        </template>
      </a-descriptions>

      <template v-if="bill.billType === 2">
        <p class="manual-tip">该记录为人工冲账，无国家明细。</p>
      </template>
      <template v-else>
        <div class="detail-header">
          <h4 class="detail-title">国家收益明细（{{ bill.currency }}）</h4>
          <a-button size="small" :loading="exporting" :disabled="!details.length" @click="handleExportDetail">
            <template #icon><DownloadOutlined /></template>{{ exporting ? '导出中...' : '导出明细' }}
          </a-button>
        </div>
        <a-table :data-source="details" :columns="detailColumns" :loading="loading" bordered row-key="countryName"
          size="small" :pagination="false" :scroll="{ x: 600 }">
          <template #bodyCell="{ column, record }">
            <!-- 国家 -->
            <template v-if="column.key === 'country'">
              {{ record.countryName || record.country }}
            </template>
            <!-- 活跃设备数 -->
            <template v-else-if="column.key === 'activeDevice'">
              {{ record.activeDeviceCount }} / {{ record.totalActiveDeviceCount }}
            </template>
            <!-- 广告总收益 -->
            <template v-else-if="column.key === 'totalIncome'">
              {{ formatCurrency(record.totalIncome) }}
            </template>
            <!-- 分润比例 -->
            <template v-else-if="column.key === 'shareRate'">
              <span class="rate-text">{{ record.shareRate }}%</span>
            </template>
            <!-- 分润金额 -->
            <template v-else-if="column.key === 'shareAmount'">
              {{ formatCurrency(record.shareAmount) }}
            </template>
          </template>
        </a-table>
        <div class="total-row">合计: {{ formatCurrency(totalAmount) }}</div>
      </template>
    </template>
  </a-drawer>
</template>

<style scoped>
.summary-wrap {
  margin-bottom: 16px;
}

.amount-text {
  font-weight: 600;
}

.text-gray {
  color: #999;
  font-size: 12px;
}

.manual-tip {
  margin: 16px 0;
  padding: 24px 0;
  text-align: center;
  font-size: 14px;
  color: #909399;
}

.detail-title {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
}

.detail-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}

.rate-text {
  color: rgb(22, 119, 255);
}

.total-row {
  margin-top: 16px;
  font-size: 16px;
  font-weight: bold;
  text-align: right;
}
</style>

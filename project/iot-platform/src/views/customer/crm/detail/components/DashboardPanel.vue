<script setup>
import { ref, reactive, onMounted } from 'vue'
import dayjs from 'dayjs'
import { getCrmDashboard } from '@/api/customer/crm.js'
import { buildDashboardTimeParams } from './dashboardTime.js'

const props = defineProps({ companyId: String })

// 默认近7天；快捷选项显示在日期面板左侧
const dateRange = ref([dayjs().subtract(7, 'day'), dayjs()])
const presets = [
  { label: '近7天', value: [dayjs().subtract(7, 'day'), dayjs()] },
  { label: '近30天', value: [dayjs().subtract(30, 'day'), dayjs()] },
  { label: '近90天', value: [dayjs().subtract(90, 'day'), dayjs()] },
  // 「全部」：点击后清空时间区间（不下发 startTime/endTime，后端默认查全部）
  { label: '全部', value: () => null },
]
// 时区模式：默认 UTC，与「增值服务订单」页保持一致
const timezoneMode = ref('utc')
const timezoneOptions = [
  { value: 'utc', label: 'UTC时间' },
  { value: 'utc8', label: 'UTC+8时间' },
]
const data = reactive({ deviceBoundCount: 0, deviceUnboundCount: 0, deviceActivatedCount: 0, deviceOnlineCount: 0, licensePurchaseCount: 0, licenseDirectCount: 0, appOrderCount: 0, appRefundCount: 0, appOrderAmountCny: 0, appOrderAmountUsd: 0 })
const loading = ref(true)
const error = ref(false)

function getTimeRange() {
  const range = dateRange.value
  if (!Array.isArray(range) || range.length !== 2 || !range[0] || !range[1]) return {}
  return buildDashboardTimeParams(range[0].startOf('day').unix(), range[1].startOf('day').unix(), timezoneMode.value)
}

async function loadData() {
  loading.value = true; error.value = false
  try {
    const res = await getCrmDashboard(props.companyId, getTimeRange())
    Object.assign(data, res.data)
  } catch { error.value = true } finally { loading.value = false }
}

function fmtPrice(fen) { return fen != null ? (fen / 100).toFixed(2) : '0.00' }

onMounted(loadData)
</script>

<template>
  <div class="dashboard-panel">
    <div class="mb-16">
      <span style="font-size:14px;margin-right:8px;color:#606266">时间范围</span>
      <a-space-compact>
        <a-select v-model:value="timezoneMode" :options="timezoneOptions"
          style="width:130px" @change="loadData" />
        <a-range-picker v-model:value="dateRange" :presets="presets" format="YYYY-MM-DD"
          :placeholder="['开始日期', '结束日期']" :allow-clear="false" style="width:260px" @change="loadData" />
      </a-space-compact>
    </div>

    <a-row :gutter="16" class="mb-16">
      <a-col :span="6"><a-card variant="borderless" :loading="loading"><div class="metric-title">设备绑定数</div><div class="metric-value" v-if="!error">{{ data.deviceBoundCount }}</div><div class="text-gray-400" v-else>获取失败</div></a-card></a-col>
      <a-col :span="6"><a-card variant="borderless" :loading="loading"><div class="metric-title">设备解绑数</div><div class="metric-value" v-if="!error">{{ data.deviceUnboundCount }}</div><div class="text-gray-400" v-else>获取失败</div></a-card></a-col>
      <a-col :span="6"><a-card variant="borderless" :loading="loading"><div class="metric-title">设备激活数</div><div class="metric-value" v-if="!error">{{ data.deviceActivatedCount }}</div><div class="text-gray-400" v-else>获取失败</div></a-card></a-col>
      <a-col :span="6"><a-card variant="borderless" :loading="loading"><div class="metric-title">设备在线数</div><div class="metric-value" v-if="!error">{{ data.deviceOnlineCount }}</div><div class="text-gray-400" v-else>获取失败</div></a-card></a-col>
    </a-row>

    <a-row :gutter="16">
      <a-col :span="6"><a-card variant="borderless" :loading="loading"><div class="metric-title">License采购数</div><div class="metric-value" v-if="!error">{{ data.licensePurchaseCount }}</div><div class="text-gray-400" v-else>获取失败</div></a-card></a-col>
      <a-col :span="6"><a-card variant="borderless" :loading="loading"><div class="metric-title">License直充数</div><div class="metric-value" v-if="!error">{{ data.licenseDirectCount }}</div><div class="text-gray-400" v-else>获取失败</div></a-card></a-col>
      <a-col :span="6">
        <a-card variant="borderless" :loading="loading">
          <div class="metric-title">App订单</div>
          <div v-if="!error" class="metric-value" style="font-size:18px">
            <div>支付 {{ data.appOrderCount }} 笔</div>
            <div>退款 {{ data.appRefundCount }} 笔</div>
          </div>
          <div class="text-gray-400" v-else>获取失败</div>
        </a-card>
      </a-col>
      <a-col :span="6">
        <a-card variant="borderless" :loading="loading">
          <div class="metric-title">增值订单销售额</div>
          <div v-if="!error" class="metric-value" style="font-size:20px">
            <div>¥{{ fmtPrice(data.appOrderAmountCny) }}</div>
            <div>${{ fmtPrice(data.appOrderAmountUsd) }}</div>
          </div>
          <div class="text-gray-400" v-else>获取失败</div>
        </a-card>
      </a-col>
    </a-row>
  </div>
</template>

<style scoped>
:deep(.ant-card) { height: 120px; padding: 16px 20px; overflow: hidden }
:deep(.ant-card .ant-card-body) { display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center; width: 100%; height: 100%; overflow: hidden }
.metric-title { font-size: 13px; color: #909399; margin-bottom: 8px }
.metric-value { font-size: 28px; font-weight: 600; color: #303133 }
.metric-placeholder { font-size: 28px; color: #dcdfe6 }
</style>

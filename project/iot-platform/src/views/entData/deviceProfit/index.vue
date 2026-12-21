<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { ReloadOutlined } from '@antdv-next/icons'
import dayjs from 'dayjs'
import { useAppStore } from '@/stores/app.js'
import { getDeviceProfitOverview, getDeviceProfitTrend } from '@/api/data/deviceProfit.js'
import CompanyAllSelect from '@/components/searchSelect/companyAllSelect.vue'
import MetricsCards from './components/MetricsCards.vue'
import DeviceStatusTrendChart from './components/DeviceStatusTrendChart.vue'
import DeviceRevenueTrendChart from './components/DeviceRevenueTrendChart.vue'
import ProductProfitTable from './components/ProductProfitTable.vue'
import BatchDetailDrawer from './components/BatchDetailDrawer.vue'
import { calcProductProfit, calcRevenueCnyValue } from './utils/calc.js'
import {
  DEVICE_PROFIT_CACHE_TTL,
  buildDeviceProfitCacheKey,
  readDeviceProfitCache,
  writeDeviceProfitCache,
} from './utils/dataCache.js'

const appStore = useAppStore()
const isPlatform = computed(() => appStore.isPlatform)

const companyId = ref(isPlatform.value ? '' : appStore.companyId)
const rangeType = ref(1)

// 折算假设：仅当前页面内存，不持久化
const dayPrice = ref(6.5)
const rate = ref(7.3)

const overview = ref({ metrics: {}, products: [] })
const trend = ref({ deviceTrend: [], revenueTrend: [] })
const overviewLoading = ref(false)
const overviewFetching = ref(false)
const overviewError = ref('')
const trendLoading = ref(false)
const trendFetching = ref(false)
const trendError = ref('')

// 上次成功更新时间（取核心指标与趋势的较新值）
const overviewUpdatedAt = ref(0)
const trendUpdatedAt = ref(0)
const lastUpdatedAt = computed(() => Math.max(overviewUpdatedAt.value, trendUpdatedAt.value))
const lastUpdatedText = computed(() =>
  lastUpdatedAt.value ? dayjs(lastUpdatedAt.value).format('YYYY-MM-DD HH:mm:ss') : '-',
)
const refreshing = computed(() => overviewFetching.value || trendFetching.value)

let refreshTimer = null

const selectedProduct = ref(null)
const batchOpen = ref(false)

let overviewSeq = 0
let trendSeq = 0

const assumption = computed(() => ({ dayPrice: dayPrice.value, rate: rate.value }))

const productsWithProfit = computed(() =>
  (overview.value.products || []).map((p) => ({
    ...p,
    profit: calcProductProfit(p, assumption.value),
    revenueCnyValue: calcRevenueCnyValue(p.revenue, rate.value),
    monthlyCny: (p.monthlyRevenue || []).map((m) => calcRevenueCnyValue(m.amount, rate.value)),
  })),
)

const totalProfit = computed(() =>
  productsWithProfit.value.reduce((sum, p) => sum + (Number(p.profit) || 0), 0),
)

function overviewCacheKey() {
  return companyId.value ? buildDeviceProfitCacheKey('overview', companyId.value) : ''
}

function trendCacheKey() {
  return companyId.value
    ? buildDeviceProfitCacheKey('trend', companyId.value, rangeType.value)
    : ''
}

async function loadOverview(force = false) {
  if (isPlatform.value && !companyId.value) return
  const key = overviewCacheKey()
  const cached = readDeviceProfitCache(key)
  if (cached) {
    overview.value = cached.data || { metrics: {}, products: [] }
    overviewUpdatedAt.value = cached.updatedAt
    if (!force && cached.fresh) {
      overviewFetching.value = false
      return
    }
  }

  const seq = ++overviewSeq
  if (cached) {
    overviewFetching.value = true
    overviewLoading.value = false
  } else {
    overviewFetching.value = false
    overviewLoading.value = true
  }
  overviewError.value = ''
  try {
    const res = await getDeviceProfitOverview({ companyId: companyId.value || undefined })
    if (seq !== overviewSeq) return
    if (res.code !== 0) throw new Error(res.msg || '核心指标获取失败')
    const data = res.data || { metrics: {}, products: [] }
    overview.value = data
    const saved = writeDeviceProfitCache(key, data)
    overviewUpdatedAt.value = saved.updatedAt
  } catch (e) {
    if (seq !== overviewSeq) return
    // 有缓存时保留旧数据，避免一次刷新失败把页面清空
    if (!cached) overviewError.value = e.message || '网络请求失败'
  } finally {
    if (seq === overviewSeq) {
      overviewLoading.value = false
      overviewFetching.value = false
    }
  }
}

async function loadTrend(force = false) {
  if (isPlatform.value && !companyId.value) return
  const key = trendCacheKey()
  const cached = readDeviceProfitCache(key)
  if (cached) {
    trend.value = cached.data || { deviceTrend: [], revenueTrend: [] }
    trendUpdatedAt.value = cached.updatedAt
    if (!force && cached.fresh) {
      trendFetching.value = false
      return
    }
  }

  const seq = ++trendSeq
  if (cached) {
    trendFetching.value = true
    trendLoading.value = false
  } else {
    trendFetching.value = false
    trendLoading.value = true
  }
  trendError.value = ''
  try {
    const res = await getDeviceProfitTrend({
      companyId: companyId.value || undefined,
      rangeType: rangeType.value,
    })
    if (seq !== trendSeq) return
    if (res.code !== 0) throw new Error(res.msg || '趋势数据获取失败')
    const data = res.data || { deviceTrend: [], revenueTrend: [] }
    trend.value = data
    const saved = writeDeviceProfitCache(key, data)
    trendUpdatedAt.value = saved.updatedAt
  } catch (e) {
    if (seq !== trendSeq) return
    if (!cached) trendError.value = e.message || '网络请求失败'
  } finally {
    if (seq === trendSeq) {
      trendLoading.value = false
      trendFetching.value = false
    }
  }
}

// 手动刷新 / 每小时定时刷新：忽略缓存有效期，强制拉取
function refreshAll() {
  if (isPlatform.value && !companyId.value) return
  loadOverview(true)
  loadTrend(true)
}

watch(companyId, (val) => {
  batchOpen.value = false
  selectedProduct.value = null
  overviewUpdatedAt.value = 0
  trendUpdatedAt.value = 0
  if (isPlatform.value && !val) {
    overview.value = { metrics: {}, products: [] }
    trend.value = { deviceTrend: [], revenueTrend: [] }
    overviewError.value = ''
    trendError.value = ''
    overviewLoading.value = false
    overviewFetching.value = false
    trendLoading.value = false
    trendFetching.value = false
    return
  }
  loadOverview()
  loadTrend()
})

watch(rangeType, () => {
  trendUpdatedAt.value = 0
  loadTrend()
})

onMounted(() => {
  if (!isPlatform.value) {
    loadOverview()
    loadTrend()
  }
  // 页面常驻时每小时自动刷新，与缓存 TTL 对齐
  refreshTimer = setInterval(refreshAll, DEVICE_PROFIT_CACHE_TTL)
})

onBeforeUnmount(() => {
  if (refreshTimer) clearInterval(refreshTimer)
  refreshTimer = null
})

function openBatch(product) {
  selectedProduct.value = product
  batchOpen.value = true
}
</script>

<template>
  <hm-container>
    <div class="page-header">
      <a-alert
        type="info"
        show-icon
        class="page-alert"
        :message="isPlatform
          ? '本看板展示所选企业从产品开发、授权采购、生产，到设备激活与营收的全链路经营数据；请先选择企业后查看。'
          : '本看板展示贵司从产品开发、授权采购、生产，到设备激活与营收的全链路经营数据，统计范围仅本企业。'"
      />
    </div>

    <a-card v-if="isPlatform" variant="borderless" class="filter-card">
      <div class="filter-line">
        <span class="filter-label">查看企业</span>
        <CompanyAllSelect v-model="companyId" class="filter-select" />
      </div>
    </a-card>

    <a-empty v-if="isPlatform && !companyId" description="请选择企业后查看数据" class="empty-block" />

    <template v-else>
      <div class="update-bar">
        <span class="update-time">上次更新时间：{{ lastUpdatedText }}</span>
        <a-button size="small" :loading="refreshing" @click="refreshAll">
          <template #icon><ReloadOutlined /></template>
          刷新
        </a-button>
      </div>

      <div v-if="overviewError" class="error-block">
        <span>{{ overviewError }}</span>
        <a-button size="small" @click="loadOverview(true)">
          <template #icon><ReloadOutlined /></template>
          重试
        </a-button>
      </div>

      <MetricsCards
        v-else
        :metrics="overview.metrics"
        :total-profit="totalProfit"
        :day-price="dayPrice"
        :rate="rate"
        :loading="overviewLoading"
        @update:day-price="dayPrice = $event"
        @update:rate="rate = $event"
      />

      <a-row :gutter="16" class="trend-row">
        <a-col :xs="24" :lg="12">
          <DeviceStatusTrendChart
            :data="trend.deviceTrend"
            :range-type="rangeType"
            :loading="trendLoading"
            :error="trendError"
            @update:range-type="rangeType = $event"
            @retry="loadTrend(true)"
          />
        </a-col>
        <a-col :xs="24" :lg="12">
          <DeviceRevenueTrendChart
            :data="trend.revenueTrend"
            :range-type="rangeType"
            :loading="trendLoading"
            :error="trendError"
            @update:range-type="rangeType = $event"
            @retry="loadTrend(true)"
          />
        </a-col>
      </a-row>

      <ProductProfitTable
        v-if="!overviewError"
        :products="productsWithProfit"
        :loading="overviewLoading"
        @open-batch="openBatch"
      />
    </template>

    <BatchDetailDrawer
      v-model:open="batchOpen"
      :product="selectedProduct"
      :company-id="companyId"
      :day-price="dayPrice"
      :rate="rate"
      @update:day-price="dayPrice = $event"
      @update:rate="rate = $event"
    />
  </hm-container>
</template>

<style scoped>
.page-header {
  margin-bottom: 12px;
}
.update-bar {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 12px;
  margin-bottom: 12px;
}
.update-time {
  font-size: 12px;
  color: #909399;
}
.page-title {
  margin: 0 0 8px !important;
}
.page-alert {
  margin-bottom: 4px;
}
.filter-card {
  border-radius: 12px;
  margin-bottom: 16px;
}
.filter-line {
  display: flex;
  align-items: center;
  gap: 12px;
}
.filter-label {
  font-size: 13px;
  color: #606266;
  white-space: nowrap;
}
.filter-select {
  width: 420px;
  max-width: 100%;
}
.empty-block {
  padding: 80px 0;
  background: #fff;
  border-radius: 12px;
}
.trend-row {
  margin-top: 16px;
}
.error-block {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  height: 240px;
  color: #909399;
  background: #fff;
  border-radius: 12px;
}
</style>

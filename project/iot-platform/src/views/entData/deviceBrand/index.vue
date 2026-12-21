<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { DownloadOutlined, StopOutlined } from '@antdv-next/icons'
import { useAppStore } from '@/stores/app.js'
import companySelect from '@/components/select/companySelect.vue'
import BrandScaleCards from './components/BrandScaleCards.vue'
import BindTrendChart from './components/BindTrendChart.vue'
import ExportDialog from './components/ExportDialog.vue'
import MaskConfigDrawer from './components/MaskConfigDrawer.vue'
import { getSummary, getTrend } from '@/api/entData/deviceBrand.js'

const appStore = useAppStore()

const summary = ref(null)
const trend = ref(null)
const granularity = ref(1) // 1 按周（近8周）/ 2 按月（近12个月）
// 仅平台用户可见、可传（后端对非平台用户强制忽略）
// 初值用 undefined 而非 ''：antdv select 只在值为空(falsy 且非有效选项)时才显示 placeholder
const companyId = ref(undefined)

const summaryLoading = ref(false)
const trendLoading = ref(false)
const alertVisible = ref(true)
const exportOpen = ref(false)
const maskOpen = ref(false) // 平台端「屏蔽配置」抽屉

// 平台用户展示「所属企业」筛选；非平台用户数据固定为本企业，且前端不区分 App 企业 / 设备企业
const isPlatform = computed(() => appStore.isPlatform)
// 仅在平台身份下下发 companyId，避免企业角色携带无意义参数
const scopeParams = computed(() => (isPlatform.value && companyId.value ? { companyId: companyId.value } : {}))

// 被屏蔽的版本数：**平台端 + 选定具体企业**时才可能 >0；
// 企业端后端**不下发**该字段（静默原则），选「全部企业」时屏蔽也不生效 → 恒为 0。
// 故下面两处提示用它做判据，就等价于「平台 + 选定企业 + 该企业有屏蔽」。
const maskedCount = computed(() => summary.value?.maskedVersionCount || 0)

// 筛选区灰字：所选企业命中屏蔽配置时展示
// ⚠️ 判据必须**同时**判 isPlatform —— 后端对企业端恒返回 0（静默），这里再上一道保险，
// 避免将来后端改动让企业端出现「已屏蔽」字样（UIDesign §3.7.3 静默原则是硬要求）
const maskedHint = computed(() =>
  isPlatform.value && maskedCount.value > 0
    ? `该企业已屏蔽 ${maskedCount.value} 个 App-系统-区域的绑定数据`
    : '',
)

// 口径说明：平台端「选定企业 + 存在屏蔽」时替换 message，其余情况沿用原文案（同上，双重保险）
const alertMessage = computed(() =>
  isPlatform.value && maskedCount.value > 0
    ? `本页按 APP 品牌展示所选企业的设备（License）累计绑定数量与在线情况，已按「屏蔽配置」屏蔽 ${maskedCount.value} 个 App-系统-区域的绑定数据。`
    : '设备品牌统计口径说明',
)

// 屏蔽配置变更（增 / 改 / 删）→ 四个视图都由**后端**按库里配置过滤，必须重拉
function handleMaskChanged() {
  Promise.all([fetchSummary(), fetchTrend()])
}

// 空态文案分角色：平台端可提示「调整屏蔽配置」；企业端必须中性
// —— 企业端若出现「屏蔽」字样即泄露屏蔽事实（UIDesign §3.7.3 静默原则）
const emptyText = computed(() =>
  isPlatform.value ? '当前无纳入统计的 App，请调整「屏蔽配置」' : '暂无可展示的数据',
)

// 剩余可统计版本数为 0 时禁用导出（UIDesign §3.6.3）
const exportDisabled = computed(() => !!summary.value && (summary.value.versionCount ?? 0) === 0)

async function fetchSummary() {
  summaryLoading.value = true
  try {
    const res = await getSummary(scopeParams.value)
    if (res.code === 0) summary.value = res.data || null
  } catch { /* 拦截器已提示 */ } finally {
    summaryLoading.value = false
  }
}

async function fetchTrend() {
  trendLoading.value = true
  try {
    const res = await getTrend({ ...scopeParams.value, granularity: granularity.value })
    if (res.code === 0) trend.value = res.data || null
  } catch { /* 拦截器已提示 */ } finally {
    trendLoading.value = false
  }
}

function handleCompanyChange() {
  Promise.all([fetchSummary(), fetchTrend()])
}

// companySelect 通过 v-model 回传 companyId（allow-clear 清空时为 undefined），故用 watch 触发重拉；
// 清空即回到「全部企业」，scopeParams 会把空值转为不传 companyId
watch(companyId, () => handleCompanyChange())

// 粒度只影响趋势图，不动卡片区（卡片始终展示最新时点快照）
function handleGranularityChange(v) {
  granularity.value = v
  fetchTrend()
}

const dataDate = computed(() => summary.value?.dataDate || '')
const dataDateTip = computed(
  () => `数据来源数仓，按日推送（T+1），数据截至 ${dataDate.value || '-'}；本页所有数据均非实时`,
)

onMounted(() => {
  Promise.all([fetchSummary(), fetchTrend()])
})
</script>

<template>
  <hm-container>
    <!-- 页头：页名由 hmContainer 渲染后台菜单名，此处仅补充数据时效说明 -->
    <div class="page-head">
      <span v-if="dataDate" class="page-head-time">
        数据截止 {{ dataDate }}
        <a-tooltip :title="dataDateTip"><span class="tip-dot">?</span></a-tooltip>
      </span>
    </div>

    <!-- 口径说明（可关闭）；平台端「选定企业 + 该企业存在屏蔽」时 message 替换为屏蔽说明 -->
    <a-alert v-if="alertVisible" type="info" show-icon closable class="page-alert"
      :message="alertMessage"
      @close="alertVisible = false">
      <template #description>
        <div>数据来源数仓、按日推送（T+1），本页所有指标均非实时。</div>
        <div>设备即 License；品牌归属由 License 与 App 的绑定关系决定（按当前绑定唯一归属）；未绑定 App 的设备不计入任何品牌。</div>
        <div>① 累计绑定设备数 = 截至该周/月末的累计绑定存量；② 在线设备数 = 数仓该周/月末统计时点的在线设备数；③ 在线率 = 在线设备数 ÷ 累计绑定设备数。</div>
        <div>统计粒度到 <b>App名称-系统-区域</b>；「App 绑定情况」图表只展示累计绑定数，②③见「品牌设备规模」卡片与导出。</div>
        <div>导出按天展开，每日的绑定设备数为「截至当天」的累计值。</div>
      </template>
    </a-alert>

    <!-- 筛选区 -->
    <a-card variant="borderless" class="filter-card">
      <div class="filter-bar">
        <div class="filter-left">
          <template v-if="isPlatform">
            <companySelect v-model="companyId" placeholder="可输入企业名称或企业Id查询" :style="{ width: '260px' }" />
            <!-- 所选企业命中屏蔽配置时的灰字提示 -->
            <span v-if="maskedHint" class="mask-hint">{{ maskedHint }}</span>
          </template>
        </div>
        <div class="filter-right">
          <a-button v-hasPermi="'data:operationBoard:deviceBrand:export'" type="primary" :disabled="exportDisabled" @click="exportOpen = true">
            <template #icon><DownloadOutlined /></template>导出
          </a-button>
          <!-- 「屏蔽配置」在「导出」**右侧**（UIDesign §3.1 固定顺序）；仅平台可见 -->
          <a-button v-if="isPlatform" class="ml-8" @click="maskOpen = true">
            <template #icon><StopOutlined /></template>屏蔽配置
          </a-button>
        </div>
      </div>
    </a-card>

    <!-- 品牌设备规模 -->
    <BrandScaleCards class="block-gap" :data="summary" :loading="summaryLoading" :empty-text="emptyText" />

    <!-- App 绑定情况 -->
    <BindTrendChart class="block-gap" :data="trend" :granularity="granularity" :loading="trendLoading"
      :empty-text="emptyText" @granularity-change="handleGranularityChange" />

    <!-- 导出弹窗 -->
    <ExportDialog v-model:open="exportOpen" :company-id="companyId" :is-platform="isPlatform" />

    <!-- 平台端「屏蔽配置」抽屉（仅平台渲染；后端接口在非平台身份下也会拒绝，双保险） -->
    <MaskConfigDrawer v-if="isPlatform" v-model:open="maskOpen" @changed="handleMaskChanged" />
  </hm-container>
</template>

<style scoped>
.page-head {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  margin-bottom: 8px;
}
.page-head-time {
  font-size: 12px;
  color: #909399;
}
.tip-dot {
  display: inline-block;
  width: 14px;
  height: 14px;
  line-height: 14px;
  text-align: center;
  border-radius: 50%;
  background: #e6e6e6;
  color: #909399;
  font-size: 10px;
  cursor: help;
}
.page-alert {
  margin-bottom: 16px;
}
.filter-card {
  margin-bottom: 16px;
}
.filter-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}
.filter-left {
  display: flex;
  align-items: center;
  gap: 8px;
}
.filter-label {
  font-size: 13px;
  color: #606266;
  white-space: nowrap;
}
.block-gap {
  margin-bottom: 16px;
  display: block;
}
.ml-8 {
  margin-left: 8px;
}
.mask-hint {
  font-size: 12px;
  color: #909399;
}
</style>

<script setup>
import * as echarts from 'echarts'
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'

const props = defineProps({
  data: { type: Object, default: null },
  granularity: { type: Number, default: 1 },
  loading: { type: Boolean, default: false },
  // 空态文案由父组件按角色传入：平台端可提示「调整屏蔽配置」，企业端必须中性（静默原则）
  emptyText: { type: String, default: '暂无数据' },
})
const emit = defineEmits(['granularity-change'])

const granularityOptions = [
  { label: '按周', value: 1 },
  { label: '按月', value: 2 },
]

const chartRef = ref(null)
let chart = null

// 受控：内部 current 与父级 granularity 同步，变更时只 emit、由父组件改状态并重拉
const current = ref(props.granularity)
watch(() => props.granularity, (v) => { current.value = v })

function handleGranularityChange(e) {
  const v = e?.target?.value ?? e
  emit('granularity-change', v)
}

// 剔除「所有版本在该时间点都为 0」的空列。
// 场景：数仓只有 2026-09-01 一天数据时，窗口末端锚定在该周，前面几周的累计值恒为 0，
// 全空列只占位置、无信息量，故直接从图上摘掉。
// 口径说明：本图是**累计**值（单调不减），因此「该列全为 0」等价于「截至该时间点无任何绑定」。
// 注：后端每个 series 至少有一个非零桶（窗口内无增量的版本已被后端剔除），故过滤后不会一列不剩。
const displayData = computed(() => {
  const categories = props.data?.categories || []
  const series = props.data?.series || []
  if (!categories.length || !series.length) return { categories: [], series: [] }

  const keep = []
  for (let i = 0; i < categories.length; i++) {
    if (series.some((s) => Number(s?.data?.[i] ?? 0) !== 0)) keep.push(i)
  }
  return {
    categories: keep.map((i) => categories[i]),
    series: series.map((s) => ({
      name: s.name,
      data: keep.map((i) => Number(s?.data?.[i] ?? 0)),
    })),
  }
})

// 同一 App（版本名前缀）用同一基色、按版本序号做深浅；不同 App 换基色
const BASE_COLORS = ['#1677ff', '#52c41a', '#fa8c16', '#722ed1', '#13c2c2', '#eb2f96']
const appGroupOf = (name) => {
  const i = name.indexOf('-')
  return i > 0 ? name.slice(0, i) : name
}

// 按 series 顺序分配颜色：同前缀连续出现时做深浅渐变
function buildColors(seriesNames) {
  const groupBase = new Map()
  const groupCount = new Map()
  let nextBase = 0
  const colors = seriesNames.map((name) => {
    const g = appGroupOf(name)
    if (!groupBase.has(g)) {
      groupBase.set(g, BASE_COLORS[nextBase % BASE_COLORS.length])
      nextBase += 1
      groupCount.set(g, 0)
    }
    const idx = groupCount.get(g)
    groupCount.set(g, idx + 1)
    const alpha = Math.max(0.4, 0.95 - idx * 0.18)
    return hexToRgba(groupBase.get(g), alpha)
  })
  return colors
}

function hexToRgba(hex, alpha) {
  const h = hex.replace('#', '')
  const r = parseInt(h.slice(0, 2), 16)
  const g = parseInt(h.slice(2, 4), 16)
  const b = parseInt(h.slice(4, 6), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

function buildOption() {
  // 用 displayData（已剔除全空列）而非原始 props.data
  const { categories, series } = displayData.value
  const colors = buildColors(series.map((s) => s.name))

  return {
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    legend: {
      type: 'scroll', // 版本多时图例横向滚动，不遮挡绘图区
      bottom: 0,
      data: series.map((s) => s.name),
    },
    grid: { left: 60, right: 20, top: 24, bottom: 60 },
    xAxis: {
      type: 'category',
      data: categories,
      axisLabel: { fontSize: 11 },
    },
    yAxis: {
      type: 'value',
      minInterval: 1, // 设备数为整数，避免出现 0.5 刻度
      axisLabel: { fontSize: 11 },
      splitLine: { lineStyle: { type: 'dashed' } },
    },
    series: series.map((s, i) => ({
      name: s.name,
      type: 'bar',
      data: s.data,
      itemStyle: { color: colors[i] },
      barMaxWidth: 24,
    })),
  }
}

function render() {
  if (!chartRef.value) return
  if (!chart || chart.isDisposed()) chart = echarts.init(chartRef.value)
  chart.setOption(buildOption(), true)
  // 容器首次出现时尺寸可能刚确定，补一次尺寸同步，避免按 0 宽高初始化
  chart.resize()
}
function handleResize() {
  chart?.resize()
}

onMounted(() => {
  render()
  window.addEventListener('resize', handleResize)
})
// flush:'post' —— 必须在 DOM 更新**之后**再渲染；
// 默认的 'pre' 会在父组件传入新 data 的那一帧、DOM 还没提交时执行，echarts 拿不到已就绪的容器。
watch(() => props.data, () => render(), { deep: true, flush: 'post' })
onUnmounted(() => {
  chart?.dispose()
  window.removeEventListener('resize', handleResize)
})
</script>

<template>
  <a-card variant="borderless" class="trend-card">
    <template #title>
      <div class="block-header">
        <span class="block-title">App 绑定情况</span>
        <!-- 粒度切换不加「粒度」标签文案（UIDesign §3.5） -->
        <a-radio-group v-model:value="current" option-type="button" size="small" :options="granularityOptions"
          @change="handleGranularityChange" />
      </div>
    </template>

    <a-spin :spinning="loading">
      <!-- 图表容器必须**始终渲染**：首屏无数据时若用 v-if 把带 ref 的节点摘掉，
           数据到达时容器要么不存在、要么是刚替换的新节点，echarts 实例绑在旧节点上，
           表现为「请求发了但图不出现」。空态改用绝对定位的遮罩覆盖在容器之上。 -->
      <div class="chart-wrap">
        <div ref="chartRef" class="chart-box" />
        <div v-if="!displayData.series.length || !displayData.categories.length" class="empty-mask">
          <a-empty :description="emptyText" />
        </div>
      </div>
    </a-spin>
  </a-card>
</template>

<style scoped>
.trend-card {
  height: 100%;
}
.block-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.block-title {
  font-size: 15px;
  font-weight: 600;
  color: #303133;
}
.chart-wrap {
  position: relative;
}
.chart-box {
  width: 100%;
  height: 340px;
}
.empty-mask {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #fff;
}
</style>

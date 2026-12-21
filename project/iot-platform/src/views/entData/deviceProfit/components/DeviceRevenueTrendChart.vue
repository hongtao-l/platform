<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import * as echarts from 'echarts'
import { ReloadOutlined } from '@antdv-next/icons'
import { RANGE_OPTIONS } from '../constants.js'
import { formatMonthLabel, toYuan } from '../utils/calc.js'

const props = defineProps({
  data: { type: Array, default: () => [] },
  rangeType: { type: Number, default: 1 },
  loading: { type: Boolean, default: false },
  error: { type: String, default: '' },
})

const emit = defineEmits(['update:rangeType', 'retry'])

const range = computed({
  get: () => props.rangeType,
  set: (v) => emit('update:rangeType', v),
})

const chartRef = ref(null)
let chart = null

function money(v) {
  return (Number(v) || 0).toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

function compactNumber(v) {
  const n = Number(v) || 0
  if (Math.abs(n) >= 10000) {
    const x = n / 10000
    return `${Number.isInteger(x) ? x : x.toFixed(1)}万`
  }
  return n
}

function buildOption() {
  const rows = Array.isArray(props.data) ? props.data : []
  const labels = rows.map((d) => formatMonthLabel(d.date))
  const prevSelected = chart?.getOption()?.legend?.[0]?.selected
  return {
    animationDuration: 420,
    animationEasing: 'cubicOut',
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(255, 255, 255, 0.98)',
      borderColor: '#e8ecf3',
      borderWidth: 1,
      padding: [10, 12],
      textStyle: { color: '#1f2329', fontSize: 12 },
      extraCssText: 'box-shadow: 0 8px 24px rgba(31, 35, 41, 0.12); border-radius: 8px;',
      axisPointer: {
        type: 'line',
        lineStyle: { color: '#c9d3e0', type: 'dashed' },
      },
      formatter: (params) => {
        const title = params[0]?.axisValue || ''
        let html = `<div style="font-weight:600;margin-bottom:8px;color:#1f2329;">${title}</div>`
        params.forEach((p) => {
          let value = p.value
          if (p.seriesName.includes('(¥)')) value = `¥${money(p.value)}`
          else if (p.seriesName.includes('($)')) value = `$${money(p.value)}`
          else value = `${Number(p.value || 0).toLocaleString('zh-CN')} 单`
          html += `<div style="line-height:22px;">${p.marker}${p.seriesName}：<b style="color:#1f2329;">${value}</b></div>`
        })
        return html
      },
    },
    legend: {
      data: ['新增增值订单数', '新增营收金额(¥)', '新增营收金额($)'],
      bottom: 0,
      icon: 'roundRect',
      itemWidth: 10,
      itemHeight: 10,
      itemGap: 18,
      textStyle: { color: '#5f6470', fontSize: 12 },
      selected: prevSelected || undefined,
    },
    grid: { left: 8, right: 16, top: 28, bottom: 44, containLabel: true },
    xAxis: {
      type: 'category',
      data: labels,
      boundaryGap: true,
      axisLine: { lineStyle: { color: '#e5e8ef' } },
      axisTick: { show: false },
      axisLabel: { color: '#8a8f99', fontSize: 11, hideOverlap: true },
    },
    yAxis: [
      {
        type: 'value',
        name: '订单数',
        nameGap: 10,
        nameTextStyle: { color: '#8a8f99', fontSize: 11 },
        minInterval: 1,
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: '#8a8f99', fontSize: 11, formatter: compactNumber },
        splitLine: { lineStyle: { color: '#eef1f6', type: 'dashed' } },
      },
      {
        type: 'value',
        name: '金额',
        nameGap: 10,
        nameTextStyle: { color: '#8a8f99', fontSize: 11 },
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: '#8a8f99', fontSize: 11, formatter: compactNumber },
        splitLine: { show: false },
      },
    ],
    series: [
      {
        name: '新增增值订单数',
        type: 'bar',
        yAxisIndex: 0,
        barMaxWidth: 20,
        data: rows.map((d) => Number(d.orderCount) || 0),
        itemStyle: {
          borderRadius: [4, 4, 0, 0],
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#4096ff' },
            { offset: 1, color: '#1677ff' },
          ]),
        },
      },
      {
        name: '新增营收金额(¥)',
        type: 'line',
        yAxisIndex: 1,
        smooth: true,
        showSymbol: false,
        symbol: 'circle',
        symbolSize: 6,
        data: rows.map((d) => toYuan(d.revenue?.amountCny)),
        itemStyle: { color: '#52c41a' },
        lineStyle: { width: 2, color: '#52c41a' },
        emphasis: { focus: 'series' },
      },
      {
        name: '新增营收金额($)',
        type: 'line',
        yAxisIndex: 1,
        smooth: true,
        showSymbol: false,
        symbol: 'circle',
        symbolSize: 6,
        data: rows.map((d) => toYuan(d.revenue?.amountUsd)),
        itemStyle: { color: '#faad14' },
        lineStyle: { width: 2, color: '#faad14' },
        emphasis: { focus: 'series' },
      },
    ],
  }
}

function render() {
  if (!chartRef.value || !props.data?.length) return
  if (!chart) chart = echarts.init(chartRef.value)
  chart.setOption(buildOption(), true)
  chart.resize()
}

function onResize() {
  chart?.resize()
}

watch(
  () => props.data,
  async () => {
    await nextTick()
    render()
  },
  { deep: true },
)

onMounted(() => {
  render()
  window.addEventListener('resize', onResize)
})

onUnmounted(() => {
  chart?.dispose()
  chart = null
  window.removeEventListener('resize', onResize)
})
</script>

<template>
  <a-card variant="borderless" class="trend-card">
    <template #title>
      <span class="card-title">设备营收趋势</span>
    </template>
    <template #extra>
      <div class="trend-extra">
        <span class="trend-label">时间范围</span>
        <a-select
          v-model:value="range"
          :options="RANGE_OPTIONS"
          size="small"
          style="width: 130px; flex: none"
        />
      </div>
    </template>
    <a-spin :spinning="loading">
      <div class="trend-body">
        <div v-show="!error && data.length" ref="chartRef" class="trend-chart" />
        <div v-if="!error && !data.length && !loading" class="trend-empty">
          <a-empty description="暂无趋势数据" />
        </div>
        <div v-if="error" class="trend-error">
          <span>{{ error }}</span>
          <a-button size="small" @click="emit('retry')">
            <template #icon><ReloadOutlined /></template>
            重试
          </a-button>
        </div>
      </div>
    </a-spin>
  </a-card>
</template>

<style scoped>
.trend-card {
  border-radius: 12px;
}
.card-title {
  font-size: 16px;
  font-weight: 600;
  color: #1f2329;
}
.trend-extra {
  display: flex;
  align-items: center;
  gap: 8px;
}
.trend-label {
  font-size: 12px;
  color: #909399;
  white-space: nowrap;
}
.trend-body {
  min-height: 360px;
}
.trend-chart {
  width: 100%;
  height: 360px;
}
.trend-empty {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 360px;
}
.trend-error {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  height: 360px;
  color: #909399;
}
</style>

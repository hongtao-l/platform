<script setup>
import { computed } from 'vue'
import dayjs from 'dayjs'

const props = defineProps({
  items: { type: Array, default: () => [] },
  rangeMonths: { type: Number, default: 3 },
})

const statusColor = { 1: '#8c8c8c', 2: '#1677ff', 3: '#52c41a' }
const statusText = { 1: '待开始', 2: '进行中', 3: '已完成' }

// 计算时间域：默认以「今天」为中心近 N 月，并向外扩展到覆盖全部事项
const domain = computed(() => {
  const today = dayjs()
  let start = today.subtract(props.rangeMonths, 'month').startOf('month')
  let end = today.add(props.rangeMonths, 'month').endOf('month')
  props.items.forEach((it) => {
    const s = dayjs.unix(it.startTime)
    const e = dayjs.unix(it.endTime)
    if (s.isBefore(start)) start = s.startOf('day')
    if (e.isAfter(end)) end = e.endOf('day')
  })
  if (!end.isAfter(start)) end = start.add(1, 'day')
  return { start, end, totalMs: end.valueOf() - start.valueOf() }
})

// 月份刻度
const months = computed(() => {
  const { start, end } = domain.value
  const list = []
  let cursor = start.startOf('month')
  while (cursor.isBefore(end)) {
    const mStart = cursor.isBefore(start) ? start : cursor
    const mEnd = cursor.endOf('month').isAfter(end) ? end : cursor.endOf('month')
    const left = ((mStart.valueOf() - start.valueOf()) / domain.value.totalMs) * 100
    const width = ((mEnd.valueOf() - mStart.valueOf()) / domain.value.totalMs) * 100
    list.push({ label: cursor.format('YYYY-MM'), left, width })
    cursor = cursor.add(1, 'month')
  }
  return list
})

function frac(ts) {
  const { start, totalMs } = domain.value
  return ((dayjs.unix(ts).valueOf() - start.valueOf()) / totalMs) * 100
}

function barStyle(it) {
  const left = Math.max(0, frac(it.startTime))
  const right = Math.min(100, frac(it.endTime))
  const width = Math.max(right - left, 0.6)
  return { left: `${left}%`, width: `${width}%`, background: statusColor[it.status] || '#1677ff' }
}
function milestoneStyle(it) {
  return { left: `${Math.max(0, Math.min(100, frac(it.startTime)))}%`, background: statusColor[it.status] || '#1677ff' }
}

function fmtTime(ts) {
  return ts ? dayjs.unix(ts).format('YYYY-MM-DD') : '-'
}
</script>

<template>
  <div class="gantt">
    <div class="gantt-header">
      <div class="gantt-label-col"></div>
      <div class="gantt-track-header">
        <div v-for="m in months" :key="m.label" class="gantt-month" :style="{ left: m.left + '%', width: m.width + '%' }">{{ m.label }}</div>
      </div>
    </div>

    <div v-if="!items.length" class="gantt-empty"><a-empty description="暂无服务排期" /></div>
    <div v-else class="gantt-body">
      <div v-for="it in items" :key="it.id" class="gantt-row">
        <div class="gantt-label-col" :title="it.serviceContent">
          <span class="gantt-title">{{ it.serviceContent }}</span>
          <span class="gantt-sub">{{ statusText[it.status] }}</span>
        </div>
        <div class="gantt-track">
          <template v-if="it.isMilestone">
            <a-tooltip>
              <template #title>
                <div>{{ it.serviceContent }}（里程碑）</div>
                <div>开始：{{ fmtTime(it.startTime) }}</div>
                <div>结束：{{ fmtTime(it.endTime) }}</div>
              </template>
              <div class="gantt-milestone" :style="milestoneStyle(it)"></div>
            </a-tooltip>
          </template>
          <template v-else>
            <a-tooltip>
              <template #title>
                <div>{{ it.serviceContent }}</div>
                <div>开始：{{ fmtTime(it.startTime) }}</div>
                <div>结束：{{ fmtTime(it.endTime) }}</div>
              </template>
              <div class="gantt-bar" :style="barStyle(it)"></div>
            </a-tooltip>
          </template>
        </div>
      </div>
    </div>

    <div class="gantt-legend">
      <span class="legend-item"><i class="dot" style="background:#8c8c8c"></i>待开始</span>
      <span class="legend-item"><i class="dot" style="background:#1677ff"></i>进行中</span>
      <span class="legend-item"><i class="dot" style="background:#52c41a"></i>已完成</span>
      <span class="legend-item"><i class="diamond"></i>里程碑</span>
    </div>
  </div>
</template>

<style scoped>
.gantt { border: 1px solid #f0f0f0; border-radius: 4px; overflow: hidden; }
.gantt-header { display: flex; background: #fafafa; border-bottom: 1px solid #f0f0f0; }
.gantt-label-col { width: 220px; flex-shrink: 0; padding: 8px 12px; border-right: 1px solid #f0f0f0; display: flex; flex-direction: column; justify-content: center; }
.gantt-track-header { position: relative; flex: 1; height: 36px; }
.gantt-month { position: absolute; top: 0; height: 36px; line-height: 36px; font-size: 12px; color: #909399; border-left: 1px solid #f0f0f0; padding-left: 6px; box-sizing: border-box; overflow: hidden; white-space: nowrap; }
.gantt-body { max-height: 420px; overflow-y: auto; }
.gantt-row { display: flex; border-bottom: 1px solid #f5f5f5; min-height: 44px; }
.gantt-row:last-child { border-bottom: none; }
.gantt-title { font-size: 13px; color: #303133; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.gantt-sub { font-size: 12px; color: #909399; }
.gantt-track { position: relative; flex: 1; display: flex; align-items: center; }
.gantt-bar { position: absolute; height: 16px; border-radius: 8px; opacity: 0.9; }
.gantt-milestone { position: absolute; width: 14px; height: 14px; transform: translateX(-7px) rotate(45deg); border-radius: 2px; }
.gantt-empty { padding: 24px; text-align: center; }
.gantt-legend { display: flex; gap: 16px; padding: 8px 12px; border-top: 1px solid #f0f0f0; font-size: 12px; color: #606266; }
.legend-item { display: inline-flex; align-items: center; gap: 4px; }
.dot { width: 10px; height: 10px; border-radius: 50%; display: inline-block; }
.diamond { width: 10px; height: 10px; background: #1677ff; transform: rotate(45deg); display: inline-block; border-radius: 2px; }
</style>

<template>
  <HmContainer>
    <!-- 顶部状态栏 -->
    <div class="status-bar">
      <div class="status-bar-left">
        <a-button size="small" @click="$router.push('/abtest')">
          <template #icon><ArrowLeftOutlined /></template>
          返回
        </a-button>
        <a-tag :color="STATUS_COLOR[experiment.status] || 'default'">{{ STATUS_LABEL[experiment.status] || experiment.status }}</a-tag>
        <span class="status-meta">
          {{ experiment.name }} | 目标分群：{{ experiment.segment }} | 流量：A {{ experiment.trafficA }}% / B {{ 100 - experiment.trafficA }}% | 已运行 {{ experiment.runDays }} 天
        </span>
      </div>
      <a-button v-if="experiment.status === 'running'" danger ghost @click="stopExperiment">停止实验</a-button>
    </div>

    <!-- 指标卡片 -->
    <div class="metric-grid">
      <a-card v-for="m in metrics" :key="m.label" size="small" class="metric-card">
        <div class="metric-label">{{ m.label }}</div>
        <div class="metric-row">
          <div class="metric-side">
            <div class="metric-val val-a">{{ m.valA }}</div>
            <div class="metric-sub">变体A</div>
          </div>
          <div class="metric-vs">vs</div>
          <div class="metric-side">
            <div class="metric-val val-b">{{ m.valB }}</div>
            <div class="metric-sub">变体B</div>
          </div>
        </div>
        <div :class="['metric-diff', m.diffUp ? 'up' : 'down']">
          B {{ m.diffUp ? '+' : '' }}{{ m.diff }}
        </div>
      </a-card>
    </div>

    <!-- 转化漏斗对比 -->
    <a-card class="mb-16" :styles="{ body: { padding: '20px' } }">
      <template #title>
        <span class="card-title">转化漏斗对比</span>
      </template>
      <div class="funnel-row">
        <div :class="['funnel-col', { winner: experiment.winner === 'A' }]">
          <div class="funnel-col-title">
            <span class="dot dot-a" />
            变体A
            <a-tag v-if="experiment.winner === 'A'" color="success">胜出</a-tag>
          </div>
          <div v-for="(step, i) in funnelA" :key="i" class="funnel-step">
            <span class="funnel-step-name">{{ step.name }}</span>
            <span class="funnel-step-val">{{ step.val }}</span>
          </div>
          <div class="funnel-rate">转化率: <strong>{{ calcRate(funnelA) }}</strong></div>
        </div>
        <div :class="['funnel-col', { winner: experiment.winner === 'B' }]">
          <div class="funnel-col-title">
            <span class="dot dot-b" />
            变体B
            <a-tag v-if="experiment.winner === 'B'" color="success">胜出</a-tag>
          </div>
          <div v-for="(step, i) in funnelB" :key="i" class="funnel-step">
            <span class="funnel-step-name">{{ step.name }}</span>
            <span class="funnel-step-val">{{ step.val }}</span>
          </div>
          <div class="funnel-rate">转化率: <strong>{{ calcRate(funnelB) }}</strong></div>
        </div>
      </div>

      <!-- 柱状图 -->
      <div class="bar-chart">
        <div v-for="(f, fi) in funnelA" :key="'a' + fi" class="bar-col">
          <div class="bar-group">
            <div class="bar bar-a" :style="{ height: (f.val / maxFunnel * 100) + '%' }" />
            <div class="bar bar-b" :style="{ height: (funnelB[fi].val / maxFunnel * 100) + '%' }" />
          </div>
          <div class="bar-label">{{ f.nameShort }}</div>
        </div>
      </div>
      <div class="bar-legend">
        <span><span class="legend-dot legend-dot-a" />变体A</span>
        <span><span class="legend-dot legend-dot-b" />变体B</span>
      </div>
    </a-card>

    <!-- 胜出横幅 -->
    <a-card v-if="experiment.winner" class="mb-16">
      <template #title>
        <div class="flex items-center justify-between w-full">
          <span class="card-title">实验结果</span>
          <span class="card-header-info">数据更新时间：{{ lastUpdated }}</span>
        </div>
      </template>
      <div class="winner-banner">
        <a-tag color="success">★ 变体{{ experiment.winner }} 胜出</a-tag>
        <span class="winner-text">
          转化率 <strong>{{ experiment.winner === 'B' ? '6.6%' : '4.2%' }}</strong>
          vs {{ experiment.winner === 'B' ? 'A 4.2%' : 'B 6.6%' }}，提升
          <strong class="text-success">+57.1%</strong>
        </span>
        <a-button type="primary" class="winner-btn" @click="applyWinner">应用胜出变体</a-button>
      </div>
    </a-card>
  </HmContainer>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { App } from 'antdv-next'
import { ArrowLeftOutlined } from '@antdv-next/icons'
import HmContainer from '@/layouts/hmContainer.vue'
import { STATUS_COLOR, STATUS_LABEL, findExperiment } from './data.js'

const route = useRoute()
const router = useRouter()
const { message, modal } = App.useApp()

// 按路由 id 取实验；找不到时兜底展示第一个实验
const experiment = computed(() => findExperiment(route.params.id) || {
  id: route.params.id,
  name: '示例实验',
  segment: '全部用户',
  trafficA: 50,
  status: 'running',
  runDays: 12,
  winner: 'B',
})

const lastUpdated = ref('2026-05-15 10:30')

const metrics = ref([
  { label: '页面曝光 (UV)', valA: '1,240', valB: '1,180', diff: '4.8%', diffUp: false },
  { label: '套餐选择率', valA: '30.6%', valB: '35.6%', diff: '16.3%', diffUp: true },
  { label: '支付转化率', valA: '4.2%', valB: '6.6%', diff: '57.1%', diffUp: true },
  { label: '总收入 (¥)', valA: '¥514', valB: '¥842', diff: '63.8%', diffUp: true },
])

const funnelA = ref([
  { name: '页面曝光', nameShort: '曝光', val: 1240 },
  { name: '选择套餐', nameShort: '选择', val: 380 },
  { name: '点击支付', nameShort: '支付点击', val: 62 },
  { name: '支付成功', nameShort: '支付成功', val: 52 },
])

const funnelB = ref([
  { name: '页面曝光', nameShort: '曝光', val: 1180 },
  { name: '选择套餐', nameShort: '选择', val: 420 },
  { name: '点击支付', nameShort: '支付点击', val: 90 },
  { name: '支付成功', nameShort: '支付成功', val: 78 },
])

const maxFunnel = computed(() => Math.max(funnelA.value[0].val, funnelB.value[0].val))

const calcRate = (funnel) => {
  if (!funnel.length) return '0%'
  return (funnel[funnel.length - 1].val / funnel[0].val * 100).toFixed(1) + '%'
}

const stopExperiment = () => {
  modal.confirm({
    title: '停止实验',
    content: '确定停止该实验？停止后所有用户将看到默认版本。',
    okText: '确定',
    cancelText: '取消',
    onOk: () => {
      experiment.value.status = 'ended'
      message.success('实验已停止')
    },
  })
}

const applyWinner = () => {
  modal.confirm({
    title: '应用胜出变体',
    content: `确定将变体${experiment.value.winner}应用为默认配置？所有用户将立即看到该版本。`,
    okText: '确定',
    cancelText: '取消',
    onOk: () => {
      message.success(`变体${experiment.value.winner}已应用为默认配置`)
    },
  })
}
</script>

<style lang="scss" scoped>
.status-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
  padding: 12px 16px;
  background: #fff;
  border: 1px solid #f0f0f0;
  border-radius: 8px;
}

.status-bar-left { display: flex; align-items: center; gap: 12px; }

.status-meta { font-size: 12px; color: #666; }

.metric-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
  margin-bottom: 16px;
}

.metric-card {
  border-radius: 8px;
}

.metric-label {
  font-size: 12px;
  color: #999;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  margin-bottom: 10px;
}

.metric-row { display: flex; justify-content: space-between; align-items: flex-end; }
.metric-side { text-align: center; flex: 1; }

.metric-val { font-size: 24px; font-weight: 700; }
.val-a { color: #666; }
.val-b { color: #2b7af3; }

.metric-sub { font-size: 11px; color: #999; margin-top: 2px; }

.metric-vs {
  font-size: 14px;
  font-weight: 600;
  color: #999;
  flex-shrink: 0;
  padding: 0 8px;
}

.metric-diff {
  text-align: center;
  margin-top: 8px;
  font-size: 12px;
  font-weight: 600;

  &.up { color: #52c41a; }
  &.down { color: #ff4d4f; }
}

.card-title { font-size: 16px; font-weight: 600; color: #303133; }
.card-header-info { font-size: 12px; color: #666; }

.funnel-row { display: flex; gap: 16px; margin-bottom: 20px; }

.funnel-col {
  flex: 1;
  padding: 16px;
  border-radius: 8px;
  background: #fafafa;

  &.winner {
    background: #e8f3ff;
    border: 2px solid #2b7af3;
  }
}

.funnel-col-title {
  font-size: 14px;
  font-weight: 600;
  margin-bottom: 12px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.dot { width: 10px; height: 10px; border-radius: 50%; display: inline-block; }
.dot-a { background: #666; }
.dot-b { background: #2b7af3; }

.funnel-step {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 0;
  border-bottom: 1px solid #f0f0f0;

  &:last-child { border-bottom: none; }
}

.funnel-step-name { font-size: 13px; color: #606266; }
.funnel-step-val { font-size: 14px; font-weight: 600; color: #303133; }
.funnel-col.winner .funnel-step-val { color: #2b7af3; }

.funnel-rate {
  font-size: 12px;
  color: #666;
  margin-top: 8px;

  strong { color: #303133; }
}
.funnel-col.winner .funnel-rate { color: #2b7af3; }

.bar-chart {
  display: flex;
  justify-content: center;
  gap: 40px;
  align-items: flex-end;
  height: 120px;
  padding: 0 20px;
}

.bar-col {
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  height: 100%;
  justify-content: flex-end;
}

.bar-group { display: flex; gap: 4px; align-items: flex-end; height: 100px; }

.bar { width: 32px; border-radius: 4px 4px 0 0; transition: height 0.3s; }

.bar-a { background: linear-gradient(180deg, #bfbfbf, #8c8c8c); }
.bar-b { background: linear-gradient(180deg, #69b1ff, #1677ff); }

.bar-label { font-size: 11px; color: #666; margin-top: 6px; }

.bar-legend { display: flex; justify-content: center; gap: 20px; margin-top: 8px; }
.legend-dot { display: inline-block; width: 10px; height: 10px; border-radius: 2px; margin-right: 4px; }
.legend-dot-a { background: #666; }
.legend-dot-b { background: #2b7af3; }

.winner-banner {
  background: #f6ffed;
  border: 1px solid #b7eb8f;
  border-radius: 8px;
  padding: 16px 20px;
  display: flex;
  align-items: center;
  gap: 12px;
}

.winner-text {
  font-size: 14px;
  color: #606266;

  strong { color: #52c41a; }
}

.winner-btn { margin-left: auto; }

.text-success { color: #52c41a; }
</style>

<script setup>
// 核心指标 5 卡：订单总量 / GMV / 营收总额 / 退款订单数 / 退款金额
// 金额字段后端单位为"分"(CNY)/"美分"(USD)，展示统一 /100 + 千分位
// 本卡自治：独立请求、独立 loading、失败仅本卡显示重试
import { ref, onMounted } from 'vue'
import { InfoCircleOutlined, ReloadOutlined } from '@antdv-next/icons'
import { fen2yuanK, toThousand } from '@/utils/index.js'
import { getFourGMetrics } from '@/api/data/fourgRevenue'

const metrics = ref(null)
const loading = ref(false)
const error = ref('')

async function load() {
  error.value = ''
  loading.value = true
  try {
    const res = await getFourGMetrics()
    if (res.code === 0) {
      metrics.value = res?.data?.metrics || null
    } else {
      throw new Error(res.msg || res.message || '核心指标获取失败')
    }
  } catch (e) {
    error.value = e.message || '网络请求失败'
  } finally {
    loading.value = false
  }
}

onMounted(load)

const cards = [
  { key: 'orderCount', label: '订单总量', tooltip: '本企业 4G 流量订单总量（不区分退款状态，作废单不计）', color: '#52c41a', render: () => `${toThousand(metrics.value?.orderCount)}笔` },
  { key: 'gmv', label: 'GMV', tooltip: 'GMV = Σ 订单支付金额（退款前），CNY/USD 分币种独立统计不换算', color: '#1890ff', render: () => [`¥ ${fen2yuanK(metrics.value?.gmv?.amountCny)}`, `$ ${fen2yuanK(metrics.value?.gmv?.amountUsd)}`] },
  { key: 'revenue', label: '营收总额', tooltip: '营收 = 有效订单支付金额 − 实际退款金额（order_refund_record 实退汇总）', color: '#722ed1', render: () => [`¥ ${fen2yuanK(metrics.value?.revenue?.amountCny)}`, `$ ${fen2yuanK(metrics.value?.revenue?.amountUsd)}`] },
  { key: 'refundOrderCount', label: '退款订单数', tooltip: '已全额退款 + 已部分退款的订单数', color: '#fa8c16', render: () => `${toThousand(metrics.value?.refundOrderCount)}笔` },
  { key: 'refundAmount', label: '退款金额', tooltip: 'order_refund_record 实际退款金额汇总', color: '#eb2f96', render: () => [`¥ ${fen2yuanK(metrics.value?.refundAmount?.amountCny)}`, `$ ${fen2yuanK(metrics.value?.refundAmount?.amountUsd)}`] }
]
</script>

<template>
  <a-card variant="borderless" class="mc-wrap">
    <template #title>
      <span class="mc-title">核心指标</span>
    </template>
    <a-spin :spinning="loading">
      <template v-if="!error">
        <div class="mc-row">
          <a-card v-for="c in cards" :key="c.key" variant="borderless" class="mc-card">
            <div class="mc-label">
              <span>{{ c.label }}</span>
              <a-tooltip :title="c.tooltip">
                <InfoCircleOutlined class="mc-tip" />
              </a-tooltip>
            </div>
            <template v-if="Array.isArray(c.render())">
              <div v-for="(line, i) in c.render()" :key="i" class="mc-num" :style="{ color: c.color }">{{ line }}</div>
            </template>
            <div v-else class="mc-num" :style="{ color: c.color }">{{ c.render() }}</div>
          </a-card>
        </div>
      </template>
      <div v-else class="mc-error">
        <span class="mc-error-msg">{{ error }}</span>
        <a-button size="small" @click="load"><template #icon><ReloadOutlined /></template>重试</a-button>
      </div>
    </a-spin>
  </a-card>
</template>

<style scoped>
.mc-wrap {
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.02);
  margin-bottom: 16px;
}
.mc-title {
  font-size: 15px;
  font-weight: 600;
  color: #303133;
}
.mc-row {
  display: flex;
  gap: 16px;
  width: 100%;
  min-height: 131px;
}
.mc-card {
  flex: 1;
  min-width: 0;
  border-radius: 12px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.02);
}
.mc-card :deep(.ant-card-body) {
  padding: 20px 16px;
  height: 131px;
  display: flex;
  flex-direction: column;
  justify-content: center;
}
.mc-label {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: #606266;
  margin-bottom: 8px;
}
.mc-tip {
  color: #999;
  font-size: 12px;
  cursor: help;
}
.mc-num {
  font-size: 20px;
  font-weight: 700;
  line-height: 1.5;
}
.mc-error {
  display: flex;
  align-items: center;
  gap: 12px;
  justify-content: center;
  min-height: 131px;
}
.mc-error-msg {
  color: #606266;
  font-size: 13px;
}
</style>

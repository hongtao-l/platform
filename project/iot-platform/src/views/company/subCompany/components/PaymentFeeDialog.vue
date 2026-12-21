<script setup>
import { computed, ref, watch } from 'vue'
import { App } from 'antdv-next'
import { ReloadOutlined } from '@antdv-next/icons'
import { getPlatformMerchantPaymentFee } from '@/api/company/businessConfig.js'
import {
  buildFeePayload,
  countConfiguredFees,
  isFeeConfigured,
  mergeFeeRows,
} from './paymentFeeChannels.js'

const visible = defineModel({ type: Boolean, default: false })
const props = defineProps({
  fees: { type: Array, default: () => [] },
})
const emit = defineEmits(['confirm'])

const { message } = App.useApp()

const rows = ref([])
const loading = ref(false)
const pulling = ref(false)

const configuredCount = computed(() => countConfiguredFees(rows.value))

const columns = [
  { title: '支付方式', dataIndex: 'channelName', key: 'channelName', width: 150 },
  { title: '手续费比例（%）', key: 'feeRate', width: 160, align: 'center' },
  { title: '固定费用 CNY（元）', key: 'fixedFeeCny', width: 170, align: 'center' },
  { title: '固定费用 USD（美元）', key: 'fixedFeeUsd', width: 180, align: 'center' },
  { title: '状态', key: 'status', width: 100, align: 'center' },
]

async function loadAvailableChannels() {
  const res = await getPlatformMerchantPaymentFee()
  if (res.code !== 0) {
    message.error(res.msg || '查询平台商户号失败')
    return []
  }
  return res.data?.list || []
}

// 打开时：已有费率配置直接使用自己的配置；没有配置时才从平台商户号取默认数据
async function loadRows() {
  loading.value = true
  try {
    if (countConfiguredFees(props.fees) > 0) {
      rows.value = mergeFeeRows(props.fees, [])
      return
    }
    const available = await loadAvailableChannels()
    rows.value = mergeFeeRows([], available)
  } finally {
    loading.value = false
  }
}

// 重新从平台商户号带出：用平台商户号默认费率覆盖当前草稿
async function pullFromPlatformMerchant() {
  pulling.value = true
  try {
    const available = await loadAvailableChannels()
    if (available.length) {
      rows.value = mergeFeeRows([], available)
    }
  } finally {
    pulling.value = false
  }
}

watch(visible, (val) => {
  if (val) loadRows()
})

function handleConfirm() {
  emit('confirm', buildFeePayload(rows.value))
  visible.value = false
}
</script>

<template>
  <a-modal v-model:open="visible" title="支付方式手续费" :width="820" destroy-on-hidden class="payment-fee-dialog">
    <a-alert type="info" show-icon :closable="false" class="mb-16">
      <template #title>
        <div class="fee-tip">
          <div>手续费仅在抽取佣金时扣减抽佣基数，不产生独立扣款。</div>
          <div>抽佣基数 = 订单实付金额 − 底价扣减额 − 支付手续费</div>
          <div>手续费 = 订单实付金额 × 手续费比例 + 固定费用（按订单币种取 CNY / USD）</div>
          <div>留空按 0 计算。</div>
        </div>
      </template>
    </a-alert>

    <a-spin :spinning="loading">
      <a-table v-if="rows.length" :data-source="rows" :columns="columns" :pagination="false" bordered size="small"
        row-key="channelId" :scroll="{ y: 360 }">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'channelName'">{{ record.channelName }}</template>
          <template v-else-if="column.key === 'feeRate'">
            <a-input-number v-model:value="record.feeRate" :min="0" :max="100" :precision="2" size="small"
              style="width: 120px" placeholder="未配置" />
            <span class="ml-4 text-12 color-#999">%</span>
          </template>
          <template v-else-if="column.key === 'fixedFeeCny'">
            <a-input-number :value="record.fixedFeeCny / 100" :min="0" :precision="2" size="small" style="width: 130px"
              placeholder="未配置" @update:value="(val) => (record.fixedFeeCny = Math.round((val || 0) * 100))" />
            <span class="ml-4 text-12 color-#999">元</span>
          </template>
          <template v-else-if="column.key === 'fixedFeeUsd'">
            <a-input-number :value="record.fixedFeeUsd / 100" :min="0" :precision="2" size="small" style="width: 130px"
              placeholder="未配置" @update:value="(val) => (record.fixedFeeUsd = Math.round((val || 0) * 100))" />
            <span class="ml-4 text-12 color-#999">美元</span>
          </template>
          <template v-else-if="column.key === 'status'">
            <a-tag :color="isFeeConfigured(record) ? 'success' : 'default'">
              {{ isFeeConfigured(record) ? '已配置' : '未配置' }}
            </a-tag>
          </template>
        </template>
      </a-table>
      <a-empty v-else description="平台商户号暂未配置支付通道" />
    </a-spin>

    <div class="fee-footer">
      <span class="text-13 color-#666">
        已配置 {{ configuredCount }}<template v-if="rows.length">/{{ rows.length }}</template> 个支付方式
      </span>
      <a-button type="link" :loading="pulling" @click="pullFromPlatformMerchant">
        <template #icon>
          <ReloadOutlined />
        </template>重新从平台商户号带出
      </a-button>
    </div>

    <template #footer>
      <a-space size="small">
        <a-button @click="visible = false">取消</a-button>
        <a-button type="primary" @click="handleConfirm">确定</a-button>
      </a-space>
    </template>
  </a-modal>
</template>

<style scoped>
.fee-tip {
  line-height: 22px;
}

.fee-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 12px;
}
</style>

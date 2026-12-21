<script setup>
import { ref, computed, watch } from 'vue'
import { CloseOutlined } from '@antdv-next/icons'
import { getMallOpenDetail } from '@/api/serviceMall.js'
import { fmtUnix } from '@/utils/index.js'

const show = defineModel('show', { default: false })
const props = defineProps({
  openNo: { type: String, default: '' },
})

const loading = ref(false)
const detail = ref(null)

const statusText = { 1: '开通中', 2: '开通成功', 3: '开通失败', 4: '已关闭' }

function formatMoney(value) {
  return ((Number(value) || 0) / 100).toLocaleString('zh-CN', {
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  })
}

const detailItems = computed(() => {
  const d = detail.value
  if (!d) return []
  const symbol = d.currency === 'USD' ? '$' : '¥'
  const items = [
    { label: '开通编号', children: d.openNo, span: 2 },
    { label: '所属企业', children: `${d.companyName || ''}（${d.companyId}）` },
    { label: '服务 SKU', children: `${d.skuName}（${d.skuId}）` },
    { label: '开通方式', children: d.openType === 1 ? '订单开通' : '后台开通' },
    { label: '商城订单号', children: d.orderNo || '—' },
    { label: '开通时长', children: `${d.durationDays} 天` },
    { label: '状态', children: statusText[d.status] || '-' },
    { label: 'License', children: d.license || '—' },
    { label: '设备 ID', children: d.did || '—' },
    {
      label: '平台成本',
      children: d.status === 2 ? `${symbol}${formatMoney(d.platformCost)}` : '—',
    },
    { label: '结算币种', children: d.status === 2 ? (d.currency || '—') : '—' },
    {
      label: '成本承担',
      children: d.costType === 2
        ? '平台承担'
        : (d.status === 2
          ? `本企业（折扣 ${d.discountRate}%，实扣 ¥${formatMoney(d.actualCostCny)}）`
          : '本企业（开通成功后计算折扣与实扣）'),
    },
    { label: '开通时间', children: d.openedAt ? fmtUnix(d.openedAt) : '—' },
  ]
  if (d.status === 3) {
    items.push({ label: '失败原因', children: d.failReason || '—', span: 2 })
  }
  return items
})

async function loadDetail() {
  if (!props.openNo) return
  loading.value = true
  try {
    const res = await getMallOpenDetail(props.openNo)
    if (res.code === 0) detail.value = res.data?.detail || null
  } catch { /* ignore */ } finally {
    loading.value = false
  }
}

watch(show, (val) => {
  if (val) {
    detail.value = null
    loadDetail()
  }
})
</script>

<template>
  <a-drawer v-model:open="show" title="开通详情" :size="640" placement="right"
    :mask="{ closable: false }" destroy-on-hidden>
    <a-spin :spinning="loading">
      <a-descriptions v-if="detail" :column="2" bordered size="small" :items="detailItems" />
      <a-alert type="info" :closable="false" class="mt-16"
        message="结算币种、平台成本、商务折扣与企业实扣在开通成功后产生并落账（开通中、开通失败均为空，失败不扣费），均为开通时的快照，不随后续商务配置变更而变。" />
    </a-spin>

    <template #footer>
      <a-button @click="show = false"><template #icon><CloseOutlined /></template>关闭</a-button>
    </template>
  </a-drawer>
</template>

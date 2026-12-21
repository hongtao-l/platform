<script setup>
import { ref, watch, computed, h } from 'vue'
import { App, Tag, Button } from 'antdv-next'
import { CopyOutlined, LinkOutlined } from '@antdv-next/icons'
import { getDirectTopupDetail } from '@/api/finance/directTopup.js'
import { fmtUnix } from '@/utils/index.js'

const { message } = App.useApp()

const props = defineProps({
  recordId: { type: String, default: '' },
})

const visible = defineModel('open', { type: Boolean, default: false })

const loading = ref(false)
const detail = ref(null)

watch(visible, async (val) => {
  if (val && props.recordId) {
    await fetchDetail()
  }
})

async function fetchDetail() {
  loading.value = true
  try {
    const res = await getDirectTopupDetail({ recordId: props.recordId })
    if (res.code === 0) {
      detail.value = res.data
    }
  } catch (e) {
    console.error(e)
  } finally {
    loading.value = false
  }
}

async function copyRecordId() {
  try {
    await navigator.clipboard.writeText(detail.value?.recordId || '')
    message.success('已复制')
  } catch {
    message.error('复制失败')
  }
}

function formatAmount(cents) {
  return ((Number(cents) || 0) / 100).toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

const basicItems = computed(() => {
  const d = detail.value
  if (!d) return []
  return [
    {
      key: 'recordId', label: '记录ID',
      content: () => h('div', null, [
        h('span', { class: 'mr-8' }, d.recordId),
        h(Button, { type: 'link', size: 'small', icon: h(CopyOutlined), onClick: copyRecordId }),
      ]),
    },
    {
      key: 'operateType', label: '操作类型',
      content: () => h(Tag, { color: d.operateType === 1 ? 'success' : 'warning' },
        () => d.operateType === 1 ? '授权直充' : '授权退款'),
    },
    { key: 'createdAt', label: '操作时间', content: fmtUnix(d.createdAt) },
    { key: 'operator', label: '操作人', content: d.operator },
    {
      key: 'status', label: '状态',
      content: () => h('span', { style: { color: d.operateType === 1 ? '#67c23a' : '#f56c6c' } },
        d.operateType === 1 ? '已充值' : '已退款'),
    },
  ]
})

const operateItems = computed(() => {
  const d = detail.value
  if (!d) return []
  return [
    {
      key: 'company', label: '所属企业',
      content: () => h('div', null, [
        h('div', null, d.companyName),
        h('div', { class: 'text-12 color-#999' }, `ID: ${d.companyId}`),
      ]),
    },
    {
      key: 'product', label: '目标产品',
      content: () => h('div', null, [
        h('div', null, d.productName),
        h('div', { class: 'text-12 color-#999' }, `ID: ${d.productId}`),
      ]),
    },
    {
      key: 'quantity', label: '授权数量',
      content: () => h('span', { style: { color: d.operateType === 1 ? '#67c23a' : '#f56c6c' } },
        `${d.operateType === 1 ? '+' : '-'}${d.quantity}`),
    },
    {
      key: 'amount', label: '本次金额',
      content: () => `¥${formatAmount(d.amount)}`,
    },
  ]
})

const voucherItems = computed(() => {
  const d = detail.value
  if (!d) return []
  return [
    {
      key: 'credential', label: '凭证',
      content: () => d.credentialUrl
        ? h(Button, { type: 'link', size: 'small', class: 'p-0', icon: h(LinkOutlined), href: d.credentialUrl, target: '_blank' }, () => d.credentialName || '查看凭证')
        : h('span', null, '-'),
    },
    { key: 'remark', label: '备注', content: d.remark || '-' },
  ]
})
</script>

<template>
  <a-drawer v-model:open="visible" title="操作详情" :size="520" destroy-on-hidden>
    <a-spin :spinning="loading">
      <template v-if="detail">
        <!-- 基本信息 -->
        <div class="text-14 font-600 color-#303133 mb-12">基本信息</div>
        <a-descriptions :column="1" bordered class="mb-20" :items="basicItems" />

        <!-- 操作信息 -->
        <div class="text-14 font-600 color-#303133 mb-12">操作信息</div>
        <a-descriptions :column="1" bordered class="mb-20" :items="operateItems" />

        <!-- 凭证与备注 -->
        <div class="text-14 font-600 color-#303133 mb-12">凭证与备注</div>
        <a-descriptions :column="1" bordered :items="voucherItems" />
      </template>
    </a-spin>
  </a-drawer>
</template>

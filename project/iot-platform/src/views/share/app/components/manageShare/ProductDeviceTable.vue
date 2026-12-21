<template>
  <a-descriptions :items="summaryItems" :column="2" bordered class="mb-24">
    <template #extra>
      <a-spin v-if="loading" size="small" />
    </template>
  </a-descriptions>

  <!-- 设备分类表格 -->
  <div class="mb-24">
    <div class="text-14 color-#666 mb-8">
      共 <strong class="color-#303133">{{ productList.length }}</strong> 款产品，<strong class="color-#303133">{{ totalDeviceCount }}</strong> 台设备
    </div>
    <a-table :data-source="productList" :columns="columns" :pagination="{ pageSize: 5, showSizeChanger: false, showTotal: (t) => `共 ${t} 条` }" bordered size="small"
      :row-key="(record) => record.productId">
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'product'">
          <div class="font-600">{{ record.productName || '—' }}</div>
          <div class="text-12 color-#999">{{ record.productId || '' }}</div>
        </template>
        <template v-else-if="column.key === 'licenseCount'">
          <a-button type="link" size="small" @click="$emit('viewDevice', record)">
            <template #icon><EyeOutlined /></template>{{ record.licenseCount ?? 0 }} 台
          </a-button>
        </template>
      </template>
    </a-table>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { AppstoreOutlined, EyeOutlined } from '@antdv-next/icons'

const props = defineProps({
  data: { type: Object, default: () => ({}) },
  loading: { type: Boolean, default: false },
  multiProduct: { type: Boolean, default: false },
})

defineEmits(['viewDevice'])

const columns = [
  { key: 'product', title: '产品信息', width: 260 },
  { key: 'licenseCount', title: 'License数量', width: 120, align: 'center' },
]

const sourceCompanyName = computed(() => {
  if (!props.data) return ''
  return props.data.deviceSource === 1
    ? (props.data.fromCompanyName || '')
    : (props.data.cooperationCompanyName || '')
})

const sourceCompanyId = computed(() => {
  if (!props.data) return ''
  return props.data.deviceSource === 1
    ? (props.data.fromCompanyId || '')
    : (props.data.cooperationCompanyId || '')
})

const appCount = computed(() => {
  if (!props.data.app) return 0
  try {
    const arr = JSON.parse(props.data.app)
    return Array.isArray(arr) ? arr.length : 0
  } catch {
    return 0
  }
})

const productList = computed(() => {
  return props.data?.productDeviceList || []
})

const totalDeviceCount = computed(() => {
  return productList.value.reduce((sum, p) => sum + (p.licenseCount || 0), 0)
})

// ── descriptions :items 数组（skill 推荐写法） ──
const summaryItems = computed(() => {
  const items = []
  if (!props.multiProduct) {
    items.push({ key: 'serialNumber', label: '分润批次', content: props.data?.serialNumber || '—' })
  }
  items.push(
    {
      key: 'deviceSource',
      label: '设备来源',
      content: props.data?.deviceSource != null
        ? `${props.data.deviceSource === 1 ? '自有设备' : '合作设备'} · ${sourceCompanyName.value || '—'}${sourceCompanyId.value ? `（${sourceCompanyId.value}）` : ''}`
        : '—',
    },
    { key: 'app', label: '分润应用', content: `${appCount.value} 个` },
    { key: 'scope', label: '选择设备方式', content: '指定设备分润' },
  )
  return items
})
</script>

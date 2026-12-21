<template>
  <a-descriptions :items="summaryItems" :column="2" bordered class="mb-24">
    <template #extra>
      <a-spin v-if="loading" size="small" />
    </template>
    <template #contentRender="{ item }">
      <template v-if="item.key === 'shareRate'">
        <!-- 仅默认比例 -->
        <template v-if="!data?.serviceRates?.length">
          <span class="font-600 color-#409eff">默认 {{ data?.shareRate != null ? `${data.shareRate}%` : '—' }}</span>
        </template>
        <!-- 默认 + ≤2 分类 -->
        <template v-else-if="data.serviceRates.length <= 2">
          <div class="font-600 color-#409eff">默认 {{ data?.shareRate != null ? `${data.shareRate}%` : '—' }}</div>
          <div v-for="sr in data.serviceRates" :key="sr.catId" class="text-12 color-#999 mt-4">
            {{ sr.catName }} {{ sr.rate != null ? `${sr.rate}%` : `${data.shareRate}%` }}
          </div>
        </template>
        <!-- 默认 + >2 分类 -->
        <template v-else>
          <div class="font-600 color-#409eff">默认 {{ data?.shareRate != null ? `${data.shareRate}%` : '—' }}</div>
          <div class="text-12 color-#999 mt-4 flex items-center">
            {{ data.serviceRates.length }} 个分类已单独配置
            <a-tooltip placement="top">
              <template #title>
                <div v-for="sr in data.serviceRates" :key="sr.catId" style="line-height: 1.6">
                  {{ sr.catName }}: {{ sr.rate != null ? `${sr.rate}%` : `${data.shareRate}%` }}
                </div>
              </template>
              <QuestionCircleOutlined class="cursor-pointer ml-2" />
            </a-tooltip>
          </div>
        </template>
      </template>
    </template>
  </a-descriptions>
</template>

<script setup>
import { computed } from 'vue'
import { AppstoreOutlined, QuestionCircleOutlined } from '@antdv-next/icons'

const props = defineProps({
  data: { type: Object, default: () => ({}) },
  loading: { type: Boolean, default: false },
})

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

const scopeLabel = computed(() => {
  if (!props.data) return '—'
  if (props.data.deviceScope === 1) return '按生产分润'
  if (props.data.deviceScope === 2) return '指定设备分润'
  return '—'
})

const showShareRate = computed(() => {
  return props.data?.level != null && props.data.level !== 0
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

// ── descriptions :items 数组（skill 推荐写法） ──
const summaryItems = computed(() => {
  const items = [
    { key: 'serialNumber', label: '分润批次', content: props.data?.serialNumber || '—' },
    {
      key: 'deviceSource',
      label: '设备来源',
      content: props.data?.deviceSource != null
        ? `${props.data.deviceSource === 1 ? '自有设备' : '合作设备'} · ${sourceCompanyName.value || '—'}${sourceCompanyId.value ? `（${sourceCompanyId.value}）` : ''}`
        : '—',
    },
    { key: 'app', label: '分润应用', content: `${appCount.value} 个` },
    { key: 'product', label: '产品信息', content: props.data?.productName || '—' },
    {
      key: 'scope',
      label: '选择设备方式',
      content: `${scopeLabel.value}${props.data?.produceOrderName ? ` ${props.data.produceOrderName}` : ''}`,
    },
    { key: 'deviceCount', label: '分润设备数', content: props.data?.deviceCount != null ? `${props.data.deviceCount} 台` : '—' },
  ]
  if (showShareRate.value) {
    items.push({ key: 'shareRate', label: '分润比例', span: 2 })
  }
  return items
})
</script>

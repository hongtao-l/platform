<template>
  <a-drawer v-model:open="visible" title="版本详情" :size="520" :mask="{ closable: false }" destroy-on-hidden>
    <a-descriptions bordered :column="1" size="middle" :items="detailItems">
      <template #contentRender="{ item }">
        <template v-if="item.key === 'status'">
          <span class="status-dot" :style="{ background: statusMap[data.status]?.color || '#909399' }"></span>
          {{ statusMap[data.status]?.label || '未知' }}
        </template>
        <template v-else-if="item.key === 'rejectReason'">
          <span style="color: #f56c6c;">{{ data.rejectReason }}</span>
        </template>
        <template v-else-if="item.key === 'appId'">
          {{ data.appId || '—' }}
          <CopyOutlined v-if="data.appId" class="copy-icon" @click="handleCopy(data.appId)" />
        </template>
        <template v-else-if="item.key === 'paymentAccounts'">
          <template v-if="data.paymentAccounts?.length">
            <div v-for="acc in data.paymentAccounts" :key="acc.merchantNo">
              {{ getPaymentChannelText(acc.paymentChannel) }}：{{ acc.merchantName || acc.merchantNo }}
            </div>
          </template>
          <template v-else>—</template>
        </template>
        <template v-else>{{ item.content }}</template>
      </template>
    </a-descriptions>
  </a-drawer>
</template>

<script setup>
import { computed } from 'vue'
import { App } from 'antdv-next'
import { CopyOutlined } from '@antdv-next/icons'
import { useClipboard } from '@vueuse/core'
import dayjs from 'dayjs'
import { channelKV, platformTypeKV, Ragionkv } from '../merchant/enmu'

const { message } = App.useApp()
const { copy: clipboardCopy } = useClipboard()

const props = defineProps({
  data: { type: Object, default: () => ({}) },
})

const visible = defineModel({ type: Boolean, default: false })

const statusMap = {
  1: { label: '待提交', color: '#909399' },
  2: { label: '审核中', color: '#e6a23c' },
  3: { label: '审核通过', color: '#67c23a' },
  4: { label: '已驳回', color: '#f56c6c' },
}

const getPlatformTypeText = (type) => {
  return platformTypeKV[type] || '未知'
}

const getRegionText = (region) => {
  return Ragionkv[region] || '未知'
}

const getPaymentChannelText = (channel) => {
  return channelKV[channel] || '未知'
}

const formatTime = (time) => {
  return time ? dayjs(time * 1000).format('YYYY-MM-DD HH:mm:ss') : '—'
}

const handleCopy = async (text) => {
  clipboardCopy(text)
  message.success('已复制')
}

const detailItems = computed(() => {
  const data = props.data
  const items = [
    { key: 'status', label: '当前状态', content: '' },
  ]
  if (data.status === 4 && data.rejectReason) {
    items.push({ key: 'rejectReason', label: '驳回原因', content: data.rejectReason })
  }
  items.push(
    { key: 'platformType', label: '系统平台', content: getPlatformTypeText(data.platformType) },
    { key: 'region', label: '上架区域', content: getRegionText(data.region) },
    { key: 'appId', label: 'AppID', content: data.appId || '—' },
    { key: 'packageName', label: '应用包名', content: data.packageName || '待补充' },
    { key: 'paymentAccounts', label: '收款商户号', content: '' },
    { key: 'createdAt', label: '创建时间', content: formatTime(data.createdAt) },
    { key: 'auditTime', label: '审核时间', content: formatTime(data.auditTime) },
    { key: 'auditUser', label: '审核人员', content: data.auditUser || '—' },
  )
  return items
})
</script>

<style scoped>
.status-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  margin-right: 6px;
}

.copy-icon {
  color: #1677ff;
  cursor: pointer;
  margin-left: 6px;
  font-size: 14px;
}

.copy-icon:hover {
  color: #4096ff;
}
</style>

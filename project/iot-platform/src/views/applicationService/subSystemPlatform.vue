<template>
  <div class="expand-container">
    <a-spin :spinning="loading">
      <a-table :data-source="platformList" :columns="columns" bordered :pagination="false" row-key="id"
        :scroll="{ x: 1700 }">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'platformType'">{{ getPlatformTypeText(record.platformType) }}</template>
          <template v-else-if="column.key === 'region'">{{ getRegionText(record.region) }}</template>
          <template v-else-if="column.key === 'operationMode'">
            <a-tag v-if="record.operationMode === 1" color="success">企业自运营</a-tag>
            <a-tag v-else-if="record.operationMode === 2" color="warning">平台代运营</a-tag>
            <span v-else class="text-gray-400">未设置</span>
          </template>
          <template v-else-if="column.key === 'appId'">
            <span style="font-family: monospace;">{{ record.appId || '--' }}</span>
          </template>
          <template v-else-if="column.key === 'packageName'">
            <span v-if="record.packageName">{{ record.packageName }}</span>
            <span v-else class="text-gray-400">待补充</span>
          </template>
          <template v-else-if="column.key === 'status'">
            <div>
              <a-tag :color="statusMap[record.status]?.color || 'default'">
                {{ statusMap[record.status]?.label || '未知' }}
              </a-tag>
              <div v-if="record.status === 4 && record.rejectReason"
                class="text-12 text-gray-400 mt-4" style="line-height: 1.4;">
                原因：{{ record.rejectReason }}
              </div>
            </div>
          </template>
          <template v-else-if="column.key === 'createdAt'">{{ formatTime(record.createdAt) }}</template>
          <template v-else-if="column.key === 'action'">
            <a-space :size="8">
              <a-button type="link" size="small" class="p-0" @click="handlePaymentConfig(record)"><template #icon><SettingOutlined /></template>配置支付</a-button>
              <a-button type="link" size="small" class="p-0" @click="handleDetail(record)"><template #icon><EyeOutlined /></template>详情</a-button>
              <a-popconfirm v-if="record.status === 1 || record.status === 4"
                :title="`确认提交【${getPlatformTypeText(record.platformType)}】平台到审核吗？`" @confirm="handleSubmit(record)">
                <a-button type="link" size="small" class="p-0"><template #icon><AuditOutlined /></template>提交审核</a-button>
              </a-popconfirm>
              <a-popconfirm v-if="record.status !== 2"
                :title="`你正在删除【${getPlatformTypeText(record.platformType)}】平台的版本，确认继续吗？`"
                @confirm="handleDelete(record)">
                <a-button type="link" size="small" class="p-0" danger><template #icon><DeleteOutlined /></template>删除</a-button>
              </a-popconfirm>
            </a-space>
          </template>
        </template>
      </a-table>
    </a-spin>
  </div>

  <PlatformDetail v-model="detailVisible" :data="detailData" />
  <PaymentConfigDialog v-model="paymentConfigVisible" :platform-id="paymentConfigPlatformId" @success="fetchList" />
</template>

<script setup>
import { AuditOutlined, DeleteOutlined, EyeOutlined, SettingOutlined } from '@antdv-next/icons'
import { ref, watch } from 'vue'
import { App } from 'antdv-next'
import { getSystemPlatformListGet, deleteSystemPlatform, submitSystemPlatform } from '@/api/app/index'
import dayjs from 'dayjs'
import PlatformDetail from './components/PlatformDetail.vue'
import PaymentConfigDialog from './components/PaymentConfigDialog.vue'
import { platformTypeKV, Ragionkv } from './merchant/enmu.js'

const { message } = App.useApp()

const props = defineProps({
  appCode: { type: [String, Number], required: true },
  queryParams: { type: Object, default: () => ({}) },
})

const emit = defineEmits(['refresh'])

const platformList = ref([])
const loading = ref(false)

const statusMap = {
  1: { label: '待提交', color: 'default' },
  2: { label: '审核中', color: 'warning' },
  3: { label: '已生效', color: 'success' },
  4: { label: '已驳回', color: 'error' },
}

const columns = [
  { key: 'platformType', title: '系统平台', width: 140 },
  { key: 'region', title: '上架区域', width: 120 },
  { key: 'operationMode', title: '运营方式', width: 120 },
  { key: 'appId', title: 'AppID', dataIndex: 'appId', width: 240 },
  { key: 'packageName', title: '应用包名', dataIndex: 'packageName', width: 220 },
  { key: 'status', title: '状态', width: 160 },
  { key: 'createdAt', title: '申请时间', dataIndex: 'createdAt', width: 180 },
  { key: 'action', title: '操作', width: 260, fixed: 'right' },
]

const getPlatformTypeText = (type) => {
  return platformTypeKV[type] || '未知'
}

const getRegionText = (region) => {
  return Ragionkv[region] || '未知'
}

const formatTime = (time) => {
  return time ? dayjs(time * 1000).format('YYYY-MM-DD HH:mm:ss') : '—'
}

const fetchList = async () => {
  if (!props.appCode) return
  loading.value = true
  try {
    const res = await getSystemPlatformListGet(props.appCode, props.queryParams)
    if (res?.code === 0) {
      platformList.value = res.data || []
    }
  } catch (error) {
    console.error('获取平台列表失败:', error)
  } finally {
    loading.value = false
  }
}

// 详情
const detailVisible = ref(false)
const detailData = ref({})

const handleDetail = (row) => {
  detailData.value = row
  detailVisible.value = true
}

// 提交审核
const handleSubmit = async (row) => {
  try {
    const res = await submitSystemPlatform(row.id)
    if (res.code === 0) {
      message.success('提交成功')
      fetchList()
      emit('refresh')
    }
  } catch (error) {
    console.error('提交审核失败:', error)
    message.error('提交审核失败')
  }
}

// 配置支付
const paymentConfigVisible = ref(false)
const paymentConfigPlatformId = ref('')

const handlePaymentConfig = (row) => {
  paymentConfigPlatformId.value = row.id
  paymentConfigVisible.value = true
}

// 删除
const handleDelete = async (row) => {
  try {
    const res = await deleteSystemPlatform(row.id)
    if (res.code === 0) {
      message.success('删除成功')
      fetchList()
      emit('refresh')
    }
  } catch (error) {
    console.error('删除失败:', error)
    message.error('删除失败')
  }
}

defineExpose({ fetchList })

watch(() => props.appCode, () => {
  fetchList()
}, { immediate: true })

watch(() => props.queryParams, () => {
  fetchList()
}, { deep: true })
</script>

<style scoped>
.expand-container {
  padding: 12px 20px;
}
</style>

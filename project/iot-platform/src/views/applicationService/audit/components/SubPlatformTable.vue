<template>
    <div class="expand-container">
        <a-table :data-source="platformList" :columns="columns" bordered :pagination="false" row-key="id"
            :loading="loading" :scroll="{ x: 1600 }">
            <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'platformType'">{{ getPlatformTypeText(record.platformType) }}</template>
                <template v-else-if="column.key === 'appId'">
                    <span style="font-family: monospace;">{{ record.appId || '—' }}</span>
                </template>
                <template v-else-if="column.key === 'packageName'">
                    <span v-if="record.packageName">{{ record.packageName }}</span>
                    <span v-else class="text-gray-400">待补充</span>
                </template>
                <template v-else-if="column.key === 'paymentAccounts'">
                    <template v-if="record.paymentAccounts?.length">
                        <a-tag v-for="acc in record.paymentAccounts" :key="acc.merchantNo" class="mr-4">
                            {{ getPaymentChannelText(acc.paymentChannel) }}
                        </a-tag>
                    </template>
                    <span v-else>—</span>
                </template>
                <template v-else-if="column.key === 'region'">{{ getRegionText(record.region) }}</template>
                <template v-else-if="column.key === 'auditInfo'">
                    <div class="text-12">
                        <div>审核人：{{ record.auditUser || '—' }}</div>
                        <div>时间：{{ record.auditTime ? formatTime(record.auditTime) : '—' }}</div>
                    </div>
                </template>
                <template v-else-if="column.key === 'operationMode'">
                    <div class="flex items-center gap-8">
                        <a-tag v-if="record.operationMode === 1" color="success">企业自运营</a-tag>
                        <a-tag v-else-if="record.operationMode === 2" color="warning">平台代运营</a-tag>
                        <span v-else>—</span>
                        <a-button v-if="record.status === 3" type="link" size="small" class="p-0"
                            @click.stop="openModeEdit(record)"><template #icon><EditOutlined /></template>编辑</a-button>
                    </div>
                </template>
                <template v-else-if="column.key === 'status'">
                    <a-tag :color="statusMap[record.status]?.color || 'default'">
                        {{ statusMap[record.status]?.label || '未知' }}
                    </a-tag>
                    <div v-if="record.status === 4 && record.rejectReason"
                        class="text-12 text-gray-400 mt-4" style="line-height: 1.4;">
                        原因：{{ record.rejectReason }}
                    </div>
                </template>
                <template v-else-if="column.key === 'action'">
                    <a-space :size="8" wrap>
                        <a-button type="link" size="small" class="p-0" @click="handlePaymentConfig(record)"><template #icon><SettingOutlined /></template>配置支付</a-button>
                        <a-button type="link" size="small" class="p-0" @click="handleDetail(record)"><template #icon><EyeOutlined /></template>详情</a-button>
                        <a-button type="link" size="small" class="p-0" v-if="record.status === 2" @click="handleAudit(record)"><template #icon><AuditOutlined /></template>审核</a-button>
                    </a-space>
                </template>
            </template>
        </a-table>
    </div>

    <PlatformDetail v-model="detailVisible" :data="detailData" />
    <AuditDrawer v-model="auditVisible" :data="auditData" @success="fetchList" />

    <OperationModeEditDialog v-model="modeEditVisible" :data="modeEditData" @success="fetchList" />
    <PaymentConfigDialog v-model="paymentConfigVisible" :platform-id="paymentConfigPlatformId" @success="fetchList" />
</template>

<script setup>
import { AuditOutlined, EditOutlined, EyeOutlined, SettingOutlined } from '@antdv-next/icons'
import { ref, watch } from 'vue'
import { getSystemPlatformListGet } from '@/api/app/index'
import dayjs from 'dayjs'
import PlatformDetail from '../../components/PlatformDetail.vue'
import AuditDrawer from '../auditDrawer.vue'
import OperationModeEditDialog from './OperationModeEditDialog.vue'
import PaymentConfigDialog from '../../components/PaymentConfigDialog.vue'
import { channelKV, platformTypeKV, Ragionkv } from '../../merchant/enmu'

const props = defineProps({
    appCode: { type: [String, Number], required: true },
    appName: { type: String, default: '' },
    queryParams: { type: Object, default: () => ({}) },
})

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
    { key: 'appId', title: 'AppID', dataIndex: 'appId', width: 240 },
    { key: 'packageName', title: '应用包名', dataIndex: 'packageName', width: 220 },
    { key: 'paymentAccounts', title: '收款通道', width: 200 },
    { key: 'region', title: '上架区域', width: 100 },
    { key: 'auditInfo', title: '审核信息', width: 180 },
    { key: 'operationMode', title: '运营方式', width: 200 },
    { key: 'status', title: '状态', width: 120 },
    { key: 'action', title: '操作', width: 200, fixed: 'right' },
]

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

// 配置支付
const paymentConfigVisible = ref(false)
const paymentConfigPlatformId = ref('')

const handlePaymentConfig = (row) => {
    paymentConfigPlatformId.value = row.id
    paymentConfigVisible.value = true
}

// 审核
const auditVisible = ref(false)
const auditData = ref({})
const handleAudit = (row) => {
    auditData.value = row
    auditVisible.value = true
}

const modeEditVisible = ref(false)
const modeEditData = ref({})

const openModeEdit = (row) => {
    modeEditData.value = { ...row }
    modeEditVisible.value = true
}

defineExpose({ fetchList })

watch(() => props.appCode, () => fetchList(), { immediate: true })
watch(() => props.queryParams, () => fetchList(), { deep: true })
</script>

<style scoped>
.expand-container {
    padding: 12px 20px;
}
</style>

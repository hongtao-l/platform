<template>
    <a-drawer v-model:open="visible" title="平台配置审核" :size="520" :mask="{ closable: false }" destroy-on-hidden>
        <!-- 基本信息 -->
        <div class="section-header">
            <InfoCircleFilled class="section-icon" />
            <span>基本信息</span>
        </div>
        <div class="info-grid">
            <div class="info-cell">
                <span class="info-label">应用名称</span>
                <span class="info-value">{{ data.appName || '—' }}</span>
            </div>
            <div class="info-cell">
                <span class="info-label">系统平台</span>
                <span class="info-value">{{ getPlatformTypeText(data.platformType) }}</span>
            </div>
            <div class="info-cell">
                <span class="info-label">AppID</span>
                <span class="info-value" style="font-family: monospace;">{{ data.appId || '—' }}</span>
            </div>
            <div class="info-cell">
                <span class="info-label">应用包名</span>
                <span class="info-value">{{ data.packageName || '待补充' }}</span>
            </div>
            <div class="info-cell">
                <span class="info-label">上架区域</span>
                <span class="info-value">{{ getRegionText(data.region) }}</span>
            </div>
            <div class="info-cell">
                <span class="info-label">创建时间</span>
                <span class="info-value">{{ formatTime(data.createdAt) }}</span>
            </div>
        </div>

        <!-- 支付配置 -->
        <div class="section-header mt-24">
            <WalletOutlined class="section-icon" />
            <span>支付配置</span>
        </div>
        <div class="info-grid">
            <div class="info-cell">
                <span class="info-label">收款方式</span>
                <span class="info-value">{{ getPaymentMethodText(data.paymentMethod) }}</span>
            </div>
            <div class="info-cell full-width">
                <span class="info-label">收款通道</span>
                <span class="info-value">
                    <template v-if="data.paymentAccounts?.length">
                        <a-tag v-for="acc in data.paymentAccounts" :key="acc.merchantNo" class="mr-4">
                            {{ getPaymentChannelText(acc.paymentChannel) }}
                        </a-tag>
                    </template>
                    <span v-else>—</span>
                </span>
            </div>
        </div>

        <!-- 审核处理 -->
        <div class="section-header mt-24">
            <EditOutlined class="section-icon" />
            <span>审核处理</span>
        </div>
        <div class="audit-section">
            <div class="audit-field">
                <span class="audit-label">审核结果</span>
                <div class="audit-btn-group">
                    <button type="button" class="audit-btn" :class="{ active: auditForm.result === 3, pass: auditForm.result === 3 }" @click="auditForm.result = 3">通过</button>
                    <button type="button" class="audit-btn" :class="{ active: auditForm.result === 4, reject: auditForm.result === 4 }" @click="auditForm.result = 4">驳回</button>
                </div>
            </div>
            <div class="audit-field" v-if="auditForm.result === 3">
                <span class="audit-label">运营方式</span>
                <a-radio-group v-model:value="auditForm.operationMode" :options="operationModeOptions" />
            </div>
            <div class="audit-field">
                <span class="audit-label">审核备注</span>
                <a-textarea v-model:value="auditForm.remark" :rows="3" placeholder="请输入审核备注" />
            </div>
        </div>

        <template #footer>
            <a-button @click="visible = false"><template #icon><CloseOutlined /></template>取消</a-button>
            <a-button type="primary" :loading="submitting" @click="handleSubmit"><template #icon><CheckOutlined /></template>确定</a-button>
        </template>
    </a-drawer>
</template>

<script setup>
import { ref, watch } from 'vue'
import { App } from 'antdv-next'
import { InfoCircleFilled, WalletOutlined, EditOutlined, CheckOutlined, CloseOutlined } from '@antdv-next/icons'
import { auditSystemPlatform } from '@/api/app/index'
import dayjs from 'dayjs'
import { channelKV, platformTypeKV, Ragionkv } from '../merchant/enmu'

const { message } = App.useApp()

const props = defineProps({
    data: { type: Object, default: () => ({}) },
})

const emit = defineEmits(['success'])
const visible = defineModel({ type: Boolean, default: false })
const submitting = ref(false)

const auditForm = ref({
    result: 3,
    remark: '',
    operationMode: 1,
})

const operationModeOptions = [
    { label: '企业自运营', value: 1 },
    { label: '平台代运营', value: 2 },
]

watch(visible, (val) => {
    if (val) {
        auditForm.value = { result: 3, remark: '', operationMode: 1 }
    }
})

const getPlatformTypeText = (type) => {
    return platformTypeKV[type] || '未知'
}

const getRegionText = (region) => {
    return Ragionkv[region] || '未知'
}

const getPaymentMethodText = (method) => {
    const map = { 1: '企业自收款', 2: '平台代收款' }
    return map[method] || '未知'
}

const getPaymentChannelText = (channel) => {
    return channelKV[channel] || '未知'
}

const formatTime = (time) => {
    return time ? dayjs(time * 1000).format('YYYY-MM-DD HH:mm:ss') : '—'
}

const handleSubmit = async () => {
    if (auditForm.value.result === 4 && !auditForm.value.remark?.trim()) {
        message.warning('请输入审核备注')
        return
    }
    submitting.value = true
    try {
        const res = await auditSystemPlatform({
            id: props.data.id,
            status: auditForm.value.result,
            operationMode: auditForm.value.result === 3 ? auditForm.value.operationMode : undefined,
            rejectReason: auditForm.value.remark || undefined,
        })
        if (res?.code === 0) {
            message.success('审核成功')
            visible.value = false
            emit('success')
        }
    } catch (error) {
        console.error('审核失败:', error)
        message.error('审核失败')
    } finally {
        submitting.value = false
    }
}
</script>

<style scoped>
.section-header {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 15px;
    font-weight: 600;
    color: #303133;
    margin-bottom: 14px;
}
.section-icon {
    color: #409eff;
    font-size: 18px;
}

.info-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0;
}
.info-cell {
    display: flex;
    flex-direction: column;
    padding: 10px 0;
}
.info-cell.full-width {
    grid-column: 1 / -1;
}
.info-label {
    font-size: 12px;
    color: #909399;
    margin-bottom: 4px;
}
.info-value {
    font-size: 14px;
    color: #303133;
}

.audit-section {
    display: flex;
    flex-direction: column;
    gap: 16px;
}
.audit-field {
    display: flex;
    flex-direction: column;
    gap: 8px;
}
.audit-label {
    font-size: 14px;
    color: #606266;
    font-weight: 500;
}
.audit-btn-group {
    display: flex;
    gap: 0;
    border: 1px solid #dcdfe6;
    border-radius: 6px;
    overflow: hidden;
    width: fit-content;
}
.audit-btn {
    padding: 8px 28px;
    font-size: 14px;
    border: none;
    background: #fff;
    color: #606266;
    cursor: pointer;
    transition: all 0.2s;
    outline: none;
}
.audit-btn + .audit-btn {
    border-left: 1px solid #dcdfe6;
}
.audit-btn:hover {
    color: #409eff;
    background: #ecf5ff;
}
.audit-btn.active.pass {
    background: #67c23a;
    color: #fff;
}
.audit-btn.active.reject {
    background: #f56c6c;
    color: #fff;
}
</style>

<script setup>
import { ref, inject, watchEffect, computed } from 'vue'

const productDevelopCtx = inject('productDevelop', {})
const { disabled: ctxDisabled, getProductDevelopConfigAPI } = productDevelopCtx
const isDisabled = computed(() => ctxDisabled?.value ?? false)

const props = defineProps({
    productId: { type: String, default: '' },
    productInfo: { type: Object, default: () => ({}) }
})

const humanMotionAiIotType = Number(import.meta.env.VITE_HUMAN_MOTION_AIIOTTYPE || '1000')

// 从接口动态加载服务列表
const serviceData = ref([])
const aiIoTTypeSwitch = ref(0)
const hasTemplate = ref(false)

import { getAlgorithmList } from '@/api/productManage/product'

async function initServiceList() {
    const result = await getAlgorithmList()
    if (result.code !== 0 || !Array.isArray(result.data)) return
    const matched = result.data.find(item => item.id === humanMotionAiIotType)
    if (!matched) return
    hasTemplate.value = true
    serviceData.value = (matched.serviceList || []).map(s => ({
        serviceId: String(s.serviceId),
        serviceName: s.serviceName,
        description: s.descr || '',
        support: 0,
    }))
}

async function loadConfig() {
    try {
        const res = await getProductDevelopConfigAPI(6)
        if (res.code !== 0 || !res.data?.configJson) return
        const parsed = JSON.parse(res.data.configJson)
        const algoList = parsed?.AlgorithmInfo?.AlgorithmList || []
        const algo = algoList.find(a => a.AlgorithmType === humanMotionAiIotType)
        if (algo) {
            aiIoTTypeSwitch.value = algo.AIIoTTypeSwitch ?? 0
            if (algo.ServiceIDs?.length) {
                serviceData.value.forEach(item => {
                    const svc = algo.ServiceIDs.find(s => String(s.ServiceID) === item.serviceId)
                    if (svc) item.support = Number(svc.ServiceSwitch) || 0
                })
            }
        }
    } catch { /* ignore */ }
}

// 主开关联动子服务
function onMainSwitchChange(val) {
    aiIoTTypeSwitch.value = val
    serviceData.value.forEach(s => { s.support = val })
}

// 子开关变化联动主开关
// antdv a-switch 的 @change 先于 update:checked 触发，此时该项 support 仍是旧值，
// 需用回调参数 checked（新值）计算，否则关掉最后一个子开关时主开关无法联动关闭
function onSubSwitchChange(checked) {
    const allOff = serviceData.value.every(s => s.support === 0)
    if (allOff && !checked) aiIoTTypeSwitch.value = 0
    else aiIoTTypeSwitch.value = 1
}

// 供父组件 handleSave 调用
function getServiceIDs() {
    return serviceData.value.map(item => ({
        ServiceID: Number(item.serviceId),
        ServiceSwitch: item.support,
        FreeFlag: '',
        PackageID: '',
    }))
}

function getAIIoTTypeSwitch() {
    return aiIoTTypeSwitch.value
}

watchEffect(async () => {
    if (props.productId && hasTemplate.value) {
        await loadConfig()
    }
})

initServiceList()

defineExpose({
    async reload() {
        await loadConfig()
    },
    getServiceIDs,
    getAIIoTTypeSwitch,
    hasTemplate,
    humanMotionAiIotType,
})

const columns = [
    { key: 'serviceId', title: '服务ID', dataIndex: 'serviceId', width: 120 },
    { key: 'serviceName', title: '服务名称', dataIndex: 'serviceName', width: 140 },
    { key: 'description', title: '描述', dataIndex: 'description', width: 200, ellipsis: true },
    { key: 'support', title: '是否支持', width: 120, align: 'center' },
]
</script>

<template>
    <div v-if="hasTemplate" class="human-motion-panel">
        <div class="flex items-center mb-16">
            <span class="text-16 font-medium">人形运动检测服务</span>
            <span class="text-gray-400 ml-8 text-13">AIIoTType: {{ humanMotionAiIotType }}</span>
            <span class="text-gray-500 ml-24">是否支持：</span>
            <a-switch
                :checked="aiIoTTypeSwitch"
                :checked-value="1"
                :un-checked-value="0"
                :disabled="isDisabled"
                @update:checked="onMainSwitchChange"
            />
        </div>
        <a-table :data-source="serviceData" :columns="columns" bordered style="width: 100%" :pagination="false"
            :row-key="(record) => record.serviceId">
            <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'support'">
                    <a-switch
                        v-model:checked="record.support"
                        :checked-value="1"
                        :un-checked-value="0"
                        :disabled="isDisabled"
                        @change="onSubSwitchChange" />
                </template>
            </template>
        </a-table>
    </div>
</template>

<style scoped>
.human-motion-panel {
    margin-top: 24px;
    margin-bottom: 24px;
    padding: 20px;
    border: 1px solid #e4e7ed;
    border-radius: 8px;
    background: #fafbfc;
}
</style>

<script setup>
import { ref, inject, watch } from 'vue'
import { getAlgorithmList } from '@/api/productManage/product'

const productDevelopCtx = inject('productDevelop', {})
const { getProductDevelopConfigAPI, ready } = productDevelopCtx
const disabled = productDevelopCtx.disabled

// ======================== 语音助手逻辑 ========================

const voiceAiIotType = Number(import.meta.env.VITE_VOICE_AIIOTTYPE || 0)
const voiceAlgorithm = ref(null)
const voiceList = ref([])

// 初始化：获取算法列表，找到语音助手算法
const initVoiceData = async () => {
    const result = await getAlgorithmList()
    if (result.code === 0 && Array.isArray(result.data)) {
        const matched = result.data.find(item => item.id === voiceAiIotType)
        if (matched) {
            voiceAlgorithm.value = matched
            voiceList.value = (matched.serviceList || []).map(s => ({
                ServiceID: s.serviceId,
                ServiceSwitch: 0,
                FreeFlag: '',
                PackageID: '',
                name: s.serviceName,
                description: s.descr,
            }))
        }
    }
}

// 加载已保存的语音配置
const getVoiceConfigData = async () => {
    const result = await getProductDevelopConfigAPI(6)
    if (result.code === 0 && result.data?.configJson) {
        try {
            const parsed = JSON.parse(result.data.configJson)
            const savedList = parsed?.AlgorithmInfo?.AlgorithmList || []
            console.log(savedList,'加载过来')
            const saved = savedList.find(s => s.AlgorithmType === voiceAiIotType)
            if (saved && Array.isArray(saved.ServiceIDs) && saved.ServiceIDs.length > 0) {
                const serviceList = voiceAlgorithm.value?.serviceList || []
                voiceList.value = serviceList.map(s => {
                    const svc = saved.ServiceIDs.find(v => v.ServiceID === s.serviceId)
                    return {
                        ServiceID: s.serviceId,
                        ServiceSwitch: svc?.ServiceSwitch ?? 0,
                        FreeFlag: typeof svc?.FreeFlag === 'string' ? svc.FreeFlag : '',
                        PackageID: svc?.PackageID ?? '',
                        name: s.serviceName,
                        description: s.descr,
                    }
                })
            }
        } catch (e) { /* ignore */ }
    }
}

// 初始化：先拉算法列表，再根据 ready 状态加载已保存配置
initVoiceData().then(() => {
    // initVoiceData 完成后，如果 ready 已经为 true，直接加载配置
    if (ready.value && voiceAlgorithm.value) {
        getVoiceConfigData()
    }
})

// 数据就绪后加载语音配置（处理 ready 在 initVoiceData 之后才变 true 的情况）
watch(ready, (val) => {
    if (val && voiceAlgorithm.value) {
        getVoiceConfigData()
    }
})

const columns = [
    { key: 'aiiOtType', title: 'AIIoTType', width: 120, align: 'center' },
    { key: 'name', title: '语音平台', width: 160, align: 'center', dataIndex: 'name' },
    { key: 'description', title: '功能描述', dataIndex: 'description', width: 200 },
    { key: 'serviceSwitch', title: '是否支持', width: 110, align: 'center' },
]
</script>

<template>
    <div>
        <div class="control-container">
            <!-- 语音助手 -->
            <a-alert type="info" :closable="false" class="mb-16"
                title="您可以选择以下平台开通语音能力，后期可通过该平台智能音箱语音控制您的设备" />

            <a-table :data-source="voiceList" :columns="columns" style="width: 100%" bordered :pagination="false"
                :row-key="(record) => record.ServiceID">
                <template #bodyCell="{ column, record }">
                    <template v-if="column.key === 'aiiOtType'">
                        <span class="text-orange-400">{{ voiceAiIotType }}</span>
                    </template>
                    <template v-else-if="column.key === 'name'">{{ record.name }}</template>
                    <template v-else-if="column.key === 'serviceSwitch'">
                        <a-switch v-model:checked="record.ServiceSwitch" :checked-value="1" :un-checked-value="0"
                            :disabled="disabled" />
                    </template>
                </template>
            </a-table>
        </div>
    </div>
</template>

<style scoped lang="scss">
.control-container {
    padding: 20px;
    background-color: #fff;
    border-radius: 8px;
    min-height: 400px;
}
</style>

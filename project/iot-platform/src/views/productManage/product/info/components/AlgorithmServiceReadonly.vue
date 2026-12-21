<!-- 算法服务配置（只读，仅展示产品支持的算法项） -->
<script setup>
import { EyeOutlined } from '@antdv-next/icons'

import { ref, watchEffect, computed } from "vue"
import { getAlgorithmList, getProductDevelopConfigAPI } from '@/api/productManage/product.js'
import configVue from '../../develop/step/algorithmConfig/config.vue'
import eventConfigVue from '../../develop/step/algorithmConfig/eventConfig.vue'

const aiIotTypeModules = import.meta.glob('../../develop/step/algorithmConfig/aiIotType/*.vue')
const hasConfig = (id) => `../../develop/step/algorithmConfig/aiIotType/${id}.vue` in aiIotTypeModules

const props = defineProps({
    productInfo: { type: Object, default: () => ({}) }
})

const loading = ref(false)
const allAlgorithmList = ref([])
const tableRows = ref([])

function updateTableRows() {
    const rows = []
    allAlgorithmList.value.forEach(algo => {
        // 只展示产品支持的服务（ServiceSwitch === 1）
        const supportedSvcRows = (algo.serviceRows || []).filter(s => s.ServiceSwitch === 1)

        if (supportedSvcRows.length === 0 && algo.AIIoTTypeSwitch === 1) {
            // 算法级别已开启但没有具体服务行
            rows.push({
                _type: 'algo-only',
                AlgorithmType: algo.AlgorithmType,
                AIIoTType: algo.AIIoTType,
                AIIoTName: algo.AIIoTName,
                descr: algo.descr,
                _hasConfig: hasConfig(algo.AlgorithmType),
                FreeFlag: '',
            })
        } else if (supportedSvcRows.length > 0) {
            supportedSvcRows.forEach((sr, idx) => {
                rows.push({
                    _type: 'service',
                    _isFirst: idx === 0,
                    _rowspan: idx === 0 ? supportedSvcRows.length : 0,
                    AlgorithmType: algo.AlgorithmType,
                    AIIoTType: algo.AIIoTType,
                    AIIoTName: algo.AIIoTName,
                    descr: algo.descr,
                    _hasConfig: hasConfig(algo.AlgorithmType),
                    serviceId: sr.serviceId,
                    serviceName: sr.serviceName,
                    description: sr.description,
                    FreeFlag: typeof sr.FreeFlag === 'string' ? sr.FreeFlag : '',
                })
            })
        }
    })
    tableRows.value = rows
}

// 列索引：0=ID 1=算法名称 2=算法描述 3=算法配置 4=关联事件 5=服务ID 6=服务名称 7=服务描述 8=服务开通方式
// antd 合并单元格：algo-only 行各列 rowSpan=1；service 行算法维度列（0~4）仅首行保留 rowSpan，其余 0
function algoOnCell(row) {
    if (row._type === 'algo-only') return { rowSpan: 1 }
    if (row._type === 'service') {
        return row._isFirst ? { rowSpan: row._rowspan } : { rowSpan: 0 }
    }
    return {}
}
// 服务维度列：service 行正常渲染，algo-only 行不渲染
function svcOnCell(row) {
    if (row._type === 'service') return {}
    return { rowSpan: 0 }
}

const columns = computed(() => [
    { key: 'id', title: 'ID(AIIoTType)', width: 130, align: 'center', onCell: algoOnCell },
    { title: '算法名称', key: 'algoName', width: 140, align: 'center', onCell: algoOnCell },
    { title: '算法描述', key: 'algoDescr', width: 160, ellipsis: true, onCell: algoOnCell },
    { title: '算法配置', key: 'algoConfig', width: 90, align: 'center', onCell: algoOnCell },
    { title: '关联事件', key: 'algoEvent', width: 100, align: 'center', onCell: algoOnCell },
    { title: '服务ID', dataIndex: 'serviceId', key: 'serviceId', width: 110, align: 'center', onCell: svcOnCell },
    { title: '服务名称', dataIndex: 'serviceName', key: 'serviceName', width: 130, onCell: svcOnCell },
    { title: '服务描述', key: 'serviceDescr', width: 160, ellipsis: true, onCell: svcOnCell },
    { title: '服务开通方式', key: 'openType', width: 140, align: 'center', onCell: svcOnCell },
])

const initAlgorithmList = async () => {
    loading.value = true
    try {
        const result = await getAlgorithmList()
        if (result.code === 0 && Array.isArray(result.data)) {
            allAlgorithmList.value = result.data
                .filter(item => item.algorithmType === 1)
                .map(item => ({
                    ...item,
                    AlgorithmType: item.AIIoTType,
                    AIIoTTypeSwitch: 0,
                    EventDescriptions: [],
                    Config: {},
                    serviceRows: (item.serviceList || []).map(s => ({
                        serviceId: s.serviceId,
                        serviceName: s.serviceName,
                        description: s.descr || '',
                        ServiceSwitch: 0,
                        FreeFlag: '',
                    })),
                }))
            updateTableRows()
        }
    } finally {
        loading.value = false
    }
}

const getConfigData = async () => {
    if (!props.productInfo.productId || !props.productInfo.categoryId) return
    const result = await getProductDevelopConfigAPI(
        props.productInfo.productId, 6, props.productInfo.companyId
    )
    if (result.code === 0 && result.data) {
        if (result.data.configJson) {
            try {
                const parsed = JSON.parse(result.data.configJson)
                const savedList = parsed?.AlgorithmInfo?.AlgorithmList || []
                const savedMap = {}
                savedList.forEach(s => { savedMap[s.AlgorithmType] = s })

                allAlgorithmList.value.forEach(algo => {
                    const saved = savedMap[algo.AlgorithmType]
                    if (saved) {
                        algo.AIIoTTypeSwitch = saved.AIIoTTypeSwitch ?? 0
                        algo.EventDescriptions = saved.EventDescriptions || []
                        algo.Config = saved.Config || {}
                        if (saved.ServiceIDs?.length) {
                            (algo.serviceRows || []).forEach(sr => {
                                const svc = saved.ServiceIDs.find(sid => Number(sid.ServiceID) === Number(sr.serviceId))
                                if (svc) {
                                    sr.ServiceSwitch = svc.ServiceSwitch ?? 0
                                    sr.FreeFlag = typeof svc.FreeFlag === 'string' ? svc.FreeFlag : ''
                                }
                            })
                        }
                    }
                })
            } catch (e) { /* ignore */ }
        }
        updateTableRows()
    }
}

// 算法配置查看
const showConfig = ref(false)
const showConfigAlgorithm = ref({})

function openConfig(row) {
    showConfigAlgorithm.value = allAlgorithmList.value.find(a => a.AlgorithmType === row.AlgorithmType) || row
    showConfig.value = true
}

// 关联事件查看
const showEventConfig = ref(false)
const showEventAlgorithm = ref({})

function openEventConfig(row) {
    showEventAlgorithm.value = allAlgorithmList.value.find(a => a.AlgorithmType === row.AlgorithmType) || row
    showEventConfig.value = true
}

watchEffect(() => {
    if (!props.productInfo.productId || !props.productInfo.categoryId) return
    if (allAlgorithmList.value.length > 0) {
        getConfigData()
    }
})
initAlgorithmList()
</script>

<template>
    <a-card>
        <div class="flex items-center justify-between mb-16">
            <span class="text-16 font-medium">算法服务配置</span>
        </div>

        <a-table :data-source="tableRows" :columns="columns" bordered :loading="loading" :pagination="false"
            :scroll="{ x: 1150 }"
            :row-key="(record) => `${record._type}-${record.AlgorithmType}-${record.serviceId ?? ''}`">
            <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'id'">
                    {{ record.AIIoTType }}
                </template>
                <template v-else-if="column.key === 'algoName'">
                    {{ record.AIIoTName }}
                </template>
                <template v-else-if="column.key === 'algoDescr'">
                    <span class="text-gray-500">{{ record.descr || '—' }}</span>
                </template>
                <template v-else-if="column.key === 'algoConfig'">
                    <a-button v-if="record._type === 'algo-only' || record._isFirst" type="link" size="small"
                        @click="openConfig(record)"><template #icon><EyeOutlined /></template>查看</a-button>
                </template>
                <template v-else-if="column.key === 'algoEvent'">
                    <a-button v-if="record._type === 'algo-only' || record._isFirst" type="link" size="small"
                        @click="openEventConfig(record)"><template #icon><EyeOutlined /></template>查看</a-button>
                </template>
                <template v-else-if="column.key === 'serviceId'">
                    <span v-if="record._type === 'service'">{{ record.serviceId }}</span>
                </template>
                <template v-else-if="column.key === 'serviceName'">
                    <span v-if="record._type === 'service'">{{ record.serviceName }}</span>
                </template>
                <template v-else-if="column.key === 'serviceDescr'">
                    <span v-if="record._type === 'service'" class="text-gray-500">{{ record.description || '—' }}</span>
                </template>
                <template v-else-if="column.key === 'openType'">
                    <template v-if="record._type === 'service'">
                        <a-tag v-if="record.FreeFlag === '1'" color="success">免开通</a-tag>
                        <a-tag v-else color="warning">APP购买开通</a-tag>
                    </template>
                </template>
            </template>
        </a-table>

        <configVue v-model:show="showConfig" v-model:algorithm-data="showConfigAlgorithm" :product-info="props.productInfo" :disabled="true" />
        <eventConfigVue v-model:show="showEventConfig" v-model:algorithm-data="showEventAlgorithm" :product-info="props.productInfo" :disabled="true" />
    </a-card>
</template>

<style scoped>
:deep(.algo-row) { background-color: #fafbfc; font-weight: 500; }
:deep(.service-row) { background-color: #fff; }
</style>

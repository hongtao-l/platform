<script setup>
import { ref, watchEffect, inject, computed } from 'vue'
import { App } from 'antdv-next'
import { SettingOutlined, EditOutlined } from '@antdv-next/icons'
import { getAlgorithmList } from '@/api/productManage/product'
import configVue from './config.vue'
import eventConfigVue from './eventConfig.vue'
import { applyAlgorithmDefaults } from './algorithmDefaults'

const productDevelopCtx = inject('productDevelop', {})
const { getProductDevelopConfigAPI, saveProductDevelopConfigAPI, disabled: ctxDisabled } = productDevelopCtx
const isDisabled = computed(() => ctxDisabled?.value ?? false)

const { message } = App.useApp()

const aiIotTypeModules = import.meta.glob('./aiIotType/*.vue')
const hasConfig = (id) => `./aiIotType/${id}.vue` in aiIotTypeModules

const { productInfo = {} } = defineProps(["productInfo"])

const saveLoading = ref(false)

// 完整算法列表（全量，用于保存时合并）
const allAlgorithmList = ref([])
// 表格展示数据：含展开的服务行
const tableRows = ref([])

const getConfigData = async () => {
    const result = await getProductDevelopConfigAPI(6)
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

        // 加载已选能力
        const capabilityConfigs = result.data.capabilityConfigs || []
        if (capabilityConfigs.length > 0) {
            allAlgorithmList.value.forEach(item => {
                let matched = capabilityConfigs.find(c => c.subId === item.AlgorithmType)
                if (!matched) matched = capabilityConfigs.find(c => c.subId === 0)
                if (matched) {
                    item.standard.selected = matched.standard?.selected || []
                    item.custom.selected = matched.custom?.selected || []
                }
            })
        }
        updateTableRows()
    }
}

function updateTableRows() {
    const rows = []
    allAlgorithmList.value.forEach(algo => {
        const svcRows = algo.serviceRows || []
        if (svcRows.length === 0) {
            rows.push({
                _type: 'algo-only',
                AlgorithmType: algo.AlgorithmType,
                AIIoTType: algo.AIIoTType,
                AIIoTName: algo.AIIoTName,
                descr: algo.descr,
                AIIoTTypeSwitch: 0,
                _hasConfig: hasConfig(algo.AIIoTType),
            })
        } else {
            const algoSwitch = svcRows.some(s => s.ServiceSwitch === 1) ? 1 : 0
            svcRows.forEach((sr, idx) => {
                rows.push({
                    _type: 'service',
                    _isFirst: idx === 0,
                    _rowspan: idx === 0 ? svcRows.length : 0,
                    AlgorithmType: algo.AlgorithmType,
                    AIIoTType: algo.AIIoTType,
                    AIIoTName: algo.AIIoTName,
                    descr: algo.descr,
                    AIIoTTypeSwitch: algoSwitch,
                    _hasConfig: hasConfig(algo.AIIoTType),
                    serviceId: sr.serviceId,
                    serviceName: sr.serviceName,
                    description: sr.description,
                    ServiceSwitch: sr.ServiceSwitch,
                    FreeFlag: typeof sr.FreeFlag === 'string' ? sr.FreeFlag : '',
                })
            })
        }
    })
    tableRows.value = rows
}

// a-table 合并单元格：column.onCell 返回 { rowSpan }/{ colSpan }，0 表示不渲染
// 列索引：0=ID 1=算法名称 2=算法描述 3=算法配置 4=关联事件 5=服务ID 6=服务名称 7=服务描述 8=是否支持 9=免开通
function algoOnCell(row) {
    if (row._type === 'algo-only') return {}
    if (row._type === 'service') {
        // 算法维度列（0~4）：第一行 rowspan，其余隐藏
        return row._isFirst ? { rowSpan: row._rowspan } : { rowSpan: 0 }
    }
    return {}
}
function svcOnCell(row) {
    if (row._type === 'service') return {}
    return { rowSpan: 0 }
}

const initAlgorithmList = async () => {
    const result = await getAlgorithmList()
    if (result.code === 0 && Array.isArray(result.data)) {
        allAlgorithmList.value = result.data
            .filter(item => item.algorithmType === 1)
            .map(item => ({
                ...item,
                AlgorithmType: item.AIIoTType,
                EventDescriptions: [],
                AIIoTTypeSwitch: 0,
                Config: {},
                standard: { optional: [], selected: [] },
                custom: { optional: [], selected: [] },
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
}

function openConfig(row) {
    showConfigAlgorithm.value = allAlgorithmList.value.find(a => a.AlgorithmType === row.AlgorithmType) || row
    showConfig.value = true
}

function openEventConfig(row) {
    showEventAlgorithm.value = allAlgorithmList.value.find(a => a.AlgorithmType === row.AlgorithmType) || row
    showEventConfig.value = true
}

// 算法配置 drawer
const showConfig = ref(false)
const showConfigAlgorithm = ref({})

// 关联事件 drawer
const showEventConfig = ref(false)
const showEventAlgorithm = ref({})

async function handleSave() {
    saveLoading.value = true
    try {
        // 读取最新配置，先保留非本页管理的条目（如平台算法 algorithmType===2），避免保存时被整体覆盖
        const latest = await getProductDevelopConfigAPI(6)
        let latestList = []
        if (latest.code === 0 && latest.data?.configJson) {
            try {
                const parsed = JSON.parse(latest.data.configJson)
                latestList = parsed?.AlgorithmInfo?.AlgorithmList || []
            } catch { /* ignore */ }
        }

        const mergedList = [...latestList]
        allAlgorithmList.value.forEach(algo => {
            const svcRows = tableRows.value.filter(r => r._type === 'service' && r.AlgorithmType === algo.AlgorithmType)
            const algoSwitch = svcRows.length > 0 ? (svcRows.some(s => s.ServiceSwitch === 1) ? 1 : 0) : 0
            const savedAlgo = latestList.find(a => a.AlgorithmType === algo.AlgorithmType)
            const newEntry = {
                AlgorithmType: algo.AlgorithmType,
                AIIoTTypeSwitch: algoSwitch,
                EventDescriptions: algo.EventDescriptions || [],
                ServiceIDs: svcRows.map(s => ({
                    ServiceID: Number(s.serviceId),
                    ServiceSwitch: s.ServiceSwitch ?? 0,
                    FreeFlag: typeof s.FreeFlag === 'string' ? s.FreeFlag : '',
                    PackageID: savedAlgo?.ServiceIDs?.find(sid => Number(sid.ServiceID) === Number(s.serviceId))?.PackageID ?? '',
                })),
                Config: algo.Config || {},
            }
            const idx = mergedList.findIndex(m => m.AlgorithmType === algo.AlgorithmType)
            if (idx >= 0) {
                mergedList[idx] = newEntry
            } else {
                mergedList.push(newEntry)
            }
        })

        applyAlgorithmDefaults(mergedList)

        const configJson = JSON.stringify({ AlgorithmInfo: { AlgorithmList: mergedList } })
        const capabilitySelectedList = allAlgorithmList.value.flatMap(item => {
            const standardEntries = (item.standard?.selected || []).map(s => ({ ...s, subId: item.AlgorithmType }))
            const customEntries = (item.custom?.selected || []).map(s => ({ ...s, subId: item.AlgorithmType }))
            if (standardEntries.length === 0 && customEntries.length === 0 && (item.standard || item.custom)) {
                return [{ subId: item.AlgorithmType }]
            }
            return [...standardEntries, ...customEntries]
        })

        const result = await saveProductDevelopConfigAPI({
            configType: 6,
            configJson,
            capabilitySelectedList
        })
        if (result.code !== 0) {
            message.error(result.message || '保存失败')
        }
    } finally {
        saveLoading.value = false
    }
}

// 对外暴露保存函数（按钮 DOM 已删除，由壳组件 ref 统一调用）
defineExpose({ saveConfig: handleSave })

function tableRowClassName({ row }) {
    return row._type === 'algo' ? 'algo-row' : 'service-row'
}

const columns = [
    { key: 'AIIoTType', title: 'ID(AIIoTType)', width: 120, align: 'center', dataIndex: 'AIIoTType', onCell: algoOnCell },
    { key: 'AIIoTName', title: '算法名称', width: 140, align: 'center', dataIndex: 'AIIoTName', onCell: algoOnCell },
    { key: 'descr', title: '算法描述', width: 180, ellipsis: true, onCell: algoOnCell },
    { key: 'config', title: '算法配置', width: 100, align: 'center', onCell: algoOnCell },
    { key: 'event', title: '关联事件', width: 100, align: 'center', onCell: algoOnCell },
    { key: 'serviceId', title: '服务ID', width: 110, align: 'center', dataIndex: 'serviceId', onCell: svcOnCell },
    { key: 'serviceName', title: '服务名称', width: 130, dataIndex: 'serviceName', onCell: svcOnCell },
    { key: 'serviceDescr', title: '服务描述', width: 160, ellipsis: true, onCell: svcOnCell },
    { key: 'serviceSwitch', title: '是否支持', width: 100, align: 'center', onCell: svcOnCell },
    { key: 'freeFlag', title: '免开通', width: 100, align: 'center', onCell: svcOnCell },
]

watchEffect(() => {
    if (allAlgorithmList.value.length > 0) {
        getConfigData()
    }
})
initAlgorithmList()
</script>

<template>
    <div>
        <a-alert type="warning" :closable="false" class="mb-16" title="该模块用于配置端侧算法，请根据设备实际能力配置。" />

        <a-table :data-source="tableRows" :columns="columns" bordered style="width: 100%"
            :pagination="false" :row-key="(record) => record._type + record.AlgorithmType + (record.serviceId ?? '')">
            <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'AIIoTType'">{{ record.AIIoTType }}</template>
                <template v-else-if="column.key === 'AIIoTName'">{{ record.AIIoTName }}</template>
                <template v-else-if="column.key === 'descr'"><span class="text-gray-500">{{ record.descr || '—' }}</span></template>
                <template v-else-if="column.key === 'config'">
                    <a-button v-if="record._type === 'algo-only' || record._isFirst" type="link" @click="openConfig(record)">
                        <template #icon><SettingOutlined /></template>
                        配置
                    </a-button>
                </template>
                <template v-else-if="column.key === 'event'">
                    <a-button v-if="record._type === 'algo-only' || record._isFirst" type="link" @click="openEventConfig(record)">
                        <template #icon><EditOutlined /></template>
                        编辑
                    </a-button>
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
                <template v-else-if="column.key === 'serviceSwitch'">
                    <a-switch v-if="record._type === 'service'" v-model:checked="record.ServiceSwitch"
                        :checked-value="1" :un-checked-value="0" :disabled="isDisabled" />
                </template>
                <template v-else-if="column.key === 'freeFlag'">
                    <a-switch v-if="record._type === 'service'" v-model:checked="record.FreeFlag"
                        checked-value="1" un-checked-value="0" :disabled="isDisabled || record.ServiceSwitch !== 1" />
                </template>
            </template>
        </a-table>

        <configVue v-model:show="showConfig" v-model:algorithm-data="showConfigAlgorithm" :product-info="productInfo"
            :disabled="isDisabled" />
        <eventConfigVue v-model:show="showEventConfig" v-model:algorithm-data="showEventAlgorithm"
            :product-info="productInfo" :disabled="isDisabled" />
    </div>
</template>

<style scoped>
:deep(.ant-table-row) {
    background-color: #fff;
}
</style>

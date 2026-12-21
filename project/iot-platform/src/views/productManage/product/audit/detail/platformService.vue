<!-- 平台服务（审核） -->
<script setup>
import { ref, watchEffect } from "vue"
import { App } from "antdv-next"
import { SaveOutlined, EditOutlined, SettingOutlined } from '@antdv-next/icons'
import { getAlgorithmList, getProductDevelopConfigAPI, saveProductDevelopConfigAPI, getProductAlgorithmCapabilitiesAPI } from '@/api/productManage/product.js'
import configVue from '../../develop/step/algorithmConfig/config.vue'
import eventConfigVue from '../../develop/step/algorithmConfig/eventConfig.vue'
import bindPackageId from './bindPackageId.vue'
import { applyAlgorithmDefaults } from '../../develop/step/algorithmConfig/algorithmDefaults'

const { message } = App.useApp()

const aiIotTypeModules = import.meta.glob('../../develop/step/algorithmConfig/aiIotType/*.vue')
const hasConfig = (id) => `../../develop/step/algorithmConfig/aiIotType/${id}.vue` in aiIotTypeModules

const props = defineProps({
    productInfo: { type: Object, default: () => ({}) }
})
const emit = defineEmits(['refresh'])

const saveLoading = ref(false)
const allAlgorithmList = ref([])
const tableRows = ref([])
const allDayDisabled = ref(false)
const hasData = ref(false)

async function loadAwakeAbility() {
    try {
        const res = await getProductDevelopConfigAPI(props.productInfo.productId, 1, props.productInfo.companyId)
        if (res.code !== 0 || !res.data?.configJson) return
        const parsed = JSON.parse(res.data.configJson)
        allDayDisabled.value = (parsed?.DeviceInfo?.AwakeAbility ?? 0) !== 0
        updateTableRows()
    } catch { /* ignore */ }
}

function updateTableRows() {
    const rows = []
    allAlgorithmList.value.forEach(algo => {
        const svcRows = algo.serviceRows || []
        const algoSwitch = svcRows.some(s => s.ServiceSwitch === 1) ? 1 : 0
        if (svcRows.length === 0) {
            rows.push({
                _type: 'algo-only',
                AlgorithmType: algo.AlgorithmType,
                AIIoTName: algo.AIIoTName,
                AIIoTTypeSwitch: algoSwitch,
                _hasConfig: hasConfig(algo.AlgorithmType),
            })
        } else {
            svcRows.forEach((sr, idx) => {
                const isAllDay = String(sr.serviceId) === '300011'
                rows.push({
                    _type: 'service',
                    _isFirst: idx === 0,
                    _rowspan: idx === 0 ? svcRows.length : 0,
                    AlgorithmType: algo.AlgorithmType,
                    AIIoTName: algo.AIIoTName,
                    AIIoTTypeSwitch: algoSwitch,
                    _hasConfig: hasConfig(algo.AlgorithmType),
                    serviceId: sr.serviceId,
                    serviceName: sr.serviceName,
                    description: sr.description,
                    ServiceSwitch: sr.ServiceSwitch,
                    FreeFlag: typeof sr.FreeFlag === 'string' ? sr.FreeFlag : '',
                    PackageID: sr.PackageID || '',
                    disabled: isAllDay && allDayDisabled.value,
                })
            })
        }
    })
    tableRows.value = rows
}

// 列索引：0=算法名称 1=AIIoTType 2=算法配置 3=关联事件  4=服务ID 5=服务名称 6=服务描述 7=是否支持 8=是否免开通 9=绑定套餐 10=说明
// a-table 合并单元格：column.onCell 返回 { rowSpan }，0 表示不渲染
function algoOnCell(row) {
    if (row._type === 'algo-only') return {}
    if (row._type === 'service') {
        return row._isFirst ? { rowSpan: row._rowspan } : { rowSpan: 0 }
    }
    return {}
}
function svcOnCell(row) {
    if (row._type === 'service') return {}
    return { rowSpan: 0 }
}

const initData = async () => {
    const result = await getAlgorithmList()
    if (result.code === 0 && Array.isArray(result.data)) {
        const platformAlgos = result.data.filter(item => item.algorithmType === 2)
        if (platformAlgos.length > 0) {
            hasData.value = true
            allAlgorithmList.value = platformAlgos.map(item => ({
                AlgorithmType: item.AIIoTType,
                AIIoTType: item.AIIoTType,
                AIIoTName: item.AIIoTName,
                EventDescriptions: [],
                Config: {},
                standard: { optional: [], selected: [] },
                custom: { optional: [], selected: [] },
                serviceRows: (item.serviceList || []).map(s => ({
                    serviceId: s.serviceId,
                    serviceName: s.serviceName,
                    description: s.descr || '',
                    ServiceSwitch: 0,
                    FreeFlag: '',
                    PackageID: '',
                })),
            }))
        }
    }
}

const getConfigData = async () => {
    if (!props.productInfo.productId || !props.productInfo.categoryId) return
    const result = await getProductDevelopConfigAPI(
        props.productInfo.productId, 6, props.productInfo.companyId, { cacheFor: 0 }
    )
    if (result.code !== 0 || !result.data?.configJson) return
    try {
        const parsed = JSON.parse(result.data.configJson)
        const savedList = parsed?.AlgorithmInfo?.AlgorithmList || []
        const savedMap = {}
        savedList.forEach(s => { savedMap[s.AlgorithmType] = s })

        allAlgorithmList.value.forEach(algo => {
            const saved = savedMap[algo.AlgorithmType]
            if (saved) {
                algo.EventDescriptions = saved.EventDescriptions || []
                algo.Config = saved.Config || {}
                if (saved.ServiceIDs?.length) {
                    (algo.serviceRows || []).forEach(sr => {
                        const svc = saved.ServiceIDs.find(sid => Number(sid.ServiceID) === Number(sr.serviceId))
                        if (svc) {
                            sr.ServiceSwitch = svc.ServiceSwitch ?? 0
                            sr.FreeFlag = typeof svc.FreeFlag === 'string' ? svc.FreeFlag : ''
                            sr.PackageID = svc.PackageID ?? ''
                        }
                    })
                }
            }
        })
    } catch { /* ignore */ }
    // 加载所有算法的能力数据（standard.selected / custom.selected），避免 save 时丢失未打开过配置的算法的能力
    await loadAllCapabilities()
    await loadAwakeAbility()
}

async function loadAllCapabilities() {
    const tasks = allAlgorithmList.value.map(async algo => {
        if (!algo.AlgorithmType || !props.productInfo?.productId) return
        try {
            const res = await getProductAlgorithmCapabilitiesAPI({
                AIIoTType: algo.AlgorithmType,
                productId: props.productInfo.productId,
                companyId: props.productInfo.companyId,
            })
            if (res.code === 0 && res.data) {
                if (!algo.standard) algo.standard = { optional: [], selected: [] }
                if (!algo.custom) algo.custom = { optional: [], selected: [] }
                algo.standard.optional = res.data.standard?.optional || []
                algo.custom.optional = res.data.custom?.optional || []
                algo.standard.selected = res.data.standard?.selected || []
                algo.custom.selected = res.data.custom?.selected || []
            }
        } catch { /* ignore */ }
    })
    await Promise.all(tasks)
}

const showConfig = ref(false)
const showConfigAlgorithm = ref({})
const showEventConfig = ref(false)
const showEventAlgorithm = ref({})

function openConfig(row) {
    showConfigAlgorithm.value = allAlgorithmList.value.find(a => a.AlgorithmType === row.AlgorithmType) || row
    showConfig.value = true
}

function openEventConfig(row) {
    showEventAlgorithm.value = allAlgorithmList.value.find(a => a.AlgorithmType === row.AlgorithmType) || row
    showEventConfig.value = true
}

function onServiceSwitchChange(row, checked) {
    const val = checked ? 1 : 0
    // 同一服务需在全部平台算法下同步开关：企业端按服务去重展示，
    // 若仅部分算法开启会导致用户误判该服务在所有算法下都已开启
    allAlgorithmList.value.forEach(algo => {
        (algo.serviceRows || []).forEach(sr => {
            if (Number(sr.serviceId) === Number(row.serviceId)) sr.ServiceSwitch = val
        })
    })
    updateTableRows()
}

function onFreeChange(row, checked) {
    const algo = allAlgorithmList.value.find(a => a.AlgorithmType === row.AlgorithmType)
    if (algo) {
        const sr = (algo.serviceRows || []).find(s => Number(s.serviceId) === Number(row.serviceId))
        if (sr) sr.FreeFlag = checked ? '1' : '0'
    }
    updateTableRows()
}

const packageVisible = ref(false)
const currentRow = ref(null)
function openPackage(row) {
    currentRow.value = { serviceList: [row] }
    packageVisible.value = true
}

async function saveConfig() {
    saveLoading.value = true
    try {
        const latest = await getProductDevelopConfigAPI(props.productInfo.productId, 6, props.productInfo.companyId, { cacheFor: 0 })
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
            const newEntry = {
                AlgorithmType: algo.AlgorithmType,
                AIIoTTypeSwitch: algoSwitch,
                EventDescriptions: algo.EventDescriptions || [],
                ServiceIDs: svcRows.map(s => ({
                    ServiceID: Number(s.serviceId),
                    ServiceSwitch: s.ServiceSwitch ?? 0,
                    FreeFlag: typeof s.FreeFlag === 'string' ? s.FreeFlag : '',
                    PackageID: s.PackageID ?? '',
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
            productId: props.productInfo.productId,
            configType: 6,
            configJson,
            capabilitySelectedList,
        })
        if (result.code !== 0) {
            message.error(result.message || '保存失败')
        } else {
            message.success('保存成功')
            emit('refresh')
            await getConfigData()
        }
    } finally {
        saveLoading.value = false
    }
}

watchEffect(() => {
    if (props.productInfo.productId && props.productInfo.categoryId && props.productInfo.companyId && hasData.value) {
        getConfigData()
    }
})
initData()

// 表格列配置
const columns = computed(() => [
    { key: 'AIIoTName', title: '算法名称', width: 160, align: 'center', onCell: algoOnCell },
    { key: 'AlgorithmType', title: 'AIIoTType', width: 100, align: 'center', onCell: algoOnCell },
    { key: 'config', title: '算法配置', width: 100, align: 'center', onCell: algoOnCell },
    { key: 'event', title: '关联事件', width: 100, align: 'center', onCell: algoOnCell },
    { key: 'serviceId', title: '服务ID', width: 110, align: 'center', onCell: svcOnCell },
    { key: 'serviceName', title: '服务名称', width: 130, onCell: svcOnCell },
    { key: 'serviceDesc', title: '服务描述', width: 160, onCell: svcOnCell },
    { key: 'ServiceSwitch', title: '是否支持', width: 110, align: 'center', onCell: svcOnCell },
    { key: 'FreeFlag', title: '是否免开通', width: 110, align: 'center', onCell: svcOnCell },
    { key: 'package', title: '绑定套餐', width: 100, align: 'center', onCell: svcOnCell },
])
</script>

<template>
    <a-card v-if="hasData">
        <div class="flex items-center justify-between mb-16">
            <span class="text-16 font-medium">平台服务</span>
            <a-button type="primary" :loading="saveLoading" @click="saveConfig">
                <template #icon><SaveOutlined /></template>
                保存配置
            </a-button>
        </div>

        <a-alert type="warning" :closable="false" class="mb-20" title="仅平台可见，企业不可见。" />

        <a-table :data-source="tableRows" :columns="columns" bordered :row-key="(record) => `${record._type}-${record.AlgorithmType}-${record.serviceId ?? ''}`"
            :scroll="{ x: 1180 }" :pagination="false">
            <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'AIIoTName'">
                    <span class="font-medium">{{ record.AIIoTName }}</span>
                </template>
                <template v-else-if="column.key === 'AlgorithmType'">{{ record.AlgorithmType }}</template>
                <template v-else-if="column.key === 'config'">
                    <a-button v-if="record._type === 'algo-only' || record._isFirst" type="link" size="small"
                        class="p-0" @click="openConfig(record)"><template #icon><SettingOutlined /></template>配置</a-button>
                </template>
                <template v-else-if="column.key === 'event'">
                    <a-button type="link" size="small" class="p-0" @click="openEventConfig(record)">
                        <template #icon><EditOutlined /></template>编辑
                    </a-button>
                </template>
                <template v-else-if="column.key === 'serviceId'">
                    <span v-if="record._type === 'service'">{{ record.serviceId }}</span>
                </template>
                <template v-else-if="column.key === 'serviceName'">
                    <span v-if="record._type === 'service'">{{ record.serviceName }}</span>
                </template>
                <template v-else-if="column.key === 'serviceDesc'">
                    <span v-if="record._type === 'service'" class="text-gray-500">{{ record.description || '—' }}</span>
                </template>
                <template v-else-if="column.key === 'ServiceSwitch'">
                    <a-switch v-if="record._type === 'service'" v-model:checked="record.ServiceSwitch"
                        :checked-value="1" :un-checked-value="0" :disabled="record.disabled"
                        @change="(val) => onServiceSwitchChange(record, val)" />
                </template>
                <template v-else-if="column.key === 'FreeFlag'">
                    <a-switch v-if="record._type === 'service'" v-model:checked="record.FreeFlag"
                        :checked-value="'1'" :un-checked-value="'0'" :disabled="record.ServiceSwitch !== 1"
                        @change="(val) => onFreeChange(record, val)" />
                </template>
                <template v-else-if="column.key === 'package'">
                    <a-button v-if="record._type === 'service' && record.FreeFlag === '1'" type="link" size="small"
                        class="p-0" @click="openPackage(record)"><template #icon><SettingOutlined /></template>配置</a-button>
                    <span v-else-if="record._type === 'service'">—</span>
                </template>
            </template>
        </a-table>

        <configVue v-model:show="showConfig" v-model:algorithm-data="showConfigAlgorithm" :product-info="props.productInfo" />
        <eventConfigVue v-model:show="showEventConfig" v-model:algorithm-data="showEventAlgorithm" :product-info="props.productInfo" />
    </a-card>

    <bindPackageId v-model="packageVisible" :row="currentRow" :product-info="props.productInfo" />
</template>

<style scoped>
:deep(.algo-row) { background-color: #fafbfc; font-weight: 500; }
:deep(.service-row) { background-color: #fff; }
</style>

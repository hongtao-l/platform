<!-- 算法服务配置（设备端，企业权限） -->
<script setup>
import { ref, watchEffect, watch } from "vue"
import { App } from "antdv-next"
import { SaveOutlined, EditOutlined, SettingOutlined } from '@antdv-next/icons'
import { getAlgorithmList, getProductDevelopConfigAPI, saveProductDevelopConfigAPI, getProductAlgorithmCapabilitiesAPI } from '@/api/productManage/product.js'
import configVue from '../../develop/step/algorithmConfig/config.vue'
import eventConfigVue from '../../develop/step/algorithmConfig/eventConfig.vue'
import bindPackageId from './bindPackageId.vue'
import { usePackageNameMap } from '@/composables/usePackageNameMap.js'
import { applyAlgorithmDefaults } from '../../develop/step/algorithmConfig/algorithmDefaults'

const { message } = App.useApp()

const { loadPackageNames, getPackageName } = usePackageNameMap()

const aiIotTypeModules = import.meta.glob('../../develop/step/algorithmConfig/aiIotType/*.vue')
const hasConfig = (id) => `../../develop/step/algorithmConfig/aiIotType/${id}.vue` in aiIotTypeModules

const props = defineProps({
    productInfo: { type: Object, default: () => ({}) }
})
const emit = defineEmits(['refresh'])

const loading = ref(false)
const saveLoading = ref(false)
const allAlgorithmList = ref([])
const tableRows = ref([])

function updateTableRows() {
    const rows = []
    allAlgorithmList.value.forEach(algo => {
        const svcRows = algo.serviceRows || []
        const algoSwitch = svcRows.length > 0 ? (svcRows.some(s => s.ServiceSwitch === 1) ? 1 : 0) : algo.AIIoTTypeSwitch
        const rowFree = svcRows.length > 0 && svcRows.every(s => s.FreeFlag === '1')
        if (svcRows.length === 0) {
            rows.push({
                _type: 'algo-only',
                AlgorithmType: algo.AlgorithmType,
                AIIoTType: algo.AIIoTType,
                AIIoTName: algo.AIIoTName,
                AIIoTTypeSwitch: algoSwitch,
                descr: algo.descr,
                _hasConfig: hasConfig(algo.AlgorithmType),
            })
        } else {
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
                    _rowFree: rowFree,
                    _hasConfig: hasConfig(algo.AlgorithmType),
                    serviceId: sr.serviceId,
                    serviceName: sr.serviceName,
                    description: sr.description,
                    ServiceSwitch: sr.ServiceSwitch,
                    FreeFlag: typeof sr.FreeFlag === 'string' ? sr.FreeFlag : '',
                    PackageID: sr.PackageID || '',
                })
            })
        }
    })
    tableRows.value = rows
}

// 列索引：0=ID 1=算法名称 2=算法描述 3=算法配置 4=关联事件  5=服务ID 6=服务名称 7=服务描述 8=是否支持 9=是否免开通
// a-table 合并单元格：column.onCell 返回 { rowSpan }/{ colSpan }，0 表示不渲染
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
            updateTableRows()
        }
    } finally {
        loading.value = false
    }
}

const getConfigData = async () => {
    if (!props.productInfo.productId || !props.productInfo.categoryId) return
    const result = await getProductDevelopConfigAPI(
        props.productInfo.productId, 6, props.productInfo.companyId, { cacheFor: 0 }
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
            } catch (e) { /* ignore */ }
        }
        // 加载所有算法的能力数据（standard.selected / custom.selected），避免 save 时丢失未打开过配置的算法的能力
        await loadAllCapabilities()
        updateTableRows()
    }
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

async function handleSave() {
    saveLoading.value = true
    try {
        const latest = await getProductDevelopConfigAPI(
            props.productInfo.productId, 6, props.productInfo.companyId, { cacheFor: 0 }
        )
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
            // 确保每个算法在 capabilitySelectedList 中至少有一个 subId 占位项，用于后端删除旧能力记录
            // （即便该算法当前无任何选中能力，也需清理旧记录）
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

const showConfig = ref(false)
const showConfigAlgorithm = ref({})
const showEventConfig = ref(false)
const showEventAlgorithm = ref({})

// 免开通切换：同步到源数据
// 注意：antdv a-switch 的 @change 先于 v-model 的 update:checked 触发，
// 此时 record.FreeFlag 仍是旧值，必须用回调参数 checked（新值）同步，否则开关会弹回原位
function onFreeChange(row, checked) {
    const algo = allAlgorithmList.value.find(a => a.AlgorithmType === row.AlgorithmType)
    if (algo) {
        const sr = (algo.serviceRows || []).find(s => Number(s.serviceId) === Number(row.serviceId))
        if (sr) sr.FreeFlag = checked ? '1' : '0'
    }
    updateTableRows()
}

// 切换服务开关时同步到 algo.serviceRows，再重建表格以更新算法级开关
// 同样必须用回调参数 checked（新值），不能读 row.ServiceSwitch（@change 时还是旧值）
function onServiceSwitchChange(row, checked) {
    const algo = allAlgorithmList.value.find(a => a.AlgorithmType === row.AlgorithmType)
    if (algo) {
        const sr = (algo.serviceRows || []).find(s => Number(s.serviceId) === Number(row.serviceId))
        if (sr) sr.ServiceSwitch = checked ? 1 : 0
    }
    updateTableRows()
}

function openConfig(row) {
    showConfigAlgorithm.value = allAlgorithmList.value.find(a => a.AlgorithmType === row.AlgorithmType) || row
    showConfig.value = true
}

function openEventConfig(row) {
    showEventAlgorithm.value = allAlgorithmList.value.find(a => a.AlgorithmType === row.AlgorithmType) || row
    showEventConfig.value = true
}

const packageVisible = ref(false)
const currentRow = ref(null)
function openPackage(row) {
    currentRow.value = { serviceList: [row] }
    packageVisible.value = true
}

watchEffect(() => {
    if (!props.productInfo.productId || !props.productInfo.categoryId) return
    if (allAlgorithmList.value.length > 0) {
        getConfigData()
    }
    if (props.productInfo.companyId) {
        loadPackageNames(props.productInfo.companyId)
    }
})
initAlgorithmList()

// 表格列配置（合并单元格：算法维度列 0~4 用 rowSpan，服务维度列 5~9 仅 service 行显示）
const columns = computed(() => [
    { key: 'AIIoTType', title: 'ID(AIIoTType)', width: 120, align: 'center', onCell: algoOnCell },
    { key: 'AIIoTName', title: '算法名称', width: 140, align: 'center', onCell: algoOnCell },
    { key: 'descr', title: '算法描述', width: 160, onCell: algoOnCell },
    { key: 'config', title: '算法配置', width: 90, align: 'center', onCell: algoOnCell },
    { key: 'event', title: '关联事件', width: 100, align: 'center', onCell: algoOnCell },
    { key: 'serviceId', title: '服务ID', width: 110, align: 'center', onCell: svcOnCell },
    { key: 'serviceName', title: '服务名称', width: 130, onCell: svcOnCell },
    { key: 'serviceDesc', title: '服务描述', width: 160, onCell: svcOnCell },
    { key: 'ServiceSwitch', title: '是否支持', width: 100, align: 'center', onCell: svcOnCell },
    { key: 'FreeFlag', title: '是否免开通', width: 160, align: 'center', onCell: svcOnCell },
    { key: 'package', title: '绑定套餐', width: 100, align: 'center', onCell: svcOnCell },
])
</script>

<template>
    <a-card>
        <div class="flex items-center justify-between mb-16">
            <span class="text-16 font-medium">算法服务配置</span>
            <a-button type="primary" :loading="saveLoading" @click="handleSave">
                <template #icon><SaveOutlined /></template>
                保存配置
            </a-button>
        </div>

        <a-alert type="warning" :closable="false" class="mb-16"
            title="该模块用于配置端侧算法，请根据设备实际能力配置。" />

        <a-table :data-source="tableRows" :columns="columns" bordered :loading="loading" :row-key="(record) => `${record._type}-${record.AlgorithmType}-${record.serviceId ?? ''}`"
            :scroll="{ x: 1370 }" :pagination="false">
            <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'AIIoTType'">{{ record.AIIoTType }}</template>
                <template v-else-if="column.key === 'AIIoTName'">{{ record.AIIoTName }}</template>
                <template v-else-if="column.key === 'descr'">
                    <span class="text-gray-500">{{ record.descr || '—' }}</span>
                </template>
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
                        :checked-value="1" :un-checked-value="0" @change="(val) => onServiceSwitchChange(record, val)" />
                </template>
                <template v-else-if="column.key === 'FreeFlag'">
                    <template v-if="record._type === 'service'">
                        <a-switch v-model:checked="record.FreeFlag" :checked-value="'1'" :un-checked-value="'0'"
                            :disabled="record.ServiceSwitch !== 1" @change="(val) => onFreeChange(record, val)" />
                    </template>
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

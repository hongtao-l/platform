<script setup>
import { ref, watchEffect, inject, computed } from 'vue'
import { App } from 'antdv-next'
import { getAlgorithmList, getProductAlgorithmCapabilitiesAPI, getAlgorithmEventList, getCustomEventList } from '@/api/productManage/product'
import { applyAlgorithmDefaults } from '../algorithmConfig/algorithmDefaults'

const productDevelopCtx = inject('productDevelop', {})
const { getProductDevelopConfigAPI, saveProductDevelopConfigAPI, disabled: ctxDisabled } = productDevelopCtx
const isDisabled = computed(() => ctxDisabled?.value ?? false)

const { message } = App.useApp()

const { productInfo = {} } = defineProps(["productInfo"])

const saveLoading = ref(false)
const allAlgorithmList = ref([])
const tableRows = ref([])
const allDayDisabled = ref(false)

async function loadAwakeAbility() {
    try {
        const res = await getProductDevelopConfigAPI(1)
        if (res.code !== 0 || !res.data?.configJson) return
        const parsed = JSON.parse(res.data.configJson)
        allDayDisabled.value = (parsed?.DeviceInfo?.AwakeAbility ?? 0) !== 0
        updateTableRows()
    } catch { /* ignore */ }
}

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
                        algo.Config = saved.Config || {}
                        if (saved.ServiceIDs?.length) {
                            (algo.serviceRows || []).forEach(sr => {
                                const svc = saved.ServiceIDs.find(sid => Number(sid.ServiceID) === Number(sr.serviceId))
                                if (svc) sr.ServiceSwitch = svc.ServiceSwitch ?? 0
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
    if (!productInfo?.productId) return
    const tasks = allAlgorithmList.value.map(async algo => {
        if (!algo.AlgorithmType) return
        try {
            const res = await getProductAlgorithmCapabilitiesAPI({
                AIIoTType: algo.AlgorithmType,
                productId: productInfo.productId,
                companyId: productInfo.companyId,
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

// 平台服务扁平化：汇总全部平台算法的服务，按 serviceId 去重（放弃算法维度）
// 某服务只要在任一算法下开启，即视为开启（OR 合并）
function updateTableRows() {
    const map = new Map()
    allAlgorithmList.value.forEach(algo => {
        (algo.serviceRows || []).forEach(sr => {
            const key = Number(sr.serviceId)
            let row = map.get(key)
            if (!row) {
                row = {
                    serviceId: sr.serviceId,
                    serviceName: sr.serviceName,
                    description: sr.description,
                    ServiceSwitch: 0,
                    disabled: key === 300011 && allDayDisabled.value,
                }
                map.set(key, row)
            }
            if (sr.ServiceSwitch === 1) row.ServiceSwitch = 1
        })
    })
    tableRows.value = [...map.values()]
}

const initAlgorithmList = async () => {
    const result = await getAlgorithmList()
    if (result.code === 0 && Array.isArray(result.data)) {
        allAlgorithmList.value = result.data
            .filter(item => item.algorithmType === 2)
            .map(item => ({
                AlgorithmType: item.AIIoTType,
                AIIoTType: item.AIIoTType,
                AIIoTName: item.AIIoTName,
                Config: {},
                standard: { optional: [], selected: [] },
                custom: { optional: [], selected: [] },
                serviceRows: (item.serviceList || []).map(s => ({
                    serviceId: s.serviceId,
                    serviceName: s.serviceName,
                    description: s.descr || '',
                    ServiceSwitch: 0,
                })),
            }))
        updateTableRows()
    }
}

async function handleSave() {
    saveLoading.value = true
    try {
        const latest = await getProductDevelopConfigAPI(6)
        let latestList = []
        if (latest.code === 0 && latest.data?.configJson) {
            try {
                const parsed = JSON.parse(latest.data.configJson)
                latestList = parsed?.AlgorithmInfo?.AlgorithmList || []
            } catch { /* ignore */ }
        }

        // 扁平开关状态：serviceId -> ServiceSwitch
        const flatSwitchMap = {}
        tableRows.value.forEach(r => { flatSwitchMap[Number(r.serviceId)] = r.ServiceSwitch ?? 0 })

        // 已保存配置的扁平开关（基线），用于判断服务是否「关 → 开」
        const savedFlatSwitchMap = {}
        latestList.forEach(entry => {
            (entry.ServiceIDs || []).forEach(sid => {
                const id = Number(sid.ServiceID)
                if (sid.ServiceSwitch === 1) savedFlatSwitchMap[id] = 1
                else if (!(id in savedFlatSwitchMap)) savedFlatSwitchMap[id] = 0
            })
        })
        // 本次由关变开的服务集合
        const openedServices = new Set()
        Object.keys(flatSwitchMap).forEach(key => {
            const svcId = Number(key)
            if ((flatSwitchMap[svcId] ?? 0) === 1 && (savedFlatSwitchMap[svcId] ?? 0) === 0) {
                openedServices.add(svcId)
            }
        })

        // 需要「事件全部勾选」的算法：其下有服务本次由关变开
        const needSelectAlgos = new Set()
        allAlgorithmList.value.forEach(algo => {
            if ((algo.serviceRows || []).some(sr => openedServices.has(Number(sr.serviceId)))) {
                needSelectAlgos.add(algo.AlgorithmType)
            }
        })
        // 拉取这些算法的平台事件，并拉取公司级自定义事件（两者都参与「事件全选」）
        const algoEventMap = {}
        let customEventEntries = []
        if (needSelectAlgos.size > 0) {
            await Promise.all([
                ...[...needSelectAlgos].map(async algoType => {
                    const algo = allAlgorithmList.value.find(a => a.AlgorithmType === algoType)
                    if (!algo?.AIIoTType) return
                    try {
                        const res = await getAlgorithmEventList(algo.AIIoTType)
                        if (res.code === 0) {
                            algoEventMap[algoType] = (res.data || []).map(e => ({
                                EventID: Number(e.eventId),
                                Name: e.eventName || '',
                                Description: e.descr || '',
                            }))
                        }
                    } catch { /* ignore */ }
                }),
                (async () => {
                    try {
                        const res = await getCustomEventList(productInfo.companyId)
                        if (res.code === 0) {
                            customEventEntries = (res.data || []).map(e => ({
                                EventID: Number(e.eventId),
                                Name: e.name || '',
                                Description: e.description || '',
                            }))
                        }
                    } catch { /* ignore */ }
                })(),
            ])
        }

        const mergedList = [...latestList]
        // 反向推导：以扁平服务开关为准，回写到每个包含该服务的算法
        allAlgorithmList.value.forEach(algo => {
            const savedAlgo = latestList.find(a => a.AlgorithmType === algo.AlgorithmType)
            const serviceIDs = (algo.serviceRows || []).map(sr => {
                const svcId = Number(sr.serviceId)
                // 从最新配置中找回原 FreeFlag / PackageID（页面不展示但不可丢失）
                const savedSvc = savedAlgo?.ServiceIDs?.find(sid => Number(sid.ServiceID) === svcId)
                return {
                    ServiceID: svcId,
                    ServiceSwitch: flatSwitchMap[svcId] ?? 0,
                    FreeFlag: typeof savedSvc?.FreeFlag === 'string' ? savedSvc.FreeFlag : '',
                    PackageID: savedSvc?.PackageID ?? '',
                }
            })
            const algoSwitch = serviceIDs.some(s => s.ServiceSwitch === 1) ? 1 : 0
            // 事件：算法关闭 -> 全部勾无；本次有服务关→开 -> 平台事件 + 自定义事件全选；
            // 否则保留已保存事件
            let eventDescriptions = []
            if (algoSwitch === 1) {
                if (needSelectAlgos.has(algo.AlgorithmType)) {
                    // 平台事件 + 自定义事件全选，按 EventID 去重（平台事件优先）
                    const eventMap = new Map()
                    ;(algoEventMap[algo.AlgorithmType] || []).forEach(e => eventMap.set(Number(e.EventID), e))
                    customEventEntries.forEach(e => {
                        if (!eventMap.has(Number(e.EventID))) eventMap.set(Number(e.EventID), e)
                    })
                    eventDescriptions = [...eventMap.values()]
                } else {
                    eventDescriptions = savedAlgo?.EventDescriptions || []
                }
            }
            const newEntry = {
                AlgorithmType: algo.AlgorithmType,
                AIIoTTypeSwitch: algoSwitch,
                EventDescriptions: eventDescriptions,
                ServiceIDs: serviceIDs,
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
        const result = await saveProductDevelopConfigAPI({ configType: 6, configJson, capabilitySelectedList })
        if (result.code !== 0) {
            // 保存失败提示；devComplete 由「保存配置」按钮串行链路（productInfoCard.saveAllConfig）统一调用
            message.error(result.message || '保存失败')
        }
    } finally {
        saveLoading.value = false
    }
}

// 对外暴露保存函数（按钮 DOM 已删除，由壳组件 ref 统一调用）
defineExpose({ saveConfig: handleSave })

watchEffect(() => {
    if (productInfo?.productId && allAlgorithmList.value.length > 0) {
        loadAwakeAbility()
        getConfigData()
    }
})
initAlgorithmList()

const columns = [
    { key: 'serviceId', title: '服务ID', width: 120, align: 'center', dataIndex: 'serviceId' },
    { key: 'serviceName', title: '服务名称', width: 160, dataIndex: 'serviceName' },
    { key: 'description', title: '服务描述', width: 260, ellipsis: true, dataIndex: 'description' },
    { key: 'serviceSwitch', title: '是否支持', width: 110, align: 'center' },
]
</script>

<template>
    <div>
        <a-table :data-source="tableRows" :columns="columns" bordered style="width: 100%"
            :pagination="false" :row-key="(record) => record.serviceId">
            <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'description'">
                    <span class="text-gray-500">{{ record.description || '—' }}</span>
                </template>
                <template v-else-if="column.key === 'serviceSwitch'">
                    <a-switch v-model:checked="record.ServiceSwitch"
                        :checked-value="1" :un-checked-value="0" :disabled="isDisabled || record.disabled" />
                </template>
            </template>
        </a-table>
    </div>
</template>

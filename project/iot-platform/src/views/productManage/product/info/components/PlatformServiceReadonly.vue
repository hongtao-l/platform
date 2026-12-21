<!-- 平台服务列表（只读，仅展示产品支持的服务） -->
<script setup>
import { ref, watchEffect, computed } from "vue"
import { getAlgorithmList, getProductDevelopConfigAPI } from '@/api/productManage/product.js'

const props = defineProps({
    productInfo: { type: Object, default: () => ({}) }
})

const allAlgorithmList = ref([])
const tableRows = ref([])
const hasData = ref(false)

function updateTableRows() {
    // 仅展示产品支持的服务（ServiceSwitch === 1），跨算法按 serviceId 去重
    const map = new Map()
    allAlgorithmList.value.forEach(algo => {
        (algo.serviceRows || []).forEach(sr => {
            if (sr.ServiceSwitch !== 1) return
            const key = Number(sr.serviceId)
            let row = map.get(key)
            if (!row) {
                row = {
                    serviceId: sr.serviceId,
                    serviceName: sr.serviceName,
                    description: sr.description,
                    FreeFlag: typeof sr.FreeFlag === 'string' ? sr.FreeFlag : '',
                }
                map.set(key, row)
            }
            // 任一算法下为免开通，则按免开通展示
            if (sr.FreeFlag === '1') row.FreeFlag = '1'
        })
    })
    tableRows.value = [...map.values()]
}

const columns = computed(() => [
    { title: '服务ID', dataIndex: 'serviceId', key: 'serviceId', width: 110, align: 'center' },
    { title: '服务名称', dataIndex: 'serviceName', key: 'serviceName', width: 160 },
    { title: '服务描述', key: 'serviceDescr', width: 240, ellipsis: true },
    { title: '服务开通方式', key: 'openType', width: 160, align: 'center' },
])

const initData = async () => {
    const result = await getAlgorithmList()
    if (result.code === 0 && Array.isArray(result.data)) {
        const platformAlgos = result.data.filter(item => item.algorithmType === 2)
        if (platformAlgos.length > 0) {
            hasData.value = true
            allAlgorithmList.value = platformAlgos.map(item => ({
                AlgorithmType: item.AIIoTType,
                AIIoTName: item.AIIoTName,
                serviceRows: (item.serviceList || []).map(s => ({
                    serviceId: s.serviceId,
                    serviceName: s.serviceName,
                    description: s.descr || '',
                    ServiceSwitch: 0,
                    FreeFlag: '',
                })),
            }))
        }
    }
}

const getConfigData = async () => {
    if (!props.productInfo.productId || !props.productInfo.categoryId) return
    const result = await getProductDevelopConfigAPI(
        props.productInfo.productId, 6, props.productInfo.companyId
    )
    if (result.code !== 0 || !result.data?.configJson) return
    try {
        const parsed = JSON.parse(result.data.configJson)
        const savedList = parsed?.AlgorithmInfo?.AlgorithmList || []
        const savedMap = {}
        savedList.forEach(s => { savedMap[s.AlgorithmType] = s })

        allAlgorithmList.value.forEach(algo => {
            const saved = savedMap[algo.AlgorithmType]
            if (saved?.ServiceIDs?.length) {
                (algo.serviceRows || []).forEach(sr => {
                    const svc = saved.ServiceIDs.find(sid => Number(sid.ServiceID) === Number(sr.serviceId))
                    if (svc) {
                        sr.ServiceSwitch = svc.ServiceSwitch ?? 0
                        sr.FreeFlag = typeof svc.FreeFlag === 'string' ? svc.FreeFlag : ''
                    }
                })
            }
        })
    } catch { /* ignore */ }
    updateTableRows()
}

watchEffect(() => {
    if (props.productInfo.productId && props.productInfo.categoryId && props.productInfo.companyId && hasData.value) {
        getConfigData()
    }
})
initData()
</script>

<template>
    <a-card v-if="hasData">
        <div class="flex items-center justify-between mb-16">
            <span class="text-16 font-medium">平台服务</span>
        </div>

        <a-table :data-source="tableRows" :columns="columns" bordered :pagination="false"
            :scroll="{ x: 800 }" :row-key="(record) => `service-${record.serviceId}`">
            <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'serviceDescr'">
                    <span class="text-gray-500">{{ record.description || '—' }}</span>
                </template>
                <template v-else-if="column.key === 'openType'">
                    <a-tag v-if="record.FreeFlag === '1'" color="success">免开通</a-tag>
                    <a-tag v-else color="warning">APP购买开通</a-tag>
                </template>
            </template>
        </a-table>
    </a-card>
</template>

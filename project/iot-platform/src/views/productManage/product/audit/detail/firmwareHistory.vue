<!-- 固件版本历史 -->
<script setup>
import { ref, watch, computed } from "vue"
import { getFirmwareGetListAPI } from "@/api/productManage/firmware.js"
import dayjs from "dayjs"

const props = defineProps({
    productId: { type: String, default: "" },
    companyId: { type: String, default: "" },
})

const loading = ref(false)
const tableData = ref([])

async function loadList() {
    if (!props.productId || !props.companyId) return
    loading.value = true
    try {
        const res = await getFirmwareGetListAPI(props.companyId, props.productId)
        if (res.code === 0) {
            tableData.value = res.data ?? []
        }
    } finally {
        loading.value = false
    }
}

watch(() => [props.productId, props.companyId], ([pid, cid]) => { if (pid && cid) loadList() }, { immediate: true })

function formatTime(val) {
    if (!val) return "-"
    return dayjs.unix(val).format("YYYY-MM-DD HH:mm:ss")
}

const columns = computed(() => [
    { title: '固件名称', dataIndex: 'firmwareName', key: 'firmwareName', width: 180, ellipsis: true },
    { title: '固件版本', key: 'firmwareVersion', width: 140 },
    { title: '固件说明', dataIndex: 'descr', key: 'descr', width: 200, ellipsis: true },
    { title: '创建时间', key: 'createdAt', width: 170 },
])
</script>

<template>
    <a-card>
        <div class="text-16 font-medium mb-16">固件版本历史</div>

        <a-table :data-source="tableData" :columns="columns" :loading="loading" bordered :pagination="false"
            :row-key="(record) => record.id ?? record.firmwareName + record.firmwareVersion">
            <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'firmwareVersion'">
                    <span>{{ record.firmwareVersion || '-' }}</span>
                </template>
                <template v-else-if="column.key === 'createdAt'">
                    {{ formatTime(record.createdAt) }}
                </template>
            </template>
        </a-table>
    </a-card>
</template>

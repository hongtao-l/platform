<template>
    <a-form layout="inline" class="search-form">
        <a-form-item>
            <a-space-compact>
                <a-select v-model:value="orderSearchType" style="width: 110px" :options="orderTypeOptions" />
                <a-input v-model:value="form.orderValue" placeholder="请输入工单名称或工单ID" style="width: 160px" allow-clear
                    @press-enter="handleSearch" />
            </a-space-compact>
        </a-form-item>
        <a-form-item>
            <ProductSelect v-model="form.productId" />
        </a-form-item>
        <a-form-item v-if="app.isPlatform">
            <companyAllSelect v-model="form.companyId" />
        </a-form-item>
        <a-form-item>
            <a-select v-model:value="form.testGroupId" placeholder="请选择分配工单组" :options="groupOptions" allow-clear
                style="width: 160px" :field-names="{ label: 'name', value: 'id' }" />
        </a-form-item>
        <a-form-item label="创建时间">
            <a-range-picker v-model:value="form.createdAtRange" value-format="X"
                :placeholder="['开始日期', '截止日期']" style="width: 240px" allow-clear />
        </a-form-item>
        <a-form-item label="使用平台产测">
            <a-select v-model:value="form.produceToolType" placeholder="请选择" allow-clear style="width: 160px"
                :options="produceToolTypeOptions" />
        </a-form-item>
        <a-form-item>
            <a-button type="primary" @click="handleSearch">
                <template #icon><SearchOutlined /></template>
                查询
            </a-button>
            <a-button class="ml-12" @click="handleReset">
                <template #icon><ReloadOutlined /></template>
                重置
            </a-button>
        </a-form-item>
    </a-form>
</template>

<script setup>
import { ref } from 'vue'
import { SearchOutlined, ReloadOutlined } from '@antdv-next/icons'
import ProductSelect from '@/components/searchSelect/productSelect.vue'
import companyAllSelect from '@/components/searchSelect/companyAllSelect.vue'
import { getGroupListAllAPI } from '@/api/production/group'
import { getEndTimeStamp } from '@/utils/index.js'
import { useAppStore } from "@/stores/app.js";

const app = useAppStore()
const groupOptions = ref([])
const orderTypeOptions = [
    { label: '工单名称', value: 'orderName' },
    { label: '工单ID', value: 'orderId' },
]
const produceToolTypeOptions = [
    { label: '是', value: 1 },
    { label: '否', value: 2 },
]

async function getGroupList() {
    const result = await getGroupListAllAPI()
    if (result.code === 0) {
        groupOptions.value = result.data
    }
}
getGroupList()

const emit = defineEmits(['search'])

const orderSearchType = ref('orderName')

const form = defineModel({
    default: () => ({
        orderValue: '',
        productId: '',
        companyId: '',
        testGroupId: '',
        produceToolType: undefined,
        createdAtRange: null,
    })
})

function handleSearch() {
    const { orderValue, createdAtRange, ...rest } = form.value
    const searchParams = {
        ...rest
    }
    searchParams[orderSearchType.value] = orderValue;
    // 创建时间区间：value-format="X" 返回秒级时间戳，截止日期加 24h 覆盖当天
    if (createdAtRange?.length === 2) {
        searchParams.startTime = Number(createdAtRange[0])
        searchParams.endTime = getEndTimeStamp(Number(createdAtRange[1]))
    }
    emit('search', searchParams)
}

function handleReset() {
    form.value = {
        orderValue: '',
        productId: undefined,
        companyId: '',
        testGroupId: '',
        groupId: '',
        produceToolType: undefined,
        createdAtRange: null,
    }
    handleSearch()
}
</script>

<style scoped lang="scss">
.search-form {
    display: flex;
    flex-wrap: wrap;
    row-gap: 12px;
}
</style>

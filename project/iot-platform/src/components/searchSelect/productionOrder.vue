<template>
    <a-space-compact style="width: 100%">
        <a-select v-model:value="orderType" @change="orderId = ''" :style="typeSelectStyle" :options="orderTypeOptions" />
        <a-select :style="searchStyle" v-if="orderType == '1'" :disabled="props.disabled" v-model:value="orderId" allow-clear show-search
            :option-filter-prop="['orderName', 'orderId']" :field-names="{ label: 'orderName', value: 'orderId' }" placeholder="可输入工单名称或工单Id查询" @change="e => emit('change', e)" :options="orderList" />
        <a-input v-else v-model:value="orderId" placeholder="请输入工单Id" @change="e => emit('change', e.target?.value ?? '')"
            :style="searchStyle" />
    </a-space-compact>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { getProduceOrderAll } from "@/api/production/order.js";

const props = defineProps({
    disabled: { type: Boolean, default: false },
    productId: { default: '' }, // 不限定类型：产品ID既有字符串也有数字来源，避免类型告警
    type1Label: { type: String, default: '' },
    type2Label: { type: String, default: '' },
    typeSelectWidth: { type: Number, default: 120 },
    searchWidth: { type: Number, default: 250 },
    // 是否包含虚拟工单（is_virtual=1 的历史迁移虚拟工单）。
    // 默认 false：所有「选择/筛选工单」入口都排除虚拟工单；仅 License 查询传 true，
    // 因为历史迁移设备的 License 挂在虚拟工单下，需要能按该工单筛选。
    includeVirtual: { type: Boolean, default: false },
    // 平台账号：按顶部所选企业取生产工单；不传则由接口回退到登录企业
    companyId: { type: String, default: '' },
})
const typeSelectStyle = computed(() => ({ width: `${props.typeSelectWidth}px` }))
const searchStyle = computed(() => ({ width: `${props.searchWidth}px` }))
const orderType = ref('1')
const orderId = defineModel()
const emit = defineEmits(['change'])
const orderList = ref([]);

// 由 label props 动态派生类型下拉 options（skill 推荐 :options 写法）
const orderTypeOptions = computed(() => [
    { value: '1', label: props.type1Label || '生产工单' },
    { value: '2', label: props.type2Label || '工单Id' },
])

async function getOrderList() {
    const result = await getProduceOrderAll({
        productId: props.productId || undefined,
        includeVirtual: props.includeVirtual ? 1 : undefined,
        companyId: props.companyId || undefined,
    });
    if ((result.code == 0) && result.data && Array.isArray(result.data)) {
        orderList.value = result.data;
    }
}

watch(() => [props.productId, props.companyId], () => {
    orderId.value = ''
    orderList.value = []
    getOrderList()
})

getOrderList()
</script>

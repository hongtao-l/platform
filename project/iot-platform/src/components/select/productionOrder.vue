<template>

    <a-select :mode="multiple ? 'multiple' : undefined" :disabled="disabled" v-model:value="orderId" allow-clear show-search
        :option-filter-prop="['orderName', 'orderId']" :field-names="{ label: 'orderName', value: 'orderId' }" placeholder="可输入工单名称或工单Id查询" @change="e => emit('change', e)" :options="orderList" />

</template>

<script setup>
import { ref } from 'vue';
import { getProduceOrderAll } from "@/api/production/order";
const { disabled, multiple = false } = defineProps(['disabled', 'multiple'])
const orderId = defineModel()
const emit = defineEmits(['change'])
const orderList = ref([]);

async function getOrderList() {
    const result = await getProduceOrderAll();
    if ((result.code == 0) && result.data && Array.isArray(result.data)) {
        console.log(result.data, '？？')
        orderList.value = result.data;
    }
}
getOrderList()
</script>

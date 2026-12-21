<template>
    <a-select v-model:value="orderId" allow-clear show-search placeholder="请选择生产工单"
        :loading="loading" :disabled="disabled" :options="orderOptions" style="width: 100%"
        :option-filter-prop="['label', 'value']" />
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { getProduceOrdersForGift } from '@/api/packages/packageGift.js'

const props = defineProps({
    companyId: { type: String, default: '' },
    disabled: { type: Boolean, default: false },
})

const orderId = defineModel()

const loading = ref(false)
const allOptions = ref([])

// 只显示工单名称（查询项原始样式）
const orderOptions = computed(() => allOptions.value.map(item => ({
    value: item.orderId,
    label: item.orderName,
})))

async function fetchOrders() {
    loading.value = true
    try {
        const res = await getProduceOrdersForGift(
            props.companyId ? { companyId: props.companyId } : {}
        )
        if (res.code === 0) {
            allOptions.value = res.data?.list || []
        }
    } catch { /* ignore */ } finally {
        loading.value = false
    }
}

// companyId 变化时重新拉取，同时清空选中值
watch(() => props.companyId, () => {
    orderId.value = ''
    fetchOrders()
}, { immediate: true })
</script>

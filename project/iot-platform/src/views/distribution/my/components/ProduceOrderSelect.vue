<script setup>
import { ref, watch, computed } from 'vue'
import { listProduceOrders } from '@/api/distribution/my.js'

const props = defineProps(['disabled', 'productId', 'companyId'])

const orderId = defineModel()
const emit = defineEmits(['change'])

const orderList = ref([])
const loading = ref(false)

function formatLabel(item) {
    const base = `${item.produceOrderName}（${item.licenseCount ?? 0}台）`
    return item.isDistributed ? `${base} - 已配置` : base
}

// skill 推荐 :options 写法（disabled 选项直接在 option 上标记）
const orderOptions = computed(() => orderList.value.map(item => ({
    value: item.produceOrderId,
    label: formatLabel(item),
    disabled: !!item.isDistributed,
})))

async function loadOrderList() {
    if (!props.productId) {
        orderList.value = []
        return
    }
    loading.value = true
    try {
        const res = await listProduceOrders(props.productId, props.companyId || undefined)
        if (res.code === 0 && Array.isArray(res.data)) {
            orderList.value = res.data
        }
    } finally {
        loading.value = false
    }
}

function handleChange(val) {
    const order = orderList.value.find(item => item.produceOrderId === val) || null
    emit('change', val, order)
}

watch(() => props.productId, (val) => {
    if (val) {
        orderId.value = ""
        loadOrderList()
    } else {
        orderList.value = []
    }
}, { immediate: true })

// 平台切换企业后重新加载该企业的生产批次
watch(() => props.companyId, () => {
    orderId.value = ""
    loadOrderList()
})
</script>

<template>
    <a-select v-model:value="orderId" placeholder="可输入工单名称或工单Id查询" show-search allow-clear
        :option-filter-prop="['label', 'value']" :loading="loading" :disabled="props.disabled || !props.productId"
        class="w-full" :options="orderOptions" @change="handleChange" />
</template>

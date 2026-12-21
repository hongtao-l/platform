<script setup>
import { h } from 'vue'
import { getProduceOrdersForGift } from '@/api/packages/packageGift.js'

const props = defineProps({
    modelValue: { type: String, default: '' },
    companyId: { type: String, default: '' },
    disabled: { type: Boolean, default: false },
})

const emit = defineEmits(['update:modelValue', 'change', 'clear'])

const loading = ref(false)
const allOptions = ref([])

// 由数据派生 select options（skill 推荐 :options 写法）
const orderOptions = computed(() => allOptions.value.map(item => ({
    value: item.orderId,
    label: `${item.orderId} | ${item.orderName}`,
})))

// 当前选中的完整工单信息
const selectedInfo = computed(() =>
    allOptions.value.find(o => o.orderId === props.modelValue) || null
)

// 自定义下拉选项渲染（skill optionRender 写法：prop 形式收到 { option, info }，真实选项在 option.value/data）
function optionRender({ option }) {
    const item = allOptions.value.find(o => o.orderId === option.value)
    if (!item) return null
    return h('div', { class: 'flex justify-between items-center gap-12' }, [
        h('span', { class: 'font-500' }, item.orderId),
        h('span', { class: 'text-gray-500 text-12 flex-1 truncate' }, item.orderName),
        h('span', { class: 'text-gray-400 text-12' }, item.productName),
        h('span', { class: 'text-primary text-12' }, `License: ${item.licenseCount}个`),
    ])
}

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
    fetchOrders()
}, { immediate: true })

function handleChange(orderId) {
    emit('update:modelValue', orderId)
    const info = allOptions.value.find(o => o.orderId === orderId)
    if (info) emit('change', info)
}

function handleClear() {
    emit('update:modelValue', '')
    emit('clear')
}
</script>

<template>
    <div class="produce-order-select" style="width: 100%;">
        <a-select
            :value="modelValue"
            show-search
            :option-filter-prop="['label', 'value']"
            allow-clear
            :loading="loading"
            :disabled="disabled"
            placeholder="请选择生产工单"
            style="width: 100%;"
            @change="handleChange"
            @clear="handleClear"
            :options="orderOptions"
            :option-render="optionRender"
        ></a-select>

        <!-- 选中摘要 -->
        <div v-if="selectedInfo" class="selected-summary mt-8 px-12 py-8 rounded-4 bg-blue-50 text-13 text-gray-600 flex items-center gap-8 flex-wrap">
            <span class="font-500">已选工单：</span>
            <span>{{ selectedInfo.orderId }}</span>
            <span class="text-gray-400">|</span>
            <span>{{ selectedInfo.orderName }}</span>
            <span class="text-gray-400">|</span>
            <span>{{ selectedInfo.productName }}</span>
            <span class="text-gray-400">|</span>
            <span class="text-primary font-500">共 {{ selectedInfo.licenseCount }} 个 License</span>
        </div>
    </div>
</template>

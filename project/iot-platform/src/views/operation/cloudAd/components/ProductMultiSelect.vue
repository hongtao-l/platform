<template>
    <a-select
        v-model:value="value"
        mode="multiple"
        show-search
        allow-clear
        :options="options"
        :loading="loading"
        :filter-option="filterOption"
        :max-tag-count="6"
        :placeholder="placeholder"
        style="width: 100%"
        @focus="ensureLoaded"
    />
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { request } from '@/utils/request.js'

/**
 * 产品多选（运营平台视角，跨企业）
 * 现有 searchSelect/productSelect.vue 是单选且强依赖 companyId，运营后台不可用；
 * 这里直接调 POST /product/list（不传 companyId = 全平台），前端本地过滤。
 */
const props = defineProps({
    modelValue: { type: Array, default: () => [] },
    // 编辑回显：列表/打开抽屉时已带出的 { id, name }，避免全量产品未加载时丢失展示
    selectedOptions: { type: Array, default: () => [] },
    placeholder: { type: String, default: '请输入产品名称或产品ID搜索' },
})
const emit = defineEmits(['update:modelValue'])

const value = computed({
    get: () => props.modelValue || [],
    set: (v) => emit('update:modelValue', v || []),
})

const productOptions = ref([])
const loading = ref(false)
let loaded = false

async function ensureLoaded() {
    if (loaded || loading.value) return
    loading.value = true
    try {
        const res = await request.Post('/product/list', {}, { meta: {} })
        if (res.code === 0) {
            productOptions.value = (res.data?.list || []).map((p) => ({
                value: p.productId,
                label: `${p.productName || p.productId}(${p.productId})`,
            }))
            loaded = true
        }
    } finally {
        loading.value = false
    }
}

// 已选但不在产品目录中的历史值用 selectedOptions 兜底展示
const options = computed(() => {
    const list = [...productOptions.value]
    const exists = new Set(list.map((i) => i.value))
    for (const item of props.selectedOptions || []) {
        if (item?.id && !exists.has(item.id)) {
            list.unshift({ value: item.id, label: `${item.name || item.id}(${item.id})` })
            exists.add(item.id)
        }
    }
    return list
})

function filterOption(input, option) {
    const keyword = String(input || '').trim().toLowerCase()
    if (!keyword) return true
    return String(option.label || '').toLowerCase().includes(keyword)
}

onMounted(() => {
    if (props.modelValue?.length) ensureLoaded()
})
</script>

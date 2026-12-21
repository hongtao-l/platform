<template>
    <a-space-compact>
        <a-select v-model:value="searchType" style="width: 110px" :options="searchTypeOptions" @change="handleTypeChange" />
        <a-select v-if="searchType === 'name'" v-model:value="modelValue" allow-clear show-search
            :option-filter-prop="['label', 'value']"
            :placeholder="placeholder" style="width: 200px" :options="options" />
        <a-input v-else v-model:value="modelValue" placeholder="请输入企业ID" allow-clear style="width: 200px" />
    </a-space-compact>
</template>

<script setup>
import { ref } from 'vue'

const props = defineProps({
    options: { type: Array, default: () => [] },
    placeholder: { type: String, default: '请选择企业' },
})

const modelValue = defineModel({ type: [String, Number], default: '' })

const searchType = ref('name')
const searchTypeOptions = [
    { label: '企业名称', value: 'name' },
    { label: '企业ID', value: 'id' },
]

// 切换类型时清空已选值
const handleTypeChange = () => {
    modelValue.value = ''
}
</script>

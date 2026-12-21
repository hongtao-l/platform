<template>
    <a-select
        v-model:value="packageId"
        allow-clear
        show-search
        :option-filter-prop="['name', 'packageId']"
        :field-names="{ label: 'name', value: 'packageId' }"
        placeholder="可输入套餐名称或套餐ID查询"
        :disabled="disabled"
        v-bind="$attrs"
        :options="packageList"
    >
    </a-select>
</template>

<script setup>
import { getAllPackages } from '@/api/packages/package.js'
import { ref, watch } from 'vue'

const packageId = defineModel()
const { companyId, disabled = false } = defineProps(['companyId', 'disabled'])

const packageList = ref([])

async function loadPackages() {
    try {
        const res = await getAllPackages( companyId )
        if (res.code === 0) {
            const list = res.data?.list || res.data || []
            packageList.value = list
        }
    } catch { /* ignore */ }
}

watch(() => companyId, () => loadPackages(), { immediate: true })
</script>

<template>
    <a-select :disabled="disabled" v-model:value="companyId" allow-clear show-search
        :option-filter-prop="['name', 'companyId']" :placeholder="placeholder" @change="handleChange"
        :options="companyList.map(item => ({ ...item, label: item.name, value: item.companyId }))" />
</template>

<script setup>
import { getAllCompanies } from '@/api/company.js';
import { ref } from 'vue';
const { disabled = false, placeholder = "可输入企业名称或企业Id查询" } = defineProps(['disabled', 'placeholder'])
const companyId = defineModel()
const emit = defineEmits(['change'])
const companyList = ref([]);
async function getCompanyList() {
    const result = await getAllCompanies();
    if (result.code == 0 && result.data) {
        const data = (result.data.list || []).map(item => ({ companyId: item.companyId, name: item.companyName }));
        companyList.value = data;
    }
}
function handleChange(companyId) {
    const company = companyList.value.find(e => e.companyId === companyId)
    emit('change', { ...company })
}
getCompanyList()
</script>

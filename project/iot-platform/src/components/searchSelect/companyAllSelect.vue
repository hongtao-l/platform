<template>
    <div class="flex items-center w-full">
        <a-select v-model:value="companyType" @change="companyId = ''" style="width: 100px;" class="shrink-0"
            :options="companyTypeList.map(item => ({ ...item, label: item.label, value: item.value }))" />
        <a-select class="flex-1 min-w-0" v-if="companyType == '1'" v-model:value="companyId" allow-clear show-search
            :option-filter-prop="['name', 'companyId']" :placeholder="placeholder"
            :options="companyList.map(item => ({ ...item, label: item.name, value: item.companyId }))" />
        <a-input v-else v-model:value="companyId" placeholder="请输入企业Id" class="flex-1 min-w-0" />
    </div>
</template>

<script setup>
import { getAllCompanies } from '@/api/company.js';
import { ref } from 'vue';
const {
    placeholder = "可输入企业名称或企业Id查询",
    companyTypeList = [{ value: '1', label: '企业名称' }, { value: '2', label: '企业Id' }],
} = defineProps(['companyTypeList', 'placeholder'])
const companyType = ref('1')
const companyId = defineModel()
const companyList = ref([]);
async function getCompanyList() {
    const result = await getAllCompanies();
    if (result.code == 0 && result.data) {
        const data = (result.data.list || []).map(item => ({ companyId: item.companyId, name: item.companyName }));
        companyList.value = data;
    }
}
getCompanyList()
</script>

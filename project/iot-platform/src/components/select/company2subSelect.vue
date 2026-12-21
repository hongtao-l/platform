<template>

    <a-select :mode="multiple ? 'multiple' : undefined" :disabled="disabled" v-model:value="companyId" allow-clear show-search
        :option-filter-prop="['name', 'companyId']" :field-names="{ label: 'name', value: 'companyId' }" placeholder="可输入企业名称或企业Id查询" @change="handleChange" :options="companyList" />
</template>

<script setup>
import { getRelatedCompanies } from '@/api/company/cooperation.js';
import { ref } from 'vue';
import { useAppStore } from "@/stores/app";
const { disabled, multiple = false, disabledIdList = [] } = defineProps(['disabled', 'multiple', 'disabledIdList'])
const companyId = defineModel()
const emit = defineEmits(['change'])
const companyList = ref([]);
const app = useAppStore()

async function getCompanyList() {
    const result = await getRelatedCompanies();
    if (result.code == 0 && result.data) {
        // 合并 subCompanies 和 partnerCompanies，去除重复的 companyId
        const subList = result.data.subCompanies || [];
        const partnerList = result.data.partnerCompanies || [];
        const seen = new Map();
        for (const item of [...subList, ...partnerList]) {
            if (!seen.has(item.companyId) && item.companyId !== app.companyId) {
                seen.set(item.companyId, { companyId: item.companyId, name: item.companyName, disabled: disabledIdList.includes(item.companyId) });
            }
        }
        let data = Array.from(seen.values());
        companyList.value = data;
    }
}
function handleChange(companyId) {
    if (Array.isArray(companyId)) {
        const companys = companyList.value.filter(e => companyId.includes(e.companyId))
        emit('change', companys)
    } else {
        const company = companyList.value.find(e => e.companyId === companyId)
        emit('change', { ...company })
    }
}

getCompanyList()
</script>

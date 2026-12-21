<template>

    <a-select v-bind="attrs" :mode="multiple ? 'multiple' : undefined" :disabled="disabled" v-model:value="companyId" allow-clear show-search
        :option-filter-prop="['name', 'companyId']" :field-names="{ label: 'name', value: 'companyId' }" :placeholder="placeholder" @change="handleChange" :options="companyList" />
</template>

<script setup>
import { getRelatedCompanies } from '@/api/company/cooperation.js';
import { ref, useAttrs } from 'vue';
import { useAppStore } from "@/stores/app";

// 不自动透传根属性，改为显式 v-bind="attrs" 到 a-select，
// 这样父组件传入的 class（如 w-300）/style 等会精确落到 select 上
defineOptions({ inheritAttrs: false })
const attrs = useAttrs()
const { disabled, multiple = false, disabledIdList = [], placeholder = "可输入企业名称或企业Id查询", includeSelf = false } = defineProps(['disabled', 'multiple', 'disabledIdList', 'placeholder', 'includeSelf'])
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
        const seen = new Set();
        let data = [];
        for (const item of subList) {
            if (!seen.has(item.companyId)) {
                seen.add(item.companyId);
                data.push({ companyId: item.companyId, name: item.companyName, disabled: disabledIdList.includes(item.companyId) });
            }
        }
        for (const item of partnerList) {
            if (!seen.has(item.companyId)) {
                seen.add(item.companyId);
                data.push({ companyId: item.companyId, name: item.companyName, disabled: disabledIdList.includes(item.companyId) });
            }
        }
        if (includeSelf && app.companyId) {
            const selfExists = data.some(item => item.companyId === app.companyId)
            if (!selfExists) {
                data = [{ companyId: app.companyId, name: app.companyInfo?.name || app.companyId, disabled: disabledIdList.includes(app.companyId) }, ...data]
            }
        }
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

<template>
    <a-space-compact style="width: 100%">
        <a-select v-model:value="companyType" @change="companyId = ''" :style="typeSelectStyle" :options="companyTypeOptions" />
        <a-select :style="searchStyle" v-if="companyType == '1'" :disabled="disabled" v-model:value="companyId" allow-clear show-search
            :option-filter-prop="['name', 'companyId']" :field-names="{ label: 'name', value: 'companyId' }" :placeholder="placeholder" @change="e => emit('change', e)" :options="companyList" />
        <a-input v-else v-model:value="companyId" placeholder="请输入企业Id" @change="e => emit('change', e.target?.value ?? '')"
            :style="searchStyle" />
    </a-space-compact>
</template>

<script setup>
import { ref, computed } from 'vue'
import { getRelatedCompanies } from '@/api/company/cooperation.js';
import { useAppStore } from "@/stores/app";
const props = defineProps(['disabled', 'type1Label', 'type2Label', 'placeholder', 'includeSelf', 'typeSelectWidth', 'searchWidth'])
const {
    placeholder = "可输入企业名称或企业Id查询",
    disabled,
    // 类型下拉两个选项的 label（值固定为 1/2）
    type1Label = '企业名称',
    type2Label = '企业Id',
    includeSelf = false
} = props
const typeSelectStyle = computed(() => ({ width: `${props.typeSelectWidth ?? 110}px`, flex: '0 0 auto' }))
const searchStyle = computed(() => (props.searchWidth ? { width: `${props.searchWidth}px`, flex: '0 0 auto' } : { flex: '1 1 auto', minWidth: 0 }))
const companyType = ref('1')
const app = useAppStore()
const companyId = defineModel()
const emit = defineEmits(['change'])
const companyList = ref([]);

// 由 label props 动态派生类型下拉 options（skill 推荐 :options 写法）
const companyTypeOptions = computed(() => [
    { value: '1', label: type1Label },
    { value: '2', label: type2Label },
])

async function getCompanyList() {
    const result = await getRelatedCompanies();
    if (result.code == 0 && result.data) {
        // 合并 subCompanies 和 partnerCompanies，去除重复的 companyId
        const subList = result.data.subCompanies || [];
        const partnerList = result.data.partnerCompanies || [];
        const seen = new Set();
        let data = [];
        // 先处理 subCompanies
        for (const item of subList) {
            if (!seen.has(item.companyId)) {
                seen.add(item.companyId);
                data.push({ companyId: item.companyId, name: item.companyName });
            }
        }
        // 再处理 partnerCompanies
        for (const item of partnerList) {
            if (!seen.has(item.companyId)) {
                seen.add(item.companyId);
                data.push({ companyId: item.companyId, name: item.companyName });
            }
        }
        if (includeSelf && app.companyId) {
            const selfExists = data.some(item => item.companyId === app.companyId)
            if (!selfExists) {
                data = [{ companyId: app.companyId, name: app.companyInfo?.name || app.companyId }, ...data]
            }
        }
        companyList.value = data;
    }
}
getCompanyList()
</script>

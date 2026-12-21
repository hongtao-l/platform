<template>
    <a-space-compact style="width: 100%">
        <a-select v-model:value="companyType" @change="companyId = ''" :style="typeSelectStyle" :options="companyTypeOptions" />
        <a-select :style="searchStyle" v-if="companyType == '1'" :disabled="disabled" v-model:value="companyId" allow-clear show-search
            :option-filter-prop="['companyName', 'companyId']" :field-names="{ label: 'companyName', value: 'companyId' }" :placeholder="placeholder" @change="e => emit('change', e)" :options="companyList" />
        <a-input v-else v-model:value="companyId" placeholder="请输入企业Id" @change="e => emit('change', e.target?.value ?? '')"
            :style="searchStyle" />
    </a-space-compact>
</template>

<script setup>
import { ref, computed } from 'vue'
import { getRelatedCompanies } from '@/api/company/cooperation.js'

const props = defineProps(['disabled', 'type1Label', 'type2Label', 'placeholder', 'typeSelectWidth', 'searchWidth'])

const {
    placeholder = "可输入合作企业名称或企业Id查询",
    disabled,
    // 类型下拉两个选项的 label（值固定为 1/2）
    type1Label = '合作企业',
    type2Label = '企业Id',
} = props
const typeSelectStyle = computed(() => ({ width: `${props.typeSelectWidth ?? 110}px` }))
const searchStyle = computed(() => ({ width: `${props.searchWidth ?? 250}px` }))

const companyType = ref('1')
const companyId = defineModel()
const emit = defineEmits(['change'])
const companyList = ref([])

// 由 label props 动态派生类型下拉 options（skill 推荐 :options 写法）
const companyTypeOptions = computed(() => [
    { value: '1', label: type1Label },
    { value: '2', label: type2Label },
])

async function getCompanyList() {
    const res = await getRelatedCompanies()
    if (res.code !== 0) return

    // 直接用 fieldNames 映射原始字段，无需二次遍历
    companyList.value = res.data?.partnerCompanies || []
}

getCompanyList()

// 暴露刷新方法：添加合作企业后由外部调用，重新拉取合作企业列表
defineExpose({ reload: getCompanyList })
</script>

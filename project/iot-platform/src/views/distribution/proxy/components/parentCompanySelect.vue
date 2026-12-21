<template>
    <div class="flex items-center">
        <a-select v-model:value="companyType" @change="handleCompanyTypeChange" :style="typeSelectStyle" :options="companyTypeOptions" />
        <a-select :style="searchStyle" v-if="companyType == '1'" :disabled="disabled" v-model:value="companyId" allow-clear show-search
            :option-filter-prop="['label', 'value']" :placeholder="placeholder" @change="e => emit('change', e)" :options="companyOptions" />
        <a-input v-else v-model:value="companyId" placeholder="请输入企业Id" @change="e => emit('change', e.target?.value ?? '')"
            :style="searchStyle" />
    </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { getParentAndPartnerCompanies } from '@/api/company/cooperation.js'

// companyId：平台账号传「当前所选企业」用于取它的上级/合作企业；
// 不传（企业账号）则由接口回退到登录账号自身企业。
const props = defineProps(['disabled', 'type1Label', 'type2Label', 'placeholder', 'typeSelectWidth', 'searchWidth', 'companyId'])
const {
    placeholder = "可输入企业名称或企业Id查询",
    // 类型下拉两个选项的 label（值固定为 1/2）
    type1Label = '上级分销',
    type2Label = '企业Id',
} = props
const typeSelectStyle = computed(() => ({ width: `${props.typeSelectWidth ?? 110}px` }))
const searchStyle = computed(() => ({ width: `${props.searchWidth ?? 250}px` }))

const companyType = ref('1')
const companyId = defineModel()
const emit = defineEmits(['change'])

// 切换查询类型时清空已选值（模板内联赋值会因解包失效，统一走函数）
function handleCompanyTypeChange() {
    companyId.value = ''
    emit('change', '')
}

// 由 label props 动态派生类型下拉 options（skill 推荐 :options 写法）
const companyTypeOptions = computed(() => [
    { value: '1', label: type1Label },
    { value: '2', label: type2Label },
])
const companyOptions = computed(() => companyList.value.map(item => ({
    value: item.companyId,
    label: item.companyName,
})))

const companyList = ref([])

async function getCompanyList() {
    // 平台账号：按所选企业取上级/合作企业；未选企业时传 undefined，由接口按平台范围返回
    const result = await getParentAndPartnerCompanies(props.companyId || undefined)
    if (result.code == 0 && result.data && Array.isArray(result.data)) {
        companyList.value = result.data
    }
}

// 顶部企业作用域变化：清空已选上级并重新加载选项，避免沿用其它企业的上级
watch(
    () => props.companyId,
    () => {
        companyId.value = ''
        emit('change', '')
        getCompanyList()
    }
)

getCompanyList()
</script>

<template>
    <a-space-compact style="width: 100%">
        <a-select v-model:value="searchType" @change="handleTypeChange" :style="typeSelectStyle"
            :options="companyTypeOptions" />
        <a-cascader v-if="searchType === '1'" v-model:value="selected" :options="options"
            :field-names="{value:'companyId',label:'name',children:'children'}" expand-trigger="hover"
            :placeholder="placeholder" show-search allow-clear :style="searchStyle" @change="handleChange" />
        <a-input v-else v-model:value="inputId" :placeholder="inputPlaceholder" :style="searchStyle"
            @change="handleInputChange" />
    </a-space-compact>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { getRelatedCompanies } from '@/api/company/cooperation.js'

const props = defineProps(['placeholder', 'inputPlaceholder', 'companyTypeList', 'type1Label', 'type2Label', 'typeSelectWidth', 'searchWidth', 'companyId', 'platformAll'])

const {
    placeholder = '请选择企业',
    inputPlaceholder = '请输入企业Id',
    // 兼容旧调用方：传入 companyTypeList 数组时优先使用（原 element 版契约）
    companyTypeList = null,
    // 类型下拉两个选项的 label（值固定为 1/2），companyTypeList 未传时使用
    type1Label = '分销下级',
    type2Label = '企业ID',
} = props
const typeSelectStyle = computed(() => ({ width: `${props.typeSelectWidth ?? 110}px` }))
const searchStyle = computed(() => ({ width: `${props.searchWidth ?? 250}px` }))

const modelValue = defineModel({ type: String, default: '' })
const companyType = defineModel('companyType', { type: Number, default: null })
const emit = defineEmits(['change'])

// 类型下拉 options：companyTypeList 优先（旧契约），否则由 type1Label/type2Label 派生（skill 推荐 :options 写法）
const companyTypeOptions = computed(() => {
    if (Array.isArray(companyTypeList) && companyTypeList.length > 0) return companyTypeList
    return [
        { value: '1', label: type1Label },
        { value: '2', label: type2Label },
    ]
})

const searchType = ref('1')
const selected = ref([])
const inputId = ref('')
const options = ref([])

function handleTypeChange() {
    modelValue.value = ''
    companyType.value = null
    selected.value = []
    inputId.value = ''
    emit('change', null)
}

async function loadOptions() {
    const res = await getRelatedCompanies(props.companyId || undefined, !!props.platformAll)
    if (res.code !== 0) return

    const data = res.data || {}

    const partnerList = (data.partnerCompanies || []).map(c => ({
        ...c,
        name: c.companyName || c.companyId,
        type: 'partner',
        leaf: true,
    }))

    const subList = (data.subCompanies || []).map(c => ({
        ...c,
        name: c.companyName || c.companyId,
        type: 'sub',
        leaf: true,
    }))

    options.value = [
        {
            companyId: '__partner__',
            name: '合作企业',
            children: partnerList,
            leaf: false
        },
        {
            companyId: '__sub__',
            name: '下级企业',
            children: subList,
            leaf: false
        },
    ]
}

function handleChange(val) {
    if (val && val.length === 2) {
        modelValue.value = val[1]
        companyType.value = val[0] === '__partner__' ? 1 : 2
        const group = options.value.find(g => g.companyId === val[0])
        const company = group?.children?.find(c => c.companyId === val[1])
        emit('change', { companyId: val[1], companyType: companyType.value, ...company })
    } else {
        modelValue.value = ''
        companyType.value = null
        emit('change', null)
    }
}

function handleInputChange(e) {
    const val = e?.target?.value ?? ''
    modelValue.value = val
    companyType.value = null
    emit('change', val)
}

// 外部 v-model 变化时同步 cascader 选中值
watch(modelValue, (val) => {
    if (!val) {
        selected.value = []
        inputId.value = ''
        return
    }
    if (searchType.value === '2') {
        inputId.value = val
        return
    }
    for (const group of options.value) {
        const found = group.children?.find(c => c.companyId === val)
        if (found) {
            selected.value = [group.companyId, val]
            return
        }
    }
    selected.value = []
}, { immediate: true })

// 平台切换企业后重新加载该企业的下级/合作企业
watch(() => props.companyId, () => {
    modelValue.value = ''
    companyType.value = null
    selected.value = []
    inputId.value = ''
    loadOptions()
})

// 平台「全平台选择」模式切换时重新加载
watch(() => props.platformAll, () => {
    modelValue.value = ''
    companyType.value = null
    selected.value = []
    inputId.value = ''
    loadOptions()
})

loadOptions()
</script>

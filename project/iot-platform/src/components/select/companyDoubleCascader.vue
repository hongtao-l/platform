<template>
    <span v-if="preview" class="color-#303133">{{ displayName }}</span>
    <a-cascader v-else v-model:value="selected" :options="options" :field-names="cascaderFieldNames"
        :placeholder="placeholder" show-search allow-clear expand-trigger="hover" class="w-full"
        @change="handleChange" />
</template>

<script setup>
import { ref, watch, computed } from 'vue'
import { getRelatedCompanies } from '@/api/company/cooperation.js'

const props = defineProps(['placeholder', 'preview', 'companyId', 'platformAll'])
const { placeholder = '', preview = false } = props

const modelValue = defineModel({ type: String, default: '' })
const companyType = defineModel('companyType', { type: Number, default: null })
const emit = defineEmits(['change'])

const selected = ref([])
const options = ref([])

const cascaderFieldNames = {
    value: 'companyId',
    label: 'name',
    children: 'children',
}

async function loadOptions() {
    const res = await getRelatedCompanies(props.companyId || undefined, !!props.platformAll)
    if (res.code !== 0) return

    const data = res.data || {}

    const partnerList = (data.partnerCompanies || []).map(c => ({
        ...c,
        name: c.companyName || c.companyId,
        type: 'partner',
    }))

    const subList = (data.subCompanies || []).map(c => ({
        ...c,
        name: c.companyName || c.companyId,
        type: 'sub',
    }))

    options.value = [
        {
            companyId: '__partner__',
            name: '合作企业',
            children: partnerList,
        },
        {
            companyId: '__sub__',
            name: '下级企业',
            children: subList,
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

// 外部 v-model 变化时同步 cascader 选中值
watch(modelValue, (val) => {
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
    loadOptions()
})

// 平台「全平台选择」模式切换时重新加载
watch(() => props.platformAll, () => {
    modelValue.value = ''
    companyType.value = null
    selected.value = []
    loadOptions()
})

loadOptions()

const displayName = computed(() => {
    if (!modelValue.value) return '—'
    for (const group of options.value) {
        const found = group.children?.find(c => c.companyId === modelValue.value)
        if (found) return found.name
    }
    return modelValue.value
})
</script>

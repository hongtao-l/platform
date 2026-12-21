<template>
    <span v-if="props.preview" class="color-#303133">{{ displayName }}</span>
    <a-select v-else v-model:value="companyId" :placeholder="props.placeholder" show-search allow-clear
        :option-filter-prop="['companyName', 'companyId']" :field-names="{ label: 'companyName', value: 'companyId' }" :disabled="props.disabled" @change="handleChange" :options="displayList" />
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { getRelatedCompanies } from '@/api/company/cooperation.js'

const props = defineProps({
  placeholder: { type: String, default: '请选择合作企业' },
  disabled: { type: Boolean, default: false },
  preview: { type: Boolean, default: false },
  disabledCompanyIds: { type: Array, default: () => [] },
  // 平台代企业操作：指定查询哪家企业的合作企业；为空则用登录账号自身企业
  companyId: { type: String, default: '' },
})

const companyId = defineModel()
const emit = defineEmits(['change'])

const displayList = ref([])
let sourceList = []

async function loadList() {
    const res = await getRelatedCompanies(props.companyId || undefined)
    if (res.code !== 0) return

    // 直接用 fieldNames 映射原始字段，仅附加 disabled 标记
    sourceList = (res.data?.partnerCompanies || []).map(c => ({
        ...c,
        companyName: c.companyName || c.companyId,
        disabled: props.disabledCompanyIds.includes(c.companyId),
    }))
    displayList.value = sourceList
}

function handleChange(val) {
    emit('change', val || null)
}

const displayName = computed(() => {
    if (!companyId.value) return '—'
    const found = sourceList.find(c => c.companyId === companyId.value)
    return found?.companyName || companyId.value
})

loadList()
watch(() => props.companyId, () => {
    companyId.value = undefined
    emit('change', null)
    loadList()
})
</script>

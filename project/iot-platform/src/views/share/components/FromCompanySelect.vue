<template>
  <div class="flex items-center">
    <a-select v-model:value="searchType" :options="typeOptions" style="width: 110px" class="min-w-100" @change="handleTypeChange" />
    <a-select
      v-if="searchType === '1'"
      v-model:value="modelValue"
      show-search
      allow-clear
      :option-filter-prop="['label', 'value']"
      :options="companyOptions"
      placeholder="可输入企业名称或企业Id查询"
      style="width: 200px"
      @change="e => emit('change', e)"
    />
    <a-input
      v-else
      v-model:value="modelValue"
      placeholder="请输入企业Id"
      style="width: 200px"
      @change="e => emit('change', e)"
    />
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { getShareBillSearchCondition } from '@/api/share/income.js'

const modelValue = defineModel({ type: String, default: '' })
const emit = defineEmits(['change'])
const props = defineProps({
  // 平台管理账号所选企业；企业账号为空
  scopeCompanyId: { type: String, default: '' },
})

const typeOptions = [
  { value: '1', label: '分润上级' },
  { value: '2', label: '企业Id' },
]

const searchType = ref('1')
const companyList = ref([])
const companyOptions = computed(() => companyList.value.map(item => ({
  value: item.companyId,
  label: item.companyName || item.companyId,
})))
function handleTypeChange() {
  modelValue.value = ''
  emit('change', '')
}

async function loadList() {
  const res = await getShareBillSearchCondition({ companyId: props.scopeCompanyId || undefined })
  if (res.code === 0 && res.data) {
    const list = res.data.fromCompanyList || []
    companyList.value = list
  }
}

watch(() => props.scopeCompanyId, () => {
  modelValue.value = ''
  loadList()
})

loadList()
</script>

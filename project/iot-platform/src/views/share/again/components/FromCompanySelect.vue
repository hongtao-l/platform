<template>
  <div class="flex items-center">
    <a-select v-model:value="searchType" style="width: 110px" class="min-w-100"
      :options="searchTypeOptions" @change="selectedId = ''" />
    <a-select v-if="searchType === '1'" v-model:value="selectedId" style="width: 200px" allow-clear show-search
      :option-filter-prop="['label', 'value']" placeholder="可输入企业名称查询" @change="e => emit('change', e)"
      :options="companyOptions" />
    <a-input v-else v-model:value="selectedId" placeholder="请输入企业Id" style="width: 200px"
      @change="e => emit('change', e)" />
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { getFromCompanyProductList } from '@/api/share/again.js'

const selectedId = defineModel()
const emit = defineEmits(['change'])

const props = defineProps({
  // 平台代企业操作：按所选企业取搜索条件；企业账号为空时后端用登录企业
  companyId: { type: String, default: '' },
})

const searchType = ref('1')
const searchTypeOptions = [
  { value: '1', label: '分润上级' },
  { value: '2', label: '企业Id' },
]
const companyList = ref([])

const companyOptions = computed(() =>
  companyList.value.map(item => ({
    value: item.companyId,
    label: item.companyName,
  }))
)

async function loadList() {
  const res = await getFromCompanyProductList(2, props.companyId)
  if (res.code === 0 && Array.isArray(res.data.fromCompanyList)) {
    companyList.value = res.data.fromCompanyList
  }
}

watch(() => props.companyId, () => {
  selectedId.value = ''
  companyList.value = []
  loadList()
})

loadList()
</script>

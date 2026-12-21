<script setup>
import { computed, reactive, ref } from 'vue'
import companySelect from '@/components/searchSelect/companySelect.vue'
import { SearchOutlined, ReloadOutlined } from '@antdv-next/icons'

// 工单管理页专用查询组件（与客户详情页 CrmFilter 独立）
const emit = defineEmits(['search', 'reset'])

const props = defineProps({
  loading: Boolean,
  csOptions: { type: Array, default: () => [] },
})

const statusMap = {
  1: { label: '待处理' }, 2: { label: '处理中' }, 3: { label: '已解决' }, 4: { label: '已关闭' },
}
const priorityMap = {
  1: { label: '低' }, 2: { label: '普通' }, 3: { label: '高' }, 4: { label: '紧急' },
}
const categoryMap = { 1: '技术对接', 2: 'BUG', 3: '需求', 4: '其他' }

// select options（skill 推荐 :options 写法），value=null 的"全部"选项保留以支持清除回退
const categoryOptions = computed(() => [{ value: null, label: '全部' }, ...Object.entries(categoryMap).map(([k, v]) => ({ value: Number(k), label: v }))])
const priorityOptions = computed(() => [{ value: null, label: '全部' }, ...Object.entries(priorityMap).map(([k, v]) => ({ value: Number(k), label: v.label }))])
const statusOptions = computed(() => [{ value: null, label: '全部' }, ...Object.entries(statusMap).map(([k, v]) => ({ value: Number(k), label: v.label }))])
const handlerTypeOptions = [
  { value: '1', label: '处理人' },
  { value: '2', label: '客服账号' },
]

const form = reactive({
  keyword: '',
  companyId: '',
  category: null,
  priority: null,
  status: null,
  handlerId: null,
  handlerKeyword: '',
})
// 处理人筛选模式：1=处理人（姓名模糊） 2=客服账号（下拉单选）
const handlerType = ref('1')

function onSearch() { emit('search', { ...form, handlerType: handlerType.value }) }
function onReset() {
  Object.assign(form, {
    keyword: '', companyId: '', category: null, priority: null, status: null, handlerId: null, handlerKeyword: '',
  })
  handlerType.value = '1'
  emit('reset')
}
</script>

<template>
  <a-card class="mb-12">
    <a-form :model="form" layout="inline" @submit.prevent>
      <a-form-item>
        <a-input v-model:value="form.keyword" placeholder="工单编号/标题" allow-clear style="width: 200px"
          @keyup.enter="onSearch">
          <template #prefix><SearchOutlined /></template>
        </a-input>
      </a-form-item>
      <a-form-item>
        <companySelect v-model="form.companyId" @change="onSearch" />
      </a-form-item>
      <a-form-item>
        <a-select v-model:value="form.category" placeholder="分类" allow-clear style="width: 120px" @change="onSearch"
          :options="categoryOptions" />
      </a-form-item>
      <a-form-item>
        <a-select v-model:value="form.priority" placeholder="优先级" allow-clear style="width: 110px" @change="onSearch"
          :options="priorityOptions" />
      </a-form-item>
      <a-form-item>
        <a-select v-model:value="form.status" placeholder="状态" allow-clear style="width: 120px" @change="onSearch"
          :options="statusOptions" />
      </a-form-item>
      <!-- 处理人筛选：切换 处理人(姓名模糊) / 客服账号(单选) -->
      <a-form-item>
        <a-space-compact>
          <a-select v-model:value="handlerType" style="width: 100px"
            @change="() => { form.handlerKeyword = ''; form.handlerId = null }" :options="handlerTypeOptions" />
          <a-input v-if="handlerType === '1'" v-model:value="form.handlerKeyword" placeholder="请输入处理人姓名" allow-clear
            style="width: 180px" @keyup.enter="onSearch" />
          <a-select v-else v-model:value="form.handlerId" placeholder="请选择客服" allow-clear show-search style="width: 180px"
            @change="onSearch" :options="csOptions.map(cs => ({ value: cs.userId, label: cs.userName, account: cs.account }))"
            :option-filter-prop="['label', 'account']" />
        </a-space-compact>
      </a-form-item>
      <a-form-item>
        <a-space size="small">
          <a-button type="primary" :loading="loading" @click="onSearch">
            <template #icon><SearchOutlined /></template>
            查询
          </a-button>
          <a-button @click="onReset">
            <template #icon><ReloadOutlined /></template>
            重置
          </a-button>
        </a-space>
      </a-form-item>
    </a-form>
  </a-card>
</template>

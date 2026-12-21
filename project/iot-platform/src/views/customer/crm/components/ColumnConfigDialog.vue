<script setup>
import { ref, watch, onMounted } from 'vue'
import { CloseOutlined, CheckOutlined, ReloadOutlined } from '@antdv-next/icons'
import { getCrmTagCategoryList } from '@/api/customer/crm.js'

const props = defineProps({ modelValue: Boolean, visibleColumns: Object })
const emit = defineEmits(['update:modelValue', 'update:visibleColumns', 'confirm'])

const visible = ref(false)
watch(() => props.modelValue, v => { visible.value = v; if (v) columns.value = { ...props.visibleColumns } })
watch(visible, v => emit('update:modelValue', v))

const columns = ref({})

const allColumns = ref([])

onMounted(async () => {
  const cats = (await getCrmTagCategoryList()).data?.list || []
  allColumns.value = [
    { key: 'weight', label: '权重' }, { key: 'companyName', label: '企业名称', fixed: true },
    { key: 'aliasName', label: '企业别名' },
    ...cats.map(c => ({ key: 'tag_cat_' + c.id, label: c.name })),
    { key: 'contactPerson', label: '联系人' }, { key: 'contactPhone', label: '联系电话' },
    { key: 'responsible', label: '责任人' }, { key: 'currentIssues', label: '当前问题' },
    { key: 'hasRisk', label: '风险' }, { key: 'updatedAt', label: '最近更新' },
    { key: 'lastLoginTime', label: '最后登录时间' }
  ]
})

function restoreDefault() {
  const defaults = { weight: true, companyName: true, contactPerson: false, contactPhone: false, responsible: true, currentIssues: true, hasRisk: true, updatedAt: true, lastLoginTime: true }
  allColumns.value.forEach(c => { if (!(c.key in defaults)) defaults[c.key] = true })
  columns.value = { ...defaults }
}

function handleConfirm() {
  const payload = { ...columns.value }
  emit('update:visibleColumns', payload)
  emit('confirm', payload)
  visible.value = false
}
</script>

<template>
  <a-modal v-model:open="visible" title="自定义列表列" :width="360" :mask="{ closable: false }" @after-close="$emit('closed')">
    <div style="display:flex;flex-wrap:wrap">
      <a-checkbox v-for="col in allColumns" :key="col.key" v-model:checked="columns[col.key]" :disabled="col.fixed" class="mr-16 mb-8">{{ col.label }}</a-checkbox>
    </div>
    <template #footer>
      <div class="flex justify-end gap-8">
        <a-button @click="restoreDefault"><template #icon><ReloadOutlined /></template>恢复默认</a-button>
        <a-button type="primary" @click="handleConfirm"><template #icon><CheckOutlined /></template>确定</a-button>
      </div>
    </template>
  </a-modal>
</template>

<template>
  <div class="section-card">
    <div class="section-header">
      <span class="section-title">企业信息与联系方式</span>
      <a-button v-if="!editing" type="link" @click="startEdit">
        <template #icon><EditOutlined /></template>
        编辑
      </a-button>
      <a-button v-else type="link" @click="stopEdit">
        <template #icon><CheckOutlined /></template>
        完成
      </a-button>
    </div>
    <a-descriptions :items="summaryItems" :column="3">
      <template #contentRender="{ item }">
        <div class="cell-content">
          <template v-if="editing && item.editable">
            <a-select
              v-if="item.type === 'select'"
              v-model:value="formData[item.field]"
              :placeholder="'请选择' + item.label"
              size="small"
              class="cell-input"
              @change="handleBlur(item.field)"
              :options="(item.options || []).map(opt => ({ value: opt, label: opt }))"
            ></a-select>
            <a-input
              v-else
              v-model:value="formData[item.field]"
              :placeholder="'请输入' + item.label"
              size="small"
              class="cell-input"
              @blur="handleBlur(item.field)"
            />
          </template>
          <span v-else>{{ displayValue(item) }}</span>
        </div>
      </template>
    </a-descriptions>
  </div>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { EditOutlined, CheckOutlined } from '@antdv-next/icons'
import { App } from 'antdv-next'
import { formatDate } from '@/utils'
import { submitUpdateCompanyAPI } from '@/api/company'

const { message } = App.useApp()
const props = defineProps(['companyData'])
const emit = defineEmits(['reset'])

const editing = ref(false)
const formData = ref({})

const scaleOptions = ['1-50人', '51-200人', '201-500人', '500人以上']

const fields = [
  { label: '企业名称', field: 'name', editable: false, suffix: 'companyId' },
  { label: '统一社会信用代码', field: 'creditCode', editable: false },
  { label: '法定代表人', field: 'legalRepresentative', editable: false },
  { label: '注册时间', field: 'registerTime', editable: false, format: 'date' },
  { label: '公司地址', field: 'address', editable: false, span: 2 },
  { label: '注册手机号', field: 'registerPhone', editable: false },
  { label: '联系人', field: 'contactPerson', editable: true },
  { label: '联系人职务', field: 'contactPosition', editable: true },
  { label: '联系人号码', field: 'contactPhone', editable: true },
  { label: '联系邮箱', field: 'contactEmail', editable: true },
  { label: '公司规模', field: 'scale', editable: true, type: 'select', options: scaleOptions },
]

// ── descriptions items（:items 数组写法，由 fields 映射） ──
const summaryItems = computed(() =>
  fields.map(item => ({
    key: item.field,
    label: item.label,
    span: item.span || 1,
    editable: item.editable,
    type: item.type,
    options: item.options,
    field: item.field,
  }))
)

function displayValue(item) {
  const val = props.companyData[item.field]
  if (item.format === 'date' && val) return formatDate(val * 1000)
  if (item.suffix) return `${val || '--'}（${props.companyData[item.suffix] || ''}）`
  return val || '--'
}

function syncFormData() {
  const data = {}
  fields.forEach(item => {
    if (item.editable) {
      data[item.field] = props.companyData[item.field] || ''
    }
  })
  formData.value = data
}

// companyData 更新时同步 formData
watch(() => props.companyData, () => {
  if (editing.value) syncFormData()
}, { deep: true })

function startEdit() {
  syncFormData()
  editing.value = true
}

function stopEdit() {
  editing.value = false
}

async function handleBlur(field) {
  const newVal = formData.value[field]
  const oldVal = props.companyData[field] || ''
  if (newVal === oldVal) return

  try {
    const res = await submitUpdateCompanyAPI({
      ...props.companyData,
      [field]: newVal,
    })
    if (res.code === 0) {
      message.success('更新成功')
      emit('reset')
    }
  } catch {
    formData.value[field] = oldVal
  }
}
</script>

<style scoped>
.section-card {
  padding: 20px 0;
  border-bottom: 1px solid #ebeef5;
}
.section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}
.section-title {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}
.cell-content {
  min-height: 24px;
  display: flex;
  align-items: center;
}
.cell-input {
  width: 100%;
}
</style>

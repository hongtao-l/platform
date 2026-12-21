<template>
  <a-modal
    v-model:open="visible"
    :title="title"
    :width="900"
    :mask="{ closable: false }"
    destroy-on-hidden
    @ok="handleOk"
  >
    <div class="toolbar">
      <a-button type="dashed" size="small" @click="openFieldDialog()">+ 添加字段</a-button>
      <span class="tip">字段标识在本能力项内唯一；字段类型支持数组/结构体嵌套</span>
    </div>
    <a-table
      :data-source="draft"
      :columns="columns"
      :pagination="false"
      row-key="key"
      size="small"
      :scroll="{ x: 820 }"
    >
      <template #bodyCell="{ column, record, index }">
        <template v-if="column.key === 'key'">
          <code class="font-mono">{{ record.key }}</code>
        </template>
        <template v-else-if="column.key === 'dataType'">
          {{ dataTypeLabel(record.dataType) }}
        </template>
        <template v-else-if="column.key === 'definition'">
          {{ formatDefinition(record) }}
        </template>
        <template v-else-if="column.key === 'action'">
          <a-button type="link" @click="openFieldDialog(record)">编辑</a-button>
          <a-button type="link" danger @click="removeField(index)">删除</a-button>
        </template>
      </template>
      <template #emptyText>
        <a-empty description="暂无字段，请添加" />
      </template>
    </a-table>

    <ParamDialog
      v-model:open="fieldDialogVisible"
      :param="editingField"
      :existing-keys="fieldDialogKeys"
      :editing-key="editingKey"
      subject="字段"
      key-label="字段标识"
      name-label="字段名称"
      :key-min-length="2"
      :allow-default="false"
      :show-access-mode="false"
      @submit="handleFieldSubmit"
    />
  </a-modal>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { App } from 'antdv-next'
import ParamDialog from './ParamDialog.vue'
import { allKeys, dataTypeLabel, formatDefinition } from '../utils/paramSchema'

const props = defineProps({
  open: { type: Boolean, default: false },
  // 字段列表（结构体字段 / 数组元素结构共用）
  fields: { type: Array, default: () => [] },
  // 当前结构体之外已占用的标识（含各层级字段）
  existingKeys: { type: Array, default: () => [] },
  title: { type: String, default: '配置结构体字段' }
})
const emit = defineEmits(['update:open', 'confirm'])
const { message } = App.useApp()

const visible = ref(false)
const draft = ref([])
const fieldDialogVisible = ref(false)
const editingField = ref(null)
const editingKey = ref('')

const columns = [
  { key: 'key', title: '字段标识', width: 170 },
  { key: 'name', title: '字段名称', width: 170 },
  { key: 'dataType', title: '数据类型', width: 130 },
  { key: 'definition', title: '数据定义', width: 240 },
  { key: 'action', title: '操作', width: 110 }
]

// 字段弹窗的可选校验范围：外部已占用标识 + 当前草稿全部层级标识
const fieldDialogKeys = computed(() => {
  const keys = new Set(props.existingKeys || [])
  allKeys({ params: draft.value }).forEach(key => keys.add(key))
  return [...keys]
})

watch(
  () => props.open,
  val => {
    visible.value = val
    if (!val) return
    draft.value = JSON.parse(JSON.stringify(props.fields || []))
  },
  { immediate: true }
)
watch(visible, val => emit('update:open', val))

function openFieldDialog(record) {
  editingField.value = record ? JSON.parse(JSON.stringify(record)) : null
  editingKey.value = record?.key || ''
  fieldDialogVisible.value = true
}

function removeField(index) {
  draft.value.splice(index, 1)
}

function handleFieldSubmit(field) {
  if (editingKey.value) {
    const index = draft.value.findIndex(item => item && item.key === editingKey.value)
    if (index >= 0) {
      draft.value.splice(index, 1, field)
    } else {
      draft.value.push(field)
    }
  } else {
    draft.value.push(field)
  }
  fieldDialogVisible.value = false
}

function handleOk() {
  const fields = draft.value.filter(Boolean)
  if (!fields.length) {
    message.warning('至少需要一个字段')
    return
  }
  emit('confirm', JSON.parse(JSON.stringify(fields)))
  visible.value = false
}
</script>

<style scoped>
.toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}
.tip {
  font-size: 12px;
  color: #94a3b8;
}
</style>

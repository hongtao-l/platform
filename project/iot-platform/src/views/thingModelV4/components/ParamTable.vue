<template>
  <a-table
    :data-source="params"
    :columns="columns"
    :pagination="false"
    row-key="key"
    size="small"
    :scroll="{ x: 910 }"
  >
    <template #bodyCell="{ column, record }">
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
        <a-button v-if="editable" type="link" @click="$emit('edit', record)">编辑</a-button>
        <a-button v-if="editable" type="link" danger @click="$emit('remove', record)">{{ removeText }}</a-button>
      </template>
    </template>
    <template #emptyText>
      <a-empty description="暂无参数" />
    </template>
  </a-table>
</template>

<script setup>
import { dataTypeLabel, formatDefinition } from '../utils/paramSchema'

defineProps({
  params: { type: Array, default: () => [] },
  editable: { type: Boolean, default: false },
  // 删除按钮文案（产品开发页与截图一致用「删除」，能力库保持「移除」）
  removeText: { type: String, default: '移除' }
})
defineEmits(['edit', 'remove'])

const columns = [
  { key: 'name', title: '参数名称', dataIndex: 'name', width: 140 },
  { key: 'key', title: '参数标识', width: 150 },
  { key: 'dataType', title: '数据类型', width: 100 },
  { key: 'definition', title: '数据定义', width: 260 },
  { key: 'description', title: '描述', dataIndex: 'description', width: 150, ellipsis: true },
  { key: 'action', title: '操作', width: 110 }
]
</script>

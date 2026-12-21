<script setup>
import { h } from 'vue'
import { App } from 'antdv-next'
import { EyeOutlined, EditOutlined, DeleteOutlined } from '@antdv-next/icons'
import { removeAlgorithmCapability } from '@/api/algorithm.js'

const props = defineProps({
  capabilities: { type: Array, default: () => [] },
  loading: { type: Boolean, default: false },
  pagination: { type: Object, default: () => null },
})

const emit = defineEmits(['edit', 'remove', 'change'])

const { message, modal } = App.useApp()

const capabilityTypeMap = {
  1: { label: '属性', color: 'default' },
  2: { label: '服务', color: 'success' },
  3: { label: '事件', color: 'warning' },
}

function resolveType(row) {
  return capabilityTypeMap[row.capabilityType] || { label: '未知', color: 'default' }
}

function resolveDataType(row) {
  try {
    const json = row.capabilityJson ? JSON.parse(row.capabilityJson) : null
    if (!json) return '-'
    const m = { int: 'Int', boolean: 'Boolean', string: 'String', object: 'Object', enum: 'Enum' }
    return m[json.DataType] || json.DataType || '-'
  } catch { return '-' }
}

function resolveDataDefinition(row) {
  try {
    const json = row.capabilityJson ? JSON.parse(row.capabilityJson) : null
    if (!json) return '-'
    if (json.DataType === 'int') return `取值范围: ${json.Min} - ${json.Max}`
    if (json.DataType === 'string') return `数据长度: ${json.Limit}`
    if (json.DataType === 'enum' || json.DataType === 'boolean') {
      return (json.Enum || []).map(e => `${e.Name}-${e.Value}`).join(', ')
    }
    return JSON.stringify(json)
  } catch { return '-' }
}

function showFullDefinition(row) {
  let content = '无数据定义'
  try {
    const json = row.capabilityJson ? JSON.parse(row.capabilityJson) : null
    content = json ? JSON.stringify(json, null, 2) : '无数据定义'
  } catch {
    content = row.capabilityJson || '无数据定义'
  }
  modal.info({
    title: '数据定义详情',
    content: h('pre', { class: 'json-pre' }, content),
  })
}

function handleRemove(row) {
  modal.confirm({
    title: '确认移除',
    content: `确定移除能力「${row.capabilityName}」？`,
    okText: '移除',
    cancelText: '取消',
    okButtonProps: { danger: true },
    onOk: async () => {
      const res = await removeAlgorithmCapability(row.id)
      if (res.code === 0) {
        message.success('移除成功')
        emit('remove', row)
      }
    },
  })
}

const columns = [
  { key: 'capabilityType', title: '类型', width: 80, align: 'center' },
  { key: 'capabilityName', title: '名称', width: 140, dataIndex: 'capabilityName' },
  { key: 'identifier', title: '标识符', width: 160 },
  { key: 'dataType', title: '数据类型', width: 100, align: 'center' },
  { key: 'dataDefinition', title: '数据定义', width: 180 },
  { key: 'moduleName', title: '模块', width: 120, dataIndex: 'moduleName' },
  { key: 'descr', title: '描述', width: 180, ellipsis: true, dataIndex: 'descr' },
  { key: 'action', title: '操作', width: 120, fixed: 'right', align: 'center' },
]
</script>

<template>
  <div class="capability-table">
    <a-table
      :loading="loading"
      :data-source="capabilities"
      :columns="columns"
      bordered
      row-key="id"
      :scroll="{ x: 960 }"
      :pagination="pagination"
      @change="(p) => emit('change', p)"
    >
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'capabilityType'">
          <a-tag :color="resolveType(record).color">
            {{ resolveType(record).label }}
          </a-tag>
        </template>
        <template v-else-if="column.key === 'identifier'">
          <code>{{ record.identifier }}</code>
        </template>
        <template v-else-if="column.key === 'dataType'">
          {{ resolveDataType(record) }}
        </template>
        <template v-else-if="column.key === 'dataDefinition'">
          <div class="data-def-cell">
            <span class="data-def-text">{{ resolveDataDefinition(record) }}</span>
            <a-button type="link" size="small" @click="showFullDefinition(record)"><template #icon><EyeOutlined /></template>查看</a-button>
          </div>
        </template>
        <template v-else-if="column.key === 'action'">
          <a-button type="link" @click="emit('edit', record)"><template #icon><EditOutlined /></template>编辑</a-button>
          <a-button type="link" danger class="ml-8" @click="handleRemove(record)"><template #icon><DeleteOutlined /></template>移除</a-button>
        </template>
      </template>

      <template #emptyText>
        <a-empty description="暂无能力数据" />
      </template>
    </a-table>
  </div>
</template>

<style scoped>
.capability-table {
  flex: 1;
  min-width: 0;
}
code {
  font-family: monospace;
  color: #909399;
  font-size: 12px;
}
.data-def-cell {
  display: flex;
  align-items: center;
  gap: 6px;
}
.data-def-text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  flex: 1;
  min-width: 0;
}
:deep(.json-pre) {
  max-height: 400px;
  overflow: auto;
  white-space: pre-wrap;
  word-break: break-all;
  font-family: monospace;
  font-size: 12px;
  background: #f5f7fa;
  padding: 12px;
  border-radius: 4px;
  margin: 0;
}
</style>

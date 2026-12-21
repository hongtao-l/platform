<template>
  <div>
    <div class="section">
      <div class="section-header">
        <h3 class="section-title">
          平台标准能力项
          <a-tooltip title="标准能力项来源于能力库，参数默认跟随能力库，移除仅影响当前产品。">
            <span class="info-icon">i</span>
          </a-tooltip>
          <span class="count-badge">{{ standardList.length }}</span>
        </h3>
        <div class="section-actions">
          <a-button @click="$emit('view-tsl')">查看 TSL (Schema)</a-button>
          <a-button v-if="!disabled" type="primary" @click="openStandardDialog">+ 添加平台能力项</a-button>
        </div>
      </div>
      <a-alert type="info" show-icon class="mb-12">
        <template #message>
          <span>平台与自定义能力项共同定义设备物模型，并将直接编译生成硬件固件头文件和手机 APP 控制面板，请根据模组真实管脚能力慎重配置。</span>
          <a-button type="link" size="small" @click="$emit('view-example')">查看物模型示例</a-button>
        </template>
      </a-alert>
      <a-table
        :data-source="standardList"
        :columns="standardColumns"
        row-key="identifier"
        v-model:expandedRowKeys="expandedKeys"
        :pagination="false"
        :scroll="{ x: 1050 }"
        size="middle"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'type'">
            <CapabilityTypeTag :type="record.capabilityType" />
          </template>
          <template v-else-if="column.key === 'identifier'">
            <code class="font-mono">{{ record.identifier }}</code>
          </template>
          <template v-else-if="column.key === 'paramCount'">
            <span class="param-pill">{{ countCapabilityParams(parseCapabilityParams(record.params)) }} 个参数</span>
          </template>
          <template v-else-if="column.key === 'updatedAt'">
            {{ formatTime(record.updatedAt) }}
          </template>
          <template v-else-if="column.key === 'action'">
            <a-button v-if="!disabled && record.capabilitySource === 2" type="link" @click="openParamDialog(record, null)">添加参数</a-button>
            <a-button v-if="!disabled" type="link" danger @click="removeItem(record)">移除</a-button>
          </template>
        </template>
        <template #expandedRowRender="{ record }">
          <ParamTable
            :params="parseCapabilityParams(record.params).params"
            :editable="!disabled"
            remove-text="删除"
            @edit="param => openParamDialog(record, param)"
            @remove="param => removeParam(record, param)"
          />
        </template>
        <template #emptyText>
          <a-empty description="暂无数据" />
        </template>
      </a-table>
    </div>

    <div class="section">
      <div class="section-header">
        <h3 class="section-title">
          自定义能力项
          <span class="count-badge">{{ customList.length }}</span>
        </h3>
        <div class="section-actions">
          <a-button v-if="!disabled" type="primary" @click="openCustomDialog">+ 添加自定义能力项</a-button>
        </div>
      </div>
      <div class="section-subtitle">您自定义的每一个功能（属性、服务、事件），都将直接同步生成固件数据结构与 APP 控制面板组件。</div>
      <a-table
        v-if="customList.length"
        :data-source="customList"
        :columns="customColumns"
        row-key="identifier"
        v-model:expandedRowKeys="expandedKeys"
        :pagination="false"
        :scroll="{ x: 880 }"
        size="middle"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'type'">
            <CapabilityTypeTag :type="record.capabilityType" />
          </template>
          <template v-else-if="column.key === 'identifier'">
            <code class="font-mono">{{ record.identifier }}</code>
          </template>
          <template v-else-if="column.key === 'paramCount'">
            <span class="param-pill">{{ countCapabilityParams(parseCapabilityParams(record.params)) }} 个参数</span>
          </template>
          <template v-else-if="column.key === 'updatedAt'">
            {{ formatTime(record.updatedAt) }}
          </template>
          <template v-else-if="column.key === 'action'">
            <a-button v-if="!disabled && record.capabilitySource === 2" type="link" @click="openParamDialog(record, null)">添加参数</a-button>
            <a-button v-if="!disabled" type="link" danger @click="removeItem(record)">移除</a-button>
          </template>
        </template>
        <template #expandedRowRender="{ record }">
          <ParamTable
            :params="parseCapabilityParams(record.params).params"
            :editable="!disabled"
            remove-text="删除"
            @edit="param => openParamDialog(record, param)"
            @remove="param => removeParam(record, param)"
          />
        </template>
      </a-table>
      <div v-else class="empty-box">
        <a-empty description="暂无自定义能力项" />
        <a-button v-if="!disabled" type="primary" @click="openCustomDialog">立即新建自定义能力项</a-button>
      </div>
    </div>

    <ProductCapabilityTransfer
      v-model:open="standardVisible"
      :product-id="productId"
      :existing-identifiers="existingIdentifiers"
      @confirm="handleStandardImport"
    />

    <CapabilityDialog
      v-model:open="customVisible"
      :modules="[]"
      :show-module="false"
      @submit="handleCustomSubmit"
    />

    <ParamDialog
      v-model:open="paramVisible"
      :param="editingParam"
      :existing-keys="paramExistingKeys"
      :editing-key="editingKey"
      :capability-type="paramRecord?.capabilityType || 1"
      @submit="handleParamSubmit"
    />
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { App } from 'antdv-next'
import ParamTable from '@/views/thingModelV4/components/ParamTable.vue'
import ParamDialog from '@/views/thingModelV4/components/ParamDialog.vue'
import CapabilityDialog from '@/views/thingModelV4/components/CapabilityDialog.vue'
import CapabilityTypeTag from '@/views/thingModelV4/components/CapabilityTypeTag.vue'
import ProductCapabilityTransfer from './ProductCapabilityTransfer.vue'
import {
  parseCapabilityParams,
  stringifyCapabilityParams,
  countCapabilityParams,
  allKeys,
  removeParamFromPayload
} from '@/views/thingModelV4/utils/paramSchema'

const props = defineProps({
  modelValue: { type: Array, default: () => [] },
  productId: { type: String, default: '' },
  disabled: { type: Boolean, default: false }
})
const emit = defineEmits(['update:modelValue', 'view-tsl', 'view-example'])
const { message } = App.useApp()

const baseColumns = [
  { key: 'type', title: '能力类型', width: 90 },
  { key: 'capabilityName', title: '能力项名称', dataIndex: 'capabilityName', width: 180 },
  { key: 'identifier', title: '能力项 ID（IDENTIFIER）', width: 220 },
  { key: 'paramCount', title: '参数数量', width: 120, align: 'center' }
]
const actionColumn = { key: 'action', title: '操作', width: 140 }
// 平台标准能力项：含更新时间
const standardColumns = [
  ...baseColumns,
  { key: 'updatedAt', title: '更新时间', width: 170 },
  actionColumn
]
// 自定义能力项：能力项 + 展开参数，无更新时间列（与截图一致）
const customColumns = [...baseColumns, actionColumn]

function formatTime(seconds) {
  if (!seconds) return '—'
  const date = new Date(seconds * 1000)
  const pad = n => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

const expandedKeys = ref([])
const standardList = computed(() => props.modelValue.filter(item => item.capabilitySource === 1))
const customList = computed(() => props.modelValue.filter(item => item.capabilitySource === 2))
const existingIdentifiers = computed(() => props.modelValue.map(item => item.identifier))

const standardVisible = ref(false)
const customVisible = ref(false)

const paramVisible = ref(false)
const editingParam = ref(null)
const paramRecord = ref(null)
const editingKey = ref('')

const paramExistingKeys = computed(() => {
  if (!paramRecord.value) return []
  return allKeys(parseCapabilityParams(paramRecord.value.params))
})

function setList(next) {
  emit('update:modelValue', next)
}

function openStandardDialog() {
  standardVisible.value = true
}

function handleStandardImport(list) {
  const existing = new Set(props.modelValue.map(item => item.identifier))
  const next = [...props.modelValue]
  const now = Math.floor(Date.now() / 1000)
  list.forEach(item => {
    if (existing.has(item.identifier)) return
    existing.add(item.identifier)
    next.push({ ...item, sort: next.length + 1, updatedAt: item.updatedAt || now })
  })
  setList(next)
  standardVisible.value = false
}

function openCustomDialog() {
  customVisible.value = true
}

function handleCustomSubmit(payload) {
  const identifier = (payload.identifier || '').trim()
  if (props.modelValue.some(item => item.identifier === identifier)) {
    message.warning('能力项标识已存在')
    return
  }
  setList([
    ...props.modelValue,
    {
      capabilitySource: 2,
      capabilityId: 0,
      capabilityName: payload.capabilityName,
      identifier,
      moduleIdentifier: '',
      capabilityType: payload.capabilityType,
      params: payload.params,
      descr: payload.descr || '',
      sort: props.modelValue.length + 1
    }
  ])
  // 创建后自动展开，直接展示「能力项 + 下方多个参数」的结构
  expandedKeys.value = [...new Set([...expandedKeys.value, identifier])]
  customVisible.value = false
}

function removeItem(record) {
  setList(props.modelValue.filter(item => item.identifier !== record.identifier))
}

function openParamDialog(record, param) {
  paramRecord.value = record
  editingKey.value = param?.key || ''
  editingParam.value = param || null
  paramVisible.value = true
}

function handleParamSubmit(param) {
  const target = paramRecord.value
  if (!target) return
  const payload = parseCapabilityParams(target.params)
  const list = [...payload.params]
  const targetKey = editingKey.value || param.key
  const index = list.findIndex(item => item.key === targetKey)
  if (index >= 0) list.splice(index, 1, param)
  else list.push(param)
  setList(props.modelValue.map(item =>
    item.identifier === target.identifier
      ? { ...item, params: stringifyCapabilityParams({ params: list }) }
      : item))
}

function removeParam(record, param) {
  const payload = parseCapabilityParams(record.params)
  const result = removeParamFromPayload(payload, param.key)
  setList(props.modelValue.map(item =>
    item.identifier === record.identifier
      ? { ...item, params: stringifyCapabilityParams(result.payload) }
      : item))
}
</script>

<style scoped>
.section {
  margin-bottom: 24px;
}
.section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
}
.section-title {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 14px;
  font-weight: 700;
  color: #0f172a;
  margin: 0;
}
.info-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 14px;
  height: 14px;
  font-size: 10px;
  font-style: normal;
  color: #94a3b8;
  border: 1px solid #cbd5e1;
  border-radius: 50%;
  cursor: help;
}
.count-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 18px;
  height: 18px;
  padding: 0 6px;
  font-size: 11px;
  font-weight: 600;
  color: #475569;
  background: #f1f5f9;
  border-radius: 9px;
}
.section-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}
.section-subtitle {
  margin: -4px 0 10px;
  font-size: 12px;
  color: #94a3b8;
}
.param-pill {
  display: inline-flex;
  align-items: center;
  height: 20px;
  padding: 0 8px;
  font-size: 11px;
  color: #475569;
  background: #f1f5f9;
  border-radius: 10px;
}
.count {
  font-size: 12px;
  font-weight: 500;
  color: #64748b;
}
.empty-box {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 32px;
  border: 1px dashed #e2e8f0;
  border-radius: 8px;
}
.param-block {
  width: 100%;
  border: 1px solid #f1f5f9;
  border-radius: 8px;
  padding: 8px;
}
.param-toolbar {
  display: flex;
  justify-content: flex-end;
  margin-bottom: 8px;
}
.param-section + .param-section {
  margin-top: 12px;
}
.param-section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 6px;
}
.param-section-title {
  font-size: 12px;
  font-weight: 600;
  color: #475569;
}
</style>

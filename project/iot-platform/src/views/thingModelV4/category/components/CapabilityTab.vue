<template>
  <div class="capability-tab">
    <div class="toolbar">
      <a-button type="primary" @click="transferVisible = true">关联能力</a-button>
      <FilterPill v-model="typeFilter" :options="CAPABILITY_TYPE_OPTIONS" @change="reload" />
      <a-input-search
        v-model:value="keyword"
        placeholder="搜索能力项名称/标识"
        allow-clear
        style="width: 240px"
        @search="reload"
      />
      <a-button @click="resetFilters">重置</a-button>
    </div>

    <div class="detail-body">
      <aside class="module-panel">
        <div class="module-item" :class="{ active: selectedModuleId === 0 }" @click="selectModule(0)">
          <span class="name">全部模块</span>
          <span class="count">{{ totalCount }}</span>
        </div>
        <div
          v-for="module in baseModules"
          :key="module.moduleId"
          class="module-item"
          :class="{ active: selectedModuleId === module.moduleId }"
          @click="selectModule(module.moduleId)"
        >
          <span class="name">{{ module.moduleName || '未分组' }}</span>
          <span class="count">{{ module.count }}</span>
        </div>
      </aside>

      <section class="cap-main">
        <a-table
          :data-source="capabilities"
          :columns="columns"
          :loading="loading"
          row-key="id"
          v-model:expandedRowKeys="expandedKeys"
          :pagination="false"
          :scroll="{ x: 1020 }"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'type'">
              <CapabilityTypeTag :type="record.capabilityType" />
            </template>
            <template v-else-if="column.key === 'capabilityName'">
              <span>{{ record.capabilityName }}</span>
              <a-tag
                v-if="record.inherited"
                color="blue"
                class="inherit-tag"
                :title="record.sourceCategoryName ? `继承自：${record.sourceCategoryName}` : '继承自父级类目'"
              >
                继承
              </a-tag>
            </template>
            <template v-else-if="column.key === 'identifier'">
              <code class="font-mono">{{ record.identifier }}</code>
            </template>
            <template v-else-if="column.key === 'paramCount'">
              {{ record.paramCount }}
            </template>
            <template v-else-if="column.key === 'action'">
              <a-button v-if="!record.inherited" type="link" danger @click="handleRemoveCapability(record)">移除</a-button>
            </template>
          </template>
          <template #expandedRowRender="{ record }">
            <ParamTable
              :params="parseCapabilityParams(record.params).params"
              :editable="!record.inherited"
              @edit="param => openParamDialog(record, param)"
              @remove="param => handleRemoveParam(record, param)"
            />
          </template>
          <template #emptyText>
            <a-empty description="该类目暂无绑定能力" />
          </template>
        </a-table>

        <div class="table-footer">
          共 {{ totalCount }} 个能力项 · {{ paramCount }} 个参数
        </div>
      </section>
    </div>

    <TransferDialog
      v-model:open="transferVisible"
      :category-id="categoryId"
      @confirm="handleImport"
    />

    <ParamDialog
      v-model:open="paramDialogVisible"
      :param="editingParam"
      :existing-keys="paramExistingKeys"
      :editing-key="paramEditingKey"
      :capability-type="paramContext?.capabilityType || 1"
      @submit="handleParamSubmit"
    />
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { App } from 'antdv-next'
import {
  v4CategoryCapabilities,
  v4ImportCapabilities,
  v4RemoveCategoryCapability,
  v4SaveCategoryCapabilityParam,
  v4RemoveCategoryCapabilityParam
} from '@/api/thingModelV4'
import FilterPill from '../../components/FilterPill.vue'
import CapabilityTypeTag from '../../components/CapabilityTypeTag.vue'
import ParamTable from '../../components/ParamTable.vue'
import ParamDialog from '../../components/ParamDialog.vue'
import TransferDialog from '../../components/TransferDialog.vue'
import {
  CAPABILITY_TYPE_OPTIONS,
  parseCapabilityParams,
  stringifyCapabilityParams,
  allKeys
} from '../../utils/paramSchema'

const props = defineProps({
  categoryId: { type: Number, default: 0 }
})
const emit = defineEmits(['changed'])
const { message, modal } = App.useApp()

const capabilities = ref([])
const baseModules = ref([])
const totalCount = ref(0)
const paramCount = ref(0)
const loading = ref(false)
const selectedModuleId = ref(0)
const typeFilter = ref(0)
const keyword = ref('')
const expandedKeys = ref([])
const transferVisible = ref(false)

const paramDialogVisible = ref(false)
const editingParam = ref(null)
const paramContext = ref(null)
const paramEditingKey = ref('')
const paramExistingKeys = computed(() => {
  if (!paramContext.value) return []
  return allKeys(parseCapabilityParams(paramContext.value.params))
})

const columns = [
  { key: 'type', title: '类型', width: 80 },
  { key: 'capabilityName', title: '能力项名称', dataIndex: 'capabilityName', width: 170 },
  { key: 'identifier', title: '标识', width: 160 },
  { key: 'moduleName', title: '所属模块', dataIndex: 'moduleName', width: 140 },
  { key: 'paramCount', title: '参数数量', width: 90, align: 'center' },
  { key: 'descr', title: '描述', dataIndex: 'descr', width: 180, ellipsis: true },
  { key: 'action', title: '操作', width: 100, fixed: 'right' }
]

onMounted(async () => {
  await loadData(false)
  expandedKeys.value = capabilities.value.map(item => item.id)
})

async function loadData(useFilters) {
  loading.value = true
  try {
    const res = await v4CategoryCapabilities({
      categoryId: props.categoryId,
      moduleId: useFilters ? selectedModuleId.value || undefined : undefined,
      capabilityType: useFilters ? typeFilter.value || undefined : undefined,
      keyword: useFilters ? keyword.value || undefined : undefined
    })
    const data = res.data || {}
    capabilities.value = (data.modules || []).flatMap(module =>
      (module.capabilities || []).map(item => ({ ...item, moduleName: module.moduleName })))
    totalCount.value = data.totalCount || 0
    paramCount.value = data.paramCount || 0
    if (!useFilters) {
      baseModules.value = data.modules || []
    }
  } finally {
    loading.value = false
  }
}

function reload() {
  loadData(true)
}

function resetFilters() {
  selectedModuleId.value = 0
  typeFilter.value = 0
  keyword.value = ''
  loadData(false)
}

function selectModule(moduleId) {
  selectedModuleId.value = moduleId
  loadData(true)
}

function openParamDialog(record, param) {
  paramContext.value = record
  paramEditingKey.value = param?.key || ''
  editingParam.value = param || null
  paramDialogVisible.value = true
}

async function handleParamSubmit(param) {
  const record = paramContext.value
  if (!record) return
  const payload = parseCapabilityParams(record.params)
  const list = [...payload.params]
  const targetKey = paramEditingKey.value || param.key
  const index = list.findIndex(item => item.key === targetKey)
  if (index >= 0) {
    list.splice(index, 1, param)
  } else {
    if (allKeys(payload).includes(param.key)) {
      message.warning('参数标识重复')
      return
    }
    list.push(param)
  }
  const res = await v4SaveCategoryCapabilityParam({
    categoryId: props.categoryId,
    capabilityId: record.id,
    params: stringifyCapabilityParams({ params: list })
  })
  if (res?.code !== 0) return
  message.success('保存成功')
  await loadData(false)
  emit('changed')
}

function handleRemoveParam(record, param) {
  modal.confirm({
    title: '移除参数',
    content: `移除后该类目不再包含参数「${param.name}」，能力库与其它类目不受影响，是否继续？`,
    okText: '移除',
    okButtonProps: { danger: true },
    onOk: async () => {
      const res = await v4RemoveCategoryCapabilityParam({
        categoryId: props.categoryId,
        capabilityId: record.id,
        paramIdentifier: param.key
      })
      if (res?.code !== 0) return
      message.success('移除成功')
      await loadData(false)
      emit('changed')
    }
  })
}

function handleRemoveCapability(record) {
  modal.confirm({
    title: '移除能力项',
    content: `移除后该类目解除与「${record.capabilityName}」及其全部参数的关联，不会删除能力库数据，是否继续？`,
    okText: '移除',
    okButtonProps: { danger: true },
    onOk: async () => {
      const res = await v4RemoveCategoryCapability({
        categoryId: props.categoryId,
        capabilityId: record.id
      })
      if (res?.code !== 0) return
      message.success('移除成功')
      await loadData(false)
      emit('changed')
    }
  })
}

async function handleImport(ids) {
  const res = await v4ImportCapabilities({ categoryId: props.categoryId, capabilityIds: ids })
  if (res?.code !== 0) return
  const imported = res.data?.importedCount || 0
  message.success(`已关联 ${imported} 个能力项`)
  await loadData(false)
  emit('changed')
}
</script>

<style scoped>
.toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}
.detail-body {
  display: flex;
  gap: 16px;
}
.module-panel {
  width: 224px;
  flex: 0 0 224px;
  border-right: 1px solid #f1f5f9;
  padding-right: 12px;
}
.module-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 36px;
  padding: 0 10px;
  border-radius: 6px;
  border: 1px solid transparent;
  cursor: pointer;
  font-size: 12px;
  color: #475569;
}
.module-item:hover {
  background: #f8fafc;
}
.module-item.active {
  background: #fff;
  border-color: #e2e8f0;
  color: #0f172a;
  font-weight: 600;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.06);
}
.module-item .count {
  font-size: 11px;
  color: #94a3b8;
}
.cap-main {
  flex: 1;
  min-width: 0;
}
.table-footer {
  margin-top: 12px;
  font-size: 12px;
  color: #64748b;
}
.inherit-tag {
  margin-left: 6px;
}
</style>

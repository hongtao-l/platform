<template>
  <hmContainer>
    <a-card variant="borderless">
      <a-tabs v-if="!isPlatform" v-model:active-key="activeTab" :items="tabItems" class="mb-12" />

      <div class="cap-body">
        <!-- 模块面板 -->
        <aside class="module-panel">
          <div class="module-header">
            <span class="dot" />
            <span class="module-title">能力模块</span>
            <span class="module-total">{{ modules.length }}</span>
            <a-button v-hasPermi="'iotV4:capability:add'" type="link" size="small" class="ml-auto" @click="openModuleDialog()">+ 添加</a-button>
          </div>
          <a-input v-model:value="moduleKeyword" placeholder="搜索模块" allow-clear size="small" class="mb-8" />
          <div class="module-item" :class="{ active: selectedModuleId === 0 }" @click="selectModule(0)">
            <span class="name">全部模块</span>
          </div>
          <div
            v-for="module in filteredModules"
            :key="module.id"
            class="module-item"
            :class="{ active: selectedModuleId === module.id }"
            @click="selectModule(module.id)"
          >
            <div class="module-item-main">
              <span class="name">{{ module.name }}</span>
              <span class="identifier font-mono">{{ module.identifier }}</span>
            </div>
            <span class="count">{{ module.capabilityCount }}</span>
            <div class="module-actions" @click.stop>
              <a-button v-hasPermi="'iotV4:capability:edit'" type="link" size="small" @click="openModuleDialog(module)">编辑</a-button>
              <a-button v-hasPermi="'iotV4:capability:delete'" type="link" size="small" danger @click="handleDeleteModule(module)">删除</a-button>
            </div>
          </div>
        </aside>

        <!-- 能力项区域 -->
        <section class="cap-main">
          <div class="toolbar">
            <a-button v-hasPermi="'iotV4:capability:add'" type="primary" @click="openCapabilityDialog()">添加能力项</a-button>
            <FilterPill v-model="typeFilter" :options="CAPABILITY_TYPE_OPTIONS" @change="reload" />
            <a-input-search
              v-model:value="keyword"
              placeholder="搜索能力项名称/标识"
              allow-clear
              style="width: 240px"
              @search="reload"
            />
          </div>

          <a-table
            :data-source="capabilities"
            :columns="columns"
            :loading="loading"
            row-key="id"
            v-model:expandedRowKeys="expandedKeys"
            :scroll="{ x: 1080 }"
            :pagination="tablePagination"
            @change="handlePageChange"
          >
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'type'">
                <CapabilityTypeTag :type="record.capabilityType" />
              </template>
              <template v-else-if="column.key === 'identifier'">
                <code class="font-mono">{{ record.identifier }}</code>
              </template>
              <template v-else-if="column.key === 'paramCount'">
                {{ record.paramCount }}
              </template>
              <template v-else-if="column.key === 'updatedAt'">
                {{ formatTime(record.updatedAt) }}
              </template>
              <template v-else-if="column.key === 'action'">
                <a-button v-hasPermi="'iotV4:capability:add'" type="link" @click="openParamDialogForRecord(record)">添加参数</a-button>
                <a-button v-hasPermi="'iotV4:capability:edit'" type="link" @click="openCapabilityDialog(record)">编辑</a-button>
                <a-button v-hasPermi="'iotV4:capability:delete'" type="link" danger @click="handleDeleteCapability(record)">删除</a-button>
              </template>
            </template>
            <template #expandedRowRender="{ record }">
              <ParamTable
                :params="parseCapabilityParams(record.params).params"
                editable
                @edit="param => openParamDialogForRecord(record, param)"
                @remove="param => handleRemoveParam(record, param)"
              />
            </template>
            <template #emptyText>
              <a-empty description="暂无能力项" />
            </template>
          </a-table>
        </section>
      </div>
    </a-card>

    <CapabilityDialog
      v-model:open="capabilityDialogVisible"
      :capability="editingCapability"
      :modules="modules"
      :default-module-id="selectedModuleId"
      :company-id="companyId"
      :source-type="sourceType"
      @submit="handleCapabilitySubmit"
    />

    <ParamDialog
      v-model:open="paramDialogVisible"
      :param="editingParam"
      :existing-keys="paramExistingKeys"
      :editing-key="paramEditingKey"
      :capability-type="paramContext?.capabilityType || 1"
      @submit="handleParamSubmit"
    />

    <a-modal
      v-model:open="moduleDialogVisible"
      :title="editingModule ? '编辑模块' : '添加模块'"
      :width="480"
      :mask="{ closable: false }"
      destroy-on-hidden
      @ok="handleModuleSubmit"
    >
      <a-form :label-col="{ flex: '90px' }" :model="moduleForm">
        <a-form-item label="模块名称" required>
          <a-input v-model:value="moduleForm.name" :maxlength="50" placeholder="2~50 个字符" />
        </a-form-item>
        <a-form-item label="模块标识" required>
          <a-input v-model:value="moduleForm.identifier" :maxlength="50" placeholder="字母开头，仅字母/数字/下划线" />
        </a-form-item>
        <a-form-item label="描述">
          <a-textarea v-model:value="moduleForm.descr" :maxlength="255" :rows="3" show-count placeholder="请输入模块描述" />
        </a-form-item>
      </a-form>
    </a-modal>
  </hmContainer>
</template>

<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { App } from 'antdv-next'
import { useAppStore } from '@/stores/app'
import {
  v4ListModule, v4AddModule, v4UpdateModule, v4DeleteModule,
  v4ListCapability, v4AddCapability, v4UpdateCapability, v4DeleteCapability
} from '@/api/thingModelV4'
import FilterPill from '../components/FilterPill.vue'
import CapabilityTypeTag from '../components/CapabilityTypeTag.vue'
import ParamTable from '../components/ParamTable.vue'
import ParamDialog from '../components/ParamDialog.vue'
import CapabilityDialog from '../components/CapabilityDialog.vue'
import {
  CAPABILITY_TYPE_OPTIONS,
  parseCapabilityParams,
  stringifyCapabilityParams,
  allKeys,
  removeParamFromPayload
} from '../utils/paramSchema'

const { message, modal } = App.useApp()
const appStore = useAppStore()

const isPlatform = computed(() => appStore.isPlatform)
const activeTab = ref('standard')
const tabItems = [{ key: 'standard', label: '标准能力' }, { key: 'custom', label: '自定义能力' }]
const companyId = computed(() => (activeTab.value === 'standard' ? '0' : appStore.companyId || '0'))
const sourceType = computed(() => (activeTab.value === 'standard' ? 1 : 2))

const modules = ref([])
const moduleKeyword = ref('')
const selectedModuleId = ref(0)
const filteredModules = computed(() => {
  const kw = moduleKeyword.value.trim().toLowerCase()
  if (!kw) return modules.value
  return modules.value.filter(item =>
    item.name.toLowerCase().includes(kw) || item.identifier.toLowerCase().includes(kw))
})

const capabilities = ref([])
const loading = ref(false)
const page = ref(1)
const pageSize = ref(20)
const total = ref(0)

const tablePagination = computed(() => ({
  current: page.value,
  pageSize: pageSize.value,
  total: total.value,
  showSizeChanger: true,
  pageSizeOptions: ['20', '50', '100'],
  showTotal: t => `共 ${t} 条`
}))

function handlePageChange(pager) {
  page.value = pager.current
  pageSize.value = pager.pageSize
  fetchCapabilities()
}
const keyword = ref('')
const typeFilter = ref(0)
const expandedKeys = ref([])

const columns = [
  { key: 'type', title: '类型', width: 80 },
  { key: 'capabilityName', title: '能力项名称', dataIndex: 'capabilityName', width: 160 },
  { key: 'identifier', title: '标识', width: 160 },
  { key: 'moduleName', title: '所属模块', dataIndex: 'moduleName', width: 130 },
  { key: 'paramCount', title: '参数数量', width: 90, align: 'center' },
  { key: 'updatedAt', title: '更新时间', width: 160 },
  { key: 'descr', title: '描述', dataIndex: 'descr', width: 160, ellipsis: true },
  { key: 'action', title: '操作', width: 200, fixed: 'right' }
]

const capabilityDialogVisible = ref(false)
const editingCapability = ref(null)
const paramDialogVisible = ref(false)
const editingParam = ref(null)
const paramContext = ref(null)
const paramEditingKey = ref('')
const paramExistingKeys = computed(() => {
  if (!paramContext.value) return []
  return allKeys(parseCapabilityParams(paramContext.value.params))
})

const moduleDialogVisible = ref(false)
const editingModule = ref(null)
const moduleForm = reactive({ name: '', identifier: '', descr: '' })

watch(activeTab, () => {
  selectedModuleId.value = 0
  page.value = 1
  fetchModules()
  fetchCapabilities()
})

onMounted(() => {
  fetchModules()
  fetchCapabilities()
})

function formatTime(seconds) {
  if (!seconds) return '—'
  const date = new Date(seconds * 1000)
  const pad = n => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

async function fetchModules() {
  const res = await v4ListModule({
    companyId: companyId.value,
    sourceType: sourceType.value
  })
  modules.value = res.data?.list || []
}

async function fetchCapabilities() {
  loading.value = true
  try {
    const res = await v4ListCapability({
      companyId: companyId.value,
      sourceType: sourceType.value,
      moduleId: selectedModuleId.value || 0,
      capabilityType: typeFilter.value || 0,
      keyword: keyword.value,
      page: page.value,
      pageSize: pageSize.value
    })
    capabilities.value = res.data?.list || []
    total.value = res.data?.total || 0
  } finally {
    loading.value = false
  }
}

function fetchAll() {
  fetchModules()
  fetchCapabilities()
}

function reload() {
  page.value = 1
  fetchCapabilities()
}

function selectModule(id) {
  selectedModuleId.value = id
  page.value = 1
  fetchCapabilities()
}

function openCapabilityDialog(record) {
  editingCapability.value = record || null
  capabilityDialogVisible.value = true
}

async function handleCapabilitySubmit(payload) {
  const res = payload.id
    ? await v4UpdateCapability(payload)
    : await v4AddCapability(payload)
  // 业务错误由请求层统一提示，弹窗保持打开以便修正
  if (res?.code !== 0) return
  message.success(payload.id ? '保存成功' : '新增成功')
  capabilityDialogVisible.value = false
  fetchAll()
}

function handleDeleteCapability(record) {
  modal.confirm({
    title: '删除能力项',
    content: `删除「${record.capabilityName}」后，其类目关联将同步解除，是否继续？`,
    okText: '删除',
    okButtonProps: { danger: true },
    onOk: async () => {
      const res = await v4DeleteCapability(record.id)
      if (res?.code !== 0) return
      message.success('删除成功')
      fetchAll()
    }
  })
}

function openParamDialogForRecord(record, param) {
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
  await saveCapabilityParams(record, { params: list })
}

async function handleRemoveParam(record, param) {
  modal.confirm({
    title: '移除参数',
    content: `确认移除参数「${param.name}」？`,
    okText: '移除',
    okButtonProps: { danger: true },
    onOk: async () => {
      const payload = parseCapabilityParams(record.params)
      const result = removeParamFromPayload(payload, param.key)
      await saveCapabilityParams(record, result.payload)
    }
  })
}

async function saveCapabilityParams(record, payload) {
  const res = await v4UpdateCapability({
    id: record.id,
    companyId: record.companyId,
    sourceType: record.sourceType,
    moduleId: record.moduleId,
    capabilityName: record.capabilityName,
    identifier: record.identifier,
    capabilityType: record.capabilityType,
    params: stringifyCapabilityParams(payload),
    descr: record.descr
  })
  if (res?.code !== 0) return
  message.success('保存成功')
  fetchCapabilities()
}

function openModuleDialog(module) {
  editingModule.value = module || null
  moduleForm.name = module?.name || ''
  moduleForm.identifier = module?.identifier || ''
  moduleForm.descr = module?.descr || ''
  moduleDialogVisible.value = true
}

async function handleModuleSubmit() {
  const name = (moduleForm.name || '').trim()
  const identifier = (moduleForm.identifier || '').trim()
  if (name.length < 2 || name.length > 50) {
    message.warning('模块名称长度需为 2~50')
    return
  }
  if (identifier.length < 2 || identifier.length > 50) {
    message.warning('模块标识长度需为 2~50')
    return
  }
  if (!/^[A-Za-z][A-Za-z0-9_]*$/.test(identifier)) {
    message.warning('模块标识需以字母开头，且仅包含字母、数字、下划线')
    return
  }
  const payload = {
    companyId: companyId.value,
    sourceType: sourceType.value,
    name,
    identifier,
    descr: moduleForm.descr
  }
  const res = editingModule.value
    ? await v4UpdateModule({ ...payload, id: editingModule.value.id })
    : await v4AddModule(payload)
  if (res?.code !== 0) return
  message.success(editingModule.value ? '保存成功' : '新增成功')
  moduleDialogVisible.value = false
  fetchModules()
}

function handleDeleteModule(module) {
  modal.confirm({
    title: '删除模块',
    content: `删除「${module.name}」后，其下 ${module.capabilityCount} 个能力项及类目关联将一并删除，是否继续？`,
    okText: '删除',
    okButtonProps: { danger: true },
    onOk: async () => {
      const res = await v4DeleteModule(module.id)
      if (res?.code !== 0) return
      message.success('删除成功')
      if (selectedModuleId.value === module.id) selectedModuleId.value = 0
      fetchAll()
    }
  })
}
</script>

<style scoped>
.cap-body {
  display: flex;
  gap: 16px;
}
.module-panel {
  width: 256px;
  flex: 0 0 256px;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  padding: 12px;
}
.module-header {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 10px;
  font-size: 13px;
  font-weight: 700;
  color: #0f172a;
}
.dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #0284c7;
}
.module-total {
  font-size: 11px;
  color: #94a3b8;
}
.module-item {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 40px;
  padding: 6px 8px;
  border-radius: 6px;
  border: 1px solid transparent;
  cursor: pointer;
}
.module-item:hover {
  background: #f8fafc;
}
.module-item.active {
  background: #fff;
  border-color: #e2e8f0;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.06);
}
.module-item-main {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-width: 0;
}
.name {
  font-size: 12px;
  color: #0f172a;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.identifier {
  font-size: 11px;
  color: #94a3b8;
}
.count {
  font-size: 11px;
  color: #64748b;
}
.module-actions {
  display: none;
}
.module-item:hover .module-actions {
  display: inline-flex;
}
.module-item:hover .count {
  display: none;
}
.cap-main {
  flex: 1;
  min-width: 0;
}
.toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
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

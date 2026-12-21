<script setup>
import { ref, reactive, onMounted, watch, computed, shallowRef, provide } from 'vue'
import { App } from 'antdv-next'
import { PlusOutlined, EditOutlined, DeleteOutlined, CloseOutlined, SaveOutlined } from '@antdv-next/icons'
import { useAppStore } from '@/stores/app'
import hmContainer from '@/layouts/hmContainer.vue'
import {
  listAllModule, addModule, updateModule, deleteModule,
  listCapability, addCapability, updateCapability, deleteCapability
} from '@/api/thingModel.js'
import { dataTypeMap, parseAbility, stringIfyAbility, getDataType } from '@/views/iot/capability/components/dialog/enmu'
import jsonForm from '@/views/iot/capability/components/jsonForm.vue'

// 向动态组件（object.vue/array.vue）透传，允许编辑JSON对象参数
provide('allowEditInEdit', true)

const { message, modal } = App.useApp()

const appStore = useAppStore()

const isPlatform = computed(() => appStore.isPlatform)

const activeTab = ref('standard')
const selectedModuleId = ref(0)

const tabItems = computed(() => {
  const items = [{ key: 'standard', label: '标准能力' }]
  if (!isPlatform.value) items.push({ key: 'custom', label: '自定义能力' })
  return items
})
const moduleList = ref([])
const capabilityList = ref([])
const loading = ref(false)
const page = ref(1)
const pageSize = ref(20)
const total = ref(0)

const capabilityTypeMap = {
  1: { label: '属性' },
  2: { label: '服务' },
  3: { label: '事件' }
}

// 操作列仅在有编辑权限时展示（企业端查阅标准能力时隐藏）
const columns = computed(() => {
  const cols = [
    { key: 'type', title: '类型', width: 80, align: 'center' },
    { key: 'capabilityName', title: '能力名称', dataIndex: 'capabilityName', width: 140 },
    { key: 'identifier', title: '能力标识', width: 160 },
    { key: 'dataType', title: '数据类型', width: 110 },
    { key: 'dataDefinition', title: '数据定义', width: 160 },
    { key: 'module', title: '所属模块', width: 120 },
    { key: 'descr', title: '描述', dataIndex: 'descr', width: 160, ellipsis: true },
  ]
  if (canEditCap.value) cols.push({ key: 'action', title: '操作', width: 200, fixed: 'right' })
  return cols
})

// 横向滚动宽度随操作列显隐联动
const scrollX = computed(() => canEditCap.value ? 1100 : 930)

watch(activeTab, () => {
  selectedModuleId.value = 0
  fetchModules()
  fetchCapabilities()
})

function fetchModules() {
  const params = {
    companyId: activeTab.value === 'standard' ? '0' : appStore.companyId,
    sourceType: activeTab.value === 'standard' ? 1 : 2
  }
  listAllModule(params).then(res => {
    moduleList.value = res.data || res || []
  })
}

function fetchCapabilities() {
  loading.value = true
  const params = {
    companyId: activeTab.value === 'standard' ? '0' : appStore.companyId,
    sourceType: activeTab.value === 'standard' ? 1 : 2,
    capabilityScheme: 1,
    moduleId: selectedModuleId.value || undefined,
    page: page.value,
    pageSize: pageSize.value
  }
  listCapability(params).then(res => {
    if (res.code === 0 && res.data) {
      capabilityList.value = res.data.list || []
      total.value = res.data.page?.totalCount || 0
    }
  }).finally(() => { loading.value = false })
}

function onModuleSelect(id) { selectedModuleId.value = id; page.value = 1; fetchCapabilities() }

function handleTableChange(pagination) {
  console.log(pagination)
  page.value = pagination.current
  pageSize.value = pagination.pageSize
  fetchCapabilities()
}

const canEditModule = computed(() => isPlatform.value || activeTab.value === 'custom')
const canEditCap = computed(() => isPlatform.value || activeTab.value === 'custom')

// ========== 模块弹窗 ==========
const moduleDialogVisible = ref(false)
const moduleDialogMode = ref('add')
const editingModule = ref(null)
const moduleFormRef = ref(null)
const moduleForm = reactive({ name: '', identifier: '' })

const moduleRules = {
  name: [{ required: true, message: '请输入模块名称', trigger: 'blur' }],
  identifier: [{ required: true, message: '请输入标识符', trigger: 'blur' }]
}

function openModuleDialog(mode, data) {
  if (!canEditModule.value) return
  moduleDialogMode.value = mode
  editingModule.value = data
  moduleForm.name = data?.name || ''
  moduleForm.identifier = data?.identifier || ''
  moduleDialogVisible.value = true
}

async function handleModuleSave() {
  try {
    await moduleFormRef.value.validate()
  } catch { return }
  const data = {
    name: moduleForm.name,
    identifier: moduleForm.identifier,
    sourceType: activeTab.value === 'standard' ? 1 : 2,
    companyId: activeTab.value === 'standard' ? '0' : appStore.companyId
  }
  if (moduleDialogMode.value === 'edit') data.id = editingModule.value.id
  const api = moduleDialogMode.value === 'add' ? addModule : updateModule
  const res = await api(data)
  if (res.code === 0) {
    message.success(moduleDialogMode.value === 'add' ? '模块创建成功' : '模块更新成功')
    moduleDialogVisible.value = false
    fetchModules()
  }
}

function handleModuleDelete(module) {
  if (!canEditModule.value) return
  modal.confirm({
    title: '确认删除',
    content: `模块「${module.name}」下的能力将被同步删除。确定删除？`,
    okText: '确认删除',
    cancelText: '取消',
    okButtonProps: { danger: true },
    onOk: async () => {
      const res = await deleteModule(module.id)
      if (res.code === 0) { message.success('删除成功'); fetchModules(); fetchCapabilities() }
    },
  })
}

// ========== 能力弹窗 ==========
const capDialogVisible = ref(false)
const capDialogMode = ref('add')
const capLoading = ref(false)
const editingCap = ref(null)
const capFormRef = ref(null)

const components = import.meta.glob("../../iot/capability/components/dialog/*.vue", { eager: true })
const JsonModule = shallowRef(null)

const configTypeEnmu = { 1: '属性', 2: '服务', 3: '事件' }
const abilitylabel = computed(() => configTypeEnmu[form.value.capabilityType] + '名称')
const capDialogTitle = computed(() => capDialogMode.value === 'add' ? '添加能力' : '编辑能力')

const typeOptions = [
  { label: '属性', value: 1 },
  { label: '服务', value: 2 },
  { label: '事件', value: 3 },
]

const eventTypeOptions = [
  { label: '信息', value: 'info' },
  { label: '告警', value: 'alarm' },
  { label: '故障', value: 'fault' },
]

const dataTypeOptions = computed(() =>
  [...dataTypeMap].map(([value]) => ({ label: value, value }))
)

const form = ref({
  capabilityType: 1,
  capabilityJson: {},
  capabilityJsonKey: 'int'
})

function buildDefaultJson(cap) {
  switch (cap.capabilityType) {
    case 1: return { ...dataTypeMap.get('int'), Name: cap.capabilityName || '', Identifier: cap.identifier || '' }
    case 2: return { DataType: 'service', Name: cap.capabilityName || '', Identifier: cap.identifier || '', InputParam: {}, OutputParam: {} }
    case 3: return { EventType: 'info', DataType: 'event', Name: cap.capabilityName || '', Identifier: cap.identifier || '', OutputParam: {} }
    default: return {}
  }
}

function initCapForm(mode, row) {
  capDialogMode.value = mode
  editingCap.value = row || null
  if (row) {
    let capJson
    try { capJson = parseAbility(row.capabilityJson) } catch { capJson = null }
    if (!capJson || typeof capJson !== 'object') capJson = buildDefaultJson(row)
    if (!capJson.DataType) {
      if (capJson.dataType) { capJson.DataType = capJson.dataType; delete capJson.dataType }
      else { capJson = buildDefaultJson(row) }
    }
    capJson.Name = capJson.Name || row.capabilityName || ''
    capJson.Identifier = capJson.Identifier || row.identifier || ''
    if (row.capabilityType === 1) {
      changeDataType(capJson.DataType)
    } else {
      form.value.capabilityJsonKey = ''
    }
    form.value = { ...row, capabilityJsonKey: capJson.DataType, capabilityJson: capJson }
  } else {
    capFormRef.value?.resetFields()
    form.value = { capabilityType: 1, capabilityName: '', identifier: '', capabilityJson: {}, capabilityJsonKey: 'int' }
    changeDataType(form.value.capabilityJsonKey)
  }
  capDialogVisible.value = true
}

const rules = {
  capabilityType: [{ required: true, message: '请选择功能类型', trigger: 'change' }],
  capabilityJsonKey: [{ required: true, message: '请选择数据类型', trigger: 'change' }],
  capabilityJson: {
    Name: [
      { required: true, message: '请输入名称', trigger: 'blur' },
      { min: 2, max: 50, message: '长度在 2 到 50 个字符', trigger: 'blur' }
    ],
    Identifier: [
      { required: true, message: '请输入标识符', trigger: 'blur' },
      { pattern: /[a-zA-Z0-9_]*$/, message: '标识符只能包含字母、数字和下划线', trigger: 'blur' }
    ]
  }
}

function changeDataType(e) {
  const dataType = dataTypeMap.get(e) || dataTypeMap.get('int')
  const comp = components[`../../iot/capability/components/dialog/${dataType.DataType}.vue`]
  if (comp) {
    form.value.capabilityJson = {
      ...JSON.parse(JSON.stringify(dataType)),
      Name: form.value.capabilityJson.Name,
      Identifier: form.value.capabilityJson.Identifier,
    }
    JsonModule.value = comp.default
  }
}

function changeConfigType() {
  if (form.value.capabilityType === 1) {
    changeDataType(form.value.capabilityJsonKey)
  } else if (form.value.capabilityType === 2) {
    form.value.capabilityJson = {
      DataType: 'service', Name: '', Identifier: '',
      InputParam: {}, OutputParam: {},
    }
  } else if (form.value.capabilityType === 3) {
    form.value.capabilityJson = {
      EventType: 'info', Name: '', DataType: 'event',
      Identifier: '', OutputParam: {},
    }
  }
}

const showEditModel = ref(false)
const editJson = ref({ Name: '', Identifier: '', capabilityJsonKey: 'int' })
let objectKey = ''

function addChild(key) {
  objectKey = key
  const dataType = dataTypeMap.get('int')
  editJson.value = { ...dataType }
  showEditModel.value = true
}

function editRow(item, key) {
  objectKey = key
  editJson.value = item
  showEditModel.value = true
}

function deleteRow(key) {
  form.value.capabilityJson[key] = {}
}

function onParamSuccess(e) {
  form.value.capabilityJson[objectKey] = e
}

async function handleCapSave() {
  try {
    capLoading.value = true
    await capFormRef.value.validate()
    const params = {
      ...form.value,
      capabilityJsonKey: undefined,
      capabilityJson: stringIfyAbility(form.value.capabilityJson),
      capabilityName: form.value.capabilityJson.Name,
      identifier: form.value.capabilityJson.Identifier,
      descr: form.value.capabilityJson.Description,
      companyId: activeTab.value === 'standard' ? '0' : appStore.companyId,
      moduleId: selectedModuleId.value || 0,
      sourceType: activeTab.value === 'standard' ? 1 : 2,
      capabilityScheme: 1,
    }
    if (capDialogMode.value === 'edit') params.id = editingCap.value.id
    const api = capDialogMode.value === 'add' ? addCapability : updateCapability
    const res = await api(params)
    if (res.code === 0) {
      message.success(capDialogMode.value === 'add' ? '能力创建成功' : '能力更新成功')
      capDialogVisible.value = false
      fetchCapabilities()
    }
  } catch (error) {
    console.error('表单提交失败:', error)
  } finally {
    capLoading.value = false
  }
}

function handleCapDelete(cap) {
  if (!canEditCap.value) return
  modal.confirm({
    title: '确认删除',
    content: `确定删除能力「${cap.capabilityName}」？`,
    okText: '确认删除',
    cancelText: '取消',
    okButtonProps: { danger: true },
    onOk: async () => {
      const res = await deleteCapability(cap.id)
      if (res.code === 0) { message.success('删除成功'); fetchCapabilities() }
    },
  })
}

onMounted(() => { fetchModules(); fetchCapabilities() })

function resolveDataType(row) {
  try {
    const json = row.capabilityJson ? JSON.parse(row.capabilityJson) : null
    if (!json) return '-'
    const m = { int: 'Int(数字)', boolean: 'Boolean(布尔)', string: 'String(字符串)', object: 'Object(对象)', enum: 'Enum(枚举)' }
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
    if (json.DataType === 'array') {
      const typeMap = { int: 'Int', string: 'String', object: 'Object' }
      const elType = typeMap[json.ElementType] || json.ElementType || '-'
      const count = json.ElementCount != null ? json.ElementCount : '-'
      return `元素: ${elType}  最大: ${count} 项`
    }
    return '-'
  } catch { return '-' }
}

function resolveModuleName(moduleId) {
  if (!moduleId) return '-'
  const m = moduleList.value.find(item => item.id === moduleId)
  return m?.name || '-'
}
</script>

<template>
  <hmContainer>
    <a-card variant="borderless" class="w-full">
      <a-tabs v-model:active-key="activeTab" class="mb-12" :items="tabItems" />

      <div class="capability-body">
        <div class="module-sidebar">
          <div class="sidebar-header">
            <span>能力模块</span>
            <a-button v-hasPermi="'iot:capability:add'" v-if="canEditModule" size="small" type="primary" variant="text"
              @click="openModuleDialog('add')"><template #icon>
                <PlusOutlined />
              </template>+
              添加</a-button>
          </div>
          <div class="module-item" :class="{ active: selectedModuleId === 0 }" @click="onModuleSelect(0)">全部</div>
          <div v-for="m in moduleList" :key="m.id" class="module-item" :class="{ active: selectedModuleId === m.id }"
            @click="onModuleSelect(m.id)">
            <div class="module-name">{{ m.name }}</div>
            <div class="module-identifier">{{ m.identifier }}</div>
            <div v-if="canEditModule" class="module-actions">
              <a-button v-hasPermi="'iot:capability:edit'" type="link" @click.stop="openModuleDialog('edit', m)"><template #icon>
                  <EditOutlined />
                </template>编辑</a-button>
              <a-button v-hasPermi="'iot:capability:delete'" type="link" danger @click.stop="handleModuleDelete(m)"><template #icon>
                  <DeleteOutlined />
                </template>删除</a-button>
            </div>
          </div>
        </div>

        <div class="capability-main">
          <div v-if="canEditCap" class="mb-12 text-right">
            <a-button type="primary" @click="initCapForm('add')">
              <template #icon>
                <PlusOutlined />
              </template>
              {{ activeTab === 'standard' ? '添加标准能力' : '添加自定义能力' }}
            </a-button>
          </div>

          <a-table :data-source="capabilityList" :columns="columns" :loading="loading" bordered row-key="id"
            :scroll="{ x: scrollX }" @change="handleTableChange"
            :pagination="{ current: page, pageSize: pageSize, total: total, showTotal: t => `共 ${t} 条` }">
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'type'">
                <a-tag color="default">{{ capabilityTypeMap[record.capabilityType]?.label || '未知' }}</a-tag>
              </template>
              <template v-else-if="column.key === 'identifier'">
                <code>{{ record.identifier }}</code>
              </template>
              <template v-else-if="column.key === 'dataType'">
                {{ resolveDataType(record) }}
              </template>
              <template v-else-if="column.key === 'dataDefinition'">
                {{ resolveDataDefinition(record) }}
              </template>
              <template v-else-if="column.key === 'module'">
                {{ resolveModuleName(record.moduleId) }}
              </template>
              <template v-else-if="column.key === 'descr'">
                {{ record.descr }}
              </template>
              <template v-else-if="column.key === 'action' && canEditCap">
                <a-space>
                  <a-button v-hasPermi="'iot:capability:edit'" type="link" @click="initCapForm('edit', record)"><template #icon>
                      <EditOutlined />
                    </template>编辑</a-button>
                  <a-button v-hasPermi="'iot:capability:delete'" type="link" danger class="ml-8" @click="handleCapDelete(record)"><template #icon>
                      <DeleteOutlined />
                    </template>删除</a-button>
                </a-space>
              </template>
            </template>
            <template #emptyText>
              <a-empty description="暂无能力" />
            </template>
          </a-table>
        </div>
      </div>
    </a-card>

    <!-- 模块弹窗 -->
    <a-modal v-model:open="moduleDialogVisible" :title="moduleDialogMode === 'add' ? '新增模块' : '编辑模块'" :width="480"
      destroy-on-hidden>
      <a-form ref="moduleFormRef" :model="moduleForm" :rules="moduleRules" :label-col="{ flex: '80px' }">
        <a-form-item label="模块名称" name="name">
          <a-input v-model:value="moduleForm.name" />
        </a-form-item>
        <a-form-item label="标识符" name="identifier">
          <a-input v-model:value="moduleForm.identifier" placeholder="PascalCase" />
        </a-form-item>
      </a-form>
      <template #footer>
        <a-space>
          <a-button @click="moduleDialogVisible = false"><template #icon>
              <CloseOutlined />
            </template>取消</a-button>
          <a-button type="primary" @click="handleModuleSave"><template #icon>
              <SaveOutlined />
            </template>保存</a-button>
        </a-space>
      </template>
    </a-modal>

    <!-- 能力弹窗 -->
    <a-modal v-model:open="capDialogVisible" :title="capDialogTitle" :width="860" :mask="{ closable: false }"
      destroy-on-hidden>
      <a-form ref="capFormRef" :model="form" :rules="rules" :label-col="{ flex: '100px' }" :disabled="capLoading">
        <a-form-item label="功能类型" name="capabilityType">
          <a-radio-group v-model:value="form.capabilityType" :options="typeOptions" option-type="button"
            @change="changeConfigType" />
        </a-form-item>
        <a-form-item :label="abilitylabel" name="capabilityJson.Name">
          <a-input :maxlength="40" show-count v-model:value="form.capabilityJson.Name" placeholder="请输入名称" />
        </a-form-item>
        <a-form-item label="标识符" name="capabilityJson.Identifier">
          <a-input :maxlength="40" show-count v-model:value="form.capabilityJson.Identifier"
            placeholder="功能的字符串表示，全局唯一，支持字母、数字和下划线，以字母开头" />
        </a-form-item>

        <template v-if="form.capabilityType === 1" key="capabilityType.1">
          <a-divider title-placement="center">数据类型配置项</a-divider>
          <a-form-item label="数据类型" name="capabilityJsonKey">
            <a-select v-model:value="form.capabilityJsonKey" :options="dataTypeOptions" @change="changeDataType" />
          </a-form-item>
          <component :is="JsonModule" v-model:json="form.capabilityJson" />
          <a-divider />
        </template>

        <template v-else-if="form.capabilityType === 2" key="capabilityType.2">
          <a-form-item label="输入参数" name="capabilityJson.InputParam">
            <a-space direction="vertical" :align="'start'">
              <div class="flex"
                v-if="form.capabilityJson.InputParam && Object.keys(form.capabilityJson.InputParam).length > 0">
                <a-input disabled :value="form.capabilityJson.InputParam.Identifier" style="width:200px">
                  <template #addon-before>{{ form.capabilityJson.InputParam.Name }}</template>
                </a-input>
                <span class="pl-14 pr-14">~</span>
                <a-space>
                  <a-input disabled :value="getDataType(form.capabilityJson.InputParam.capabilityJsonKey)"
                    style="width:200px">
                    <template #addon-before>类型</template>
                  </a-input>
                  <a-button type="link" @click="editRow(form.capabilityJson.InputParam, 'InputParam')"><template #icon>
                      <EditOutlined />
                    </template>编辑</a-button>
                  <a-button type="link" danger @click="deleteRow('InputParam')"><template #icon>
                      <DeleteOutlined />
                    </template>删除</a-button>
                </a-space>
              </div>
              <a-button v-if="form.capabilityJson.InputParam && Object.keys(form.capabilityJson.InputParam).length <= 0"
                type="link" @click="addChild('InputParam')">
                <template #icon>
                  <PlusOutlined />
                </template>
                新增参数
              </a-button>
            </a-space>
          </a-form-item>
          <a-form-item label="输出参数" name="capabilityJson.OutputParam">
            <a-space direction="vertical" :align="'start'">
              <div class="flex"
                v-if="form.capabilityJson.OutputParam && Object.keys(form.capabilityJson.OutputParam).length > 0">
                <a-input disabled :value="form.capabilityJson.OutputParam.Identifier" style="width:200px">
                  <template #addon-before>{{ form.capabilityJson.OutputParam.Name }}</template>
                </a-input>
                <span class="pl-14 pr-14">~</span>
                <a-space>
                  <a-input disabled :value="getDataType(form.capabilityJson.OutputParam.capabilityJsonKey)"
                    style="width:200px">
                    <template #addon-before>类型</template>
                  </a-input>
                  <a-button type="link" @click="editRow(form.capabilityJson.OutputParam, 'OutputParam')"><template
                      #icon>
                      <EditOutlined />
                    </template>编辑</a-button>
                  <a-button type="link" danger @click="deleteRow('OutputParam')"><template #icon>
                      <DeleteOutlined />
                    </template>删除</a-button>
                </a-space>
              </div>
              <a-button
                v-if="form.capabilityJson.OutputParam && Object.keys(form.capabilityJson.OutputParam).length <= 0"
                type="link" @click="addChild('OutputParam')">
                <template #icon>
                  <PlusOutlined />
                </template>
                新增参数
              </a-button>
            </a-space>
          </a-form-item>
        </template>

        <template v-else-if="form.capabilityType === 3" key="capabilityType.3">
          <a-form-item label="事件类型" name="capabilityJson.EventType">
            <a-radio-group v-model:value="form.capabilityJson.EventType" :options="eventTypeOptions" />
          </a-form-item>
          <a-form-item label="输出参数" name="capabilityJson.OutputParam">
            <a-space direction="vertical" :align="'start'">
              <div class="flex"
                v-if="form.capabilityJson.OutputParam && Object.keys(form.capabilityJson.OutputParam).length > 0">
                <a-input disabled :value="form.capabilityJson.OutputParam.Identifier" style="width:200px">
                  <template #addon-before>{{ form.capabilityJson.OutputParam.Name }}</template>
                </a-input>
                <span class="pl-14 pr-14">~</span>
                <a-space>
                  <a-input disabled :value="getDataType(form.capabilityJson.OutputParam.capabilityJsonKey)"
                    style="width:200px">
                    <template #addon-before>类型</template>
                  </a-input>
                  <a-button type="link" @click="editRow(form.capabilityJson.OutputParam, 'OutputParam')"><template
                      #icon>
                      <EditOutlined />
                    </template>编辑</a-button>
                  <a-button type="link" danger @click="deleteRow('OutputParam')"><template #icon>
                      <DeleteOutlined />
                    </template>删除</a-button>
                </a-space>
              </div>
              <a-button
                v-if="form.capabilityJson.OutputParam && Object.keys(form.capabilityJson.OutputParam).length <= 0"
                type="link" @click="addChild('OutputParam')">
                <template #icon>
                  <PlusOutlined />
                </template>
                新增参数
              </a-button>
            </a-space>
          </a-form-item>
        </template>

        <a-form-item label="描述" name="capabilityJson.Description">
          <a-textarea v-model:value="form.capabilityJson.Description" placeholder="请输入描述" />
        </a-form-item>
      </a-form>
      <jsonForm v-model:show="showEditModel" v-model:json="editJson" @success="onParamSuccess"
        :allowEditInEdit="true" />
      <template #footer>
        <a-space>
          <a-button @click="capDialogVisible = false" :disabled="capLoading"><template #icon>
              <CloseOutlined />
            </template>取消</a-button>
          <a-button type="primary" @click="handleCapSave" :loading="capLoading"><template #icon>
              <SaveOutlined />
            </template>保存</a-button>
        </a-space>
      </template>
    </a-modal>
  </hmContainer>
</template>

<style scoped>
.capability-body {
  display: flex;
  gap: 16px;
}

.module-sidebar {
  width: 200px;
  flex-shrink: 0;
  background: #f5f7fa;
  border-radius: 6px;
  padding: 8px 0;
}

.sidebar-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 12px 8px;
  font-weight: 600;
  font-size: 14px;
}

.module-item {
  padding: 10px 12px;
  cursor: pointer;
  border-radius: 4px;
  margin: 2px 4px;
}

.module-item:hover {
  background: #e8eaed;
}

.module-item.active {
  background: #e6f4ff;
  color: #1677ff;
  font-weight: 600;
}

.module-name {
  font-size: 14px;
}

.module-identifier {
  font-size: 12px;
  color: #909399;
  font-family: monospace;
}

.module-actions {
  display: none;
  gap: 8px;
  margin-top: 2px;
}

.module-item:hover .module-actions {
  display: flex;
}

.capability-main {
  flex: 1;
  min-width: 0;
}

code {
  font-family: monospace;
  color: #909399;
  font-size: 12px;
}

.flex {
  display: flex;
  align-items: center;
}
</style>

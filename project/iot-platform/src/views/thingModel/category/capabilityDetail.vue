<script setup>
import { ref, computed, onMounted, shallowRef } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { App } from 'antdv-next'
import { PlusOutlined, ArrowLeftOutlined, EditOutlined, DeleteOutlined, CloseOutlined, SaveOutlined, ClearOutlined } from '@antdv-next/icons'
import hmContainer from '@/layouts/hmContainer.vue'
import {
  getCategoryCapabilities, removeCategoryCapability, updateCategoryCapability,
  importCapabilities, getAvailableCapabilities
} from '@/api/thingModel.js'
import { dataTypeMap, parseAbility, stringIfyAbility, getDataType } from '@/views/iot/capability/components/dialog/enmu'
import jsonForm from '@/views/iot/capability/components/jsonForm.vue'

const { message, modal } = App.useApp()

function resolveDataType(row) {
  try {
    const json = row.capabilityJson ? JSON.parse(row.capabilityJson) : null
    if (!json) return '-'
    const m = { int: 'Int(数字)', boolean: 'Boolean(布尔)', string: 'String(字符串)', object: 'Object(对象)', enum: 'Enum(枚举)', array: 'Array(数组)' }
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
      const typeMap = { int:'Int(数字)', string:'String(字符串)', object:'Object(对象)' }
      const elType = typeMap[json.ElementType] || json.ElementType || '-'
      const count = json.ElementCount != null ? json.ElementCount : '-'
      return `元素个数: ${count}, 元素类型: ${elType}`
    }
    return '-'
  } catch { return '-' }
}

function resolveModuleName(moduleId) {
  if (!moduleId) return '-'
  const found = modules.value.find(m => m.moduleId === moduleId)
  return found?.moduleName || '-'
}

const route = useRoute()
const router = useRouter()
const categoryId = Number(route.params.id)
const categoryName = route.query.name || ''
const loading = ref(false)
const selectedModuleId = ref(null)
const modules = ref([])
const totalCount = ref(0)

const columns = [
  { key: 'capabilityName', title: '能力名称', dataIndex: 'capabilityName', width: 140 },
  { key: 'identifier', title: '标识符', width: 160 },
  { key: 'type', title: '类型', width: 80, align: 'center' },
  { key: 'dataType', title: '数据类型', width: 130 },
  { key: 'dataDefinition', title: '数据定义', width: 180 },
  { key: 'module', title: '所属模块', width: 120 },
  { key: 'descr', title: '描述', dataIndex: 'descr', width: 160, ellipsis: true },
  { key: 'action', title: '操作', width: 160, fixed: 'right' },
]

function fetchList() {
  loading.value = true
  getCategoryCapabilities({ id: categoryId, sourceType: 1 }).then(res => {
    if (res.code === 0 && res.data) {
      modules.value = res.data.modules || []
      totalCount.value = res.data.totalCount || 0
    }
  }).finally(() => { loading.value = false })
}

const filteredCaps = computed(() => {
  if (selectedModuleId.value === null) {
    let all = []
    modules.value.forEach(m => all = all.concat(m.capabilities || []))
    return all
  }
  const m = modules.value.find(m => m.moduleId === selectedModuleId.value)
  return m?.capabilities || []
})

function handleRemove(cap) {
  modal.confirm({
    title: '确认移除',
    content: `确定从该类目移除能力「${cap.capabilityName}」？`,
    okText: '确认移除',
    cancelText: '取消',
    okButtonProps: { danger: true },
    onOk: async () => {
      const res = await removeCategoryCapability({ id: categoryId, capId: cap.id })
      if (res.code === 0) {
        message.success('已移除')
        fetchList()
      }
    },
  })
}

// ========== 编辑能力弹窗 ==========
const editVisible = ref(false)
const editLoading = ref(false)
const editingCap = ref(null)
const editFormRef = ref(null)

const editRules = {
  capabilityType: [{ required: true, message: '请选择功能类型', trigger: 'change' }],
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

const components = import.meta.glob("../../iot/capability/components/dialog/*.vue", { eager: true })
const JsonModule = shallowRef(null)

const configTypeEnmu = { 1: '属性', 2: '服务', 3: '事件' }
const abilitylabel = computed(() => configTypeEnmu[form.value.capabilityType] + '名称')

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

function openEdit(cap) {
  editingCap.value = cap
  let capJson
  try { capJson = parseAbility(cap.capabilityJson) } catch { capJson = null }
  if (!capJson || typeof capJson !== 'object') capJson = buildDefaultJson(cap)
  if (!capJson.DataType) {
    if (capJson.dataType) { capJson.DataType = capJson.dataType; delete capJson.dataType }
    else { capJson = buildDefaultJson(cap) }
  }
  capJson.Name = capJson.Name || cap.capabilityName || ''
  capJson.Identifier = capJson.Identifier || cap.identifier || ''
  if (cap.capabilityType !== 1) {
    form.value.capabilityJsonKey = ''
  } else {
    changeDataType(capJson.DataType)
  }
  form.value = { ...cap, capabilityJsonKey: capJson.DataType, capabilityJson: capJson }
  editVisible.value = true
}

const typeOptions = [
  { label: '属性', value: 1 },
  { label: '服务', value: 2 },
  { label: '事件', value: 3 },
]

const dataTypeOptions = computed(() =>
  [...dataTypeMap].map(([value]) => ({ label: value, value }))
)

const eventTypeOptions = [
  { label: '信息', value: 'info' },
  { label: '告警', value: 'alarm' },
  { label: '故障', value: 'fault' },
]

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

async function handleEditSave() {
  try {
    editLoading.value = true
    await editFormRef.value.validate()
    const res = await updateCategoryCapability({
      id: categoryId,
      capId: editingCap.value.id,
      capabilityJson: stringIfyAbility(form.value.capabilityJson),
      descr: form.value.capabilityJson.Description
    })
    if (res.code === 0) { message.success('参数已更新'); editVisible.value = false; fetchList() }
  } catch (error) {
    console.error('提交失败:', error)
  } finally {
    editLoading.value = false
  }
}

// ========== 导入穿梭框 ==========
const importVisible = ref(false)
const availableModules = ref([])
const rightList = ref([])
const leftChecked = ref([])
const importLoading = ref(false)
const searchKeyword = ref('')
let searchTimer = null

function openImport() {
  rightList.value = []
  leftChecked.value = []
  searchKeyword.value = ''
  loadAvailable()
  importVisible.value = true
}

async function loadAvailable() {
  importLoading.value = true
  try {
    const res = await getAvailableCapabilities({ id: categoryId, sourceType: 1, keyword: searchKeyword.value || undefined })
    availableModules.value = res.data?.modules || res.modules || []
  } finally { importLoading.value = false }
}

function onSearchInput() {
  leftChecked.value = []
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => { loadAvailable() }, 300)
}

function toggleChecked(id, e) {
  if (e.target.checked) {
    if (!leftChecked.value.includes(id)) leftChecked.value.push(id)
  } else {
    const idx = leftChecked.value.indexOf(id)
    if (idx !== -1) leftChecked.value.splice(idx, 1)
  }
}

function moveToRight() {
  for (const id of leftChecked.value) {
    for (const m of availableModules.value) {
      const cap = m.capabilities.find(c => c.id === id)
      if (cap) { if (!rightList.value.find(r => r.id === cap.id)) rightList.value.push({ ...cap, moduleName: m.moduleName }); break }
    }
  }
  leftChecked.value = []
}

function removeFromRight(cap) {
  const idx = rightList.value.findIndex(r => r.id === cap.id)
  if (idx !== -1) rightList.value.splice(idx, 1)
}

function clearRight() {
  rightList.value = []
}

const rightIdSet = computed(() => new Set(rightList.value.map(r => r.id)))

function typeLabel(type) {
  return type === 1 ? '属性' : type === 2 ? '服务' : '事件'
}

async function handleImport() {
  const ids = rightList.value.map(r => r.id)
  if (ids.length === 0) return
  const res = await importCapabilities({ capabilityIds: ids, id: categoryId })
  if (res.code === 0) { message.success('导入成功'); importVisible.value = false; fetchList() }
}

onMounted(fetchList)
</script>

<template>
  <hmContainer>
    <a-card variant="borderless">
      <div class="header-bar mb-12">
        <a-button type="link" @click="router.push('/thing-model/category')"><template #icon><ArrowLeftOutlined /></template>← 返回</a-button>
        <span class="text-16 font-600 ml-16">类目：{{ categoryName }}</span>
        <span class="text-13 text-gray-400 ml-8">共 {{ totalCount }} 个标准能力</span>
        <a-button type="primary" class="ml-auto" @click="openImport"><template #icon><PlusOutlined /></template>导入能力</a-button>
      </div>

      <div class="detail-body">
        <div class="module-sidebar">
          <div class="module-item" :class="{ active: selectedModuleId === null }" @click="selectedModuleId = null">全部</div>
          <div v-for="m in modules" :key="m.moduleId" class="module-item" :class="{ active: selectedModuleId === m.moduleId }" @click="selectedModuleId = m.moduleId">
            {{ m.moduleName || '其他' }}
          </div>
        </div>

        <div class="cap-table">
          <a-table :data-source="filteredCaps" :columns="columns" :loading="loading" bordered row-key="id"
            :scroll="{ x: 1100 }" :pagination="false">
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'identifier'">
                <code>{{ record.identifier }}</code>
              </template>
              <template v-else-if="column.key === 'type'">
                <a-tag color="default">{{ typeLabel(record.capabilityType) }}</a-tag>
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
              <template v-else-if="column.key === 'action'">
                <a-button type="link" @click="openEdit(record)"><template #icon><EditOutlined /></template>编辑</a-button>
                <a-button type="link" danger class="ml-8" @click="handleRemove(record)"><template #icon><DeleteOutlined /></template>移除</a-button>
              </template>
            </template>
            <template #emptyText>
              <a-empty description="暂无能力" />
            </template>
          </a-table>
        </div>
      </div>
    </a-card>

    <!-- 编辑能力弹窗 -->
    <a-modal v-model:open="editVisible" title="编辑能力参数" :width="860" :mask="{ closable: false }" destroy-on-hidden>
      <a-form :model="form" :rules="editRules" ref="editFormRef" :label-col="{ flex: '100px' }" :disabled="editLoading">
        <a-form-item label="功能类型" name="capabilityType">
          <a-radio-group v-model:value="form.capabilityType" disabled :options="typeOptions" option-type="button" />
        </a-form-item>
        <a-form-item :label="abilitylabel" name="capabilityJson.Name">
          <a-input :maxlength="40" show-count v-model:value="form.capabilityJson.Name" placeholder="请输入名称" disabled />
        </a-form-item>
        <a-form-item label="标识符" name="capabilityJson.Identifier">
          <a-input :maxlength="40" show-count v-model:value="form.capabilityJson.Identifier" placeholder="功能的字符串表示，全局唯一" disabled />
        </a-form-item>

        <template v-if="form.capabilityType === 1" key="capabilityType.1">
          <a-divider title-placement="center">数据类型配置项</a-divider>
          <a-form-item label="数据类型" name="capabilityJsonKey">
            <a-select v-model:value="form.capabilityJsonKey" disabled :options="dataTypeOptions" />
          </a-form-item>
          <component :is="JsonModule" v-model:json="form.capabilityJson" />
          <a-divider />
        </template>

        <template v-else-if="form.capabilityType === 2" key="capabilityType.2">
          <a-form-item label="输入参数">
            <a-space direction="vertical" :align="'start'">
              <div class="flex"
                v-if="form.capabilityJson.InputParam && Object.keys(form.capabilityJson.InputParam).length > 0">
                <a-input disabled :value="form.capabilityJson.InputParam.Identifier" style="width:200px">
                  <template #addon-before>{{ form.capabilityJson.InputParam.Name }}</template>
                </a-input>
                <span class="pl-14 pr-14">~</span>
                <a-space>
                  <a-input disabled :value="getDataType(form.capabilityJson.InputParam.capabilityJsonKey)" style="width:200px">
                    <template #addon-before>类型</template>
                  </a-input>
                  <a-button type="link" @click="editRow(form.capabilityJson.InputParam, 'InputParam')"><template #icon><EditOutlined /></template>编辑</a-button>
                  <a-button type="link" danger @click="deleteRow('InputParam')"><template #icon><DeleteOutlined /></template>删除</a-button>
                </a-space>
              </div>
              <a-button v-if="form.capabilityJson.InputParam && Object.keys(form.capabilityJson.InputParam).length <= 0"
                type="link" @click="addChild('InputParam')">
                <template #icon><PlusOutlined /></template>
                新增参数
              </a-button>
            </a-space>
          </a-form-item>
          <a-form-item label="输出参数">
            <a-space direction="vertical" :align="'start'">
              <div class="flex"
                v-if="form.capabilityJson.OutputParam && Object.keys(form.capabilityJson.OutputParam).length > 0">
                <a-input disabled :value="form.capabilityJson.OutputParam.Identifier" style="width:200px">
                  <template #addon-before>{{ form.capabilityJson.OutputParam.Name }}</template>
                </a-input>
                <span class="pl-14 pr-14">~</span>
                <a-space>
                  <a-input disabled :value="getDataType(form.capabilityJson.OutputParam.capabilityJsonKey)" style="width:200px">
                    <template #addon-before>类型</template>
                  </a-input>
                  <a-button type="link" @click="editRow(form.capabilityJson.OutputParam, 'OutputParam')"><template #icon><EditOutlined /></template>编辑</a-button>
                  <a-button type="link" danger @click="deleteRow('OutputParam')"><template #icon><DeleteOutlined /></template>删除</a-button>
                </a-space>
              </div>
              <a-button v-if="form.capabilityJson.OutputParam && Object.keys(form.capabilityJson.OutputParam).length <= 0"
                type="link" @click="addChild('OutputParam')">
                <template #icon><PlusOutlined /></template>
                新增参数
              </a-button>
            </a-space>
          </a-form-item>
        </template>

        <template v-else-if="form.capabilityType === 3" key="capabilityType.3">
          <a-form-item label="事件类型">
            <a-radio-group v-model:value="form.capabilityJson.EventType" :options="eventTypeOptions" />
          </a-form-item>
          <a-form-item label="输出参数">
            <a-space direction="vertical" :align="'start'">
              <div class="flex"
                v-if="form.capabilityJson.OutputParam && Object.keys(form.capabilityJson.OutputParam).length > 0">
                <a-input disabled :value="form.capabilityJson.OutputParam.Identifier" style="width:200px">
                  <template #addon-before>{{ form.capabilityJson.OutputParam.Name }}</template>
                </a-input>
                <span class="pl-14 pr-14">~</span>
                <a-space>
                  <a-input disabled :value="getDataType(form.capabilityJson.OutputParam.capabilityJsonKey)" style="width:200px">
                    <template #addon-before>类型</template>
                  </a-input>
                  <a-button type="link" @click="editRow(form.capabilityJson.OutputParam, 'OutputParam')"><template #icon><EditOutlined /></template>编辑</a-button>
                  <a-button type="link" danger @click="deleteRow('OutputParam')"><template #icon><DeleteOutlined /></template>删除</a-button>
                </a-space>
              </div>
              <a-button v-if="form.capabilityJson.OutputParam && Object.keys(form.capabilityJson.OutputParam).length <= 0"
                type="link" @click="addChild('OutputParam')">
                <template #icon><PlusOutlined /></template>
                新增参数
              </a-button>
            </a-space>
          </a-form-item>
        </template>

        <a-form-item label="描述">
          <a-textarea v-model:value="form.capabilityJson.Description" placeholder="请输入描述" />
        </a-form-item>
      </a-form>
      <jsonForm v-model:show="showEditModel" v-model:json="editJson" @success="onParamSuccess" />
      <template #footer>
        <a-space>
          <a-button @click="editVisible = false" :disabled="editLoading"><template #icon><CloseOutlined /></template>取消</a-button>
          <a-button type="primary" @click="handleEditSave" :loading="editLoading"><template #icon><SaveOutlined /></template>保存</a-button>
        </a-space>
      </template>
    </a-modal>

    <!-- 导入穿梭框 -->
    <a-modal v-model:open="importVisible" title="导入能力" :width="960" destroy-on-hidden>
      <a-spin :spinning="importLoading">
        <div class="transfer-body">
          <div class="left-panel">
            <a-input v-model:value="searchKeyword" placeholder="搜索能力名称或标识符" allow-clear class="mb-8" @input="onSearchInput" />
            <div v-for="m in availableModules" :key="m.moduleId" class="module-group mb-12">
              <div class="group-header">{{ m.moduleName || '其他' }}（{{ m.capabilities.filter(c => !rightIdSet.has(c.id)).length }}）</div>
              <div v-for="c in m.capabilities.filter(c => !rightIdSet.has(c.id))" :key="c.id" class="cap-item">
                <a-checkbox :checked="leftChecked.includes(c.id)" @change="e => toggleChecked(c.id, e)" :value="c.id">
                  <a-tag color="default" variant="outlined" class="mr-4">{{ typeLabel(c.capabilityType) }}</a-tag>
                  {{ c.capabilityName }} <code>{{ c.identifier }}</code>
                </a-checkbox>
              </div>
            </div>
          </div>
          <div class="transfer-btns">
            <a-button :disabled="leftChecked.length === 0" @click="moveToRight">→</a-button>
          </div>
          <div class="right-panel">
            <div class="right-header" v-if="rightList.length > 0">
              <span>已选 {{ rightList.length }} 项</span>
              <a-button type="link" danger @click="clearRight"><template #icon><ClearOutlined /></template>清空</a-button>
            </div>
            <div v-for="r in rightList" :key="r.id" class="right-item">
              <a-tag color="default" variant="outlined" class="mr-4">{{ typeLabel(r.capabilityType) }}</a-tag>
              {{ r.capabilityName }} <code>{{ r.identifier }}</code>
              <a-button type="link" danger class="ml-auto" @click="removeFromRight(r)">×</a-button>
            </div>
            <a-empty v-if="rightList.length === 0" description="勾选左侧能力后点击 →" />
          </div>
        </div>
      </a-spin>
      <template #footer>
        <a-button @click="importVisible = false"><template #icon><CloseOutlined /></template>取消</a-button>
        <a-button type="primary" :disabled="rightList.length === 0" @click="handleImport"><template #icon><PlusOutlined /></template>导入（{{ rightList.length }}）</a-button>
      </template>
    </a-modal>
  </hmContainer>
</template>

<style scoped>
.header-bar { display: flex; align-items: center; padding-bottom: 12px; border-bottom: 1px solid #ebeef5; }
.flex { display: flex; align-items: center; }
.detail-body { display: flex; gap: 16px; }
.module-sidebar { width: 200px; flex-shrink: 0; background: #f5f7fa; border-radius: 6px; padding: 8px 0; }
.module-item { padding: 10px 16px; cursor: pointer; border-radius: 4px; margin: 2px 4px; font-size: 14px; }
.module-item:hover { background: #e8eaed; }
.module-item.active { background: #e6f4ff; color: #1677ff; font-weight: 600; }
.cap-table { flex: 1; min-width: 0; }
code { font-family: monospace; color: #909399; font-size: 12px; }
.transfer-body { display: flex; gap: 12px; min-height: 400px; }
.left-panel, .right-panel { flex: 1; border: 1px solid #ebeef5; border-radius: 4px; padding: 8px; overflow-y: auto; max-height: 500px; }
.transfer-btns { display: flex; align-items: center; }
.group-header { font-weight: 600; color: #409EFF; }
.cap-item { padding: 2px 0; }
.right-item { display: flex; align-items: center; padding: 4px 0; }
.right-header { display: flex; justify-content: space-between; align-items: center; padding-bottom: 8px; border-bottom: 1px solid #ebeef5; margin-bottom: 4px; font-size: 13px; }
</style>

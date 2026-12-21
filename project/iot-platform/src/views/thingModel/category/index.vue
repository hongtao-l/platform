<script setup>
import { ref, reactive, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { App } from 'antdv-next'
import {
  PlusOutlined, EditOutlined, DeleteOutlined, CloseOutlined, SaveOutlined,
  EyeOutlined, ClearOutlined, ImportOutlined, NodeExpandOutlined
} from '@antdv-next/icons'
import hmContainer from '@/layouts/hmContainer.vue'
import {
  getCategoryTree, addCategory, updateCategory, deleteCategory,
  importCapabilities, getAvailableCapabilities
} from '@/api/thingModel.js'
import { collectExpandableIds, stripEmptyChildren, toTreeSelectData, isLeafNode } from './treeHelper'

const { message, modal } = App.useApp()

const router = useRouter()
const loading = ref(false)
// 树形数据：children 由后端返回，a-table 按 row-key 自动渲染缩进与展开箭头
const tableData = ref([])
const expandedRowKeys = ref([])

const columns = [
  { key: 'name', title: '类目名称', dataIndex: 'name', width: 240 },
  { key: 'identifier', title: '标识符', dataIndex: 'identifier', width: 180 },
  { key: 'standardCap', title: '标准能力', width: 110, align: 'center' },
  { key: 'customCap', title: '自定义能力', width: 120, align: 'center' },
  { key: 'descr', title: '描述', dataIndex: 'descr', width: 200, ellipsis: true },
  { key: 'action', title: '操作', width: 320, fixed: 'right' },
]

// 只有「有子节点」的行存在展开态；叶子行不参与「全部展开/收起」
const allRowKeys = computed(() => collectExpandableIds(tableData.value))
// 整棵树没有任何子节点时（如存量类目还没挂层级），不显示「全部展开/收起」
const hasChildren = computed(() => allRowKeys.value.length > 0)
const allExpanded = computed(() => {
  if (!allRowKeys.value.length) return false
  const expanded = new Set(expandedRowKeys.value)
  return allRowKeys.value.every((key) => expanded.has(key))
})

function toggleExpandAll() {
  expandedRowKeys.value = allExpanded.value ? [] : [...allRowKeys.value]
}

// 类目树一次拉全量（不分页：父子跨页会断裂）
// 每次刷新后默认「收起所有子项」，需要时由用户点行内箭头或「全部展开」
function fetchTree() {
  loading.value = true
  getCategoryTree().then(res => {
    if (res.code === 0) {
      // 必须先剔除空的 children，否则叶子行会渲染出「点了没反应」的展开箭头
      tableData.value = stripEmptyChildren(res.data || [])
      expandedRowKeys.value = []
    }
  }).finally(() => { loading.value = false })
}

// ========== 类目弹窗 ==========
const dialogVisible = ref(false)
const dialogMode = ref('add')
const editingItem = ref(null)
const formRef = ref(null)
const form = reactive({ name: '', identifier: '', descr: '', parentId: undefined })

// 编辑时剔除「自身及其子孙」，避免把类目挂到自己下面（后端另有防环校验兜底）
const parentTreeData = computed(() =>
  toTreeSelectData(tableData.value, dialogMode.value === 'edit' ? editingItem.value?.id : 0)
)

// parentRow：从某一行的「添加子类目」进入时的默认父级
function openDialog(mode, data, parentRow) {
  dialogMode.value = mode
  editingItem.value = data || null
  form.name = data?.name || ''
  form.identifier = data?.identifier || ''
  form.descr = data?.descr || ''
  // undefined = 不选 = 顶级（不用 null：antdv-next select 对 null 处理有坑）
  form.parentId = mode === 'edit'
    ? (data?.parentId ? data.parentId : undefined)
    : (parentRow?.id || undefined)
  dialogVisible.value = true
}

async function handleSave() {
  if (!formRef.value) return
  try {
    await formRef.value.validateFields()
  } catch {
    return
  }
  const data = { name: form.name, identifier: form.identifier, descr: form.descr, parentId: form.parentId || 0 }
  if (dialogMode.value === 'edit') data.id = editingItem.value.id
  const api = dialogMode.value === 'add' ? addCategory : updateCategory
  const res = await api(data)
  if (res.code === 0) {
    message.success(dialogMode.value === 'add' ? '创建成功' : '更新成功')
    dialogVisible.value = false
    fetchTree()
  }
}

function handleDelete(row) {
  // 有子类目时禁止删除（后端亦有同规则兜底），避免整棵子树被静默孤立
  if (!isLeafNode(row)) {
    message.warning('该类目下存在子类目，请先删除子类目')
    return
  }
  const count = (row.standardCapCount || 0) + (row.customCapCount || 0)
  modal.confirm({
    title: '确认删除',
    content: `类目「${row.name}」关联了 ${count} 个能力。删除将解绑所有关联。`,
    okText: '确认删除',
    cancelText: '取消',
    okButtonProps: { danger: true },
    onOk: async () => {
      const res = await deleteCategory(row.id)
      if (res.code === 0) {
        message.success('删除成功')
        fetchTree()
      }
    },
  })
}

// ========== 导入能力穿梭框 ==========
const importVisible = ref(false)
const importCategoryId = ref(0)
const importCategoryName = ref('')
const availableModules = ref([])
const rightList = ref([])
const leftChecked = ref([])
const importLoading = ref(false)
const searchKeyword = ref('')
let searchTimer = null

function openImport(row) {
  importCategoryId.value = row.id
  importCategoryName.value = row.name
  rightList.value = []
  leftChecked.value = []
  searchKeyword.value = ''
  loadAvailable()
  importVisible.value = true
}

async function loadAvailable() {
  importLoading.value = true
  try {
    const res = await getAvailableCapabilities({ id: importCategoryId.value, sourceType: 1, keyword: searchKeyword.value || undefined })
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
      if (cap) {
        if (!rightList.value.find(r => r.id === cap.id)) {
          rightList.value.push({ ...cap, moduleName: m.moduleName })
        }
        break
      }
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
  const res = await importCapabilities({ capabilityIds: ids, id: Number(importCategoryId.value) })
  if (res.code === 0) {
    message.success(`成功导入 ${res.data?.importedCount || ids.length} 个能力`)
    importVisible.value = false
    fetchTree()
  }
}

function goDetail(row) {
  router.push({ path: `/thing-model/category/${row.id}/capabilities`, query: { name: row.name, identifier: row.identifier } })
}

onMounted(fetchTree)
</script>

<template>
  <hmContainer>
    <a-card variant="borderless">
      <div class="table-toolbar mb-12">
        <a-space :size="8">
          <a-button v-if="hasChildren" @click="toggleExpandAll">
            <template #icon><NodeExpandOutlined /></template>{{ allExpanded ? '全部收起' : '全部展开' }}
          </a-button>
          <a-button v-hasPermi="'iot:category:add'" type="primary" @click="openDialog('add')"><template #icon><PlusOutlined /></template>添加类目</a-button>
        </a-space>
      </div>

      <!-- 树形表格：数据源的 children 字段即层级；:pagination="false" 必须显式传，
           a-table 不传 pagination 时默认渲染内置分页条 -->
      <a-table :data-source="tableData" :columns="columns" :loading="loading" bordered row-key="id"
        :scroll="{ x: 1200 }"
        :pagination="false"
        v-model:expandedRowKeys="expandedRowKeys">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'identifier'">
            <code>{{ record.identifier }}</code>
          </template>
          <template v-else-if="column.key === 'standardCap'">
            <a-button v-if="record.standardCapCount" type="link" @click="goDetail(record)"><template #icon><EyeOutlined /></template>{{ record.standardCapCount }} 个</a-button>
            <span v-else>0</span>
          </template>
          <template v-else-if="column.key === 'customCap'">
            {{ record.customCapCount || 0 }} 个
          </template>
          <template v-else-if="column.key === 'descr'">
            {{ record.descr }}
          </template>
          <template v-else-if="column.key === 'action'">
            <a-space :size="8">
              <a-button v-hasPermi="'iot:category:add'" type="link" size="small" class="p-0" @click="openDialog('add', null, record)"><template #icon><PlusOutlined /></template>添加子类目</a-button>
              <a-button v-hasPermi="'iot:category:import'" type="link" size="small" class="p-0" @click="openImport(record)"><template #icon><ImportOutlined /></template>导入能力</a-button>
              <a-button v-hasPermi="'iot:category:edit'" type="link" size="small" class="p-0" @click="openDialog('edit', record)"><template #icon><EditOutlined /></template>编辑</a-button>
              <a-button v-hasPermi="'iot:category:delete'" type="link" size="small" class="p-0" danger @click="handleDelete(record)"><template #icon><DeleteOutlined /></template>删除</a-button>
            </a-space>
          </template>
        </template>
        <template #emptyText>
          <a-empty description="暂无类目" />
        </template>
      </a-table>
    </a-card>

    <!-- 类目弹窗 -->
    <a-modal v-model:open="dialogVisible" :title="dialogMode === 'add' ? '新增类目' : '编辑类目'" :width="520"
      :mask="{ closable: false }" destroy-on-hidden>
      <a-form ref="formRef" :model="form" :label-col="{ flex: '90px' }">
        <a-form-item label="父级类目" name="parentId">
          <a-tree-select v-model:value="form.parentId" :tree-data="parentTreeData"
            show-search tree-node-filter-prop="title" tree-default-expand-all allow-clear
            :dropdown-style="{ maxHeight: '320px', overflow: 'auto' }"
            placeholder="不选则为顶级类目" style="width: 100%" />
        </a-form-item>
        <a-form-item label="类目名称" name="name" :rules="[{ required: true, message: '请输入类目名称' }]">
          <a-input v-model:value="form.name" :maxlength="40" show-count placeholder="请输入类目名称" />
        </a-form-item>
        <a-form-item label="标识符" name="identifier" :rules="[{ required: true, message: '请输入标识符' }]">
          <a-input v-model:value="form.identifier" placeholder="PascalCase" />
        </a-form-item>
        <a-form-item label="描述" name="descr">
          <a-textarea v-model:value="form.descr" :maxlength="200" show-count placeholder="请输入类目描述" />
        </a-form-item>
      </a-form>
      <template #footer>
        <a-button @click="dialogVisible = false"><template #icon><CloseOutlined /></template>取消</a-button>
        <a-button type="primary" @click="handleSave"><template #icon><SaveOutlined /></template>保存</a-button>
      </template>
    </a-modal>

    <!-- 导入能力穿梭框 -->
    <a-modal v-model:open="importVisible" :title="`导入能力 — ${importCategoryName}`" :width="960" destroy-on-hidden>
      <a-spin :spinning="importLoading">
        <div class="transfer-body">
          <div class="left-panel">
            <a-input v-model:value="searchKeyword" placeholder="搜索能力名称或标识符" allow-clear class="mb-8" @input="onSearchInput" />
            <div v-for="m in availableModules" :key="m.moduleId" class="module-group mb-12">
              <div class="group-header">{{ m.moduleName || '其他' }}（{{ m.capabilities.filter(c => !rightIdSet.has(c.id)).length }}）</div>
              <div v-for="c in m.capabilities.filter(c => !rightIdSet.has(c.id))" :key="c.id" class="cap-item">
                <a-checkbox :checked="leftChecked.includes(c.id)" @change="e => toggleChecked(c.id, e)" :value="c.id">
                  <a-tag color="default" variant="outlined" class="mr-4">{{ typeLabel(c.capabilityType) }}</a-tag>
                  {{ c.capabilityName }}
                  <code>{{ c.identifier }}</code>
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
            <a-empty v-if="rightList.length === 0" description="左侧勾选后点击 → 添加" />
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
code { font-family: monospace; color: #909399; font-size: 12px; }
.table-toolbar { text-align: right; }
.transfer-body { display: flex; gap: 12px; min-height: 400px; }
.left-panel, .right-panel { flex: 1; border: 1px solid #ebeef5; border-radius: 4px; padding: 8px; overflow-y: auto; max-height: 500px; }
.transfer-btns { display: flex; align-items: center; }
.group-header { font-weight: 600; color: #409EFF; }
.cap-item { padding: 2px 0; }
.right-item { display: flex; align-items: center; padding: 4px 0; }
.right-header { display: flex; justify-content: space-between; align-items: center; padding-bottom: 8px; border-bottom: 1px solid #ebeef5; margin-bottom: 4px; font-size: 13px; }
</style>

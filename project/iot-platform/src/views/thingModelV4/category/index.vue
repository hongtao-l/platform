<template>
  <hmContainer>
    <a-card variant="borderless">
      <div class="toolbar">
        <a-button v-hasPermi="'iotV4:category:add'" type="primary" @click="openCategoryDialog()">添加类目</a-button>
        <FilterPill v-model="scopeFilter" :options="scopeOptions" @change="reload" />
        <a-input-search
          v-model:value="keyword"
          placeholder="搜索类目名称/标识"
          allow-clear
          style="width: 240px"
          @search="reload"
        />
      </div>

      <a-table
        :data-source="displayTree"
        :columns="columns"
        :loading="loading"
        row-key="id"
        v-model:expandedRowKeys="expandedKeys"
        :pagination="false"
        :scroll="{ x: 1230 }"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'name'">
            <span class="name-cell">
              <span class="dot" :class="{ root: !record.parentId }" />
              {{ record.name }}
            </span>
          </template>
          <template v-else-if="column.key === 'identifier'">
            <code class="font-mono">{{ record.identifier }}</code>
          </template>
          <template v-else-if="column.key === 'capabilityCount'">
            <a-button type="link" size="small" @click="goDetail(record, 'capability')">{{ record.capabilityCount || 0 }} 个</a-button>
          </template>
          <template v-else-if="column.key === 'serviceCount'">
            <a-button type="link" size="small" @click="goDetail(record, 'service')">{{ record.serviceCount || 0 }} 个</a-button>
          </template>
          <template v-else-if="column.key === 'appConfigCount'">
            <a-button type="link" size="small" @click="goDetail(record, 'app')">{{ record.appConfigCount || 0 }} 个</a-button>
          </template>
          <template v-else-if="column.key === 'productConfigCount'">
            <a-button type="link" size="small" @click="goDetail(record, 'product')">{{ record.productConfigCount || 0 }} 个</a-button>
          </template>
          <template v-else-if="column.key === 'action'">
            <a-button v-hasPermi="'iotV4:category:edit'" type="link" @click="openCategoryDialog(record)">编辑</a-button>
            <a-button v-hasPermi="'iotV4:category:delete'" type="link" danger @click="handleDelete(record)">删除</a-button>
          </template>
        </template>
        <template #emptyText>
          <a-empty description="暂无设备类目" />
        </template>
      </a-table>

      <div class="table-footer">共 {{ totalCount }} 个类目</div>
    </a-card>

    <a-modal
      v-model:open="dialogVisible"
      :title="editingCategory ? '编辑类目' : '添加类目'"
      :width="520"
      :mask="{ closable: false }"
      destroy-on-hidden
      @ok="handleSubmit"
    >
      <a-form :label-col="{ flex: '90px' }" :model="form">
        <a-form-item label="父级类目">
          <a-tree-select
            v-model:value="form.parentId"
            :tree-data="parentOptions"
            placeholder="不选则为顶级类目"
            allow-clear
            tree-default-expand-all
            style="width: 100%"
          />
        </a-form-item>
        <a-form-item label="类目名称" required>
          <a-input v-model:value="form.name" :maxlength="40" placeholder="1~40 个字符" />
        </a-form-item>
        <a-form-item label="类目标识" required>
          <a-input v-model:value="form.identifier" :maxlength="40" placeholder="字母开头，仅字母/数字/下划线" />
        </a-form-item>
        <a-form-item label="描述">
          <a-input v-model:value="form.descr" :maxlength="200" />
        </a-form-item>
      </a-form>
    </a-modal>
  </hmContainer>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { App } from 'antdv-next'
import { useRouter } from 'vue-router'
import { v4CategoryTree, v4AddCategory, v4UpdateCategory, v4DeleteCategory } from '@/api/thingModelV4'
import FilterPill from '../components/FilterPill.vue'

const { message, modal } = App.useApp()
const router = useRouter()

const scopeOptions = computed(() => [
  { value: 'all', label: `全部 ${totalCount.value}` },
  { value: 'root', label: `顶级 ${tree.value.length}` },
  { value: 'child', label: `子类目 ${Math.max(totalCount.value - tree.value.length, 0)}` }
])

const tree = ref([])
const loading = ref(false)
const keyword = ref('')
const scopeFilter = ref('all')
const expandedKeys = ref([])
const totalCount = ref(0)

const columns = [
  { key: 'name', title: '类目名称', dataIndex: 'name', width: 220 },
  { key: 'identifier', title: '标识符', width: 170 },
  { key: 'capabilityCount', title: '能力项', width: 90, align: 'center' },
  { key: 'appConfigCount', title: '个性能力项', width: 110, align: 'center' },
  { key: 'productConfigCount', title: '产品配置项', width: 110, align: 'center' },
  { key: 'serviceCount', title: '服务项', width: 90, align: 'center' },
  { key: 'descr', title: '描述', dataIndex: 'descr', width: 220, ellipsis: true },
  { key: 'action', title: '操作', width: 140, fixed: 'right' }
]

const dialogVisible = ref(false)
const editingCategory = ref(null)
const form = reactive({ parentId: undefined, name: '', identifier: '', descr: '', sort: 0 })

const displayTree = computed(() => {
  if (scopeFilter.value === 'root') {
    return tree.value.map(node => ({ ...node, children: undefined }))
  }
  if (scopeFilter.value === 'child') {
    return flattenChildren(tree.value)
  }
  return tree.value
})

const parentOptions = computed(() => {
  if (!editingCategory.value) return buildTreeSelect(tree.value)
  return buildTreeSelect(tree.value, editingCategory.value.id)
})

onMounted(fetchTree)

function flattenChildren(nodes) {
  const result = []
  ;(nodes || []).forEach(node => {
    if (node.children?.length) {
      node.children.forEach(child => {
        result.push({ ...child, children: scopeFilter.value === 'child' ? child.children : undefined })
      })
    }
  })
  return result
}

function collectIds(node, acc = []) {
  acc.push(node.id)
  ;(node.children || []).forEach(child => collectIds(child, acc))
  return acc
}

function buildTreeSelect(nodes, excludeId) {
  let excluded = new Set()
  if (excludeId) {
    const find = list => {
      for (const node of list) {
        if (node.id === excludeId) return node
        const hit = find(node.children || [])
        if (hit) return hit
      }
      return null
    }
    const target = find(nodes)
    if (target) excluded = new Set(collectIds(target))
  }
  const walk = list => (list || []).map(node => ({
    value: node.id,
    title: node.name,
    disabled: excluded.has(node.id),
    children: walk(node.children)
  }))
  return walk(nodes)
}

async function fetchTree() {
  loading.value = true
  try {
    const res = await v4CategoryTree({ keyword: keyword.value || undefined })
    tree.value = res.data?.list || []
    expandedKeys.value = tree.value.map(node => node.id)
    totalCount.value = countNodes(tree.value)
  } finally {
    loading.value = false
  }
}

function countNodes(nodes) {
  return (nodes || []).reduce((total, node) => total + 1 + countNodes(node.children), 0)
}

function reload() {
  fetchTree()
}

function openCategoryDialog(record) {
  editingCategory.value = record || null
  form.parentId = record?.parentId || undefined
  form.name = record?.name || ''
  form.identifier = record?.identifier || ''
  form.descr = record?.descr || ''
  form.sort = 0
  dialogVisible.value = true
}

async function handleSubmit() {
  const name = (form.name || '').trim()
  const identifier = (form.identifier || '').trim()
  if (name.length < 1 || name.length > 40) {
    message.warning('类目名称长度需为 1~40')
    return
  }
  if (identifier.length < 1 || identifier.length > 40) {
    message.warning('类目标识长度需为 1~40')
    return
  }
  if (!/^[A-Za-z][A-Za-z0-9_]*$/.test(identifier)) {
    message.warning('类目标识需以字母开头，且仅包含字母、数字、下划线')
    return
  }
  if ((form.descr || '').length > 200) {
    message.warning('类目描述不能超过 200 个字符')
    return
  }
  const duplicated = collectIdentifiers(tree.value).some(item =>
    item.identifier === identifier && item.id !== editingCategory.value?.id)
  if (duplicated) {
    message.warning('类目标识已存在')
    return
  }

  const payload = {
    parentId: form.parentId || 0,
    name,
    identifier,
    descr: form.descr,
    sort: form.sort
  }
  const res = editingCategory.value
    ? await v4UpdateCategory({ ...payload, id: editingCategory.value.id })
    : await v4AddCategory(payload)
  // 业务错误由请求层统一提示，弹窗保持打开
  if (res?.code !== 0) return
  message.success(editingCategory.value ? '保存成功' : '新增成功')
  dialogVisible.value = false
  fetchTree()
}

function collectIdentifiers(nodes, acc = []) {
  ;(nodes || []).forEach(node => {
    acc.push({ id: node.id, identifier: node.identifier })
    collectIdentifiers(node.children, acc)
  })
  return acc
}

function handleDelete(record) {
  modal.confirm({
    title: '删除类目',
    content: `删除「${record.name}」后，其子类目与能力关联将一并删除，是否继续？`,
    okText: '删除',
    okButtonProps: { danger: true },
    onOk: async () => {
      const res = await v4DeleteCategory(record.id)
      if (res?.code !== 0) return
      message.success('删除成功')
      fetchTree()
    }
  })
}

function goDetail(record, tab = 'capability') {
  router.push({ path: `/thing-model-v4/category/${record.id}`, query: { tab } })
}
</script>

<style scoped>
.toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}
.name-cell {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #94a3b8;
}
.dot.root {
  background: #0284c7;
}
.table-footer {
  margin-top: 12px;
  font-size: 12px;
  color: #64748b;
}
</style>

<script setup>
import { ref, computed, nextTick, watch, onBeforeUnmount } from 'vue'
import Sortable from 'sortablejs'
import { App } from 'antdv-next'
import { PlusOutlined, DragOutlined, EditOutlined, DeleteOutlined, GlobalOutlined, CheckOutlined, CloseOutlined } from '@antdv-next/icons'
import {
  getStrategyCategoryList,
  createStrategyCategory,
  updateStrategyCategory,
  deleteStrategyCategory,
  updateCategorySort
} from '@/api/operation/mall.js'
import MultilingualDialog from '@/components/multilingual/multilingualDialog.vue'

const props = defineProps({
  strategyId: {
    type: [String, Number],
    required: true
  }
})

const emit = defineEmits(['refresh'])

const { message, modal } = App.useApp()

// 对话框显示状态 - 使用 defineModel
const dialogVisible = defineModel({ type: Boolean, default: false })

// 分类列表
const categoryList = ref([])
const loading = ref(false)
const tableRef = ref(null)
let sortableInstance = null

// 编辑对话框
const editDialogVisible = ref(false)
const editForm = ref({
  id: null,
  code: '',
  nameMultilingual: { '1': '' }
})
const editFormRef = ref(null)

const editRules = {
  nameMultilingual: {
    '1': [
      { required: true, message: '请输入分类名称', trigger: 'blur' },
      { min: 1, max: 20, message: '分类名称长度在 1 到 20 个字符', trigger: 'blur' }
    ]
  },
  code: [
    { required: true, message: '请输入分类编码', trigger: 'blur' },
    {
      validator: async (rule, value) => {
        if (!value) return
        // 策略内唯一性校验（排除自身）
        const duplicate = categoryList.value.some(item => {
          if (editForm.value.id && item.id === editForm.value.id) return false
          return item.code === value
        })
        if (duplicate) {
          throw new Error(`分类编码「${value}」已存在，请使用其他编码`)
        }
      },
      trigger: 'blur'
    }
  ]
}

// 多语言弹窗控制（表格行内）
const langDialogVisible = ref(false)
const langDialogData = ref({ '1': '' })
const langEditingRow = ref(null)

function handleOpenLangDialog(row) {
  langEditingRow.value = row
  langDialogData.value = safeParseJson(row.nameMultilingual, { '1': row.name || '' })
  langDialogVisible.value = true
}

function safeParseJson(str, fallback = {}) {
  if (!str) return fallback
  if (typeof str === 'object') return str
  try { return JSON.parse(str) } catch { return fallback }
}

async function handleLangDialogSave() {
  const row = langEditingRow.value
  if (!row) return
  try {
    const res = await updateStrategyCategory({
      id: row.id,
      strategyId: props.strategyId,
      name: langDialogData.value['1'] || row.name,
      code: row.code,
      nameMultilingual: JSON.stringify(langDialogData.value)
    })
    if (res.code === 0) {
      message.success('多语言更新成功')
      await fetchCategoryList()
      emit('refresh')
    }
  } catch (error) {
    console.error('多语言更新失败:', error)
  }
}

const isEditMode = computed(() => editForm.value.id !== null)

// 获取分类列表
async function fetchCategoryList() {
  loading.value = true
  try {
    const res = await getStrategyCategoryList(props.strategyId)
    if (res.code === 0) {
      categoryList.value = res.data?.list || []
      initSortable()
    }
  } catch (error) {
    console.error('获取分类列表失败:', error)
  } finally {
    loading.value = false
  }
}

// 拖拽排序初始化（a-table body 行）
function initSortable() {
  nextTick(() => {
    const el = tableRef.value?.$el?.querySelector('.ant-table-tbody')
    if (!el) return
    sortableInstance?.destroy()
    sortableInstance = Sortable.create(el, {
      animation: 150,
      handle: '.drag-icon',
      onEnd: async ({ oldIndex, newIndex }) => {
        if (oldIndex === newIndex) return
        const list = [...categoryList.value]
        const [moved] = list.splice(oldIndex, 1)
        list.splice(newIndex, 0, moved)
        categoryList.value = list
        try {
          await updateCategorySort({
            items: list.map((item, idx) => ({ id: item.id, sortOrder: idx + 1 }))
          })
          emit('refresh')
        } catch (error) {
          console.error('排序更新失败:', error)
          message.error('排序更新失败')
          await fetchCategoryList()
        }
      }
    })
  })
}

onBeforeUnmount(() => {
  sortableInstance?.destroy()
})

// 打开对话框时加载数据（a-modal 无 open 事件，用 watch 监听）
watch(dialogVisible, (val) => {
  if (val) {
    fetchCategoryList()
  }
})

// 添加分类
function handleAdd() {
  editForm.value = {
    id: null,
    code: '',
    nameMultilingual: { '1': '' }
  }
  editDialogVisible.value = true
}

// 编辑分类
function handleEdit(category) {
  editForm.value = {
    id: category.id,
    code: category.code || '',
    nameMultilingual: safeParseJson(category.nameMultilingual, { '1': category.name || '' })
  }
  editDialogVisible.value = true
}

// 删除分类
function handleDelete(category) {
  modal.confirm({
    title: '删除确认',
    content: `该操作将影响APP商城页的展示效果，确定删除分类【${category.name}】？`,
    okText: '确定',
    cancelText: '取消',
    okButtonProps: { danger: true },
    onOk: async () => {
      const res = await deleteStrategyCategory(category.id)
      if (res.code === 0) {
        message.success('删除成功')
        await fetchCategoryList()
        emit('refresh')
      }
    },
  })
}

// 保存分类
async function handleSave() {
  if (!editFormRef.value) return

  try {
    await editFormRef.value.validate()

    const data = {
      strategyId: props.strategyId,
      name: editForm.value.nameMultilingual['1'] || '',
      code: editForm.value.code,
      nameMultilingual: JSON.stringify(editForm.value.nameMultilingual)
    }

    const res = isEditMode.value
      ? await updateStrategyCategory({ ...data, id: editForm.value.id })
      : await createStrategyCategory(data)

    if (res.code === 0) {
      message.success(isEditMode.value ? '编辑成功' : '添加成功')
      editDialogVisible.value = false
      await fetchCategoryList()
      emit('refresh')
    }
  } catch (error) {
    // 表单验证失败会抛出错误，不需要处理
    if (error && typeof error === 'object' && 'message' in error) {
      console.error('保存失败:', error)
    }
  }
}

// 关闭主对话框
function handleClose() {
  dialogVisible.value = false
}

// 获取套餐数量
function getPackageCount(category) {
  return category.packageCount ?? 0
}

const columns = [
  { title: '分类名称', key: 'name', width: 240 },
  { title: '分类编码', key: 'code', width: 160 },
  { title: '套餐数量', key: 'packageCount', width: 120, align: 'center' },
  { title: '操作', key: 'action', width: 150, align: 'center' },
]
</script>

<template>
  <a-modal v-model:open="dialogVisible" title="分类管理" :width="700" destroy-on-hidden>
    <div class="category-manage">
      <div class="manage-header">
        <span class="tip-text">拖拽可调整排序</span>
        <a-button type="primary" @click="handleAdd"><template #icon><PlusOutlined /></template>添加分类</a-button>
      </div>

      <a-table
        ref="tableRef"
        :loading="loading"
        :data-source="categoryList"
        :columns="columns"
        bordered
        row-key="id"
        class="category-table"
        :pagination="false"
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'name'">
            <div class="category-name-cell">
              <DragOutlined class="drag-icon" />
              <span>{{ record.name }}</span>
              <span class="lang-icon" @click="handleOpenLangDialog(record)">
                <GlobalOutlined />
              </span>
            </div>
          </template>
          <template v-else-if="column.key === 'code'">
            <code class="category-code">{{ record.code || '—' }}</code>
          </template>
          <template v-else-if="column.key === 'packageCount'">
            {{ getPackageCount(record) }}
          </template>
          <template v-else-if="column.key === 'action'">
            <a-space :size="8">
              <a-button type="link" size="small" class="p-0" @click="handleEdit(record)"><template #icon><EditOutlined /></template>编辑</a-button>
              <a-button type="link" size="small" class="p-0" danger @click="handleDelete(record)"><template #icon><DeleteOutlined /></template>删除</a-button>
            </a-space>
          </template>
        </template>
      </a-table>

    </div>

    <template #footer>
      <a-button @click="handleClose"><template #icon><CloseOutlined /></template>关闭</a-button>
    </template>
  </a-modal>

  <!-- 编辑分类对话框 -->
  <a-modal
    v-model:open="editDialogVisible"
    :title="isEditMode ? '编辑分类' : '添加分类'"
    :width="500"
    destroy-on-hidden
  >
    <a-form
      ref="editFormRef"
      :model="editForm"
      :rules="editRules"
      :label-col="{ flex: '80px' }"
    >
      <a-form-item label="分类名称" name="nameMultilingual.1">
        <a-input
          v-model:value="editForm.nameMultilingual['1']"
          placeholder="请输入分类名称"
          :maxlength="20"
          show-count
        />
      </a-form-item>
      <a-form-item label="分类编码" name="code">
        <a-input
          v-model:value="editForm.code"
          placeholder="请输入分类编码（如 cloud_storage）"
          :maxlength="64"
          show-count
        />
      </a-form-item>
    </a-form>

    <template #footer>
      <a-button @click="editDialogVisible = false"><template #icon><CloseOutlined /></template>取消</a-button>
      <a-button type="primary" @click="handleSave"><template #icon><CheckOutlined /></template>确定</a-button>
    </template>
  </a-modal>

  <!-- 多语言编辑弹窗（表格行内触发） -->
  <MultilingualDialog
    v-model="langDialogVisible"
    v-model:data="langDialogData"
    :show-word-limit="true"
    :maxlength="20"
    dialog-title="分类名称—多语言翻译"
    @change="handleLangDialogSave"
  />
</template>

<style scoped>
.category-manage {
  min-height: 300px;
}

.manage-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.tip-text {
  font-size: 14px;
  color: #909399;
}

.category-table {
  margin-bottom: 16px;
}

.category-name-cell {
  display: flex;
  align-items: center;
  gap: 8px;
}

.drag-icon {
  font-size: 16px;
  color: #909399;
  cursor: move;
}

.lang-icon {
  font-size: 16px;
  color: #909399;
  cursor: pointer;
  margin-left: 4px;
  transition: color 0.2s;
}

.lang-icon:hover {
  color: #409eff;
}

.category-code {
  font-family: monospace;
  color: #909399;
  font-size: 12px;
}
</style>

<script setup>
import { ref, onMounted } from 'vue'
import { App } from 'antdv-next'
import { getCrmTagCategoryList, saveCrmTagCategory, deleteCrmTagCategory, getCrmTagList, saveCrmTag, deleteCrmTag, updateCrmTagCategorySort, updateCrmTagSort } from '@/api/customer/crm.js'
import { MoreOutlined, CheckOutlined, CloseOutlined, PlusOutlined } from '@antdv-next/icons'
import Sortable from 'sortablejs'
import hmContainer from '@/layouts/hmContainer.vue'

const { message, modal } = App.useApp()

// 分类
const categories = ref([])
const selectedCategory = ref(null)
const categoryListRef = ref(null)

async function loadCategories() {
  categories.value = (await getCrmTagCategoryList()).data?.list || []
  if (!selectedCategory.value && categories.value.length > 0) selectCategory(categories.value[0])
}
function selectCategory(cat) { selectedCategory.value = cat; loadTags() }

// 分类操作
const categoryDialogVisible = ref(false), editingCategory = ref(null)
const categoryForm = ref({ name: '' })

function addCategory() { editingCategory.value = null; categoryForm.value = { name: '' }; categoryDialogVisible.value = true }
function handleCategoryCommand(cmd, cat) {
  if (cmd === 'rename') { editingCategory.value = cat; categoryForm.value = { name: cat.name }; categoryDialogVisible.value = true }
  else if (cmd === 'delete') handleDeleteCategory(cat)
}
const categoryMenuItems = [
  { key: 'rename', label: '重命名' },
  { key: 'delete', label: '删除' },
]
async function saveCategory() {
  if (!categoryForm.value.name) return
  if (editingCategory.value) { await saveCrmTagCategory({ id: editingCategory.value.id, name: categoryForm.value.name }) }
  else { await saveCrmTagCategory({ name: categoryForm.value.name }) }
  message.success('保存成功'); categoryDialogVisible.value = false; loadCategories()
}
function handleDeleteCategory(cat) {
  modal.confirm({
    title: '确认删除',
    content: '确定删除该分类？',
    okText: '删除',
    cancelText: '取消',
    onOk: async () => {
      try {
        const dc = await deleteCrmTagCategory(cat.id)
        if (dc.code === 0) { message.success('已删除'); loadCategories() }
      } catch {}
    },
  })
}

// 标签
const tags = ref([])
const tagGridRef = ref(null)

async function loadTags() {
  if (!selectedCategory.value) return
  tags.value = (await getCrmTagList({ categoryId: selectedCategory.value.id })).data?.list || []
}

// 标签操作
const tagDialogVisible = ref(false), editingTag = ref(null)
const tagForm = ref({ name: '', color: '#409EFF' })

function addTag() { editingTag.value = null; tagForm.value = { name: '', color: '#409EFF' }; tagDialogVisible.value = true }
function editTag(tag) { editingTag.value = tag; tagForm.value = { name: tag.name, color: tag.color }; tagDialogVisible.value = true }
async function saveTag() {
  if (!tagForm.value.name) return
  const data = { name: tagForm.value.name, color: tagForm.value.color, categoryId: selectedCategory.value.id }
  if (editingTag.value) data.id = editingTag.value.id
  await saveCrmTag(data)
  message.success('保存成功'); tagDialogVisible.value = false; loadTags()
}
function handleDeleteTag(tag) {
  modal.confirm({
    title: '确认删除',
    content: '确定删除该标签？',
    okText: '删除',
    cancelText: '取消',
    onOk: async () => {
      try {
        const dt = await deleteCrmTag(tag.id)
        if (dt.code === 0) { message.success('已删除'); loadTags() }
      } catch {}
    },
  })
}

// 拖拽排序
onMounted(async () => {
  await loadCategories()
  if (categoryListRef.value) {
    Sortable.create(categoryListRef.value, {
      onEnd: async (evt) => {
        const oldIndex = evt.oldIndex, newIndex = evt.newIndex
        if (oldIndex === undefined || newIndex === undefined) return
        const moved = categories.value.splice(oldIndex, 1)[0]
        categories.value.splice(newIndex, 0, moved)
        const items = categories.value.map((c, i) => ({ id: c.id, sortOrder: i + 1 }))
        await updateCrmTagCategorySort({ items })
        loadCategories()
      }
    })
  }
  if (tagGridRef.value) {
    Sortable.create(tagGridRef.value, {
      onEnd: async (evt) => {
        const oldIdx = evt.oldIndex, newIdx = evt.newIndex
        if (oldIdx === undefined || newIdx === undefined) return
        const moved = tags.value.splice(oldIdx, 1)[0]
        tags.value.splice(newIdx, 0, moved)
        await updateCrmTagSort({ items: tags.value.map((t, i) => ({ id: t.id, sortOrder: i + 1 })) })
        loadTags()
      }
    })
  }
})
</script>

<template>
  <hmContainer>
    <a-card variant="borderless">
      <a-row :gutter="16">
        <a-col :span="6">
          <div class="panel">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
              <strong>标签分类</strong>
              <a-button v-hasPermi="'crm:tag:add'" type="link" size="small" @click="addCategory"><template #icon><PlusOutlined /></template>+ 新增</a-button>
            </div>
            <div ref="categoryListRef">
              <div v-for="cat in categories" :key="cat.id" :class="['category-item', { active: selectedCategory?.id === cat.id }]" @click="selectCategory(cat)">
                <span>{{ cat.name }}</span>
                <a-dropdown :trigger="['click']" :menu="{ items: categoryMenuItems, onClick: ({ key }) => handleCategoryCommand(key, cat) }">
                  <MoreOutlined style="color:#909399" />
                </a-dropdown>
              </div>
            </div>
          </div>
        </a-col>
        <a-col :span="18">
          <div class="panel" v-if="selectedCategory">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
              <strong>{{ selectedCategory.name }}</strong>
              <a-button v-hasPermi="'crm:tag:add'" type="primary" size="small" @click="addTag"><template #icon><PlusOutlined /></template>新增标签</a-button>
            </div>
            <div ref="tagGridRef" style="display:flex;flex-wrap:wrap;gap:8px">
              <a-tag v-for="tag in tags" :key="tag.id" :color="tag.color" closable style="cursor:pointer;margin:0" @close="handleDeleteTag(tag)" @click="editTag(tag)">{{ tag.name }}</a-tag>
              <a-empty v-if="tags.length === 0" description="暂无标签" />
            </div>
          </div>
          <a-empty v-else description="请选择左侧分类" />
        </a-col>
      </a-row>
    </a-card>

    <!-- 分类弹窗 -->
    <a-modal v-model:open="categoryDialogVisible" :title="editingCategory ? '编辑分类' : '新增分类'" :width="400" :mask="{ closable: false }">
      <a-input v-model:value="categoryForm.name" placeholder="分类名称" />
      <template #footer><a-button @click="categoryDialogVisible = false"><template #icon><CloseOutlined /></template>取消</a-button><a-button type="primary" @click="saveCategory"><template #icon><CheckOutlined /></template>确定</a-button></template>
    </a-modal>

    <!-- 标签弹窗 -->
    <a-modal v-model:open="tagDialogVisible" :title="editingTag ? '编辑标签' : '新增标签'" :width="400" :mask="{ closable: false }">
      <a-form :label-col="{ flex: '80px' }" label-align="right">
        <a-form-item label="标签名称"><a-input v-model:value="tagForm.name" placeholder="标签名称" /></a-form-item>
        <a-form-item label="颜色"><a-color-picker v-model:value="tagForm.color" value-format="hex" /></a-form-item>
      </a-form>
      <template #footer><a-button @click="tagDialogVisible = false"><template #icon><CloseOutlined /></template>取消</a-button><a-button type="primary" @click="saveTag"><template #icon><CheckOutlined /></template>确定</a-button></template>
    </a-modal>
  </hmContainer>
</template>

<style scoped>
.panel { padding: 8px 0 }
.category-item { display: flex; justify-content: space-between; align-items: center; padding: 10px 12px; border-radius: 4px; cursor: pointer; margin-bottom: 4px }
.category-item:hover { background: #f0f2f5 }
.category-item.active { background: #ecf5ff; color: #409EFF }
</style>

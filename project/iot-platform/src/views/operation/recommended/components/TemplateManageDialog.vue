<script setup>
import { ref, watch } from 'vue'
import { App } from 'antdv-next'
import { PlusOutlined, EyeOutlined, EditOutlined, DeleteOutlined, CloseOutlined } from '@antdv-next/icons'
import {
  getRecommendTemplateList,
  createRecommendTemplate,
  updateRecommendTemplate,
  deleteRecommendTemplate,
} from '@/api/operation/recommend.js'
import TemplateFormDialog from './TemplateFormDialog.vue'
import TemplatePreviewDialog from './TemplatePreviewDialog.vue'

const { message, modal } = App.useApp()

const visible = defineModel({ type: Boolean, default: false })

const templateList = ref([])
const loading = ref(false)

// 子 dialog
const formDialogVisible = ref(false)
const formEditData = ref(null)

const previewDialogVisible = ref(false)
const previewImageUrl = ref('')

async function fetchList() {
  loading.value = true
  try {
    const res = await getRecommendTemplateList()
    if (res.code === 0) {
      templateList.value = res.data || []
    }
  } finally {
    loading.value = false
  }
}

watch(visible, (val) => {
  if (val) fetchList()
})

function handleAdd() {
  formEditData.value = null
  formDialogVisible.value = true
}

function handleEdit(row) {
  formEditData.value = { ...row }
  formDialogVisible.value = true
}

async function handleFormSubmit(data) {
  try {
    if (data.id) {
      const res = await updateRecommendTemplate({ id: data.id, name: data.name, image: data.image })
      if (res.code === 0) {
        message.success('修改成功')
        fetchList()
      }
    } else {
      const res = await createRecommendTemplate({ code: data.code, name: data.name, image: data.image })
      if (res.code === 0) {
        message.success('添加成功')
        fetchList()
      }
    }
  } catch (e) {
    console.error(e)
  }
}

function handleDelete(row) {
  modal.confirm({
    title: '删除确认',
    content: `确定要删除模板"${row.name}"吗？`,
    okText: '确定',
    cancelText: '取消',
    okButtonProps: { danger: true },
    onOk: async () => {
      const res = await deleteRecommendTemplate(row.id)
      if (res.code === 0) {
        message.success('删除成功')
        fetchList()
      }
    },
  })
}

function handlePreview(imageUrl) {
  previewImageUrl.value = imageUrl
  previewDialogVisible.value = true
}

const columns = [
  { title: '模板ID', key: 'code', dataIndex: 'code', width: 120 },
  { title: '预览', key: 'preview', width: 100, align: 'center' },
  { title: '名称', key: 'name', dataIndex: 'name', width: 140 },
  { title: '操作', key: 'action', width: 150, align: 'center' },
]
</script>

<template>
  <a-modal v-model:open="visible" title="管理模板" :width="750" :mask="{ closable: false }" destroy-on-hidden>
    <div class="mb-16">
      <a-button type="primary" @click="handleAdd"><template #icon><PlusOutlined /></template>添加模板</a-button>
    </div>

    <a-table :loading="loading" :data-source="templateList" :columns="columns" bordered row-key="id" :pagination="false">
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'code'">
          <a-tag color="default">{{ record.code }}</a-tag>
        </template>
        <template v-else-if="column.key === 'preview'">
          <img
            v-if="record.image"
            :src="record.image"
            class="preview-thumb"
            @click="handlePreview(record.image)"
          />
          <span v-else class="text-gray-400">-</span>
        </template>
        <template v-else-if="column.key === 'action'">
          <a-space :size="8">
            <a-button type="link" size="small" class="p-0" @click="handlePreview(record.image)"><template #icon><EyeOutlined /></template>预览</a-button>
            <a-button type="link" size="small" class="p-0" @click="handleEdit(record)"><template #icon><EditOutlined /></template>编辑</a-button>
            <a-button type="link" size="small" class="p-0" danger @click="handleDelete(record)"><template #icon><DeleteOutlined /></template>删除</a-button>
          </a-space>
        </template>
      </template>
    </a-table>

    <div class="mt-12 text-13 text-gray-400">每个漏斗层级可选用不同模板</div>

    <template #footer>
      <a-button @click="visible = false"><template #icon><CloseOutlined /></template>关闭</a-button>
    </template>
  </a-modal>

  <TemplateFormDialog v-model="formDialogVisible" :edit-data="formEditData" @submit="handleFormSubmit" />
  <TemplatePreviewDialog v-model="previewDialogVisible" :image-url="previewImageUrl" />
</template>

<style scoped>
.preview-thumb {
  width: 88px;
  height: 66px;
  object-fit: cover;
  border-radius: 4px;
  cursor: pointer;
  border: 1px solid #e4e7ed;
}

.preview-thumb:hover {
  border-color: #409eff;
}
</style>

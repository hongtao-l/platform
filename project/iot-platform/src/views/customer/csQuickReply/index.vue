<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { App } from 'antdv-next'
import {
  CheckOutlined,
  CloseOutlined,
  DeleteOutlined,
  EditOutlined,
  PlusOutlined,
  SearchOutlined,
} from '@antdv-next/icons'
import dayjs from 'dayjs'
import {
  createQuickReply,
  deleteQuickReply,
  getQuickRepliesGrouped,
  getQuickReplyCategories,
  updateQuickReply,
  uploadQuickReplyImage,
  uploadQuickReplyVideo,
} from '@/api/customer/csQuickReply.js'

const { message, modal } = App.useApp()

const loading = ref(false)
const grouped = ref({ admin: [], groups: [] })
const keyword = ref('')
const category = ref('')
const categories = ref([])
const activeFilter = ref('all')

const allReplies = computed(() => [
  ...(grouped.value.admin || []),
  ...(grouped.value.groups || []).flatMap((g) => g.replies || []),
])

const categoryOptions = computed(() => [
  { value: '', label: '全部分类' },
  ...categories.value.map((c) => ({ value: c.name, label: c.name })),
])

function formatTs(ts) {
  return ts ? dayjs(ts * 1000).format('YYYY-MM-DD HH:mm:ss') : '-'
}

function mediaCount(raw) {
  if (!raw) return 0
  try {
    const list = typeof raw === 'string' ? JSON.parse(raw) : raw
    return Array.isArray(list) ? list.length : 0
  } catch {
    return 0
  }
}

function seatLabel(g) {
  return g.seatName || `坐席 ${g.seatId}`
}

const filterMenuItems = computed(() => {
  const items = [
    { key: 'all', label: `全部话术 ${allReplies.value.length}` },
    { key: 'admin', label: `企业库 ${(grouped.value.admin || []).length}` },
  ]
  const groups = grouped.value.groups || []
  if (groups.length) {
    items.push({
      type: 'group',
      label: '按坐席分组',
      children: groups.map((g) => ({
        key: `seat:${g.seatId}`,
        label: `${seatLabel(g)} ${(g.replies || []).length}`,
      })),
    })
  }
  return items
})

function applyFilters(list) {
  const q = keyword.value.trim().toLowerCase()
  let r = list
  if (category.value) r = r.filter((x) => x.category === category.value)
  if (q) {
    r = r.filter(
      (x) => (x.title || '').toLowerCase().includes(q) || (x.content || '').toLowerCase().includes(q),
    )
  }
  return r
}

const visibleSections = computed(() => {
  const sections = []
  if (activeFilter.value === 'all' || activeFilter.value === 'admin') {
    const replies = applyFilters(grouped.value.admin || [])
    if (replies.length) {
      sections.push({ key: 'admin', title: '企业库', type: 'admin', seatId: null, replies })
    }
  }

  let groups = []
  if (activeFilter.value === 'all') groups = grouped.value.groups || []
  else if (activeFilter.value.startsWith('seat:')) {
    const sid = Number(activeFilter.value.slice('seat:'.length))
    groups = (grouped.value.groups || []).filter((g) => g.seatId === sid)
  }

  for (const g of groups) {
    const replies = applyFilters(g.replies || [])
    if (replies.length) {
      sections.push({
        key: `seat-${g.seatId}`,
        title: seatLabel(g),
        type: 'custom',
        seatId: g.seatId,
        replies,
      })
    }
  }
  return sections
})

const visibleReplyCount = computed(() =>
  visibleSections.value.reduce((n, s) => n + s.replies.length, 0),
)

async function fetchGrouped() {
  loading.value = true
  try {
    const res = await getQuickRepliesGrouped({ keyword: keyword.value || undefined })
    if (res.code !== 0) return
    grouped.value = res.data || { admin: [], groups: [] }
  } finally {
    loading.value = false
  }
}

async function fetchCategories() {
  const res = await getQuickReplyCategories(0)
  if (res.code === 0) categories.value = res.data?.list || []
}

// 新增 / 编辑
const formOpen = ref(false)
const formMode = ref('create')
const formSaving = ref(false)
const formRef = ref()
const form = reactive({ id: 0, title: '', content: '', category: '', sortOrder: 0, images: '', videos: '' })

const formRules = {
  title: [{ required: true, message: '请输入标题', trigger: 'blur' }],
  content: [{ required: true, message: '请输入内容', trigger: 'blur' }],
}

function openCreate() {
  formMode.value = 'create'
  Object.assign(form, { id: 0, title: '', content: '', category: '', sortOrder: 0, images: '', videos: '' })
  formOpen.value = true
}

function openEdit(record) {
  formMode.value = 'edit'
  Object.assign(form, {
    id: record.id,
    title: record.title,
    content: record.content,
    category: record.category,
    sortOrder: record.sortOrder,
    images: record.images || '',
    videos: record.videos || '',
  })
  formOpen.value = true
}

const uploading = ref(false)

async function handleImageUpload({ file }) {
  uploading.value = true
  try {
    const res = await uploadQuickReplyImage(file)
    if (res.code !== 0) return false
    form.images = JSON.stringify([res.data])
    message.success('图片已上传')
  } finally {
    uploading.value = false
  }
  return false
}

async function handleVideoUpload({ file }) {
  uploading.value = true
  try {
    const res = await uploadQuickReplyVideo(file)
    if (res.code !== 0) return false
    form.videos = JSON.stringify([res.data])
    message.success('视频已上传')
  } finally {
    uploading.value = false
  }
  return false
}

async function handleSave() {
  await formRef.value.validate()
  formSaving.value = true
  try {
    const payload = { ...form }
    const res = formMode.value === 'create' ? await createQuickReply(payload) : await updateQuickReply(payload)
    if (res.code !== 0) return
    message.success(formMode.value === 'create' ? '创建成功' : '保存成功')
    formOpen.value = false
    fetchGrouped()
    fetchCategories()
  } finally {
    formSaving.value = false
  }
}

function handleDelete(record) {
  modal.confirm({
    title: `确认删除话术「${record.title}」？`,
    okText: '删除',
    okButtonProps: { danger: true },
    cancelText: '取消',
    onOk: async () => {
      const res = await deleteQuickReply(record.id)
      if (res.code !== 0) return
      message.success('已删除')
      fetchGrouped()
      fetchCategories()
    },
  })
}

onMounted(() => {
  fetchGrouped()
  fetchCategories()
})
</script>

<template>
  <hmContainer>
    <div class="qr-page">
      <div class="qr-layout">
        <!-- 左侧：归属筛选 -->
        <aside class="cat-sidebar">
          <div class="cat-header">
            <span class="cat-label">归属筛选</span>
          </div>
          <a-menu
            mode="inline"
            :items="filterMenuItems"
            :selected-keys="[activeFilter]"
            class="cat-menu"
            @select="({ key }) => (activeFilter = key)"
          />
        </aside>

        <!-- 右侧：话术内容 -->
        <section class="qr-content">
          <div class="content-header" style="justify-content: flex-end">
            <a-button type="primary" @click="openCreate">
              <template #icon><PlusOutlined /></template>
              新增话术
            </a-button>
          </div>

          <div class="toolbar">
            <div class="search-bar">
              <a-input
                v-model:value="keyword"
                placeholder="搜索标题 / 内容"
                allow-clear
                variant="borderless"
                style="flex: 1"
                @press-enter="fetchGrouped"
              >
                <template #prefix><SearchOutlined /></template>
              </a-input>
              <span class="search-count">共 {{ visibleReplyCount }} 条</span>
            </div>
            <a-select v-model:value="category" :options="categoryOptions" style="width: 160px; flex-shrink: 0" />
          </div>

          <div v-if="loading" class="empty-state">
            <a-spin />
          </div>
          <div v-else-if="visibleReplyCount === 0" class="empty-state">
            <a-empty :description="keyword || category ? '没有匹配的话术' : '暂无话术'" />
          </div>

          <div v-else class="section-list">
            <div v-for="section in visibleSections" :key="section.key" class="qr-section">
              <div class="section-header">
                <span class="section-title">{{ section.title }}</span>
                <a-tag :color="section.type === 'admin' ? 'blue' : 'green'">
                  {{ section.type === 'admin' ? '企业库' : '坐席库' }}
                </a-tag>
                <span v-if="section.type === 'custom' && section.seatId != null" class="section-seat">
                  坐席ID：{{ section.seatId }}
                </span>
                <span class="section-count">共 {{ section.replies.length }} 条</span>
              </div>

              <div class="card-list">
                <a-card
                  v-for="item in section.replies"
                  :key="item.id"
                  hoverable
                  variant="borderless"
                  :styles="{ body: { padding: '18px 20px' } }"
                >
                  <div class="script-card">
                    <div class="card-main">
                      <div class="card-title-row">
                        <a-badge status="processing" />
                        <h4 class="card-title">{{ item.title }}</h4>
                        <a-tag v-if="item.category">{{ item.category }}</a-tag>
                        <a-tag :color="section.type === 'admin' ? 'blue' : 'green'">
                          {{ section.type === 'admin' ? '企业库' : '坐席库' }}
                        </a-tag>
                        <a-tag v-if="section.type === 'custom' && section.seatId != null" color="blue">
                          #{{ section.seatId }}
                        </a-tag>
                      </div>
                      <p class="card-content">"{{ item.content }}"</p>
                      <div v-if="mediaCount(item.images) || mediaCount(item.videos)" class="card-media">
                        <a-tag v-if="mediaCount(item.images)">图片 {{ mediaCount(item.images) }}</a-tag>
                        <a-tag v-if="mediaCount(item.videos)">视频 {{ mediaCount(item.videos) }}</a-tag>
                      </div>
                      <div class="card-meta">
                        <span class="meta-item meta-used">已使用 {{ item.usedCount ?? 0 }} 次</span>
                        <span class="meta-sep">·</span>
                        <span class="meta-item">最近使用 {{ formatTs(item.lastUsedAt) }}</span>
                        <span class="meta-sep">·</span>
                        <span class="meta-item">更新于 {{ formatTs(item.updatedAt) }}</span>
                      </div>
                    </div>
                    <div class="card-actions">
                      <template v-if="section.type === 'admin'">
                        <a-space :size="8">
                          <a-button type="link" size="small" class="p-0" @click.stop="openEdit(item)">
                            <template #icon><EditOutlined /></template>
                            编辑
                          </a-button>
                          <a-button type="link" size="small" class="p-0" danger @click.stop="handleDelete(item)">
                            <template #icon><DeleteOutlined /></template>
                            删除
                          </a-button>
                        </a-space>
                      </template>
                      <span v-else class="readonly-hint">只读</span>
                    </div>
                  </div>
                </a-card>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>

    <!-- 新增 / 编辑 -->
    <a-modal
      v-model:open="formOpen"
      :title="formMode === 'create' ? '新增话术' : '编辑话术'"
      :width="520"
      :footer="null"
      destroy-on-hidden
    >
      <a-form ref="formRef" :model="form" :rules="formRules" layout="vertical" class="qr-form">
        <a-form-item label="标题" name="title">
          <a-input v-model:value="form.title" :maxlength="100" placeholder="话术标题" />
        </a-form-item>
        <a-form-item label="内容" name="content">
          <a-textarea v-model:value="form.content" :rows="6" :maxlength="2000" show-count placeholder="话术内容" />
        </a-form-item>
        <a-form-item label="分类">
          <a-input v-model:value="form.category" :maxlength="50" placeholder="分类名称（可选）" />
        </a-form-item>
        <a-form-item label="排序">
          <a-input-number v-model:value="form.sortOrder" :min="0" style="width: 100%" />
        </a-form-item>
        <a-form-item label="附件">
          <a-space wrap>
            <a-upload :show-upload-list="false" :custom-request="handleImageUpload" accept=".jpg,.jpeg,.png,.webp,.gif">
              <a-button :loading="uploading">上传图片</a-button>
            </a-upload>
            <a-upload :show-upload-list="false" :custom-request="handleVideoUpload" accept=".mp4,.webm,.mov">
              <a-button :loading="uploading">上传视频</a-button>
            </a-upload>
            <a-tag v-if="form.images">图片 1</a-tag>
            <a-tag v-if="form.videos">视频 1</a-tag>
          </a-space>
        </a-form-item>
      </a-form>
      <div class="dialog-footer">
        <a-space>
          <a-button @click="formOpen = false">
            <template #icon><CloseOutlined /></template>
            取消
          </a-button>
          <a-button type="primary" :loading="formSaving" @click="handleSave">
            <template #icon><CheckOutlined /></template>
            保存
          </a-button>
        </a-space>
      </div>
    </a-modal>
  </hmContainer>
</template>

<style scoped>
.qr-page { max-width: 100%; }
.qr-layout { display: flex; gap: 0; min-height: calc(100vh - 120px); }

.cat-sidebar { width: 220px; flex-shrink: 0; padding: 20px 16px; background: #f5f5f5; border-radius: 14px 0 0 14px; }
.cat-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; }
.cat-label { font-size: 10px; font-weight: 800; color: rgba(0, 0, 0, 0.65); text-transform: uppercase; letter-spacing: 0.1em; }
.cat-menu { background: transparent; border-inline-end: none; }

.qr-content { flex: 1; padding: 20px 24px; min-width: 0; }
.content-header { display: flex; align-items: flex-start; justify-content: flex-end; gap: 16px; margin-bottom: 20px; }

.toolbar { display: flex; align-items: center; gap: 12px; margin-bottom: 20px; }
.search-bar {
  display: flex; align-items: center; gap: 8px; background: #f5f5f5; border-radius: 12px;
  padding: 4px 16px; flex: 1;
}
.search-count { font-size: 11px; font-weight: 700; color: rgba(0, 0, 0, 0.45); white-space: nowrap; }

.empty-state { text-align: center; color: rgba(0, 0, 0, 0.45); font-size: 14px; padding: 60px 0; }

.section-list { display: flex; flex-direction: column; gap: 24px; }
.qr-section { display: flex; flex-direction: column; gap: 10px; }
.section-header { display: flex; align-items: center; gap: 10px; padding: 0 2px; flex-wrap: wrap; }
.section-title { font-size: 14px; font-weight: 800; color: rgba(0, 0, 0, 0.88); }
.section-seat { font-size: 11px; color: rgba(0, 0, 0, 0.45); font-weight: 600; }
.section-count { font-size: 11px; color: rgba(0, 0, 0, 0.45); font-weight: 600; margin-left: auto; }

.card-list { display: flex; flex-direction: column; gap: 10px; }
.script-card { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; }

.card-main { flex: 1; min-width: 0; }
.card-title-row { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; flex-wrap: wrap; }
.card-title { margin: 0; font-size: 15px; font-weight: 700; color: rgba(0, 0, 0, 0.88); }
.card-content {
  font-size: 13px; color: rgba(0, 0, 0, 0.65); line-height: 1.6; margin-bottom: 10px;
  overflow: hidden; text-overflow: ellipsis; display: -webkit-box;
  -webkit-line-clamp: 2; -webkit-box-orient: vertical;
}
.card-media { display: flex; gap: 6px; margin-bottom: 10px; }
.card-meta { font-size: 11px; color: rgba(0, 0, 0, 0.45); font-weight: 500; display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
.meta-used { color: #1677ff; font-weight: 700; }
.meta-sep { color: #c4c6cb; }

.card-actions { display: flex; gap: 4px; flex-shrink: 0; align-items: center; }
.readonly-hint { font-size: 11px; color: rgba(0, 0, 0, 0.45); font-weight: 600; padding: 0 6px; white-space: nowrap; }

/* 表单：与源页 form-group 一致的标签与输入样式 */
.qr-form :deep(.ant-form-item-label > label) {
  font-size: 11px; font-weight: 800; color: rgba(0, 0, 0, 0.65); text-transform: uppercase; letter-spacing: 0.1em;
}
.qr-form :deep(.ant-input),
.qr-form :deep(.ant-input-number),
.qr-form :deep(.ant-input-affix-wrapper) {
  background: #f5f5f5; border: none; border-radius: 10px;
}
.dialog-footer { display: flex; justify-content: flex-end; margin-top: 8px; }

@media (max-width: 767px) {
  .qr-layout { flex-direction: column; }
  .cat-sidebar { width: 100%; border-radius: 14px 14px 0 0; padding: 12px; }
  .qr-content { padding: 12px; }
}
</style>

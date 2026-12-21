<script setup>
import { computed, ref, watch } from 'vue'
import { App } from 'antdv-next'
import { PlusOutlined, EditOutlined, StopOutlined, PlayCircleOutlined } from '@antdv-next/icons'
import CopyLibraryDrawer from './CopyLibraryDrawer.vue'
import {
  COPY_CATEGORIES,
  MOCK_COPY_SETS,
  countLangCoverage,
  getCategoryName,
} from './copyLibraryMock.js'
import { SCENE_LANGS } from './sceneTemplateMock.js'
import {
  getCopyCategoryList,
  createCopyCategory,
  getCopySetList,
  saveCopySet,
  updateCopySetStatus,
} from '@/api/operation/recommend.js'

const props = defineProps({
  // 原型预览模式：使用本地 mock，不发请求
  prototypeOnly: { type: Boolean, default: false },
})

const { message, modal } = App.useApp()

const categories = ref([])
const copySets = ref([])
const activeCategory = ref('')
const drawerVisible = ref(false)
const editing = ref(null)
const catModalVisible = ref(false)
const catName = ref('')

const currentCategory = computed(
  () => categories.value.find((c) => c.id === activeCategory.value) || {},
)
const currentList = computed(() =>
  copySets.value.filter((item) => item.categoryId === activeCategory.value),
)
/** 传给抽屉的类别下拉，取真实接口数据，避免保存时 categoryId 与库中不一致 */
const categoryOptions = computed(() =>
  categories.value.map((c) => ({ label: c.name, value: c.id })),
)

/** 加载类别与文案套；原型模式直接用本地 mock */
async function fetchAll() {
  if (props.prototypeOnly) {
    categories.value = COPY_CATEGORIES.map((c) => ({ ...c }))
    copySets.value = JSON.parse(JSON.stringify(MOCK_COPY_SETS))
    if (!activeCategory.value) activeCategory.value = categories.value[0]?.id || ''
    return
  }
  try {
    const [catRes, setRes] = await Promise.all([getCopyCategoryList(), getCopySetList()])
    if (catRes.code === 0) categories.value = catRes.data?.list || []
    if (setRes.code === 0) copySets.value = setRes.data?.list || []
    if (!activeCategory.value && categories.value.length) {
      activeCategory.value = categories.value[0].id
    }
  } catch (e) {
    /* ignore */
  }
}

watch(() => props.prototypeOnly, fetchAll, { immediate: true })

const columns = [
  { title: '文案名称', key: 'name', width: 200 },
  { title: '主标题预览', key: 'preview', width: 240, ellipsis: true },
  { title: '语言覆盖', key: 'coverage', width: 150 },
  { title: '被漏斗引用', key: 'refCount', width: 110, align: 'center' },
  { title: '状态', key: 'status', width: 90, align: 'center' },
  { title: '更新时间', key: 'updatedAt', width: 150, align: 'center' },
  { title: '操作', key: 'action', width: 170, align: 'center' },
]

function countOf(categoryId) {
  return copySets.value.filter((item) => item.categoryId === categoryId).length
}

function coverageOf(record) {
  return countLangCoverage(record.content)
}

function openCreate() {
  editing.value = null
  drawerVisible.value = true
}

function openEdit(record) {
  editing.value = record
  drawerVisible.value = true
}

async function handleSubmit(payload) {
  if (props.prototypeOnly) {
    if (payload.id) {
      const index = copySets.value.findIndex((item) => item.id === payload.id)
      if (index > -1) copySets.value[index] = { ...copySets.value[index], ...payload }
      message.success('已保存')
    } else {
      copySets.value.unshift({
        ...payload,
        id: `CP_${Date.now().toString().slice(-6)}`,
        refCount: 0,
        updatedAt: '2026-11-02 11:00',
      })
      activeCategory.value = payload.categoryId
      message.success('已新建文案')
    }
    drawerVisible.value = false
    return
  }

  try {
    const res = await saveCopySet({
      id: payload.id || '',
      name: payload.name,
      categoryId: payload.categoryId,
      status: payload.status ?? 1,
      content: payload.content,
    })
    if (res.code === 0) {
      message.success(payload.id ? '已保存' : '已新建文案')
      if (!payload.id) activeCategory.value = payload.categoryId
      drawerVisible.value = false
      await fetchAll()
    }
  } catch (e) {
    /* ignore */
  }
}

async function doToggle(record, nextStatus) {
  if (props.prototypeOnly) {
    record.status = nextStatus
    message.success(nextStatus === 1 ? '已启用' : '已停用')
    return
  }
  try {
    const res = await updateCopySetStatus({ id: record.id, status: nextStatus })
    if (res.code === 0) {
      message.success(nextStatus === 1 ? '已启用' : '已停用')
      await fetchAll()
    }
  } catch (e) {
    /* ignore */
  }
}

function toggleStatus(record) {
  if (record.status === 1) {
    modal.confirm({
      title: `停用「${record.name}」`,
      content: '停用后引用该文案的场景模版将回退默认文案，已投放的弹窗下次拉取配置时生效。',
      okText: '确认停用',
      okType: 'danger',
      async onOk() {
        await doToggle(record, 0)
      },
    })
    return
  }
  doToggle(record, 1)
}

function addCategory() {
  catName.value = ''
  catModalVisible.value = true
}

async function submitCategory() {
  const name = catName.value.trim()
  if (!name) {
    message.warning('请输入类别名称')
    return
  }

  if (props.prototypeOnly) {
    const id = `cat_${Date.now().toString().slice(-5)}`
    categories.value.push({ id, name, desc: '' })
    activeCategory.value = id
    catModalVisible.value = false
    message.success(`已创建类别「${name}」`)
    return
  }

  try {
    const res = await createCopyCategory({ name, desc: '' })
    if (res.code === 0) {
      catModalVisible.value = false
      message.success(`已创建类别「${name}」`)
      await fetchAll()
      if (res.data?.id) activeCategory.value = res.data.id
    }
  } catch (e) {
    /* ignore */
  }
}
</script>

<template>
  <div class="copy-container">
    <div class="left-panel">
      <div class="cat-head">
        <span>文案类别</span>
        <a-button type="text" size="small" @click="addCategory">
          <template #icon><PlusOutlined /></template>
        </a-button>
      </div>
      <div class="cat-list">
        <div
          v-for="cat in categories"
          :key="cat.id"
          class="cat-item"
          :class="{ active: activeCategory === cat.id }"
          @click="activeCategory = cat.id"
        >
          <span class="cat-name">{{ cat.name }}</span>
          <span class="cat-count">{{ countOf(cat.id) }}</span>
        </div>
      </div>
    </div>

    <div class="right-panel">
      <div class="panel-header">
        <h3 class="panel-title">
          {{ currentCategory.name || '文案库' }}
          <span class="panel-sub">{{ currentCategory.desc }}</span>
        </h3>
        <div class="panel-actions">
          <span class="panel-sub">共 {{ currentList.length }} 套文案 · 每套 16 语言</span>
          <a-button type="primary" @click="openCreate">
            <template #icon><PlusOutlined /></template>
            新建文案
          </a-button>
        </div>
      </div>

      <div class="content-body">
        <a-table
          :data-source="currentList"
          :columns="columns"
          row-key="id"
          :pagination="false"
          size="middle"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'name'">
              <div class="copy-name">
                <span class="copy-name-text">{{ record.name }}</span>
                <span class="copy-name-id">{{ record.id }}</span>
              </div>
            </template>

            <template v-else-if="column.key === 'preview'">
              <span class="copy-preview">
                {{ record.content?.['1']?.mainTitle || '-' }}
              </span>
            </template>

            <template v-else-if="column.key === 'coverage'">
              <div class="copy-coverage">
                <a-progress
                  :percent="Math.round((coverageOf(record) / SCENE_LANGS.length) * 100)"
                  :show-info="false"
                  size="small"
                />
                <span class="copy-coverage-text">{{ coverageOf(record) }}/{{ SCENE_LANGS.length }}</span>
              </div>
            </template>

            <template v-else-if="column.key === 'refCount'">
              <a-tag v-if="record.refCount > 0" color="blue">{{ record.refCount }} 个</a-tag>
              <span v-else class="muted">未引用</span>
            </template>

            <template v-else-if="column.key === 'status'">
              <a-tag :color="record.status === 1 ? 'green' : 'default'">
                {{ record.status === 1 ? '启用' : '停用' }}
              </a-tag>
            </template>

            <template v-else-if="column.key === 'updatedAt'">
              <span class="muted">{{ record.updatedAt || '-' }}</span>
            </template>

            <template v-else-if="column.key === 'action'">
              <a-space :size="2">
                <a-button type="link" size="small" @click="openEdit(record)">
                  <template #icon><EditOutlined /></template>编辑
                </a-button>
                <a-button
                  type="link"
                  size="small"
                  :danger="record.status === 1"
                  @click="toggleStatus(record)"
                >
                  <template #icon>
                    <StopOutlined v-if="record.status === 1" />
                    <PlayCircleOutlined v-else />
                  </template>
                  {{ record.status === 1 ? '停用' : '启用' }}
                </a-button>
              </a-space>
            </template>
          </template>

          <template #emptyText>
            <div class="copy-empty">
              <span>「{{ currentCategory.name }}」类别下还没有文案</span>
              <a-button type="primary" size="small" @click="openCreate">新建一套</a-button>
            </div>
          </template>
        </a-table>
      </div>
    </div>

    <a-modal
      v-model:open="catModalVisible"
      title="新增文案类别"
      ok-text="创建"
      @ok="submitCategory"
    >
      <a-input v-model:value="catName" placeholder="如：新购 / 续费 / 活动促单" :maxlength="12" />
    </a-modal>

    <CopyLibraryDrawer
      v-model="drawerVisible"
      :edit-data="editing"
      :category-options="categoryOptions"
      @submit="handleSubmit"
    />
  </div>
</template>

<style scoped>
.copy-container {
  flex: 1;
  display: flex;
  height: 100%;
  overflow: hidden;
}

.left-panel {
  width: 220px;
  flex-shrink: 0;
  height: 100%;
  border-right: 1px solid #f0eef3;
  padding: 12px 10px;
  box-sizing: border-box;
}

.cat-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
  color: #9b98a5;
  padding: 0 6px 8px;
}

.cat-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 10px;
  border-radius: 7px;
  font-size: 13px;
  color: #4a4753;
  cursor: pointer;
  transition: background 0.15s;
}

.cat-item:hover {
  background: #f7f6fa;
}

.cat-item.active {
  background: #f3f1f7;
  font-weight: 600;
  color: #2b2933;
}

.cat-count {
  font-size: 11px;
  color: #a8a4b3;
  font-weight: 400;
}

.right-panel {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  padding-left: 16px;
}

.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-bottom: 12px;
  border-bottom: 1px solid #f3f1f7;
}

.panel-title {
  display: flex;
  align-items: baseline;
  gap: 8px;
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: #2b2933;
}

.panel-sub {
  font-size: 12px;
  font-weight: 400;
  color: #9b98a5;
}

.panel-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.content-body {
  flex: 1;
  overflow: auto;
  padding-top: 8px;
}

.copy-name {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.copy-name-text {
  font-size: 13px;
  color: #2b2933;
  font-weight: 500;
}

.copy-name-id {
  font-size: 11px;
  color: #a8a4b3;
  font-family: ui-monospace, monospace;
}

.copy-preview {
  font-size: 12.5px;
  color: #6b6875;
}

.copy-coverage {
  display: flex;
  align-items: center;
  gap: 8px;
}

.copy-coverage :deep(.ant-progress) {
  flex: 1;
  margin: 0;
}

.copy-coverage-text {
  font-size: 11.5px;
  color: #8b8794;
  white-space: nowrap;
}

.muted {
  color: #9b98a5;
  font-size: 12px;
}

.copy-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 32px 0;
  color: #9b98a5;
  font-size: 12.5px;
}
</style>

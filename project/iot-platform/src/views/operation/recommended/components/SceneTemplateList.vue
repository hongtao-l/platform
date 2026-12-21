<script setup>
import { ref, watch } from 'vue'
import { App } from 'antdv-next'
import {
  PlusOutlined,
  EditOutlined,
  HistoryOutlined,
  StopOutlined,
  PlayCircleOutlined,
  EyeOutlined,
} from '@antdv-next/icons'
import RecommendSlotTree from './RecommendSlotTree.vue'
import SceneTemplateDrawer from './SceneTemplateDrawer.vue'
import { MOCK_SCENE_TEMPLATES, MOCK_HISTORY } from './sceneTemplateMock.js'
import {
  getSceneTemplateList,
  createSceneTemplate,
  updateSceneTemplate,
  updateSceneTemplateStatus,
  getSceneTemplateHistory,
} from '@/api/operation/recommend.js'

const props = defineProps({
  // 原型预览模式：不渲染会发请求的推荐位树，避免无 token 时 401 跳到登录页
  prototypeOnly: { type: Boolean, default: false },
})

const { message, modal } = App.useApp()

const currentSlot = ref(null)

const templateList = ref([])
const loading = ref(false)

const drawerVisible = ref(false)
const editData = ref(null)
const historyVisible = ref(false)
const historyList = ref([])
const historyTemplate = ref(null)

function handleSlotChange(slot) {
  currentSlot.value = slot
}

/** 拉取模版列表；原型模式用本地 mock，不请求接口 */
async function fetchList() {
  if (props.prototypeOnly) {
    templateList.value = JSON.parse(JSON.stringify(MOCK_SCENE_TEMPLATES))
    return
  }
  loading.value = true
  try {
    const res = await getSceneTemplateList(currentSlot.value?.appCode)
    if (res.code === 0) templateList.value = res.data?.list || res.data || []
  } catch (e) {
    /* 接口异常由 request 层统一提示 */
  } finally {
    loading.value = false
  }
}

watch(() => currentSlot.value, fetchList, { immediate: true })

function handleAdd() {
  editData.value = null
  drawerVisible.value = true
}

function handleEdit(record) {
  editData.value = JSON.parse(JSON.stringify(record))
  drawerVisible.value = true
}

function handlePreview(record) {
  editData.value = JSON.parse(JSON.stringify(record))
  drawerVisible.value = true
}

async function handleSubmit(payload) {
  if (props.prototypeOnly) {
    if (payload.id) {
      const idx = templateList.value.findIndex((t) => t.id === payload.id)
      if (idx > -1) {
        templateList.value[idx] = {
          ...templateList.value[idx],
          ...payload,
          version: (templateList.value[idx].version || 1) + 1,
          updatedAt: '2026-11-02 12:00',
        }
      }
      message.success('已保存')
    } else {
      templateList.value.unshift({
        ...payload,
        id: Date.now(),
        appCode: payload.appCode || 'CameraPro',
        status: 1,
        version: 1,
        updatedAt: '2026-11-02 12:00',
      })
      message.success('已创建')
    }
    return
  }

  try {
    // 更新时带上 version 做乐观锁，避免两人同时编辑互相覆盖
    const body = payload.id ? { ...payload, version: editData.value?.version || payload.version } : payload
    const res = payload.id ? await updateSceneTemplate(body) : await createSceneTemplate(body)
    if (res.code === 0) {
      message.success(payload.id ? '已保存' : '已创建')
      await fetchList()
    }
  } catch (e) {
    /* ignore */
  }
}

function handleToggleStatus(record) {
  const nextStatus = record.status === 1 ? 0 : 1
  const actionText = nextStatus === 1 ? '启用' : '停用'
  modal.confirm({
    title: `${actionText}确认`,
    content:
      nextStatus === 1
        ? `启用后，引用该模版的漏斗会立即刷新并重推，客户端立刻使用新样式。`
        : `停用后立即生效：引用该模版的漏斗会刷新快照，客户端回退默认样式；历史记录保留，可随时恢复。`,
    okText: actionText,
    cancelText: '取消',
    okButtonProps: { danger: nextStatus === 0 },
    onOk: async () => {
      if (props.prototypeOnly) {
        record.status = nextStatus
        record.updatedAt = '2026-11-02 12:00'
        message.success(`已${actionText}，引用漏斗已刷新`)
        return
      }
      try {
        const res = await updateSceneTemplateStatus({ id: record.id, status: nextStatus })
        if (res.code === 0) {
          message.success(`已${actionText}，引用漏斗已刷新`)
          await fetchList()
        }
      } catch (e) {
        /* ignore */
      }
    },
  })
}

async function handleHistory(record) {
  historyTemplate.value = record
  historyList.value = []
  historyVisible.value = true

  if (props.prototypeOnly) {
    historyList.value = MOCK_HISTORY
    return
  }
  try {
    const res = await getSceneTemplateHistory(record.id)
    if (res.code === 0) historyList.value = res.data || []
  } catch (e) {
    /* ignore */
  }
}

const columns = [
  { title: '模版', key: 'name', width: 240 },
  { title: '模版ID', key: 'code', width: 130 },
  { title: '背景图', key: 'backgroundImage', width: 84, align: 'center' },
  { title: '角标图', key: 'badgeImage', width: 84, align: 'center' },
  { title: '状态', key: 'status', width: 90, align: 'center' },
  { title: '更新时间', key: 'updatedAt', width: 150, align: 'center' },
  { title: '操作', key: 'action', width: 220, align: 'center' },
]
</script>

<template>
  <div class="scene-template-container">
    <div class="left-panel">
      <RecommendSlotTree v-if="!prototypeOnly" @change="handleSlotChange" />
      <div v-else class="tree-static">
        <div class="tree-static-title">应用 / 推荐位</div>
        <div class="tree-static-item active">CameraPro</div>
        <div class="tree-static-item sub active">首页推荐位</div>
        <div class="tree-static-item sub">设备列表推荐位</div>
        <div class="tree-static-item sub">播放页推荐位</div>
        <div class="tree-static-tip">原型模式：不请求接口</div>
      </div>
    </div>

    <div class="right-panel">
      <div class="panel-header">
        <h3 class="panel-title">场景模版 · 套餐升级对比弹窗</h3>
        <span class="panel-sub">
          按 App 隔离 · 共 {{ templateList.length }} 个模版 · 配置后供「推荐位套餐漏斗」选用
        </span>
      </div>

      <div class="content-body">
        <div class="toolbar">
          <a-tag color="default" class="type-tag">当前仅支持：套餐升级对比弹窗</a-tag>
          <div class="flex-1"></div>
          <a-button type="primary" @click="handleAdd">
            <template #icon><PlusOutlined /></template>新建模版
          </a-button>
        </div>

        <a-table
          :loading="loading"
          :data-source="templateList"
          :columns="columns"
          bordered
          row-key="id"
          :pagination="false"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'name'">
              <div class="name-cell">
                <div class="thumb">
                  <img v-if="record.images && record.images[0]" :src="record.images[0]" alt="" />
                  <span v-else :style="{ background: record.colors?.mainColor || '#2b2933' }">
                    {{ record.name?.slice(0, 1) }}
                  </span>
                </div>
                <div class="name-meta">
                  <div class="font-600">{{ record.name }}</div>
                  <div class="name-sub">v{{ record.version }} · 套餐升级弹窗</div>
                </div>
              </div>
            </template>
            <template v-else-if="column.key === 'code'">
              <a-tag color="default">{{ record.code }}</a-tag>
            </template>
            <template v-else-if="column.key === 'backgroundImage'">
              <img v-if="record.backgroundImage" :src="record.backgroundImage" class="bg-thumb" alt="背景" />
              <span v-else class="badge-cell-empty">—</span>
            </template>
            <template v-else-if="column.key === 'badgeImage'">
              <img v-if="record.badgeImage" :src="record.badgeImage" class="badge-thumb" alt="角标" />
              <span v-else class="badge-cell-empty">—</span>
            </template>
            <template v-else-if="column.key === 'status'">
              <a-tag :color="record.status === 1 ? 'green' : 'default'">
                {{ record.status === 1 ? '启用' : '停用' }}
              </a-tag>
            </template>
            <template v-else-if="column.key === 'updatedAt'">
              <span class="time-text">{{ record.updatedAt }}</span>
            </template>
            <template v-else-if="column.key === 'action'">
              <a-space :size="12">
                <a-button type="link" size="small" class="p-0" @click="handlePreview(record)">
                  <template #icon><EyeOutlined /></template>预览
                </a-button>
                <a-button type="link" size="small" class="p-0" @click="handleEdit(record)">
                  <template #icon><EditOutlined /></template>编辑
                </a-button>
                <a-button type="link" size="small" class="p-0" @click="handleHistory(record)">
                  <template #icon><HistoryOutlined /></template>历史
                </a-button>
                <a-button
                  type="link"
                  size="small"
                  class="p-0"
                  :danger="record.status === 1"
                  @click="handleToggleStatus(record)"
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
        </a-table>

        <div class="foot-tip">
          模版只下发颜色与宣传图；文案由「推荐位套餐漏斗」为每个漏斗位选择文案套，价格与《云服务协议》由客户端按套餐渲染。
        </div>
      </div>

      <SceneTemplateDrawer
        v-model="drawerVisible"
        :edit-data="editData"
        :app-code="String(currentSlot?.appCode || 'CameraPro')"
        @submit="handleSubmit"
      />

      <a-modal
        v-model:open="historyVisible"
        :title="`变更历史 · ${historyTemplate?.name || ''}`"
        :width="680"
        :footer="null"
        destroy-on-hidden
      >
        <div class="history-body">
          <div v-for="item in historyList" :key="item.id" class="history-item">
            <div class="history-head">
              <a-tag :color="item.action === '停用' ? 'default' : item.action === '创建' ? 'blue' : 'orange'">
                {{ item.action }}
              </a-tag>
              <span class="history-time">{{ item.time }} · {{ item.operator }}</span>
            </div>
            <div class="history-detail">{{ item.detail }}</div>
          </div>
        </div>
      </a-modal>
    </div>
  </div>
</template>

<style scoped>
.scene-template-container {
  flex: 1;
  display: flex;
  height: 100%;
  overflow: hidden;
}

.left-panel {
  width: 220px;
  flex-shrink: 0;
  height: 100%;
  overflow: hidden;
}

.tree-static {
  height: 100%;
  padding: 12px 10px;
  box-sizing: border-box;
  border-right: 1px solid #f0eef3;
  font-size: 13px;
  color: #4a4753;
}

.tree-static-title {
  font-size: 12px;
  color: #9b98a5;
  margin-bottom: 8px;
}

.tree-static-item {
  padding: 7px 10px;
  border-radius: 7px;
  margin-bottom: 2px;
  cursor: default;
}

.tree-static-item.active {
  background: #f3f1f7;
  font-weight: 600;
  color: #2b2933;
}

.tree-static-item.sub {
  margin-left: 12px;
  font-size: 12.5px;
  color: #6b6875;
}

.tree-static-tip {
  margin-top: 12px;
  padding-top: 10px;
  border-top: 1px dashed #eeecf2;
  font-size: 11px;
  color: #b0adba;
}

.right-panel {
  flex: 1;
  min-width: 0;
  height: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.panel-header {
  padding: 14px 20px;
  border-bottom: 1px solid #ebeef5;
  flex-shrink: 0;
  display: flex;
  align-items: baseline;
  gap: 12px;
}

.panel-title {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}

.panel-sub {
  font-size: 12px;
  color: #9b98a5;
}

.content-body {
  flex: 1;
  overflow-y: auto;
  padding: 20px;
}

.toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
}

.type-tag {
  margin: 0;
}

.flex-1 {
  flex: 1;
}

.name-cell {
  display: flex;
  align-items: center;
  gap: 10px;
}

.thumb {
  width: 40px;
  height: 40px;
  border-radius: 8px;
  overflow: hidden;
  flex: none;
  background: #f4f4f7;
}

.thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.thumb span {
  width: 100%;
  height: 100%;
  display: grid;
  place-items: center;
  color: #fff;
  font-size: 14px;
  font-weight: 600;
}

.name-meta .font-600 {
  font-weight: 600;
  color: #1f1d26;
}

.copy-ref-tag {
  max-width: 160px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.copy-ref-local {
  font-size: 12px;
  color: #9b98a5;
}

.name-sub {
  font-size: 11px;
  color: #9b98a5;
  margin-top: 2px;
}

.coverage {
  display: flex;
  align-items: center;
  gap: 8px;
}

.coverage i {
  flex: 1;
  height: 6px;
  border-radius: 99px;
  background: #efeef3;
  overflow: hidden;
  display: block;
  min-width: 60px;
}

.coverage i b {
  display: block;
  height: 100%;
  border-radius: 99px;
  background: #2b2933;
}

.coverage em {
  font-style: normal;
  font-size: 11px;
  color: #8b8794;
  font-variant-numeric: tabular-nums;
}

.time-text {
  font-size: 12px;
  color: #8b8794;
}

.badge-thumb {
  width: 20px;
  height: 20px;
  object-fit: contain;
  vertical-align: middle;
}

/* 背景图缩略：保持竖版比例，cover 裁切 */
.bg-thumb {
  width: 24px;
  height: 30px;
  border-radius: 4px;
  object-fit: cover;
  vertical-align: middle;
  border: 1px solid #efedf4;
}

.badge-cell-empty {
  font-size: 12px;
  color: #c9c6d2;
}

.foot-tip {
  margin-top: 14px;
  font-size: 12px;
  color: #9b98a5;
  line-height: 1.6;
}

.history-body {
  max-height: 480px;
  overflow-y: auto;
  padding-right: 4px;
}

.history-item {
  padding: 12px 0;
  border-bottom: 1px dashed #ececf1;
}

.history-item:last-child {
  border-bottom: none;
}

.history-head {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 6px;
}

.history-time {
  font-size: 12px;
  color: #9b98a5;
}

.history-detail {
  font-size: 12.5px;
  color: #5c5a66;
  line-height: 1.65;
}
</style>

<script setup>
import { ref, watch } from 'vue'
import { App } from 'antdv-next'
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@antdv-next/icons'
import { getRecommendStrategyList, deleteRecommendStrategy } from '@/api/operation/recommend.js'
import AddStrategyDrawer from './AddStrategyDrawer.vue'
import RecommendSlotTree from './RecommendSlotTree.vue'
import dayjs from 'dayjs'
import { buildMockStrategies } from './strategyMock.js'

const { message, modal } = App.useApp()

const props = defineProps({
  /** 原型模式：推荐位树 / 策略列表 / 新增编辑删全部走本地 mock */
  prototypeOnly: { type: Boolean, default: false }
})

/** 原型数据仓库：slotCode -> 策略数组（同一次会话内共享引用，增删改直接生效） */
const mockStore = {}

function mockListOf(slotCode) {
  if (!mockStore[slotCode]) {
    mockStore[slotCode] = buildMockStrategies(slotCode)
  }
  return mockStore[slotCode]
}

const currentSlot = ref(null)

function handleSlotChange(slot) {
  currentSlot.value = slot
}

const emit = defineEmits(['switchTab'])

// 策略列表
const strategyList = ref([])
const loading = ref(false)

// 抽屉控制
const drawerVisible = ref(false)
const editData = ref(null)

// 监听推荐位变化
watch(currentSlot, (slot) => {
  if (slot) {
    fetchStrategyList()
  } else {
    strategyList.value = []
  }
})

// 获取策略列表
async function fetchStrategyList() {
  if (!currentSlot.value) {
    strategyList.value = []
    return
  }

  if (props.prototypeOnly) {
    strategyList.value = [...mockListOf(currentSlot.value.slotCode)]
    return
  }

  try {
    loading.value = true
    const res = await getRecommendStrategyList(currentSlot.value.slotCode)
    if (res.code === 0) {
      strategyList.value = res.data || []
    }
  } catch (error) {
    console.error('获取策略列表失败:', error)
  } finally {
    loading.value = false
  }
}

// 添加策略
function handleAdd() {
  if (!currentSlot.value) {
    message.warning('请先选择推荐位')
    return
  }
  editData.value = null
  drawerVisible.value = true
}

// 编辑策略
function handleEdit(row) {
  editData.value = row
  drawerVisible.value = true
}

// 策略保存成功回调（原型模式下抽屉会把提交数据回抛）
function handleDrawerSuccess(payload) {
  if (props.prototypeOnly) {
    const slotCode = currentSlot.value?.slotCode
    if (!slotCode) return
    const list = mockListOf(slotCode)
    if (payload?.id) {
      const idx = list.findIndex((item) => item.id === payload.id)
      if (idx > -1) list[idx] = { ...list[idx], ...payload }
    } else {
      list.unshift({
        ...payload,
        id: Date.now(),
        isDefault: 0,
        createdAt: Math.floor(Date.now() / 1000)
      })
    }
    strategyList.value = [...list]
    return
  }
  fetchStrategyList()
}

// 删除策略
function handleDelete(row) {
  modal.confirm({
    title: '删除确认',
    content: `确定要删除策略"${row.name}"吗？`,
    okText: '确定',
    cancelText: '取消',
    okButtonProps: { danger: true },
    onOk: async () => {
      if (props.prototypeOnly) {
        const slotCode = currentSlot.value?.slotCode
        const list = mockListOf(slotCode || '')
        const idx = list.findIndex((item) => item.id === row.id)
        if (idx > -1) list.splice(idx, 1)
        strategyList.value = [...list]
        message.success('删除成功')
        return
      }
      const res = await deleteRecommendStrategy(row.id)
      if (res.code === 0) {
        message.success('删除成功')
        fetchStrategyList()
      }
    },
  })
}

// 格式化时间
function formatTime(timestamp) {
  if (!timestamp) return '-'
  return dayjs(timestamp * 1000).format('YYYY-MM-DD')
}

const columns = [
  { title: '策略名称', key: 'name', dataIndex: 'name', width: 200 },
  { title: '创建时间', key: 'createdAt', width: 200, align: 'center' },
  { title: '冷却期', key: 'cooldownDays', width: 90, align: 'center' },
  { title: '操作', key: 'action', width: 150, align: 'center' },
]
</script>

<template>
  <div class="strategy-container">
    <!-- 左侧推荐位树 -->
    <div class="left-panel">
      <RecommendSlotTree :prototype-only="prototypeOnly" @change="handleSlotChange" />
    </div>

    <!-- 右侧内容 -->
    <div class="right-panel">
      <div class="panel-header">
        <h3 class="panel-title">
          {{ currentSlot ? `${currentSlot.slotName} · 策略列表` : '策略列表' }}
        </h3>
      </div>

      <!-- 内容区 -->
      <div v-if="!currentSlot" class="empty-tip">
        <a-empty description="请在左侧选择推荐位" />
      </div>
      <div v-else class="content-body">
        <div class="mb-16 flex justify-end">
          <a-button type="primary" @click="handleAdd"><template #icon><PlusOutlined /></template>添加策略</a-button>
        </div>

        <!-- 策略表格 -->
        <a-table
          :loading="loading"
          :data-source="strategyList"
          :columns="columns"
          bordered
          row-key="id"
          :pagination="false"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'name'">
              <div class="font-600">{{ record.name }}</div>
            </template>
            <template v-else-if="column.key === 'createdAt'">
              {{ formatTime(record.createdAt) }}
            </template>
            <template v-else-if="column.key === 'cooldownDays'">
              {{ record.cooldownDays ? record.cooldownDays + '天' : '-' }}
            </template>
            <template v-else-if="column.key === 'action'">
              <a-space :size="12">
                <a-button type="link" size="small" class="p-0" @click="handleEdit(record)"><template #icon><EditOutlined /></template>编辑</a-button>
                <a-button v-if="record.isDefault !== 1" type="link" size="small" class="p-0" danger @click="handleDelete(record)"><template #icon><DeleteOutlined /></template>删除</a-button>
              </a-space>
            </template>
          </template>
        </a-table>
      </div>

      <!-- 添加/编辑策略抽屉 -->
      <AddStrategyDrawer
        v-model="drawerVisible"
        :current-slot="currentSlot"
        :edit-data="editData"
        :prototype-only="prototypeOnly"
        @success="handleDrawerSuccess"
        @switch-tab="(tab) => emit('switchTab', tab)"
      />
    </div>
  </div>
</template>

<style scoped>
.strategy-container {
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

/* 右侧面板 */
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
}

.panel-title {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}

.content-body {
  flex: 1;
  overflow-y: auto;
  padding: 20px;
}

.empty-tip {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 300px;
}
</style>

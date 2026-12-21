<script setup>
import { ref, watch } from 'vue'
import { App } from 'antdv-next'
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@antdv-next/icons'
import { getRecommendFunnelList, deleteRecommendFunnel } from '@/api/operation/recommend.js'
import AddFunnelDrawer from './AddFunnelDrawer.vue'
import RecommendSlotTree from './RecommendSlotTree.vue'
import dayjs from 'dayjs'

const { message, modal } = App.useApp()

const currentSlot = ref(null)

function handleSlotChange(slot) {
  currentSlot.value = slot
}

// 漏斗列表
const funnelList = ref([])
const loading = ref(false)

// 抽屉控制
const drawerVisible = ref(false)
const editData = ref(null)

// 监听推荐位变化
watch(currentSlot, (slot) => {
  if (slot) {
    fetchFunnelList()
  } else {
    funnelList.value = []
  }
})

// 获取漏斗列表
async function fetchFunnelList() {
  if (!currentSlot.value) {
    funnelList.value = []
    return
  }

  try {
    loading.value = true
    const res = await getRecommendFunnelList(currentSlot.value.slotCode)
    if (res.code === 0) {
      funnelList.value = res.data || []
    }
  } catch (error) {
    console.error('获取漏斗列表失败:', error)
  } finally {
    loading.value = false
  }
}

// 添加漏斗
function handleAdd() {
  if (!currentSlot.value) {
    message.warning('请先选择推荐位')
    return
  }
  editData.value = null
  drawerVisible.value = true
}

// 编辑漏斗
function handleEdit(row) {
  editData.value = row
  drawerVisible.value = true
}

// 抽屉成功回调
function handleDrawerSuccess() {
  fetchFunnelList()
}

// 删除漏斗
function handleDelete(row) {
  modal.confirm({
    title: '删除确认',
    content: `确定要删除漏斗"${row.name}"吗？`,
    okText: '确定',
    cancelText: '取消',
    okButtonProps: { danger: true },
    onOk: async () => {
      const res = await deleteRecommendFunnel(row.id)
      if (res.code === 0) {
        message.success('删除成功')
        fetchFunnelList()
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
  { title: '漏斗名称', key: 'name', dataIndex: 'name', width: 200 },
  { title: '创建时间', key: 'createdAt', width: 200, align: 'center' },
  { title: '操作', key: 'action', width: 150, align: 'center' },
]
</script>

<template>
  <div class="funnel-container">
    <!-- 左侧推荐位树 -->
    <div class="left-panel">
      <RecommendSlotTree @change="handleSlotChange" />
    </div>

    <!-- 右侧内容 -->
    <div class="right-panel">
      <div class="panel-header">
        <h3 class="panel-title">
          {{ currentSlot ? `${currentSlot.slotName} · 漏斗列表` : '漏斗列表' }}
        </h3>
      </div>

      <!-- 内容区 -->
      <div v-if="!currentSlot" class="empty-tip">
        <a-empty description="请在左侧选择推荐位" />
      </div>
      <div v-else class="content-body">
        <div class="mb-16 flex justify-end">
          <a-button type="primary" @click="handleAdd"><template #icon><PlusOutlined /></template>添加漏斗</a-button>
        </div>

        <!-- 漏斗表格 -->
        <a-table
          :loading="loading"
          :data-source="funnelList"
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
            <template v-else-if="column.key === 'action'">
              <a-space :size="12">
                <a-button type="link" size="small" class="p-0" @click="handleEdit(record)"><template #icon><EditOutlined /></template>编辑</a-button>
                <a-button type="link" size="small" class="p-0" danger @click="handleDelete(record)"><template #icon><DeleteOutlined /></template>删除</a-button>
              </a-space>
            </template>
          </template>
        </a-table>
      </div>

      <!-- 添加/编辑漏斗抽屉 -->
      <AddFunnelDrawer
        v-model="drawerVisible"
        :edit-data="editData"
        :slot-code="currentSlot?.slotCode"
        :app-code="currentSlot?.appCode"
        @success="handleDrawerSuccess"
      />
    </div>
  </div>
</template>

<style scoped>
.funnel-container {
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

<script setup>
import { ref, watch } from 'vue'
import { App } from 'antdv-next'
import { DeleteOutlined, EditOutlined, PlusOutlined } from '@antdv-next/icons'
import { getFixedPositionStrategyList, deleteFixedPositionStrategy } from '@/api/operation/fixedPosition.js'
import FixedPositionDrawer from './FixedPositionDrawer.vue'
import RecommendSlotTree from './RecommendSlotTree.vue'

const { message, modal } = App.useApp()

const currentSlot = ref(null)

function handleSlotChange(slot) {
  currentSlot.value = slot
}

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

  try {
    loading.value = true
    const res = await getFixedPositionStrategyList(currentSlot.value.slotCode)
    if (res.code === 0) {
      strategyList.value = res.data || []
    }
  } catch (error) {
    console.error('获取固定位策略列表失败:', error)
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

// 策略保存成功回调
function handleDrawerSuccess() {
  fetchStrategyList()
}

// 删除策略
function handleDelete(row) {
  modal.confirm({
    title: '删除确认',
    content: `确定要删除固定位策略"${row.name}"吗？`,
    okText: '确定',
    cancelText: '取消',
    onOk: async () => {
      const res = await deleteFixedPositionStrategy(row.id)
      if (res.code === 0) {
        message.success('删除成功')
        fetchStrategyList()
      }
    },
  })
}

// 位置编码展示映射
const positionCodeMap = {
  home_bottom: '首页底部',
  device_detail: '设备详情',
  event_detail: '事件详情',
}

function getPositionLabel(code) {
  return positionCodeMap[code] || code
}

// 区域展示映射
const regionMap = {
  1: '国内',
  2: '海外',
}

function getRegionLabel(region) {
  return regionMap[region] || String(region)
}

// 表格列配置
const columns = [
  { title: '策略名称', dataIndex: 'name', key: 'name', width: 200 },
  { title: '位置', dataIndex: 'positionCode', key: 'positionCode', width: 120, align: 'center' },
  { title: '用户分层', dataIndex: 'userSegmentNames', key: 'userSegmentNames', width: 200 },
  { title: '保护期', dataIndex: 'protectionDays', key: 'protectionDays', width: 100, align: 'center' },
  { title: '区域', dataIndex: 'deliveryRegions', key: 'deliveryRegions', width: 120, align: 'center' },
  { title: '备注', dataIndex: 'remark', key: 'remark', ellipsis: true },
  { title: '操作', dataIndex: 'action', key: 'action', width: 150, align: 'center' },
]

function handleTableChange(pagination) {
  // 表格无自定义分页，保留空实现避免多余接口
  void pagination
}
</script>

<template>
  <div class="fixed-position-container">
    <!-- 左侧推荐位树 -->
    <div class="left-panel">
      <RecommendSlotTree @change="handleSlotChange" />
    </div>

    <!-- 右侧内容 -->
    <div class="right-panel">
      <div class="panel-header">
        <h3 class="panel-title">
          {{ currentSlot ? `${currentSlot.slotName} · 固定位` : '固定位' }}
        </h3>
      </div>

      <!-- 内容区 -->
      <div v-if="!currentSlot" class="empty-tip">
        <a-empty description="请在左侧选择推荐位" :styles="{ image: { height: '120px' } }" />
      </div>
      <div v-else class="content-body">
        <div class="mb-16 flex justify-end">
          <a-button type="primary" @click="handleAdd">
            <template #icon><PlusOutlined /></template>
            添加策略
          </a-button>
        </div>

        <!-- 空态 -->
        <a-empty
          v-if="!loading && strategyList.length === 0"
          description="暂无固定类型策略，点击上方按钮添加"
          :styles="{ image: { height: '100px' } }"
        />

        <!-- 策略表格 -->
        <a-table
          v-else
          :columns="columns"
          :data-source="strategyList"
          :loading="loading"
          :pagination="false"
          row-key="id"
          size="middle"
          :scroll="{ x: 1000 }"
          @change="handleTableChange"
        >
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'name'">
              <span class="font-600">{{ record.name }}</span>
            </template>
            <template v-else-if="column.key === 'positionCode'">
              <a-tag>{{ getPositionLabel(record.positionCode) }}</a-tag>
            </template>
            <template v-else-if="column.key === 'userSegmentNames'">
              <template v-if="record.userSegmentNames?.length">
                <a-tag
                  v-for="name in record.userSegmentNames"
                  :key="name"
                  color="green"
                  class="mr-4"
                >
                  {{ name }}
                </a-tag>
              </template>
              <span v-else>-</span>
            </template>
            <template v-else-if="column.key === 'protectionDays'">
              {{ record.protectionDays }} 天
            </template>
            <template v-else-if="column.key === 'deliveryRegions'">
              <template v-for="region in record.deliveryRegions" :key="region">
                <a-tag class="mr-4">{{ getRegionLabel(region) }}</a-tag>
              </template>
            </template>
            <template v-else-if="column.key === 'remark'">
              {{ record.remark || '-' }}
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

      <!-- 添加/编辑策略抽屉 -->
      <FixedPositionDrawer
        v-model="drawerVisible"
        :current-slot="currentSlot"
        :edit-data="editData"
        @success="handleDrawerSuccess"
      />
    </div>
  </div>
</template>

<style scoped>
.fixed-position-container {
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

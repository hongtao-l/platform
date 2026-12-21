<script setup>
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { App } from 'antdv-next'
import { ArrowLeftOutlined, PlusOutlined, DeleteOutlined } from '@antdv-next/icons'
import { getStrategyPackageList, getActivityStrategyDetail, updateStrategyPackages, updatePackageStatus, removeActivityPackage } from '@/api/operation/activity.js'
import AddPackageDialog from './components/AddPackageDialog.vue'

const { message, modal } = App.useApp()
const route = useRoute()
const router = useRouter()
const strategyId = route.params.strategyId

const tableData = ref([])
const loading = ref(false)
const strategyName = ref('')
const dialogVisible = ref(false)
const tableEl = ref(null)

const columns = [
  { key: 'drag', title: '', width: 40 },
  { key: 'index', title: '排序', width: 80, align: 'center' },
  { key: 'package', title: '套餐信息', width: 220 },
  { key: 'packageDirection', title: '应用方向', width: 90, dataIndex: 'packageDirection' },
  { key: 'packageType', title: '订阅类型', width: 100, dataIndex: 'packageType' },
  { key: 'packagePrice', title: '售价', width: 120, dataIndex: 'packagePrice' },
  { key: 'status', title: '上架状态', width: 90, align: 'center' },
  { key: 'action', title: '操作', width: 80 }
]

async function fetchStrategyName() {
  try {
    const res = await getActivityStrategyDetail(Number(strategyId))
    if (res.code === 0 && res.data) {
      strategyName.value = res.data.name
    }
  } catch { /* ignore */ }
}

async function fetchPackageList() {
  loading.value = true
  try {
    const res = await getStrategyPackageList(Number(strategyId))
    if (res.code === 0) {
      tableData.value = res.data || []
    }
  } catch {
    message.error('获取套餐列表失败')
  } finally { loading.value = false }
}

function handleAdd() {
  dialogVisible.value = true
}

function handleRemove(row) {
  modal.confirm({
    title: '移除确认',
    content: '确认移除该套餐？',
    okText: '确认移除',
    okButtonProps: { danger: true },
    cancelText: '取消',
    onOk: async () => {
      await removeActivityPackage(Number(strategyId), row.packageId)
      message.success('移除成功')
      fetchPackageList()
    }
  })
}

async function handleToggleStatus(row) {
  // 用列表返回的 packageStatus 文本 → 数字状态：'已上架'=1, '已下架'=0
  const isOn = row.packageStatus === '已上架'
  const newStatus = isOn ? 0 : 1
  const prevStatus = row.packageStatus
  try {
    await updatePackageStatus(Number(strategyId), row.packageId, newStatus)
    message.success(newStatus === 1 ? '已上架' : '已下架')
    row.packageStatus = newStatus === 1 ? '已上架' : '已下架'
  } catch {
    message.error('操作失败')
    row.packageStatus = prevStatus // 失败回滚
  }
}

function handleAddSuccess() {
  dialogVisible.value = false
  fetchPackageList()
}

function goBack() {
  router.back()
}

// 拖拽排序：实时预览 + 视觉反馈
let dragIndex = -1
const draggingKey = ref(null)   // 当前拖拽行的 row-key
const overIndex = ref(-1)       // 当前悬停的目标行下标（用于插入位置指示）

function handleDragStart(index, row) {
  dragIndex = index
  draggingKey.value = row.packageId
  overIndex.value = index
}
function handleDragOver(e) {
  e.preventDefault()
}
function handleDragEnter(e, index) {
  if (index !== overIndex.value) overIndex.value = index
}
function handleDragEnd() {
  dragIndex = -1
  draggingKey.value = null
  overIndex.value = -1
}
async function handleDrop(index) {
  const from = dragIndex
  const to = index
  dragIndex = -1
  draggingKey.value = null
  overIndex.value = -1
  if (from === -1 || from === to) return

  // 先本地交换（预览），再请求后端
  const arr = [...tableData.value]
  const [moved] = arr.splice(from, 1)
  arr.splice(to, 0, moved)
  const prevData = tableData.value
  tableData.value = arr

  const packageIds = arr.map(r => r.packageId)
  try {
    await updateStrategyPackages({ strategyId: Number(strategyId), packageIds })
    message.success('排序已保存')
  } catch {
    message.error('排序保存失败')
    tableData.value = prevData // 失败回滚
  }
}

onMounted(() => {
  fetchStrategyName()
  fetchPackageList()
})
</script>

<template>
  <div class="pkg-container">
    <a-card variant="borderless" class="pkg-card">
      <div class="header">
        <div>
          <a-button @click="goBack"><template #icon><ArrowLeftOutlined /></template> 返回</a-button>
          <span class="page-title" v-if="strategyName">{{ strategyName }}</span>
        </div>
        <div class="header-info">
          套餐配置 · 当前已配置 {{ tableData.length }} 个套餐 · 拖拽排序
          <a-button type="primary" size="small" @click="handleAdd" style="margin-left:16px"><template #icon><PlusOutlined /></template>添加套餐</a-button>
        </div>
      </div>

      <a-table ref="tableEl" :data-source="tableData" :columns="columns" :loading="loading" bordered row-key="packageId" :pagination="false" :scroll="{ x: 900 }"
        :row-class-name="(record) => (record.packageId === draggingKey ? 'drag-source-row' : (overIndex >= 0 && tableData[overIndex]?.packageId === record.packageId ? 'drag-over-row' : ''))"
      >
        <template #bodyCell="{ column, record, index }">
          <template v-if="column.key === 'drag'">
            <span
              class="drag-handle"
              draggable="true"
              @dragstart="handleDragStart(index, record)"
              @dragover="handleDragOver"
              @dragenter="handleDragEnter($event, index)"
              @drop="handleDrop(index)"
              @dragend="handleDragEnd"
            >⠿</span>
          </template>
          <template v-else-if="column.key === 'index'">
            {{ index + 1 }}
          </template>
          <template v-else-if="column.key === 'package'">
            <div>
              <div>{{ record.packageName }}</div>
              <div class="pkg-id">{{ record.packageId }}</div>
            </div>
          </template>
          <template v-else-if="column.key === 'status'">
            <a-switch
              :checked="record.packageStatus === '已上架'"
              @change="handleToggleStatus(record)"
            />
          </template>
          <template v-else-if="column.key === 'action'">
            <a-button type="link" danger size="small" @click="handleRemove(record)"><template #icon><DeleteOutlined /></template>移除</a-button>
          </template>
        </template>
      </a-table>
    </a-card>

    <AddPackageDialog v-model="dialogVisible" :strategy-id="Number(strategyId)" :existing-ids="tableData.map(r => r.packageId)" @success="handleAddSuccess" />
  </div>
</template>

<style scoped>
.pkg-container { height: 100%; padding: 20px; }
.pkg-card { height: 100%; }
.header { margin-bottom: 16px; }
.page-title { font-size: 18px; font-weight: 600; margin-left: 16px; }
.header-info { margin-top: 12px; color: #909399; font-size: 13px; }
.pkg-id { font-size: 12px; color: #909399; }
.drag-handle { cursor: grab; user-select: none; font-size: 18px; color: #909399; }
.drag-handle:active { cursor: grabbing; }
:deep(.drag-source-row td) {
  background: #e6f4ff !important;
  opacity: 0.6;
}
:deep(.drag-over-row td) {
  box-shadow: inset 0 2px 0 0 #1677ff, inset 0 -2px 0 0 #1677ff;
}
</style>

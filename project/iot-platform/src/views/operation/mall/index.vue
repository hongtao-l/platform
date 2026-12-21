<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { App } from 'antdv-next'
import { PlusOutlined, EditOutlined, DeleteOutlined, EyeOutlined } from '@antdv-next/icons'
import { getMallStrategyList, deleteMallStrategy } from '@/api/operation/mall.js'
import AddStrategyDrawer from './components/AddStrategyDrawer.vue'

const router = useRouter()

const { message, modal } = App.useApp()

// 表格数据
const tableData = ref([])
const loading = ref(false)

// 抽屉控制
const drawerVisible = ref(false)
const editData = ref(null)

// 获取商城位策略列表
async function getList() {
  loading.value = true
  try {
    // 这里需要传入实际的appId，暂时使用默认值
    const res = await getMallStrategyList()
    if (res.code === 0) {
      tableData.value = res?.data?.list || []
    }
  } finally {
    loading.value = false
  }
}

// 添加策略
function handleAdd() {
  editData.value = null
  drawerVisible.value = true
}

// 编辑策略
function handleEdit(row) {
  editData.value = row
  drawerVisible.value = true
}

// 查看套餐配置
function handleViewPackages(row) {
  router.push({
    path: '/operation/mall/packageConfig',
    query: { id: row.id }
  })
}

// 抽屉成功回调
function handleDrawerSuccess() {
  getList()
}

// 解析字符串或 JSON 数组
function parseStringOrJsonArray(str) {
  if (!str) return []

  // 尝试作为 JSON 解析
  try {
    const parsed = JSON.parse(str)
    return Array.isArray(parsed) ? parsed : []
  } catch (error) {
    // 如果不是 JSON，尝试按逗号分隔
    return str.split(',').filter(item => item.trim())
  }
}

// 获取区域显示名称
function getAreaName(areaValue) {
  const areaMap = {
    '1': '国内',
    'domestic': '国内',
    '国内': '国内',
    '2': '海外',
    'overseas': '海外',
    '海外': '海外'
  }
  return areaMap[areaValue] || areaValue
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
      const res = await deleteMallStrategy(row.id)
      if (res.code === 0) {
        message.success('删除成功')
        getList()
      }
    },
  })
}

// 格式化时间
function formatTime(timestamp) {
  if (!timestamp) return '-'
  const date = new Date(timestamp * 1000)
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

// 初始化加载数据
getList()

const columns = [
  { title: '策略名称', key: 'name', width: 220 },
  { title: '投放区域', key: 'releaseArea', width: 160 },
  { title: '投放APP', key: 'releaseAppNames', width: 220 },
  { title: '投放用户分群', key: 'segmentNames', width: 260 },
  { title: '套餐配置', key: 'packageCount', width: 130, align: 'center' },
  { title: '备注', key: 'remark', width: 200 },
  { title: '操作', key: 'action', width: 150, align: 'center', fixed: 'right' },
]
const tablePagination = computed(() => ({
  current: 1,
  pageSize: 10,
  total: tableData.value.length,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50'],
  showTotal: (t) => `共 ${t} 条`,
}))
</script>

<template>
  <hmContainer>
    <a-card variant="borderless">
      <template #title>
        <div class="flex items-center justify-between">
          <span class="text-lg font-600">商城位策略列表</span>
        </div>
      </template>

      <!-- 操作按钮 -->
      <div class="mb-16 flex justify-end">
        <a-button v-hasPermi="'operation:mall:add'" type="primary" @click="handleAdd">
          <template #icon><PlusOutlined /></template>
          添加策略
        </a-button>
      </div>

      <!-- 商城位策略表格 -->
      <a-table :data-source="tableData" bordered :loading="loading" :columns="columns" :scroll="{ x: 1340 }"
        :pagination="tablePagination" row-key="id">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'name'">
            <div class="font-600">{{ record.name }}</div>
            <div v-if="record.isDefault === 1" class="text-12 color-#E6A23C">未命中分群的用户展示此策略</div>
          </template>

          <template v-else-if="column.key === 'releaseArea'">
            <template v-if="record.releaseArea">
              <a-tag
                v-for="(area, index) in parseStringOrJsonArray(record.releaseArea)"
                :key="index"
                :color="area === '1' || area === 'domestic' ? 'blue' : 'green'"
                class="mr-4"
              >
                {{ getAreaName(area) }}
              </a-tag>
            </template>
            <span v-else>-</span>
          </template>

          <template v-else-if="column.key === 'releaseAppNames'">
            <div class="flex flex-wrap gap-4">
              <a-tag
                v-for="(app, index) in parseStringOrJsonArray(record.releaseAppNames)"
                :key="index"
                color="green"
              >
                {{ app }}
              </a-tag>
              <span v-if="!record.releaseAppNames || parseStringOrJsonArray(record.releaseAppNames).length === 0">-</span>
            </div>
          </template>

          <template v-else-if="column.key === 'segmentNames'">
            <div v-if="record.isDefault === 1" class="color-#E6A23C">——（默认策略不支持投放）</div>
            <div v-else class="flex flex-wrap gap-4">
              <a-tag
                v-for="(segment, index) in parseStringOrJsonArray(record.segmentNames)"
                :key="index"
              >
                {{ segment }}
              </a-tag>
              <span v-if="!record.segmentNames || parseStringOrJsonArray(record.segmentNames).length === 0">-</span>
            </div>
          </template>

          <template v-else-if="column.key === 'packageCount'">
            <a-button type="link" size="small" class="p-0" @click="handleViewPackages(record)">
              <template #icon><EyeOutlined /></template>
              {{ record.packageCount || 0 }} 个套餐
            </a-button>
          </template>

          <template v-else-if="column.key === 'action'">
            <a-space :size="8">
              <a-button v-hasPermi="'operation:mall:edit'" type="link" size="small" class="p-0" @click="handleEdit(record)">
                <template #icon><EditOutlined /></template>编辑
              </a-button>
              <a-button v-hasPermi="'operation:mall:delete'"
                v-if="record.isDefault !== 1"
                type="link"
                size="small"
                class="p-0"
                danger
                @click="handleDelete(record)"
              >
                <template #icon><DeleteOutlined /></template>删除
              </a-button>
            </a-space>
          </template>
        </template>
      </a-table>
    </a-card>

    <!-- 添加/编辑策略抽屉 -->
    <AddStrategyDrawer
      v-model="drawerVisible"
      :edit-data="editData"
      @success="handleDrawerSuccess"
    />
  </hmContainer>
</template>

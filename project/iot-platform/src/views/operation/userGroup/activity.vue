<script setup>
import { ref } from 'vue'
import { App } from 'antdv-next'
import { DeleteOutlined, EditOutlined, EyeOutlined, PlusOutlined } from '@antdv-next/icons'
import { deleteUserSegment, getUserSegmentList } from '@/api/operation/userGroup.js'
import AddSegmentModal from './components/AddSegmentModal.vue'
import ViewBindStrategiesDrawer from './components/ViewBindStrategiesDrawer.vue'
import { getRuleTypeLabel } from './helper.js'

const { message, modal } = App.useApp()

// 活动位分群类型
const type = 4
const typeLabel = '活动用户分群'

// 表格数据
const tableData = ref([])
const loading = ref(false)

// 抽屉控制
const viewDrawerVisible = ref(false)
const currentSegmentId = ref(null)

// 新增/编辑弹窗（editingRecord 为空时是新增）
const formVisible = ref(false)
const editingRecord = ref(null)

const columns = [
  { title: '序号', key: 'index', width: 60, align: 'center' },
  { title: '分群名称', key: 'name', dataIndex: 'name', width: 180 },
  { title: '分群编码', key: 'code', dataIndex: 'code', width: 160 },
  { title: '规则类型', key: 'ruleType', dataIndex: 'ruleType', width: 120 },
  { title: '用户数量', key: 'userCount', dataIndex: 'userCount', width: 100, align: 'center' },
  { title: '绑定策略', key: 'bindStrategy', width: 170, align: 'center' },
  { title: '操作', key: 'action', width: 140, align: 'center' },
]

// 获取活动用户分群列表
async function getList() {
  loading.value = true
  try {
    const res = await getUserSegmentList(type)
    if (res.code === 0) {
      tableData.value = res?.data.list || []
    }
  } finally {
    loading.value = false
  }
}

// 查看分群绑定的策略
function handleView(row) {
  currentSegmentId.value = row.id
  viewDrawerVisible.value = true
}

// 新增分群
function handleAdd() {
  editingRecord.value = null
  formVisible.value = true
}

// 编辑分群（编码与类型不可修改）
function handleEdit(row) {
  editingRecord.value = row
  formVisible.value = true
}

// 删除分群
function handleDelete(row) {
  if (row.hasBindStrategy) return
  modal.confirm({
    title: '提示',
    content: `确认删除分群「${row.name}」？删除后不可在页面恢复。`,
    okText: '确认删除',
    okButtonProps: { danger: true },
    cancelText: '取消',
    onOk: async () => {
      const res = await deleteUserSegment(row.id)
      if (res.code !== 0) return
      message.success('已删除')
      getList()
    },
  })
}

// 获取绑定策略标签类型
function getScheduleTagType(status) {
  if (status) return 'success'
  else return 'default'
}

getList()
</script>

<template>
  <div>
    <div class="mb-12 flex justify-end">
      <a-button type="primary" @click="handleAdd">
        <template #icon><PlusOutlined /></template>新增分群
      </a-button>
    </div>

    <!-- 活动用户分群表格 -->
    <a-table :data-source="tableData" bordered :loading="loading" :columns="columns" row-key="id" :pagination="false">
      <template #bodyCell="{ column, record, index }">
        <template v-if="column.key === 'index'">
          {{ index + 1 }}
        </template>
        <template v-else-if="column.key === 'name'">
          <div class="font-600">{{ record.name }}</div>
        </template>
        <template v-else-if="column.key === 'code'">
          <a-tag color="default">{{ record.code }}</a-tag>
        </template>
        <template v-else-if="column.key === 'ruleType'">
          {{ getRuleTypeLabel(record.ruleType) }}
        </template>
        <template v-else-if="column.key === 'bindStrategy'">
          <a-tag :color="getScheduleTagType(record.hasBindStrategy)">
            {{ record.hasBindStrategy ? '已绑定' : '未绑定' }}
          </a-tag>
          <a-button v-if="record.hasBindStrategy" type="link" size="small" class="p-0 ml-8" @click="handleView(record)">
            <template #icon><EyeOutlined /></template>查看
          </a-button>
        </template>
        <template v-else-if="column.key === 'action'">
          <a-button type="link" size="small" class="p-0" @click="handleEdit(record)">
            <template #icon><EditOutlined /></template>编辑
          </a-button>
          <a-tooltip :title="record.hasBindStrategy ? '该分群已被策略引用，请先解除绑定' : ''">
            <a-button
              type="link"
              size="small"
              danger
              class="p-0 ml-8"
              :disabled="record.hasBindStrategy"
              @click="handleDelete(record)"
            >
              <template #icon><DeleteOutlined /></template>删除
            </a-button>
          </a-tooltip>
        </template>
      </template>
    </a-table>

    <!-- 新增/编辑弹窗 -->
    <AddSegmentModal
      v-model="formVisible"
      :type="type"
      :type-label="typeLabel"
      :record="editingRecord"
      @success="getList"
    />

    <!-- 查看绑定策略抽屉 -->
    <ViewBindStrategiesDrawer v-model="viewDrawerVisible" :segment-id="currentSegmentId" />
  </div>
</template>

<style scoped>
.font-600 { font-weight: 600; }
</style>

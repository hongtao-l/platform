<script setup>
import { ref } from 'vue'
import { EyeOutlined, PlusOutlined } from '@antdv-next/icons'
import { getUserSegmentList } from '@/api/operation/userGroup.js'
import ViewBindStrategiesDrawer from './components/ViewBindStrategiesDrawer.vue'
import AddSegmentModal from './components/AddSegmentModal.vue'
import { getRuleTypeLabel } from './helper.js'

// 表格数据
const tableData = ref([])
const loading = ref(false)
const type = 1
// 抽屉控制
const viewDrawerVisible = ref(false)
const currentSegmentId = ref(null)
// 新增分群弹窗
const addVisible = ref(false)

const columns = [
    { title: '序号', key: 'index', width: 60, align: 'center' },
    { title: '分群名称', key: 'name', dataIndex: 'name', width: 180 },
    { title: '分群编码', key: 'code', dataIndex: 'code', width: 160 },
    { title: '规则类型', key: 'ruleType', dataIndex: 'ruleType', width: 120 },
    { title: '用户数量', key: 'userCount', dataIndex: 'userCount', width: 100, align: 'center' },
    { title: '绑定策略', key: 'bindStrategy', width: 150, align: 'center' },
]

// 获取商城用户分群列表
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

// 查看分群详情
function handleView(row) {
  currentSegmentId.value = row.id
  viewDrawerVisible.value = true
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
      <a-button type="primary" @click="addVisible = true">
        <template #icon><PlusOutlined /></template>新增分群
      </a-button>
    </div>

    <!-- 商城用户分群表格 -->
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
      </template>
    </a-table>

    <!-- 新增分群弹窗 -->
    <AddSegmentModal v-model="addVisible" :type="type" type-label="商城用户分群" @success="getList" />

    <!-- 查看绑定策略抽屉 -->
    <ViewBindStrategiesDrawer
      v-model="viewDrawerVisible"
      :segment-id="currentSegmentId"
    />
  </div>
</template>

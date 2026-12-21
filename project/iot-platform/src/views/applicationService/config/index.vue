<template>
  <hmContainer>
    <a-card>
      <a-tabs v-model:active-key="activeTab" :items="tabItems">
        <template #contentRender="{ item }">
          <template v-if="item.key === 'recommend'">
            <div class="flex items-center justify-between mb-16">
              <h3 class="m-0 font-600">推荐位列表</h3>
              <a-button v-hasPermi="'applicationService:config:add'" type="primary" @click="handleAdd"><template #icon><PlusOutlined /></template>添加推荐位</a-button>
            </div>

            <a-table :data-source="slotList" :columns="columns" bordered :loading="loading" row-key="id" :pagination="false">
              <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'name'">
                  <div class="font-600">{{ record.name }}</div>
                </template>
                <template v-else-if="column.key === 'code'">
                  <a-tag color="default">{{ record.code }}</a-tag>
                </template>
                <template v-else-if="column.key === 'createdAt'">
                  {{ formatTime(record.createdAt) }}
                </template>
                <template v-else-if="column.key === 'action'">
                  <a-space :size="8">
                    <a-button v-hasPermi="'applicationService:config:edit'" type="link" size="small" class="p-0" @click="handleEdit(record)"><template #icon><EditOutlined /></template>编辑</a-button>
                    <a-popconfirm :title="`确定要删除推荐位【${record.name}】吗？`" @confirm="handleDelete(record)">
                      <a-button v-hasPermi="'applicationService:config:delete'" type="link" size="small" class="p-0" danger><template #icon><DeleteOutlined /></template>删除</a-button>
                    </a-popconfirm>
                  </a-space>
                </template>
              </template>
            </a-table>
          </template>
          <!-- 验证码配置 Tab -->
          <template v-else-if="item.key === 'verification'">
            <VerificationConfigTab :app-code="appCode" />
          </template>
        </template>
      </a-tabs>
    </a-card>

    <!-- 添加/编辑推荐位抽屉 -->
    <AddRecommendSlotDrawer
      v-model="drawerVisible"
      :edit-data="editData"
      :app-code="appCode"
      @success="handleDrawerSuccess"
    />
  </hmContainer>
</template>

<script setup>
import { ref } from 'vue'
import { App } from 'antdv-next'
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@antdv-next/icons'
import { useRoute } from 'vue-router'
import dayjs from 'dayjs'
import { getRecommendSlotList, deleteRecommendSlot } from '@/api/operation/recommend.js'
import AddRecommendSlotDrawer from './AddRecommendSlotDrawer.vue'
import VerificationConfigTab from './VerificationConfigTab.vue'

const { message } = App.useApp()

const route = useRoute()
const appCode = route.query.appCode || ''

// Tab
const activeTab = ref('recommend')
const tabItems = [
  { key: 'recommend', label: '推荐位配置' },
  { key: 'verification', label: '验证码配置' },
]

// 推荐位列表
const slotList = ref([])
const loading = ref(false)

const columns = [
  { key: 'name', title: '推荐位名称', dataIndex: 'name', width: 180 },
  { key: 'code', title: '推荐位编码', dataIndex: 'code', width: 180 },
  { key: 'createdAt', title: '创建时间', dataIndex: 'createdAt', width: 160 },
  { key: 'action', title: '操作', width: 160, align: 'center' },
]

// Drawer 控制
const drawerVisible = ref(false)
const editData = ref(null)

// 获取推荐位列表
async function fetchSlotList() {
  loading.value = true
  try {
    const res = await getRecommendSlotList(appCode)
    if (res.code === 0) {
      slotList.value = res.data?.list || res.data || []
    }
  } catch (error) {
    console.error('获取推荐位列表失败:', error)
  } finally {
    loading.value = false
  }
}

// 添加推荐位
function handleAdd() {
  editData.value = null
  drawerVisible.value = true
}

// 编辑推荐位
function handleEdit(row) {
  editData.value = row
  drawerVisible.value = true
}

// 删除推荐位
async function handleDelete(row) {
  try {
    const res = await deleteRecommendSlot(row.id)
    if (res.code === 0) {
      message.success('删除成功')
      fetchSlotList()
    }
  } catch (error) {
    console.error('删除失败:', error)
  }
}

// Drawer 成功回调
function handleDrawerSuccess() {
  fetchSlotList()
}

// 格式化时间
function formatTime(timestamp) {
  if (!timestamp) return '-'
  return dayjs(timestamp * 1000).format('YYYY-MM-DD')
}

// 初始化
fetchSlotList()
</script>

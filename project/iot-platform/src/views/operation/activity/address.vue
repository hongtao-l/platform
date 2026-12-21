<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { App } from 'antdv-next'
import { ArrowLeftOutlined, PlusOutlined, DeleteOutlined, EditOutlined } from '@antdv-next/icons'
import { getActivityAddressList, deleteActivityAddress } from '@/api/operation/activity.js'
import AddressDialog from './components/AddressDialog.vue'

const { message, modal } = App.useApp()
const router = useRouter()

const tableData = ref([])
const loading = ref(false)
const dialogVisible = ref(false)
const editData = ref(null)

const columns = [
  { key: 'name', title: '地址名称', width: 200, dataIndex: 'name' },
  { key: 'region', title: '区域', width: 80 },
  { key: 'url', title: 'H5地址', width: 280 },
  { key: 'refCount', title: '引用策略数', width: 100 },
  { key: 'action', title: '操作', width: 150 }
]

// 获取列表
async function fetchList() {
  loading.value = true
  try {
    const res = await getActivityAddressList({})
    if (res.code === 0) {
      tableData.value = res.data || []
    }
  } catch {
    message.error('获取地址列表失败')
  } finally {
    loading.value = false
  }
}

// 添加
function handleAdd() {
  editData.value = null
  dialogVisible.value = true
}

// 编辑
function handleEdit(row) {
  editData.value = row
  dialogVisible.value = true
}

// 删除
function handleDelete(row) {
  if (row.refCount > 0) {
    message.warning(`该地址已被 ${row.refCount} 个策略引用，无法删除`)
    return
  }
  modal.confirm({
    title: '删除确认',
    content: '确认删除该地址？',
    okText: '确认删除',
    okButtonProps: { danger: true },
    cancelText: '取消',
    onOk: async () => {
      await deleteActivityAddress(row.id)
      message.success('删除成功')
      fetchList()
    }
  })
}

// 返回
function goBack() {
  router.back()
}

onMounted(fetchList)
</script>

<template>
  <div class="address-container">
    <a-card variant="borderless" class="address-card">
      <div class="breadcrumb">
        <span>运营管理 / 活动位运营 / 活动地址配置</span>
      </div>

      <a-button @click="goBack" style="margin-bottom:16px"><template #icon><ArrowLeftOutlined /></template> 返回</a-button>

      <div class="title-bar">
        <span class="page-title">活动地址列表</span>
        <a-button type="primary" @click="handleAdd"><template #icon><PlusOutlined /></template>添加地址</a-button>
      </div>

      <a-table :data-source="tableData" :columns="columns" :loading="loading" bordered :pagination="false" :scroll="{ x: 900 }">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'region'">
            <a-tag :color="record.region === 1 ? 'blue' : 'warning'">{{ record.region === 1 ? '国内' : '海外' }}</a-tag>
          </template>
          <template v-else-if="column.key === 'url'">
            <a-tooltip :title="record.url">
              <span class="url-text">{{ record.url }}</span>
            </a-tooltip>
          </template>
          <template v-else-if="column.key === 'refCount'">
            <span :style="{ color: record.refCount > 0 ? '#E74C3C' : '' }">{{ record.refCount }}</span>
          </template>
          <template v-else-if="column.key === 'action'">
            <a-button type="link" size="small" @click="handleEdit(record)"><template #icon><EditOutlined /></template>编辑</a-button>
            <a-button type="link" danger size="small" @click="handleDelete(record)"><template #icon><DeleteOutlined /></template>删除</a-button>
          </template>
        </template>
      </a-table>
    </a-card>

    <AddressDialog v-model="dialogVisible" :edit-data="editData" @success="fetchList" />
  </div>
</template>

<style scoped>
.address-container {
  height: 100%;
  padding: 20px;
}
.address-card {
  height: 100%;
}
.breadcrumb {
  margin-bottom: 16px;
  color: #909399;
  font-size: 13px;
}
.title-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}
.page-title {
  font-size: 16px;
  font-weight: 600;
}
.url-text {
  display: inline-block;
  max-width: 230px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>

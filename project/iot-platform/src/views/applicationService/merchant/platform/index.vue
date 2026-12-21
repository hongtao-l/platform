<template>
  <HmContainer>
    <a-card>
      <a-alert type="info" show-icon class="mb-16">
        <template #title>
          管理平台级商户号资源，用于后续分配给企业的 App 收款。每个支付渠道只允许配置一组平台商户号。
        </template>
      </a-alert>

      <a-button v-hasPermi="'applicationService:merchant:platform:add'" type="primary" class="mb-16" @click="handleCreate"><template #icon><PlusOutlined /></template>创建商户号</a-button>

      <!-- 搜索区 -->
      <a-form layout="inline" class="search-form mb-16 flex-wrap" @submit.prevent>
        <a-form-item>
          <a-input v-model:value="search.merchantName" placeholder="请输入商户名称" allow-clear style="width:200px" />
        </a-form-item>
        <a-form-item>
          <a-select v-model:value="search.paymentChannel" :options="channelOptions" placeholder="请选择支付渠道"
            allow-clear style="width:200px" />
        </a-form-item>
        <a-form-item>
          <a-space size="small">
            <a-button type="primary" @click="handleSearch"><template #icon><SearchOutlined /></template>搜索</a-button>
            <a-button @click="handleReset"><template #icon><ReloadOutlined /></template>重置</a-button>
          </a-space>
        </a-form-item>
      </a-form>

      <a-table :data-source="tableData" :columns="columns" :loading="loading" bordered row-key="id"
        :pagination="tablePagination" :scroll="{ x: 1130 }" @change="handleTableChange">
        <template #bodyCell="{ column, record, index }">
          <template v-if="column.key === 'index'">{{ (page - 1) * pageSize + index + 1 }}</template>
          <template v-else-if="column.key === 'merchantName'">{{ record.merchantName }}</template>
          <template v-else-if="column.key === 'paymentChannel'">{{ channelKV[record.paymentChannel] || record.paymentChannel }}</template>
          <template v-else-if="column.key === 'feeRate'">{{ formatFeeRateDisplay(record.feeRate, record.fixedFeeCny, record.fixedFeeUsd) }}</template>
          <template v-else-if="column.key === 'referencedAppCount'">
            <a-button v-if="record.referencedAppCount > 0" type="link" size="small" class="p-0"
              @click="handleShowRefs(record)"><template #icon><SettingOutlined /></template>{{ record.referencedAppCount }}</a-button>
            <span v-else style="color: #909399">0</span>
          </template>
          <template v-else-if="column.key === 'createdAt'">{{ formatTime(record.createdAt) }}</template>
          <template v-else-if="column.key === 'action'">
            <a-space :size="8">
              <a-button type="link" size="small" class="p-0" @click="handleDetail(record)"><template #icon><EyeOutlined /></template>详细信息</a-button>
              <a-button v-hasPermi="'applicationService:merchant:platform:edit'" type="link" size="small" class="p-0" @click="handleEdit(record)"><template #icon><EditOutlined /></template>编辑</a-button>
              <a-popconfirm title="删除操作不可逆，你还要继续吗？" @confirm="handleDelete(record)">
                <a-button v-hasPermi="'applicationService:merchant:platform:delete'" type="link" size="small" class="p-0" danger><template #icon><DeleteOutlined /></template>删除</a-button>
              </a-popconfirm>
            </a-space>
          </template>
        </template>
      </a-table>
    </a-card>

    <!-- 商户号详情弹窗 -->
    <MerchantDetailDialog v-model:visible="detailVisible" :merchant-id="detailMerchantId" scope="platform" />

    <!-- 创建/编辑商户号抽屉 -->
    <CreateMerchantDrawer
      v-model:visible="drawerVisible"
      :scope="'platform'"
      :merchant-id="editMerchantId"
      @success="fetchData"
    />
  </HmContainer>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { App } from 'antdv-next'
import { PlusOutlined, SearchOutlined, ReloadOutlined, EyeOutlined, EditOutlined, DeleteOutlined, SettingOutlined } from '@antdv-next/icons'
import HmContainer from '@/layouts/hmContainer.vue'
import MerchantDetailDialog from '../components/MerchantDetailDialog.vue'
import CreateMerchantDrawer from '../components/CreateMerchantDrawer.vue'
import { getMerchantPageList, deleteMerchant } from '@/api/app/merchant.js'
import { channelKV } from '../enmu.js'
import { formatFeeRateDisplay } from '@/utils/index.js'
import dayjs from 'dayjs'

const { message } = App.useApp()

const loading = ref(false)
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)
const tableData = ref([])
const detailVisible = ref(false)
const detailMerchantId = ref(0)
const drawerVisible = ref(false)
const editMerchantId = ref('')

const search = ref({
  merchantName: '',
  paymentChannel: undefined
})

const channelOptions = computed(() => {
  return Object.entries(channelKV).map(([value, label]) => ({ label, value: parseInt(value) }))
})

const columns = [
  { key: 'index', title: '序号', width: 70, align: 'center' },
  { key: 'merchantName', title: '商户名称', dataIndex: 'merchantName', width: 150 },
  { key: 'paymentChannel', title: '支付渠道', dataIndex: 'paymentChannel', width: 150, align: 'center' },
  { key: 'feeRate', title: '支付费率', width: 180, align: 'center' },
  { key: 'referencedAppCount', title: '已引用 App 数', width: 130, align: 'center' },
  { key: 'createdAt', title: '创建时间', dataIndex: 'createdAt', width: 180, align: 'center' },
  { key: 'action', title: '操作', width: 230, fixed: 'right', align: 'center' },
]

// a-table 内置分页（skill：pagination 只做配置，翻页走 a-table @change）
const tablePagination = computed(() => ({
  current: page.value,
  pageSize: pageSize.value,
  total: total.value,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50', '100'],
  showTotal: (t) => `共 ${t} 条`,
}))

// 分页/排序变化回调（skill：@change 首参为 pager 对象）
function handleTableChange(pager) {
  if (pager.current !== page.value) page.value = pager.current
  if (pager.pageSize !== pageSize.value) pageSize.value = pager.pageSize
  fetchData()
}

const formatTime = (time) => {
  if (!time) return '-'
  return dayjs(time * 1000).format('YYYY-MM-DD HH:mm:ss')
}

const fetchData = async () => {
  loading.value = true
  try {
    const res = await getMerchantPageList({
      page: page.value,
      pageSize: pageSize.value,
      merchantName: search.value.merchantName || undefined,
      paymentChannel: search.value.paymentChannel || undefined
    })
    if (res.code === 0 && res.data) {
      tableData.value = res.data.list || []
      total.value = res.data.page?.totalCount || 0
    }
  } catch (error) {
    console.error('获取数据失败:', error)
    message.error('获取数据失败')
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  page.value = 1
  fetchData()
}

const handleReset = () => {
  search.value = { merchantName: '', paymentChannel: undefined }
  page.value = 1
  fetchData()
}

const handleCreate = () => {
  editMerchantId.value = ''
  drawerVisible.value = true
}

const handleEdit = (row) => {
  editMerchantId.value = row.id
  drawerVisible.value = true
}

const handleDetail = (row) => {
  detailMerchantId.value = row.id
  detailVisible.value = true
}

const handleShowRefs = (row) => {
  detailMerchantId.value = row.id
  detailVisible.value = true
}

const handleDelete = async (row) => {
  try {
    const res = await deleteMerchant(row.id)
    if (res.code === 0) {
      message.success('删除成功')
      fetchData()
    }
  } catch (error) {
    console.error(error)
  }
}

onMounted(() => {
  fetchData()
})
</script>

<style scoped lang="scss">
.search-form {
  margin-bottom: 16px;
}
</style>

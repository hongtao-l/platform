<template>
  <HmContainer>
    <a-card>
      <a-alert type="info" show-icon class="mb-16">
        <template #title>
          管理本企业的支付商户号配置。
        </template>
      </a-alert>

      <a-button v-hasPermi="'applicationService:merchant:enterprise:add'" type="primary" class="mb-16" @click="handleCreate"><template #icon><PlusOutlined /></template>创建商户号</a-button>

      <!-- 搜索区 -->
      <a-form layout="inline" class="search-form mb-16 flex-wrap" @submit.prevent>
        <a-form-item>
          <a-input v-model:value="search.merchantName" placeholder="请输入商户名称" allow-clear style="width:200px" />
        </a-form-item>
        <a-form-item>
          <a-select v-model:value="search.paymentChannel" :options="channelOptions" placeholder="请选择支付渠道"
            allow-clear style="width:200px" />
        </a-form-item>
        <a-form-item v-if="isPlatform">
          <companySelect v-model="search.companyId" placeholder="可输入企业名称或Id查询" style="width:200px" />
        </a-form-item>
        <a-form-item>
          <a-space size="small">
            <a-button type="primary" @click="handleSearch"><template #icon><SearchOutlined /></template>搜索</a-button>
            <a-button @click="handleReset"><template #icon><ReloadOutlined /></template>重置</a-button>
          </a-space>
        </a-form-item>
      </a-form>

      <a-table :data-source="tableData" :columns="columns" :loading="loading" bordered row-key="id"
        :pagination="tablePagination" :scroll="{ x: 950 }" @change="handleTableChange">
        <template #bodyCell="{ column, record, index }">
          <template v-if="column.key === 'index'">{{ (page - 1) * pageSize + index + 1 }}</template>
          <template v-else-if="column.key === 'merchantName'">{{ record.merchantName }}</template>
          <template v-else-if="column.key === 'paymentChannel'">{{ channelKV[record.paymentChannel] || record.paymentChannel }}</template>
          <template v-else-if="column.key === 'company'">
            <span v-if="record.companyName">{{ record.companyName }}<span style="color:#909399;font-size:12px">（企业ID: {{ record.companyId }}）</span></span>
            <span v-else style="color:#909399">{{ record.companyId }}</span>
          </template>
          <template v-else-if="column.key === 'createdAt'">{{ formatTime(record.createdAt) }}</template>
          <template v-else-if="column.key === 'action'">
            <a-space :size="8">
              <a-button type="link" size="small" class="p-0" @click="handleDetail(record)"><template #icon><EyeOutlined /></template>详细信息</a-button>
              <a-button v-hasPermi="'applicationService:merchant:enterprise:edit'" type="link" size="small" class="p-0" @click="handleEdit(record)"><template #icon><EditOutlined /></template>编辑</a-button>
              <a-popconfirm title="删除操作不可逆，你还要继续吗？" @confirm="handleDelete(record)">
                <a-button v-hasPermi="'applicationService:merchant:enterprise:delete'" type="link" size="small" class="p-0" danger><template #icon><DeleteOutlined /></template>删除</a-button>
              </a-popconfirm>
            </a-space>
          </template>
        </template>
      </a-table>
    </a-card>

    <!-- 商户号详情弹窗 -->
    <MerchantDetailDialog v-model:visible="detailVisible" :merchant-id="detailMerchantId" scope="enterprise" />

    <!-- 创建/编辑商户号抽屉 -->
    <CreateMerchantDrawer
      v-model:visible="drawerVisible"
      scope="enterprise"
      :merchant-id="editMerchantId"
      @success="fetchData"
    />
  </HmContainer>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { App } from 'antdv-next'
import { PlusOutlined, SearchOutlined, ReloadOutlined, EyeOutlined, EditOutlined, DeleteOutlined } from '@antdv-next/icons'
import { useAppStore } from '@/stores/app.js'
import HmContainer from '@/layouts/hmContainer.vue'
import MerchantDetailDialog from '../components/MerchantDetailDialog.vue'
import CreateMerchantDrawer from '../components/CreateMerchantDrawer.vue'
import companySelect from '@/components/select/companySelect.vue'
import { getMerchantPageList, deleteMerchant } from '@/api/app/merchant.js'
import { channelKV } from '../enmu.js'
import dayjs from 'dayjs'

const { message } = App.useApp()

const appStore = useAppStore()
const isPlatform = computed(() => appStore.isPlatform)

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
  paymentChannel: undefined,
  companyId: ''
})

const channelOptions = computed(() => {
  return Object.entries(channelKV).map(([value, label]) => ({ label, value: parseInt(value) }))
})

// 企业端不展示"所属企业"列（本企业商户无跨企业概念，仅平台管理员需要）
const columns = computed(() => {
  const list = [
    { key: 'index', title: '序号', width: 70, align: 'center' },
    { key: 'merchantName', title: '商户名称', dataIndex: 'merchantName', width: 150 },
    { key: 'paymentChannel', title: '支付渠道', dataIndex: 'paymentChannel', width: 150, align: 'center' },
    { key: 'company', title: '所属企业', width: 200 },
    { key: 'createdAt', title: '创建时间', dataIndex: 'createdAt', width: 180, align: 'center' },
    { key: 'action', title: '操作', width: 230, fixed: 'right', align: 'center' },
  ]
  return isPlatform.value ? list : list.filter(col => col.key !== 'company')
})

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
    const params = {
      page: page.value,
      pageSize: pageSize.value,
      merchantName: search.value.merchantName || undefined,
      paymentChannel: search.value.paymentChannel || undefined
    }
    // 平台管理员：不输企业ID时传空字符串，覆盖 API 层默认的 "0"，让后端查全部企业级
    if (!isPlatform.value) {
      params.companyId = appStore.companyId
    } else {
      params.companyId = search.value.companyId || ''
    }

    const res = await getMerchantPageList(params)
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
  search.value = { merchantName: '', paymentChannel: undefined, companyId: '' }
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

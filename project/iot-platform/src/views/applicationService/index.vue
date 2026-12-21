<template>
  <HmContainer>
    <SearchVue v-model="searchForm" @search="searchAPI" />
    <AddApplication v-model="showAddDialog" :editData="editAppData" @success="searchAPI" />
    <a-card class="mt-12">
      <a-button v-hasPermi="'applicationService:manage:add'" type="primary" class="mb-12" @click="openAddDialog"><template #icon><PlusOutlined /></template>创建应用</a-button>

      <a-table :data-source="tableData" :columns="columns" bordered row-key="id" :key="tableKey"
        v-model:expandedRowKeys="expandedRows" :pagination="tablePagination" :scroll="{ x: 1100 }"
        @change="handleTableChange">
        <template #expandedRowRender="{ record }">
          <SubSystemPlatform :appCode="record.appCode" :queryParams="subQueryParams" @refresh="getList()" />
        </template>
        <template #bodyCell="{ column, record }">
          <!-- 应用基本信息 -->
          <template v-if="column.key === 'appInfo'">
            <div class="flex items-center gap-12">
              <a-avatar :size="40" :src="record.logoUrl" shape="square">
                <template #icon><PictureOutlined /></template>
              </a-avatar>
              <div class="flex-1 min-w-0">
                <div class="flex items-center gap-4">
                  <span class="truncate">{{ record.appName }}</span>
                  <EditOutlined class="cursor-pointer color-#409eff flex-shrink-0" @click="openEditApp(record)" />
                </div>
                <!-- 应用编码：灰色小字、单行省略，弱化展示 -->
                <div class="text-gray-400 text-12 mt-2 truncate">code: <span style="font-family: monospace;">{{ record.appCode || '—' }}</span></div>
              </div>
            </div>
          </template>
          <!-- 收款方式 -->
          <template v-else-if="column.key === 'paymentMethod'">
            {{ getPaymentMethodText(record.paymentMethod) }}
          </template>
          <!-- 覆盖平台 -->
          <template v-else-if="column.key === 'platform'">
            <span class="text-primary">{{ record.totalPlatform || 0 }}个端</span>
            <span class="ml-8 text-success">已生效{{ record.validPlatform || 0 }}</span>
          </template>
          <!-- 运营标签 -->
          <template v-else-if="column.key === 'operationTags'">
            <template v-if="record.operationTags && record.operationTags.length">
              <a-tag v-for="(tag, idx) in record.operationTags" :key="idx"
                :color="tag.operationMode === 2 ? 'blue' : tag.operationMode === 1 ? 'default' : ''"
                class="mr-4">
                {{ platformTypeKV[tag.platformType] || '未知' }} · {{ tag.operationMode === 2 ? '平台代运营' : tag.operationMode === 1 ? '企业自运营' : '未设置' }}
              </a-tag>
            </template>
            <span v-else class="text-gray-400">—</span>
          </template>
          <!-- 创建时间 -->
          <template v-else-if="column.key === 'createdAt'">
            {{ formatTime(record.createdAt) }}
          </template>
          <!-- 操作 -->
          <template v-else-if="column.key === 'action'">
            <a-space :size="8">
              <a-button v-hasPermi="'applicationService:manage:add'" type="link" size="small" class="p-0" @click="handleAddPlatform(record)"><template #icon><PlusOutlined /></template>添加平台</a-button>
              <a-button v-hasPermi="'applicationService:manage:download'" type="link" size="small" class="p-0" @click="openDownload(record)"><template #icon><DownloadOutlined /></template>下载配置</a-button>
              <a-button v-if="appStore.isPlatform" type="link" size="small" class="p-0" @click="openAppConfig(record)"><template #icon><SettingOutlined /></template>配置</a-button>
              <a-popconfirm v-if="record.validPlatform <= 0" title="确定要删除该应用吗？" @confirm="onDelete(record)">
                <a-button v-hasPermi="'applicationService:manage:delete'" type="link" size="small" class="p-0" danger><template #icon><DeleteOutlined /></template>删除</a-button>
              </a-popconfirm>
            </a-space>
          </template>
        </template>
      </a-table>
    </a-card>

    <!-- 创建/编辑版本抽屉 -->
    <AddAppVersion v-model="versionDrawerVisible" :appCode="currentApp.appCode" :id="currentApp.id"
      :platformId="editPlatformId" @success="onVersionSuccess" />
    <DownloadPage v-model="downloadVisible" :appName="downloadAppName" :appCode="downloadAppCode" @save="getList" />
  </HmContainer>
</template>

<script setup>
import HmContainer from '@/layouts/hmContainer.vue'
import { App } from 'antdv-next'
import { PlusOutlined, DeleteOutlined, DownloadOutlined, EditOutlined, SettingOutlined, PictureOutlined } from '@antdv-next/icons'
import { useRouter } from 'vue-router'
import SearchVue from './search.vue'
import { ref, computed } from 'vue'
import { getAppPageList, deleteApp } from '@/api/app/index'
import dayjs from 'dayjs'
import { useAppStore } from '@/stores/app.js'
import AddApplication from './components/addApplication.vue'
import AddAppVersion from './addAppVersion.vue'
import SubSystemPlatform from './subSystemPlatform.vue'
import DownloadPage from './components/downloadPage.vue'
import { platformTypeKV } from './merchant/enmu.js'

const { message } = App.useApp()

const router = useRouter()
const appStore = useAppStore()
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)
const tableData = ref([])

const searchForm = ref({
  appName: "",
  packageName: "",
  appId: "",
  companyId: appStore.isPlatform ? undefined : appStore.companyId,
})

const getList = async () => {
  try {
    const res = await getAppPageList({
      page: page.value,
      pageSize: pageSize.value,
      companyId: appStore.isPlatform ? searchForm.value.companyId : appStore.companyId,
      ...lastSearchParams.value,
    })
    if (res.code == 0) {
      let list = res.data.list || []
      // 本地排序：翻页/换页大小后按保存的排序状态重新排序
      if (sortState.value?.order) {
        const { field, order } = sortState.value
        const dir = order === 'ascend' ? 1 : -1
        list = [...list].sort((a, b) => dir * ((a[field] || 0) - (b[field] || 0)))
      }
      tableData.value = list
      total.value = res.data.page?.totalCount || 0
    }
  } catch (error) {
    console.error('获取应用列表失败:', error)
    message.error('获取应用列表失败')
  }
}

const columns = [
  { key: 'appInfo', title: '应用基本信息', width: 240 },
  { key: 'paymentMethod', title: '收款方式', dataIndex: 'paymentMethod', width: 120 },
  { key: 'platform', title: '覆盖平台', width: 160, align: 'center' },
  { key: 'operationTags', title: '运营标签', width: 180, align: 'center' },
  { key: 'createdAt', title: '创建时间', dataIndex: 'createdAt', width: 180, sorter: (a, b) => (a.createdAt || 0) - (b.createdAt || 0) },
  { key: 'action', title: '操作', width: 320, fixed: 'right' },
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

// 排序状态（本地排序：翻页拉取新数据后按同一规则排序）
const sortState = ref(null)

// 分页/排序变化回调（skill：@change 首参为 pager 对象）
function handleTableChange(pager, filters, sorter) {
  if (pager.current !== page.value) page.value = pager.current
  if (pager.pageSize !== pageSize.value) pageSize.value = pager.pageSize
  sortState.value = sorter?.order ? { field: sorter.field, order: sorter.order } : null
  getList()
}

const showAddDialog = ref(false)
const editAppData = ref(null)
const openAddDialog = () => { editAppData.value = null; showAddDialog.value = true }

function openEditApp(row) {
  editAppData.value = row
  showAddDialog.value = true
}

const getPaymentMethodText = (method) => {
  const map = { 1: '企业自收款', 2: '平台代收款' }
  return map[method] || '未知'
}

const formatTime = (time) => {
  return time ? dayjs(time * 1000).format('YYYY-MM-DD HH:mm:ss') : '—'
}

const lastSearchParams = ref({})
const subQueryParams = ref({})

const searchAPI = (form) => {
  lastSearchParams.value = form || {}
  // 展开的子平台表跟随 AppID / 应用包名筛选
  subQueryParams.value = {
    ...(form?.appId ? { appId: form.appId } : {}),
    ...(form?.packageName ? { packageName: form.packageName } : {}),
  }
  page.value = 1
  getList()
}

// 添加平台
const versionDrawerVisible = ref(false)
const editPlatformId = ref('')
const currentApp = ref({ appCode: '', id: '' })
const tableKey = ref(0)
const expandedRows = ref([])

const handleAddPlatform = (row) => {
  currentApp.value = { appCode: row.appCode, id: row.id }
  editPlatformId.value = ''
  versionDrawerVisible.value = true
}

const onVersionSuccess = () => {
  // 记住当前操作的应用行，确保刷新后自动展开
  if (currentApp.value.id && !expandedRows.value.includes(currentApp.value.id)) {
    expandedRows.value.push(currentApp.value.id)
  }
  tableKey.value++
  getList()
}

// 配置
function openAppConfig(row) {
  router.push({
    path: '/applicationService/config',
    query: { appCode: row.appCode }
  })
}

// 下载配置
const downloadVisible = ref(false)
const downloadAppName = ref('')
const downloadAppCode = ref('')

function openDownload(row) {
  downloadAppName.value = row.appName
  downloadAppCode.value = row.appCode
  downloadVisible.value = true
}

// 删除应用
async function onDelete(row) {
  try {
    const res = await deleteApp(row.id)
    if (res.code === 0) {
      message.success('删除成功')
      getList()
    }
  } catch (error) {
    console.error('删除失败:', error)
    message.error('删除失败')
  }
}

getList()
</script>

<style scoped>
.text-primary {
  color: #409eff;
}

.text-success {
  color: #67c23a;
}
</style>

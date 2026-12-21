<template>
  <hmContainer>
    <a-card variant="borderless">
      <a-alert type="info" show-icon class="mb-16"
        message="方案开发用于创建方案产品（PCBA）。方案产品可被多个整机引用，可开放到合作企业或生态方案库。" />

      <div class="toolbar">
        <div class="toolbar__filters">
          <a-input v-model:value="search.productName" placeholder="方案产品名称" allow-clear style="width: 200px"
            @press-enter="handleSearch" />
          <a-input v-model:value="search.productId" placeholder="方案产品ID" allow-clear style="width: 200px"
            @press-enter="handleSearch" />
          <a-select v-model:value="search.productStatus" :options="statusOptions" placeholder="全部状态" allow-clear
            style="width: 140px" />
          <a-button type="primary" @click="handleSearch">
            <template #icon><SearchOutlined /></template>查询
          </a-button>
          <a-button @click="handleReset">
            <template #icon><ReloadOutlined /></template>重置
          </a-button>
        </div>
        <div class="toolbar__actions">
          <a-button v-hasPermi="'product:plan:add'" type="primary" @click="openCreate">
            <template #icon><PlusOutlined /></template>创建方案产品
          </a-button>
        </div>
      </div>

      <a-table :data-source="tableData" :columns="columns" :loading="loading" :scroll="{ x: 1600 }" row-key="productId"
        :pagination="tablePagination" @change="handleTableChange">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'product'">
            <div class="product-name" @click="toDetail(record)">{{ record.productName }}</div>
            <div class="sub-text">{{ record.productId }}</div>
          </template>
          <template v-else-if="column.key === 'productKind'">
            <a-tag color="blue">方案产品</a-tag>
          </template>
          <template v-else-if="column.key === 'productStatus'">
            <div class="status-cell">
              <a-tag :color="statusColor(record.productStatus)">{{ statusText(record.productStatus) }}</a-tag>
              <a-tooltip v-if="record.productStatus === 5" placement="top" :title="`平台驳回原因：${record.auditRemark || '暂无说明'}`">
                <InfoCircleOutlined class="status-cell__tip" />
              </a-tooltip>
            </div>
          </template>
          <template v-else-if="column.key === 'license'">
            <div>赠送：{{ record.freeLicenseCount ?? 0 }}</div>
            <div class="sub-text">采购：{{ record.availableLicenseCount ?? 0 }}</div>
          </template>
          <template v-else-if="column.key === 'createdAt'">
            {{ formatDateTime(record.createdAt) }}
          </template>
          <template v-else-if="column.key === 'action'">
            <a-button v-if="[1, 5].includes(record.productStatus)" type="link" size="small" class="p-0"
              @click="handleDevelop(record)">
              <template #icon><EditOutlined /></template>继续开发
            </a-button>
            <a-button type="link" size="small" class="p-0 ml-8" @click="handleFirmware(record)">
              <template #icon><SettingOutlined /></template>管理固件
            </a-button>
            <a-button type="link" size="small" class="p-0 ml-8" @click="handleOpenSolution(record)">
              <template #icon><SendOutlined /></template>开放方案
            </a-button>
            <a-button v-hasPermi="'product:plan:purchase'" v-if="record.productStatus === 4 && appStore.isCompany" type="link" size="small"
              class="p-0 ml-8" @click="handleBuyAuth(record)">
              <template #icon><ShoppingCartOutlined /></template>购买授权
            </a-button>
            <a-tooltip v-if="record.productStatus === 4 && record.machineCount > 0"
              title="当前产品存在已应用的整机，需联系平台修改产品物模型配置。">
              <span class="inline-block ml-8">
                <a-button type="link" size="small" class="p-0" disabled>
                  <template #icon><RollbackOutlined /></template>返回研发
                </a-button>
              </span>
            </a-tooltip>
            <a-button v-else-if="record.productStatus === 4" type="link" size="small" class="p-0 ml-8"
              @click="handleBackToDevelopment(record)">
              <template #icon><RollbackOutlined /></template>返回研发
            </a-button>
            <a-button v-hasPermi="'product:plan:delete'" type="link" size="small" danger class="p-0 ml-8" :disabled="record.machineCount > 0"
              @click="handleDelete(record)">
              <template #icon><DeleteOutlined /></template>删除
            </a-button>
          </template>
        </template>
      </a-table>
    </a-card>

    <CreateProductDrawer v-model:show="createVisible" :product-kind="1" @success="getList" />
    <BuyAuthDialog v-model:show="showBuyAuthDialog" :product="currentRow" @success="getList" />
  </hmContainer>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import { useRouter } from 'vue-router'
import { App } from 'antdv-next'
import {
  SearchOutlined, ReloadOutlined, PlusOutlined, EditOutlined, SettingOutlined,
  SendOutlined, DeleteOutlined, RollbackOutlined, InfoCircleOutlined, ShoppingCartOutlined,
} from '@antdv-next/icons'
import CreateProductDrawer from '../product/create/index.vue'
import BuyAuthDialog from '../product/myProduct/BuyAuthDialog.vue'
import { getProductList, productDeleteAPI, productBackToDevelopmentAPI } from '@/api/productManage/product.js'
import { formatDateTime } from '@/utils/index.js'
import { useAppStore } from '@/stores/app.js'

const { message, modal } = App.useApp()
const router = useRouter()
const appStore = useAppStore()

const loading = ref(false)
const tableData = ref([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(10)
const createVisible = ref(false)
const showBuyAuthDialog = ref(false)
const currentRow = ref()
const search = reactive({ productName: '', productId: '', productStatus: undefined })

const statusOptions = [
  { value: 1, label: '开发中' },
  { value: 2, label: '可发布' },
  { value: 4, label: '已发布' },
  { value: 5, label: '发布失败' },
]

const columns = [
  { key: 'product', title: '方案产品', width: 240 },
  { key: 'productKind', title: '产品类型', width: 110, align: 'center' },
  { key: 'categoryName', title: '产品类目', dataIndex: 'categoryName', width: 160 },
  { key: 'productStatus', title: '状态', width: 110, align: 'center' },
  { key: 'machineCount', title: '关联整机数', dataIndex: 'machineCount', width: 110, align: 'center' },
  { key: 'license', title: '授权', width: 140 },
  { key: 'createdBy', title: '操作人', dataIndex: 'createdBy', width: 130 },
  { key: 'createdAt', title: '创建时间', width: 180, align: 'center' },
  { key: 'action', title: '操作', width: 540, align: 'center', fixed: 'right' },
]

const tablePagination = computed(() => ({
  current: page.value,
  pageSize: pageSize.value,
  total: total.value,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50'],
  showTotal: (t) => `共${t}条记录`,
}))

function statusText(status) {
  return { 1: '开发中', 2: '可发布', 3: '发布中', 4: '已发布', 5: '发布失败' }[status] || '-'
}
function statusColor(status) {
  return { 1: 'default', 2: 'blue', 3: 'processing', 4: 'green', 5: 'red' }[status] || 'default'
}

async function getList() {
  loading.value = true
  try {
    const res = await getProductList({
      productKind: 1,
      productName: search.productName,
      productId: search.productId,
      productStatus: search.productStatus,
      page: page.value,
      pageSize: pageSize.value,
    })
    if (res?.code === 0) {
      tableData.value = res.data.list || []
      total.value = res.data.page?.totalCount || 0
    }
  } finally {
    loading.value = false
  }
}

function handleSearch() {
  page.value = 1
  getList()
}
function handleReset() {
  search.productName = ''
  search.productId = ''
  search.productStatus = undefined
  page.value = 1
  getList()
}
function handleTableChange(pager) {
  if (pager && (pager.current !== page.value || pager.pageSize !== pageSize.value)) {
    page.value = pager.current
    pageSize.value = pager.pageSize
    getList()
  }
}

function openCreate() {
  createVisible.value = true
}
function toDetail(record) {
  router.push({ path: '/product/info', query: { productId: record.productId } })
}
function handleDevelop(record) {
  router.push(`/product/develop?productId=${record.productId}`)
}
function handleFirmware(record) {
  router.push(`/firmware/version?productId=${record.productId}`)
}
function handleOpenSolution() {
  router.push('/product/my-solutions')
}
function handleBuyAuth(record) {
  currentRow.value = record
  showBuyAuthDialog.value = true
}
function handleBackToDevelopment(record) {
  if (record.machineCount > 0) return
  modal.confirm({
    title: '返回研发',
    content: '返回研发，方案产品将变更为开发中，若方案已开放将会下架处理，需重新提交发布产品。',
    okText: '确认',
    cancelText: '取消',
    onOk: async () => {
      const res = await productBackToDevelopmentAPI(record.productId)
      if (res?.code === 0) {
        message.success('已返回研发')
        getList()
      }
    },
  })
}
function handleDelete(record) {
  if (record.machineCount > 0) {
    message.warning('该方案产品下存在整机，不可删除')
    return
  }
  modal.confirm({
    title: '删除方案产品',
    content: `确认删除「${record.productName}」？`,
    okText: '确定',
    cancelText: '取消',
    okButtonProps: { danger: true },
    onOk: async () => {
      const res = await productDeleteAPI(record.productId)
      if (res?.code === 0) {
        message.success('删除成功')
        getList()
      }
    },
  })
}

getList()
</script>

<style scoped lang="scss">
.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 16px;

  &__filters {
    display: flex;
    align-items: center;
    gap: 12px;
    flex-wrap: wrap;
  }

  &__actions {
    display: flex;
    align-items: center;
    gap: 12px;
  }
}

.product-name {
  font-size: 14px;
  font-weight: 500;
  color: #1890ff;
  cursor: pointer;
}

.sub-text {
  color: #999;
  font-size: 12px;
}

.status-cell {
  display: inline-flex;
  align-items: center;
  gap: 4px;

  &__tip {
    color: #999;
    cursor: pointer;
  }
}

.ml-8 {
  margin-left: 8px;
}

.mb-16 {
  margin-bottom: 16px;
}
</style>

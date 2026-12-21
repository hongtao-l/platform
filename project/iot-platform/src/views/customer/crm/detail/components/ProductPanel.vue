<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import dayjs from 'dayjs'
import { SearchOutlined, ReloadOutlined, SettingOutlined } from '@antdv-next/icons'
import { getProductList, getRefProductCompaniesAPI } from '@/api/productManage/product.js'
import { getIotCategoryList } from '@/api/iot/category'

const props = defineProps({ companyId: String })

const router = useRouter()
const loading = ref(false)
const error = ref(false)
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)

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
  fetchList()
}
const tableData = ref([])

const queryParams = reactive({
  productName: '',
  checkProductName: '1',
  productSourceType: [],
  refCompanyId: '',
  categoryId: '',
  createTime: '',
})

// 创建时间快捷选项（与详情页数据看板口径一致）；「全部」点击后清空时间范围
// （前端不下发 startTime/endTime，后端 listProductsLogic 有值才加时间条件，故等价于不过滤时间）
const createTimePresets = [
  { label: '近7天', value: [dayjs().subtract(7, 'day'), dayjs()] },
  { label: '近30天', value: [dayjs().subtract(30, 'day'), dayjs()] },
  { label: '全部', value: () => null },
]

// 产品类目选项
const categoryOptions = ref([])
const loadCategoryOptions = async () => {
  try {
    const res = await getIotCategoryList()
    if (res.code === 0) categoryOptions.value = res.data || []
  } catch { /* 静默失败 */ }
}

// 开发方式级联（引用产品二级：来源企业）
const refCompanyOptions = ref([])
const productSourceOptions = ref([
  { label: '自研', value: 1 },
  { label: '方案派生', value: 2, children: [] },
  { label: '引用产品', value: 3, children: refCompanyOptions },
])

async function loadRefCompanies() {
  try {
    const res = await getRefProductCompaniesAPI()
    if (res.code === 0) {
      refCompanyOptions.value = (res.data?.list || []).map(c => ({
        label: `${c.companyName}（${c.companyId}）`,
        value: c.companyId,
      }))
    }
  } catch { /* 静默失败 */ }
}

function onProductSourceChange(val) {
  queryParams.refCompanyId = val && val.length === 2 ? val[1] : ''
}

// 构建请求参数
const buildParams = () => {
  const params = {
    page: page.value,
    pageSize: pageSize.value,
    companyId: props.companyId,
    productStatus: 4, // 固定已发布
  }
  if (queryParams.checkProductName === '2') {
    params.productId = queryParams.productName
  } else if (queryParams.productName) {
    params.productName = queryParams.productName
  }
  if (queryParams.productSourceType?.length > 0) {
    params.productSourceType = [queryParams.productSourceType[0]]
  }
  if (queryParams.refCompanyId) params.refCompanyId = queryParams.refCompanyId
  if (queryParams.categoryId) params.categoryId = queryParams.categoryId
  if (queryParams.createTime && queryParams.createTime.length === 2) {
    params.startTime = parseInt(`${queryParams.createTime[0]}`)
    params.endTime = parseInt(`${queryParams.createTime[1]}`)
  }
  return params
}

async function fetchList() {
  loading.value = true; error.value = false
  try {
    const res = await getProductList(buildParams())
    if (res.code === 0) {
      tableData.value = res.data.list || []
      total.value = res.data.page?.totalCount || 0
    }
  } catch { error.value = true } finally { loading.value = false }
}

function onSearch() { page.value = 1; fetchList() }

function onReset() {
  Object.assign(queryParams, {
    productName: '', checkProductName: '1', productSourceType: [], refCompanyId: '', categoryId: '', createTime: '',
  })
  onSearch()
}

// 跳产品详情
function toProductDetail(row) {
  router.push({ path: '/product/info', query: { productId: row.productId } })
}

// 管理产品（复用产品审核-管理产品页）
function manageProduct(row) {
  router.push({ path: '/product/audit/detail', query: { productId: row.productId } })
}

const productStatusMap = { 1: '开发中', 3: '发布中', 4: '已发布', 5: '发布失败' }

const columns = [
  { title: '产品信息', key: 'product', width: 200 },
  { title: '产品类目', key: 'categoryName', width: 110 },
  { title: '开发方式', key: 'sourceType', width: 110 },
  { title: '产品状态', key: 'status', width: 100 },
  { title: '固件数量', key: 'firmwareCount', width: 90 },
  { title: '授权单价（元/个）', key: 'licensePrice', width: 130 },
  { title: '赠送授权', key: 'giftLicense', width: 130 },
  { title: '采购生产授权', key: 'availableLicenseCount', width: 110 },
  { title: '创建时间', key: 'createdAt', width: 160 },
  { title: '操作', key: 'action', width: 100, fixed: 'right' },
]

function fmtLicensePrice(p) { return (p / 100).toFixed(2) }

onMounted(() => {
  loadCategoryOptions()
  loadRefCompanies()
  fetchList()
})
</script>

<template>
  <div class="product-panel">
    <!-- 查询区 -->
    <a-form :label-col="{ flex: '80px' }" label-align="right" class="mb-16" layout="inline">
      <a-form-item>
        <a-space-compact style="width:350px">
          <a-select v-model:value="queryParams.checkProductName" style="width:100px"
            :options="[{ value: '1', label: '产品名称' }, { value: '2', label: '产品Id' }]" />
          <a-input v-model:value="queryParams.productName" allow-clear style="flex:1"
            :placeholder="queryParams.checkProductName === '2' ? '请输入产品ID' : '请输入产品名称'" />
        </a-space-compact>
      </a-form-item>
      <a-form-item>
        <a-cascader v-model:value="queryParams.productSourceType" :options="productSourceOptions" placeholder="开发方式"
          allow-clear style="width: 250px;" @change="onProductSourceChange" />
      </a-form-item>
      <a-form-item>
        <a-select v-model:value="queryParams.categoryId" placeholder="请选择产品类目" allow-clear style="width: 200px;"
          :options="categoryOptions.map(item => ({ value: item.id, label: item.name }))" />
      </a-form-item>
      <a-form-item>
        <a-range-picker :placeholder="['创建开始时间', '创建结束时间']" v-model:value="queryParams.createTime" value-format="X" format="YYYY-MM-DD"
          :presets="createTimePresets" style="width: 340px;" />
      </a-form-item>
      <a-form-item>
        <a-button type="primary" @click="onSearch"><template #icon><SearchOutlined /></template>搜索</a-button>
        <a-button class="ml-8" @click="onReset"><template #icon><ReloadOutlined /></template>重置</a-button>
      </a-form-item>
    </a-form>

    <!-- 统计 -->
    <div class="stat-bar mb-16">
      <span>产品总数：<b>{{ total }}</b></span>
    </div>

    <!-- 列表 -->
    <div>
      <a-alert v-if="error" type="error" class="mb-12">
        <template #title>
          <span>数据加载失败</span>
          <a-button type="link" size="small" class="p-0 ml-8" @click="fetchList"><template #icon><ReloadOutlined /></template>重试</a-button>
        </template>
      </a-alert>
      <a-table v-else :data-source="tableData" :columns="columns" :loading="loading" :scroll="{ x: 1250 }" row-key="productId" bordered size="middle"
        :pagination="tablePagination" @change="handleTableChange">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'product'">
            <div class="product-info">
              <div class="product-name" @click="toProductDetail(record)">{{ record.productName }}</div>
              <div class="product-id">{{ record.productId || '-' }}</div>
            </div>
          </template>
          <template v-else-if="column.key === 'categoryName'">{{ record.categoryName || '-' }}</template>
          <template v-else-if="column.key === 'sourceType'">
            <a-tag v-if="record.productSourceType === 1" color="green">自研</a-tag>
            <a-tooltip v-else-if="record.productSourceType === 2" placement="top">
              <template #title>
                <div>方案产品：{{ record.sourceProductName || '—' }}</div>
                <div>方案ID：{{ record.sourceProductId || '—' }}</div>
                <div>方案商：{{ record.sourceCompanyName || '—' }}</div>
              </template>
              <a-tag color="blue">方案派生</a-tag>
            </a-tooltip>
            <a-tag v-else-if="record.productSourceType === 3" color="gold">引用产品</a-tag>
            <span v-else>-</span>
          </template>
          <template v-else-if="column.key === 'status'">
            <a-tag color="green">{{ productStatusMap[record.productStatus] || '-' }}</a-tag>
          </template>
          <template v-else-if="column.key === 'firmwareCount'">{{ record.firmwareCount ?? '-' }}</template>
          <template v-else-if="column.key === 'licensePrice'">{{ fmtLicensePrice(record.licensePrice) }}</template>
          <template v-else-if="column.key === 'giftLicense'">
            <div>测试：{{ record.testLicenseCount ?? 0 }}个</div>
            <div>生产：{{ record.freeLicenseCount ?? 0 }}个</div>
          </template>
          <template v-else-if="column.key === 'availableLicenseCount'">{{ record.availableLicenseCount ?? 0 }}</template>
          <template v-else-if="column.key === 'createdAt'">{{ dayjs.unix(record.createdAt).format('YYYY-MM-DD HH:mm:ss') }}</template>
          <template v-else-if="column.key === 'action'">
            <a-button type="link" size="small" class="p-0" @click="manageProduct(record)"><template #icon><SettingOutlined /></template>管理产品</a-button>
          </template>
        </template>
        <template #emptyText><a-empty description="该企业暂无已发布产品" /></template>
      </a-table>
    </div>
  </div>
</template>

<style scoped>
.stat-bar {
  display: flex;
  align-items: center;
  font-size: 14px;
  color: #606266;
}
.stat-bar b { font-size: 18px; color: #303133; margin: 0 2px; }
.product-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.product-name {
  font-size: 14px;
  font-weight: 500;
  color: #1677ff;
  cursor: pointer;
}
.product-id {
  font-size: 12px;
  color: #909399;
}
</style>

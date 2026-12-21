<template>
  <hmContainer>
    <a-card variant="borderless">
      <a-form :model="queryParams" class="search-form">
        <!-- 第1行 -->
        <a-row :gutter="12">
          <a-col :span="6">
            <a-form-item>
              <a-input v-model:value="queryParams.orderId" placeholder="请输入订单编号" allow-clear class="w-full" />
            </a-form-item>
          </a-col>
          <a-col :span="6">
            <a-form-item>
              <a-select placeholder="请选择订单类型" v-model:value="queryParams.exceptionOrder" class="w-full"
                :options="[{ label: '正常订单', value: '0' }, { label: '异常订单', value: '1' }]" />
            </a-form-item>
          </a-col>
          <a-col :span="6">
            <a-form-item>
              <a-select placeholder="请选择订单状态" v-model:value="queryParams.payState" allow-clear class="w-full" :options="payStateList" />
            </a-form-item>
          </a-col>
          <a-col :span="6">
            <a-form-item>
              <a-input v-model:value="queryParams.payAccount" placeholder="请输入用户ID" allow-clear class="w-full" />
            </a-form-item>
          </a-col>
        </a-row>

        <!-- 第2行 -->
        <a-row :gutter="12">
          <a-col :span="6">
            <a-form-item>
              <a-input v-model:value="queryParams.payOrderId" placeholder="请输入支付单号" allow-clear class="w-full" />
            </a-form-item>
          </a-col>
          <a-col :span="6">
            <a-form-item>
              <a-select placeholder="请选择查询周期" v-model:value="queryParams.searchTime" allow-clear class="w-full"
                :options="[{ label: '昨天', value: '1' }, { label: '过去7天', value: '7' }, { label: '过去14天', value: '14' }]" />
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item>
              <a-select placeholder="请选择支付时间" v-model:value="queryParams.payTimeUTC" class="shrink-0" style="width: 160px"
                :options="[{ label: '支付时间(UTC)', value: 0 }, { label: '支付时间(UTC +8:00)', value: 8 }]" />
              <a-range-picker v-model:value="payTime" format="YYYY-MM-DD" separator="-"
                :placeholder="['支付开始时间', '支付结束时间']" class="ml-8" style="flex: 1; min-width: 0" :disabled-date="disabledDate" />
            </a-form-item>
          </a-col>
        </a-row>

        <!-- 第3行 -->
        <a-row :gutter="12">
          <a-col :span="12">
            <a-form-item>
              <a-space-compact>
                <a-select v-model:value="queryParams.productSelectType" class="shrink-0" style="width: 110px"
                  @change="queryParams.productSelectValue = null"
                  :options="[{ label: '整机产品', value: 1 }, { label: '产品ID', value: 2 }]" />
                <a-input v-if="queryParams.productSelectType === 2" v-model:value="queryParams.productSelectValue"
                  placeholder="请输入产品ID" class="ml-8" style="flex: 1; min-width: 0" allow-clear />
                <a-select v-else v-model:value="queryParams.productSelectValue" placeholder="请选择整机产品" show-search
                  allow-clear style="flex: 1; min-width: 0" :options="productList" :option-filter-prop="['label', 'value']" />
              </a-space-compact>
            </a-form-item>
          </a-col>
        </a-row>
      </a-form>

      <a-collapse accordion v-model:active-key="activeNames" :bordered="false">
        <a-collapse-panel key="1">
          <template #header>
            <div class="text">
              {{ activeNames.includes('1') ? '收起' : '展开' }}
              <UpOutlined v-if="activeNames.includes('1')" />
              <DownOutlined v-else />
            </div>
          </template>
          <div class="form-item-tit">支付信息</div>
          <a-form :model="queryParams" layout="inline" class="advanced-form">
            <!-- 支付信息：title 整行，3 列 -->
            <a-row :gutter="12">
              <a-col :span="8">
                <a-form-item>
                  <a-select placeholder="请选择支付通道" v-model:value="queryParams.payType" mode="multiple" :max-tag-count="1" show-search
                    allow-clear class="w-full" :options="platformList" :option-filter-prop="['label', 'value']" />
                </a-form-item>
              </a-col>
              <a-col :span="8">
                <a-form-item>
                  <a-select placeholder="请选择支付币种" v-model:value="queryParams.currencyType" mode="multiple" :max-tag-count="1" allow-clear
                    class="w-full" :options="currencyTypeList" />
                </a-form-item>
              </a-col>
              <a-col :span="8">
                <a-form-item>
                  <a-space-compact block>
                    <a-input v-model:value="queryParams.payAmountMin" placeholder="最低金额" allow-clear style="width: 45%"
                      @input="validateNumber('payAmountMin')" />
                    <a-input v-model:value="queryParams.payAmountMax" placeholder="最高金额" allow-clear style="width: 45%"
                      @input="validateNumber('payAmountMax')" />
                  </a-space-compact>
                </a-form-item>
              </a-col>
              <a-col :span="8">
                <a-form-item>
                  <a-select placeholder="请选择所属应用" v-model:value="queryParams.appId" mode="multiple" :max-tag-count="1" show-search allow-clear
                    class="w-full" :options="AppList" :option-filter-prop="['label', 'value']" />
                </a-form-item>
              </a-col>
            </a-row>

            <!-- 商品信息：title 整行，3 列 -->
            <a-row :gutter="12">
              <a-col :span="24">
                <div class="form-item-tit">商品信息</div>
              </a-col>
              <a-col :span="8">
                <a-form-item>
                  <a-input v-model:value="queryParams.packageId" placeholder="请输入套餐ID" allow-clear class="w-full" />
                </a-form-item>
              </a-col>
              <a-col :span="8">
                <a-form-item>
                  <a-input v-model:value="queryParams.packageName" placeholder="请输入套餐名称" allow-clear class="w-full" />
                </a-form-item>
              </a-col>
              <a-col :span="8">
                <a-form-item>
                  <a-select placeholder="请选择应用方向" v-model:value="queryParams.orientationType" allow-clear class="w-full"
                    :options="[{ label: '用户', value: 'USER' }, { label: '设备', value: 'DEVICE' }, { label: '用户&设备', value: 'USERDEVICE' }]" />
                </a-form-item>
              </a-col>
              <a-col :span="8">
                <a-form-item>
                  <a-select placeholder="请选择是否订阅" v-model:value="queryParams.subscription" allow-clear class="w-full"
                    :options="[{ label: '否', value: '0' }, { label: '是', value: '1' }]" />
                </a-form-item>
              </a-col>
              <a-col :span="8">
                <a-form-item>
                  <a-select placeholder="请选择是否首次订阅" v-model:value="queryParams.deviceFirstOrder" allow-clear class="w-full"
                    :options="[{ label: '否', value: '0' }, { label: '是', value: '1' }]" />
                </a-form-item>
              </a-col>
              <a-col :span="8">
                <a-form-item>
                  <a-select placeholder="请选择是否试用" v-model:value="queryParams.trial" allow-clear class="w-full"
                    :options="[{ label: '否', value: '0' }, { label: '是', value: '1' }]" />
                </a-form-item>
              </a-col>
              <a-col :span="8">
                <a-form-item>
                  <a-select placeholder="请选择是否关联试用" v-model:value="queryParams.linktrial" allow-clear class="w-full"
                    :options="[{ label: '否', value: '0' }, { label: '是', value: '1' }]" />
                </a-form-item>
              </a-col>
              <a-col :span="8">
                <a-form-item>
                  <a-input v-model:value="queryParams.licence" placeholder="请输入License" allow-clear class="w-full" />
                </a-form-item>
              </a-col>
              <a-col :span="8">
                <a-form-item>
                  <a-input v-model:value="queryParams.did" placeholder="请输入设备DID" allow-clear class="w-full" />
                </a-form-item>
              </a-col>
            </a-row>

            <!-- 时间信息：title 整行，2 列 -->
            <div class="form-item-tit">时间信息</div>
            <a-row :gutter="12">
              <a-col :span="12">
                <a-form-item>
                  <a-space-compact>
                    <a-select v-model:value="queryParams.createTimeUTC" style="width: 160px"
                      :options="[{ label: '创建时间(UTC)', value: 0 }, { label: '创建时间(UTC +8:00)', value: 8 }]" />
                    <a-range-picker v-model:value="createTime" format="YYYY-MM-DD" separator="-"
                      :placeholder="['创建开始时间', '创建结束时间']" style="width: 240px"
                      :disabled-date="disabledDate" />
                  </a-space-compact>
                </a-form-item>
              </a-col>
              <a-col :span="12">
                <a-form-item>
                  <a-space-compact>
                    <a-select v-model:value="queryParams.thirdPayTimeUTC" style="width: 160px"
                      :options="[{ label: '三方支付时间(UTC)', value: 0 }, { label: '三方支付时间(UTC +8:00)', value: 8 }]" />
                    <a-range-picker v-model:value="thirdPayTime" format="YYYY-MM-DD" separator="-"
                      :placeholder="['三方支付开始时间', '三方支付结束时间']" style="width: 240px"
                      :disabled-date="disabledDate" />
                  </a-space-compact>
                </a-form-item>
              </a-col>
              <a-col :span="12">
                <a-form-item>
                  <a-space-compact>
                    <a-select v-model:value="queryParams.refundTimeUTC" style="width: 160px"
                      :options="[{ label: '退款时间(UTC)', value: 0 }, { label: '退款时间(UTC +8:00)', value: 8 }]" />
                    <a-range-picker v-model:value="refundTime" format="YYYY-MM-DD" separator="-"
                      :placeholder="['退款开始时间', '退款结束时间']" style="width: 240px"
                      :disabled-date="disabledDate" />
                  </a-space-compact>
                </a-form-item>
              </a-col>
            </a-row>
          </a-form>
        </a-collapse-panel>
      </a-collapse>

      <a-form layout="inline" class="export-form">
        <a-form-item>
          <a-button type="primary" @click="handleQuery"><template #icon>
              <SearchOutlined />
            </template>查询</a-button>
          <a-button @click="resetQuery"><template #icon>
              <ReloadOutlined />
            </template>重置</a-button>
        </a-form-item>
        <a-form-item>
          <a-button v-hasPermi="'order:old:services:export'" type="primary" @click="exportData"><template #icon>
              <DownloadOutlined />
            </template>导出</a-button>
        </a-form-item>
      </a-form>

      <div class="flex items-center justify-end mr-20 mb-20">
        <!-- RightToolbar 需要你在新项目中自行适配 -->
        <!-- <RightToolbar :columns="columns" /> -->
      </div>

      <!-- 统计表 -->
      <a-table :data-source="tableDataSum" :columns="sumColumns" :loading="loadingTableSum" bordered row-key="__sum"
        :pagination="false" :scroll="{ x: 1200 }" class="mb-14" />

      <!-- 数据表 -->
      <a-table v-if="columns.length > 0" :data-source="tableData" :columns="tableColumns" :loading="loading" bordered
        row-key="orderId" :scroll="{ x: 3800 }" :pagination="tablePagination" @change="handleTableChange">
        <template #bodyCell="{ column, record, index }">
          <template v-if="column.key === 'index'">
            {{ (queryParams.pageNum - 1) * queryParams.pageSize + index + 1 }}
          </template>
          <template v-else-if="column.key === 22">
            {{ record.deviceFirstOrder === 1 ? '是' : '否' }}
          </template>
          <template v-else-if="column.key === 'action'">
            <a-space :size="8">
              <a-button type="link" size="small" class="p-0" @click="more(record)"><template #icon>
                  <EyeOutlined />
                </template>详细信息</a-button>
              <a-button v-hasPermi="'order:old:services:refund'" type="link" size="small" class="p-0" v-if="record.payState === 'SUCCESS'"
                @click="refundOrder(record)"><template #icon>
                  <RollbackOutlined />
                </template>订单退款</a-button>
            </a-space>
          </template>
        </template>
      </a-table>

      <!-- 详情子页面 -->
      <OrderDetail v-model="detailVisible" :row="currentRow" />

      <!-- 退款弹窗 -->
      <a-modal v-model:open="dialogVisible" title="订单退款" width="30%" :mask="{ closable: false }" destroy-on-hidden>
        <div>
          <p>所属应用：{{ info.appName }}</p>
          <p>AppID：{{ info.appId }}</p>
          <p>支付币种：{{ info.currencyType === 'CNY' ? '人民币' : '美元' }}</p>
          <p>支付金额：{{ info.payAmount }}</p>
          <p>服务时长（天）：{{ info.days }}</p>
          <p>已使用（天）：{{ info.usedDays }}</p>
          <p>退款金额：系统计算 {{ info.tip }} 元</p>
          <p>
            退款提醒：该订单服务时长为{{ info.days }}天，套餐底价为{{ info.lowestPrice }}元，单月底价为{{ info.lowestMonthPrice }}
            元。已生效{{ info.effectMonth }}个月（不足一个月按一个月收取底价）
            确认退款鹤梦平台将退回企业已扣除的套餐底价【{{ info.lowestPrice }} - {{ info.lowestMonthPrice }} * {{
              info.effectMonth }}】= {{ info.refundPrice }}元。
          </p>
        </div>
        <template #footer>
          <a-button @click="dialogVisible = false"><template #icon>
              <CloseOutlined />
            </template>取 消</a-button>
          <a-button type="primary" :loading="refundLoading" @click="submitRefund"><template #icon>
              <CheckOutlined />
            </template>确认订单退款</a-button>
        </template>
      </a-modal>
    </a-card>
  </hmContainer>
</template>

<script setup>
import { ref, reactive, watch, onMounted, computed } from 'vue'
import { App } from 'antdv-next'
import {
  UpOutlined, DownOutlined, SearchOutlined, ReloadOutlined,
  DownloadOutlined, EyeOutlined, RollbackOutlined, CloseOutlined, CheckOutlined,
} from '@antdv-next/icons'
import dayjs from 'dayjs'
import OrderDetail from './detail.vue'
import {
  getBenefitsList,
  selectStatusMenu,
  refund as refundApi,
  refundInfo,
  getMenu,
  selectAppMenu,
  selectPlatformMenu,
  getBenefitsSetting,
  getBenefitsSettingUpdate,
  getProductList as getProductListApi,
  getAppOrderListSum,
  exportBenefitsData,
} from '../api/financialform'
import { saveAs } from '@/utils/download'

const { message } = App.useApp()

// ---- 页面切换 ----
const key = ref(0)
const detailVisible = ref(false)
const currentRow = ref({})

// ---- 折叠面板 ----
const activeNames = ref([])

// ---- 日期范围 ----
const createTime = ref([])
const payTime = ref([])
const thirdPayTime = ref([])
const refundTime = ref([])

// ---- 查询参数 ----
const defaultParams = () => ({
  createTimeUTC: 0,
  payTimeUTC: 0,
  thirdPayTimeUTC: 0,
  refundTimeUTC: 0,
  pageNum: 1,
  pageSize: 10,
  productSelectType: 1,
  productSelectValue: '',
  exceptionOrder: '0',
  searchTime: '',
  deviceFirstOrder: '',
})
const queryParams = reactive(defaultParams())

const relType = 'BENEFITS_PACKAGE_ORDER'

// ---- 下拉数据 ----
const payStateList = ref([])
const AppList = ref([])
const currencyTypeList = ref([])
const platformList = ref([])
const productList = ref([])

// ---- 表格 ----
const loading = ref(false)
const total = ref(0)
const tableData = ref([])
const columns = ref([])
const settingId = ref('')

// ---- 统计表 ----
const loadingTableSum = ref(true)
const tableDataSum = ref([{
  orderCNY: 0, orderUSD: 0, orderHKD: 0, orderCount: 0,
  shareCNY: 0, shareUSD: 0, shareHKD: 0,
  refundCount: 0, payCount: 0,
  refundCNY: 0, refundUSD: 0, refundHKD: 0,
}])

// ---- 退款 ----
const dialogVisible = ref(false)
const info = ref({})
const refundLoading = ref(false)

// ---- 统计表列 ----
const sumColumns = [
  {
    title: '订单金额',
    children: [
      { title: '人民币', key: 'orderCNY', dataIndex: 'orderCNY', align: 'center' },
      { title: '美元', key: 'orderUSD', dataIndex: 'orderUSD', align: 'center' },
      { title: '港币', key: 'orderHKD', dataIndex: 'orderHKD', align: 'center' },
    ],
  },
  { title: '订单笔数', key: 'orderCount', dataIndex: 'orderCount', align: 'center' },
  {
    title: '已获得的订单分成金额',
    children: [
      { title: '人民币', key: 'shareCNY', dataIndex: 'shareCNY', align: 'center' },
      { title: '美元', key: 'shareUSD', dataIndex: 'shareUSD', align: 'center' },
      { title: '港币', key: 'shareHKD', dataIndex: 'shareHKD', align: 'center' },
    ],
  },
  { title: '已退款笔数', key: 'refundCount', dataIndex: 'refundCount', align: 'center' },
  { title: '已支付笔数', key: 'payCount', dataIndex: 'payCount', align: 'center' },
  {
    title: '退款金额',
    children: [
      { title: '人民币', key: 'refundCNY', dataIndex: 'refundCNY', align: 'center' },
      { title: '美元', key: 'refundUSD', dataIndex: 'refundUSD', align: 'center' },
      { title: '港币', key: 'refundHKD', dataIndex: 'refundHKD', align: 'center' },
    ],
  },
]

// ---- 数据表列（按显隐设置动态过滤）----
const tableColumns = computed(() => {
  const settingMap = Object.fromEntries(columns.value.map(c => [c.key, c]))
  const cols = [
    { title: '序号', key: 'index', width: 80, fixed: 'left', align: 'center' },
    { key: 0, dataIndex: 'orderId', title: '订单编号', width: 220, fixed: 'left', ellipsis: true },
    { key: 1, dataIndex: 'serviceType', title: '购买服务', width: 120 },
    { key: 2, dataIndex: 'packageName', title: '套餐名称', width: 160 },
    { key: 3, dataIndex: 'packageId', title: '套餐ID', width: 120 },
    { key: 4, dataIndex: 'packageTemplateId', title: '套餐模板ID', width: 120 },
    { key: 5, dataIndex: 'payAccount', title: '用户ID', width: 160, ellipsis: true },
    { key: 6, dataIndex: 'orientationType', title: '应用方向', width: 120 },
    { key: 7, dataIndex: 'licence', title: 'License', width: 200 },
    { key: 8, dataIndex: 'did', title: '设备DID', width: 200 },
    { key: 9, dataIndex: 'appName', title: '所属应用', width: 200 },
    { key: 10, dataIndex: 'appId', title: 'APPID', width: 200 },
    { key: 11, dataIndex: 'orderPrice', title: '订单金额', width: 120 },
    { key: 12, dataIndex: 'currencyType', title: '支付币种', width: 120, ellipsis: true },
    { key: 13, dataIndex: 'payAmount', title: '支付金额', width: 120, ellipsis: true },
    { key: 14, dataIndex: 'payStateLabel', title: '订单状态', width: 120, ellipsis: true },
    { key: 15, dataIndex: 'payOrderId', title: '支付单号', width: 200 },
    { key: 16, dataIndex: 'payTime', title: '支付时间', width: 160, ellipsis: true },
    { key: 17, dataIndex: 'directIncomePlatformName', title: '支付通道', width: 140, ellipsis: true },
    { key: 18, dataIndex: 'refundTime', title: '退款时间', width: 160, ellipsis: true },
    { key: 19, dataIndex: 'createTime', title: '创建时间', width: 160, ellipsis: true },
    { key: 20, dataIndex: 'productName', title: '整机产品', width: 160, ellipsis: true },
    { key: 21, dataIndex: 'productId', title: '产品ID', width: 160, ellipsis: true },
    { key: 22, title: '是否首次订阅', width: 120 },
    { title: '操作', key: 'action', width: 200, fixed: 'right', align: 'center' },
  ]
  const fixedCols = cols.filter(c => c.key === 'index' || c.key === 'action')
  const dynamicCols = cols
    .filter(c => c.key !== 'index' && c.key !== 'action' && settingMap[c.key] && settingMap[c.key].visible !== false)
    .sort((a, b) => a.key - b.key)
  return [...fixedCols, ...dynamicCols]
})

// 内置分页（后端分页）
const tablePagination = computed(() => ({
  current: queryParams.pageNum,
  pageSize: queryParams.pageSize,
  total: total.value,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50', '100'],
  showTotal: (t) => `共 ${t} 条`,
}))

function handleTableChange(pager) {
  queryParams.pageNum = pager.current
  queryParams.pageSize = pager.pageSize
  getList()
}

// ============================================================
// 方法
// ============================================================

function validateNumber(formName) {
  const regex = /^\d{1,6}(\.\d{0,2})?$/
  if (!regex.test(queryParams[formName])) {
    queryParams[formName] = queryParams[formName].replace(/[^\d.]/g, '')
    const parts = queryParams[formName].split('.')
    if (parts.length > 1) {
      queryParams[formName] = `${parts[0]}.${parts[1].slice(0, 2)}`
    }
  }
}

function convertArrayParam(arr) {
  return arr && arr.length > 0 ? arr.join(',') : ''
}

function setDateRange(propertyName, params, dateRef) {
  const dateRange = dateRef.value
  if (Array.isArray(dateRange) && dateRange.length === 2) {
    // a-range-picker 绑定 dayjs 对象，提交时统一格式化为 YYYY-MM-DD
    params[`${propertyName}Min`] = dayjs(dateRange[0]).format('YYYY-MM-DD')
    params[`${propertyName}Max`] = dayjs(dateRange[1]).format('YYYY-MM-DD')
  } else {
    params[`${propertyName}Min`] = ''
    params[`${propertyName}Max`] = ''
  }
}

function setSearchTime(params) {
  if (!params.searchTime) return { beginTime: '', endTime: '' }
  const beginTime = dayjs().subtract(parseInt(params.searchTime), 'day').format('YYYY-MM-DD')
  const endTime = dayjs().subtract(1, 'day').format('YYYY-MM-DD')
  return { beginTime, endTime }
}

function buildParams() {
  const params = JSON.parse(JSON.stringify(queryParams))
  params.payType = convertArrayParam(params.payType)
  params.currencyType = convertArrayParam(params.currencyType)
  params.appId = convertArrayParam(params.appId)
  const { beginTime, endTime } = setSearchTime(params)
  params.searchTime = undefined
  params.beginTime = beginTime
  params.endTime = endTime
  setDateRange('createTime', params, createTime)
  setDateRange('thirdPayTime', params, thirdPayTime)
  setDateRange('payTime', params, payTime)
  setDateRange('refundTime', params, refundTime)
  if (!params.exceptionOrder) params.exceptionOrder = '0'
  return params
}

async function fetchOrderListSum(params) {
  try {
    loadingTableSum.value = true
    const res = await getAppOrderListSum(params)
    if (res.data) tableDataSum.value = [res.data]
  } catch (e) {
    console.log(e, '查询订单统计失败')
  } finally {
    loadingTableSum.value = false
  }
}

async function getList() {
  loading.value = true
  const params = buildParams()
  fetchOrderListSum(params)
  try {
    const res = await getBenefitsList(params)
    tableData.value = res.rows || []
    total.value = res.total
  } catch {
    // ignore
  } finally {
    loading.value = false
  }
}

function handleQuery() {
  queryParams.pageNum = 1
  getList()
}

function resetQuery() {
  createTime.value = []
  payTime.value = []
  refundTime.value = []
  thirdPayTime.value = []
  Object.assign(queryParams, defaultParams())
  getList()
}

function more(row) {
  currentRow.value = row
  detailVisible.value = true
}

function closeDetail() {
  detailVisible.value = false
  getList()
}

// ---- 退款 ----
async function refundOrder(row) {
  currentRow.value = row
  if (row.appType === 0) return message.error('订单信息错误')
  const res = await refundInfo({ formId: row.formId })
  info.value = res.data
  dialogVisible.value = true
}

async function submitRefund() {
  refundLoading.value = true
  try {
    await refundApi({ formId: currentRow.value.formId, price: info.value.payAmount })
    message.success('成功')
    dialogVisible.value = false
    getList()
  } catch (e) {
    message.error(String(e))
  } finally {
    refundLoading.value = false
  }
}

// ---- 导出 ----
async function exportData() {
  const params = buildParams()
  try {
    const blob = await exportBenefitsData(params)
    saveAs(blob, `增值服务订单_${dayjs().format('YYYY-MM-DD')}.xlsx`)
  } catch (e) {
    message.error('导出失败，请稍后重试')
    console.error(e)
  }
}

// ---- 下拉菜单 ----
async function getAuthMenu() {
  const res = await selectStatusMenu()
  payStateList.value = res.data
}

async function getMenuList() {
  const [appRes, currRes, platRes] = await Promise.all([
    selectAppMenu({ relType }),
    getMenu({ relType }),
    selectPlatformMenu({ relType }),
  ])
  AppList.value = appRes.data
  currencyTypeList.value = currRes.data
  platformList.value = platRes.data
}

async function fetchProductList() {
  const res = await getProductListApi()
  if (res.code === 200) productList.value = res.data
}

// ---- 列配置 ----
const defaultColumns = () => [
  { key: 0, label: '订单编号', visible: true, disabled: true },
  { key: 1, label: '购买服务', visible: true },
  { key: 2, label: '套餐名称', visible: true },
  { key: 3, label: '套餐ID', visible: true },
  { key: 4, label: '套餐模板ID', visible: true },
  { key: 5, label: '用户ID', visible: true },
  { key: 6, label: '应用方向', visible: true },
  { key: 7, label: 'License', visible: true },
  { key: 8, label: '设备DID', visible: true },
  { key: 9, label: '所属应用', visible: true },
  { key: 10, label: 'APPID', visible: true },
  { key: 11, label: '订单金额', visible: true },
  { key: 12, label: '支付币种', visible: true },
  { key: 13, label: '支付金额', visible: true },
  { key: 14, label: '订单状态', visible: true },
  { key: 15, label: '支付单号', visible: true },
  { key: 16, label: '支付时间', visible: true },
  { key: 17, label: '支付通道', visible: true },
  { key: 18, label: '退款时间', visible: true },
  { key: 19, label: '创建时间', visible: true },
  { key: 20, label: '整机产品', visible: true },
  { key: 21, label: '产品ID', visible: true },
  { key: 22, label: '是否首次订阅', visible: true },
]

async function getSettingList() {
  const res = await getBenefitsSetting()
  if (res.code === 200 && res.data?.setting?.length > 0) {
    columns.value = res.data.setting
    settingId.value = res.data.id
  } else {
    columns.value = defaultColumns()
  }
}

function saveSettingList() {
  if (columns.value.length > 0) {
    getBenefitsSettingUpdate({ setting: columns.value, id: settingId.value })
  }
}

watch(columns, () => saveSettingList(), { deep: true })

function disabledDate(time) {
  return dayjs(time).isAfter('2026-04-30', 'day')
}

// ---- 默认时间 ----
function setSelectTime() {
  payTime.value = [dayjs('2026-04-01'), dayjs('2026-04-30')]
  queryParams.payTimeMin = '2026-04-01'
  queryParams.payTimeMax = '2026-04-30'
}

// ---- 初始化 ----
onMounted(() => {
  setSelectTime()
  getList()
  getAuthMenu()
  getMenuList()
  getSettingList()
  fetchProductList()
})
</script>

<style lang="scss" scoped>
.search-form {
  :deep(.ant-form-item) {
    margin-bottom: 10px;
    margin-right: 0;
  }
}

.form-item-tit {
  font-size: 15px;
  font-weight: 600;
  margin: 12px 0 4px;
}

.advanced-form {
  :deep(.ant-form-item) {
    margin-right: 0;
    width: 100%;

    .ant-form-item-control {
      flex: 1;
      min-width: 0;
    }
  }
}

.text {
  color: #3da2ff;
  user-select: none;
  font-size: 16px;
  display: flex;
  justify-content: flex-end;
  align-items: center;
  position: absolute;
  right: 20px;
  top: 0;
}

.export-form {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin: 20px 0;
}
</style>

<template>
  <hmContainer>
    <a-card variant="borderless">
      <a-tabs v-model:active-key="exceptionOrder" :items="tabItems" class="added-tabs">
        <template #contentRender="{ item }">
          <template v-if="item.key === '0'">
          <a-form :model="queryParams" layout="inline" class="search-form">
            <a-row :gutter="12">
              <a-col :span="6">
                <a-form-item>
                  <a-input v-model:value="queryParams.orderId" placeholder="请输入订单编号" allow-clear class="w-full" />
                </a-form-item>
              </a-col>
              <a-col :span="6">
                <a-form-item>
                  <a-select placeholder="请选择订单类型" v-model:value="queryParams.exceptionOrder" allow-clear class="w-full"
                    :options="[{ label: '有效订单', value: 0 }, { label: '异常订单', value: 1 }]" />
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
              <a-col :span="6">
                <a-form-item>
                  <a-input v-model:value="queryParams.payOrderId" placeholder="请输入支付单号" allow-clear class="w-full" />
                </a-form-item>
              </a-col>
              <a-col :span="18">
                <a-form-item>
                  <a-select placeholder="请选择支付时间" v-model:value="queryParams.payTimeUTC" class="shrink-0" style="width: 160px"
                    :options="[{ label: '支付时间(UTC)', value: 0 }, { label: '支付时间(UTC +8:00)', value: 8 }]" />
                  <a-range-picker v-model:value="payTime" format="YYYY-MM-DD" separator="-"
                    :placeholder="['支付开始时间', '支付结束时间']" class="ml-8" style="flex: 1; min-width: 0" :disabled-date="disabledDate" />
                </a-form-item>
              </a-col>
              <a-col :span="12">
                <a-form-item>
                  <a-space-compact>
                    <a-select v-model:value="queryParams.productSelectType" class="shrink-0" style="width: 110px"
                      @change="queryParams.productSelectValue = null"
                      :options="[{ label: '整机产品', value: 1 }, { label: '产品ID', value: 2 }]" />
                    <a-input v-if="queryParams.productSelectType === 2" v-model:value="queryParams.productSelectValue"
                      placeholder="请输入产品ID" style="width: 180px" allow-clear />
                    <a-select v-else v-model:value="queryParams.productSelectValue" placeholder="请选择整机产品"
                      show-search allow-clear style="width: 200px" :options="productList"
                      :option-filter-prop="['label', 'value']" />
                  </a-space-compact>
                </a-form-item>
              </a-col>
            </a-row>
          </a-form>

          <!-- 折叠高级筛选 -->
          <a-collapse accordion v-model:active-key="activeNames" :bordered="false">
            <a-collapse-panel key="1">
              <template #header>
                <div class="collapse-toggle">
                  {{ activeNames.includes('1') ? '收起' : '展开' }}
                  <UpOutlined v-if="activeNames.includes('1')" />
                  <DownOutlined v-else />
                </div>
              </template>
              <a-form :model="queryParams" class="advanced-form">
                <!-- 支付信息：title 整行，3 列 -->
                <div class="form-item-tit">支付信息</div>
                <a-row :gutter="12">
                  <a-col :span="8">
                    <a-form-item>
                      <a-select placeholder="请选择支付通道" v-model:value="queryParams.payType" mode="multiple" :max-tag-count="1"
                        show-search allow-clear class="w-full" :options="platformList" />
                    </a-form-item>
                  </a-col>
                  <a-col :span="8">
                    <a-form-item>
                      <a-select placeholder="请选择支付币种" v-model:value="queryParams.currencyType" mode="multiple" :max-tag-count="1"
                        allow-clear class="w-full" :options="currencyTypeList" />
                    </a-form-item>
                  </a-col>
                  <a-col :span="8">
                    <a-form-item>
                      <a-space-compact block>
                        <a-input v-model:value="queryParams.payAmountMin" placeholder="最低金额" allow-clear
                          style="width: 45%" @input="validateNumber('payAmountMin')" />
                        <a-input v-model:value="queryParams.payAmountMax" placeholder="最高金额" allow-clear
                          style="width: 45%" @input="validateNumber('payAmountMax')" />
                      </a-space-compact>
                    </a-form-item>
                  </a-col>
                </a-row>

                <!-- 企业信息：title 整行，3 列 -->
                <div class="form-item-tit">企业信息</div>
                <a-row :gutter="12">
                  <a-col :span="8">
                    <a-form-item>
                      <a-input v-model:value="queryParams.deptCode" placeholder="请输入企业ID" allow-clear class="w-full" />
                    </a-form-item>
                  </a-col>
                  <a-col :span="8">
                    <a-form-item>
                      <a-select placeholder="请选择App企业" v-model:value="queryParams.deptId" mode="multiple" :max-tag-count="1"
                        show-search allow-clear class="w-full" :options="deptList" :option-filter-prop="['label', 'value']" />
                    </a-form-item>
                  </a-col>
                  <a-col :span="8">
                    <a-form-item>
                      <a-select placeholder="请选择设备企业" v-model:value="queryParams.deviceDeptId" mode="multiple" :max-tag-count="1"
                        show-search allow-clear class="w-full" :options="deptList" :option-filter-prop="['label', 'value']" />
                    </a-form-item>
                  </a-col>
                  <a-col :span="8">
                    <a-form-item>
                      <a-select placeholder="请选择收款方式" v-model:value="queryParams.cashInType" mode="multiple" :max-tag-count="1"
                        allow-clear class="w-full" :options="cashInTypeList" />
                    </a-form-item>
                  </a-col>
                  <a-col :span="8">
                    <a-form-item>
                      <a-select placeholder="请选择所属应用" v-model:value="queryParams.appId" mode="multiple" :max-tag-count="1"
                        allow-clear show-search class="w-full" :options="AppList" :option-filter-prop="['label', 'value']" />
                    </a-form-item>
                  </a-col>
                </a-row>

                <!-- 商品信息：title 整行，3 列 -->
                <div class="form-item-tit">商品信息</div>
                <a-row :gutter="12">
                  <a-col :span="8"><a-form-item><a-input v-model:value="queryParams.packageId" placeholder="请输入套餐ID" allow-clear class="w-full" /></a-form-item></a-col>
                  <a-col :span="8"><a-form-item><a-input v-model:value="queryParams.packageName" placeholder="请输入套餐名称" allow-clear class="w-full" /></a-form-item></a-col>
                  <a-col :span="8">
                    <a-form-item>
                      <a-select placeholder="请选择应用方向" v-model:value="queryParams.orientationType" allow-clear class="w-full"
                        :options="[{ label: '用户', value: 'USER' }, { label: '设备', value: 'DEVICE' }, { label: '用户&设备', value: 'USERDEVICE' }]" />
                    </a-form-item>
                  </a-col>
                  <a-col :span="8"><a-form-item><a-select placeholder="请选择是否订阅" v-model:value="queryParams.subscription" allow-clear class="w-full" :options="[{ label: '否', value: '0' }, { label: '是', value: '1' }]" /></a-form-item></a-col>
                  <a-col :span="8"><a-form-item><a-select placeholder="请选择是否试用" v-model:value="queryParams.trial" allow-clear class="w-full" :options="[{ label: '否', value: '0' }, { label: '是', value: '1' }]" /></a-form-item></a-col>
                  <a-col :span="8"><a-form-item><a-select placeholder="请选择是否关联试用" v-model:value="queryParams.linktrial" allow-clear class="w-full" :options="[{ label: '否', value: '0' }, { label: '是', value: '1' }]" /></a-form-item></a-col>
                  <a-col :span="8"><a-form-item><a-input v-model:value="queryParams.licence" placeholder="请输入License" allow-clear class="w-full" /></a-form-item></a-col>
                  <a-col :span="8"><a-form-item><a-input v-model:value="queryParams.did" placeholder="请输入设备DID" allow-clear class="w-full" /></a-form-item></a-col>
                </a-row>

                <!-- 时间信息：title 整行，2 列 -->
                <div class="form-item-tit">时间信息</div>
                <a-row :gutter="12">
                  <a-col :span="12">
                    <a-form-item>
                      <a-space-compact :size="8">
                        <a-select v-model:value="queryParams.createTimeUTC" style="width: 160px"
                          :options="[{ label: '创建时间(UTC)', value: 0 }, { label: '创建时间(UTC +8:00)', value: 8 }]" />
                        <a-range-picker v-model:value="createTime" format="YYYY-MM-DD" separator="-"
                          :placeholder="['创建开始时间', '创建结束时间']" style="width: 240px" :disabled-date="disabledDate" />
                      </a-space-compact>
                    </a-form-item>
                  </a-col>
                  <a-col :span="12">
                    <a-form-item>
                      <a-space-compact :size="8">
                        <a-select v-model:value="queryParams.thirdPayTimeUTC" style="width: 160px"
                          :options="[{ label: '三方支付时间(UTC)', value: 0 }, { label: '三方支付时间(UTC +8:00)', value: 8 }]" />
                        <a-range-picker v-model:value="thirdPayTime" format="YYYY-MM-DD" separator="-"
                          :placeholder="['三方支付开始时间', '三方支付结束时间']" style="width: 240px" :disabled-date="disabledDate" />
                      </a-space-compact>
                    </a-form-item>
                  </a-col>
                  <a-col :span="12">
                    <a-form-item>
                      <a-space-compact :size="8">
                        <a-select v-model:value="queryParams.refundTimeUTC" style="width: 160px"
                          :options="[{ label: '退款时间(UTC)', value: 0 }, { label: '退款时间(UTC +8:00)', value: 8 }]" />
                        <a-range-picker v-model:value="refundTimeRange" format="YYYY-MM-DD" separator="-"
                          :placeholder="['退款开始时间', '退款结束时间']" style="width: 240px" :disabled-date="disabledDate" />
                      </a-space-compact>
                    </a-form-item>
                  </a-col>
                </a-row>
              </a-form>
            </a-collapse-panel>
          </a-collapse>

          <a-form layout="inline" class="flex justify-between items-center my-20">
            <a-form-item>
              <a-space :size="8">
                <a-button type="primary" @click="handleQuery('all')"><template #icon><SearchOutlined /></template>查询</a-button>
                <a-button @click="resetQuery('all')"><template #icon><ReloadOutlined /></template>重置</a-button>
              </a-space>
            </a-form-item>
            <a-form-item>
              <a-button v-hasPermi="'order:old:services:export'" type="primary" @click="handleExport('all')"><template #icon><DownloadOutlined /></template>导出</a-button>
            </a-form-item>
          </a-form>

          <!-- 金额统计 -->
          <div class="count-cell mb-16">
            <div class="count">
              <p><span class="currency">人民币</span><span class="page-count">本页小计：<span class="price-num">{{ pageTotal }}</span></span><span class="page-count">总计：<span class="price-num">{{ allTotal }}</span></span></p>
              <p><span class="currency">美元</span><span class="page-count">本页小计：<span class="price-num">{{ pageTotalUSD }}</span></span><span class="page-count">总计：<span class="price-num">{{ allTotalUSD }}</span></span></p>
              <p><span class="currency">港币</span><span class="page-count">本页小计：<span class="price-num">{{ pageTotalHKD }}</span></span><span class="page-count">总计：<span class="price-num">{{ allTotalHKD }}</span></span></p>
            </div>
          </div>

          <!-- 表格 -->
          <a-table :data-source="tableData" :columns="allColumns" :loading="loading" bordered row-key="orderId"
            :scroll="{ x: 4000 }" :pagination="allTablePagination" @change="handleTableChange">
            <template #bodyCell="{ column, record, index }">
              <template v-if="column.key === 'index'">
                {{ (queryParams.pageNum - 1) * queryParams.pageSize + index + 1 }}
              </template>
              <template v-else-if="column.key === 'action'">
                <a-space :size="8">
                  <a-button type="link" size="small" class="p-0" @click="more(record)"><template #icon><EyeOutlined /></template>详细信息</a-button>
                  <a-button v-hasPermi="'order:old:services:refund'" type="link" size="small" class="p-0" v-if="record.payState === 'SUCCESS'"
                    @click="refundOrder(record)"><template #icon><RollbackOutlined /></template>订单退款</a-button>
                </a-space>
              </template>
            </template>
          </a-table>
          </template>

          <template v-else-if="item.key === '1'">
          <a-form :model="abnormalParams" layout="inline" ref="abnormalFormRef" class="search-form">
            <a-row :gutter="12">
              <a-col :span="6">
                <a-form-item name="orderId"><a-input v-model:value="abnormalParams.orderId" placeholder="请输入订单编号" allow-clear class="w-full" /></a-form-item>
              </a-col>
              <a-col :span="6">
                <a-form-item name="payOrderId"><a-input v-model:value="abnormalParams.payOrderId" placeholder="请输入支付单号" allow-clear class="w-full" /></a-form-item>
              </a-col>
              <a-col :span="6">
                <a-form-item name="payType">
                  <a-select placeholder="请选择支付通道" v-model:value="abnormalParams.payType" allow-clear class="w-full" :options="platformList" />
                </a-form-item>
              </a-col>
              <a-col :span="6" class="flex items-center">
                <a-space :size="8">
                  <a-button type="primary" @click="handleQuery('abnormal')"><template #icon><SearchOutlined /></template>查询</a-button>
                  <a-button @click="resetQuery('abnormal')"><template #icon><ReloadOutlined /></template>重置</a-button>
                  <a-button v-hasPermi="'order:old:services:export'" type="primary" @click="handleExport('abnormal')"><template #icon><DownloadOutlined /></template>导出</a-button>
                </a-space>
              </a-col>
            </a-row>
          </a-form>

          <a-table :data-source="tableData" :columns="abnormalColumns" :loading="loading" bordered row-key="orderId"
            class="mt-16" :scroll="{ x: 1400 }" :pagination="abnormalTablePagination" @change="handleAbnormalTableChange">
            <template #bodyCell="{ column, record, index }">
              <template v-if="column.key === 'index'">
                {{ (abnormalParams.pageNum - 1) * abnormalParams.pageSize + index + 1 }}
              </template>
              <template v-else-if="column.key === 'action'">
                <a-button type="link" size="small" class="p-0" @click="more(record)"><template #icon><EyeOutlined /></template>详细信息</a-button>
              </template>
            </template>
          </a-table>
          </template>
        </template>
      </a-tabs>

      <!-- 订单详情 -->
      <OrderDetail v-model="detailVisible" :row="currentRow" />

      <!-- 退款弹窗 -->
      <a-modal v-model:open="dialogVisible" title="订单退款" width="500px" :mask="{ closable: false }" destroy-on-hidden>
        <div>
          <p>所属应用：{{ info.appName }}</p>
          <p>AppID：{{ info.appId }}</p>
          <p>支付币种：{{ info.currencyType === 'CNY' ? '人民币' : '美元' }}</p>
          <p>支付金额：{{ info.payAmount }}</p>
          <p>服务时长（天）：{{ info.days }}</p>
          <p>已使用（天）：{{ info.usedDays }}</p>
          <p v-if="info.appType === 2">退款金额：系统计算 {{ info.tip }} 元</p>
          <p v-if="info.appType !== 2" class="flex items-center">
            退款金额：
            <a-radio-group v-model:value="radio">
              <a-radio :value="1">全额退款</a-radio>
              <a-radio :value="2">自定义金额</a-radio>
            </a-radio-group>
            <a-input v-if="radio === 2" v-model:value="payVal" placeholder="请输入" style="width: 160px; margin-left: 10px" />
          </p>
          <p v-if="info.appType !== 2" class="text-12 color-#999 pl-60">系统建议：{{ info.tip }} 元</p>
        </div>
        <template #footer>
          <a-button @click="dialogVisible = false"><template #icon><CloseOutlined /></template>取消</a-button>
          <a-button type="primary" @click="submitRefund"><template #icon><CheckOutlined /></template>确认订单退款</a-button>
        </template>
      </a-modal>
    </a-card>
  </hmContainer>
</template>

<script setup>
import { ref, reactive, watch, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { App } from 'antdv-next'
import { SearchOutlined, ReloadOutlined, DownloadOutlined, UpOutlined, DownOutlined, EyeOutlined, RollbackOutlined, CloseOutlined, CheckOutlined } from '@antdv-next/icons'
import dayjs from 'dayjs'
import { saveAs } from '@/utils/download'
import OrderDetail from './detail.vue'
import {
  getBenefitsList, selectStatusMenu, refundInfo, refund as refundApi,
  getMenu, selectAppMenu, selectPlatformMenu,
  cashInMenu as cashInMenuApi, deptMenu as deptMenuApi,
  getProductList as getProductListApi, exportBenefitsData,
} from '../api/financialform'

const { message } = App.useApp()

// tabs 配置（内容走 #contentRender 插槽按 key 分支渲染）
const tabItems = [
  { key: '0', label: '全部订单' },
  { key: '1', label: '异常订单' },
]

const route = useRoute()
const key = ref(0)
const detailVisible = ref(false)
const activeNames = ref([])
const exceptionOrder = ref('0')
const abnormalFormRef = ref(null)
const createTime = ref([])
const payTime = ref([])
const thirdPayTime = ref([])
const refundTimeRange = ref([])

const queryParams = reactive({
  orderId: route.query.orderno || '', exceptionOrder: 0,
  createTimeUTC: 0, payTimeUTC: 0, thirdPayTimeUTC: 0, refundTimeUTC: 0,
  pageNum: 1, pageSize: 10, productSelectType: 1, productSelectValue: '',
})
const abnormalParams = reactive({ orderId: '', payOrderId: '', payType: '', exceptionOrder: 1, pageNum: 1, pageSize: 10 })
const relType = 'BENEFITS_PACKAGE_ORDER'

const payStateList = ref([])
const AppList = ref([])
const currencyTypeList = ref([])
const platformList = ref([])
const deptList = ref([])
const cashInTypeList = ref([])
const productList = ref([])

const loading = ref(false)
const total = ref(0)
const tableData = ref([])
const currentRow = ref({})
const info = ref({})
const dialogVisible = ref(false)
const radio = ref(1)
const payVal = ref('')

const pageTotal = ref(0)
const allTotal = ref(0)
const pageTotalUSD = ref(0)
const allTotalUSD = ref(0)
const pageTotalHKD = ref(0)
const allTotalHKD = ref(0)

watch(exceptionOrder, (val) => getList(val === '1' ? 'abnormal' : 'all'))

function disabledDate(time) {
  return dayjs(time).isAfter('2026-04-30', 'day')
}

function setSelectTime() {
  payTime.value = [dayjs('2026-04-01'), dayjs('2026-04-30')]
}

function validateNumber(formName) {
  const regex = /^\d{1,6}(\.\d{0,2})?$/
  if (!regex.test(queryParams[formName])) {
    queryParams[formName] = queryParams[formName].replace(/[^\d.]/g, '')
    const parts = queryParams[formName].split('.')
    if (parts.length > 1) queryParams[formName] = `${parts[0]}.${parts[1].slice(0, 2)}`
  }
}

function setDateRange(name, params, dateRef) {
  const d = dateRef.value
  if (Array.isArray(d) && d.length === 2) { params[`${name}Min`] = dayjs(d[0]).format('YYYY-MM-DD'); params[`${name}Max`] = dayjs(d[1]).format('YYYY-MM-DD') }
  else { params[`${name}Min`] = ''; params[`${name}Max`] = '' }
}

function convertArrayParam(arr) { return arr?.length > 0 ? arr.join(',') : '' }

function buildAllParams() {
  const p = JSON.parse(JSON.stringify(queryParams))
  p.payType = convertArrayParam(p.payType)
  p.currencyType = convertArrayParam(p.currencyType)
  p.appId = convertArrayParam(p.appId)
  p.deptId = convertArrayParam(p.deptId)
  p.deviceDeptId = convertArrayParam(p.deviceDeptId)
  p.cashInType = convertArrayParam(p.cashInType)
  setDateRange('createTime', p, createTime)
  setDateRange('thirdPayTime', p, thirdPayTime)
  setDateRange('payTime', p, payTime)
  setDateRange('refundTime', p, refundTimeRange)
  return p
}

function getList(type) {
  loading.value = true
  const params = type === 'all' ? buildAllParams() : JSON.parse(JSON.stringify(abnormalParams))
  getBenefitsList(params).then((res) => {
    tableData.value = res.rows || []
    total.value = res.total
    pageTotal.value = res.pageTotal; allTotal.value = res.allTotal
    pageTotalUSD.value = res.pageTotalUSD; allTotalUSD.value = res.allTotalUSD
    pageTotalHKD.value = res.pageTotalHKD; allTotalHKD.value = res.allTotalHKD
    loading.value = false
  })
}

function handleQuery(type) {
  if (type === 'all') queryParams.pageNum = 1; else abnormalParams.pageNum = 1
  getList(type)
}

function resetQuery(type) {
  if (type === 'all') {
    createTime.value = []; payTime.value = []; refundTimeRange.value = []; thirdPayTime.value = []
    Object.assign(queryParams, { orderId: '', exceptionOrder: 0, createTimeUTC: 0, payTimeUTC: 0, thirdPayTimeUTC: 0, refundTimeUTC: 0, pageNum: 1, pageSize: 10, productSelectType: 1, productSelectValue: '' })
  } else { abnormalFormRef.value?.resetFields() }
  getList(type)
}

function more(row) { detailVisible.value = true; currentRow.value = row }
function close() { detailVisible.value = false; getList(exceptionOrder.value === '1' ? 'abnormal' : 'all') }

function refundOrder(row) {
  currentRow.value = row
  if (row.appType === 0) return message.error('订单信息错误')
  refundInfo({ formId: row.formId }).then((res) => { info.value = res.data; dialogVisible.value = true })
}

function submitRefund() {
  refundApi({ formId: currentRow.value.formId, price: radio.value === 1 ? info.value.payAmount : payVal.value })
    .then(() => { message.success('成功'); dialogVisible.value = false; getList(exceptionOrder.value === '1' ? 'abnormal' : 'all') })
    .catch((e) => { message.error(String(e)) })
}

async function handleExport(type) {
  const params = type === 'all' ? buildAllParams() : JSON.parse(JSON.stringify(abnormalParams))
  try {
    const blob = await exportBenefitsData(params)
    saveAs(blob, `增值服务订单_${dayjs().format('YYYY-MM-DD')}.xlsx`)
  } catch (e) { message.error('导出失败') }
}

function getAuthMenu() { selectStatusMenu().then((res) => { payStateList.value = res.data }) }
function fetchCashInMenu() { cashInMenuApi().then((res) => { cashInTypeList.value = res.data }) }
function fetchDeptMenu() { deptMenuApi().then((res) => { deptList.value = res.data }) }
function getMenuList() {
  selectAppMenu({ relType }).then((res) => { AppList.value = res.data })
  getMenu({ relType }).then((res) => { currencyTypeList.value = res.data })
  selectPlatformMenu({ relType }).then((res) => { platformList.value = res.data })
}
async function fetchProductList() { const res = await getProductListApi(); if (res.code === 200) productList.value = res.data }

const allColumns = [
  { title: '序号', key: 'index', width: 80, fixed: 'left', align: 'center' },
  { title: '订单编号', key: 'orderId', dataIndex: 'orderId', width: 220, fixed: 'left', align: 'center', ellipsis: true },
  { title: 'App企业', key: 'appDeptName', dataIndex: 'appDeptName', width: 160, align: 'center', ellipsis: true },
  { title: 'App企业ID', key: 'appDeptCode', dataIndex: 'appDeptCode', align: 'center' },
  { title: '设备企业', key: 'deptName', dataIndex: 'deptName', width: 160, align: 'center', ellipsis: true },
  { title: '设备企业ID', key: 'deptCode', dataIndex: 'deptCode', align: 'center' },
  { title: '购买服务', key: 'serviceType', dataIndex: 'serviceType', align: 'center' },
  { title: '套餐名称', key: 'packageName', dataIndex: 'packageName', align: 'center', width: 160 },
  { title: '套餐ID', key: 'packageId', dataIndex: 'packageId', align: 'center', width: 120 },
  { title: '用户ID', key: 'payAccount', dataIndex: 'payAccount', width: 160, align: 'center', ellipsis: true },
  { title: '应用方向', key: 'orientationType', dataIndex: 'orientationType', align: 'center', width: 120 },
  { title: 'License', key: 'licence', dataIndex: 'licence', width: 200, align: 'center' },
  { title: '设备DID', key: 'did', dataIndex: 'did', width: 200, align: 'center' },
  { title: '所属应用', key: 'appName', dataIndex: 'appName', width: 200, align: 'center' },
  { title: 'APPID', key: 'appId', dataIndex: 'appId', width: 200, align: 'center' },
  { title: '整机产品', key: 'productName', dataIndex: 'productName', width: 160, align: 'center' },
  { title: '产品ID', key: 'productId', dataIndex: 'productId', width: 160, align: 'center' },
  { title: '订单金额', key: 'orderPrice', dataIndex: 'orderPrice', align: 'center' },
  { title: '支付币种', key: 'currencyType', dataIndex: 'currencyType', align: 'center' },
  { title: '支付金额', key: 'payAmount', dataIndex: 'payAmount', align: 'center' },
  { title: '订单状态', key: 'payStateName', dataIndex: 'payStateName', align: 'center' },
  { title: '支付单号', key: 'payOrderId', dataIndex: 'payOrderId', width: 200, align: 'center' },
  { title: '支付时间', key: 'payTime', dataIndex: 'payTime', width: 160, align: 'center' },
  { title: '支付通道', key: 'directIncomePlatformName', dataIndex: 'directIncomePlatformName', align: 'center' },
  { title: '退款时间', key: 'refundTime', dataIndex: 'refundTime', width: 160, align: 'center' },
  { title: '创建时间', key: 'createTime', dataIndex: 'createTime', width: 160, align: 'center' },
  { title: '操作', key: 'action', align: 'center', width: 150, fixed: 'right' },
]

const abnormalColumns = [
  { title: '序号', key: 'index', width: 80, fixed: 'left', align: 'center' },
  { title: '订单编号', key: 'orderId', dataIndex: 'orderId', width: 220, fixed: 'left', align: 'center', ellipsis: true },
  { title: '支付单号', key: 'payOrderId', dataIndex: 'payOrderId', width: 200, align: 'center' },
  { title: '异常原因', key: 'exreason', dataIndex: 'exreason', width: 160, align: 'center', ellipsis: true },
  { title: '支付通道', key: 'directIncomePlatformName', dataIndex: 'directIncomePlatformName', align: 'center' },
  { title: '支付币种', key: 'currencyType', dataIndex: 'currencyType', align: 'center' },
  { title: '支付金额', key: 'payAmount', dataIndex: 'payAmount', align: 'center' },
  { title: '订单状态', key: 'payStateName', dataIndex: 'payStateName', align: 'center' },
  { title: '支付平台状态', key: 'paymentStatus', dataIndex: 'paymentStatus', align: 'center' },
  { title: '操作', key: 'action', align: 'center', width: 120, fixed: 'right' },
]

const allTablePagination = computed(() => ({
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
  getList('all')
}

const abnormalTablePagination = computed(() => ({
  current: abnormalParams.pageNum,
  pageSize: abnormalParams.pageSize,
  total: total.value,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50', '100'],
  showTotal: (t) => `共 ${t} 条`,
}))

function handleAbnormalTableChange(pager) {
  abnormalParams.pageNum = pager.current
  abnormalParams.pageSize = pager.pageSize
  getList('abnormal')
}

onMounted(() => { setSelectTime(); getAuthMenu(); getMenuList(); fetchCashInMenu(); fetchDeptMenu(); fetchProductList(); getList('all') })
</script>

<style lang="scss" scoped>
.collapse-toggle { color: #3da2ff; user-select: none; font-size: 16px; display: flex; justify-content: flex-end; align-items: center; position: absolute; right: 20px; top: 0; }
.search-form {
  :deep(.ant-form-item) {
    margin-right: 0;
    margin-bottom: 10px;
    width: 100%;

    .ant-form-item-control {
      flex: 1;
      min-width: 0;
    }
  }
}
.advanced-form {
  .form-item-tit {
    font-size: 15px;
    font-weight: 600;
    margin: 16px 0 4px;
  }

  :deep(.ant-form-item) {
    margin-right: 0;
    margin-bottom: 10px;
    width: 100%;

    .ant-form-item-control {
      flex: 1;
      min-width: 0;
    }
  }
}
.count-cell { display: flex; justify-content: space-between; align-items: flex-end;
  .count { p { display: flex; } .page-count { display: block; margin-right: 20px; display: flex; align-items: center; } .price-num { display: block; text-align: right; min-width: 80px; } .currency { display: block; font-weight: bold; margin-right: 20px; font-size: 20px; width: 100px; text-align: right; } }
}
</style>

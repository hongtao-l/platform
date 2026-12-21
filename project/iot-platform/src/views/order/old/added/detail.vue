<template>
  <a-modal v-model:open="visible" title="订单详情" width="90%" :style="{ top: '5vh' }"
    :mask="{ closable: false }" destroy-on-hidden>
    <div v-if="orderInfo">
      <a-spin :spinning="infoLoading">
        <!-- 基础信息 -->
        <a-card v-if="orderInfo.base" class="mb-16" variant="borderless">
          <template #title>
            <span class="section-title">基础信息</span>
          </template>
          <a-descriptions :column="3" bordered :items="baseItems">
            <template #contentRender="{ item }">
              <template v-if="item.key === 'payAmount'">
                <span class="price">{{ orderInfo.base.currencyType === 'CNY' ? '￥' : '$' }} {{ orderInfo.base.payAmount }}</span>
              </template>
              <template v-else-if="item.key === 'payStateName'">
                <a-tag :color="statusTagColor(orderInfo.base.payStateName)">{{ orderInfo.base.payStateName }}</a-tag>
              </template>
              <template v-else-if="item.key === 'deviceFirstOrder'">
                <a-tag :color="orderInfo.base.deviceFirstOrder === 1 ? 'success' : 'default'">
                  {{ orderInfo.base.deviceFirstOrder === 1 ? '是' : '否' }}
                </a-tag>
              </template>
            </template>
          </a-descriptions>
        </a-card>

        <!-- 用户信息 -->
        <a-card v-if="orderInfo.user" class="mb-16" variant="borderless">
          <template #title>
            <span class="section-title">用户信息</span>
          </template>
          <a-descriptions :column="3" bordered :items="userItems" />
        </a-card>

        <!-- 支付信息 -->
        <a-card v-if="orderInfo.pay" class="mb-16" variant="borderless">
          <template #title>
            <span class="section-title">支付信息</span>
          </template>
          <a-descriptions :column="3" bordered :items="payItems">
            <template #contentRender="{ item }">
              <template v-if="item.key === 'payAmount'">
                <span class="price">{{ orderInfo.pay.payAmount }}</span>
              </template>
            </template>
          </a-descriptions>
        </a-card>

        <!-- 商品信息 -->
        <a-card v-if="orderInfo.goods" class="mb-16" variant="borderless">
          <template #title>
            <span class="section-title">商品信息</span>
          </template>
          <a-descriptions :column="3" bordered :items="goodsItems">
            <template #contentRender="{ item }">
              <template v-if="item.key === 'packageType'">
                <a-tag>{{ orderInfo.goods.packageType === 'BASE' ? '基础套餐' : '组合套餐' }}</a-tag>
              </template>
              <template v-else-if="item.key === 'subscription'">
                <a-tag :color="orderInfo.goods.subscription === 1 ? 'success' : 'default'">
                  {{ orderInfo.goods.subscription === 1 ? '是' : '否' }}
                </a-tag>
              </template>
            </template>
          </a-descriptions>
        </a-card>

        <!-- 服务信息 -->
        <a-card v-if="orderInfo.service?.length > 0" class="mb-16" variant="borderless">
          <template #title>
            <span class="section-title">服务信息</span>
          </template>
          <a-descriptions v-for="(item, idx) in orderInfo.service" :key="item.packageTemplateId" :column="3" bordered
            :items="serviceItems(item)" :class="{ 'mt-16': idx > 0 }" />
        </a-card>

        <!-- 订单组 -->
        <a-card variant="borderless">
          <template #title>
            <span class="section-title">订单组</span>
          </template>
          <a-table :data-source="tableData" :columns="columns" :loading="tableLoading" bordered
            row-key="orderId" :scroll="{ x: 1300 }" :pagination="tablePagination" @change="handleTableChange">
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'subscription'">
                <a-tag :color="record.subscription === 1 ? 'success' : 'default'">
                  {{ record.subscription === 1 ? '是' : '否' }}
                </a-tag>
              </template>
              <template v-else-if="column.key === 'payStateName'">
                <a-tag :color="statusTagColor(record.payStateName)">{{ record.payStateName }}</a-tag>
              </template>
              <template v-else-if="column.key === 'action'">
                <a-button type="link" size="small" class="p-0" @click="handleView(record)"><template #icon><EyeOutlined /></template>查看</a-button>
              </template>
            </template>
          </a-table>
        </a-card>
      </a-spin>
    </div>
    <template #footer>
      <a-button @click="visible = false"><template #icon><CloseOutlined /></template>关 闭</a-button>
    </template>
  </a-modal>
</template>

<script setup>
import { ref, reactive, watch, computed } from 'vue'
import { EyeOutlined, CloseOutlined } from '@antdv-next/icons'
import { getBenefitsOrderInfo, getBenefitsList } from '../api/financialform'

const props = defineProps({
  row: { type: Object, default: () => ({}) },
})
const visible = defineModel({ type: Boolean, default: false })

const orderInfo = ref({})
const infoLoading = ref(false)
const tableLoading = ref(false)
const tableData = ref([])
const total = ref(0)
const listParams = reactive({ pageNum: 1, pageSize: 10 })

const statusTagColor = (name) => {
  const map = {
    success: 'success',
    danger: 'error',
    warning: 'warning',
    info: 'default',
  }
  return map[statusTagType(name)] || 'default'
}

function statusTagType(name) {
  if (!name) return 'info'
  if (name.includes('成功') || name.includes('已支付')) return 'success'
  if (name.includes('失败') || name.includes('退款')) return 'danger'
  if (name.includes('待') || name.includes('处理中')) return 'warning'
  return 'info'
}

// ---- 描述项 ----
const baseItems = computed(() => {
  const b = orderInfo.value.base || {}
  return [
    { key: 'orderId', label: '订单编号', content: b.orderId },
    { key: 'payStateName', label: '订单状态', content: '' },
    { key: 'createTime', label: '创建时间(UTC)', content: b.createTime },
    { key: 'appName', label: '下单应用', content: b.appName },
    { key: 'appId', label: 'APPID', content: b.appId },
    { key: 'createTime8', label: '创建时间(UTC +8:00)', content: b.createTime8 },
    { key: 'payAmount', label: '订单金额', content: '' },
    { key: 'orientationType', label: '应用方向', content: b.orientationType },
    { key: 'productInfo', label: '产品信息', content: `${b.productName || '--'}（${b.productId || '--'}）` },
    { key: 'deviceFirstOrder', label: '是否首次订阅', content: '' },
  ]
})

const userItems = computed(() => {
  const u = orderInfo.value.user || {}
  return [
    { key: 'uid', label: '用户ID', content: u.uid },
    { key: 'account', label: '用户账号', content: u.account },
    { key: 'regTime', label: '注册时间', content: u.regTime },
    { key: 'did', label: '设备DID', content: u.did },
    { key: 'license', label: 'License', content: u.license },
    { key: 'area', label: '所在区域', content: u.area || '-' },
  ]
})

const payItems = computed(() => {
  const p = orderInfo.value.pay || {}
  return [
    { key: 'directIncomePlatformName', label: '支付通道', content: p.directIncomePlatformName },
    { key: 'currencyType', label: '支付币种', content: p.currencyType === 'CNY' ? '人民币' : '美元' },
    { key: 'payAmount', label: '支付金额', content: p.payAmount },
    { key: 'payOrderId', label: '支付单号', content: p.payOrderId },
    { key: 'payTime', label: '支付时间(UTC)', content: p.payTime },
    { key: 'payTime8', label: '支付时间(UTC +8:00)', content: p.payTime8 },
    { key: 'refundTime', label: '退款时间(UTC)', content: p.refundTime || '-' },
    { key: 'refundTime8', label: '退款时间(UTC +8:00)', content: p.refundTime8 || '-' },
    { key: 'thirdPayTime', label: '三方支付时间(UTC)', content: p.thirdPayTime || '-' },
    { key: 'thirdPayTime8', label: '三方支付时间(UTC +8:00)', content: p.thirdPayTime8 || '-' },
  ]
})

const goodsItems = computed(() => {
  const g = orderInfo.value.goods || {}
  return [
    { key: 'packageName', label: '套餐名称', content: g.packageName },
    { key: 'packageId', label: '套餐ID', content: g.packageId },
    { key: 'packageType', label: '套餐类型', content: '' },
    { key: 'trial', label: '是否试用', content: Number(g.trial) === 1 ? '是' : '否' },
    { key: 'trialStatus', label: '试用状态', content: g.trialStatus || '-' },
    { key: 'packageStatus', label: '套餐状态', content: g.packageStatus || '-' },
    { key: 'packagePrice', label: '后台定价', content: g.packagePrice },
    { key: 'iosKey', label: '苹果内购key', content: g.iosKey },
    { key: 'androidKey', label: '谷歌内购key', content: g.androidKey },
    { key: 'subscription', label: '是否订阅', content: '' },
  ]
})

const serviceItems = (item) => [
  { key: 'serviceName', label: '提供服务', content: item.serviceName },
  { key: 'packageTemplateName', label: '套餐模板', content: item.packageTemplateName },
  { key: 'packageTemplateId', label: '套餐模板ID', content: item.packageTemplateId },
  { key: 'duration', label: '服务时长', content: item.duration },
  { key: 'lowestPrice', label: '套餐底价', content: item.lowestPrice },
]

// ---- 表格列 ----
const columns = [
  { title: '订单号', key: 'orderId', dataIndex: 'orderId', width: 220, ellipsis: true, align: 'center' },
  { title: '创建时间UTC', key: 'createTime', dataIndex: 'createTime', width: 170, align: 'center' },
  { title: '创建时间UTC+8:00', key: 'createTime8', dataIndex: 'createTime8', width: 170, align: 'center' },
  { title: '支付币种', key: 'currencyType', dataIndex: 'currencyType', width: 100, align: 'center' },
  { title: '支付金额', key: 'payAmount', dataIndex: 'payAmount', width: 100, align: 'center' },
  { title: '是否订阅', key: 'subscription', width: 100, align: 'center' },
  { title: '订阅状态', key: 'subscriptionStatus', dataIndex: 'subscriptionStatus', width: 100, align: 'center' },
  { title: '订单状态', key: 'payStateName', width: 110, align: 'center' },
  { title: '支付时间UTC', key: 'payTime', dataIndex: 'payTime', width: 170, align: 'center' },
  { title: '支付时间UTC+8:00', key: 'payTime8', dataIndex: 'payTime8', width: 170, align: 'center' },
  { title: '操作', key: 'action', width: 100, fixed: 'right', align: 'center' },
]

// 内置分页（后端分页）
const tablePagination = computed(() => ({
  current: listParams.pageNum,
  pageSize: listParams.pageSize,
  total: total.value,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50', '100'],
  showTotal: (t) => `共 ${t} 条`,
}))

function handleTableChange(pager) {
  listParams.pageNum = pager.current
  listParams.pageSize = pager.pageSize
  fetchBenefitsList()
}

async function fetchOrderInfo(formId) {
  infoLoading.value = true
  const res = await getBenefitsOrderInfo({ formId })
  if (res.code === 200) {
    orderInfo.value = res.data
    listParams.pageNum = 1
    fetchBenefitsList()
  }
  infoLoading.value = false
}

async function fetchBenefitsList() {
  tableLoading.value = true
  try {
    const res = await getBenefitsList({
      ...listParams,
      payAccount: orderInfo.value.user?.uid,
    })
    if (res.code === 200) {
      tableData.value = res.rows || []
      total.value = res.total
    }
  } finally {
    tableLoading.value = false
  }
}

function handleView(row) {
  fetchOrderInfo(row.formId)
}

watch(visible, (val) => {
  if (val && props.row?.formId) {
    orderInfo.value = {}
    fetchOrderInfo(props.row.formId)
  }
})
</script>

<style scoped>
.section-title {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}
.price {
  color: #f56c6c;
  font-weight: 600;
}
</style>

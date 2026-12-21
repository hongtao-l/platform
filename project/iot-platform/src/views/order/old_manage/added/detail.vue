<template>
  <a-modal v-model:open="visible" title="订单详情" width="90%" :mask="{ closable: false }" destroy-on-hidden>
    <a-spin :spinning="infoLoading">
      <div v-if="orderInfo">
        <!-- 基础信息 -->
        <a-card v-if="orderInfo.base" variant="borderless" class="mb-16">
          <template #title><span class="section-title">基础信息</span></template>
          <a-descriptions :column="3" bordered :items="baseItems">
            <template #contentRender="{ item }">
              <template v-if="item.key === 'payState'">
                <a-tag :color="statusTagColor(orderInfo.base.payStateName)">{{ orderInfo.base.payStateName }}</a-tag>
              </template>
              <template v-else-if="item.key === 'payAmount'">
                <span class="price">{{ orderInfo.base.currencyType === 'CNY' ? '￥' : '$' }} {{ orderInfo.base.payAmount }}</span>
              </template>
            </template>
          </a-descriptions>
        </a-card>

        <!-- 用户信息 -->
        <a-card v-if="orderInfo.user" variant="borderless" class="mb-16">
          <template #title><span class="section-title">用户信息</span></template>
          <a-descriptions :column="3" bordered :items="userItems" />
        </a-card>

        <!-- 支付信息 -->
        <a-card v-if="orderInfo.pay" variant="borderless" class="mb-16">
          <template #title><span class="section-title">支付信息</span></template>
          <a-descriptions :column="3" bordered :items="payItems">
            <template #contentRender="{ item }">
              <template v-if="item.key === 'payAmount'">
                <span class="price">{{ orderInfo.pay.payAmount }}</span>
              </template>
            </template>
          </a-descriptions>
        </a-card>

        <!-- 退款信息 -->
        <a-card v-if="orderInfo.refund" variant="borderless" class="mb-16">
          <template #title><span class="section-title">退款信息</span></template>
          <a-descriptions :column="3" bordered :items="refundItems">
            <template #contentRender="{ item }">
              <template v-if="item.key === 'refundPrice'">
                <span class="price">{{ orderInfo.refund.refundPrice }}</span>
              </template>
            </template>
          </a-descriptions>
        </a-card>

        <!-- 商品信息 -->
        <a-card v-if="orderInfo.goods" variant="borderless" class="mb-16">
          <template #title><span class="section-title">商品信息</span></template>
          <a-descriptions :column="3" bordered :items="goodsItems">
            <template #contentRender="{ item }">
              <template v-if="item.key === 'packageType'">
                <a-tag>{{ orderInfo.goods.packageType === 'BASE' ? '基础套餐' : '组合套餐' }}</a-tag>
              </template>
              <template v-else>{{ item.content }}</template>
            </template>
          </a-descriptions>
        </a-card>

        <!-- 服务信息 -->
        <a-card v-if="orderInfo.service?.length > 0" variant="borderless" class="mb-16">
          <template #title><span class="section-title">服务信息</span></template>
          <a-descriptions v-for="(item, idx) in orderInfo.service" :key="item.packageTemplateId" :column="3" bordered
            :items="serviceItems(item)" :class="{ 'mt-16': idx > 0 }" />
        </a-card>

        <!-- 订单组 -->
        <a-card variant="borderless">
          <template #title><span class="section-title">订单组</span></template>
          <a-table :data-source="listData" :columns="listColumns" :loading="listLoading" bordered row-key="orderId"
            :scroll="{ x: 1500 }" :pagination="tablePagination" @change="handleTableChange">
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'createTime8'">{{ utc8Time(record.createTime) }}</template>
              <template v-else-if="column.key === 'subscription'">
                <a-tag :color="record.subscription === 1 ? 'success' : 'default'">{{ record.subscription === 1 ? '是' : '否' }}</a-tag>
              </template>
              <template v-else-if="column.key === 'payState'">
                <a-tag :color="statusTagColor(record.payStateName)">{{ record.payStateName }}</a-tag>
              </template>
              <template v-else-if="column.key === 'payTime8'">{{ utc8Time(record.payTime) }}</template>
              <template v-else-if="column.key === 'action'">
                <a-button type="link" size="small" class="p-0" @click="handleView(record)"><template #icon><EyeOutlined /></template>查看</a-button>
              </template>
            </template>
          </a-table>
        </a-card>
      </div>
    </a-spin>
  </a-modal>
</template>

<script setup>
import { ref, reactive, watch, computed } from 'vue'
import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc'
import { EyeOutlined } from '@antdv-next/icons'
import { getBenefitsOrderInfo, getBenefitsList } from '../api/financialform'

dayjs.extend(utc)

const props = defineProps({ row: { type: Object, default: () => ({}) } })
const visible = defineModel({ type: Boolean, default: false })

const orderInfo = ref(null)
const infoLoading = ref(false)
const listLoading = ref(false)
const listData = ref([])
const listTotal = ref(0)
const listQuery = reactive({ pageNum: 1, pageSize: 10 })

function statusTagType(name) {
  if (!name) return 'info'
  if (name.includes('成功') || name.includes('已支付')) return 'success'
  if (name.includes('失败') || name.includes('退款')) return 'danger'
  if (name.includes('待') || name.includes('处理中')) return 'warning'
  return 'info'
}

function statusTagColor(name) {
  return { success: 'success', danger: 'error', warning: 'warning', info: 'default' }[statusTagType(name)] || 'default'
}

function utc8Time(date) {
  if (!date) return '-'
  return dayjs.utc(date).local().format('YYYY-MM-DD HH:mm:ss')
}

const baseItems = computed(() => [
  { key: 'orderId', label: '订单编号', content: orderInfo.value?.base.orderId },
  { key: 'payState', label: '订单状态' },
  { key: 'createTime', label: '创建时间(UTC)', content: orderInfo.value?.base.createTime },
  { key: 'appName', label: '下单应用', content: orderInfo.value?.base.appName },
  { key: 'appId', label: 'APPID', content: orderInfo.value?.base.appId },
  { key: 'createTime8', label: '创建时间(UTC +8:00)', content: utc8Time(orderInfo.value?.base.createTime) },
  { key: 'payAmount', label: '订单金额' },
  { key: 'orientationType', label: '应用方向', content: orderInfo.value?.base.orientationType },
  { key: 'cashInType', label: '收款方式', content: orderInfo.value?.base.cashInType },
  { key: 'appDeptName', label: 'App企业', content: orderInfo.value?.base.appDeptName },
  { key: 'appDeptCode', label: 'App企业ID', content: orderInfo.value?.base.appDeptCode },
  { key: 'deptName', label: '设备企业', content: orderInfo.value?.base.deptName },
  { key: 'deptCode', label: '设备企业ID', content: orderInfo.value?.base.deptCode },
  { key: 'productInfo', label: '产品信息', content: `${orderInfo.value?.base.productName || '--'}（${orderInfo.value?.base.productId || '--'}）` },
])

const userItems = computed(() => [
  { key: 'uid', label: '用户ID', content: orderInfo.value?.user.uid },
  { key: 'account', label: '用户账号', content: orderInfo.value?.user.account },
  { key: 'regTime', label: '注册时间', content: orderInfo.value?.user.regTime },
  { key: 'did', label: '设备DID', content: orderInfo.value?.user.did },
  { key: 'license', label: 'License', content: orderInfo.value?.user.license },
  { key: 'area', label: '所在区域', content: orderInfo.value?.user.area || '-' },
])

const payItems = computed(() => [
  { key: 'directIncomePlatformName', label: '支付通道', content: orderInfo.value?.pay.directIncomePlatformName },
  { key: 'currencyType', label: '支付币种', content: orderInfo.value?.pay.currencyType === 'CNY' ? '人民币' : '美元' },
  { key: 'payAmount', label: '支付金额' },
  { key: 'payOrderId', label: '支付单号', content: orderInfo.value?.pay.payOrderId },
  { key: 'payTime', label: '业务支付时间(UTC)', content: orderInfo.value?.pay.payTime || '-' },
  { key: 'payTime8', label: '业务支付时间(UTC +8:00)', content: utc8Time(orderInfo.value?.pay.payTime) },
  { key: 'thirdPayTime', label: '实际支付时间(UTC)', content: orderInfo.value?.pay.thirdPayTime || '-' },
  { key: 'thirdPayTime8', label: '实际支付时间(UTC +8:00)', content: utc8Time(orderInfo.value?.pay.thirdPayTime) },
])

const refundItems = computed(() => [
  { key: 'refundFrom', label: '退款方式', content: orderInfo.value?.refund.refundFrom },
  { key: 'refundCurrencyType', label: '退款币种', content: orderInfo.value?.refund.refundCurrencyType || '-' },
  { key: 'refundPrice', label: '退款金额' },
  { key: 'refundTime', label: '退款时间(UTC)', content: orderInfo.value?.refund.refundTime },
  { key: 'refundTime8', label: '退款时间(UTC +8:00)', content: utc8Time(orderInfo.value?.refund.refundTime) },
])

const goodsItems = computed(() => [
  { key: 'packageName', label: '套餐名称', content: orderInfo.value?.goods.packageName },
  { key: 'packageId', label: '套餐ID', content: orderInfo.value?.goods.packageId },
  { key: 'packageType', label: '套餐类型' },
  { key: 'trial', label: '是否试用', content: Number(orderInfo.value?.goods.trial) === 1 ? '是' : '否' },
  { key: 'trialStatus', label: '试用状态', content: orderInfo.value?.goods.trialStatus || '-' },
  { key: 'packageStatus', label: '套餐状态', content: orderInfo.value?.goods.packageStatus || '-' },
  { key: 'packagePrice', label: '后台定价', content: orderInfo.value?.goods.packagePrice },
  { key: 'iosKey', label: '苹果内购key', content: orderInfo.value?.goods.iosKey },
  { key: 'androidKey', label: '谷歌内购key', content: orderInfo.value?.goods.androidKey },
])

function serviceItems(item) {
  return [
    { key: 'serviceName', label: '提供服务', content: item.serviceName },
    { key: 'packageTemplateName', label: '套餐模板', content: item.packageTemplateName },
    { key: 'packageTemplateId', label: '套餐模板ID', content: item.packageTemplateId },
    { key: 'duration', label: '服务时长', content: item.duration },
    { key: 'lowestPrice', label: '套餐底价', content: item.lowestPrice },
  ]
}

const listColumns = [
  { title: '订单号', key: 'orderId', dataIndex: 'orderId', align: 'center', width: 200, ellipsis: true },
  { title: '创建时间UTC', key: 'createTime', dataIndex: 'createTime', align: 'center', width: 160 },
  { title: '创建时间UTC+8:00', key: 'createTime8', align: 'center', width: 160 },
  { title: '支付币种', key: 'currencyType', dataIndex: 'currencyType', align: 'center', width: 100 },
  { title: '支付金额', key: 'payAmount', dataIndex: 'payAmount', align: 'center', width: 100 },
  { title: '是否订阅', key: 'subscription', align: 'center', width: 100 },
  { title: '订阅状态', key: 'subscriptionStatus', dataIndex: 'subscriptionStatus', align: 'center', width: 100 },
  { title: '订单状态', key: 'payState', align: 'center', width: 100 },
  { title: '支付时间UTC', key: 'payTime', dataIndex: 'payTime', align: 'center', width: 160 },
  { title: '支付时间UTC+8:00', key: 'payTime8', align: 'center', width: 160 },
  { title: '操作', key: 'action', align: 'center', width: 100, fixed: 'right' },
]

const tablePagination = computed(() => ({
  current: listQuery.pageNum,
  pageSize: listQuery.pageSize,
  total: listTotal.value,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50', '100'],
  showTotal: (t) => `共 ${t} 条`,
}))

function handleTableChange(pager) {
  listQuery.pageNum = pager.current
  listQuery.pageSize = pager.pageSize
  fetchBenefitsList()
}

function fetchBenefitsList() {
  listLoading.value = true
  getBenefitsList({ ...listQuery, payAccount: orderInfo.value?.user?.uid }).then((res) => {
    listData.value = res.rows || []
    listTotal.value = res.total
    listLoading.value = false
  })
}

function fetchOrderInfo(formId) {
  infoLoading.value = true
  getBenefitsOrderInfo({ formId }).then((res) => {
    if (res.code === 200) {
      orderInfo.value = res.data
      listQuery.pageNum = 1
      fetchBenefitsList()
    }
    infoLoading.value = false
  })
}

function handleView(row) { fetchOrderInfo(row.formId) }

watch(visible, (val) => {
  if (val && props.row?.formId) {
    orderInfo.value = null
    fetchOrderInfo(props.row.formId)
  }
})
</script>

<style scoped>
.section-title { font-size: 16px; font-weight: 600; color: #303133; }
.price { color: #f56c6c; font-weight: 600; }
</style>

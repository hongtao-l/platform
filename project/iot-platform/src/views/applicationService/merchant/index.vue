<template>
  <HmContainer>
    <a-card>
      <a-alert type="info" show-icon class="mb-16">
        <template #title>
          配置你的App应用收款账号（App用户的支付通道），以及支付费率（用于你对成本营收的核算）
        </template>
      </a-alert>

      <a-button type="primary" class="mb-16" @click="handleCreate"><template #icon><PlusOutlined /></template>创建商户号</a-button>

      <a-table :data-source="tableData" :columns="columns" :loading="loading" bordered row-key="id"
        :pagination="tablePagination" :scroll="{ x: 950 }" @change="handleTableChange">
        <template #bodyCell="{ column, record, index }">
          <template v-if="column.key === 'index'">{{ (page - 1) * pageSize + index + 1 }}</template>
          <template v-else-if="column.key === 'merchantName'">{{ record.merchantName }}</template>
          <template v-else-if="column.key === 'paymentChannel'">{{ getPaymentChannelName(record.paymentChannel) }}</template>
          <template v-else-if="column.key === 'feeRate'">{{ parseFloat((record.feeRate * 100).toFixed(2)) }}%</template>
          <template v-else-if="column.key === 'createdAt'">{{ formatTime(record.createdAt) }}</template>
          <template v-else-if="column.key === 'action'">
            <a-space :size="8">
              <a-button type="link" size="small" class="p-0" @click="handleDetail(record)"><template #icon><EyeOutlined /></template>详细信息</a-button>
              <a-button type="link" size="small" class="p-0" @click="handleEdit(record)"><template #icon><EditOutlined /></template>编辑</a-button>
              <a-popconfirm title="删除操作不可逆，你还要继续吗？" @confirm="handleDelete(record)">
                <a-button type="link" size="small" class="p-0" danger><template #icon><DeleteOutlined /></template>删除</a-button>
              </a-popconfirm>
            </a-space>
          </template>
        </template>
      </a-table>
    </a-card>

    <!-- 商户号详情对话框 -->
    <a-modal v-model:open="detailVisible" title="商户号详情" :width="700" destroy-on-hidden>
      <div class="detail-container">
        <div class="detail-item">
          <span class="detail-label">商户名称：</span>
          <span class="detail-value">{{ detailData.merchantName || '-' }}</span>
        </div>
        <div class="detail-item">
          <span class="detail-label">支付渠道：</span>
          <span class="detail-value">{{ getPaymentChannelName(detailData.paymentChannel) }}</span>
        </div>
        <div class="detail-item">
          <span class="detail-label">支付费率：</span>
          <span class="detail-value">{{ parseFloat((detailData.feeRate * 100).toFixed(2)) }}%</span>
        </div>
        <template v-if="detailData.paymentChannel == 2 && detailData.accountConfig?.wechat">
          <div class="detail-item">
            <span class="detail-label">商户ID：</span>
            <span class="detail-value">{{ detailData.accountConfig.wechat.merchantId || '-' }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">appID：</span>
            <span class="detail-value">{{ detailData.accountConfig.wechat.appid || '-' }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">apiV2Key：</span>
            <span class="detail-value secret-text">{{ detailData.accountConfig.wechat.clientSecret || '-'
            }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">订阅计划ID：</span>
            <span class="detail-value">{{ detailData.accountConfig.wechat.planId || '-' }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">退款证书：</span>
            <span class="detail-value secret-text">{{ detailData.accountConfig.wechat.apicert || '-' }}</span>
          </div>
        </template>

        <!-- 支付宝 -->
        <template v-if="detailData.paymentChannel === 1 && detailData.accountConfig?.alipay">
          <div class="detail-item">
            <span class="detail-label">APP ID：</span>
            <span class="detail-value">{{ detailData.accountConfig.alipay.appId || '-' }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">公钥：</span>
            <span class="detail-value secret-text">{{ detailData.accountConfig.alipay.publicKey || '-'
            }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">私钥：</span>
            <span class="detail-value secret-text">{{ detailData.accountConfig.alipay.privateKey || '-'
            }}</span>
          </div>
        </template>

        <!-- PayPal -->
        <template v-if="detailData.paymentChannel === 3 && detailData.accountConfig?.paypal">
          <div class="detail-item">
            <span class="detail-label">APP ID：</span>
            <span class="detail-value">{{ detailData.accountConfig.paypal.appId || '-' }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">客户ID：</span>
            <span class="detail-value">{{ detailData.accountConfig.paypal.clientId || '-' }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">客户私钥：</span>
            <span class="detail-value secret-text">{{ detailData.accountConfig.paypal.clientSecret || '-'
            }}</span>
          </div>
        </template>

        <!-- Apple Pay -->
        <template v-if="detailData.paymentChannel === 5 && detailData.accountConfig?.applePay">
          <div class="detail-item">
            <span class="detail-label">IssuerID：</span>
            <span class="detail-value">{{ detailData.accountConfig.applePay.issuerId || '-' }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">KeyID：</span>
            <span class="detail-value">{{ detailData.accountConfig.applePay.keyId || '-' }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">p8私钥：</span>
            <span class="detail-value secret-text">{{ detailData.accountConfig.applePay.p8PrivateKey || '-'
            }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">apiV2Key：</span>
            <span class="detail-value secret-text">{{ detailData.accountConfig.applePay.clientSecret || '-'
            }}</span>
          </div>
        </template>

        <!-- Google Pay -->
        <template v-if="detailData.paymentChannel === 4 && detailData.accountConfig?.googlePay">
          <div class="detail-item">
            <span class="detail-label">客户邮箱：</span>
            <span class="detail-value">{{ detailData.accountConfig.googlePay.clientEmail || '-' }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">私钥：</span>
            <span class="detail-value secret-text">{{ detailData.accountConfig.googlePay.privateKey || '-'
            }}</span>
          </div>
        </template>

        <!-- Payssion -->
        <template v-if="detailData.paymentChannel === 8 && detailData.accountConfig?.payssion">
          <div class="detail-item">
            <span class="detail-label">应用接口密钥：</span>
            <span class="detail-value secret-text">{{ detailData.accountConfig.payssion.apiKey || '-'
            }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">加密密钥：</span>
            <span class="detail-value secret-text">{{ detailData.accountConfig.payssion.secureKey || '-'
            }}</span>
          </div>
        </template>

        <template v-if="detailData.paymentChannel === 21 && detailData.accountConfig?.wechatMiniProgram">
          <div class="detail-item">
            <span class="detail-label">API v3密钥：</span>
            <span class="detail-value secret-text">{{ detailData.accountConfig.wechatMiniProgram.apiV3Key ||
              '-' }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">支付公钥ID：</span>
            <span class="detail-value secret-text">{{
              detailData.accountConfig.wechatMiniProgram.publicKeyId || '-' }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">商户证书：</span>
            <span class="detail-value secret-text">{{
              detailData.accountConfig.wechatMiniProgram.merchantCert || '-' }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">商户ID：</span>
            <span class="detail-value">{{ detailData.accountConfig.wechatMiniProgram.merchantId || '-'
            }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">商户证书序号：</span>
            <span class="detail-value">{{ detailData.accountConfig.wechatMiniProgram.merchantSerialNo || '-'
            }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">小程序应用ID：</span>
            <span class="detail-value">{{ detailData.accountConfig.wechatMiniProgram.miniProgramAppId || '-'
            }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">平台证书：</span>
            <span class="detail-value secret-text">{{
              detailData.accountConfig.wechatMiniProgram.platformCert || '-' }}</span>
          </div>
        </template>

        <!-- ZARINPAL -->
        <template v-if="detailData.paymentChannel === 9 && detailData.accountConfig?.zarinpal">
          <div class="detail-item">
            <span class="detail-label">商户ID：</span>
            <span class="detail-value">{{ detailData.accountConfig.zarinpal.merchantId || '-' }}</span>
          </div>
        </template>

        <!-- AIRWALLEX -->
        <template v-if="detailData.paymentChannel === 10 && detailData.accountConfig?.airwallex">
          <div class="detail-item">
            <span class="detail-label">客户ID：</span>
            <span class="detail-value">{{ detailData.accountConfig.airwallex.clientId || '-' }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">API密钥：</span>
            <span class="detail-value secret-text">{{ detailData.accountConfig.airwallex.apiKey || '-'
            }}</span>
          </div>
        </template>

        <!-- STRIPE -->
        <template v-if="detailData.paymentChannel === 12 && detailData.accountConfig?.stripe">
          <div class="detail-item">
            <span class="detail-label">公钥：</span>
            <span class="detail-value secret-text">{{ detailData.accountConfig.stripe.publicKey || '-'
            }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">密钥：</span>
            <span class="detail-value secret-text">{{ detailData.accountConfig.stripe.secretKey || '-'
            }}</span>
          </div>
        </template>

        <!-- 富友支付 -->
        <template v-if="detailData.paymentChannel === 13 && detailData.accountConfig?.fuiou">
          <div class="detail-item">
            <span class="detail-label">商户ID：</span>
            <span class="detail-value">{{ detailData.accountConfig.fuiou.merchantId || '-' }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">密钥：</span>
            <span class="detail-value secret-text">{{ detailData.accountConfig.fuiou.secretKey || '-'
            }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">订单前缀：</span>
            <span class="detail-value">{{ detailData.accountConfig.fuiou.orderPrefix || '-' }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">微信APPID：</span>
            <span class="detail-value">{{ detailData.accountConfig.fuiou.wechatAppId || '-' }}</span>
          </div>
        </template>

        <div class="detail-item">
          <span class="detail-label">创建时间：</span>
          <span class="detail-value">{{ formatTime(detailData.createdAt) }}</span>
        </div>
        <div class="detail-item">
          <span class="detail-label">更新时间：</span>
          <span class="detail-value">{{ formatTime(detailData.updatedAt) }}</span>
        </div>
      </div>
    </a-modal>

  </HmContainer>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { App } from 'antdv-next'
import { PlusOutlined, EyeOutlined, EditOutlined, DeleteOutlined } from '@antdv-next/icons'
import { useRouter } from 'vue-router'
import HmContainer from '@/layouts/hmContainer.vue'
import { getMerchantPageList, deleteMerchant } from '@/api/app/merchant.js'
import dayjs from 'dayjs'
import { channelKV } from './enmu'

const { message, modal } = App.useApp()

const router = useRouter()

const loading = ref(false)
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)

const tableData = ref([])
const detailVisible = ref(false)

const detailData = ref({
  merchantNo: '',
  merchantName: '',
  paymentChannel: '',
  accountConfig: '',
  createdAt: '',
  updatedAt: ''
})

const columns = [
  { key: 'index', title: '序号', width: 70, align: 'center' },
  { key: 'merchantName', title: '商户名称', dataIndex: 'merchantName', width: 150 },
  { key: 'paymentChannel', title: '支付渠道', width: 150, align: 'center' },
  { key: 'feeRate', title: '支付费率', dataIndex: 'feeRate', width: 150 },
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

// 获取支付渠道名称
const getPaymentChannelName = (channel) => {
  return channelKV[channel] || channel
}

// 格式化时间
const formatTime = (time) => {
  if (!time) return '-'
  return dayjs(time * 1000).format('YYYY-MM-DD HH:mm:ss')
}

// 获取列表数据
const fetchData = async () => {
  loading.value = true
  try {
    const res = await getMerchantPageList({
      page: page.value,
      pageSize: pageSize.value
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

// 创建商户号
const handleCreate = () => {
  router.push('/applicationService/merchant/create')
}

// 编辑商户号
const handleEdit = (row) => {
  // TODO: 跳转到编辑页面
  router.push(`/applicationService/merchant/create?id=${row.id}`)
}

// 查看详情
const handleDetail = (row) => {
  detailData.value = { ...row, accountConfig: JSON.parse(row.accountConfig) }
  detailVisible.value = true
}

// 删除商户号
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


.detail-container {
  .detail-item {
    display: flex;
    align-items: flex-start;
    margin-bottom: 16px;
    font-size: 14px;

    .detail-label {
      color: #606266;
      min-width: 120px;
      flex-shrink: 0;
    }

    .detail-value {
      color: #303133;
      font-weight: 500;
      word-break: break-all;
      flex: 1;
    }
  }
}
</style>

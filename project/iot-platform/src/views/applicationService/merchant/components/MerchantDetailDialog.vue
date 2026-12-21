<template>
  <a-modal
    v-model:open="dialogVisible"
    :title="scope === 'platform' ? '平台商户号详情' : '企业商户号详情'"
    :width="700"
    destroy-on-hidden
    :footer="null"
  >
    <a-spin :spinning="loading">
      <div class="detail-container">
        <div class="detail-item">
          <span class="detail-label">商户名称：</span>
          <span class="detail-value">{{ detail.merchantName || '-' }}</span>
        </div>
        <div class="detail-item">
          <span class="detail-label">支付渠道：</span>
          <span class="detail-value">{{ channelKV[detail.paymentChannel] || detail.paymentChannel }}</span>
        </div>
        <div v-if="scope === 'platform'" class="detail-item">
          <span class="detail-label">支付费率：</span>
          <span class="detail-value">{{ formatFeeRateDisplay(detail.feeRate, detail.fixedFeeCny, detail.fixedFeeUsd) }}</span>
        </div>
        <div v-if="scope === 'enterprise' && isPlatform && detail.companyId" class="detail-item">
          <span class="detail-label">所属企业：</span>
          <span class="detail-value">{{ detail.companyName || detail.companyId }}</span>
        </div>

        <!-- 渠道配置 -->
        <template v-if="detail.paymentChannel == 2">
          <div class="detail-item"><span class="detail-label">商户ID：</span><span class="detail-value">{{ accountConfig.wechat.merchantId || '-' }}</span></div>
          <div class="detail-item"><span class="detail-label">appID：</span><span class="detail-value">{{ accountConfig.wechat.appid || '-' }}</span></div>
          <div class="detail-item"><span class="detail-label">apiV2Key：</span><span class="detail-value secret-text">{{ accountConfig.wechat.clientSecret || '-' }}</span></div>
          <div class="detail-item"><span class="detail-label">订阅计划ID：</span><span class="detail-value">{{ accountConfig.wechat.planId || '-' }}</span></div>
          <div class="detail-item"><span class="detail-label">退款证书：</span><span class="detail-value secret-text">{{ accountConfig.wechat.apicert || '-' }}</span></div>
        </template>
        <template v-if="detail.paymentChannel === 1 && accountConfig?.alipay">
          <div class="detail-item"><span class="detail-label">APP ID：</span><span class="detail-value">{{ accountConfig.alipay.appId || '-' }}</span></div>
          <div class="detail-item"><span class="detail-label">公钥：</span><span class="detail-value secret-text">{{ accountConfig.alipay.publicKey || '-' }}</span></div>
          <div class="detail-item"><span class="detail-label">私钥：</span><span class="detail-value secret-text">{{ accountConfig.alipay.privateKey || '-' }}</span></div>
        </template>
        <template v-if="detail.paymentChannel === 3 && accountConfig?.paypal">
          <div class="detail-item"><span class="detail-label">APP ID：</span><span class="detail-value">{{ accountConfig.paypal.appId || '-' }}</span></div>
          <div class="detail-item"><span class="detail-label">客户ID：</span><span class="detail-value">{{ accountConfig.paypal.clientId || '-' }}</span></div>
          <div class="detail-item"><span class="detail-label">客户私钥：</span><span class="detail-value secret-text">{{ accountConfig.paypal.clientSecret || '-' }}</span></div>
        </template>
        <template v-if="detail.paymentChannel === 5 && accountConfig?.applePay">
          <div class="detail-item"><span class="detail-label">IssuerID：</span><span class="detail-value">{{ accountConfig.applePay.issuerId || '-' }}</span></div>
          <div class="detail-item"><span class="detail-label">KeyID：</span><span class="detail-value">{{ accountConfig.applePay.keyId || '-' }}</span></div>
          <div class="detail-item"><span class="detail-label">p8私钥：</span><span class="detail-value secret-text">{{ accountConfig.applePay.p8PrivateKey || '-' }}</span></div>
          <div class="detail-item"><span class="detail-label">apiV2Key：</span><span class="detail-value secret-text">{{ accountConfig.applePay.clientSecret || '-' }}</span></div>
        </template>
        <template v-if="detail.paymentChannel === 4 && accountConfig?.googlePay">
          <div class="detail-item"><span class="detail-label">客户邮箱：</span><span class="detail-value">{{ accountConfig.googlePay.clientEmail || '-' }}</span></div>
          <div class="detail-item"><span class="detail-label">私钥：</span><span class="detail-value secret-text">{{ accountConfig.googlePay.privateKey || '-' }}</span></div>
        </template>
        <template v-if="detail.paymentChannel === 8 && accountConfig?.payssion">
          <div class="detail-item"><span class="detail-label">应用接口密钥：</span><span class="detail-value secret-text">{{ accountConfig.payssion.apiKey || '-' }}</span></div>
          <div class="detail-item"><span class="detail-label">加密密钥：</span><span class="detail-value secret-text">{{ accountConfig.payssion.secureKey || '-' }}</span></div>
        </template>
        <template v-if="detail.paymentChannel === 21 && accountConfig?.wechatMiniProgram">
          <div class="detail-item"><span class="detail-label">API v3密钥：</span><span class="detail-value secret-text">{{ accountConfig.wechatMiniProgram.apiV3Key || '-' }}</span></div>
          <div class="detail-item"><span class="detail-label">支付公钥ID：</span><span class="detail-value secret-text">{{ accountConfig.wechatMiniProgram.publicKeyId || '-' }}</span></div>
          <div class="detail-item"><span class="detail-label">商户证书：</span><span class="detail-value secret-text">{{ accountConfig.wechatMiniProgram.merchantCert || '-' }}</span></div>
          <div class="detail-item"><span class="detail-label">商户ID：</span><span class="detail-value">{{ accountConfig.wechatMiniProgram.merchantId || '-' }}</span></div>
          <div class="detail-item"><span class="detail-label">商户证书序号：</span><span class="detail-value">{{ accountConfig.wechatMiniProgram.merchantSerialNo || '-' }}</span></div>
          <div class="detail-item"><span class="detail-label">小程序应用ID：</span><span class="detail-value">{{ accountConfig.wechatMiniProgram.miniProgramAppId || '-' }}</span></div>
          <div class="detail-item"><span class="detail-label">平台证书：</span><span class="detail-value secret-text">{{ accountConfig.wechatMiniProgram.platformCert || '-' }}</span></div>
        </template>
        <template v-if="detail.paymentChannel === 9 && accountConfig?.zarinpal">
          <div class="detail-item"><span class="detail-label">商户ID：</span><span class="detail-value">{{ accountConfig.zarinpal.merchantId || '-' }}</span></div>
        </template>
        <template v-if="detail.paymentChannel === 10 && accountConfig?.airwallex">
          <div class="detail-item"><span class="detail-label">客户ID：</span><span class="detail-value">{{ accountConfig.airwallex.clientId || '-' }}</span></div>
          <div class="detail-item"><span class="detail-label">API密钥：</span><span class="detail-value secret-text">{{ accountConfig.airwallex.apiKey || '-' }}</span></div>
        </template>
        <template v-if="detail.paymentChannel === 12 && accountConfig?.stripe">
          <div class="detail-item"><span class="detail-label">公钥：</span><span class="detail-value secret-text">{{ accountConfig.stripe.publicKey || '-' }}</span></div>
          <div class="detail-item"><span class="detail-label">密钥：</span><span class="detail-value secret-text">{{ accountConfig.stripe.secretKey || '-' }}</span></div>
        </template>
        <template v-if="detail.paymentChannel === 13 && accountConfig?.fuiou">
          <div class="detail-item"><span class="detail-label">商户ID：</span><span class="detail-value">{{ accountConfig.fuiou.merchantId || '-' }}</span></div>
          <div class="detail-item"><span class="detail-label">密钥：</span><span class="detail-value secret-text">{{ accountConfig.fuiou.secretKey || '-' }}</span></div>
          <div class="detail-item"><span class="detail-label">订单前缀：</span><span class="detail-value">{{ accountConfig.fuiou.orderPrefix || '-' }}</span></div>
          <div class="detail-item"><span class="detail-label">微信APPID：</span><span class="detail-value">{{ accountConfig.fuiou.wechatAppId || '-' }}</span></div>
        </template>

        <div class="detail-item">
          <span class="detail-label">创建时间：</span>
          <span class="detail-value">{{ formatTime(detail.createdAt) }}</span>
        </div>
        <div class="detail-item">
          <span class="detail-label">更新时间：</span>
          <span class="detail-value">{{ formatTime(detail.updatedAt) }}</span>
        </div>

        <!-- 引用 App 列表 -->
        <div class="ref-section">
          <div class="detail-label mb-8">引用 App 列表：</div>
          <a-table
            v-if="refApps.length > 0"
            :data-source="refApps"
            :columns="refColumns"
            :pagination="false"
            bordered
            size="small"
          >
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'appName'">{{ record.appName }}</template>
              <template v-else-if="column.key === 'platformType'">{{ platformTypeKV[record.platformType] || record.platformType }}</template>
              <template v-else-if="column.key === 'region'">{{ Ragionkv[record.region] || '未知' }}</template>
            </template>
          </a-table>
          <div v-else style="color:#909399;font-size:13px">暂无 App 引用</div>
        </div>
      </div>
    </a-spin>
  </a-modal>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useAppStore } from '@/stores/app.js'
import { getMerchantDetail, getMerchantReferencedApps } from '@/api/app/merchant.js'
import { channelKV, platformTypeKV, Ragionkv } from '../enmu.js'
import { formatFeeRateDisplay } from '@/utils/index.js'
import dayjs from 'dayjs'

const props = defineProps({
  visible: { type: Boolean, default: false },
  merchantId: { type: Number, default: 0 },
  scope: { type: String, default: 'enterprise' } // 'platform' | 'enterprise'
})

const emit = defineEmits(['update:visible'])

const appStore = useAppStore()
const isPlatform = computed(() => appStore.isPlatform)

const loading = ref(false)
const detail = ref({})
const refApps = ref([])

const refColumns = [
  { key: 'appName', title: '应用名称', dataIndex: 'appName', width: 120 },
  { key: 'platformType', title: '平台', width: 120, align: 'center' },
  { key: 'region', title: '区域', width: 100, align: 'center' },
]

const dialogVisible = computed({
  get: () => props.visible,
  set: (val) => emit('update:visible', val)
})

const accountConfig = computed(() => {
  if (!detail.value.accountConfig) return {}
  try {
    return typeof detail.value.accountConfig === 'string'
      ? JSON.parse(detail.value.accountConfig)
      : detail.value.accountConfig
  } catch { return {} }
})

// 按当前 paymentChannel 取匹配的渠道配置，避免 mismatched 数据回显异常
const channelConfig = computed(() => {
  const map = { 1: 'alipay', 2: 'wechat', 3: 'paypal', 4: 'googlePay', 5: 'applePay', 8: 'payssion', 9: 'zarinpal', 10: 'airwallex', 12: 'stripe', 13: 'fuiou', 21: 'wechatMiniProgram' }
  const key = map[detail.value.paymentChannel]
  return key && accountConfig.value[key] ? accountConfig.value[key] : null
})

const formatTime = (time) => {
  if (!time) return '-'
  return dayjs(time * 1000).format('YYYY-MM-DD HH:mm:ss')
}

const fetchData = async () => {
  if (!props.merchantId) return
  loading.value = true
  try {
    const [detailRes, refRes] = await Promise.all([
      getMerchantDetail(props.merchantId),
      getMerchantReferencedApps(props.merchantId)
    ])
    if (detailRes.code === 0 && detailRes.data) {
      detail.value = detailRes.data
    }
    if (refRes.code === 0 && refRes.data) {
      refApps.value = refRes.data.apps || []
    }
  } catch (error) {
    console.error('获取详情失败:', error)
  } finally {
    loading.value = false
  }
}

// 打开弹窗时初始化（勿用 @after-open-change）
watch(() => props.visible, (val) => {
  if (val) fetchData()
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

    .secret-text {
      color: #909399;
      font-style: italic;
    }
  }

  .ref-section {
    margin-top: 24px;
    padding-top: 16px;
    border-top: 1px solid #ebeef5;
  }
}
</style>

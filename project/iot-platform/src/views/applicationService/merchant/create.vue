<template>
  <HmContainer hide-title>
    <a-card>
      <editHeader :title="merchantId ? '编辑商户号' : '创建商户号'" />

      <a-alert type="info" show-icon class="mb-24">
        <template #title>
          <div style="line-height: 1.8;">
            <div style="font-weight: 600; margin-bottom: 8px;">配置说明：</div>
            <div>微信（App）需输入：商户ID、appID、apiV2Key、订阅计划ID；</div>
            <div>支付宝需输入：APP ID、公钥、私钥；</div>
            <div>PayPal需输入：APP ID、客户ID、客户私钥；</div>
            <div>Apple Pay需输入：IssuerID、KeyID、p8私钥、apiV2Key；</div>
            <div>Google Pay需输入：客户邮箱、私钥文件；</div>
            <div>Payssion需输入：应用接口密钥、加密密钥；</div>
            <div>微信小程序需输入：API v3密钥、支付公钥ID、商户证书、商户ID、商户证书序号、小程序应用ID、平台证书；</div>
            <div>ZARINPAL需输入：商户ID；</div>
            <div>AIRWALLEX需输入：客户ID、API密钥；</div>
            <div>STRIPE需输入：公钥、密钥；</div>
            <div>富友支付需输入：商户ID、密钥、订单前缀、微信APPID。</div>
          </div>
        </template>
      </a-alert>

      <a-form ref="formRef" :model="formData" :rules="rules" :label-col="{ flex: '120px' }"
        layout="horizontal" class="create-form">
        <a-form-item label="商户名称" name="merchantName">
          <a-input v-model:value="formData.merchantName" placeholder="请输入" allow-clear />
        </a-form-item>

        <a-form-item label="支付渠道" name="paymentChannel">
          <a-select v-model:value="formData.paymentChannel" :options="paymentChannelOptions" placeholder="请选择" />
        </a-form-item>
        <!-- 归属企业：仅 scope=enterprise + 平台管理员 -->
        <a-form-item v-if="scope === 'enterprise' && isPlatformAdmin" label="归属企业" name="companyId">
          <a-select
            v-model:value="formData.companyId"
            show-search
            :filter-option="false"
            @search="searchCompany"
            :loading="companyLoading"
            :options="companyOptions"
            :field-names="{ label: 'name', value: 'companyId' }"
            placeholder="请选择归属企业"
            @change="onCompanyChange"
            style="width:400px"
          />
        </a-form-item>

        <!-- 支付费率：仅 scope=platform -->
        <a-form-item v-if="scope === 'platform'" label="支付费率" name="feeRate">
          <a-input-number v-model:value="formData.feeRate" :precision="1" :max="100" :min="0"
            placeholder="请输入">
            <template #addon-after>%</template>
          </a-input-number>
        </a-form-item>

        <!-- 额外固定扣除金额：仅 scope=platform -->
        <template v-if="scope === 'platform'">
          <a-divider title-placement="start" class="mb-16">额外固定扣除金额</a-divider>
          <a-row :gutter="16">
            <a-col :span="12">
              <a-form-item label="CNY（元）">
                <a-input-number v-model:value="formData.fixedFeeCny" :precision="2" :min="0"
                  placeholder="0.00" style="width:100%" />
              </a-form-item>
            </a-col>
            <a-col :span="12">
              <a-form-item label="USD（美元）">
                <a-input-number v-model:value="formData.fixedFeeUsd" :precision="2" :min="0"
                  placeholder="0.00" style="width:100%" />
              </a-form-item>
            </a-col>
          </a-row>
        </template>

        <template v-if="formData.paymentChannel === 2">
          <a-form-item label="商户ID" name="accountConfig.wechat.merchantId">
            <a-input v-model:value="formData.accountConfig.wechat.merchantId" placeholder="请输入" allow-clear />
          </a-form-item>
          <a-form-item label="appID" name="accountConfig.wechat.appid">
            <a-input v-model:value="formData.accountConfig.wechat.appid" placeholder="请输入" allow-clear />
          </a-form-item>
          <a-form-item label="apiV2Key" name="accountConfig.wechat.clientSecret">
            <a-input v-model:value="formData.accountConfig.wechat.clientSecret" placeholder="请输入" allow-clear />
          </a-form-item>
          <a-form-item label="订阅计划ID" name="accountConfig.wechat.planId">
            <a-input v-model:value="formData.accountConfig.wechat.planId" placeholder="请输入" allow-clear />
          </a-form-item>
          <a-form-item label="退款证书" name="accountConfig.wechat.apicert">
            <uploadOnceFile :splicing-domain="false" v-model="formData.accountConfig.wechat.apicert" />
          </a-form-item>
        </template>

        <!-- 支付宝 -->
        <template v-if="formData.paymentChannel === 1">
          <a-form-item label="APP ID" name="accountConfig.alipay.appId">
            <a-input v-model:value="formData.accountConfig.alipay.appId" placeholder="请输入" allow-clear />
          </a-form-item>
          <a-form-item label="公钥" name="accountConfig.alipay.publicKey">
            <a-textarea v-model:value="formData.accountConfig.alipay.publicKey" placeholder="请输入" allow-clear :rows="3" />
          </a-form-item>
          <a-form-item label="私钥" name="accountConfig.alipay.privateKey">
            <a-textarea v-model:value="formData.accountConfig.alipay.privateKey" placeholder="请输入" allow-clear :rows="3" />
          </a-form-item>
        </template>

        <!-- PayPal -->
        <template v-if="formData.paymentChannel === 3">
          <a-form-item label="APP ID" name="accountConfig.paypal.appId">
            <a-input v-model:value="formData.accountConfig.paypal.appId" placeholder="请输入" allow-clear />
          </a-form-item>
          <a-form-item label="客户ID" name="accountConfig.paypal.clientId">
            <a-input v-model:value="formData.accountConfig.paypal.clientId" placeholder="请输入" allow-clear />
          </a-form-item>
          <a-form-item label="客户私钥" name="accountConfig.paypal.clientSecret">
            <a-textarea v-model:value="formData.accountConfig.paypal.clientSecret" placeholder="请输入" allow-clear :rows="3" />
          </a-form-item>
        </template>

        <!-- ApplePay交互 -->
        <template v-if="formData.paymentChannel === 5">
          <a-form-item label="IssuerID" name="accountConfig.applePay.issuerId" :rules="[{ required: true, message: '请输入IssuerID', trigger: 'blur' }]">
            <a-input v-model:value="formData.accountConfig.applePay.issuerId" placeholder="请输入" allow-clear />
          </a-form-item>
          <a-form-item label="KeyID" name="accountConfig.applePay.keyId" :rules="[{ required: true, message: '请输入KeyID', trigger: 'blur' }]">
            <a-input v-model:value="formData.accountConfig.applePay.keyId" placeholder="请输入" allow-clear />
          </a-form-item>
          <a-form-item label="p8私钥" name="accountConfig.applePay.p8PrivateKey" :rules="[{ required: true, message: '请上传p8私钥', trigger: 'change' }]">
            <uploadOnceFile :splicing-domain="false" v-model="formData.accountConfig.applePay.p8PrivateKey" accept=".p8" />
          </a-form-item>
          <a-form-item label="apiV2Key" name="accountConfig.applePay.clientSecret">
            <a-input v-model:value="formData.accountConfig.applePay.clientSecret" placeholder="请输入" allow-clear />
          </a-form-item>
        </template>

        <!-- Google Pay -->
        <template v-if="formData.paymentChannel === 4">
          <a-form-item label="客户邮箱" name="accountConfig.googlePay.clientEmail">
            <a-input v-model:value="formData.accountConfig.googlePay.clientEmail" placeholder="请输入" allow-clear />
          </a-form-item>
          <a-form-item label="私钥" name="accountConfig.googlePay.privateKey">
            <uploadOnceFile :splicing-domain="false" v-model="formData.accountConfig.googlePay.privateKey"
              accept=".key,.pem,.p12,.json" />
          </a-form-item>
        </template>

        <!-- Payssion -->
        <template v-if="formData.paymentChannel === 8">
          <a-form-item label="应用接口密钥" name="accountConfig.payssion.apiKey">
            <a-textarea v-model:value="formData.accountConfig.payssion.apiKey" placeholder="请输入" allow-clear :rows="3" />
          </a-form-item>
          <a-form-item label="加密密钥" name="accountConfig.payssion.secureKey">
            <a-textarea v-model:value="formData.accountConfig.payssion.secureKey" placeholder="请输入" allow-clear :rows="3" />
          </a-form-item>
        </template>

        <template v-if="formData.paymentChannel === 21">
          <a-form-item label="API v3密钥" name="accountConfig.wechatMiniProgram.apiV3Key">
            <a-textarea v-model:value="formData.accountConfig.wechatMiniProgram.apiV3Key" placeholder="请输入"
              allow-clear :rows="3" />
          </a-form-item>
          <a-form-item label="支付公钥ID" name="accountConfig.wechatMiniProgram.publicKeyId">
            <a-textarea v-model:value="formData.accountConfig.wechatMiniProgram.publicKeyId" placeholder="请输入"
              allow-clear :rows="3" />
          </a-form-item>
          <a-form-item label="商户证书" name="accountConfig.wechatMiniProgram.merchantCert">
            <a-textarea v-model:value="formData.accountConfig.wechatMiniProgram.merchantCert" placeholder="请输入"
              allow-clear :rows="3" />
          </a-form-item>
          <a-form-item label="商户ID" name="accountConfig.wechatMiniProgram.merchantId">
            <a-input v-model:value="formData.accountConfig.wechatMiniProgram.merchantId" placeholder="请输入"
              allow-clear />
          </a-form-item>
          <a-form-item label="商户证书序号" name="accountConfig.wechatMiniProgram.merchantSerialNo">
            <a-input v-model:value="formData.accountConfig.wechatMiniProgram.merchantSerialNo" placeholder="请输入"
              allow-clear />
          </a-form-item>
          <a-form-item label="小程序应用ID" name="accountConfig.wechatMiniProgram.miniProgramAppId">
            <a-input v-model:value="formData.accountConfig.wechatMiniProgram.miniProgramAppId" placeholder="请输入"
              allow-clear />
          </a-form-item>
          <a-form-item label="平台证书" name="accountConfig.wechatMiniProgram.platformCert">
            <a-textarea v-model:value="formData.accountConfig.wechatMiniProgram.platformCert" placeholder="请输入"
              allow-clear :rows="3" />
          </a-form-item>
        </template>

        <!-- ZARINPAL -->
        <template v-if="formData.paymentChannel === 9">
          <a-form-item label="商户ID" name="accountConfig.zarinpal.merchantId">
            <a-input v-model:value="formData.accountConfig.zarinpal.merchantId" placeholder="请输入" allow-clear />
          </a-form-item>
        </template>

        <!-- AIRWALLEX -->
        <template v-if="formData.paymentChannel === 10">
          <a-form-item label="客户ID" name="accountConfig.airwallex.clientId">
            <a-input v-model:value="formData.accountConfig.airwallex.clientId" placeholder="请输入" allow-clear />
          </a-form-item>
          <a-form-item label="API密钥" name="accountConfig.airwallex.apiKey">
            <a-textarea v-model:value="formData.accountConfig.airwallex.apiKey" placeholder="请输入" allow-clear :rows="3" />
          </a-form-item>
        </template>

        <!-- STRIPE -->
        <template v-if="formData.paymentChannel === 12">
          <a-form-item label="公钥" name="accountConfig.stripe.publicKey">
            <a-textarea v-model:value="formData.accountConfig.stripe.publicKey" placeholder="请输入" allow-clear :rows="3" />
          </a-form-item>
          <a-form-item label="密钥" name="accountConfig.stripe.secretKey">
            <a-textarea v-model:value="formData.accountConfig.stripe.secretKey" placeholder="请输入" allow-clear :rows="3" />
          </a-form-item>
        </template>

        <!-- 富友支付 -->
        <template v-if="formData.paymentChannel === 13">
          <a-form-item label="商户ID" name="accountConfig.fuiou.merchantId">
            <a-input v-model:value="formData.accountConfig.fuiou.merchantId" placeholder="请输入" allow-clear />
          </a-form-item>
          <a-form-item label="密钥" name="accountConfig.fuiou.secretKey">
            <a-textarea v-model:value="formData.accountConfig.fuiou.secretKey" placeholder="请输入" allow-clear :rows="3" />
          </a-form-item>
          <a-form-item label="订单前缀" name="accountConfig.fuiou.orderPrefix">
            <a-input v-model:value="formData.accountConfig.fuiou.orderPrefix" placeholder="请输入" allow-clear />
          </a-form-item>
          <a-form-item label="微信APPID" name="accountConfig.fuiou.wechatAppId">
            <a-input v-model:value="formData.accountConfig.fuiou.wechatAppId" placeholder="请输入" allow-clear />
          </a-form-item>
        </template>

        <!-- 操作按钮 -->
        <a-form-item class="mt-24">
          <a-button type="primary" @click="handleSubmit"><template #icon><CheckOutlined /></template>保存</a-button>
          <a-button class="ml-8" @click="handleCancel"><template #icon><CloseOutlined /></template>取消</a-button>
        </a-form-item>
      </a-form>
    </a-card>
  </HmContainer>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { App } from 'antdv-next'
import { CheckOutlined, CloseOutlined } from '@antdv-next/icons'
import { useRouter, useRoute } from 'vue-router'
import { useAppStore } from '@/stores/app.js'
import HmContainer from '@/layouts/hmContainer.vue'
import editHeader from '@/components/editHeader/index.vue'
import uploadOnceFile from '@/components/upload/uploadOnceFile.vue'
import { createMerchant, updateMerchant, getMerchantDetail, getMerchantPageList } from '@/api/app/merchant.js'
import { getCompanyListAPI } from '@/api/company.js'
import { channelKV } from './enmu.js'

const { message } = App.useApp()

const router = useRouter()
const route = useRoute()
const appStore = useAppStore()
const formRef = ref(null)

const merchantId = ref(route.query.id || '')
const scope = computed(() => route.query.scope || 'enterprise')
const isPlatformAdmin = computed(() => appStore.isPlatformAdmin)

// 企业搜索
const companyOptions = ref([])
const companyLoading = ref(false)
const searchCompany = async (query) => {
  if (!query) { companyOptions.value = []; return }
  companyLoading.value = true
  try {
    const res = await getCompanyListAPI({ companyName: query, page: 1, pageSize: 20 })
    if (res.code === 0 && res.data) {
      companyOptions.value = (res.data.list || []).map(c => ({
        companyId: c.companyId || c.company_id,
        name: c.name || c.companyName
      }))
    }
  } catch (error) {
    console.error('搜索企业失败:', error)
  } finally {
    companyLoading.value = false
  }
}
const onCompanyChange = () => {
  fetchDisabledChannels()
}

// 支付渠道禁用逻辑
const disabledChannels = ref([])
const fetchDisabledChannels = async () => {
  try {
    if (scope.value === 'platform') {
      // 平台级已配渠道
      const res = await getMerchantPageList({ page: 1, pageSize: 100, companyId: '0' })
      if (res.code === 0 && res.data) {
        const channels = (res.data.list || []).map(m => m.paymentChannel)
        // 编辑模式：当前商户号的渠道可选
        disabledChannels.value = merchantId.value
          ? channels.filter(c => c !== formData.value.paymentChannel)
          : channels
      }
    } else if (scope.value === 'enterprise') {
      const companyId = isPlatformAdmin.value ? formData.value.companyId : appStore.companyId
      if (!companyId) { disabledChannels.value = []; return }
      const res = await getMerchantPageList({ page: 1, pageSize: 100, companyId })
      if (res.code === 0 && res.data) {
        const channels = (res.data.list || []).map(m => m.paymentChannel)
        disabledChannels.value = merchantId.value
          ? channels.filter(c => c !== formData.value.paymentChannel)
          : channels
      }
    }
  } catch (error) {
    console.error('获取已配置渠道失败:', error)
  }
}

// 生成支付渠道选项
const paymentChannelOptions = computed(() => {
  return Object.entries(channelKV).map(([value, label]) => ({
    label,
    value: parseInt(value),
    disabled: disabledChannels.value.includes(parseInt(value))
  }))
})

const formData = ref({
  merchantName: '',
  paymentChannel: undefined,
  feeRate: null,
  fixedFeeCny: 0,
  fixedFeeUsd: 0,
  companyId: '',
  accountConfig: {
    wechat: {
      appid: '',
      merchantId: '',
      planId: '',
      clientSecret: '',
      apicert: '',
      platform: 2,
    },
    alipay: {
      appId: '',
      privateKey: '',
      publicKey: '',
      platform: 1
    },
    paypal: {
      appId: '',
      clientId: '',
      clientSecret: '',
      platform: 3
    },
    applePay: {
      issuerId: '',
      keyId: '',
      p8PrivateKey: '',
      clientSecret: '',
      platform: 5
    },
    googlePay: {
      clientEmail: '',
      privateKey: '',
      platform: 4
    },
    payssion: {
      apiKey: '',
      secureKey: '',
      platform: 8
    },
    wechatMiniProgram: {
      apiV3Key: '',
      merchantCert: '',
      merchantId: '',
      merchantSerialNo: '',
      miniProgramAppId: '',
      platformCert: '',
      publicKeyId: '',
      platform: 21
    },
    zarinpal: {
      merchantId: '',
      platform: 9
    },
    airwallex: {
      apiKey: '',
      clientId: '',
      platform: 10
    },
    stripe: {
      publicKey: '',
      secretKey: '',
      platform: 12
    },
    fuiou: {
      merchantId: '',
      orderPrefix: '',
      secretKey: '',
      wechatAppId: '',
      platform: 13
    }
  }
})

const rules = computed(() => {
  const base = {
    merchantName: [{ required: true, message: '请输入商户名称', trigger: 'blur' }],
    paymentChannel: [{ required: true, message: '请选择支付渠道', trigger: 'change' }]
  }
  if (scope.value === 'platform') {
    base.feeRate = [{ required: true, message: '请输入支付费率', trigger: 'blur' }]
  }
  if (scope.value === 'enterprise' && isPlatformAdmin.value) {
    base.companyId = [{ required: true, message: '请选择归属企业', trigger: 'change' }]
  }
  return base
})

const fetchMerchantDetail = async () => {
  if (!merchantId.value) return
  try {
    const res = await getMerchantDetail(merchantId.value)
    if (res.code === 0 && res.data) {
      formData.value.merchantName = res.data.merchantName || ''
      formData.value.paymentChannel = res.data.paymentChannel || ''
      formData.value.feeRate = parseFloat(((res.data.feeRate || 0) * 100).toFixed(2))
      formData.value.fixedFeeCny = (res.data.fixedFeeCny || 0) / 100
      formData.value.fixedFeeUsd = (res.data.fixedFeeUsd || 0) / 100
      let accountConfig = res.data.accountConfig
      accountConfig = typeof accountConfig === 'string' ? JSON.parse(accountConfig) : accountConfig
      // 逐项合并：保留本地 platform，用接口数据覆盖其余字段
      const defaultConfig = formData.value.accountConfig
      for (const key of Object.keys(defaultConfig)) {
        const remote = accountConfig?.[key] || {}
        formData.value.accountConfig[key] = {
          ...defaultConfig[key],
          ...remote,
          platform: defaultConfig[key].platform,
        }
      }
    }
    // 编辑模式：详情加载完成后刷新渠道禁用列表（排除当前渠道）
    fetchDisabledChannels()
  } catch (error) {
    console.error('获取商户详情失败:', error)
    message.error('获取商户详情失败')
  }
}

const channelConfigKeyMap = {
  1: 'alipay',
  2: 'wechat',
  3: 'paypal',
  4: 'googlePay',
  5: 'applePay',
  8: 'payssion',
  9: 'zarinpal',
  10: 'airwallex',
  12: 'stripe',
  13: 'fuiou',
  21: 'wechatMiniProgram',
}

const handleSubmit = async () => {
  if (!formRef.value) return
  try {
    await formRef.value.validate()
  } catch {
    return
  }
  try {
    const channel = formData.value.paymentChannel
    const configKey = channelConfigKeyMap[channel]
    const accountConfig = configKey
      ? { [configKey]: formData.value.accountConfig[configKey] }
      : {}

    const submitData = {
      merchantName: formData.value.merchantName,
      paymentChannel: channel,
      accountConfig
    }

    // scope=platform: 包含 feeRate + fixedFee + companyId="0"
    if (scope.value === 'platform') {
      submitData.feeRate = parseFloat((formData.value.feeRate / 100).toFixed(4))
      submitData.fixedFeeCny = Math.round((formData.value.fixedFeeCny || 0) * 100)
      submitData.fixedFeeUsd = Math.round((formData.value.fixedFeeUsd || 0) * 100)
      submitData.companyId = '0'
    }

    // scope=enterprise + 平台管理员：传入选中的企业ID
    if (scope.value === 'enterprise' && isPlatformAdmin.value) {
      submitData.companyId = formData.value.companyId
    }

    let res
    if (merchantId.value) {
      res = await updateMerchant({ ...submitData, id: parseInt(merchantId.value) })
    } else {
      res = await createMerchant(submitData)
    }
    if (res.code === 0) {
      message.success(merchantId.value ? '更新成功' : '创建成功')
      router.back()
    }
  } catch (error) {
    console.error(merchantId.value ? '更新失败:' : '创建失败:', error)
    message.error(merchantId.value ? '更新失败' : '创建失败')
  }
}

const handleCancel = () => {
  router.back()
}

onMounted(() => {
  if (merchantId.value) {
    fetchMerchantDetail() // 编辑模式：详情加载完后会自动调 fetchDisabledChannels
  } else {
    fetchDisabledChannels() // 创建模式：立即加载渠道禁用列表
  }
})
</script>

<style scoped lang="scss">
.create-form {
  :deep(.ant-input-number),
  :deep(.ant-select) {
    width: 400px;
  }
  :deep(.ant-input) {
    width: 400px;
  }
  :deep(textarea.ant-input) {
    width: 400px;
  }
}
</style>

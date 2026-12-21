<template>
  <a-drawer
    v-model:open="drawerVisible"
    :title="merchantId ? '编辑商户号' : (scope === 'platform' ? '创建商户号（平台级）' : '创建商户号（企业级）')"
    :size="600"
    :mask="{ closable: false }"
    destroy-on-hidden
    @close="handleCancel"
  >
    <a-alert type="info" show-icon class="mb-16">
      <template #title>
        配置说明：微信需商户ID/appID/apiV2Key/订阅计划ID；支付宝需APP ID/公钥/私钥等
      </template>
    </a-alert>

    <a-form ref="formRef" :model="formData" :rules="rules" :label-col="{ flex: '120px' }" layout="horizontal">
      <a-form-item label="商户名称" name="merchantName">
        <a-input v-model:value="formData.merchantName" placeholder="请输入" allow-clear :maxlength="50" />
      </a-form-item>

      <!-- 归属企业：仅 scope=enterprise + 平台管理员 + 新建模式 -->
      <a-form-item v-if="scope === 'enterprise' && isPlatform && !merchantId" label="归属企业" name="companyId">
        <companySelect v-model="formData.companyId" placeholder="可输入企业名称或Id查询" @change="onCompanyChange" />
      </a-form-item>

      <a-form-item label="支付渠道" name="paymentChannel">
        <a-select v-model:value="formData.paymentChannel" :options="paymentChannelOptions" :disabled="!!merchantId"
          placeholder="请选择" style="width:100%" />
      </a-form-item>

      <!-- 支付费率：仅 scope=platform -->
      <a-form-item v-if="scope === 'platform'" label="支付费率" name="feeRate">
        <a-input-number
          v-model:value="formData.feeRate"
          :precision="1"
          :max="100"
          :min="0"
          placeholder="请输入"
          style="width:100%"
        >
          <template #addon-after>%</template>
        </a-input-number>
      </a-form-item>

      <!-- 额外固定扣除金额：仅 scope=platform -->
      <template v-if="scope === 'platform'">
        <a-divider title-placement="start" class="mb-16">额外固定扣除金额</a-divider>
        <a-row :gutter="16">
          <a-col :span="12">
            <a-form-item label="CNY（元）">
              <a-input-number
                v-model:value="formData.fixedFeeCny"
                :precision="2"
                :min="0"
                placeholder="0.00"
                style="width:100%"
              />
            </a-form-item>
          </a-col>
          <a-col :span="12">
            <a-form-item label="USD（美元）">
              <a-input-number
                v-model:value="formData.fixedFeeUsd"
                :precision="2"
                :min="0"
                placeholder="0.00"
                style="width:100%"
              />
            </a-form-item>
          </a-col>
        </a-row>
      </template>

      <!-- 渠道配置字段（按渠道动态渲染）——与现有 create.vue 一致 -->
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

      <template v-if="formData.paymentChannel === 4">
        <a-form-item label="客户邮箱" name="accountConfig.googlePay.clientEmail">
          <a-input v-model:value="formData.accountConfig.googlePay.clientEmail" placeholder="请输入" allow-clear />
        </a-form-item>
        <a-form-item label="私钥" name="accountConfig.googlePay.privateKey">
          <uploadOnceFile :splicing-domain="false" v-model="formData.accountConfig.googlePay.privateKey" accept=".key,.pem,.p12,.json" />
        </a-form-item>
      </template>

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
          <a-textarea v-model:value="formData.accountConfig.wechatMiniProgram.apiV3Key" placeholder="请输入" allow-clear :rows="3" />
        </a-form-item>
        <a-form-item label="支付公钥ID" name="accountConfig.wechatMiniProgram.publicKeyId">
          <a-textarea v-model:value="formData.accountConfig.wechatMiniProgram.publicKeyId" placeholder="请输入" allow-clear :rows="3" />
        </a-form-item>
        <a-form-item label="商户证书" name="accountConfig.wechatMiniProgram.merchantCert">
          <a-textarea v-model:value="formData.accountConfig.wechatMiniProgram.merchantCert" placeholder="请输入" allow-clear :rows="3" />
        </a-form-item>
        <a-form-item label="商户ID" name="accountConfig.wechatMiniProgram.merchantId">
          <a-input v-model:value="formData.accountConfig.wechatMiniProgram.merchantId" placeholder="请输入" allow-clear />
        </a-form-item>
        <a-form-item label="商户证书序号" name="accountConfig.wechatMiniProgram.merchantSerialNo">
          <a-input v-model:value="formData.accountConfig.wechatMiniProgram.merchantSerialNo" placeholder="请输入" allow-clear />
        </a-form-item>
        <a-form-item label="小程序应用ID" name="accountConfig.wechatMiniProgram.miniProgramAppId">
          <a-input v-model:value="formData.accountConfig.wechatMiniProgram.miniProgramAppId" placeholder="请输入" allow-clear />
        </a-form-item>
        <a-form-item label="平台证书" name="accountConfig.wechatMiniProgram.platformCert">
          <a-textarea v-model:value="formData.accountConfig.wechatMiniProgram.platformCert" placeholder="请输入" allow-clear :rows="3" />
        </a-form-item>
      </template>

      <template v-if="formData.paymentChannel === 9">
        <a-form-item label="商户ID" name="accountConfig.zarinpal.merchantId">
          <a-input v-model:value="formData.accountConfig.zarinpal.merchantId" placeholder="请输入" allow-clear />
        </a-form-item>
      </template>

      <template v-if="formData.paymentChannel === 10">
        <a-form-item label="客户ID" name="accountConfig.airwallex.clientId">
          <a-input v-model:value="formData.accountConfig.airwallex.clientId" placeholder="请输入" allow-clear />
        </a-form-item>
        <a-form-item label="API密钥" name="accountConfig.airwallex.apiKey">
          <a-textarea v-model:value="formData.accountConfig.airwallex.apiKey" placeholder="请输入" allow-clear :rows="3" />
        </a-form-item>
      </template>

      <template v-if="formData.paymentChannel === 12">
        <a-form-item label="公钥" name="accountConfig.stripe.publicKey">
          <a-textarea v-model:value="formData.accountConfig.stripe.publicKey" placeholder="请输入" allow-clear :rows="3" />
        </a-form-item>
        <a-form-item label="密钥" name="accountConfig.stripe.secretKey">
          <a-textarea v-model:value="formData.accountConfig.stripe.secretKey" placeholder="请输入" allow-clear :rows="3" />
        </a-form-item>
      </template>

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
    </a-form>

    <template #footer>
      <a-button @click="handleCancel"><template #icon><CloseOutlined /></template>取消</a-button>
      <a-button type="primary" :loading="submitting" @click="handleSubmit"><template #icon><CheckOutlined /></template>保存</a-button>
    </template>
  </a-drawer>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { App } from 'antdv-next'
import { CloseOutlined, CheckOutlined } from '@antdv-next/icons'
import { useAppStore } from '@/stores/app.js'
import uploadOnceFile from '@/components/upload/uploadOnceFile.vue'
import { createMerchant, updateMerchant, getMerchantDetail, getMerchantPageList } from '@/api/app/merchant.js'
import companySelect from '@/components/select/companySelect.vue'
import { channelKV } from '../enmu.js'

const { message } = App.useApp()

const props = defineProps({
  visible: { type: Boolean, default: false },
  scope: { type: String, default: 'enterprise' },
  merchantId: { type: [String, Number], default: '' }
})

const emit = defineEmits(['update:visible', 'success'])

const appStore = useAppStore()
const isPlatform = computed(() => appStore.isPlatform)
const formRef = ref(null)
const submitting = ref(false)
const originalCompanyId = ref('') // 编辑时记录原始企业ID，提交时强制使用，不允许更改

const drawerVisible = computed({
  get: () => props.visible,
  set: (val) => emit('update:visible', val)
})

// 选择归属企业后刷新渠道禁用列表
const onCompanyChange = () => {
  fetchDisabledChannels()
}

// 支付渠道禁用
const disabledChannels = ref([])
const fetchDisabledChannels = async () => {
  try {
    if (props.scope === 'platform') {
      const res = await getMerchantPageList({ companyId: '0', page: 1, pageSize: 100 })
      if (res.code === 0 && res.data) {
        const channels = (res.data.list || []).map(m => m.paymentChannel)
        disabledChannels.value = props.merchantId
          ? channels.filter(c => c !== formData.value.paymentChannel)
          : channels
      }
    } else {
      // 企业级商户号：不限制（允许多个同渠道）
    }
  } catch (error) {
    console.error('获取已配置渠道失败:', error)
  }
}

const paymentChannelOptions = computed(() => {
  return Object.entries(channelKV).map(([value, label]) => ({
    label,
    value: parseInt(value),
    disabled: disabledChannels.value.includes(parseInt(value))
  }))
})

const defaultAccountConfig = () => ({
  wechat: { appid: '', merchantId: '', planId: '', clientSecret: '', apicert: '', platform: 2 },
  alipay: { appId: '', privateKey: '', publicKey: '', platform: 1 },
  paypal: { appId: '', clientId: '', clientSecret: '', platform: 3 },
  applePay: { issuerId: '', keyId: '', p8PrivateKey: '', clientSecret: '', platform: 5 },
  googlePay: { clientEmail: '', privateKey: '', platform: 4 },
  payssion: { apiKey: '', secureKey: '', platform: 8 },
  wechatMiniProgram: { apiV3Key: '', merchantCert: '', merchantId: '', merchantSerialNo: '', miniProgramAppId: '', platformCert: '', publicKeyId: '', platform: 21 },
  zarinpal: { merchantId: '', platform: 9 },
  airwallex: { apiKey: '', clientId: '', platform: 10 },
  stripe: { publicKey: '', secretKey: '', platform: 12 },
  fuiou: { merchantId: '', orderPrefix: '', secretKey: '', wechatAppId: '', platform: 13 }
})

const formData = ref({
  merchantName: '',
  paymentChannel: undefined,
  feeRate: null,
  fixedFeeCny: 0,
  fixedFeeUsd: 0,
  companyId: '',
  accountConfig: defaultAccountConfig()
})

const rules = computed(() => {
  const base = {
    merchantName: [{ required: true, message: '请输入商户名称', trigger: 'blur' }],
    paymentChannel: [{ required: true, message: '请选择支付渠道', trigger: 'change' }]
  }
  if (props.scope === 'platform') {
    base.feeRate = [{ required: true, message: '请输入支付费率', trigger: 'blur' }]
  }
  if (props.scope === 'enterprise' && isPlatform.value) {
    base.companyId = [{ required: true, message: '请选择归属企业', trigger: 'change' }]
  }
  return base
})

const channelConfigKeyMap = {
  1: 'alipay', 2: 'wechat', 3: 'paypal', 4: 'googlePay', 5: 'applePay',
  8: 'payssion', 9: 'zarinpal', 10: 'airwallex', 12: 'stripe', 13: 'fuiou',
  21: 'wechatMiniProgram'
}

const fetchMerchantDetail = async () => {
  if (!props.merchantId) return
  try {
    const res = await getMerchantDetail(props.merchantId)
    if (res.code === 0 && res.data) {
      originalCompanyId.value = res.data.companyId || ''
      formData.value.merchantName = res.data.merchantName || ''
      formData.value.paymentChannel = res.data.paymentChannel || ''
      formData.value.feeRate = parseFloat(((res.data.feeRate || 0) * 100).toFixed(2))
      formData.value.fixedFeeCny = (res.data.fixedFeeCny || 0) / 100
      formData.value.fixedFeeUsd = (res.data.fixedFeeUsd || 0) / 100
      formData.value.companyId = res.data.companyId || ''
      let accountConfig = res.data.accountConfig
      accountConfig = typeof accountConfig === 'string' ? JSON.parse(accountConfig) : accountConfig
      const defaults = defaultAccountConfig()
      for (const key of Object.keys(defaults)) {
        const remote = accountConfig?.[key] || {}
        formData.value.accountConfig[key] = { ...defaults[key], ...remote, platform: defaults[key].platform }
      }
      fetchDisabledChannels()
    }
  } catch (error) {
    console.error('获取商户详情失败:', error)
    message.error('获取商户详情失败')
  }
}

const handleSubmit = async () => {
  if (!formRef.value) return
  try {
    await formRef.value.validate()
  } catch {
    return
  }
  submitting.value = true
  try {
    const channel = formData.value.paymentChannel
    const configKey = channelConfigKeyMap[channel]
    const accountConfig = configKey
      ? { [configKey]: formData.value.accountConfig[configKey] }
      : {}

    const submitData = {
      merchantName: formData.value.merchantName,
      accountConfig,
      feeRate: formData.value.feeRate != null
        ? parseFloat((formData.value.feeRate / 100).toFixed(4))
        : 0,
      fixedFeeCny: Math.round((formData.value.fixedFeeCny || 0) * 100),
      fixedFeeUsd: Math.round((formData.value.fixedFeeUsd || 0) * 100)
    }

    // 编辑时：支付渠道与 companyId 均不允许更改
    if (props.merchantId) {
      submitData.companyId = originalCompanyId.value
    } else {
      submitData.paymentChannel = channel
      if (props.scope === 'platform') {
        submitData.companyId = '0'
      } else if (props.scope === 'enterprise' && isPlatform.value) {
        submitData.companyId = formData.value.companyId
      }
    }

    let res
    if (props.merchantId) {
      res = await updateMerchant({ ...submitData, id: parseInt(props.merchantId) })
    } else {
      res = await createMerchant(submitData)
    }
    if (res.code === 0) {
      message.success(props.merchantId ? '保存成功' : '创建成功')
      emit('success')
      handleCancel()
    }
  } catch (error) {
    console.error('提交失败:', error)
    message.error('提交失败')
  } finally {
    submitting.value = false
  }
}

const handleCancel = () => {
  emit('update:visible', false)
}

// 打开时初始化
watch(() => props.visible, (val) => {
  if (val) {
    if (props.merchantId) {
      fetchMerchantDetail()
    } else {
      originalCompanyId.value = ''
      formData.value = {
        merchantName: '',
        paymentChannel: undefined,
        feeRate: null,
        fixedFeeCny: 0,
        fixedFeeUsd: 0,
        companyId: '',
        accountConfig: defaultAccountConfig()
      }
      fetchDisabledChannels()
    }
  }
})
</script>

<style scoped lang="scss">
</style>

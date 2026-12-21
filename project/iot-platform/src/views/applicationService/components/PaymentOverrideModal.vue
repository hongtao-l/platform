<template>
  <a-modal v-model:open="visible" :title="isEdit ? '编辑区域配置' : '添加区域配置'" :width="460" destroy-on-hidden>
    <a-spin :spinning="loading">
      <a-form ref="formRef" :model="form" :label-col="{ flex: '100px' }" layout="horizontal">
        <!-- 国家选择 -->
        <a-form-item label="国家/区域" required>
          <a-select v-model:value="form.countryCode" show-search :filter-option="filterCountry" placeholder="请选择国家"
            :disabled="isEdit" style="width: 100%;" :options="countryOptions" />
        </a-form-item>

        <!-- 支付模式 -->
        <a-form-item label="支付方式" required>
          <a-radio-group v-model:value="form.paymentMode" :options="paymentModeOptions" />
        </a-form-item>

        <!-- 自定义模式 — 支付渠道配置 -->
        <template v-if="form.paymentMode === 1">
          <!-- 企业自收款 -->
          <template v-if="props.paymentMethod === 1">
            <a-form-item label="商户号">
              <div class="merchant-container">
                <div v-for="(account, index) in form.paymentAccounts" :key="index" class="merchant-item">
                  <a-select v-model:value="account.paymentChannel" :options="channelOptions" placeholder="请选择支付渠道"
                    style="width: 150px;" @change="handleChannelSelectChange(index)" />
                  <a-select v-model:value="account.merchantNo" :options="getAccountsByChannel(account.paymentChannel)"
                    placeholder="请选择商户号" style="width: 150px;" />
                  <a-button type="text" danger @click="handleRemoveAccount(index)"><template #icon><DeleteOutlined /></template></a-button>
                </div>
                <a-button type="primary" @click="handleAddAccount"><template #icon><PlusOutlined /></template>添加商户号</a-button>
              </div>
            </a-form-item>
          </template>

          <!-- 平台代收款 -->
          <template v-if="props.paymentMethod === 2">
            <a-form-item label="平台商户号">
              <div v-for="channelGroup in props.platformMerchantList" :key="channelGroup.paymentChannel"
                class="platform-merchant-item">
                <a-checkbox
                  :checked="isChannelChecked(channelGroup.paymentChannel)"
                  @change="(e) => handleChannelCheck(e.target.checked, channelGroup)">
                  {{ channelGroup.label || getPaymentChannelLabel(channelGroup.paymentChannel) }}
                </a-checkbox>
              </div>
            </a-form-item>
          </template>
        </template>
      </a-form>
    </a-spin>

    <template #footer>
      <a-button @click="visible = false"><template #icon><CloseOutlined /></template>取消</a-button>
      <a-button type="primary" @click="handleConfirm"><template #icon><CheckOutlined /></template>保存</a-button>
    </template>
  </a-modal>
</template>

<script setup>
import { ref, reactive, computed, watch, nextTick } from 'vue'
import { App } from 'antdv-next'
import { PlusOutlined, DeleteOutlined, CloseOutlined, CheckOutlined } from '@antdv-next/icons'
import { channelKV } from '../merchant/enmu.js'

const { message } = App.useApp()

const props = defineProps({
  countryList: { type: Array, default: () => [] },
  usedCountries: { type: Array, default: () => [] },
  editData: { type: Object, default: null },
  paymentMethod: { type: Number, default: null },
  merchantList: { type: Array, default: () => [] },
  platformMerchantList: { type: Array, default: () => [] },
})

const visible = defineModel({ type: Boolean, default: false })
const emit = defineEmits(['confirm'])

const formRef = ref(null)
const loading = ref(false)

const isEdit = computed(() => !!props.editData)

const form = reactive({
  countryCode: '',
  paymentMode: 1,
  paymentAccounts: [],
})

const paymentModeOptions = [
  { label: '自定义支付方式', value: 1 },
  { label: '不配置支付（该国家用户不可购买）', value: 2 },
]

const countryOptions = computed(() => {
  return props.countryList.map(c => ({
    label: c.name,
    value: c.code,
    disabled: props.usedCountries.includes(c.code),
  }))
})

const filterCountry = (input, option) => {
  return option.label.toLowerCase().includes(input.toLowerCase())
}

const channelOptions = computed(() => {
  return props.merchantList.map(m => ({ label: m.label, value: m.paymentChannel }))
})

// 重置表单
const resetForm = () => {
  form.countryCode = ''
  form.paymentMode = 1
  form.paymentAccounts.splice(0, form.paymentAccounts.length)
}

// 填充编辑数据
const fillEditData = (data) => {
  if (!data) return
  form.countryCode = data.countryCode || ''
  form.paymentMode = data.paymentMode || 1
  form.paymentAccounts.splice(0, form.paymentAccounts.length)
  if (data.paymentAccounts?.length) {
    // 注意：平台代收款(2)保存的是平台商户号，需用 platformMerchantList 校验，否则回显会被全部过滤掉
    const groups = props.paymentMethod === 2 ? props.platformMerchantList : props.merchantList
    const activeSet = new Set()
    for (const g of groups) { 
      for (const m of g.merchantList || []) { activeSet.add(m.merchantNo) }
    }
    form.paymentAccounts = data.paymentAccounts.map(a => ({
      paymentChannel: a.paymentChannel,
      merchantNo: a.merchantNo || '',
    })).filter(a => !a.merchantNo || activeSet.has(a.merchantNo))
  }
}

// 用 watch 代替 @open 事件，确保 props.editData 已更新
watch(visible, (val) => {
  if (val) {
    nextTick(() => {
      resetForm()
      if (props.editData) {
        fillEditData(props.editData)
      }
    })
  }
})

const getAccountsByChannel = (paymentChannel) => {
  const merchant = props.merchantList.find(m => m.paymentChannel === paymentChannel)
  return (merchant?.merchantList || []).map(m => ({ label: m.merchantName, value: m.merchantNo }))
}

const isChannelChecked = (paymentChannel) => {
  return form.paymentAccounts.some(item => item.paymentChannel === paymentChannel)
}

const handleChannelSelectChange = (index) => {
  form.paymentAccounts[index].merchantNo = ''
}

const handleAddAccount = () => {
  form.paymentAccounts.push({ paymentChannel: null, merchantNo: '' })
}

const handleRemoveAccount = (index) => {
  form.paymentAccounts.splice(index, 1)
}

const handleChannelCheck = (checked, channelGroup) => {
  if (checked) {
    if (channelGroup.merchantList && channelGroup.merchantList.length > 0) {
      form.paymentAccounts.push({
        paymentChannel: channelGroup.paymentChannel,
        merchantNo: channelGroup.merchantList[0].merchantNo,
      })
    } else {
      form.paymentAccounts.push({
        paymentChannel: channelGroup.paymentChannel,
        merchantNo: '',
      })
    }
  } else {
    const index = form.paymentAccounts.findIndex(item =>
      item.paymentChannel === channelGroup.paymentChannel
    )
    if (index > -1) form.paymentAccounts.splice(index, 1)
  }
}

const getPaymentChannelLabel = (channel) => {
  return channelKV[channel] || '未知'
}

const handleConfirm = () => {
  if (!form.countryCode) {
    message.warning('请选择国家/区域')
    return
  }
  // 自定义模式下校验
  if (form.paymentMode === 1) {
    const validAccounts = form.paymentAccounts.filter(a => a.paymentChannel)
    if (validAccounts.length === 0) {
      message.warning('请至少选择一个支付渠道')
      return
    }
    if (props.paymentMethod === 1) {
      const invalid = validAccounts.find(a => !a.merchantNo)
      if (invalid) {
        message.warning('请为已选择的支付渠道选择商户号')
        return
      }
    }
  }
  emit('confirm', {
    countryCode: form.countryCode,
    paymentMode: form.paymentMode,
    paymentAccounts: form.paymentMode === 1
      ? form.paymentAccounts.filter(a => a.paymentChannel && a.merchantNo)
      : [],
  })
  visible.value = false
}
</script>

<style scoped>
.merchant-container {
  width: 100%;
}
.merchant-item {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 10px;
}
.platform-merchant-item {
  margin-bottom: 8px;
}
</style>

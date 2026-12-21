<template>
  <a-drawer v-model:open="visible" :title="props.platformId ? '编辑版本' : '创建新版本'" :size="720" destroy-on-hidden
    @close="handleCancel">
    <a-form ref="formRef" :model="formData" :rules="rules" :label-col="{ flex: '120px' }" label-wrap
      layout="horizontal" class="version-form">
      <!-- 系统平台 -->
      <a-form-item label="系统平台" name="platformType">
        <a-select v-model:value="formData.platformType" :options="platformTypeOptions" placeholder="请选择系统平台"
          style="width: 100%;" />
      </a-form-item>

      <!-- 应用包名：与系统生成的 AppID 分离。必填、不做格式校验、允许重复 -->
      <a-form-item label="应用包名" name="packageName">
        <a-input v-model:value="formData.packageName" :placeholder="packageNamePlaceholder" :maxlength="100" allow-clear />
      </a-form-item>

      <!-- AppID：创建时由接口预生成、可修改但位数固定；编辑时只读 -->
      <a-form-item v-if="!props.platformId" label="AppID" name="appId">
        <div class="flex items-center gap-8 w-full">
          <a-input v-model:value="formData.appId" :maxlength="appIdLength || undefined"
            :placeholder="appIdLoading ? '正在获取 AppID…' : '请输入 AppID'" allow-clear
            style="font-family: monospace;" />
          <a-button type="link" size="small" class="p-0" :loading="appIdLoading" @click="handleRegenerateAppId">
            重新生成
          </a-button>
        </div>
        <div class="text-gray-400 text-12 mt-4">
          AppID 长度固定为 {{ appIdLength || '—' }} 位，可修改内容
        </div>
      </a-form-item>

      <!-- 编辑态：AppID 创建后不可修改，仅展示 + 复制 -->
      <a-form-item v-else label="AppID">
        <div class="flex items-center gap-8">
          <span style="font-family: monospace;">{{ platformAppId || '—' }}</span>
          <a-button v-if="platformAppId" type="link" size="small" class="p-0" @click="handleCopyAppId">复制</a-button>
        </div>
      </a-form-item>

      <!-- 上架区域 -->
      <a-form-item label="上架区域" name="region">
        <div>
          <a-radio-group v-model:value="formData.region" :options="regionOptions" />
          <div v-if="formData.region === 1" class="mt-12">
            <a-alert type="info" class="mt-12">
              <template #title>
                <div style="font-size: 13px; color: #606266;">
                  <div>
                    <span style="color: #f56c6c;">如果公司业务都是在中国大陆地区，</span>
                    <span style="color: #f56c6c; font-weight: 600;">推荐选择此方案。</span>
                  </div>
                  <div style="margin-bottom: 8px;">针对移动端提供安装包：</div>
                  <div style="margin-left: 20px;">
                    <div>iOS安装包：<span style="font-weight: 500;">中国大陆版</span></div>
                    <div>Android安装包：<span style="font-weight: 500;">中国大陆版</span></div>
                  </div>
                </div>
              </template>
            </a-alert>
          </div>
          <div v-if="formData.region === 2" class="mt-12">
            <a-alert type="info" class="mt-12">
              <template #title>
                <div style="font-size: 13px; color: #606266;">
                  <div>
                    <span style="color: #f56c6c;">如果公司业务都是在非中国大陆地区，</span>
                    <span style="color: #f56c6c; font-weight: 600;">推荐选择此方案。</span>
                  </div>
                  <div style="margin-bottom: 8px;">针对移动端提供安装包：</div>
                  <div style="margin-left: 20px;">
                    <div>iOS安装包：<span style="font-weight: 500;">Apple国际版</span></div>
                    <div>Android安装包：
                      <span style="font-weight: 500;">谷歌国际版</span>
                      <span style="font-weight: 500;">华为国际版</span>
                    </div>
                  </div>
                </div>
              </template>
            </a-alert>
          </div>
          <div v-if="formData.region === 3" class="mt-12">
            <a-alert type="info" class="mt-12">
              <template #title>
                <div style="font-size: 13px; color: #606266;">
                  <div>
                    <span style="color: #f56c6c;">如果公司业务都是在非中国大陆地区，</span>
                    <span style="color: #f56c6c; font-weight: 600;">推荐选择此方案。</span>
                  </div>
                  <div style="margin-bottom: 8px;">针对移动端提供安装包：</div>
                  <div style="margin-left: 20px;">
                    <div>iOS安装包：<span style="font-weight: 500;">全球通用版</span></div>
                    <div>Android安装包：
                      <span style="font-weight: 500;">中国大陆版</span>
                      <span style="font-weight: 500;">境外谷歌版</span>
                      <span style="font-weight: 500;">境外华为版</span>
                    </div>
                  </div>
                </div>
              </template>
            </a-alert>
          </div>
        </div>
      </a-form-item>

      <!-- 收款方式 -->
      <a-form-item label="收款方式">
        <span>{{ getPaymentMethodText(formData.paymentMethod) }}</span>
      </a-form-item>
      <!-- 商户号 -->
      <a-form-item label="商户号" required v-if="formData.paymentMethod === 1">
        <div class="merchant-container">
          <div v-for="(account, index) in formData.paymentAccounts" :key="index" class="merchant-item">
            <a-select v-model:value="account.paymentChannel" :options="paymentChannelOptions" placeholder="请选择支付渠道"
              style="width: 150px;" @change="handleChannelSelectChange(index)" />
            <a-select v-model:value="account.merchantNo" :options="getAccountsByChannel(account.paymentChannel)"
              placeholder="请选择商户号" style="width: 140px;" />
            <a-button
              v-if="account.paymentChannel && getAccountsByChannel(account.paymentChannel).length === 0"
              type="link" size="small" class="p-0" @click="handleAddAccount">
              <template #icon><PlusOutlined /></template>还没账号？前往添加>>
            </a-button>
            <a-button type="text" danger @click="handleRemoveAccount(index)"><template #icon><DeleteOutlined /></template></a-button>
          </div>
          <a-button type="primary" @click="handleAddPaymentAccount"><template #icon><PlusOutlined /></template>添加商户号</a-button>
        </div>
      </a-form-item>
      <!-- 平台商户号（平台代收款）-->
      <a-form-item label="平台商户号" required v-if="formData.paymentMethod === 2">
        <div class="platform-merchant-container" v-for="channelGroup in platformMerchantList"
          :key="channelGroup.paymentChannel">
          <a-checkbox
            :checked="isChannelChecked(channelGroup.paymentChannel)"
            @change="(e) => handleChannelCheck(e.target.checked, channelGroup)">
            {{ getPaymentChannelText(channelGroup.paymentChannel) }}
          </a-checkbox>
        </div>
      </a-form-item>
    </a-form>

    <template #footer>
      <a-button @click="handleCancel"><template #icon><CloseOutlined /></template>取消</a-button>
      <a-button type="primary" @click="handleSubmit"><template #icon><CheckOutlined /></template>保存</a-button>
    </template>
  </a-drawer>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { App } from 'antdv-next'
import { PlusOutlined, DeleteOutlined, CheckOutlined, CloseOutlined } from '@antdv-next/icons'
import { useRouter } from 'vue-router'
import { createSystemPlatform, getAppDetail, getGeneratedAppId, getSystemPlatformDetail, updateSystemPlatform } from '@/api/app/index.js'
import { getMerchantList, getPlatformMerchantList } from '@/api/app/merchant.js'
import { channelKV, platformTypeKV, Ragionkv } from './merchant/enmu.js'
import { validateAppId } from './appId.js'

const { message } = App.useApp()

const props = defineProps({
  appCode: { type: [String, Number], default: '' },
  id: { type: [String, Number], default: '' },
  platformId: { type: [String, Number], default: '' }
})

const visible = defineModel({ type: Boolean, default: false })
const emit = defineEmits(['success'])

const router = useRouter()
const formRef = ref(null)

const formData = ref({
  platformType: null,
  appId: '',
  packageName: '',
  region: 1,
  paymentMethod: 1,
  paymentAccounts: [],
})

// 当前平台的 AppID（系统生成，只读）
const platformAppId = ref('')
// 接口预生成的 AppID 位数：创建态下用户只能修改内容、不能改变位数
const appIdLength = ref(0)
const appIdLoading = ref(false)

const resetForm = () => {
  formData.value = {
    platformType: null,
    appId: '',
    packageName: '',
    region: 1,
    paymentMethod: 1,
    paymentAccounts: [],
  }
  platformAppId.value = ''
  appIdLength.value = 0
}

// 包名输入提示按平台类型差异化（不做格式校验，仅引导）
const packageNamePlaceholder = computed(() => {
  const map = {
    1: '请输入 Bundle ID，如 com.example.app',
    2: '请输入应用包名，如 com.example.app',
    3: '请输入小程序 AppID，如 wx1234567890abcdef',
    4: '请输入应用包名',
    5: '请输入 Bundle ID',
    6: '请输入应用 ID',
    7: '请输入域名，如 www.example.com',
    8: '请输入应用包名，如 com.example.app',
  }
  return map[formData.value.platformType] || '请输入应用包名'
})

// 系统平台选项
const platformTypeOptions = computed(() => {
  return Object.entries(platformTypeKV).map(([value, label]) => ({ label, value: Number(value) }))
})

// 上架区域选项
const regionOptions = [
  { label: '仅在中国大陆使用', value: 1 },
  { label: '非中国大陆使用', value: 2 },
  { label: '全球通用', value: 3 },
]

// 收款方式映射
const getPaymentMethodText = (method) => {
  const map = { 1: '企业自收款', 2: '平台代收款' }
  return map[method] || '未知'
}

// 平台商户号列表
const platformMerchantList = ref([])

// 商户号配置列表
const rawPaymentAccounts = ref([])

const merchantList = ref(
  Object.keys(channelKV).map(e => ({
    label: channelKV[e],
    paymentChannel: parseInt(e),
    merchantList: []
  }))
)

const paymentChannelOptions = computed(() => {
  return merchantList.value.map(m => ({ label: m.label, value: m.paymentChannel }))
})

const handleAddPaymentAccount = () => {
  formData.value.paymentAccounts.push({ merchantNo: '', paymentChannel: null })
}

const handleRemoveAccount = (index) => {
  formData.value.paymentAccounts.splice(index, 1)
}

const getAccountsByChannel = (paymentChannel) => {
  const merchant = merchantList.value.find(m => m.paymentChannel === paymentChannel)
  return (merchant?.merchantList || []).map(m => ({ label: m.merchantName, value: m.merchantNo }))
}

const handleChannelSelectChange = (index) => {
  formData.value.paymentAccounts[index].merchantNo = ''
}

// 动态规则：包名统一必填，不做任何格式校验
const rules = computed(() => {
  const baseRules = {
    platformType: [{ required: true, message: '请选择系统平台', trigger: 'change' }],
    packageName: [
      {
        // 单条规则同时承担「必填」与「trim 后非空」：
        // 拆成 required + validator 两条会同时触发，界面上出现两行「请输入…」
        required: true,
        validator: (_rule, value) => {
          if (value == null || String(value).trim() === '') {
            return Promise.reject('请输入应用包名')
          }
          return Promise.resolve()
        },
        trigger: 'blur'
      }
    ]
  }
  // 创建态：AppID 由接口预生成，可改内容但不能改位数（编辑态不校验）
  if (!props.platformId) {
    baseRules.appId = [
      {
        required: true,
        validator: (_rule, value) => {
          const err = validateAppId(value, appIdLength.value)
          return err ? Promise.reject(err) : Promise.resolve()
        },
        trigger: 'blur'
      }
    ]
  }
  return baseRules
})

// 复制 AppID
const handleCopyAppId = async () => {
  if (!platformAppId.value) return
  try {
    await navigator.clipboard.writeText(platformAppId.value)
    message.success('已复制 AppID')
  } catch {
    message.error('复制失败，请手动选择复制')
  }
}

// 获取接口预生成的 AppID（创建态默认填充，仅生成不落库）
const fetchGeneratedAppId = async () => {
  appIdLoading.value = true
  try {
    const res = await getGeneratedAppId()
    if (res?.code === 0 && res.data?.appId) {
      formData.value.appId = res.data.appId
      // 以接口返回字符串的真实长度锁定输入位数
      appIdLength.value = res.data.appId.length
    } else {
      message.error('获取 AppID 失败，请重试')
    }
  } catch (error) {
    console.error('获取 AppID 失败:', error)
    message.error('获取 AppID 失败，请重试')
  } finally {
    appIdLoading.value = false
  }
}

// 重新生成：替换当前值，位数按新返回值重新锁定
const handleRegenerateAppId = () => {
  fetchGeneratedAppId()
}

const handleSubmit = async () => {
  if (!formRef.value) return
  if (!props.appCode) {
    message.error('缺少应用标识')
    return
  }

  try {
    await formRef.value.validate()
  } catch {
    return
  }

  if (formData.value.paymentMethod === 1 && formData.value.paymentAccounts.length === 0) {
    message.warning('请至少添加一个商户号')
    return
  }

  const noChannelIndex = formData.value.paymentAccounts.findIndex(item => !item.paymentChannel)
  if (noChannelIndex > -1) {
    message.warning(`第${noChannelIndex + 1}行：请选择支付渠道`)
    return
  }

  const noMerchantAccount = formData.value.paymentAccounts.find(item => item.paymentChannel && !item.merchantNo)
  if (noMerchantAccount) {
    const merchantInfo = merchantList.value.find(m => m.paymentChannel === noMerchantAccount.paymentChannel)
    message.warning(`${merchantInfo?.label || '该支付渠道'}：请选择商户号`)
    return
  }

  let validAccounts = formData.value.paymentAccounts.filter(item => item.paymentChannel && item.merchantNo)
  if (validAccounts.length === 0) {
    message.warning(formData.value.paymentMethod === 1 ? '请至少选择一个支付渠道和商户号' : '请至少选择一个平台商户号')
    return
  }

  const submitData = {
    appCode: props.appCode,
    companyId: appDetail.value?.companyId,
    appId: formData.value.appId,
    packageName: (formData.value.packageName || '').trim(),
    paymentMethod: formData.value.paymentMethod,
    platformType: formData.value.platformType,
    region: formData.value.region,
    paymentAccounts: validAccounts
  }

  try {
    if (props.platformId) {
      submitData.id = parseInt(props.platformId)
      const res = await updateSystemPlatform(submitData)
      if (res.code === 0) {
        message.success('编辑成功')
        visible.value = false
        emit('success')
      }
    } else {
      const res = await createSystemPlatform(submitData)
      if (res.code === 0) {
        message.success('创建成功')
        visible.value = false
        emit('success')
      }
    }
  } catch (error) {
    console.error('操作失败:', error)
    message.error('操作失败')
  }
}

const handleCancel = () => {
  visible.value = false
}

const handleAddAccount = () => {
  router.push('/applicationService/merchant/create')
}

const getPaymentChannelText = (channel) => {
  const merchant = merchantList.value.find(m => m.paymentChannel === channel)
  return merchant?.label || '未知'
}

const fetchPlatformMerchantList = async () => {
  try {
    const res = await getPlatformMerchantList()
    if (res?.code === 0 && res.data?.paymentChannelList) {
      platformMerchantList.value = res.data.paymentChannelList
    }
  } catch (error) {
    console.error('获取平台商户号列表失败:', error)
  }
}

const isChannelChecked = (paymentChannel) => {
  return formData.value.paymentAccounts.some(item => item.paymentChannel === paymentChannel)
}

const handleChannelCheck = (checked, channelGroup) => {
  if (checked) {
    if (channelGroup.merchantList && channelGroup.merchantList.length > 0) {
      formData.value.paymentAccounts.push({
        paymentChannel: channelGroup.paymentChannel,
        merchantNo: channelGroup.merchantList[0].merchantNo
      })
    }
  } else {
    const index = formData.value.paymentAccounts.findIndex(item =>
      item.paymentChannel === channelGroup.paymentChannel
    )
    if (index > -1) formData.value.paymentAccounts.splice(index, 1)
  }
}

const fetchMerchantList = async () => {
  try {
    const params = {}
    if (appDetail.value?.companyId) params.companyId = appDetail.value.companyId
    const res = await getMerchantList(params)
    if (res?.code === 0 && res.data?.paymentChannelList) {
      res.data.paymentChannelList.forEach(channel => {
        const merchant = merchantList.value.find(m => m.paymentChannel === channel.paymentChannel)
        if (merchant && channel.merchantList) {
          merchant.merchantList = channel.merchantList
        }
      })
    }
  } catch (error) {
    console.error('获取商户号列表失败:', error)
  }
}

const appDetail = ref()

const fetchAppDetail = async () => {
  if (!props.id) return
  try {
    const res = await getAppDetail(props.id)
    if (res?.code === 0 && res.data) {
      formData.value.paymentMethod = res.data.paymentMethod || 1
      appDetail.value = res.data
      if (formData.value.paymentMethod === 1) {
        await fetchMerchantList()
      } else if (formData.value.paymentMethod === 2) {
        await fetchPlatformMerchantList()
      }
    }
  } catch (error) {
    console.error('获取应用详情失败:', error)
  }
}

const fetchPlatformDetail = async () => {
  if (!props.platformId) return
  try {
    const res = await getSystemPlatformDetail(props.platformId)
    if (res?.code === 0 && res.data) {
      const detail = res.data
      formData.value.platformType = detail.platformType
      formData.value.region = detail.region
      formData.value.paymentMethod = detail.paymentMethod || 1
      formData.value.packageName = detail.packageName || ''
      platformAppId.value = detail.appId || ''

      // 历史数据包名为空：提示补录（AppID 不可修改）
      if (!detail.packageName) {
        message.info('该平台为历史数据，包名待补充，请填写后保存')
      }

      if (detail.paymentAccounts?.length > 0) {
        rawPaymentAccounts.value = detail.paymentAccounts.map(acc => ({
          paymentChannel: acc.paymentChannel,
          merchantNo: acc.merchantNo
        }))
      }
    }
  } catch (error) {
    console.error('获取平台详情失败:', error)
    message.error('获取平台详情失败')
  }
}

// 抽屉打开时加载数据
watch(visible, async (val) => {
  if (val) {
    resetForm()
    rawPaymentAccounts.value = []
    await fetchAppDetail()
    if (props.platformId) {
      await fetchPlatformDetail()
    } else {
      // 创建态：接口预生成 AppID 并默认填充
      await fetchGeneratedAppId()
    }
    // 等 detail + merchantList 都就绪后再过滤赋值，避免闪烁
    const activeSet = new Set()
    for (const g of merchantList.value) {
      for (const m of g.merchantList || []) { activeSet.add(m.merchantNo) }
    }
    formData.value.paymentAccounts = rawPaymentAccounts.value.filter(a => !a.merchantNo || activeSet.has(a.merchantNo))
  }
})
</script>

<style scoped lang="scss">
.version-form {
  max-width: 100%;
}

.merchant-container {
  width: 100%;

  .merchant-item {
    display: flex;
    align-items: center;
    gap: 16px;
    margin-bottom: 16px;
  }
}

.platform-merchant-container {
  width: 100%;
}
</style>

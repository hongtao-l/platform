<template>
  <a-drawer v-model:open="visible" title="配置支付" :size="640" :mask="{ closable: false }" destroy-on-hidden>
    <div v-if="paymentMethod == null" class="text-center py-40">
      <a-empty description="收款方式信息异常，请联系管理员" />
    </div>

    <a-spin v-else :spinning="loading">
      <a-form ref="formRef" :model="formData" :label-col="{ flex: '120px' }" layout="horizontal">
        <!-- 版本信息（只读） -->
        <div class="platform-info-bar">
          <div class="info-row">
            <span class="info-label">系统平台</span>
            <span class="info-value">{{ platformTypeName || '—' }}</span>
          </div>
          <div class="info-row">
            <span class="info-label">应用包名</span>
            <span class="info-value">{{ platformPackageName || '待补充' }}</span>
          </div>
          <div class="info-row">
            <span class="info-label">AppID</span>
            <span class="info-value" style="font-family: monospace;">{{ platformIdentifier || '—' }}</span>
          </div>
          <div class="info-row">
            <span class="info-label">收款方式</span>
            <a-tag>{{ getPaymentMethodText(paymentMethod) }}</a-tag>
          </div>
        </div>

        <!-- 默认支付方式 -->
        <div class="section-header">默认支付方式</div>

        <!-- 企业自收款 -->
        <template v-if="paymentMethod === 1">
          <a-form-item label="商户号">
            <div class="merchant-container">
              <div v-for="(account, index) in formData.paymentAccounts" :key="index" class="merchant-item">
                <a-select v-model:value="account.paymentChannel" :options="getChannelOptions(index)" placeholder="请选择支付渠道"
                  style="width: 150px;" @change="handleChannelSelectChange(index)" />
                <a-select v-model:value="account.merchantNo" :options="getAccountsByChannel(account.paymentChannel)"
                  placeholder="请选择商户号" style="width: 150px;"
                  :class="{ 'is-error': account.paymentChannel && !account.merchantNo && showValidation }" />
                <a-button v-if="account.paymentChannel && getAccountsByChannel(account.paymentChannel).length === 0"
                  type="link" size="small" class="p-0" @click="goAddMerchant">
                  <template #icon><PlusOutlined /></template>暂无可用商户号，前往添加>>
                </a-button>
                <span v-if="showValidation && account.paymentChannel && !account.merchantNo"
                  class="error-tip">请选择商户号</span>
                <a-button type="text" danger @click="handleRemoveAccount(index)"><template #icon>
                    <DeleteOutlined />
                  </template></a-button>
              </div>
              <a-button type="primary" @click="handleAddPaymentAccount"><template #icon>
                  <PlusOutlined />
                </template>添加商户号</a-button>
            </div>
          </a-form-item>
        </template>

        <!-- 平台代收款 -->
        <template v-if="paymentMethod === 2">
          <a-form-item label="平台商户号">
            <div class="platform-merchant-container" v-for="channelGroup in platformMerchantList"
              :key="channelGroup.paymentChannel">
              <a-checkbox :checked="isChannelChecked(channelGroup.paymentChannel)"
                @change="(e) => handleChannelCheck(e.target.checked, channelGroup)">
                {{ getPaymentChannelText(channelGroup.paymentChannel) }}
              </a-checkbox>
            </div>
          </a-form-item>
        </template>

        <!-- 区域支付覆盖 -->
        <a-divider />
        <div class="section-header">
          <span>区域支付覆盖（可选）</span>
          <a-button type="link" @click="handleAddOverride"><template #icon>
              <PlusOutlined />
            </template>添加区域配置</a-button>
        </div>
        <div class="override-section">
          <a-table :data-source="formData.paymentOverrides" :columns="overrideColumns" bordered size="small"
            row-key="countryCode" v-if="formData.paymentOverrides.length" :pagination="false">
            <template #bodyCell="{ column, record, index }">
              <template v-if="column.key === 'country'">{{ getCountryName(record.countryCode) }}</template>
              <template v-else-if="column.key === 'payment'">
                <template v-if="record.paymentMode === 2">
                  <a-tag color="error">无支付</a-tag>
                  <span class="text-gray-400 text-12 ml-4">用户不可购买</span>
                </template>
                <template v-else>
                  <a-tag v-for="acc in record.paymentAccounts" :key="acc.paymentChannel" class="mr-4">
                    {{ getPaymentChannelText(acc.paymentChannel) }}
                  </a-tag>
                  <span v-if="!record.paymentAccounts?.length" class="text-gray-400">—</span>
                </template>
              </template>
              <template v-else-if="column.key === 'action'">
                <a-space :size="8">
                  <a-button type="link" size="small" class="p-0" @click="handleEditOverride(index)"><template #icon><EditOutlined /></template>编辑</a-button>
                  <a-popconfirm title="确定要删除该区域配置吗？" @confirm="handleDeleteOverride(index)">
                    <a-button type="link" size="small" class="p-0" danger><template #icon><DeleteOutlined /></template>删除</a-button>
                  </a-popconfirm>
                </a-space>
              </template>
            </template>
          </a-table>
          <div v-else class="empty-hint">暂无区域配置，所有区域使用默认支付方式</div>
          <div v-if="formData.paymentOverrides.length" class="hint-text">
            未配置的区域使用默认支付方式
          </div>
        </div>
      </a-form>
    </a-spin>

    <template #footer>
      <a-button @click="visible = false"><template #icon>
          <CloseOutlined />
        </template>取消</a-button>
      <a-button type="primary" :disabled="paymentMethod == null" :loading="saving" @click="handleSave"><template #icon>
          <CheckOutlined />
        </template>保存</a-button>
    </template>
  </a-drawer>

  <!-- 区域覆盖 Modal -->
  <PaymentOverrideModal v-model="overrideModalVisible" :country-list="countryList" :used-countries="usedCountries"
    :edit-data="editingOverride" :payment-method="paymentMethod" :merchant-list="merchantList"
    :platform-merchant-list="platformMerchantList" @confirm="handleOverrideConfirm" />
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { App } from 'antdv-next'
import { PlusOutlined, DeleteOutlined, CheckOutlined, CloseOutlined, EditOutlined } from '@antdv-next/icons'
import { useRouter } from 'vue-router'
import { getSystemPlatformDetail, updateSystemPlatform } from '@/api/app/index.js'
import { getMerchantList, getPlatformMerchantList } from '@/api/app/merchant.js'
import { getRegionAreaList } from '@/api/common.js'
import { channelKV, platformTypeKV } from '../merchant/enmu.js'
import PaymentOverrideModal from './PaymentOverrideModal.vue'

const { message } = App.useApp()

const props = defineProps({
  platformId: { type: [String, Number], required: true },
})

const visible = defineModel({ type: Boolean, default: false })
const emit = defineEmits(['success'])

const router = useRouter()
const formRef = ref(null)
const loading = ref(false)
const saving = ref(false)
const showValidation = ref(false)

const paymentMethod = ref(null)
const platformCompanyId = ref('')
const platformTypeName = ref('')
const platformIdentifier = ref('')
const platformPackageName = ref('')

const formData = ref({
  paymentAccounts: [],
  paymentOverrides: [],
})

// 区域覆盖
const overrideModalVisible = ref(false)
const editingOverride = ref(null)
const editingOverrideIndex = ref(-1)
const countryList = ref([])

const usedCountries = computed(() => {
  return formData.value.paymentOverrides
    .map((o, i) => i !== editingOverrideIndex.value ? o.countryCode : null)
    .filter(Boolean)
})

const rawPaymentAccounts = ref([])
const rawPaymentOverrides = ref([])

const merchantList = ref(
  Object.keys(channelKV).map(e => ({
    label: channelKV[e],
    paymentChannel: parseInt(e),
    merchantList: [],
  }))
)

const platformMerchantList = ref([])

// 已选择渠道在当前行 disabled（防止重复选择同一支付渠道）
const isChannelSelected = (paymentChannel, currentIndex) => {
  return formData.value.paymentAccounts.some((item, index) =>
    index !== currentIndex && item.paymentChannel === paymentChannel
  )
}

const getChannelOptions = (currentIndex) => {
  return merchantList.value.map(m => ({
    label: m.label,
    value: m.paymentChannel,
    disabled: isChannelSelected(m.paymentChannel, currentIndex),
  }))
}

const overrideColumns = [
  { key: 'country', title: '国家/区域', dataIndex: 'countryCode' },
  { key: 'payment', title: '支付方式', dataIndex: 'paymentAccounts', width: 200 },
  { key: 'action', title: '操作', width: 140 },
]

const getPaymentMethodText = (method) => {
  const map = { 1: '企业自收款', 2: '平台代收款' }
  return map[method] || '未知'
}

const getAccountsByChannel = (paymentChannel) => {
  const merchant = merchantList.value.find(m => m.paymentChannel === paymentChannel)
  return (merchant?.merchantList || []).map(m => ({ label: m.merchantName, value: m.merchantNo }))
}

const handleChannelSelectChange = (index) => {
  formData.value.paymentAccounts[index].merchantNo = ''
}

const handleAddPaymentAccount = () => {
  formData.value.paymentAccounts.push({ merchantNo: '', paymentChannel: null })
}

const handleRemoveAccount = (index) => {
  formData.value.paymentAccounts.splice(index, 1)
}

const isChannelChecked = (paymentChannel) => {
  return formData.value.paymentAccounts.some(item => item.paymentChannel === paymentChannel)
}

const handleChannelCheck = (checked, channelGroup) => {
  if (checked) {
    if (channelGroup.merchantList && channelGroup.merchantList.length > 0) {
      formData.value.paymentAccounts.push({
        paymentChannel: channelGroup.paymentChannel,
        merchantNo: channelGroup.merchantList[0].merchantNo,
      })
    }
  } else {
    const index = formData.value.paymentAccounts.findIndex(item =>
      item.paymentChannel === channelGroup.paymentChannel
    )
    if (index > -1) formData.value.paymentAccounts.splice(index, 1)
  }
}

const getPaymentChannelText = (channel) => {
  const merchant = merchantList.value.find(m => m.paymentChannel === channel)
  return merchant?.label || '未知'
}

const goAddMerchant = () => {
  router.push('/applicationService/merchant')
}

const fetchPlatformDetail = async () => {
  try {
    const res = await getSystemPlatformDetail(props.platformId)
    if (res?.code === 0 && res.data) {
      const detail = res.data
      paymentMethod.value = detail.paymentMethod ?? null
      platformCompanyId.value = detail.companyId || ''
      platformTypeName.value = platformTypeKV[detail.platformType] || '—'
      platformIdentifier.value = detail.appId || '—'
      platformPackageName.value = detail.packageName || ''

      // 暂存原始数据，等 merchantList 加载后再过滤赋值，避免闪烁
      rawPaymentAccounts.value = (detail.paymentAccounts || []).map(a => ({
        paymentChannel: a.paymentChannel,
        merchantNo: a.merchantNo,
      }))
      rawPaymentOverrides.value = (detail.paymentOverrides || []).map(o => ({
        countryCode: o.countryCode,
        paymentMode: o.paymentMode,
        paymentAccounts: (o.paymentAccounts || []).map(a => ({
          paymentChannel: a.paymentChannel,
          merchantNo: a.merchantNo,
        })),
      }))
    } else {
      paymentMethod.value = null
    }
  } catch (error) {
    console.error('获取平台详情失败:', error)
    paymentMethod.value = null
  }
}

const loadMerchantData = async () => {
  if (paymentMethod.value === 1) {
    try {
      const params = {}
      if (platformCompanyId.value) params.companyId = platformCompanyId.value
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
  } else if (paymentMethod.value === 2) {
    try {
      const res = await getPlatformMerchantList()
      if (res?.code === 0 && res.data?.paymentChannelList) {
        platformMerchantList.value = res.data.paymentChannelList
      }
    } catch (error) {
      console.error('获取平台商户号列表失败:', error)
    }
  }
}

// 获取国家中文名
const getCountryName = (code) => {
  return countryList.value.find(c => c.code === code)?.name || code
}

// 添加区域覆盖
const handleAddOverride = () => {
  editingOverride.value = null
  editingOverrideIndex.value = -1
  overrideModalVisible.value = true
}

// 编辑区域覆盖（深拷贝 paymentAccounts 避免和源数据共享引用）
const handleEditOverride = (index) => {
  const src = formData.value.paymentOverrides[index]
  editingOverride.value = {
    countryCode: src.countryCode,
    paymentMode: src.paymentMode,
    paymentAccounts: (src.paymentAccounts || []).map(a => ({ ...a })),
  }
  editingOverrideIndex.value = index
  overrideModalVisible.value = true
}

// 删除区域覆盖
const handleDeleteOverride = (index) => {
  formData.value.paymentOverrides.splice(index, 1)
}

// Modal 确认回调
const handleOverrideConfirm = (data) => {
  if (editingOverrideIndex.value >= 0) {
    formData.value.paymentOverrides[editingOverrideIndex.value] = data
  } else {
    formData.value.paymentOverrides.push(data)
  }
  overrideModalVisible.value = false
}

// 加载国家列表
const loadCountryList = async () => {
  try {
    const res = await getRegionAreaList()
    if (res?.code === 0 && res.data) {
      countryList.value = res.data || []
    }
  } catch (e) {
    console.error('获取国家列表失败:', e)
  }
}

const onOpen = async () => {
  paymentMethod.value = null
  platformTypeName.value = ''
  platformIdentifier.value = ''
  platformPackageName.value = ''
  formData.value.paymentAccounts = []
  formData.value.paymentOverrides = []
  showValidation.value = false
  loading.value = true
  try {
    await fetchPlatformDetail()
    if (paymentMethod.value != null) {
      await loadMerchantData()
      await loadCountryList()
      // 等 detail + merchantList 都就绪后再过滤赋值，避免闪烁
      // 注意：平台代收款(2)保存的是平台商户号，必须用 platformMerchantList 校验，否则回显会被全部过滤掉
      const groups = paymentMethod.value === 2 ? platformMerchantList.value : merchantList.value
      const activeSet = new Set()
      for (const g of groups) {
        for (const m of g.merchantList || []) { activeSet.add(m.merchantNo) }
      }
      formData.value.paymentAccounts = rawPaymentAccounts.value.filter(a => !a.merchantNo || activeSet.has(a.merchantNo))
      formData.value.paymentOverrides = rawPaymentOverrides.value
      rawPaymentAccounts.value = []
      rawPaymentOverrides.value = []
    }
  } finally {
    loading.value = false
  }
}

// 打开抽屉时初始化（勿用 @after-open-change，destroy-on-hidden 下时机不可靠）
watch(visible, (val) => {
  if (val) onOpen()
})

const handleSave = async () => {
  if (paymentMethod.value == null) return
  showValidation.value = true

  if (paymentMethod.value === 1) {
    const invalid = formData.value.paymentAccounts.find(item => item.paymentChannel && !item.merchantNo)
    if (invalid) {
      message.warning('请为已选择的支付渠道选择商户号')
      return
    }
  }

  const validAccounts = formData.value.paymentAccounts.filter(item => item.paymentChannel && item.merchantNo)
  if (validAccounts.length === 0) {
    message.warning(paymentMethod.value === 1 ? '请至少选择一个支付渠道和商户号' : '请至少选择一个平台商户号')
    return
  }

  saving.value = true
  try {
    const res = await updateSystemPlatform({
      id: parseInt(props.platformId),
      paymentAccounts: validAccounts,
      paymentOverrides: formData.value.paymentOverrides,
    })
    if (res.code === 0) {
      message.success('支付配置保存成功')
      visible.value = false
      emit('success')
    }
  } catch (error) {
    console.error('保存支付配置失败:', error)
    message.error('保存支付配置失败')
  } finally {
    saving.value = false
    showValidation.value = false
  }
}
</script>

<style scoped>
.platform-info-bar {
  background: #f5f7fa;
  border-radius: 6px;
  padding: 16px 20px;
  margin-bottom: 24px;
}

.info-row {
  display: flex;
  align-items: center;
  margin-bottom: 10px;
}

.info-row:last-child {
  margin-bottom: 0;
}

.info-label {
  color: #909399;
  font-size: 14px;
  width: 80px;
  flex-shrink: 0;
}

.info-value {
  color: #303133;
  font-size: 14px;
  font-weight: 500;
}

.merchant-container {
  width: 100%;
}

.merchant-item {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
  flex-wrap: wrap;
}

.merchant-item .error-tip {
  color: #f56c6c;
  font-size: 12px;
  margin-left: 4px;
}

.platform-merchant-container {
  margin-bottom: 8px;
}

.is-error :deep(.ant-select-selector) {
  border-color: #f56c6c;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 15px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 16px;
  margin-top: 4px;
}

.override-section {
  margin-bottom: 16px;
}

.empty-hint {
  text-align: center;
  padding: 24px;
  color: #909399;
  font-size: 13px;
  background: #fafafa;
  border-radius: 4px;
}

.hint-text {
  margin-top: 8px;
  color: #909399;
  font-size: 12px;
}
</style>

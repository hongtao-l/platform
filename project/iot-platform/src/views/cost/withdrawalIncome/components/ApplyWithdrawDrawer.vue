<template>
  <a-drawer v-model:open="visible" title="申请提现" :size="600" destroy-on-hidden>
    <a-spin :spinning="loading">
      <!-- 可提现总额 -->
      <div class="mb-24">
        <div class="color-#999 text-14">可提现总额（人民币）</div>
        <div class="color-#e6a23c text-28 font-700 mt-8">¥ {{ fmtCent(availableAmount) }}</div>
      </div>

      <a-divider />

      <!-- 选择账单 -->
      <h4 class="mb-12 font-600">选择账单</h4>
      <a-table ref="tableRef" :data-source="billList" bordered :columns="columns" :scroll="{ y: 300, x: 560 }"
        :row-selection="rowSelection" row-key="billId" :pagination="false">
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'amount'">
            <span class="color-#e6a23c font-600">¥ {{ fmtCent(record.amount) }}</span>
          </template>
        </template>
      </a-table>
      <div class="mt-8 text-14">
        已选金额：<span class="color-#e6a23c font-600">¥ {{ selectedTotal }}</span>
      </div>

      <a-divider />

      <!-- 向平台开票 -->
      <h4 class="mb-12 font-600">向平台开票</h4>
      <a-descriptions :column="1" bordered size="small" :items="invoiceItems" />

      <a-divider />

      <!-- 发票类型 -->
      <a-form layout="vertical">
        <a-form-item label="发票类型" required>
          <a-radio-group v-model:value="expressType" :options="[
            { label: '增值税专用发票（电子）', value: 1 },
            { label: '增值税专用发票（纸质）', value: 2 },
          ]" />
        </a-form-item>
        <template v-if="expressType === 2">
          <a-divider />
          <h4 class="mb-12 font-600">邮寄地址</h4>
          <a-descriptions :column="1" bordered size="small" :items="deliveryItems" />
        </template>
        <a-divider />

        <!-- 上传附件 -->
        <a-form-item :label="expressType === 1 ? '上传发票' : '上传附件'" required>
          <div>
            <uploadImage v-model="attachmentList" :limit="5" accept=".png,.jpg,.jpeg,.pdf" list-type="text" />
            <div v-if="expressType === 2" class="text-12 color-#999 mt-4">请上传发票照片和快递单</div>
          </div>
        </a-form-item>
      </a-form>

      <a-divider />

      <!-- 提现账户 -->
      <h4 class="mb-12 font-600">提现账户</h4>
      <a-descriptions :column="2" bordered size="small" :items="accountItems" />
    </a-spin>

    <template #footer>
      <a-button @click="visible = false">
        <template #icon><CloseOutlined /></template>取消
      </a-button>
      <a-button type="primary" :loading="submitting" :disabled="!selectedRowKeys.length" @click="handleSubmit">
        <template #icon><CheckOutlined /></template>提交申请
      </a-button>
    </template>
  </a-drawer>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { App } from 'antdv-next'
import { CloseOutlined, CheckOutlined } from '@antdv-next/icons'
import { getCanWithdrawList, withdrawApply } from '@/api/fund/index.js'
import { getplatformFapiaoDefault, getPlatformDeliveryAddressDefault } from '@/api/fund/index'
import { accountWithdraw } from '@/api/fund/account.js'
import uploadImage from '@/components/upload/uploadImage.vue'

const { message } = App.useApp()

function fmtCent(val) {
  if (val == null) return '0.00'
  return (Number(val) / 100).toFixed(2)
}

const visible = defineModel({ type: Boolean, default: false })
const emit = defineEmits(['success'])

const loading = ref(false)
const submitting = ref(false)
const billList = ref([])
const selectedRowKeys = ref([])
const invoiceInfo = ref({})
const availableAmount = ref('0.00')
const tableRef = ref()
const expressType = ref(2)
const attachmentList = ref([])
const withdrawAccount = ref({})
const deliveryAddress = ref({})
const deliveryAddressId = ref()

const selectedTotal = computed(() => {
  return (selectedRowKeys.value
    .reduce((s, key) => {
      const r = billList.value.find(b => b.billId === key)
      return s + (parseFloat(r?.amount) || 0)
    }, 0) / 100)
    .toFixed(2)
})

const rowSelection = computed(() => ({
  selectedRowKeys: selectedRowKeys.value,
  onChange: (keys) => { selectedRowKeys.value = keys },
}))

const invoiceItems = computed(() => [
  { key: 'title', label: '发票抬头', content: invoiceInfo.value.title || '-' },
  { key: 'code', label: '纳税人识别号', content: invoiceInfo.value.code || '-' },
  { key: 'bankTitle', label: '开户行', content: invoiceInfo.value.bankTitle || '-' },
  { key: 'bankAccount', label: '银行账号', content: invoiceInfo.value.bankAccount || '-' },
  { key: 'address', label: '注册地', content: invoiceInfo.value.address || '-' },
  { key: 'phone', label: '联系电话', content: invoiceInfo.value.phone || '-' },
])

const deliveryItems = computed(() => [
  { key: 'username', label: '收件人', content: deliveryAddress.value.username || '-' },
  { key: 'phone', label: '联系方式', content: deliveryAddress.value.phone || '-' },
  { key: 'address', label: '收件地址', content: deliveryAddress.value.address || '-' },
])

const accountItems = computed(() => [
  { key: 'title', label: '账户名', content: withdrawAccount.value.accountTitle || '-' },
  { key: 'bank', label: '开户银行', content: withdrawAccount.value.bankTitle || '-' },
  { key: 'code', label: '开户行号', content: withdrawAccount.value.bankCode || '-' },
  { key: 'account', label: '银行账号', content: withdrawAccount.value.bankAccount || '-' },
])

async function loadData() {
  loading.value = true
  selectedRowKeys.value = []
  try {
    // 可提现账单 + 可提现总额
    const billRes = await getCanWithdrawList({ profitCurrency: 'CNY' })
    if (billRes.code === 0) {
      billList.value = billRes.data?.list || []
      availableAmount.value = billRes.data?.totalAmount ?? '0.00'
    }
    // 发票信息
    const invoiceRes = await getplatformFapiaoDefault()
    if (invoiceRes.code === 0) {
      invoiceInfo.value = invoiceRes.data || {}
    }
    // 提现账户
    const accountRes = await accountWithdraw()
    if (accountRes.code === 0) {
      withdrawAccount.value = accountRes.data || {}
    }
    // 平台默认收件地址
    const addressRes = await getPlatformDeliveryAddressDefault()
    if (addressRes.code === 0) {
      deliveryAddressId.value = addressRes.data?.id || 0
      deliveryAddress.value = addressRes.data || {}
    }
  } finally { loading.value = false }
}

async function handleSubmit() {
  if (!selectedRowKeys.value.length) return
  submitting.value = true
  try {
    const res = await withdrawApply({
      accountId: withdrawAccount.value.id,
      billList: selectedRowKeys.value,
      expressType: expressType.value,
      fapiaoFile: JSON.stringify(attachmentList.value),
      fapiaoHeaderId: invoiceInfo.value.id,
      deliveryAddressId: deliveryAddressId.value,
      proofType: 1,
    });

    if (res.code === 0) {
      message.success('提现申请已提交')
      visible.value = false
      emit('success')
    }
  } finally { submitting.value = false }
}

watch(visible, (val) => {
  if (val) { loadData() }
})

watch(expressType, () => {
  attachmentList.value = []
})

const columns = [
  { title: '账单编号', dataIndex: 'serialNumber', key: 'serialNumber', width: 200 },
  { title: '账单周期', dataIndex: 'date', key: 'date', width: 120 },
  { title: '结算金额(CNY)', key: 'amount', width: 160, align: 'right' },
]
</script>

<style scoped>
:deep(.ant-table-wrapper) {
  max-height: 300px;
}
</style>

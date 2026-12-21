<script setup>
import { ref, reactive, computed, watch } from 'vue'
import { App } from 'antdv-next'
import { CloseOutlined, CheckOutlined } from '@antdv-next/icons'
import { backendOpenService, getServiceSkuOptions } from '@/api/serviceMall.js'
import { getDeviceInfo } from '@/api/device/deviceInfo.js'
import { useAppStore } from '@/stores/app.js'
import CompanySelect from '@/components/searchSelect/companySelect.vue'

const { message } = App.useApp()
const appStore = useAppStore()

const show = defineModel('show', { default: false })
const props = defineProps({
  retryData: { type: Object, default: null },
})
const emit = defineEmits(['success'])

const formRef = ref()
const submitting = ref(false)
const skuOptions = ref([])
const result = ref(null)

const form = reactive({
  targetType: 1,
  license: '',
  did: '',
  skuId: '',
  durationDays: null,
  costBearer: 1,
  companyId: '',
})

const rules = computed(() => ({
  license: form.targetType === 1 ? [{ required: true, message: '请输入 License', trigger: 'blur' }] : [],
  did: form.targetType === 2 ? [{ required: true, message: '请输入设备 ID', trigger: 'blur' }] : [],
  skuId: [{ required: true, message: '请选择服务 SKU', trigger: 'change' }],
  durationDays: [{ required: true, message: '请输入开通天数', trigger: 'blur' }],
}))

const drawerTitle = computed(() => (props.retryData?.openNo ? '重新发起开通' : '新增开通'))

const selectedSku = computed(() => skuOptions.value.find(s => s.id === form.skuId) || null)

function formatMoney(fen) {
  return ((Number(fen) || 0) / 100).toLocaleString('zh-CN', {
    minimumFractionDigits: 2, maximumFractionDigits: 2,
  })
}

const estimateCny = computed(() => {
  if (!selectedSku.value || !form.durationDays) return '0.00'
  return formatMoney((selectedSku.value.dailyPriceCny || 0) * Number(form.durationDays || 0))
})
const estimateUsd = computed(() => {
  if (!selectedSku.value || !form.durationDays) return '0.00'
  return formatMoney((selectedSku.value.dailyPriceUsd || 0) * Number(form.durationDays || 0))
})

async function loadSkuOptions() {
  try {
    const res = await getServiceSkuOptions()
    if (res.code === 0) skuOptions.value = res.data?.list || []
  } catch { /* ignore */ }
}

function resetForm() {
  form.targetType = 1
  form.license = ''
  form.did = ''
  form.skuId = ''
  form.durationDays = null
  form.costBearer = 1
  form.companyId = ''
  result.value = null
}

async function handleOpen() {
  resetForm()
  await loadSkuOptions()
  if (props.retryData?.openNo) {
    const d = props.retryData
    form.targetType = d.license ? 1 : 2
    form.license = d.license || ''
    form.did = d.did || ''
    form.skuId = d.skuId
    form.durationDays = d.durationDays
    form.costBearer = d.costType || 1
    form.companyId = d.companyId || ''
  }
  if (!appStore.isPlatform) {
    form.costBearer = 1
    form.companyId = appStore.companyId
  }
}

// License 失焦：带出所属企业，预填扣底价企业（仅快捷操作，可修改）
async function handleLicenseBlur() {
  if (form.targetType !== 1 || !form.license) return
  try {
    const res = await getDeviceInfo(form.license)
    if (res.code === 0 && res.data?.companyId) {
      form.companyId = res.data.companyId
    } else {
      message.warning('未查询到该 License 所属企业')
    }
  } catch {
    message.warning('未查询到该 License 所属企业')
  }
}

async function handleSubmit() {
  try { await formRef.value?.validate() } catch { return }
  if (form.costBearer === 1 && !form.companyId) {
    message.warning('请选择扣底价企业')
    return
  }
  submitting.value = true
  result.value = null
  try {
    const res = await backendOpenService({
      targetType: form.targetType,
      license: form.targetType === 1 ? form.license : '',
      did: form.targetType === 2 ? form.did : '',
      skuId: form.skuId,
      durationDays: Number(form.durationDays),
      costBearer: form.costBearer,
      companyId: form.companyId,
    })
    if (res.code === 0) {
      result.value = res.data
      emit('success')
    }
  } catch { /* ignore */ } finally {
    submitting.value = false
  }
}

watch(show, (val) => {
  if (val) handleOpen()
})
</script>

<template>
  <a-drawer v-model:open="show" :title="drawerTitle" :size="640" placement="right"
    :mask="{ closable: false }" destroy-on-hidden>
    <a-alert type="warning" :closable="false" show-icon class="mb-16"
      message="提交后将实时请求 SaaS 开通，并一次返回最终结果（成功/失败 + 结算币种）；失败不产生企业支出。" />

    <a-form ref="formRef" :model="form" :rules="rules" layout="vertical" :disabled="submitting">
      <a-form-item label="开通凭证">
        <a-radio-group v-model:value="form.targetType" option-type="button" class="mb-8"
          :options="[{ label: 'License', value: 1 }, { label: '设备 ID (did)', value: 2 }]" />
        <a-input v-if="form.targetType === 1" v-model:value="form.license" placeholder="请输入 License"
          allow-clear @blur="handleLicenseBlur" />
        <a-input v-else v-model:value="form.did" placeholder="请输入设备 ID" allow-clear />
      </a-form-item>

      <a-form-item label="服务 SKU" name="skuId">
        <a-select v-model:value="form.skuId" placeholder="请选择服务 SKU" show-search option-filter-prop="label"
          :options="skuOptions.map(s => ({ label: `${s.name}（${s.id}）`, value: s.id }))" />
      </a-form-item>

      <a-form-item label="开通天数" name="durationDays">
        <a-input-number v-model:value="form.durationDays" :min="1" :max="3650" :precision="0" class="w-full"
          placeholder="1–3650 天" />
      </a-form-item>

      <a-form-item label="成本承担">
        <template v-if="appStore.isPlatform">
          <a-radio-group v-model:value="form.costBearer" class="mb-8"
            :options="[{ label: '扣底价企业', value: 1 }, { label: '平台承担', value: 2 }]" />
          <CompanySelect v-if="form.costBearer === 1" v-model="form.companyId" :search-width="360" />
          <div v-else class="text-gray-400 text-12">所属企业取 License 所属企业，不产生企业支出</div>
        </template>
        <template v-else>
          <a-input :value="appStore.companyName" disabled />
          <div class="text-gray-400 text-12 mt-4">企业用户仅可为本企业开通，成本一律由本企业承担</div>
        </template>
      </a-form-item>

      <a-form-item label="预估平台成本">
        <a-row :gutter="12">
          <a-col :span="12">
            <a-card size="small" variant="borderless" class="estimate-card">
              <div class="text-12 color-#999">国内（CNY）</div>
              <div class="text-18 font-600">¥{{ estimateCny }}</div>
            </a-card>
          </a-col>
          <a-col :span="12">
            <a-card size="small" variant="borderless" class="estimate-card">
              <div class="text-12 color-#999">海外（USD）</div>
              <div class="text-18 font-600">${{ estimateUsd }}</div>
            </a-card>
          </a-col>
        </a-row>
        <div class="text-gray-400 text-12 mt-4">最终按 SaaS 返回的结算币种取对应一档；平台承担不产生企业支出</div>
      </a-form-item>
    </a-form>

    <div v-if="result" class="mt-16">
      <a-alert v-if="result.status === 2" type="success" show-icon
        :message="`开通成功，开通编号：${result.openNo}`">
        <template #description>
          <div>结算币种：{{ result.currency || '—' }}</div>
          <div>平台成本：{{ result.currency === 'USD' ? '$' : '¥' }}{{ formatMoney(result.platformCost) }}</div>
          <div v-if="result.costType === 1">
            成本承担：本企业（折扣 {{ result.discountRate }}%，实扣 ¥{{ formatMoney(result.actualCostCny) }}）
          </div>
          <div v-else>成本承担：平台承担（不产生企业支出）</div>
        </template>
      </a-alert>
      <a-alert v-else type="error" show-icon message="开通失败"
        :description="result.failReason || '请稍后重试或联系管理员'" />
    </div>

    <template #footer>
      <a-space>
        <a-button @click="show = false"><template #icon><CloseOutlined /></template>关闭</a-button>
        <a-button type="primary" :loading="submitting" :disabled="!!result" @click="handleSubmit">
          <template #icon><CheckOutlined /></template>开通
        </a-button>
      </a-space>
    </template>
  </a-drawer>
</template>

<style scoped>
.estimate-card { background: #fafafa; }
</style>

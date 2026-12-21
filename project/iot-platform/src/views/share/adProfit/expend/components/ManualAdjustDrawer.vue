<script setup>
import { CheckOutlined, CloseOutlined } from '@antdv-next/icons'
import { ref, reactive, watch, computed } from 'vue'
import { App } from 'antdv-next'
import { addManualBill } from '@/api/share/adProfit.js'
import { getRelatedCompanies } from '@/api/company/cooperation.js'
import { useAppStore } from '@/stores/app.js'

const { message } = App.useApp()
const appStore = useAppStore()
const isPlatform = computed(() => appStore.isPlatform)

const props = defineProps({
  visible: { type: Boolean, default: false },
  // 平台代企业操作：顶部所选支出企业；企业账号为空
  companyId: { type: String, default: '' },
  companyName: { type: String, default: '' },
})
const emit = defineEmits(['close'])

const formRef = ref(null)
const submitting = ref(false)
const companyOptions = ref([])
const companyLoading = ref(false)

const form = reactive({
  toCompanyId: '',
  date: '',
  direction: 1,
  amountCny: null,
  remark: '',
})

// 冲账方向：a-radio-group :options 数组（统一写法）
const directionOptions = [
  { label: '冲入正数（增加分润）', value: 1 },
  { label: '冲入负数（扣减分润）', value: 2 },
]

const rules = {
  toCompanyId: [{ required: true, message: '请选择分润下级', trigger: 'change' }],
  date: [{ required: true, message: '请选择账单日期', trigger: 'blur' }],
  amountCny: [{ required: true, message: '请输入冲账金额', trigger: 'blur' }],
}

// 数据源与广告分润配置的分润下级一致：按所选支出企业取关联合作企业
async function fetchCompanyOptions() {
  if (isPlatform.value && !props.companyId) {
    companyOptions.value = []
    return
  }
  companyLoading.value = true
  try {
    const res = await getRelatedCompanies(props.companyId || undefined)
    if (res.code === 0) {
      const list = res.data?.partnerCompanies || []
      companyOptions.value = list.map(item => ({
        label: `${item.companyName} (${item.companyId})`,
        value: item.companyId,
      }))
    }
  } catch { /* ignore */ }
  finally { companyLoading.value = false }
}

watch(() => props.visible, (val) => {
  if (val) {
    fetchCompanyOptions()
    Object.assign(form, { toCompanyId: '', date: '', direction: 1, amountCny: null, remark: '' })
  }
})

async function handleSubmit() {
  try { await formRef.value.validate() } catch { return }
  if (!(form.amountCny > 0)) {
    message.warning('冲账金额必须大于0')
    return
  }
  submitting.value = true
  try {
    await addManualBill({
      toCompanyId: form.toCompanyId,
      date: form.date,
      direction: form.direction,
      // 输入为元，后端以「分」存储（share_amount 列单位：分），提交前转换
      amountCny: Math.round(form.amountCny * 100),
      remark: form.remark,
      // 平台代企业操作：指定支出企业（分润分出方）
      ...(props.companyId ? { fromCompanyId: props.companyId } : {}),
    })
    message.success('冲账记录已添加')
    emit('close', true)
  } catch (e) {
    message.error(e?.message || '操作失败')
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <a-drawer :open="visible" title="人工冲账" :size="500" :mask="{ closable: false }" @close="emit('close', false)">
    <a-alert type="warning" :closable="false" show-icon
      title="人工冲账将直接影响分润账单金额，请谨慎操作。" />
    <a-form ref="formRef" :model="form" :rules="rules" :label-col="{ flex: '100px' }" label-align="right"
      style="margin-top:16px">
      <!-- 平台代企业操作：支出企业 -->
      <a-form-item v-if="isPlatform" label="支出企业">
        <div class="font-600">{{ companyName || companyId || '—' }}</div>
        <div class="text-12 color-#999">{{ companyId }}</div>
      </a-form-item>
      <a-form-item label="分润下级" name="toCompanyId">
        <a-select v-model:value="form.toCompanyId" show-search allow-clear :option-filter-prop="['label', 'value']"
          :loading="companyLoading" :options="companyOptions" placeholder="请选择分润下级" class="w-full" />
      </a-form-item>
      <a-form-item label="账单日期" name="date">
        <a-date-picker v-model:value="form.date" placeholder="选择日期" value-format="YYYY-MM-DD" class="w-full" />
      </a-form-item>
      <a-form-item label="冲账方向" name="direction">
        <a-radio-group v-model:value="form.direction" :options="directionOptions" />
      </a-form-item>
      <a-form-item label="冲账金额(¥)" name="amountCny">
        <a-input-number v-model:value="form.amountCny" :min="0.01" :precision="2" placeholder="请输入人民币金额"
          class="w-full" />
      </a-form-item>
      <a-form-item label="冲账原因">
        <a-textarea v-model:value="form.remark" :maxlength="200" show-count placeholder="选填" />
      </a-form-item>
    </a-form>
    <template #footer>
      <a-space>
        <a-button @click="emit('close', false)"><template #icon><CloseOutlined /></template>取消</a-button>
        <a-button type="primary" :loading="submitting" @click="handleSubmit"><template #icon><CheckOutlined /></template>确认冲账</a-button>
      </a-space>
    </template>
  </a-drawer>
</template>

<style scoped>
.w-full {
  width: 100%;
}
</style>

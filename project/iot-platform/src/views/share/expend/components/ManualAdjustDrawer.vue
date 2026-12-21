<script setup>
import { CloseOutlined, SaveOutlined } from '@antdv-next/icons'

import { ref, watch, computed } from 'vue'
import { App } from 'antdv-next'
import dayjs from 'dayjs'
import companyDoubleCascader from '@/components/select/companyDoubleCascader.vue'
import { createManualAdjustment } from '@/api/share/expend.js'
import { useAppStore } from '@/stores/app.js'

const { message } = App.useApp()
const appStore = useAppStore()
const isPlatform = computed(() => appStore.isPlatform)

const props = defineProps({
  // 平台代企业操作：顶部所选支出企业；企业账号为空
  companyId: { type: String, default: '' },
  companyName: { type: String, default: '' },
})

const visible = defineModel({ type: Boolean, default: false })
const emit = defineEmits(['success'])

const formRef = ref()
const submitting = ref(false)

const form = ref({
  toCompanyId: '',
  toCompanyType: null,
  date: null, // a-date-picker 值为 dayjs 对象
  direction: 1,
  amount: '',
  reason: '',
})

const rules = {
  toCompanyId: [{ required: true, message: '请选择分润下级', trigger: 'change' }],
  date: [{ required: true, message: '请选择账单日期', trigger: 'change' }],
  direction: [{ required: true, message: '请选择冲账方向', trigger: 'change' }],
  amount: [
    { required: true, message: '请输入冲账金额', trigger: 'blur' },
    {
      validator: (_, value) => {
        const num = Number(value)
        if (isNaN(num) || num <= 0) {
          return Promise.reject(new Error('金额必须大于0'))
        }
        return Promise.resolve()
      },
      trigger: 'blur',
    },
  ],
}

// 冲账方向 radio 选项（options 数组写法）
const directionOptions = [
  { label: '冲入正数（增加分润）', value: 1 },
  { label: '冲入负数（扣减分润）', value: 2 },
]

function resetForm() {
  form.value = {
    toCompanyId: '',
    toCompanyType: null,
    date: null,
    direction: 1,
    amount: '',
    reason: '',
  }
  formRef.value?.clearValidate()
}

async function handleSubmit() {
  await formRef.value.validate()
  submitting.value = true
  try {
    const amountInFen = Math.round(Number(form.value.amount) * 100)
    const data = {
      toCompanyId: form.value.toCompanyId,
      // a-date-picker 值为 dayjs 对象，转回 'YYYY-MM-DD' 提交
      date: dayjs(form.value.date).format('YYYY-MM-DD'),
      amountCny: form.value.direction === 1 ? amountInFen : -amountInFen,
      desc: form.value.reason || '',
    }
    // 平台代企业操作：指定支出企业（分润分出方）
    if (props.companyId) data.fromCompanyId = props.companyId
    const res = await createManualAdjustment(data)
    if (res.code === 0) {
      message.success('冲账成功')
      visible.value = false
      emit('success')
    }
  } finally {
    submitting.value = false
  }
}

watch(visible, (val) => {
  if (val) resetForm()
})
</script>

<template>
  <a-drawer v-model:open="visible" title="人工冲账" :size="'45%'" destroy-on-hidden>
    <a-alert type="warning" :closable="false" class="mb-24"
      title="人工冲账将直接影响分润账单金额，请谨慎操作。" />

    <a-form ref="formRef" :model="form" :rules="rules" layout="vertical">
      <!-- 平台账号：支出企业（顶部所选企业，代该企业操作冲账） -->
      <a-form-item v-if="isPlatform" label="支出企业">
        <div class="font-600">{{ companyName || companyId || '—' }}</div>
        <div class="text-12 color-#999">{{ companyId }}</div>
      </a-form-item>

      <a-form-item label="分润下级" name="toCompanyId">
        <companyDoubleCascader v-model="form.toCompanyId" v-model:company-type="form.toCompanyType"
          :company-id="companyId" placeholder="请选择企业类型 / 企业" style="width: 100%" />
      </a-form-item>

      <a-form-item label="账单日期" name="date">
        <a-date-picker v-model:value="form.date" placeholder="请选择账单日期" style="width: 100%" />
      </a-form-item>

      <a-form-item label="冲账方向" name="direction">
        <a-radio-group v-model:value="form.direction" :options="directionOptions" />
      </a-form-item>

      <a-form-item label="金额（CNY）" name="amount">
        <a-input v-model:value="form.amount" placeholder="请输入冲账金额">
          <template #prefix>¥</template>
        </a-input>
      </a-form-item>

      <a-form-item label="冲账原因">
        <a-textarea v-model:value="form.reason" :rows="4" placeholder="请输入冲账原因说明" :maxlength="200"
          show-count />
      </a-form-item>
    </a-form>

    <template #footer>
      <div class="flex justify-end gap-8">
        <a-button @click="visible = false"><template #icon><CloseOutlined /></template>取消</a-button>
        <a-button type="primary" :loading="submitting" @click="handleSubmit"><template #icon><SaveOutlined /></template>保存</a-button>
      </div>
    </template>
  </a-drawer>
</template>

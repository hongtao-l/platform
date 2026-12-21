<script setup>
import { CheckOutlined, CloseOutlined } from '@antdv-next/icons'

import { ref, reactive, watch, computed, h } from 'vue'
import { App } from 'antdv-next'
import { auditSaas } from '@/api/saas/saasAudit.js'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  row: { type: Object, default: null }
})

const emit = defineEmits(['update:modelValue', 'success'])

const { message, modal } = App.useApp()

const visible = ref(false)
const submitting = ref(false)
const formRef = ref(null)

const form = reactive({
  status: 1,   // 默认通过
  rejectReason: ''
})

const statusOptions = [
  { label: '审核通过', value: 1 },
  { label: '审核驳回', value: 2 },
]

const rules = {
  rejectReason: [
    {
      validator: async (_rule, value) => {
        if (form.status === 2 && !value) {
          return Promise.reject(new Error('驳回原因不能为空'))
        }
        return Promise.resolve()
      },
      trigger: 'blur'
    }
  ]
}

watch(() => props.modelValue, (val) => {
  visible.value = val
  if (val) {
    form.status = 1
    form.rejectReason = ''
  }
})

watch(visible, (val) => emit('update:modelValue', val))

const detailItems = computed(() => [
  { key: 'companyName', label: '企业名称', content: props.row?.companyName || '—' },
  { key: 'companyId', label: '企业ID', content: props.row?.companyId || '—' },
  { key: 'appName', label: '应用名称', content: props.row?.appName || '—' },
  { key: 'appDescription', label: '应用描述', content: props.row?.appDescription || '—' },
  {
    key: 'saasId',
    label: 'SaaS ID',
    content: props.row?.saasId
      ? h('span', { class: 'monospace' }, props.row.saasId)
      : '—'
  },
])

function handleSubmit() {
  formRef.value?.validate().then(() => {
    const action = form.status === 1 ? '通过' : '驳回'
    modal.confirm({
      title: `确认${action}`,
      content: form.status === 1 ? '确认审核通过？通过后系统将自动生成AK/SK。' : '确认驳回该SaaS申请？',
      okText: '确认',
      cancelText: '取消',
      onOk: async () => {
        submitting.value = true
        try {
          const params = { id: props.row.id, status: form.status }
          if (form.status === 2) params.rejectReason = form.rejectReason
          const res = await auditSaas(params)
          if (res.code === 0) {
            message.success(`审核${action}`)
            emit('success')
          } else {
            message.error(res.message || '操作失败')
          }
        } finally {
          submitting.value = false
        }
      },
    })
  }).catch(() => {})
}
</script>

<template>
  <a-drawer v-model:open="visible" title="SaaS 审核" :size="520" :mask="{ closable: false }">
    <template v-if="row">
      <a-descriptions title="基本信息" :column="1" bordered :items="detailItems" />

      <a-divider />

      <a-form ref="formRef" :model="form" :rules="rules" :label-col="{ flex: '100px' }">
        <a-form-item label="审核结果" name="status" required>
          <a-radio-group v-model:value="form.status" :options="statusOptions" />
        </a-form-item>
        <a-form-item v-if="form.status === 2" label="驳回原因" name="rejectReason" required>
          <a-textarea
            v-model:value="form.rejectReason"
            :rows="4"
            placeholder="请输入驳回原因"
            :maxlength="500"
            show-count
          />
        </a-form-item>
      </a-form>

      <a-alert
        v-if="form.status === 1"
        type="info"
        :closable="false"
        title="审核通过后系统将自动调用PaaS生成AK/SK，开放所有功能"
        show-icon
      />
    </template>

    <template #footer>
      <a-button @click="visible = false"><template #icon><CloseOutlined /></template>取消</a-button>
      <a-button type="primary" :loading="submitting" @click="handleSubmit"><template #icon><CheckOutlined /></template>确认审核</a-button>
    </template>
  </a-drawer>
</template>

<style scoped>
.monospace {
  font-family: 'Courier New', monospace;
  font-size: 12px;
  background: #f5f7fa;
  padding: 1px 6px;
  border-radius: 3px;
}
</style>

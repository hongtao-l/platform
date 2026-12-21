<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { App } from 'antdv-next'
import { CloseOutlined, CheckOutlined } from '@antdv-next/icons'
import { resetSubCompanyAccountPassword } from '@/api/company.js'

const { message } = App.useApp()

const open = defineModel('open', { default: false })
const props = defineProps({
  companyId: { type: String, default: '' },
  account: { type: Object, default: null },
})
const emit = defineEmits(['success'])

const formRef = ref()
const loading = ref(false)
const form = reactive({ password: '', confirmPassword: '' })

const accountLabel = computed(() => props.account?.name || props.account?.username || '')
const title = computed(() => `重置密码${accountLabel.value ? ' - ' + accountLabel.value : ''}`)

function validateConfirmPassword(rule, value) {
  if (!value) return Promise.reject('请再次输入新密码')
  if (value !== form.password) return Promise.reject('两次输入的密码不一致')
  return Promise.resolve()
}

const rules = {
  password: [
    { required: true, message: '请输入新密码', trigger: 'blur' },
    { min: 6, max: 20, message: '密码长度需为6~20位', trigger: 'blur' },
  ],
  confirmPassword: [{ validator: validateConfirmPassword, trigger: 'blur' }],
}

function resetForm() {
  form.password = ''
  form.confirmPassword = ''
  formRef.value?.clearValidate()
}

watch(open, (val) => {
  if (val) resetForm()
})

async function handleSubmit() {
  if (!props.companyId || !props.account?.id) {
    message.warning('账号信息缺失，请关闭后重试')
    return
  }
  try {
    await formRef.value?.validate()
  } catch {
    return
  }
  loading.value = true
  try {
    const res = await resetSubCompanyAccountPassword({
      companyId: props.companyId,
      userId: props.account.id,
      password: form.password,
    })
    if (res?.code === 0) {
      message.success('密码重置成功')
      open.value = false
      emit('success')
    } else {
      message.error(res?.msg || '重置密码失败')
    }
  } catch (err) {
    message.error(err?.msg || '重置密码失败')
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <a-modal v-model:open="open" :title="title" :width="450" :mask="{ closable: false }" destroy-on-hidden>
    <a-form ref="formRef" :model="form" :rules="rules" layout="vertical" :disabled="loading">
      <a-form-item label="登录账号">
        <span>{{ account?.username || '-' }}</span>
      </a-form-item>
      <a-form-item label="新密码" name="password" required>
        <a-input-password v-model:value="form.password" placeholder="请输入新密码" :maxlength="20" />
      </a-form-item>
      <a-form-item label="确认密码" name="confirmPassword" required>
        <a-input-password v-model:value="form.confirmPassword" placeholder="请再次输入新密码" :maxlength="20" />
      </a-form-item>
    </a-form>

    <template #footer>
      <a-button @click="open = false" :disabled="loading">
        <template #icon><CloseOutlined /></template>取消
      </a-button>
      <a-button type="primary" :loading="loading" @click="handleSubmit">
        <template #icon><CheckOutlined /></template>确定
      </a-button>
    </template>
  </a-modal>
</template>

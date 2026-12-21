<script setup>
import { CheckOutlined, CloseOutlined } from '@antdv-next/icons'

import { App, Modal } from 'antdv-next'
import { updatePassword } from '@/api/user.js'
import { logoutAPI } from '@/api/login.js'
import { useAppStore } from '@/stores/app.js'

const { message } = App.useApp()
const visible = defineModel()
const appStore = useAppStore()
const router = useRouter()

const formRef = ref()
const form = reactive({
  oldPassword: '',
  newPassword: '',
  confirmPassword: '',
})

const rules = {
  oldPassword: [{ required: true, message: '请输入旧密码', trigger: 'blur' }],
  newPassword: [
    { required: true, message: '请输入新密码', trigger: 'blur' },
    { min: 6, max: 20, message: '密码长度应为6-20个字符', trigger: 'blur' },
  ],
  confirmPassword: [
    { required: true, message: '请确认新密码', trigger: 'blur' },
    {
      validator: (rule, value) => {
        if (value !== form.newPassword) {
          return Promise.reject(new Error('两次输入的密码不一致'))
        }
        return Promise.resolve()
      },
      trigger: 'blur',
    },
  ],
}

const handleSubmit = async () => {
  if (!formRef.value) return
  try {
    await formRef.value.validate()
    await new Promise((resolve, reject) => {
      Modal.confirm({
        title: '确认修改密码',
        content: '确认修改后，将清除用户信息并跳转到登录界面',
        okText: '确定',
        cancelText: '取消',
        onOk: () => { resolve() },
        onCancel: () => { reject('cancel') },
      })
    })
    const res = await updatePassword({
      id: appStore.userInfo?.id,
      oldPassword: form.oldPassword,
      newPassword: form.newPassword,
    })
    if (res.code === 0) {
      message.success('密码修改成功，请重新登录')
      visible.value = false
      const brandCode = appStore.brand?.brandCode
      const isBrandEnabled = appStore.brand?.isEnabled
      try { await logoutAPI() } catch {}
      appStore.reset()
      const loginPath = { path: '/login' }
      if (brandCode && isBrandEnabled) {
        loginPath.query = { brand: brandCode }
      }
      setTimeout(() => router.replace(loginPath), 500)
    }
  } catch (e) {
    if (e !== 'cancel') console.error('修改密码失败:', e)
  }
}

const handleClose = () => {
  form.oldPassword = ''
  form.newPassword = ''
  form.confirmPassword = ''
  formRef.value?.resetFields()
}
</script>

<template>
  <a-modal v-model:open="visible" title="修改密码" :width="500" @afterClose="handleClose">
    <a-form ref="formRef" :model="form" :rules="rules" :label-col="{ flex: '100px' }">
      <a-form-item label="旧密码" name="oldPassword">
        <a-input v-model:value="form.oldPassword" type="password" placeholder="请输入旧密码" allow-clear />
      </a-form-item>
      <a-form-item label="新密码" name="newPassword">
        <a-input v-model:value="form.newPassword" type="password" placeholder="请输入新密码" allow-clear />
      </a-form-item>
      <a-form-item label="确认密码" name="confirmPassword">
        <a-input v-model:value="form.confirmPassword" type="password" placeholder="请再次输入新密码" allow-clear />
      </a-form-item>
    </a-form>
    <template #footer>
      <a-space size="small">
        <a-button @click="visible = false"><template #icon><CloseOutlined /></template>取消</a-button>
        <a-button type="primary" @click="handleSubmit"><template #icon><CheckOutlined /></template>确定</a-button>
      </a-space>
    </template>
  </a-modal>
</template>

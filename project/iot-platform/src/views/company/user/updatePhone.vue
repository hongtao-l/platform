<script setup>
import { CheckOutlined, CloseOutlined, SafetyCertificateOutlined } from '@antdv-next/icons'

import { ref, reactive, computed } from 'vue'
import { App } from 'antdv-next'
import { updatePhone } from '@/api/user'
import { getCode } from '@/views/login/api/loginApi.js'
import { useAppStore } from '@/stores/app'

const { message } = App.useApp()
const visible = defineModel()
const emit = defineEmits(['success'])
const appStore = useAppStore()

// 当前步骤已移除，直接单步操作
const loading = ref(false)
const formRef = ref()

const form = reactive({
  oldCode: '',
  newPhone: ''
})

const currentPhone = computed(() => appStore.userInfo?.phone || '')

// 倒计时
const oldCountdown = ref(0)
let oldTimer = null

const rules = {
  oldCode: [{ required: true, message: '请输入验证码', trigger: 'blur' }],
  newPhone: [
    { required: true, message: '请输入新手机号', trigger: 'blur' },
    { pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号', trigger: 'blur' }
  ]
}

// 发送旧手机验证码
const sendOldCode = async () => {
  if (oldCountdown.value > 0) return
  try {
    const res = await getCode({ phone: currentPhone.value })
    if (res.code === 0) {
      message.success('验证码已发送')
      oldCountdown.value = 60
      oldTimer = setInterval(() => {
        oldCountdown.value--
        if (oldCountdown.value <= 0) clearInterval(oldTimer)
      }, 1000)
    }
  } catch (e) {
    console.error('发送验证码失败:', e)
  }
}

// 提交绑定新手机号
const handleSubmit = async () => {
  if (!formRef.value) return
  try {
    await formRef.value.validate()
    loading.value = true
    const res = await updatePhone({
      id: appStore.userInfo?.id,
      oldPhone: currentPhone.value,
      newPhone: form.newPhone,
      smsCode: form.oldCode
    })
    if (res.code === 0) {
      message.success('手机号修改成功')
      appStore.userInfo = { ...appStore.userInfo, phone: form.newPhone }
      visible.value = false
      emit('success')
    }
  } catch (e) {
    console.error('修改手机号失败:', e)
  } finally {
    loading.value = false
  }
}

const handleClose = () => {
  form.oldCode = ''
  form.newPhone = ''
  oldCountdown.value = 0
  clearInterval(oldTimer)
}
</script>

<template>
  <a-modal v-model:open="visible" title="修改绑定手机号" :width="480" @afterClose="handleClose">
    <a-form ref="formRef" :model="form" :rules="rules" :label-col="{ flex: '100px' }">
      <a-form-item label="当前手机号">
        <span class="text-14 font-medium">{{ currentPhone || '未绑定' }}</span>
      </a-form-item>
      <a-form-item label="验证码" name="oldCode">
        <div class="flex gap-12 w-full">
          <a-input v-model:value="form.oldCode" placeholder="请输入验证码" allow-clear />
          <a-button :disabled="oldCountdown > 0 || !currentPhone" @click="sendOldCode">
            <template #icon><SafetyCertificateOutlined /></template>{{ oldCountdown > 0 ? `${oldCountdown}s` : '获取验证码' }}
          </a-button>
        </div>
      </a-form-item>
      <a-form-item label="新手机号" name="newPhone">
        <a-input v-model:value="form.newPhone" placeholder="请输入新手机号" allow-clear />
      </a-form-item>
    </a-form>

    <template #footer>
      <a-space size="small">
        <a-button @click="visible = false"><template #icon><CloseOutlined /></template>取消</a-button>
        <a-button type="primary" :loading="loading" @click="handleSubmit"><template #icon><CheckOutlined /></template>确定</a-button>
      </a-space>
    </template>
  </a-modal>
</template>

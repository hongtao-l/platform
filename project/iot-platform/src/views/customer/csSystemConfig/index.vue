<script setup>
import { onMounted, ref } from 'vue'
import { App } from 'antdv-next'
import {
  getWidgetBaseUrl,
  saveWidgetBaseUrl,
  getSsoConfig,
  saveSsoConfig
} from '@/api/customer/admin/csSettings.js'

const { message } = App.useApp()
const widgetBaseUrl = ref('')
const loading = ref(false)
const saving = ref(false)
const ssoSecret = ref('')
const ssoMasked = ref('')
const ssoConfigured = ref(false)
const ssoSaving = ref(false)

async function loadSsoConfig() {
  const res = await getSsoConfig()
  if (res.code === 0) {
    ssoConfigured.value = !!res.data?.configured
    ssoMasked.value = res.data?.masked || ''
  }
}

async function loadConfig() {
  loading.value = true
  try {
    const res = await getWidgetBaseUrl()
    if (res.code === 0) widgetBaseUrl.value = res.data?.baseUrl || ''
  } finally {
    loading.value = false
  }
  await loadSsoConfig()
}

async function handleSave() {
  if (!widgetBaseUrl.value.trim()) {
    message.warning('请输入 Widget 访问地址')
    return
  }
  saving.value = true
  try {
    const res = await saveWidgetBaseUrl(widgetBaseUrl.value.trim())
    if (res.code === 0) message.success('保存成功')
  } finally {
    saving.value = false
  }
}

async function handleSaveSso() {
  if (!ssoSecret.value.trim()) {
    message.warning('请输入 SSO JWT 密钥')
    return
  }
  ssoSaving.value = true
  try {
    const res = await saveSsoConfig(ssoSecret.value.trim())
    if (res.code === 0) {
      ssoConfigured.value = !!res.data?.configured
      ssoMasked.value = res.data?.masked || ''
      ssoSecret.value = ''
      message.success('SSO 密钥保存成功')
    }
  } finally {
    ssoSaving.value = false
  }
}

onMounted(loadConfig)
</script>

<template>
  <hmContainer>
    <a-card variant="borderless" :loading="loading" style="max-width: 640px">
      <a-form layout="vertical">
        <a-form-item label="Widget 访问基础地址">
          <div class="text-12 mb-8" style="color: #909399">
            智能体对话页面的访问地址前缀，用户端会用这个地址生成智能体的访问链接。
            例如：https://your-domain.com 或 http://your-server:4012
          </div>
          <a-input v-model:value="widgetBaseUrl" placeholder="https://your-domain.com" allow-clear />
        </a-form-item>
        <a-button type="primary" :loading="saving" @click="handleSave">保存</a-button>

        <a-divider />

        <a-form-item label="第三方 SSO JWT 密钥">
          <div class="text-12 mb-8" style="color: #909399">
            第三方生态平台通过 JWT 免登录跳转到企业端时，用于验证第三方签名的密钥，需与第三方平台约定的签名密钥保持一致。
          </div>
          <div
            class="text-12 mb-12"
            :style="{ color: ssoConfigured ? '#07c160' : '#e6a23c' }"
          >
            {{ ssoConfigured ? `当前密钥：${ssoMasked}` : '尚未配置密钥' }}
          </div>
          <a-input-password
            v-model:value="ssoSecret"
            placeholder="请输入第三方 SSO JWT 签名密钥"
          />
        </a-form-item>
        <a-button type="primary" :loading="ssoSaving" @click="handleSaveSso">
          保存 SSO 密钥
        </a-button>
      </a-form>
    </a-card>
  </hmContainer>
</template>

<script setup>
import { ref, reactive, watch } from 'vue'
import { App } from 'antdv-next'
import { CopyOutlined, CloseOutlined, SafetyCertificateOutlined } from '@antdv-next/icons'
import { viewSK, getSKLockStatus } from '@/api/saas/selfSaas.js'
import { useClipboard } from '@vueuse/core'

const props = defineProps({
  modelValue: { type: Boolean, default: false }
})

const emit = defineEmits(['update:modelValue', 'success'])

const { message } = App.useApp()
const { copy } = useClipboard()

const visible = ref(false)
const verifying = ref(false)
const checkingLock = ref(false)
const skText = ref('')
const errorMsg = ref('')
const locked = ref(false)
const lockSeconds = ref(0)
let timer = null

const form = reactive({
  password: ''
})

watch(() => props.modelValue, (val) => {
  visible.value = val
  if (val) {
    form.password = ''
    skText.value = ''
    errorMsg.value = ''
    // 打开弹窗时先查询锁状态，避免已锁定但展示密码输入框
    checkLockStatus()
  }
})

watch(visible, (val) => {
  if (!val) {
    emit('update:modelValue', val)
    clearTimer()
  }
})

function clearTimer() {
  if (timer) {
    clearInterval(timer)
    timer = null
  }
}

async function checkLockStatus() {
  checkingLock.value = true
  try {
    const res = await getSKLockStatus()
    if (res.code === 0 && res.data?.locked) {
      locked.value = true
      lockSeconds.value = res.data.lockSeconds || 1800
      startCountdown()
    }
  } catch {
    // 查询锁状态失败，降级为正常密码验证流程
  } finally {
    checkingLock.value = false
  }
}

function parseLockSeconds(msg) {
  const matchMin = msg?.match(/(\d+)分钟/)
  if (matchMin) return parseInt(matchMin[1]) * 60
  const matchSec = msg?.match(/(\d+)秒/)
  if (matchSec) return parseInt(matchSec[1])
  return 1800
}

async function handleVerify() {
  if (!form.password) {
    message.warning('请输入登录密码')
    return
  }

  verifying.value = true
  errorMsg.value = ''
  try {
    const res = await viewSK({ password: form.password })
    if (res.code === 0) {
      skText.value = res.data?.secretKey || ''
      emit('success')
    } else if (res.code === 40304) {
      // SK查看已锁定
      locked.value = true
      lockSeconds.value = parseLockSeconds(res.message)
      errorMsg.value = res.message || 'SK查看已锁定，请30分钟后重试'
      startCountdown()
    } else if (res.code === 40305) {
      // 密码错误
      errorMsg.value = res.message || '密码错误'
    } else {
      errorMsg.value = res.message || '验证失败'
    }
  } catch {
    errorMsg.value = '网络错误，请稍后重试'
  } finally {
    verifying.value = false
  }
}

function startCountdown() {
  clearTimer()
  timer = setInterval(() => {
    lockSeconds.value--
    if (lockSeconds.value <= 0) {
      clearTimer()
      locked.value = false
    }
  }, 1000)
}

function copyText(text) {
  copy(text)
  message.success('已复制')
}

function formatCountdown(seconds) {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${m}分${s.toString().padStart(2, '0')}秒`
}
</script>

<template>
  <a-modal
    v-model:open="visible"
    title="查看 SK"
    :width="480"
    :mask="{ closable: false }"
    destroy-on-hidden
  >
    <!-- 查询锁状态中 -->
    <a-alert
      v-if="checkingLock"
      type="info"
      :closable="false"
      title="正在验证..."
      show-icon
    />

    <!-- 锁定态 -->
    <a-alert
      v-else-if="locked"
      type="error"
      :closable="false"
      :title="`SK查看已锁定，请${formatCountdown(lockSeconds)}后重试`"
      show-icon
    />

    <!-- SK已显示 -->
    <div v-else-if="skText" class="sk-result">
      <a-alert type="success" :closable="false" title="SK 已显示，请妥善保管，关闭此窗口后将重新脱敏" />
      <div class="sk-display">
        <span class="monospace">{{ skText }}</span>
        <a-button type="link" @click="copyText(skText)">
          <template #icon><CopyOutlined /></template>复制
        </a-button>
      </div>
    </div>

    <!-- 密码验证 -->
    <template v-else>
      <a-alert
        type="info"
        :closable="false"
        title="请输入登录密码以验证身份"
        show-icon
      />
      <a-form class="verify-form" :label-col="{ flex: '80px' }">
        <a-form-item label="登录密码" required>
          <a-input-password
            v-model:value="form.password"
            placeholder="请输入登录密码"
            @press-enter="handleVerify"
          />
        </a-form-item>
      </a-form>
      <p v-if="errorMsg" class="error-msg">{{ errorMsg }}</p>
    </template>

    <template #footer>
      <a-button @click="visible = false"><template #icon><CloseOutlined /></template>关闭</a-button>
      <a-button
        v-if="!skText && !locked && !checkingLock"
        type="primary"
        :loading="verifying"
        @click="handleVerify"
      >
        <template #icon><SafetyCertificateOutlined /></template>验证
      </a-button>
    </template>
  </a-modal>
</template>

<style scoped>
.verify-form {
  margin-top: 16px;
}

.error-msg {
  color: #f56c6c;
  font-size: 13px;
  margin-top: 8px;
}

.sk-result {
  margin-top: 8px;
}

.sk-display {
  word-break: break-all;
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 16px;
  padding: 12px;
  background: #f5f7fa;
  border-radius: 6px;
}

.monospace {
  font-family: 'Courier New', Consolas, monospace;
  font-family: 'Courier New', Consolas, monospace;
  font-size: 14px;
  word-break: break-all;
}
</style>

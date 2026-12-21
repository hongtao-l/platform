<script setup>
import { ref, reactive, watch } from 'vue'
import { App } from 'antdv-next'
import { CopyOutlined, CheckOutlined, CloseOutlined } from '@antdv-next/icons'
import { resetSK, getSKLockStatus } from '@/api/saas/selfSaas.js'
import { useClipboard } from '@vueuse/core'

const props = defineProps({
  modelValue: { type: Boolean, default: false }
})

const emit = defineEmits(['update:modelValue', 'success'])

const { message } = App.useApp()
const { copy } = useClipboard()

const visible = ref(false)
const submitting = ref(false)
const checkingLock = ref(false)
const errorMsg = ref('')
const locked = ref(false)
const lockSeconds = ref(0)
let timer = null

const newSK = ref('')

const form = reactive({
  password: ''
})

watch(() => props.modelValue, (val) => {
  visible.value = val
  if (val) {
    form.password = ''
    newSK.value = ''
    errorMsg.value = ''
    // 打开弹窗时先查询锁状态
    checkLockStatus()
  }
})

watch(visible, (val) => {
  if (!val) emit('update:modelValue', val)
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

async function handleReset() {
  if (!form.password) {
    message.warning('请输入登录密码')
    return
  }

  submitting.value = true
  errorMsg.value = ''
  try {
    const res = await resetSK({ password: form.password })
    if (res.code === 0) {
      newSK.value = res.data?.secretKey || ''
      emit('success')
    } else if (res.code === 40304) {
      locked.value = true
      lockSeconds.value = parseLockSeconds(res.message)
      errorMsg.value = res.message || 'SK操作已锁定，请30分钟后重试'
      startCountdown()
    } else if (res.code === 40305) {
      errorMsg.value = res.message || '密码错误'
    } else {
      errorMsg.value = res.message || '重置失败'
    }
  } catch {
    errorMsg.value = '网络错误'
  } finally {
    submitting.value = false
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
    title="重置 SK"
    :width="520"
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
      :title="`操作已锁定，请${formatCountdown(lockSeconds)}后重试`"
      show-icon
    />

    <!-- 重置成功 -->
    <div v-else-if="newSK" class="reset-result">
      <a-alert type="warning" :closable="false" title="SK已重置，旧密钥即时失效。请立即复制保存新SK，关闭后将无法再次查看明文。" />
      <div class="new-keys">
        <div class="key-item">
          <span class="key-label">新 SK：</span>
          <span class="monospace">{{ newSK }}</span>
          <a-button type="link" @click="copyText(newSK)">
            <template #icon><CopyOutlined /></template>
          </a-button>
        </div>
      </div>
    </div>

    <!-- 验证密码 -->
    <template v-else>
      <a-alert
        type="error"
        :closable="false"
        title="重置后旧SK将即时失效，使用旧SK的API调用将全部失败，确认重置？"
        show-icon
      />
      <a-form class="reset-form" :label-col="{ flex: '80px' }">
        <a-form-item label="登录密码" required>
          <a-input-password
            v-model:value="form.password"
            placeholder="请输入登录密码验证身份"
            @press-enter="handleReset"
          />
        </a-form-item>
      </a-form>
      <p v-if="errorMsg" class="error-msg">{{ errorMsg }}</p>
    </template>

    <template #footer>
      <a-button @click="visible = false"><template #icon><CloseOutlined /></template>关闭</a-button>
      <a-button
        v-if="!newSK && !locked && !checkingLock"
        danger
        :loading="submitting"
        @click="handleReset"
      >
        <template #icon><CheckOutlined /></template>确认重置
      </a-button>
    </template>
  </a-modal>
</template>

<style scoped>
.reset-form {
  margin-top: 16px;
}

.error-msg {
  color: #f56c6c;
  font-size: 13px;
  margin-top: 8px;
}

.reset-result {
  margin-top: 8px;
}

.new-keys {
  margin-top: 16px;
}

.key-item {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
  padding: 8px 12px;
  background: #f5f7fa;
  border-radius: 6px;
}

.key-label {
  font-weight: 600;
  white-space: nowrap;
}

.monospace {
  font-family: 'Courier New', Consolas, monospace;
  font-family: 'Courier New', Consolas, monospace;
  font-size: 13px;
  word-break: break-all;
  flex: 1;
}
</style>

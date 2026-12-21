<template>
  <a-modal
    v-model:open="visible"
    title="测试发送"
    :width="500"
    :mask-closable="false"
    destroy-on-hidden
    @cancel="handleClose"
  >
    <div v-if="channel" class="test-body">
      <a-descriptions bordered :column="1" size="small" :items="infoItems" />

      <a-form layout="vertical" class="mt-16" @submit.prevent>
        <a-form-item v-if="isEmail" label="接收邮箱" required>
          <a-input
            v-model:value="form.target"
            placeholder="请输入接收测试验证码的邮箱"
            allow-clear
            @press-enter="handleSend"
          />
        </a-form-item>
        <a-form-item v-else label="接收手机号" required>
          <div class="flex gap-8">
            <a-select
              v-model:value="form.areaCode"
              :options="areaCodeOptions"
              style="width: 180px"
              show-search
              option-filter-prop="label"
            />
            <a-input
              v-model:value="form.target"
              placeholder="请输入手机号"
              allow-clear
              style="flex: 1"
              @press-enter="handleSend"
            />
          </div>
        </a-form-item>
      </a-form>

      <a-alert
        v-if="regionMismatch"
        type="warning"
        show-icon
        class="mb-12"
        :message="`当前通道为【${regionLabel}】通道，所选区号为${areaCodeRegion === 'overseas' ? '海外' : '国内'}，请确认`"
      />

      <div class="test-hint">将真实发送一条测试验证码，会消耗通道额度（同一通道每小时最多 10 次）</div>

      <div v-if="result" :class="['result-box', result.success ? 'is-success' : 'is-fail']">
        <div class="flex items-center gap-6 font-600">
          <CheckCircleOutlined v-if="result.success" />
          <CloseCircleOutlined v-else />
          <span>{{ result.success ? '发送成功' : '发送失败' }}</span>
        </div>
        <div v-if="result.success" class="result-detail">供应商回执：{{ result.receipt }} · 耗时 {{ result.latency }}ms</div>
        <div v-else class="result-detail">失败原因：{{ result.failReason }}</div>
      </div>
    </div>

    <template #footer>
      <a-button @click="handleClose">关闭</a-button>
      <a-button type="primary" :loading="sending" @click="handleSend">
        {{ result ? '重新发送' : '发送测试' }}
      </a-button>
    </template>
  </a-modal>
</template>

<script setup>
import { ref, reactive, computed, watch } from 'vue'
import { App } from 'antdv-next'
import { CheckCircleOutlined, CloseCircleOutlined } from '@antdv-next/icons'
import { testSendChannel } from '@/api/verification.js'
import {
  CHANNEL_TYPE_MAP, REGION_MAP, getProviderLabel, AREA_CODES,
} from '../../constants.js'

const props = defineProps({
  channel: { type: Object, default: null },
})
const visible = defineModel({ type: Boolean, default: false })
const { message } = App.useApp()

const sending = ref(false)
const result = ref(null)
const form = reactive({ areaCode: '+86', target: '' })

const isEmail = computed(() => props.channel?.type === 'email')
const areaCodeOptions = AREA_CODES.map(a => ({ label: a.label, value: a.value }))

const regionLabel = computed(() => REGION_MAP[props.channel?.region]?.label || '—')
const areaCodeRegion = computed(() => AREA_CODES.find(a => a.value === form.areaCode)?.region || '')
const regionMismatch = computed(() =>
    !isEmail.value && props.channel && areaCodeRegion.value && areaCodeRegion.value !== props.channel.region
)

const infoItems = computed(() => {
    const ch = props.channel
    if (!ch) return []
    return [
        { key: 'name', label: '通道名称', content: ch.name },
        { key: 'type', label: '通道类型', content: CHANNEL_TYPE_MAP[ch.type]?.label || ch.type },
        { key: 'region', label: '区域标签', content: regionLabel.value },
        { key: 'provider', label: '供应商', content: getProviderLabel(ch.type, ch.provider) },
    ]
})

watch(visible, (val) => {
    if (!val) return
    form.areaCode = '+86'
    form.target = ''
    result.value = null
})

const handleClose = () => {
    visible.value = false
}

const handleSend = async () => {
    if (!props.channel) return
    const target = form.target.trim()
    if (!target) {
        message.warning(isEmail.value ? '请输入接收邮箱' : '请输入接收手机号')
        return
    }
    if (isEmail.value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(target)) {
        message.warning('邮箱格式不正确')
        return
    }
    sending.value = true
    try {
        const res = await testSendChannel({
            id: props.channel.id,
            targetType: isEmail.value ? 'email' : 'phone',
            target: isEmail.value ? target : `${form.areaCode} ${target}`,
        })
        if (res.code === 0) {
            result.value = res.data
        } else {
            result.value = { success: false, failReason: res.msg || '发送失败' }
        }
    } catch (e) {
        result.value = { success: false, failReason: '请求超时或网络异常，请稍后重试' }
    } finally {
        sending.value = false
    }
}
</script>

<style scoped lang="scss">
.test-body {
    padding-top: 8px;
}

.test-hint {
    font-size: 12px;
    color: #999;
    line-height: 1.6;
    margin-bottom: 12px;
}

.result-box {
    border-radius: 6px;
    padding: 12px 14px;
    font-size: 13px;

    &.is-success {
        background: #f6ffed;
        border: 1px solid #b7eb8f;
        color: #389e0d;
    }

    &.is-fail {
        background: #fff2f0;
        border: 1px solid #ffccc7;
        color: #cf1322;
    }

    .result-detail {
        font-size: 12px;
        color: #666;
        margin-top: 6px;
        line-height: 1.6;
        word-break: break-all;
    }
}
</style>

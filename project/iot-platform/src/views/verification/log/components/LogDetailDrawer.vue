<template>
  <a-drawer v-model:open="visible" :size="560" destroy-on-hidden>
    <template #title>
      <span class="text-16 font-600">发送记录详情</span>
    </template>

    <a-result
      v-if="loadError"
      status="error"
      title="详情加载失败"
      sub-title="请检查网络后重试"
    >
      <template #extra>
        <a-button type="primary" @click="loadDetail">重试</a-button>
      </template>
    </a-result>

    <a-spin v-else :spinning="loading">
      <template v-if="detail">
        <a-descriptions bordered :column="1" size="small" :items="items">
          <template #contentRender="{ item }">
            <template v-if="item.key === 'status'">
              <a-tag :color="LOG_STATUS_MAP[detail.status]?.color || 'default'">
                {{ LOG_STATUS_MAP[detail.status]?.label || detail.status }}
              </a-tag>
            </template>
            <template v-else-if="item.key === 'channelType'">
              <a-tag :color="CHANNEL_TYPE_MAP[detail.channelType]?.color || 'default'">
                {{ CHANNEL_TYPE_MAP[detail.channelType]?.label || detail.channelType }}
              </a-tag>
            </template>
            <template v-else-if="item.key === 'region'">
              <a-tag :color="REGION_MAP[detail.region]?.color || 'default'">
                {{ REGION_MAP[detail.region]?.label || detail.region || '—' }}
              </a-tag>
            </template>
            <template v-else-if="item.key === 'owner'">
              <a-tag :color="detail.owner === 'platform' ? 'gold' : 'cyan'">
                {{ detail.owner === 'platform' ? '平台' : (detail.ownerName || '企业') }}
              </a-tag>
            </template>
            <template v-else-if="item.key === 'failReason'">
              <span v-if="detail.failReason" class="text-error">{{ detail.failReason }}</span>
              <span v-else class="text-gray-400">—</span>
            </template>
            <template v-else>{{ item.content }}</template>
          </template>
        </a-descriptions>

        <!-- 降级链路 -->
        <div class="mt-16">
          <div class="block-title">降级链路</div>
          <div v-if="detail.degradeChain?.length" class="degrade-list">
            <div
              v-for="(step, i) in detail.degradeChain"
              :key="i"
              :class="['degrade-item', step.result === 'success' ? 'is-success' : 'is-fail']"
            >
              <span class="degrade-index">{{ i + 1 }}</span>
              <div class="degrade-main">
                <div class="font-500">{{ step.channelName }} · {{ step.supplier }} · {{ REGION_MAP[step.region]?.label || step.region }}</div>
                <div class="degrade-sub">
                  <span v-if="step.result === 'success'">发送成功</span>
                  <span v-else>发送失败：{{ step.reason || '未知原因' }}</span>
                </div>
              </div>
              <a-tag :color="step.result === 'success' ? 'success' : 'error'">
                {{ step.result === 'success' ? '成功' : '失败' }}
              </a-tag>
            </div>
          </div>
          <div v-else class="text-13 text-gray-400">—（本次发送未触发降级）</div>
        </div>

        <!-- 失败原因 -->
        <div v-if="detail.failReason" class="fail-box mt-16">
          <div class="font-600 mb-4">失败原因</div>
          <div class="fail-text">{{ detail.failReason }}</div>
          <div v-if="detail.errorCode" class="text-12 text-gray-500 mt-4">错误码：{{ detail.errorCode }}</div>
        </div>
      </template>
      <a-empty v-else description="暂无详情数据" />
    </a-spin>
  </a-drawer>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { getVerificationLogDetail } from '@/api/verification.js'
import {
  LOG_STATUS_MAP, CHANNEL_TYPE_MAP, REGION_MAP, LANGUAGE_MAP, formatTime,
} from '../../constants.js'

const props = defineProps({
  recordId: { type: [String, Number], default: null },
})
const visible = defineModel({ type: Boolean, default: false })

const loading = ref(false)
const loadError = ref(false)
const detail = ref(null)

const items = computed(() => {
    const d = detail.value
    if (!d) return []
    return [
        { key: 'time', label: '发送时间', content: formatTime(d.time) },
        { key: 'scene', label: '业务场景', content: d.sceneLabel || d.scene || '—' },
        { key: 'type', label: '记录类型', content: d.isTest ? '测试发送' : '真实发送' },
        { key: 'status', label: '发送状态' },
        { key: 'app', label: '应用', content: `${d.appName || '—'}${d.appCode ? `（${d.appCode}）` : ''}` },
        { key: 'channelType', label: '通道类型' },
        { key: 'channel', label: '通道', content: d.channelName || '—' },
        { key: 'supplier', label: '供应商', content: d.supplier || '—' },
        { key: 'region', label: '区域标签' },
        { key: 'owner', label: '通道归属' },
        { key: 'target', label: '接收方（已脱敏）', content: d.target || '—' },
        { key: 'language', label: '模板语言', content: LANGUAGE_MAP[d.language]?.label || d.language || '—' },
        { key: 'code', label: '验证码规则', content: `${d.codeLength || '—'} 位 / 有效期 ${d.expireMinutes || '—'} 分钟` },
        { key: 'latency', label: '耗时', content: d.latency != null ? `${d.latency} ms` : '—' },
        { key: 'receipt', label: '供应商回执', content: d.receipt || '—' },
        { key: 'failReason', label: '失败原因' },
        { key: 'requestId', label: '请求 ID', content: d.requestId || '—' },
    ]
})

const loadDetail = async () => {
    if (!props.recordId) return
    loading.value = true
    loadError.value = false
    detail.value = null
    try {
        const res = await getVerificationLogDetail(props.recordId)
        if (res.code === 0) detail.value = res.data
        else loadError.value = true
    } catch (e) {
        loadError.value = true
    } finally {
        loading.value = false
    }
}

watch(() => [visible.value, props.recordId], ([open]) => {
    if (open) loadDetail()
})
</script>

<style scoped lang="scss">
.block-title {
    font-size: 13px;
    font-weight: 600;
    color: #434343;
    margin-bottom: 8px;
}

.degrade-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
}

.degrade-item {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 10px 12px;
    border-radius: 6px;
    font-size: 13px;

    &.is-success {
        background: #f6ffed;
        border: 1px solid #b7eb8f;
    }

    &.is-fail {
        background: #fff2f0;
        border: 1px solid #ffccc7;
    }
}

.degrade-index {
    width: 20px;
    height: 20px;
    border-radius: 50%;
    background: #fff;
    border: 1px solid #d9d9d9;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font-size: 12px;
    color: #666;
    flex-shrink: 0;
}

.degrade-main {
    flex: 1;
    min-width: 0;
}

.degrade-sub {
    font-size: 12px;
    color: #666;
    margin-top: 2px;
}

.fail-box {
    background: #fff2f0;
    border: 1px solid #ffccc7;
    border-radius: 6px;
    padding: 10px 12px;
    font-size: 13px;
    color: #cf1322;

    .fail-text {
        line-height: 1.6;
        word-break: break-all;
    }
}

.text-error {
    color: #cf1322;
}
</style>

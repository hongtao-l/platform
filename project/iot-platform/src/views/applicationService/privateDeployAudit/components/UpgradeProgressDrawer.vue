<script setup>
import { ReloadOutlined } from '@antdv-next/icons'
import { ref, computed, watch } from 'vue'
import { getUpgradeProgress } from '@/api/applicationService/privateDeployAudit.js'

const props = defineProps({
  visible: { type: Boolean, default: false },
  order: { type: Object, default: null }
})
const emit = defineEmits(['update:visible', 'reUpgrade'])

const data = ref(null)
const loading = ref(false)

watch(() => props.visible, (val) => {
  if (val && props.order) {
    fetchProgress()
  }
})

async function fetchProgress() {
  loading.value = true
  try {
    const res = await getUpgradeProgress({ orderId: props.order.id })
    data.value = res?.data || null
  } finally {
    loading.value = false
  }
}

const isUpgrading = computed(() => data.value?.deployStatus === 4)
const isFailed = computed(() => !!data.value?.upgradeFailReason)

const infoItems = computed(() => [
  { key: 'companyName', label: '企业名称', content: props.order?.companyName },
  { key: 'orderNo', label: '部署编号', content: props.order?.orderNo },
  { key: 'currentDeviceCount', label: '当前设备数', content: data.value?.currentDeviceCount?.toLocaleString() },
  { key: 'newDeviceCount', label: '新设备数', content: data.value?.newDeviceCount?.toLocaleString() },
  { key: 'currentEnterpriseCost', label: '当前企业需付', content: `¥ ${data.value?.currentEnterpriseCost?.toFixed(2)} / 月` },
  { key: 'newEnterpriseCost', label: '新企业需付', content: `¥ ${data.value?.newEnterpriseCost?.toFixed(2)} / 月` },
])

function handleReUpgrade() {
  emit('update:visible', false)
  emit('reUpgrade', props.order)
}
</script>

<template>
  <a-drawer :open="visible" title="升级进度" :size="480" @close="emit('update:visible', false)" destroy-on-hidden>
    <a-spin :spinning="loading">
      <div v-if="data">
        <!-- 升级中绿色提示 -->
        <a-alert v-if="isUpgrading && !isFailed" type="success" show-icon
          title="升级进行中 — 升级期间服务正常运行，新旧配置按实际生效天数分别计费" />

        <!-- 升级失败红色提示 -->
        <a-alert v-if="isFailed" type="error" show-icon
          :title="`升级失败 — ${data.upgradeFailReason || '服务器资源调整异常，配置已自动回滚'}`" />
        <a-button v-if="isFailed" type="primary" block style="margin-top: 12px" @click="handleReUpgrade">
          <template #icon><ReloadOutlined /></template>重新升配
        </a-button>

        <!-- 企业信息 -->
        <a-descriptions :items="infoItems" :column="1" bordered size="small" style="margin-top: 16px" />

        <!-- 升级步骤 Steps -->
        <div v-if="isUpgrading && !isFailed && data.stages?.length" class="upgrade-steps" style="margin-top: 16px">
          <div v-for="stage in data.stages" :key="stage.key" class="upgrade-step"
               :class="{ active: stage.status === 'active', done: stage.status === 'done', failed: stage.status === 'failed' }">
            <div class="step-marker">
              {{ stage.status === 'done' ? '✓' : stage.status === 'failed' ? '✗' : stage.status === 'active' ? '●' : '○' }}
            </div>
            <div class="step-body">
              <div class="step-title">{{ stage.label }}</div>
            </div>
          </div>
        </div>
      </div>
    </a-spin>
    <a-empty v-if="!loading && !data" description="暂无数据" :styles="{ padding: '40px 0' }" />
  </a-drawer>
</template>

<style scoped>
.upgrade-step { display: flex; gap: 14px; padding: 12px 0; align-items: flex-start; }
.upgrade-step + .upgrade-step { border-top: 1px solid #f0f0f0; }
.step-marker { font-size: 18px; width: 28px; text-align: center; flex-shrink: 0; color: #c0c4cc; line-height: 1.6; }
.upgrade-step.active .step-marker { color: #409eff; }
.upgrade-step.done .step-marker { color: #67c23a; }
.upgrade-step.failed .step-marker { color: #f56c6c; }
.step-body { flex: 1; }
.step-title { font-size: 14px; font-weight: 500; color: #c0c4cc; }
.upgrade-step.active .step-title { color: #409eff; font-weight: 600; }
.upgrade-step.done .step-title { color: #303133; }
.upgrade-step.failed .step-title { color: #f56c6c; }
</style>

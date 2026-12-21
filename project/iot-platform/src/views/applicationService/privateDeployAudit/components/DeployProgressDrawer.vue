<script setup>
import { ref, watch } from 'vue'
import { LoadingOutlined } from '@antdv-next/icons'
import { getDeployProgress } from '@/api/applicationService/privateDeployAudit.js'

const props = defineProps({
  visible: { type: Boolean, default: false },
  order: { type: Object, default: null }
})
const emit = defineEmits(['update:visible'])

const stages = ref([])
const deployStatus = ref('')
const loading = ref(false)

watch(() => props.visible, (val) => {
  if (val && props.order) {
    fetchProgress()
  }
})

async function fetchProgress() {
  loading.value = true
  try {
    const res = await getDeployProgress({ orderId: props.order.id })
    stages.value = res?.data?.stages || []
    deployStatus.value = res?.data?.deployStatus || ''
  } finally {
    loading.value = false
  }
}

const statusIcon = (status) => {
  if (status === 'done') return '✓'
  if (status === 'active') return '●'
  return '○'
}
</script>

<template>
  <a-drawer :open="visible" title="部署进度" :size="420" @close="emit('update:visible', false)" destroy-on-hidden>
    <a-spin :spinning="loading">
      <!-- 部署状态大框 -->
      <div v-if="deployStatus === 1" class="deploying-banner">
        <LoadingOutlined class="banner-icon" spin />
        <span>部署进行中...</span>
      </div>
      <div v-else-if="deployStatus === 2" class="deploying-banner success">
        <span>部署已完成</span>
      </div>
      <div v-else-if="deployStatus === 3" class="deploying-banner failed">
        <span>部署失败</span>
      </div>

      <!-- 信息小表格 -->
      <table class="info-table" v-if="order">
        <tbody>
          <tr><td class="tlabel">申请企业</td><td>{{ order.companyName || order.companyId }}</td></tr>
          <tr><td class="tlabel">部署编号</td><td>{{ order.orderNo }}</td></tr>
        </tbody>
      </table>

      <div class="steps-list">
        <div v-for="(stage, idx) in stages" :key="stage.key" class="step-item" :class="{ active: stage.status === 'active', done: stage.status === 'done' }">
          <div class="step-dot">{{ statusIcon(stage.status) }}</div>
          <div class="step-label">{{ stage.label }}</div>
        </div>
      </div>

    </a-spin>
  </a-drawer>
</template>

<style scoped>
/* 部署状态大框 */
.deploying-banner { background: #f0f9eb; border: 1px solid #b7eb8f; border-radius: 8px; padding: 20px 24px; display: flex; align-items: center; gap: 12px; font-size: 22px; font-weight: 600; color: #52c41a; margin-bottom: 20px; }
.deploying-banner.success { color: #52c41a; }
.deploying-banner.failed { background: #fef0f0; border-color: #ffa39e; color: #f5222d; }
.banner-icon { font-size: 26px; }

/* 信息小表格 */
.info-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 14px; }
.info-table td { padding: 8px 0; border-bottom: 1px solid #ebeef5; }
.tlabel { color: #909399; width: 72px; }

/* 步骤列表 */
.steps-list { display: flex; flex-direction: column; gap: 16px; }
.step-item { display: flex; align-items: center; gap: 12px; font-size: 15px; }
.step-dot { font-size: 20px; width: 28px; text-align: center; color: #c0c4cc; }
.step-item.active .step-dot { color: #409eff; }
.step-item.active .step-dot { animation: pulse 1.5s infinite; }
.step-item.done .step-dot { color: #67c23a; }
.step-label { color: #606266; }
.step-item.active .step-label { color: #409eff; font-weight: 600; }
.step-item.done .step-label { color: #67c23a; }
@keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }
</style>

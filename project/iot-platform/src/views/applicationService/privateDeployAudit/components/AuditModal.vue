<script setup>
import { CheckOutlined, CloseOutlined } from '@antdv-next/icons'
import { ref, watch, computed } from 'vue'
import { App } from 'antdv-next'
import { auditDeployOrder } from '@/api/applicationService/privateDeployAudit.js'
import { getServiceRegions, previewDeployFee } from '@/api/applicationService/privateDeploy.js'
import { getDeployBusinessConfig } from '@/api/company/businessConfig.js'

const { message } = App.useApp()

const props = defineProps({
  visible: { type: Boolean, default: false },
  order: { type: Object, default: null }
})
const emit = defineEmits(['update:visible', 'success'])

const showRejectReason = ref(false)
const rejectReason = ref('')
const submitLoading = ref(false)
const monthlyCostRate = ref(0)

// 企业需付 = 平台成本 × 月租费成本比（只读，自动计算）
const platformCost = computed(() => (preview.value?.platformCost || 0))
const enterpriseCost = computed(() => platformCost.value * monthlyCostRate.value)
const bizNotConfigured = computed(() => monthlyCostRate.value <= 0)

const regionAreaCode = ref('')
const maxDevices = ref(0)

// 最大设备数展示用（万单位），内部 maxDevices 保持原始值不变
const maxDevicesW = computed({
  get: () => maxDevices.value / 10000,
  set: (val) => { maxDevices.value = Math.round(val * 10000) }
})
const preview = ref(null)
const regions = ref([])

const regionOptions = computed(() =>
  regions.value.map(rg => ({
    label: rg.regionName,
    options: rg.areas.map(area => ({ label: area.areaName, value: area.areaCode }))
  }))
)

const instanceColumns = [
  { key: 'instanceCategory', title: '云主机类型', dataIndex: 'instanceCategory', width: 120 },
  { key: 'instanceType', title: '机型', dataIndex: 'instanceType', width: 110 },
  { key: 'spec', title: '规格', dataIndex: 'spec', width: 100 },
  { key: 'disk', title: '磁盘(G)', dataIndex: 'disk', width: 90, align: 'right' },
  { key: 'count', title: '数量', dataIndex: 'count', width: 70, align: 'right' },
]

const orderItems = computed(() => [
  { key: 'companyName', label: '企业名称', content: props.order?.companyName || props.order?.companyId },
  { key: 'companyId', label: '企业ID', content: props.order?.companyId },
])

watch(() => props.visible, (val) => {
  if (val && props.order) {
    regionAreaCode.value = props.order.regionAreaCode || ''
    maxDevices.value = props.order.maxDevices || 0
    showRejectReason.value = false
    rejectReason.value = ''
    fetchRegions()
    fetchBizConfig()
    refreshPreview()
  }
})

async function fetchRegions() {
  try {
    const res = await getServiceRegions({ status: 1 })
    regions.value = res?.data?.regions || []
  } catch (e) { /* ignore */ }
}

async function fetchBizConfig() {
  try {
    const res = await getDeployBusinessConfig({ companyId: props.order.companyId })
    monthlyCostRate.value = res?.data?.config?.monthlyCostRate || 0
  } catch {
    monthlyCostRate.value = 0
  }
}

async function refreshPreview() {
  if (!regionAreaCode.value || !maxDevices.value) return
  try {
    const res = await previewDeployFee({ regionAreaCode: regionAreaCode.value, maxDevices: maxDevices.value })
    preview.value = res?.data || null
  } catch (e) { /* ignore */ }
}

function onParamsChange() {
  refreshPreview()
}

async function handleAudit(action) {
  if (action === 'reject' && !rejectReason.value) {
    message.warning('请填写驳回原因')
    return
  }

  submitLoading.value = true
  try {
    await auditDeployOrder({
      orderId: props.order.id,
      action,
      rejectReason: rejectReason.value,
      regionAreaCode: regionAreaCode.value,
      maxDevices: maxDevices.value,
      platformCost: preview.value?.platformCost || 0
    })
    message.success(action === 'approve' ? '审核通过' : '审核驳回')
    emit('success')
  } catch (e) { /* server error handled */ } finally {
    submitLoading.value = false
  }
}

function handleClose() {
  emit('update:visible', false)
}
</script>

<template>
  <a-modal :open="visible" title="审核私有部署申请" :width="560" @cancel="handleClose" :mask="{ closable: false }"
    destroy-on-hidden>
    <div v-if="order">
      <a-descriptions :items="orderItems" :column="2" bordered size="small" />

      <a-form layout="vertical" style="margin-top: 16px">
        <a-form-item label="服务区域">
          <a-select v-model:value="regionAreaCode" :options="regionOptions" @change="onParamsChange"
            placeholder="请选择服务区域" style="width: 100%" />
        </a-form-item>
        <a-form-item label="最大设备数（万）">
          <a-input-number v-model:value="maxDevicesW" :min="0.1" :max="100" :step="1" :precision="1"
            @change="onParamsChange" style="width: 100%" />
        </a-form-item>
      </a-form>

      <!-- 配置预览 -->
      <div v-if="preview?.matched" class="config-preview">
        <div class="preview-title">配置预览</div>
        <div class="preview-row"><span class="plabel">档位</span><a-tag color="blue">{{ preview.tierName }}</a-tag></div>
        <div class="preview-row"><span class="plabel">总数量</span><span class="pvalue">{{ preview.totalCount }} 台</span></div>
        <div v-if="preview.rds" class="preview-row">
          <span class="plabel">RDS</span>
          <div class="prds-lines"><div v-for="(part, i) in preview.rds.split(' ')" :key="i">{{ part }}</div></div>
        </div>
        <div v-if="preview.details && preview.details.length" class="preview-details">
          <div class="details-title">实例清单</div>
          <a-table :data-source="preview.details" :columns="instanceColumns" size="small" bordered
            :pagination="false" :scroll="{ x: 500 }" row-key="instanceType" />
        </div>
        <div class="cost-section">
          <div class="preview-fee">
            <span>平台成本：</span><strong>&yen; {{ platformCost.toFixed(2) }} / 月</strong>
          </div>
          <a-form-item label="企业需付/月" required style="margin-top: 12px">
            <div class="cost-calc">
              <span>¥ {{ platformCost.toFixed(2) }}</span>
              <span class="cost-op">×</span>
              <span :class="{ 'cost-rate-muted': bizNotConfigured }">{{ bizNotConfigured ? '未配置' : monthlyCostRate.toFixed(4) }}</span>
              <span class="cost-op">=</span>
              <strong :class="{ 'cost-zero': bizNotConfigured }">¥ {{ enterpriseCost.toFixed(2) }}</strong>
            </div>
            <a-tag v-if="bizNotConfigured" color="error" style="margin-top: 6px">需配置私有化部署商务，企业需付 = 平台成本 × 0</a-tag>
          </a-form-item>
        </div>
      </div>
      <a-alert v-else-if="preview && !preview.matched" type="error" :closable="false" title="暂无可匹配的服务器配置" />

      <!-- 驳回原因 -->
      <div v-if="showRejectReason" style="margin-top: 16px">
        <a-textarea v-model:value="rejectReason" :rows="3" placeholder="请填写驳回原因（必填）" />
      </div>
    </div>

    <template #footer>
      <a-button @click="showRejectReason = !showRejectReason" :type="showRejectReason ? 'default' : 'danger'">
        <template #icon><CloseOutlined /></template>{{ showRejectReason ? '取消驳回' : '驳回' }}
      </a-button>
      <a-button v-if="showRejectReason" type="danger" :loading="submitLoading" @click="handleAudit('reject')"><template #icon><CloseOutlined /></template>确认驳回</a-button>
      <a-button type="primary" :loading="submitLoading" :disabled="showRejectReason ? false : (!preview?.matched || bizNotConfigured)" @click="handleAudit('approve')">
        <template #icon><CheckOutlined /></template>通过
      </a-button>
    </template>
  </a-modal>
</template>

<style scoped>
.config-preview { background: #f5f7fa; padding: 16px 20px; border-radius: 6px; margin-top: 8px; }
.preview-title { font-size: 13px; font-weight: 600; color: #606266; margin-bottom: 14px; }
.preview-row { display: flex; align-items: flex-start; gap: 16px; margin-bottom: 10px; font-size: 14px; line-height: 1.6; }
.preview-row:last-of-type { margin-bottom: 0; }
.plabel { color: #909399; min-width: 48px; flex-shrink: 0; }
.pvalue { color: #303133; font-weight: 500; }
.prds-lines { display: flex; flex-direction: column; color: #303133; font-weight: 500; }
.preview-fee { font-size: 14px; padding-top: 10px; margin-top: 10px; border-top: 1px solid #e4e7ed; }
.preview-fee span { color: #909399; }
.preview-fee strong { font-size: 16px; color: #67c23a; }
.preview-details { margin-top: 14px; padding-top: 12px; border-top: 1px solid #e4e7ed; }
.details-title { font-size: 13px; font-weight: 600; color: #606266; margin-bottom: 8px; }
.cost-calc { display: flex; align-items: center; gap: 8px; font-size: 15px; color: #303133; }
.cost-op { color: #909399; }
.cost-calc strong { font-size: 18px; color: #409eff; }
.cost-calc strong.cost-zero { color: #f5222d; }
.cost-rate-muted { color: #c0c4cc; }
</style>

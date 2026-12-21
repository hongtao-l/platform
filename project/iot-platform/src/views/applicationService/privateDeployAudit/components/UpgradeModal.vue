<script setup>
import { CheckOutlined, CloseOutlined } from '@antdv-next/icons'
import { ref, computed, watch } from 'vue'
import { App } from 'antdv-next'
import { initiateUpgrade } from '@/api/applicationService/privateDeployAudit.js'
import { previewDeployFee } from '@/api/applicationService/privateDeploy.js'
import { getDeployBusinessConfig } from '@/api/company/businessConfig.js'

const { message, modal } = App.useApp()

const props = defineProps({
  visible: { type: Boolean, default: false },
  order: { type: Object, default: null }
})
const emit = defineEmits(['update:visible', 'success'])

const form = ref({
  newDeviceCount: 0
})

const monthlyCostRate = ref(0)

// 企业需付 = 新平台成本 × 月租费成本比（只读，自动计算）
const newPlatformCost = computed(() => newPreview.value?.platformCost || 0)
const newEnterpriseCost = computed(() => newPlatformCost.value * monthlyCostRate.value)
const bizNotConfigured = computed(() => monthlyCostRate.value <= 0)

// 新设备数展示用（万单位），内部 newDeviceCount 保持原始值不变
const newDeviceCountW = computed({
  get: () => form.value.newDeviceCount ? form.value.newDeviceCount / 10000 : undefined,
  set: (val) => { form.value.newDeviceCount = val ? Math.round(val * 10000) : 0 }
})

// 当前设备数展示（万）
const currentDeviceCountW = computed(() => (props.order?.maxDevices || 0) / 10000)

const newPreview = ref(null)
const submitting = ref(false)
let previewTimer = null

watch(() => props.visible, (val) => {
  if (val && props.order) {
    form.value.newDeviceCount = 0
    newPreview.value = null
    fetchBizConfig()
  }
})

async function fetchBizConfig() {
  try {
    const res = await getDeployBusinessConfig({ companyId: props.order.companyId })
    monthlyCostRate.value = res?.data?.config?.monthlyCostRate || 0
  } catch {
    monthlyCostRate.value = 0
  }
}

// 监听设备数变化，防抖后查询新配置预览
watch(() => form.value.newDeviceCount, (val) => {
  clearTimeout(previewTimer)
  if (val > (props.order?.maxDevices || 0)) {
    previewTimer = setTimeout(doPreview, 300)
  } else {
    newPreview.value = null
  }
})

async function doPreview() {
  if (!form.value.newDeviceCount) return
  try {
    const res = await previewDeployFee({
      regionAreaCode: props.order.regionAreaCode,
      maxDevices: form.value.newDeviceCount
    })
    newPreview.value = res?.data || null
  } catch (e) { /* ignore */ }
}

const canSubmit = computed(() => {
  return form.value.newDeviceCount > props.order.maxDevices
    && newPreview.value?.matched
    && !bizNotConfigured.value
})

const orderItems = computed(() => [
  { key: 'companyName', label: '企业名称', content: props.order?.companyName || props.order?.companyId },
  { key: 'orderNo', label: '部署编号', content: props.order?.orderNo },
])

const instanceColumns = [
  { key: 'instanceCategory', title: '云主机类型', dataIndex: 'instanceCategory', width: 120 },
  { key: 'instanceType', title: '机型', dataIndex: 'instanceType', width: 110 },
  { key: 'spec', title: '规格', dataIndex: 'spec', width: 100 },
  { key: 'disk', title: '磁盘(G)', dataIndex: 'disk', width: 90, align: 'right' },
  { key: 'count', title: '数量', dataIndex: 'count', width: 70, align: 'right' },
]

async function handleSubmit() {
  if (!canSubmit.value) return
  modal.confirm({
    title: '确认升配',
    content: '确认发起升配？升级当月将按新旧配置的实际生效天数比例拆分计费。',
    okText: '确认',
    cancelText: '取消',
    onOk: async () => {
      submitting.value = true
      try {
        await initiateUpgrade({
          orderId: props.order.id,
          newDeviceCount: form.value.newDeviceCount,
          newPlatformCost: newPreview.value?.platformCost || 0
        })
        message.success('升配已发起，正在处理中')
        emit('success')
      } catch (e) { /* server error handled */ } finally {
        submitting.value = false
      }
    }
  })
}

function handleClose() {
  emit('update:visible', false)
}
</script>

<template>
  <a-modal :open="visible" title="升配" :width="640" @cancel="handleClose" :mask="{ closable: false }" destroy-on-hidden>
    <div v-if="order">
      <!-- 企业信息 -->
      <a-descriptions :items="orderItems" :column="2" bordered size="small" />

      <!-- 当前配置 -->
      <div class="current-config-section" style="margin-top: 16px">
        <div class="section-title">当前配置</div>
        <div class="config-row">设备数：{{ currentDeviceCountW }} 万</div>
        <div class="config-row" v-if="order.configSnapshot">
          RDS: {{ order.configSnapshot.rds }}
        </div>
        <div v-if="order.configSnapshot?.details?.length" class="preview-details">
          <div class="details-title">实例清单</div>
          <a-table :data-source="order.configSnapshot.details" :columns="instanceColumns" size="small" bordered
            :pagination="false" :scroll="{ x: 500 }" row-key="instanceType" />
        </div>
        <div class="config-row">平台成本：¥ {{ (order.platformCost || 0).toFixed(2) }} / 月</div>
        <div class="config-row">企业需付：¥ {{ (order.enterpriseCost || 0).toFixed(2) }} / 月</div>
      </div>

      <!-- 新设备数 -->
      <a-form layout="vertical" style="margin-top: 16px">
        <a-form-item label="新设备数（万）" required>
          <a-input-number v-model:value="newDeviceCountW" :min="0.1" :max="100" :step="0.1" :precision="1" style="width: 100%" />
          <div class="input-hint">需大于 {{ currentDeviceCountW }} 万，仅支持升配</div>
        </a-form-item>
      </a-form>

      <!-- 新配置预览 -->
      <div v-if="newPreview?.matched" class="new-config-section">
        <div class="section-title" style="color: #67c23a">新配置预览</div>
        <div class="config-row">档位：<a-tag color="success">{{ newPreview.tierName }}</a-tag></div>
        <div class="config-row">RDS: {{ newPreview.rds }}</div>
        <div v-if="newPreview.details?.length" class="preview-details">
          <div class="details-title">实例清单</div>
          <a-table :data-source="newPreview.details" :columns="instanceColumns" size="small" bordered
            :pagination="false" :scroll="{ x: 500 }" row-key="instanceType" />
        </div>
        <a-divider />
        <div class="config-row">新平台成本：¥ {{ newPlatformCost.toFixed(2) }} / 月（只读）</div>
        <a-form-item label="新企业需付" required style="margin-top: 12px">
          <div class="cost-calc">
            <span>¥ {{ newPlatformCost.toFixed(2) }}</span>
            <span class="cost-op">×</span>
            <span :class="{ 'cost-rate-muted': bizNotConfigured }">{{ bizNotConfigured ? '未配置' : monthlyCostRate.toFixed(4) }}</span>
            <span class="cost-op">=</span>
            <strong :class="{ 'cost-zero': bizNotConfigured }">¥ {{ newEnterpriseCost.toFixed(2) }}</strong>
          </div>
          <a-tag v-if="bizNotConfigured" color="error" style="margin-top: 6px">需配置私有化部署商务，企业需付 = 平台成本 × 0</a-tag>
        </a-form-item>
      </div>
      <a-alert v-else-if="newPreview && !newPreview.matched" type="error" :closable="false" title="暂无可匹配的服务器配置，请联系管理员" style="margin-top: 12px" />

      <!-- 变更对比 -->
      <div v-if="newPreview?.matched" class="compare-section" style="margin-top: 16px">
        <div class="section-title">变更对比</div>
        <div class="compare-row">
          设备数：{{ currentDeviceCountW }} 万 → {{ newDeviceCountW }} 万
          （+{{ (newDeviceCountW - currentDeviceCountW).toFixed(1) }} 万）
        </div>
        <div class="compare-row" v-if="newPreview.tierName !== order.configSnapshot?.tierName">
          配置：{{ order.configSnapshot?.tierName }} → {{ newPreview.tierName }}
        </div>
        <div class="compare-row">
          企业需付：¥{{ (order.enterpriseCost || 0).toFixed(2) }} → ¥{{ newEnterpriseCost.toFixed(2) }}
          （+¥{{ (newEnterpriseCost - (order.enterpriseCost || 0)).toFixed(2) }}）
        </div>
      </div>

      <!-- 提示 -->
      <a-alert type="info" :closable="false" show-icon style="margin-top: 12px">
        <template #title>
          升级当月将按新旧配置的实际生效天数比例拆分计费
        </template>
      </a-alert>
    </div>

    <template #footer>
      <a-button @click="handleClose"><template #icon><CloseOutlined /></template>取消</a-button>
      <a-button type="primary" :loading="submitting" :disabled="!canSubmit" @click="handleSubmit"><template #icon><CheckOutlined /></template>确认升配</a-button>
    </template>
  </a-modal>
</template>

<style scoped>
.section-title { font-size: 13px; font-weight: 600; color: #606266; margin-bottom: 10px; }
.config-row { font-size: 14px; line-height: 1.8; color: #303133; }
.current-config-section { background: #f5f7fa; padding: 16px 20px; border-radius: 6px; }
.new-config-section { background: #f0f9eb; padding: 16px 20px; border-radius: 6px; margin-top: 12px; }
.compare-section { background: #ecf5ff; padding: 16px 20px; border-radius: 6px; }
.compare-row { font-size: 14px; line-height: 1.8; color: #409eff; font-weight: 500; }
.input-hint { font-size: 12px; color: #909399; margin-top: 4px; }
.preview-details { margin-top: 14px; padding-top: 12px; border-top: 1px solid #e4e7ed; }
.details-title { font-size: 13px; font-weight: 600; color: #606266; margin-bottom: 8px; }
.cost-calc { display: flex; align-items: center; gap: 8px; font-size: 15px; color: #303133; }
.cost-op { color: #909399; }
.cost-calc strong { font-size: 18px; color: #409eff; }
.cost-calc strong.cost-zero { color: #f5222d; }
.cost-rate-muted { color: #c0c4cc; }
</style>

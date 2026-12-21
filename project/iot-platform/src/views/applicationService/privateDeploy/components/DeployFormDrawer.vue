<script setup>
import { CheckOutlined, CloseOutlined } from '@antdv-next/icons'
import { ref, watch, computed } from 'vue'
import { App } from 'antdv-next'
import { getServiceRegions, previewDeployFee, submitDeployOrder } from '@/api/applicationService/privateDeploy.js'

const { message, modal } = App.useApp()

const props = defineProps({
  visible: { type: Boolean, default: false },
  isRetry: { type: Boolean, default: false },
  lastParams: { type: Object, default: () => ({}) }
})

const emit = defineEmits(['update:visible', 'submit-success'])

const title = computed(() => props.isRetry ? '重新申请' : '发起私有部署')

const form = ref({ regionAreaCode: '', maxDevices: 1000 })

// 最大设备数展示用（万单位），内部 maxDevices 保持原始值不变
const maxDevicesW = computed({
  get: () => form.value.maxDevices / 10000,
  set: (val) => { form.value.maxDevices = Math.round(val * 10000) }
})
const regions = ref([])
const preview = ref(null)
const loadingRegions = ref(false)
const loadingPreview = ref(false)
const submitting = ref(false)
let previewTimer = null

const regionOptions = computed(() =>
  regions.value.map(rg => ({
    label: rg.regionName,
    options: rg.areas.map(area => ({ label: area.areaName, value: area.areaCode }))
  }))
)

const previewColumns = [
  { key: 'instanceCategory', title: '云主机类型', dataIndex: 'instanceCategory', align: 'center' },
  { key: 'instanceType', title: '机型', dataIndex: 'instanceType', align: 'center' },
  { key: 'spec', title: '规格', dataIndex: 'spec', align: 'center' },
  { key: 'disk', title: '磁盘(G)', dataIndex: 'disk', align: 'center' },
  { key: 'count', title: '数量(台)', dataIndex: 'count', align: 'center' },
]

// 回填参数
watch(() => props.visible, (val) => {
  if (val) {
    if (props.isRetry && props.lastParams.regionAreaCode) {
      form.value.regionAreaCode = props.lastParams.regionAreaCode
      form.value.maxDevices = props.lastParams.maxDevices
    } else {
      form.value = { regionAreaCode: '', maxDevices: 1000 }
    }
    fetchRegions()
    doPreview()
  }
})

async function fetchRegions() {
  loadingRegions.value = true
  try {
    const res = await getServiceRegions({ status: 1 })
    regions.value = res?.data?.regions || []
  } finally {
    loadingRegions.value = false
  }
}

function onParamChange() {
  clearTimeout(previewTimer)
  previewTimer = setTimeout(doPreview, 300)
}

async function doPreview() {
  if (!form.value.regionAreaCode || !form.value.maxDevices) {
    preview.value = null
    return
  }
  loadingPreview.value = true
  try {
    const res = await previewDeployFee({ regionAreaCode: form.value.regionAreaCode, maxDevices: form.value.maxDevices })
    preview.value = res?.data || null
  } finally {
    loadingPreview.value = false
  }
}

function handleSubmit() {
  if (!form.value.regionAreaCode) {
    message.warning('请选择服务区域')
    return
  }
  if (!form.value.maxDevices || form.value.maxDevices < 1 || form.value.maxDevices > 1000000) {
    message.warning('最大设备数需在0.1~100万之间')
    return
  }
  if (!preview.value?.matched) {
    message.warning('暂无可匹配的服务器配置')
    return
  }

  modal.confirm({
    title: '确认提交',
    content: '提交后将进入平台审核，审核通过后自动开通服务器并部署服务。',
    okText: '确认',
    cancelText: '取消',
    onOk: async () => {
      submitting.value = true
      try {
        await submitDeployOrder({
          regionAreaCode: form.value.regionAreaCode,
          maxDevices: form.value.maxDevices,
          platformCost: preview.value?.platformCost || 0
        })
        message.success(props.isRetry ? '重新部署申请已提交' : '私有部署申请已提交')
        emit('submit-success')
      } catch (e) {
        // 服务端返回错误已自动提示
      } finally {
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
  <a-drawer :open="visible" :title="title" :size="500" @close="handleClose" destroy-on-hidden>
    <a-spin :spinning="loadingRegions">
      <a-form :model="form" :label-col="{ flex: '140px' }" label-align="right">
        <a-form-item label="服务商">
          <a-input :value="'腾讯云'" disabled />
        </a-form-item>

        <a-form-item label="服务区域" required>
          <a-select v-model:value="form.regionAreaCode" :options="regionOptions" placeholder="请选择服务区域" @change="onParamChange" style="width: 100%" />
        </a-form-item>

        <a-form-item label="最大设备数（万）" required>
          <a-input-number v-model:value="maxDevicesW" :min="0.1" :max="100" :step="1" :precision="1" @change="onParamChange" style="width: 100%" />
          <div class="input-hint">0.1 ~ 100 万</div>
        </a-form-item>

        <!-- 配置预览 -->
        <div v-if="preview" class="preview-section">
          <div v-if="preview.matched" class="config-preview">
            <div class="preview-title">匹配的配置档位</div>
            <div class="preview-row"><span class="plabel">档位</span><a-tag color="blue">{{ preview.tierName }}</a-tag></div>
            <div class="preview-row"><span class="plabel">总数量</span><span class="pvalue">{{ preview.totalCount }} 台</span></div>
            <div class="preview-row">
              <span class="plabel">RDS</span>
              <div class="prds-lines"><div v-for="(part, i) in preview.rds.split(' ')" :key="i">{{ part }}</div></div>
            </div>
            <div v-if="preview.details && preview.details.length" class="preview-details">
              <div class="details-title">实例清单</div>
              <a-table :data-source="preview.details" :columns="previewColumns" size="small" bordered class="details-table"
                :pagination="false" :scroll="{ x: 500 }" row-key="instanceType" />
            </div>
            <div class="fee-preview">
              <div class="fee-label">平台成本 / 月</div>
              <div v-if="preview.platformCost > 0" class="fee-value">&yen; {{ preview.platformCost.toFixed(2) }} / 月</div>
              <div v-else class="fee-value pending">待运维报价（暂不影响提交）</div>
            </div>
          </div>
          <div v-else class="no-match">
            <a-alert type="error" title="暂无可匹配的服务器配置，请联系管理员" />
          </div>
        </div>

      </a-form>
    </a-spin>

    <template #footer>
      <a-button @click="handleClose"><template #icon><CloseOutlined /></template>取消</a-button>
      <a-button type="primary" :loading="submitting" :disabled="!preview?.matched" @click="handleSubmit"><template #icon><CheckOutlined /></template>提交申请</a-button>
    </template>
  </a-drawer>
</template>

<style scoped>
.input-hint { font-size: 12px; color: #909399; margin-top: 4px; }
.preview-section { margin-top: 16px; }
.config-preview { background: #f5f7fa; padding: 16px 20px; border-radius: 6px; }
.preview-title { font-size: 13px; font-weight: 600; color: #606266; margin-bottom: 14px; }
.preview-row { display: flex; align-items: flex-start; gap: 16px; margin-bottom: 10px; font-size: 14px; line-height: 1.6; }
.preview-row:last-of-type { margin-bottom: 0; }
.plabel { color: #909399; min-width: 48px; flex-shrink: 0; }
.pvalue { color: #303133; font-weight: 500; }
.prds-lines { display: flex; flex-direction: column; color: #303133; font-weight: 500; }
.preview-details { margin-top: 14px; padding-top: 12px; border-top: 1px solid #e4e7ed; }
.details-title { font-size: 13px; font-weight: 600; color: #606266; margin-bottom: 8px; }
.details-table { width: 100% !important; }
.no-match { margin-top: 8px; }
.fee-preview { background: #f0f9eb; padding: 14px 16px; border-radius: 6px; margin-top: 12px; text-align: center; }
.fee-label { font-size: 13px; color: #606266; }
.fee-value { font-size: 22px; color: #67c23a; font-weight: 700; }
.fee-value.pending { font-size: 14px; color: #909399; font-weight: normal; }
</style>

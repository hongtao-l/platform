<template>
  <div class="biz-section">
    <div class="biz-section__header">
      <span class="biz-section__title">私有化部署商务</span>
      <a-button v-if="!disabled" type="link" @click="openDialog">
        <template #icon><EditOutlined /></template>编辑
      </a-button>
    </div>
    <div class="biz-card">
      <div class="biz-card__row">
        <span class="biz-card__label">月租费成本比</span>
        <span class="biz-card__value" :class="{ 'biz-card__value--muted': !config?.monthlyCostRate }">{{ fmtRate(config?.monthlyCostRate) }}</span>
        <span class="biz-card__hint">企业需付 = 平台成本 × 月租费成本比</span>
      </div>
      <div class="biz-card__row">
        <span class="biz-card__label">弹性云资源用量成本比</span>
        <span class="biz-card__value" :class="{ 'biz-card__value--muted': !config?.elasticCostRate }">{{ fmtRate(config?.elasticCostRate) }}</span>
        <span class="biz-card__hint">弹性账单企业需付 = 成本单价 × 弹性比 × 用量</span>
      </div>
      <div class="biz-card__footer" v-if="config?.updatedAt">
        最近更新 {{ config.updatedAt }}&ensp;操作人：{{ config.operatorName || '—' }}
      </div>
    </div>

    <a-modal v-model:open="dialogVisible" :title="`设置私有化部署商务 - ${companyData?.name || ''}`" :width="520"
      :confirm-loading="saving" @ok="save" @after-close="resetForm">
      <a-form layout="vertical">
        <a-form-item label="月租费成本比" required>
          <a-input-number v-model:value="form.monthlyCostRate" :min="0" :precision="4" style="width: 100%" />
        </a-form-item>
        <a-form-item label="弹性云资源用量成本比" required>
          <a-input-number v-model:value="form.elasticCostRate" :min="0" :precision="4" style="width: 100%" />
        </a-form-item>
      </a-form>
    </a-modal>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import { App } from 'antdv-next'
import { EditOutlined } from '@antdv-next/icons'
import { getDeployBusinessConfig, saveDeployBusinessConfig } from '@/api/company/businessConfig.js'

const { message } = App.useApp()
const props = defineProps({ companyData: Object, disabled: Boolean })
const config = ref(null)
const dialogVisible = ref(false)
const saving = ref(false)
const form = ref({ monthlyCostRate: 0, elasticCostRate: 0 })

function fmtRate(val) {
  if (!val) return '未配置'
  return Number(val).toFixed(4)
}

async function load() {
  const companyId = props.companyData?.companyId
  if (!companyId) return
  try {
    const res = await getDeployBusinessConfig({ companyId })
    if (res.code === 0) config.value = res.data.config || null
  } catch {
    config.value = null
  }
}

watch(() => props.companyData?.companyId, (id) => { if (id) load() }, { immediate: true })

function openDialog() {
  form.value = {
    monthlyCostRate: config.value?.monthlyCostRate ?? 0,
    elasticCostRate: config.value?.elasticCostRate ?? 0,
  }
  dialogVisible.value = true
}
function resetForm() {
  form.value = { monthlyCostRate: 0, elasticCostRate: 0 }
}
async function save() {
  const monthly = Number(form.value.monthlyCostRate)
  const elastic = Number(form.value.elasticCostRate)
  if (!monthly || monthly <= 0) {
    message.error('月租费成本比必填，且需大于 0')
    return
  }
  if (!elastic || elastic <= 0) {
    message.error('弹性云资源用量成本比必填，且需大于 0')
    return
  }
  saving.value = true
  try {
    const res = await saveDeployBusinessConfig({
      companyId: props.companyData.companyId,
      monthlyCostRate: monthly,
      elasticCostRate: elastic,
    })
    if (res.code === 0) {
      message.success('私有化部署商务配置已保存')
      dialogVisible.value = false
      load()
    } else {
      message.error(res.msg || '保存失败')
    }
  } finally {
    saving.value = false
  }
}
</script>

<style scoped>
.biz-section { padding: 20px 0; }
.biz-section__header { display: flex; align-items: center; gap: 16px; margin-bottom: 16px; }
.biz-section__title { font-size: 15px; font-weight: 600; color: #303133; }
.biz-card { padding: 16px; border: 1px solid #ebeef5; border-radius: 8px; background: #fafafa; }
.biz-card__row { display: flex; align-items: center; gap: 12px; margin-bottom: 12px; }
.biz-card__label { width: 180px; color: #606266; }
.biz-card__value { font-weight: 600; }
.biz-card__value--muted { color: #b0b3bb; font-weight: normal; }
.biz-card__hint { color: #909399; font-size: 12px; }
.biz-card__footer { color: #909399; font-size: 12px; }
</style>

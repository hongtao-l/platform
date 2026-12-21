<script setup>
import { CloseOutlined, DeleteOutlined, PlusOutlined, SaveOutlined } from '@antdv-next/icons'
import { ref, reactive, watch, computed } from 'vue'
import { App } from 'antdv-next'
import { createConfig, updateConfig } from '@/api/share/adProfit.js'
import { getRelatedCompanies } from '@/api/company/cooperation.js'
import { getRegionAreaList } from '@/api/common.js'
import appPlatformCascader from '@/components/select/appPlatformCascader.vue'
import { useAppStore } from '@/stores/app.js'

const { message } = App.useApp()
const appStore = useAppStore()
const isPlatform = computed(() => appStore.isPlatform)

const props = defineProps({
  visible: { type: Boolean, default: false },
  editData: { type: Object, default: null },
  // 平台代企业操作：顶部所选 App 企业（分出方）；企业账号为空
  companyId: { type: String, default: '' },
  companyName: { type: String, default: '' },
})

const emit = defineEmits(['close'])

// 归属企业：编辑时以规则原归属为准，新增时用顶部所选企业
const effectiveCompanyId = computed(() => props.editData?.fromCompanyId || props.companyId || '')
const effectiveCompanyName = computed(() => props.editData?.fromCompanyName || props.companyName || '')

const formRef = ref(null)
const submitting = ref(false)
const isEdit = ref(false)
const companyOptions = ref([])
const companyLoading = ref(false)
const countryOptions = ref([])

const form = reactive({
  toCompanyId: '',
  configMode: 1,
  app: [],
  shareRate: 0,
  countryRates: [],
})

// 配置模式：手动/自动（a-radio-group :options + option-type="button"）
const configModeOptions = [
  { label: '手动配置', value: 1 },
  { label: '自动配置', value: 2 },
]

const rules = {
  toCompanyId: [{ required: true, message: '请选择分润企业', trigger: 'change' }],
  shareRate: [
    { required: true, message: '请输入分润比例', trigger: 'blur' },
    { type: 'number', min: 0, max: 100, message: '分润比例需在0%~100%之间', trigger: 'blur' },
  ],
  app: [{ required: true, message: '请选择分润App', trigger: 'change', type: 'array', min: 1 }],
}

async function fetchCompanyOptions() {
  companyLoading.value = true
  try {
    const res = await getRelatedCompanies(effectiveCompanyId.value || undefined)
    if (res.code === 0) {
      const list = res.data?.partnerCompanies || []
      companyOptions.value = list.map(item => ({
        label: `${item.companyName} (${item.companyId})`,
        value: item.companyId,
      }))
    }
  } catch { /* ignore */ }
  finally { companyLoading.value = false }
}

async function fetchCountryOptions() {
  try {
    const res = await getRegionAreaList()
    if (res.code === 0) {
      countryOptions.value = (res.data || []).map(c => ({
        label: c.name,
        value: c.code,
      }))
    }
  } catch { /* ignore */ }
}

watch(() => props.visible, (val) => {
  if (val) {
    fetchCompanyOptions()
    fetchCountryOptions()
    if (props.editData) {
      isEdit.value = true
      Object.assign(form, {
        toCompanyId: props.editData.toCompanyId || '',
        configMode: props.editData.configMode || 1,
        app: props.editData.app || [],
        shareRate: props.editData.shareRate || 0,
        countryRates: props.editData.countryRates || [],
      })
    } else {
      isEdit.value = false
      Object.assign(form, {
        toCompanyId: '', configMode: 1, app: [], shareRate: 0, countryRates: [],
      })
    }
  }
})

// 分润企业变化时清空已选分润App（可选App列表随企业变化）
function onCompanyChange() {
  form.app = []
}

function addCountryRate() {
  form.countryRates.push({ country: '', countryName: '', rate: 0 })
}
function removeCountryRate(index) {
  form.countryRates.splice(index, 1)
}
// 已被其他行选中的国家置为不可选
function isCountryDisabled(countryCode, currentIdx) {
  return form.countryRates.some((r, i) => i !== currentIdx && r.country === countryCode)
}

async function handleSubmit() {
  try { await formRef.value.validate() } catch { return }

  submitting.value = true
  try {
    const data = {
      toCompanyId: form.toCompanyId,
      configMode: form.configMode,
      shareRate: form.shareRate,
      // 始终携带数组（清空时 []）：后端以 nil 表示「未传不更新」，传 undefined 会省略字段导致旧值残留
      countryRates: form.countryRates,
    }
    if (isEdit.value) {
      data.id = props.editData.id
    } else if (effectiveCompanyId.value) {
      // 平台代企业操作：新增时指定归属 App 企业
      data.fromCompanyId = effectiveCompanyId.value
    }
    if (form.configMode === 1) {
      data.app = form.app
    }

    const res = isEdit.value ? await updateConfig(data) : await createConfig(data)
    if (res.code === 0) {
      message.success(isEdit.value ? '规则已更新' : '规则已创建')
      emit('close', true)
    }
  } catch (e) {
    message.error(e?.message || '操作失败')
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <a-drawer :open="visible" :title="isEdit ? '编辑分润规则' : '创建分润规则'" :size="600"
    :mask="{ closable: false }" @close="emit('close', false)">
    <a-form ref="formRef" :model="form" :rules="rules" layout="vertical" class="ad-config-form">

      <!-- 平台代企业操作：归属 App 企业 -->
      <a-form-item v-if="isPlatform" label="App 企业">
        <div class="font-600">{{ effectiveCompanyName || effectiveCompanyId || '—' }}</div>
        <div class="text-12 color-#999">{{ effectiveCompanyId }}</div>
      </a-form-item>

      <!-- 分润企业 -->
      <a-form-item label="分润企业" name="toCompanyId">
        <a-select v-model:value="form.toCompanyId" show-search allow-clear :loading="companyLoading"
          :disabled="isEdit" :option-filter-prop="['label', 'value']" placeholder="请选择合作企业" class="w-full"
          :options="companyOptions" @change="onCompanyChange" />
      </a-form-item>

      <!-- 配置模式 -->
      <a-form-item label="配置模式" name="configMode">
        <a-radio-group v-model:value="form.configMode" :options="configModeOptions" option-type="button" />
      </a-form-item>

      <!-- 分润App（仅手动）：先选分润企业后才可点击 -->
      <a-form-item v-if="form.configMode === 1" label="分润App" name="app">
        <app-platform-cascader v-model:identifier="form.app" :multiple="true" :to-company-id="form.toCompanyId"
          :company-id="effectiveCompanyId" :disabled="!form.toCompanyId" :config-id="editData?.id"
          :placeholder="form.toCompanyId ? '请选择生效应用' : '请先选择分润企业'" />
      </a-form-item>

      <!-- 分润比例块 -->
      <a-divider title-placement="start">分润比例设置</a-divider>

      <a-form-item label="分润比例" name="shareRate">
        <div class="rate-block">
          <div class="rate-block-item">
            <div class="rate-block-label">统一比例</div>
            <div class="rate-block-control">
              <a-input-number v-model:value="form.shareRate" :min="0" :max="100" :precision="2"
                style="width:160px" />
              <span class="rate-unit">%</span>
            </div>
            <div class="rate-block-hint">统一配置，对所有国家生效，可设为 0%（不分润）</div>
          </div>

          <a-divider style="margin:16px 0" />

          <div class="rate-block-item">
            <div class="rate-block-label">自定义国家比例</div>
            <div class="rate-block-hint">自定义优先于统一比例，未在列表中按统一比例计算</div>
            <div v-for="(item, idx) in form.countryRates" :key="idx" class="country-rate-row">
              <a-select v-model:value="item.country" show-search allow-clear :option-filter-prop="['label', 'value']"
                placeholder="选择国家" style="width:140px" :options="countryOptions"
                @change="(val) => { const opt = countryOptions.find(c => c.value === val); if (opt) item.countryName = opt.label }" />
              <a-input-number v-model:value="item.rate" :min="0" :max="100" :precision="2"
                style="width:140px;margin:0 8px" />
              <span class="rate-unit">%</span>
              <a-button type="link" danger @click="removeCountryRate(idx)"><template #icon><DeleteOutlined /></template>删除</a-button>
            </div>
            <a-button type="link" style="margin-top:8px" @click="addCountryRate">
              <template #icon><PlusOutlined /></template>+ 添加国家比例
            </a-button>
          </div>
        </div>
      </a-form-item>
    </a-form>

    <template #footer>
      <a-space>
        <a-button @click="emit('close', false)"><template #icon><CloseOutlined /></template>取消</a-button>
        <a-button type="primary" :loading="submitting" @click="handleSubmit"><template #icon><SaveOutlined /></template>保存</a-button>
      </a-space>
    </template>
  </a-drawer>
</template>

<style scoped>
.w-full {
  width: 100%;
}

.rate-block {
  background: rgb(249, 249, 249);
  border: 1px solid rgb(235, 235, 235);
  border-radius: 8px;
  padding: 20px;
  width: 100%;
}

.rate-block-label {
  font-size: 14px;
  font-weight: 500;
  color: #303133;
  margin-bottom: 8px;
}

.rate-block-hint {
  font-size: 12px;
  color: #909399;
  margin-top: 4px;
}

.rate-block-control {
  display: flex;
  align-items: center;
}

.rate-unit {
  margin-left: 8px;
  color: #606266;
}

.country-rate-row {
  display: flex;
  align-items: center;
  margin-bottom: 8px;
}

.country-rate-row:last-child {
  margin-bottom: 0;
}
</style>

﻿<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { App } from 'antdv-next'
import { ExperimentOutlined, ReloadOutlined } from '@antdv-next/icons'
import { getCsEnterpriseOptions } from '@/api/customer/admin/csAdmin.js'
import { simulateRouting } from '@/api/customer/csLicenseRouting.js'

const { message } = App.useApp()

const form = reactive({
  mode: 'A',
  companyId: undefined,
  clientUid: '',
  deviceId: '',
  license: '',
  productId: '',
  bCompanyId: '',
})
const loading = ref(false)
const result = ref(null)
const companyOptions = ref([])
const companyLoading = ref(false)

// B 模式三选一：恰好一个非空时才允许提交
const modeBActiveField = computed(() => {
  const fields = [
    { name: 'license', value: form.license.trim() },
    { name: 'product_id', value: form.productId.trim() },
    { name: 'company_id', value: form.bCompanyId.trim() },
  ]
  const filled = fields.filter((f) => f.value !== '')
  return filled.length === 1 ? filled[0].name : null
})

function isModeBFieldDisabled(name) {
  if (form.mode !== 'B') return false
  if (name !== 'license' && form.license.trim() !== '') return true
  if (name !== 'product_id' && form.productId.trim() !== '') return true
  if (name !== 'company_id' && form.bCompanyId.trim() !== '') return true
  return false
}

const submitDisabled = computed(() => {
  // A 模式（设备路由）生态暂未接入
  if (form.mode === 'A') return true
  if (!form.companyId) return true
  return modeBActiveField.value === null
})

const fallbackReasonMap = {
  none: '命中 License 映射',
  matched_by_product_id: '通过 ProductID 兜底',
  matched_by_company_id: '通过 CompanyID 兜底',
  license_not_mapped: 'License/ProductID/CompanyID 均未配置映射，使用默认组',
  no_routing_key_in_device: '设备上无 License/ProductID/CompanyID，使用默认组',
  no_device_selected: '未选择设备，使用默认组',
  device_query_failed: '设备查询失败',
  device_query_failed_with_no_history: '设备查询失败且无历史，使用默认组',
  used_history_license: '设备查询失败，使用历史 License',
  group_no_online_seat: '目标客服组无在线席位，使用默认组',
  no_uid: '未提供 UID',
}

function fallbackReasonLabel(reason) {
  if (!reason) return '-'
  return fallbackReasonMap[reason] || reason
}

function fallbackReasonColor(reason) {
  if (!reason || reason === 'none') return 'success'
  if (reason === 'matched_by_product_id' || reason === 'matched_by_company_id') return 'warning'
  return 'default'
}

function mappingTypeLabel(type) {
  if (type === 'license') return 'License'
  if (type === 'product_id') return 'ProductID'
  if (type === 'company_id') return 'CompanyID'
  return type || '-'
}

function stepStatusColor(status) {
  if (status === 'success') return 'success'
  if (status === 'failed') return 'error'
  return 'default'
}

function stepStatusLabel(status) {
  if (status === 'success') return '成功'
  if (status === 'failed') return '失败'
  return '跳过'
}

function stepBarColor(status) {
  if (status === 'success') return '#52c41a'
  if (status === 'failed') return '#ff4d4f'
  return '#d9d9d9'
}

function seatStatusText(status) {
  return { online: '在线', busy: '忙碌', offline: '离线' }[status] || status || '-'
}

function seatStatusColor(status) {
  if (status === 'online') return 'success'
  if (status === 'busy') return 'warning'
  return 'default'
}

function formatJson(value) {
  if (value == null) return '{}'
  try {
    return JSON.stringify(value, null, 2)
  } catch {
    return String(value)
  }
}

const candidateColumns = [
  { title: '席位 ID', dataIndex: 'seatId', key: 'seatId', width: 100 },
  { title: '姓名', dataIndex: 'displayName', key: 'displayName', width: 180 },
  { title: '状态', key: 'status', width: 100, align: 'center' },
  { title: '负载', dataIndex: 'currentLoad', key: 'currentLoad', width: 90, align: 'center' },
  { title: '用户 ID', dataIndex: 'userId', key: 'userId', width: 110, align: 'center' },
]

async function fetchCompanyOptions() {
  companyLoading.value = true
  try {
    const res = await getCsEnterpriseOptions({})
    if (res.code !== 0) return
    companyOptions.value = (res.data?.list || []).map((item) => ({
      value: item.companyId,
      label: item.name || item.companyId,
    }))
  } catch {
    // 企业列表拉取失败不阻塞模拟
  } finally {
    companyLoading.value = false
  }
}

function handleModeChange() {
  result.value = null
}

function handleReset() {
  form.mode = 'A'
  form.companyId = undefined
  form.clientUid = ''
  form.deviceId = ''
  form.license = ''
  form.productId = ''
  form.bCompanyId = ''
  result.value = null
}

async function handleSimulate() {
  if (submitDisabled.value) return
  if (!form.companyId) {
    message.warning('请选择企业')
    return
  }
  const active = modeBActiveField.value
  if (!active) {
    message.warning('License / ProductID / CompanyID 必须恰好填写一个')
    return
  }
  const payload = { companyId: form.companyId }
  if (active === 'license') payload.license = form.license.trim()
  else if (active === 'product_id') payload.productId = form.productId.trim()
  else payload.companyIdKey = form.bCompanyId.trim()

  loading.value = true
  try {
    const res = await simulateRouting(payload)
    if (res.code !== 0) return
    result.value = res.data || null
    message.success('模拟完成')
  } finally {
    loading.value = false
  }
}

onMounted(fetchCompanyOptions)
</script>

<template>
  <hmContainer>
    <a-card variant="borderless" title="模拟参数">
      <a-form layout="vertical" style="max-width: 560px">
        <a-form-item label="入参模式">
          <a-radio-group v-model:value="form.mode" @change="handleModeChange">
            <a-radio-button value="A">通过用户设备</a-radio-button>
            <a-radio-button value="B">直接指定 Key</a-radio-button>
          </a-radio-group>
        </a-form-item>
        <a-form-item label="企业" required>
          <a-select
            v-model:value="form.companyId"
            :options="companyOptions"
            :loading="companyLoading"
            placeholder="请选择企业"
            allow-clear
            show-search
            option-filter-prop="label"
            style="width: 320px"
          />
        </a-form-item>

        <template v-if="form.mode === 'A'">
          <a-form-item label="客户端 UID">
            <a-input v-model:value="form.clientUid" placeholder="业务平台用户 UID" style="width: 320px" />
          </a-form-item>
          <a-form-item label="设备 ID">
            <a-input v-model:value="form.deviceId" placeholder="选定设备 DID" style="width: 320px" />
            <div class="c-secondary mt-4" style="font-size: 12px">
              后端会真实调用业务平台 get_user_devices 接口，按此 DID 提取 License / ProductID / CompanyID。
            </div>
          </a-form-item>
        </template>

        <template v-else>
          <a-form-item label="License">
            <a-input
              v-model:value="form.license"
              placeholder="直接指定 License"
              :disabled="isModeBFieldDisabled('license')"
              :maxlength="200"
              style="width: 320px"
            />
          </a-form-item>
          <a-form-item label="ProductID">
            <a-input
              v-model:value="form.productId"
              placeholder="直接指定 ProductID"
              :disabled="isModeBFieldDisabled('product_id')"
              :maxlength="100"
              style="width: 320px"
            />
          </a-form-item>
          <a-form-item label="CompanyID">
            <a-input
              v-model:value="form.bCompanyId"
              placeholder="直接指定 CompanyID"
              :disabled="isModeBFieldDisabled('company_id')"
              :maxlength="100"
              style="width: 320px"
            />
            <div class="c-secondary mt-4" style="font-size: 12px">
              License / ProductID / CompanyID 必须恰好填写一个；填入其中之一时其他两个会被自动禁用。
            </div>
          </a-form-item>
        </template>
      </a-form>

      <a-space :size="12" align="center">
        <a-button type="primary" :loading="loading" :disabled="submitDisabled" @click="handleSimulate">
          <template #icon><ExperimentOutlined /></template>
          开始模拟
        </a-button>
        <a-button @click="handleReset">
          <template #icon><ReloadOutlined /></template>
          重置
        </a-button>
        <span v-if="form.mode === 'A'" class="c-secondary" style="font-size: 12px">生态暂未接入设备路由模拟，请使用模式 B</span>
      </a-space>
    </a-card>

    <a-card v-if="result" class="mt-12" variant="borderless" title="模拟结果">
      <div class="flex items-center flex-wrap gap-24 mb-12">
        <div class="flex items-center gap-8">
          <span class="c-secondary">总耗时：</span>
          <a-tag>{{ result.totalDurationMs }} ms</a-tag>
        </div>
        <div class="flex items-center gap-8">
          <span class="c-secondary">兜底原因：</span>
          <a-tag :color="fallbackReasonColor(result.fallbackReason)">{{ fallbackReasonLabel(result.fallbackReason) }}</a-tag>
        </div>
        <div v-if="result.resolvedLicense" class="flex items-center gap-8">
          <span class="c-secondary">解析 License：</span>
          <code class="inline-code">{{ result.resolvedLicense }}</code>
        </div>
        <div v-if="result.resolvedProductId" class="flex items-center gap-8">
          <span class="c-secondary">解析 ProductID：</span>
          <code class="inline-code">{{ result.resolvedProductId }}</code>
        </div>
        <div v-if="result.resolvedCompanyId" class="flex items-center gap-8">
          <span class="c-secondary">解析 CompanyID：</span>
          <code class="inline-code">{{ result.resolvedCompanyId }}</code>
        </div>
      </div>

      <div v-if="result.targetSeatGroup" class="target-group">
        <div class="flex items-center justify-between flex-wrap gap-16">
          <div>
            <div class="target-group-name">
              {{ result.targetSeatGroup.name }}
              <a-tag v-if="result.targetSeatGroup.isDefault" color="warning" class="ml-8">默认组</a-tag>
            </div>
            <div class="mt-4">
              <span class="c-secondary" style="font-size: 12px">UUID：</span>
              <code class="inline-code">{{ result.targetSeatGroup.uuid }}</code>
            </div>
          </div>
          <div v-if="result.matchedMapping" style="text-align: right">
            <div class="c-secondary" style="font-size: 12px">命中映射</div>
            <div class="mt-4">
              <a-tag>{{ mappingTypeLabel(result.matchedMapping.mappingType) }}</a-tag>
              <code class="inline-code ml-8">{{ result.matchedMapping.key }}</code>
            </div>
          </div>
        </div>
      </div>

      <div class="section-title">候选席位（{{ (result.candidateSeats || []).length }}）</div>
      <a-table
        :data-source="result.candidateSeats || []"
        :columns="candidateColumns"
        row-key="seatId"
        bordered
        size="middle"
        :pagination="false"
      >
        <template #emptyText>该客服组下暂无成员</template>
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'status'">
            <a-tag :color="seatStatusColor(record.status)">{{ seatStatusText(record.status) }}</a-tag>
          </template>
          <template v-else-if="column.key === 'displayName'">{{ record.displayName || '-' }}</template>
        </template>
      </a-table>

      <div class="section-title">决策路径</div>
      <div class="step-list">
        <div v-for="step in result.decisionPath || []" :key="step.stepName" class="step-item">
          <div class="step-bar" :style="{ background: stepBarColor(step.status) }"></div>
          <div class="step-body">
            <div class="flex items-center gap-12">
              <span class="step-name">{{ step.stepName }}</span>
              <a-tag :color="stepStatusColor(step.status)">{{ stepStatusLabel(step.status) }}</a-tag>
              <span class="c-secondary" style="font-size: 12px">{{ step.durationMs }} ms</span>
            </div>
            <div class="json-pair mt-8">
              <div>
                <div class="json-label">Input</div>
                <pre class="json-block">{{ formatJson(step.input) }}</pre>
              </div>
              <div>
                <div class="json-label">Output</div>
                <pre class="json-block">{{ formatJson(step.output) }}</pre>
              </div>
            </div>
          </div>
        </div>
      </div>
    </a-card>
  </hmContainer>
</template>

<style scoped>
.inline-code {
  background: #f0f0f0;
  padding: 2px 6px;
  border-radius: 4px;
  font-size: 12px;
  font-family: Menlo, Consolas, monospace;
}
.target-group {
  background: #fafafa;
  border-radius: 10px;
  padding: 16px;
}
.target-group-name {
  font-size: 16px;
  font-weight: 700;
}
.section-title {
  margin: 24px 0 12px;
  font-size: 15px;
  font-weight: 700;
}
.step-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.step-item {
  display: flex;
  gap: 12px;
  border: 1px solid #f0f0f0;
  border-radius: 10px;
  padding: 12px;
}
.step-bar {
  width: 4px;
  border-radius: 2px;
  flex-shrink: 0;
}
.step-body {
  flex: 1;
  min-width: 0;
}
.step-name {
  font-size: 14px;
  font-weight: 600;
}
.json-pair {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}
.json-label {
  font-size: 12px;
  font-weight: 600;
  color: #666;
  margin-bottom: 4px;
}
.json-block {
  margin: 0;
  background: #f5f5f7;
  border-radius: 8px;
  padding: 12px;
  font-size: 12px;
  max-height: 200px;
  overflow: auto;
  white-space: pre-wrap;
  word-break: break-word;
  font-family: Menlo, Consolas, monospace;
}
@media (max-width: 720px) {
  .json-pair {
    grid-template-columns: 1fr;
  }
}
</style>

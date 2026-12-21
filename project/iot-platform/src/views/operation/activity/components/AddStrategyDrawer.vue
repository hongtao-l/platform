<script setup>
import { ref, computed, watch } from 'vue'
import { App } from 'antdv-next'
import { CheckOutlined, ArrowLeftOutlined, RightOutlined, CloseOutlined } from '@antdv-next/icons'
import dayjs from 'dayjs'
import {
  createActivityStrategy,
  updateActivityStrategy,
  getActivityStrategyDetail,
  getActivityAddressList,
  getActivityAppList,
  getActivitySegments
} from '@/api/operation/activity.js'

const { message } = App.useApp()

const props = defineProps({
  editData: { type: Object, default: null }
})

const emit = defineEmits(['success'])
const visible = defineModel({ type: Boolean, default: false })

const isEdit = computed(() => !!props.editData?.id)
const currentStep = ref(0)
const loading = ref(false)

const formRef = ref(null)

const formData = ref({
  name: '',
  timeRange: [],
  popupInterval: 24,
  regions: [],
  appCodes: [],
  userSegments: [],
  addressIds: { domestic: undefined, overseas: undefined },
  remark: ''
})

const formRules = {
  name: [{ required: true, message: '请输入活动名称', trigger: 'blur' }],
  timeRange: [{ required: true, message: '请选择活动周期', trigger: 'change' }],
  popupInterval: [{ required: true, message: '请设置弹窗频率', trigger: 'blur' }],
  regions: [{ required: true, message: '请选择投放区域', trigger: 'change' }],
  appCodes: [{ required: true, message: '请选择投放APP', trigger: 'change' }]
}

const domesticAddresses = ref([])
const overseasAddresses = ref([])
const userSegmentOptions = ref([])
const appOptions = ref([])
const segmentLoading = ref(false)

const hasRegion = (region) => formData.value.regions.includes(region)

const stepItems = [
  { title: '基础信息' },
  { title: '投放配置' },
  { title: '活动内容' }
]

const regionOptions = [
  { label: '国内', value: 'domestic' },
  { label: '海外', value: 'overseas' }
]

const domesticAddressOptions = computed(() => domesticAddresses.value.map(a => ({ label: `${a.name} | ${a.url}`, value: a.id })))
const overseasAddressOptions = computed(() => overseasAddresses.value.map(a => ({ label: `${a.name} | ${a.url}`, value: a.id })))

function initForm() {
  if (props.editData?.id) {
    getActivityStrategyDetail(props.editData.id).then(res => {
      if (res.code === 0 && res.data) {
        const d = res.data
        formData.value = {
          name: d.name || '',
          timeRange: [d.startTime, d.endTime].map(ts => (ts ? dayjs(ts) : null)),
          popupInterval: d.popupInterval || 24,
          regions: d.regions || [],
          appCodes: d.appCodes || [],
          userSegments: d.userSegments || [],
          addressIds: d.addressIds || { domestic: undefined, overseas: undefined },
          remark: d.remark || ''
        }
        currentStep.value = 0
      }
    })
  } else if (props.editData) {
    const d = props.editData
    formData.value = {
      name: d.name || '',
      timeRange: d.startTime ? [dayjs(d.startTime), dayjs(d.endTime)] : [],
      popupInterval: d.popupInterval || 24,
      regions: d.regions || [],
      appCodes: d.appCodes || [],
      userSegments: d.userSegments || [],
      addressIds: d.addressIds || { domestic: null, overseas: null },
      remark: d.remark || ''
    }
    currentStep.value = 0
  } else {
    resetForm()
  }
}

function resetForm() {
  currentStep.value = 0
  formData.value = {
    name: '', timeRange: [], popupInterval: 24,
    regions: [], appCodes: [], userSegments: [],
    addressIds: { domestic: undefined, overseas: undefined }, remark: ''
  }
  formRef.value?.clearValidate()
}

async function fetchAddresses() {
  const res = await getActivityAddressList({})
  if (res.code === 0) {
    const list = res.data || []
    domesticAddresses.value = list.filter(a => a.region === 1)
    overseasAddresses.value = list.filter(a => a.region === 2)
  }
}

async function fetchAppList() {
  const res = await getActivityAppList()
  if (res.code === 0) {
    appOptions.value = (res.data || []).map(app => ({
      label: app.appName,
      value: app.appCode
    }))
  }
}

async function fetchSegments() {
  segmentLoading.value = true
  try {
    const res = await getActivitySegments()
    if (res.code === 0) {
      userSegmentOptions.value = (res.data || []).map(seg => ({
        label: seg.name,
        value: seg.code
      }))
    }
  } finally {
    segmentLoading.value = false
  }
}

function handlePrevStep() {
  if (currentStep.value > 0) currentStep.value--
}

async function handleNextStep() {
  if (currentStep.value === 0) {
    try {
      await formRef.value?.validateFields(['name', 'timeRange'])
      currentStep.value++
    } catch { /* 验证失败 */ }
  } else if (currentStep.value === 1) {
    try {
      await formRef.value?.validateFields(['popupInterval', 'regions', 'appCodes'])
      currentStep.value++
    } catch { /* 验证失败 */ }
  }
}

async function handleSubmit() {
  if (hasRegion('domestic') && !formData.value.addressIds.domestic) { message.warning('请选择国内活动地址'); return }
  if (hasRegion('overseas') && !formData.value.addressIds.overseas) { message.warning('请选择海外活动地址'); return }

  loading.value = true
  try {
    const payload = buildPayload()
    if (isEdit.value) {
      await updateActivityStrategy({ id: props.editData.id, ...payload })
    } else {
      await createActivityStrategy(payload)
    }
    message.success(isEdit.value ? '保存成功' : '创建成功')
    emit('success')
    handleClose()
  } catch {
    message.error('保存失败')
  } finally { loading.value = false }
}

function buildPayload() {
  const addrIds = {
    domestic: hasRegion('domestic') ? formData.value.addressIds.domestic : null,
    overseas: hasRegion('overseas') ? formData.value.addressIds.overseas : null
  }
  return {
    name: formData.value.name,
    startTime: formData.value.timeRange?.[0] ? dayjs(formData.value.timeRange[0]).valueOf() : null,
    endTime: formData.value.timeRange?.[1] ? dayjs(formData.value.timeRange[1]).valueOf() : null,
    popupInterval: formData.value.popupInterval,
    regions: formData.value.regions,
    appCodes: formData.value.appCodes,
    userSegments: formData.value.userSegments,
    addressIds: addrIds,
    remark: formData.value.remark
  }
}

function handleClose() {
  visible.value = false
  setTimeout(resetForm, 300)
}

watch(visible, val => {
  if (val) { initForm(); fetchAddresses(); fetchAppList(); fetchSegments() }
})
</script>

<template>
  <a-drawer v-model:open="visible" :title="isEdit ? '编辑活动策略' : '添加活动策略'" :size="720" :mask="{ closable: false }"
    destroy-on-hidden>
    <!-- 步骤条 -->
    <div class="step-container">
      <a-steps :current="currentStep" :items="stepItems" size="small" />
    </div>

    <div class="form-container">
      <a-form ref="formRef" :model="formData" :rules="formRules" layout="vertical">
        <!-- Step 1: 基础信息 -->
        <div v-show="currentStep === 0" class="step-content">
          <a-form-item label="活动名称" name="name" required>
            <a-input v-model:value="formData.name" placeholder="请输入活动名称（最长50字符）" :maxlength="50" show-count />
          </a-form-item>
          <a-form-item label="活动周期" name="timeRange" required>
            <a-range-picker v-model:value="formData.timeRange" format="YYYY-MM-DD HH:mm" style="width: 100%" />
            <div class="form-tip">结束时间必须晚于开始时间</div>
          </a-form-item>
          <a-form-item label="备注" name="remark">
            <a-textarea v-model:value="formData.remark" :rows="4" placeholder="请输入备注信息（选填）" :maxlength="200"
              show-count />
          </a-form-item>
        </div>

        <!-- Step 2: 投放配置 -->
        <div v-show="currentStep === 1" class="step-content">
          <a-form-item label="弹窗频率（H）" name="popupInterval" required>
            <a-input-number v-model:value="formData.popupInterval" :min="1" :max="720" :precision="0"
              style="width: 100%" />
            <div class="form-tip">单位：小时，范围 1-720</div>
          </a-form-item>

          <a-form-item label="投放区域" name="regions" required>
            <div class="checkbox-wrapper">
              <a-checkbox-group v-model:value="formData.regions" :options="regionOptions" />
            </div>
          </a-form-item>

          <a-form-item label="投放APP" name="appCodes" required>
            <a-select
              v-model:value="formData.appCodes"
              mode="multiple"
              show-search
              :option-filter-prop="['label', 'value']"
              :max-tag-count="3"
              placeholder="请选择投放APP"
              :options="appOptions"
              style="width: 100%"
            />
          </a-form-item>

          <a-form-item label="投放用户分群" name="userSegments">
            <a-spin :spinning="segmentLoading">
              <div class="checkbox-wrapper">
                <a-checkbox-group v-model:value="formData.userSegments" :options="userSegmentOptions" />
              </div>
              <a-empty v-if="!segmentLoading && userSegmentOptions.length === 0" description="暂无用户分群数据" />
              <div class="form-tip">选填，不选择则不限制用户分群</div>
            </a-spin>
          </a-form-item>
        </div>

        <!-- Step 3: 活动内容 -->
        <div v-show="currentStep === 2" class="step-content">
          <a-form-item v-if="hasRegion('domestic')" label="国内活动地址" required>
            <a-select v-model:value="formData.addressIds.domestic" placeholder="请选择国内活动地址" show-search allow-clear :option-filter-prop="['label']" :options="domesticAddressOptions" style="width: 100%" />
          </a-form-item>
          <a-form-item v-if="hasRegion('overseas')" label="海外活动地址" required>
            <a-select v-model:value="formData.addressIds.overseas" placeholder="请选择海外活动地址" show-search allow-clear :option-filter-prop="['label']" :options="overseasAddressOptions" style="width: 100%" />
          </a-form-item>
          <div class="address-tip">
            <router-link to="/operation/activity/address">「活动配置」</router-link>中管理地址列表
          </div>
        </div>
      </a-form>
    </div>

    <template #footer>
      <div class="drawer-footer">
        <a-button v-if="currentStep > 0" @click="handlePrevStep"><template #icon>
            <ArrowLeftOutlined />
          </template>上一步</a-button>
        <div class="footer-right">
          <a-button @click="handleClose"><template #icon>
              <CloseOutlined />
            </template>取消</a-button>
          <a-button v-if="currentStep < 2" type="primary" @click="handleNextStep">下一步<template #icon>
              <RightOutlined />
            </template></a-button>
          <a-button v-if="currentStep === 2" type="primary" :loading="loading" @click="handleSubmit"><template #icon>
              <CheckOutlined />
            </template>提交</a-button>
        </div>
      </div>
    </template>
  </a-drawer>
</template>

<style scoped>
/* ===== 步骤条 ===== */
.step-container {
  padding: 20px 40px 30px;
  background: #f5f7fa;
  margin: -20px -20px 20px;
}

/* ===== 表单 ===== */
.form-container {
  padding: 20px;
}

.step-content {
  animation: fadeIn 0.3s;
}

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateX(20px);
  }

  to {
    opacity: 1;
    transform: translateX(0);
  }
}

.form-tip {
  color: #909399;
  font-size: 12px;
  margin-top: 4px;
}

.w-full {
  width: 100%;
}

/* ===== Checkbox 卡片样式 ===== */
.checkbox-wrapper {
  width: 100%;
  padding: 4px;
}

/* ===== 底部 ===== */
.drawer-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  border-top: 1px solid #e4e7ed;
}

.footer-right {
  display: flex;
  gap: 12px;
  margin-left: auto;
}

.address-tip {
  color: #909399;
  font-size: 12px;
  margin-top: 16px;
  text-align: center;
}
</style>

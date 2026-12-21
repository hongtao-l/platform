<template>
  <a-drawer v-model:open="dialogVisible" :title="isEdit ? '编辑应用' : '创建应用'" :size="550" :mask="{ closable: false }"
    destroy-on-hidden @close="handleClose">
    <a-form ref="formRef" :model="formData" :rules="rules" layout="vertical">
      <!-- 应用企业 -->
      <a-form-item label="应用企业" name="companyId" v-if="appStore.isPlatform">
        <CompanySelect v-model="formData.companyId" />
      </a-form-item>

      <!-- 应用名称 -->
      <a-form-item name="appName">
        <template #label>
          <div class="flex items-center gap-6">
            <span>应用名称</span>
            <a-button type="link" size="small" class="p-0" @click="showMultilingual = true">
              <template #icon><SettingOutlined /></template>配置多语言 (已配置 {{ multilingualCount }}/{{ totalLangs }})
            </a-button>
          </div>
        </template>
        <a-input v-model:value="formData.appName" placeholder="请输入应用名称（默认中文）" :maxlength="40" show-count allow-clear />
      </a-form-item>

      <!-- 应用LOGO -->
      <a-form-item label="应用LOGO" name="logoUrl">
        <div>
          <UploadOnceImage v-model="formData.logoUrl" size="120" />
          <div class="text-12 color-#999 mt-6">建议尺寸 200*200，支持 png、jpg 格式</div>
        </div>
      </a-form-item>

      <!-- 收款方式 -->
      <a-form-item label="收款方式" name="paymentMethod" required>
        <div class="payment-radio-group">
          <div class="payment-card" :class="{ active: formData.paymentMethod === 1, disabled: isEdit }"
            @click="!isEdit && (formData.paymentMethod = 1)">
            <a-radio :checked="formData.paymentMethod === 1" :disabled="isEdit" class="payment-radio">企业自收款</a-radio>
            <div class="payment-desc">需要您自行配置收款商户号，App增值服务订单收益会直接进入到您的收款账户。</div>
          </div>
          <div class="payment-card" :class="{ active: formData.paymentMethod === 2, disabled: isEdit }"
            @click="!isEdit && (formData.paymentMethod = 2)">
            <a-radio :checked="formData.paymentMethod === 2" :disabled="isEdit" class="payment-radio">平台代收款</a-radio>
            <div class="payment-desc">App增值服务订单收益会收到平台，平台以分成的方式把订单收益按照购买分配给您。</div>
          </div>
        </div>
      </a-form-item>
    </a-form>

    <template #footer>
      <a-button @click="handleClose"><template #icon><CloseOutlined /></template>取消</a-button>
      <a-button type="primary" :loading="saving" @click="handleSaveOnly"><template #icon><CheckOutlined /></template>保存</a-button>
    </template>

    <!-- 多语言配置 -->
    <multilingualDialog v-model="showMultilingual" v-model:data="formData.multilingual" />
  </a-drawer>
</template>

<script setup>
import { ref, reactive, computed, watch } from 'vue'
import { App } from 'antdv-next'
import { CloseOutlined, CheckOutlined, SettingOutlined } from '@antdv-next/icons'
import UploadOnceImage from '@/components/upload/uploadOnceImage.vue'
import multilingualDialog from '@/components/multilingual/multilingualDialog.vue'
import { createApp, updateApp } from '@/api/app/index.js'
import CompanySelect from '@/components/select/companySelect.vue'
import { useAppStore } from '@/stores/app.js'

const { message } = App.useApp()

const dialogVisible = defineModel()
const props = defineProps({ editData: { type: Object, default: null } })
const emit = defineEmits(['success'])
const formRef = ref()
const appStore = useAppStore()
const saving = ref(false)
const showMultilingual = ref(false)
const isEdit = computed(() => !!props.editData?.id)

const totalLangs = computed(() => {
  const keys = Object.keys(formData.multilingual).filter(k => k !== '1')
  return keys.length
})

const formData = reactive({
  appName: '',
  companyId: undefined,
  logoUrl: '',
  paymentMethod: 1,
  multilingual: {},
})

const multilingualCount = computed(() => {
  return Object.entries(formData.multilingual).filter(([k, v]) => k !== '1' && v).length
})

const rules = {
  companyId: [{ required: appStore.isPlatform, message: '请选择应用企业', trigger: 'change' }],
  appName: [
    { required: true, message: '请输入应用名称', trigger: 'blur' },
    { max: 40, message: '应用名称长度不能超过40个字符', trigger: 'blur' },
  ],
  logoUrl: [{ required: true, message: '请上传应用LOGO', trigger: 'change' }],
  paymentMethod: [{ required: true, message: '请选择收款方式', trigger: 'change' }],
}

watch(() => formData.logoUrl, () => { formRef.value?.validateFields(['logoUrl']) })
watch(() => formData.appName, (val) => { formData.multilingual['1'] = val })

watch(dialogVisible, (val) => {
  if (!val) {
    formRef.value?.resetFields()
    formData.appName = ''
    formData.companyId = undefined
    formData.logoUrl = ''
    formData.paymentMethod = 1
    formData.multilingual = {}
  } else if (props.editData) {
    formData.appName = props.editData.appName || ''
    formData.companyId = props.editData.companyId || undefined
    formData.logoUrl = props.editData.logoUrl || ''
    formData.paymentMethod = props.editData.paymentMethod || 1
    try {
      formData.multilingual = props.editData.multilingual
        ? (typeof props.editData.multilingual === 'string' ? JSON.parse(props.editData.multilingual) : props.editData.multilingual)
        : {}
    } catch { formData.multilingual = {} }
  }
})

function handleClose() { dialogVisible.value = false }

async function handleSaveOnly() {
  if (!formRef.value) return
  try {
    await formRef.value.validate()
    saving.value = true
    const submitData = {
      appName: formData.appName,
      companyId: formData.companyId,
      logoUrl: formData.logoUrl,
      paymentMethod: formData.paymentMethod,
      multilingual: JSON.stringify(formData.multilingual),
    }
    let res
    if (isEdit.value) {
      res = await updateApp({ ...submitData, id: props.editData.id })
    } else {
      res = await createApp(submitData)
    }
    if (res.code === 0) {
      message.success(isEdit.value ? '更新成功' : '创建成功')
      emit('success')
      handleClose()
    }
  } catch (e) {
    console.error('保存失败:', e)
  } finally {
    saving.value = false
  }
}
</script>

<style scoped lang="scss">
.payment-radio-group {
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: 100%;
}

.payment-card {
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  padding: 16px;
  cursor: pointer;
  transition: all 0.2s;

  &:hover:not(.disabled) {
    border-color: #c0c4cc;
  }

  &.active {
    border-color: #409eff;
    background: #f0f9ff;
  }

  &.disabled {
    cursor: not-allowed;
    opacity: 0.7;
  }
}

.payment-radio {
  :deep(.ant-radio-wrapper) {
    font-size: 15px;
    font-weight: 600;
    color: #303133;
  }
}

.payment-desc {
  font-size: 13px;
  color: #909399;
  margin-top: 6px;
  padding-left: 24px;
  line-height: 1.5;
}
</style>

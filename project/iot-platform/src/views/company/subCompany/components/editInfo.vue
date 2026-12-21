<template>
  <a-card hoverable>
    <a-form ref="formRef" :model="form" :rules="rules" :label-col="{ flex: '140px' }">
      <a-row :gutter="20">
        <a-col :span="12">
          <a-form-item label="企业ID">
            <span class="readonly-text">{{ form.companyId }}</span>
          </a-form-item>
        </a-col>
        <a-col :span="12">
          <a-form-item label="唯一识别码">
            <span class="readonly-text">{{ form.companyCode }}</span>
          </a-form-item>
        </a-col>
      </a-row>
      <a-row :gutter="20">
        <a-col :span="12">
          <a-form-item label="入驻类型" name="entryType">
            <a-radio-group v-model:value="form.entryType" @change="handleEntryTypeChange">
              <a-radio :value="1">常规企业</a-radio>
              <a-radio :value="2">测试企业</a-radio>
            </a-radio-group>
          </a-form-item>
        </a-col>
      </a-row>
      <a-row :gutter="20">
        <a-col :span="12">
          <a-form-item label="企业名称" name="name">
            <a-input v-if="form.entryType === 2" v-model:value="nameSuffix" addon-before="平台测试_" placeholder="请输入" allow-clear />
            <a-input v-else v-model:value="form.name" placeholder="请输入" allow-clear />
          </a-form-item>
        </a-col>
        <a-col :span="12">
          <a-form-item label="企业别名" name="aliasName">
            <a-input v-model:value="form.aliasName" placeholder="请输入" allow-clear />
          </a-form-item>
        </a-col>
      </a-row>
      <a-form-item label="统一社会信用代码" name="creditCode">
        <a-input v-model:value="form.creditCode" placeholder="请输入" allow-clear />
      </a-form-item>
      <a-form-item label="营业执照" name="licenseAttachment">
        <uploadOnceImage upload-url="/common/uploadCos" v-model="form.licenseAttachment" />
        <div class="text-12 color-#909399 mt-4">支持扩展名：.png .pdf .jpg</div>
      </a-form-item>
      <a-form-item label="法定代表人" name="legalRepresentative">
        <a-input v-model:value="form.legalRepresentative" placeholder="请输入" allow-clear />
      </a-form-item>
      <a-form-item label="公司规模" name="scale">
        <a-input v-model:value="form.scale" placeholder="请输入" allow-clear />
      </a-form-item>
      <a-form-item label="公司地址" name="address">
        <a-input v-model:value="form.address" placeholder="请输入" allow-clear />
      </a-form-item>
      <a-form-item label="联系邮箱" name="contactEmail">
        <a-input v-model:value="form.contactEmail" placeholder="请输入" allow-clear />
      </a-form-item>
      <a-form-item label="联系人" name="contactPerson">
        <a-input v-model:value="form.contactPerson" placeholder="请输入" allow-clear />
      </a-form-item>
      <a-form-item label="联系人职务" name="contactPosition">
        <a-input v-model:value="form.contactPosition" placeholder="请输入" allow-clear />
      </a-form-item>
      <a-form-item label="联系人电话" name="contactPhone">
        <a-input v-model:value="form.contactPhone" placeholder="请输入" allow-clear />
      </a-form-item>
      <a-form-item label="公司简介" name="description">
        <a-textarea v-model:value="form.description" placeholder="请输入" :rows="3" />
      </a-form-item>
      <div class="form-actions">
        <a-button @click="emit('cancel')"><template #icon><CloseOutlined /></template>取消</a-button>
        <a-button type="primary" :loading="saving" @click="handleSubmit"><template #icon><CheckOutlined /></template>保存</a-button>
      </div>
    </a-form>
  </a-card>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { App } from 'antdv-next'
import { CheckOutlined, CloseOutlined } from '@antdv-next/icons'
import uploadOnceImage from '@/components/upload/uploadOnceImage.vue'
import { submitUpdateCompanyAPI } from '@/api/company'

const { message } = App.useApp()
const props = defineProps({ companyData: { type: Object, default: () => ({}) } })
const emit = defineEmits(['cancel', 'success'])

const formRef = ref(null)
const saving = ref(false)

// 企业ID、唯一识别码只读；其余字段回显后可编辑
const form = reactive({
  companyId: '', companyCode: '', entryType: 1, name: '', aliasName: '', creditCode: '', licenseAttachment: '',
  legalRepresentative: '', scale: '', address: '', contactEmail: '', contactPerson: '',
  contactPosition: '', contactPhone: '', description: ''
})

const PLATFORM_TEST_PREFIX = '平台测试_'
// 测试企业：企业名称 = 固定前缀「平台测试_」+ 可编辑后缀（nameSuffix 只承载后缀，提交仍用完整 form.name）
const nameSuffix = computed({
  get() {
    const n = form.name || ''
    return n.startsWith(PLATFORM_TEST_PREFIX) ? n.slice(PLATFORM_TEST_PREFIX.length) : n
  },
  set(v) {
    form.name = PLATFORM_TEST_PREFIX + (v || '')
  }
})
// 选择「测试企业」时，确保企业名称补上固定前缀（纯前端交互）
function handleEntryTypeChange(e) {
  const val = e?.target?.value
  if (val === 2 && !String(form.name || '').startsWith(PLATFORM_TEST_PREFIX)) {
    form.name = PLATFORM_TEST_PREFIX + (form.name || '')
  }
}

// 仅企业名称必填；邮箱/手机不再强制（存量数据可能不符合新增校验，避免编辑被拦）
const rules = {
  name: [{ required: true, message: '请输入企业名称', trigger: 'blur' }],
}

function initForm() {
  const d = props.companyData || {}
  const et = Number(d.entryType) || 1
  let name = d.name || ''
  // 测试企业：补齐固定前缀，保证与显示一致
  if (et === 2 && !name.startsWith(PLATFORM_TEST_PREFIX)) name = PLATFORM_TEST_PREFIX + name
  Object.assign(form, {
    companyId: d.companyId || '', companyCode: d.companyCode || '',
    entryType: et, name,
    aliasName: d.aliasName || '', creditCode: d.creditCode || '',
    licenseAttachment: d.licenseAttachment || '', legalRepresentative: d.legalRepresentative || '',
    scale: d.scale || '', address: d.address || '', contactEmail: d.contactEmail || '',
    contactPerson: d.contactPerson || '', contactPosition: d.contactPosition || '',
    contactPhone: d.contactPhone || '', description: d.description || ''
  })
}

onMounted(initForm)

async function handleSubmit() {
  try {
    await formRef.value.validate()
  } catch {
    return
  }
  saving.value = true
  try {
    // 携带原 companyData（保证 usedInvitationCode / licenseDiscount 等不被清空），再覆盖可编辑字段
    const res = await submitUpdateCompanyAPI({ ...props.companyData, ...form })
    if (res.code === 0) {
      message.success('保存成功')
      emit('success')
    }
  } finally {
    saving.value = false
  }
}
</script>

<style scoped>
.readonly-text {
  color: #909399;
}

.form-actions {
  margin-top: 20px;
  display: flex;
  gap: 8px;
  justify-content: center;
}
</style>

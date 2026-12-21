<script setup>
import { CheckOutlined, CloseOutlined } from '@antdv-next/icons'

import { ref, reactive, computed, onMounted } from 'vue'
import { App } from 'antdv-next'
import uploadOnceImage from '@/components/upload/uploadOnceImage.vue'
import { creeateCompany } from '@/api/company'
import { getLevelRole } from '@/api/system/role.js'
import { useAppStore } from '@/stores/app.js'

const { message } = App.useApp()
const show = defineModel('show', { type: Boolean, default: false })
const emit = defineEmits(['success'])
const appStore = useAppStore()
const formRef = ref(null)
const roleOptions = ref([])
const submitLoading = ref(false)

const formData = reactive({
  entryType: 1,
  name: '',
  aliasName: '',
  creditCode: '',
  licenseAttachment: '',
  legalRepresentative: '',
  scale: '',
  address: '',
  contactEmail: '',
  contactPerson: '',
  contactPosition: '',
  contactPhone: '',
  description: '',
  username: '',
  password: '',
  roleIds: [],
  licenseDiscount: 100,
})

const rules = {
  name: [{ required: true, message: '请输入企业名称', trigger: 'blur' }],
  creditCode: [{ required: true, message: '请输入统一社会信用代码', trigger: 'blur' }],
  licenseAttachment: [{ required: true, message: '请上传营业执照', trigger: 'change' }],
  username: [
    { required: true, message: '请输入管理员账号', trigger: 'blur' },
    { min: 3, max: 20, message: '账号长度在 3 到 20 个字符', trigger: 'blur' },
  ],
  password: [
    { required: true, message: '请输入管理员密码', trigger: 'blur' },
    { min: 6, max: 20, message: '密码长度在 6 到 20 个字符', trigger: 'blur' },
  ],
  roleIds: [{ required: true, message: '请选择角色权限', trigger: 'change' }],
  licenseDiscount: [{ required: true, message: '请输入License折扣', trigger: 'blur' }],
  contactEmail: [{ type: 'email', message: '请输入正确的邮箱地址', trigger: 'blur' }],
  contactPhone: [{ required: true, message: '请输入联系人电话', trigger: 'blur' }, { pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号码', trigger: 'blur' }],
}

const loadRoleList = async () => {
  try {
    const level = (appStore.companyInfo && appStore.companyInfo.level) || 0
    const res = await getLevelRole(level + 1)
    if (res?.code === 0 && Array.isArray(res.data)) {
      roleOptions.value = res.data
    }
  } catch (error) {
    console.error('加载角色列表失败:', error)
  }
}

onMounted(() => { loadRoleList() })

const PLATFORM_TEST_PREFIX = '平台测试_'
// 测试企业：企业名称 = 固定前缀「平台测试_」+ 可编辑后缀（nameSuffix 只承载后缀，提交仍用完整 formData.name）
const nameSuffix = computed({
  get() {
    const n = formData.name || ''
    return n.startsWith(PLATFORM_TEST_PREFIX) ? n.slice(PLATFORM_TEST_PREFIX.length) : n
  },
  set(v) {
    formData.name = PLATFORM_TEST_PREFIX + (v || '')
  }
})
// 选择「测试企业」时，确保企业名称补上固定前缀（纯前端交互）
function handleEntryTypeChange(e) {
  const val = e?.target?.value
  if (val === 2 && !String(formData.name || '').startsWith(PLATFORM_TEST_PREFIX)) {
    formData.name = PLATFORM_TEST_PREFIX + (formData.name || '')
  }
}

const handleSubmit = async () => {
  if (!formRef.value) return
  try {
    await formRef.value.validate()
    submitLoading.value = true
    const submitData = {
      companyCertificationReq: {
        name: formData.name,
        creditCode: formData.creditCode,
        licenseAttachment: formData.licenseAttachment,
        legalRepresentative: formData.legalRepresentative,
        scale: formData.scale,
        address: formData.address,
        description: formData.description,
        contactEmail: formData.contactEmail,
        contactPerson: formData.contactPerson,
        contactPosition: formData.contactPosition,
        contactPhone: formData.contactPhone,
        usedInvitationCode: '',
      },
      licenseDiscount: formData.licenseDiscount,
      aliasName: formData.aliasName,
      entryType: formData.entryType,
      companyId: appStore.companyId || '',
      username: formData.username,
      password: formData.password,
      roleIds: formData.roleIds,
    }
    const res = await creeateCompany(submitData)
    if (res.code === 0) {
      message.success('创建企业成功')
      emit('success')
      handleClose()
    }
  } catch (error) {
    console.error('创建企业失败:', error)
  } finally {
    submitLoading.value = false
  }
}

const handleClose = () => {
  formRef.value?.resetFields()
  show.value = false
}
</script>

<template>
  <a-drawer v-model:open="show" title="创建企业" :size="600" @close="handleClose">
    <a-form ref="formRef" :model="formData" :rules="rules" :label-col="{ flex: '140px' }">
      <a-form-item label="入驻类型" name="entryType">
        <a-radio-group v-model:value="formData.entryType" @change="handleEntryTypeChange">
          <a-radio :value="1">常规企业</a-radio>
          <a-radio :value="2">测试企业</a-radio>
        </a-radio-group>
      </a-form-item>
      <a-form-item label="企业名称" name="name">
        <a-input v-if="formData.entryType === 2" v-model:value="nameSuffix" addon-before="平台测试_" placeholder="请输入" allow-clear />
        <a-input v-else v-model:value="formData.name" placeholder="请输入" allow-clear />
      </a-form-item>
      <a-form-item label="企业别名" name="aliasName">
        <a-input v-model:value="formData.aliasName" placeholder="请输入（非必填）" allow-clear />
      </a-form-item>
      <a-form-item label="统一社会信用代码" name="creditCode">
        <a-input v-model:value="formData.creditCode" placeholder="请输入" allow-clear />
      </a-form-item>
      <a-form-item label="营业执照" name="licenseAttachment">
        <uploadOnceImage upload-url="/common/uploadCos" v-model="formData.licenseAttachment" />
        <div class="text-12 color-#909399 mt-4">支持扩展名：.png .pdf .jpg</div>
      </a-form-item>
      <a-form-item label="管理员账号" name="username">
        <a-input autocomplete="off" v-model:value="formData.username" placeholder="请输入" allow-clear />
      </a-form-item>
      <a-form-item label="管理员密码" name="password">
        <a-input autocomplete="off" v-model:value="formData.password" type="password" placeholder="请输入" allow-clear />
      </a-form-item>
      <a-form-item label="角色权限" name="roleIds">
        <a-select v-model:value="formData.roleIds" placeholder="请选择角色" :mode="'multiple'" allow-clear style="width: 100%"
          :options="roleOptions.map(item => ({ value: item.id, label: item.roleName }))" />
      </a-form-item>
      <a-form-item v-if="appStore.isPlatform" label="License折扣" name="licenseDiscount">
        <a-input-number v-model:value="formData.licenseDiscount" :min="0" :max="100" :precision="0" style="width: 200px" />
        <span class="ml-8">%</span>
      </a-form-item>
      <a-divider />
      <a-form-item label="法定代表人" name="legalRepresentative">
        <a-input v-model:value="formData.legalRepresentative" placeholder="请输入" allow-clear />
      </a-form-item>
      <a-form-item label="公司规模" name="scale">
        <a-input v-model:value="formData.scale" placeholder="请输入" allow-clear />
      </a-form-item>
      <a-form-item label="公司地址" name="address">
        <a-input v-model:value="formData.address" placeholder="请输入" allow-clear />
      </a-form-item>
      <a-form-item label="联系邮箱" name="contactEmail">
        <a-input v-model:value="formData.contactEmail" placeholder="请输入" allow-clear />
      </a-form-item>
      <a-form-item label="联系人" name="contactPerson">
        <a-input v-model:value="formData.contactPerson" placeholder="请输入" allow-clear />
      </a-form-item>
      <a-form-item label="联系人职务" name="contactPosition">
        <a-input v-model:value="formData.contactPosition" placeholder="请输入" allow-clear />
      </a-form-item>
      <a-form-item label="联系人电话" name="contactPhone">
        <a-input v-model:value="formData.contactPhone" placeholder="请输入" allow-clear />
      </a-form-item>
      <a-form-item label="公司简介" name="description">
        <a-textarea v-model:value="formData.description" placeholder="请输入" :rows="3" />
      </a-form-item>
    </a-form>
    <template #footer>
      <a-space size="small" class="flex justify-end">
        <a-button @click="handleClose"><template #icon><CloseOutlined /></template>取消</a-button>
        <a-button type="primary" @click="handleSubmit" :loading="submitLoading"><template #icon><CheckOutlined /></template>确定</a-button>
      </a-space>
    </template>
  </a-drawer>
</template>

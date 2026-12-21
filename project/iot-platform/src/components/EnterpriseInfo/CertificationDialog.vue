<template>
  <a-modal v-model:open="visible" title="认证审核" :width="500" class="certification-dialog" @cancel="handleClose">
    <a-form :model="form" :label-col="{ flex: '120px' }" label-align="right">
      <a-form-item label="认证审核">
        <a-radio-group v-model:value="form.auditResult">
          <a-radio :value="2">通过</a-radio>
          <a-radio :value="3">拒绝</a-radio>
        </a-radio-group>
      </a-form-item>
      <template v-if="form.auditResult === 2">
        <a-form-item label="License折扣">
          <a-input-number v-model:value="form.licenseDiscount" :min="0" :max="100" :precision="0" />
          <span style="margin-left:8px;">%</span>
        </a-form-item>
        <a-form-item label="信用额度">
          <a-input-number v-model:value="form.creditLimit" :min="0" :precision="2" />
          <span style="margin-left:8px;">元</span>
          <div style="margin-top:4px;color:#909399;font-size:12px;">请和账务确认初始信用额度</div>
        </a-form-item>
        <a-form-item label="角色权限">
          <a-select v-model:value="form.roleIds" placeholder="请选择角色" mode="multiple" allow-clear style="width: 100%"
            :loading="roleLoading" :options="roleOptions.map(r => ({ value: r.id, label: r.roleName }))" />
        </a-form-item>
      </template>
      <a-form-item label="拒绝原因" v-if="form.auditResult === 3">
        <a-textarea v-model:value="form.rejectReason" :rows="3" placeholder="请输入拒绝原因" :maxlength="200"
          show-count />
      </a-form-item>
    </a-form>
    <template #footer>
      <div class="dialog-footer">
        <a-button size="large" @click="handleCancel">
          <template #icon><CloseOutlined /></template>取消
        </a-button>
        <a-button type="primary" size="large" @click="handleConfirm">
          <template #icon><CheckOutlined /></template>确定
        </a-button>
      </div>
    </template>
  </a-modal>
</template>

<script setup>
import { getLevelRole } from '@/api/system/role.js'
import { App } from 'antdv-next'
import { CloseOutlined, CheckOutlined } from '@antdv-next/icons'
import { useAppStore } from '@/stores/app.js'

const { message } = App.useApp()
const visible = defineModel('visible')
const { row } = defineProps(['row'])
const emit = defineEmits(['confirm', 'cancel'])

const roleOptions = ref([])
const roleLoading = ref(false)

const form = ref({
  auditResult: 2,
  licenseDiscount: 100,
  creditLimit: 1000,
  rejectReason: '',
  roleIds: []
})
const appStore = useAppStore()
// 加载角色列表
const loadRoleList = async () => {
  try {
    roleLoading.value = true
    const res = await getLevelRole(row.level || row.accountLevel)
    if (res && res.code === 0 && Array.isArray(res.data)) {
      roleOptions.value = res.data
    } else {
      message.error('获取角色列表失败')
    }
  } catch (error) {
    console.error('加载角色列表失败:', error)
    message.error('加载角色列表失败')
  } finally {
    roleLoading.value = false
  }
}

watch(visible, (newVal) => {
  if (newVal) {
    // 重置表单数据为默认值
    form.value = {
      auditResult: 2,
      licenseDiscount: 100,
      creditLimit: 1000,
      rejectReason: '',
      roleIds: []
    }
    // 打开时加载角色列表（勿挂 watch(() => row)，父组件复用同一 row 引用不触发）
    loadRoleList()
  }
})

const handleClose = () => {
  visible.value = false
}

const handleCancel = () => {
  emit('cancel')
  visible.value = false
}

const handleConfirm = () => {
  const formData = {
    auditResult: form.value.auditResult,
    licenseDiscount: form.value.licenseDiscount,
    creditLimit: Math.round(Number(form.value.creditLimit || 0) * 100),
    rejectReason: form.value.rejectReason,
    roleIds: form.value.roleIds
  }
  emit('confirm', formData)
  visible.value = false
}
</script>

<style scoped>
.certification-dialog {
  border-radius: 12px;
}

.dialog-footer {
  display: flex;
  justify-content: center;
  gap: 16px;
  padding-top: 20px;
}
</style>

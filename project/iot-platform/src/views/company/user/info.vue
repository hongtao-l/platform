<script setup>
import { useAppStore } from '@/stores/app.js'
import { EditOutlined, UserOutlined, LinkOutlined, MessageOutlined, BankOutlined } from '@antdv-next/icons'
import { App } from 'antdv-next'
import HmContainer from '@/layouts/hmContainer.vue'
import UpdatePhone from './updatePhone.vue'
import UpdatePassword from './updatePassword.vue'
import { updateSubAccount } from '@/api/system/insideAccount.js'

const { message } = App.useApp()
const appStore = useAppStore()

// 快照：缓存初始状态，退出登录时不会因 store reset 导致页面闪烁
const snapshot = ref({
  isPlatform: appStore.isPlatform,
  companyId: appStore.companyId,
  userInfo: { ...(appStore.userInfo || {}) },
  companyInfo: { ...(appStore.companyInfo || {}) },
})

const passwordDialogVisible = ref(false)
const phoneDialogVisible = ref(false)

const userInfo = computed(() => snapshot.value.userInfo)
const companyInfo = computed(() => snapshot.value.companyInfo)

// 内联编辑姓名（字段为 name）
const editingName = ref(false)
const nameValue = ref('')

function startEditName() {
  nameValue.value = userInfo.value.name || ''
  editingName.value = true
}

async function saveName() {
  const newVal = nameValue.value.trim()
  const oldVal = userInfo.value.name || ''
  if (!newVal || newVal === oldVal) {
    editingName.value = false
    return
  }
  try {
    const res = await updateSubAccount({
      id: userInfo.value.id,
      name: newVal,
    })
    if (res.code === 0) {
      message.success('姓名修改成功')
      snapshot.value.userInfo = { ...snapshot.value.userInfo, name: newVal }
      if (appStore.userInfo) {
        appStore.userInfo = { ...appStore.userInfo, name: newVal }
      }
    }
  } catch {
    message.error('修改失败')
  } finally {
    editingName.value = false
  }
}

// 角色列表
const roleNames = computed(() => {
  const roles = userInfo.value.roleNames
  if (Array.isArray(roles)) return roles
  if (typeof roles === 'string' && roles) return roles.split(',')
  return []
})

// ── 个人信息 items（:items 数组写法） ──
const personalItems = computed(() => [
  { key: 'username', label: '登录账号', content: userInfo.value.username || '--' },
  { key: 'name', label: '姓名', content: userInfo.value.name || '--' },
  { key: 'roles', label: '角色', span: 2 },
  { key: 'phone', label: '手机号', content: userInfo.value.phone || '--' },
  { key: 'email', label: '邮箱', content: userInfo.value.email || '--' },
])

// ── 企业信息 items（:items 数组写法） ──
const companyItems = computed(() => {
  if (snapshot.value.isPlatform) {
    return [{ key: 'company', label: '所属企业', content: '平台' }]
  }
  return [
    { key: 'company', label: '所属企业', content: companyInfo.value.name || userInfo.value.companyName || '--' },
    { key: 'companyId', label: '企业ID', content: snapshot.value.companyId || '--' },
  ]
})
</script>

<template>
  <HmContainer>
    <a-card hoverable>
      <div class="section-header">
        <div class="section-title">
          <UserOutlined />
          <span>个人信息</span>
        </div>
      </div>
      <a-descriptions :items="personalItems" :column="2" bordered>
        <template #contentRender="{ item }">
          <template v-if="item.key === 'name'">
            <div class="flex items-center">
              <template v-if="editingName">
                <a-input v-model:value="nameValue" size="small" style="width: 160px" @blur="saveName" @keyup.enter="saveName" />
              </template>
              <template v-else>
                {{ userInfo.name || '--' }}
                <a-button type="link" size="small" class="ml-8" @click="startEditName">
                  <template #icon><EditOutlined /></template>
                  修改
                </a-button>
              </template>
            </div>
          </template>
          <template v-else-if="item.key === 'roles'">
            <a-tag v-for="role in roleNames" :key="role" class="mr-8">{{ role }}</a-tag>
            <span v-if="!roleNames.length">--</span>
          </template>
          <template v-else-if="item.key === 'phone'">
            <div class="flex items-center">
              <LinkOutlined class="mr-4" />
              {{ userInfo.phone || '--' }}
            </div>
          </template>
          <template v-else-if="item.key === 'email'">
            <div class="flex items-center">
              <MessageOutlined class="mr-4" />
              {{ userInfo.email || '--' }}
            </div>
          </template>
        </template>
      </a-descriptions>
    </a-card>

    <a-card hoverable class="mt-16">
      <div class="section-header">
        <div class="section-title">
          <BankOutlined />
          <span>企业信息</span>
        </div>
      </div>
      <a-descriptions :items="companyItems" :column="2" bordered />
    </a-card>

    <UpdatePassword v-model="passwordDialogVisible" />
    <UpdatePhone v-model="phoneDialogVisible" />
  </HmContainer>
</template>

<style scoped>
.section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}
.section-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}
</style>

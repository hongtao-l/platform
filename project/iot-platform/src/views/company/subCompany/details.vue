<template>
  <hmContainer hide-title>
    <editHeader :title="isEditing ? '编辑企业信息' : '企业详情'" />
    <template v-if="!isEditing">
      <a-card class="mt-12" hoverable>
        <!-- detailTop 内联 -->
        <div class="top-container">
          <div class="enterprise-info">
            <h1 class="enterprise-name">{{ companyData.name }}</h1>
            <a-tag :color="getStatusColor(companyData.status)" class="enterprise-status">
              {{ getStatusText(companyData.status) }}
            </a-tag>
          </div>
          <div>
            <a-button type="primary" @click="handleAudit" v-if="companyData.status === 1 && appStore.isPlatform">
              <template #icon><AuditOutlined /></template>立即审核
            </a-button>
          </div>
          <div class="register-time flex items-center">注册于 {{ formatDate(companyData.registerTime * 1000) }}</div>
        </div>
        <CertificationDialog :row="companyData" v-model:visible="certificationDialogVisible"
          @confirm="handleCertificationConfirm" />
      </a-card>
      <a-card class="mt-12" hoverable>
        <a-tabs v-model:active-key="activeName" class="demo-tabs" :items="tabItems">
          <template #contentRender="{ item }">
            <template v-if="item.key === '1'">
              <dataItem :companyData="companyData" @edit="isEditing = true" @edit-name="editNameVisible = true"></dataItem>
            </template>
            <template v-else-if="item.key === '2'">
              <subAccountList :company-id="companyId"></subAccountList>
            </template>
            <template v-else-if="item.key === '3'">
              <businessInfo :companyData="companyData" :disabled="!appStore.isPlatform" :show-pricing="false" :show-deploy="false" @reset="getEnterpriseDetail"></businessInfo>
            </template>
            <template v-else-if="item.key === '4'">
              <pricingBusinessInfo :companyData="companyData" :disabled="!appStore.isPlatform"></pricingBusinessInfo>
            </template>
            <template v-else-if="item.key === '5'">
              <deployBusinessInfo :companyData="companyData" :disabled="!appStore.isPlatform"></deployBusinessInfo>
            </template>
          </template>
        </a-tabs>
      </a-card>
    </template>
    <editInfo v-else :companyData="companyData" @cancel="isEditing = false" @success="handleEditSuccess"></editInfo>
    <editNameModal v-model:open="editNameVisible" :company-id="companyId" :current-name="companyData.name"
      @success="getEnterpriseDetail"></editNameModal>
  </hmContainer>
</template>

<script setup>
import { computed } from 'vue'
import editHeader from '@/components/editHeader/index.vue'
import CertificationDialog from '@/components/EnterpriseInfo/CertificationDialog.vue'
import dataItem from './components/dataItem.vue'
import businessInfo from './components/businessInfo.vue'
import pricingBusinessInfo from './components/pricingBusinessInfo.vue'
import deployBusinessInfo from './components/deployBusinessInfo.vue'
import editInfo from './components/editInfo.vue'
import editNameModal from './components/editNameModal.vue'
import subAccountList from './components/subAccountList.vue'
import { App } from 'antdv-next'
import { AuditOutlined } from '@antdv-next/icons'
import { getCompanyInfo } from '@/api/common'
import { companyRegistrationAudit } from '@/api/company'
import { useAppStore } from '@/stores/app.js'
import { formatDate } from '@/utils'

const { message } = App.useApp()
const route = useRoute()
const appStore = useAppStore()
const companyId = route.query.companyId
const companyData = ref({})
const activeName = ref('1')
const isEditing = ref(false)
const editNameVisible = ref(false)
// 商务信息 tab 仅平台用户可见；登录账号 tab 仅企业用户可见
const tabItems = computed(() => {
  const items = [
    { key: '1', label: '资料信息' },
  ]
  if (appStore.isCompany) {
    items.push({ key: '2', label: '登录账号' })
  }
  // 平台用户追加「基础商务 / 底价与抽佣 / 私有化部署」，非平台用户仅保留「资料信息」
  if (appStore.isPlatform) {
    items.push({ key: '3', label: '基础商务' })
    items.push({ key: '4', label: '底价与抽佣' })
    items.push({ key: '5', label: '私有化部署' })
  }
  return items
})
const certificationDialogVisible = ref(false)

const getStatusText = (status) => {
  if (status === 1) return '待审核'
  if (status === 2) return '已认证'
  return '已拒绝'
}

const getStatusColor = (status) => {
  if (status === 1) return 'orange'
  if (status === 2) return 'green'
  return 'red'
}

const handleAudit = () => {
  certificationDialogVisible.value = true
}

const handleCertificationConfirm = async (formData) => {
  const result = await companyRegistrationAudit({
    ...formData,
    companyId: companyData.value.companyId
  })
  if (result.code === 0) {
    message.success('认证审核完成')
    getEnterpriseDetail()
  }
}

const getEnterpriseDetail = async () => {
  const res = await getCompanyInfo(companyId)
  if (res.code === 0) {
    companyData.value = res.data
  }
}

// 编辑保存成功：退出编辑态并刷新详情
const handleEditSuccess = () => {
  isEditing.value = false
  getEnterpriseDetail()
}
getEnterpriseDetail()

onMounted(() => {
  if (route.query.open === '1') {
    certificationDialogVisible.value = true
  }
})
</script>

<style scoped>
.demo-tabs>.ant-tabs-content-holder {
  padding: 12px;
  color: #333;
  font-size: 15px;
  font-weight: normal;
}

.top-container {
  display: grid;
  grid-template-columns: 1fr 120px;
  grid-template-rows: 1fr 1fr;
}

.enterprise-info {
  display: flex;
  align-items: center;
  gap: 12px;
  flex: 1;
}

.enterprise-name {
  font-size: 20px;
  font-weight: 600;
  color: #303133;
  margin: 0;
}

.enterprise-status {
  flex-shrink: 0;
}

.register-time {
  font-size: 14px;
  color: #909399;
}
</style>

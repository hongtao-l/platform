<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { App } from 'antdv-next'
import { ArrowLeftOutlined, FolderOutlined, UndoOutlined } from '@antdv-next/icons'
import { getCrmCustomerDetail, archiveCrmCustomer, restoreCrmCustomer } from '@/api/customer/crm.js'
import { useAppStore } from '@/stores/app.js'
import hmContainer from '@/layouts/hmContainer.vue'
import CustomerProfile from './components/CustomerProfile.vue'
import DashboardPanel from './components/DashboardPanel.vue'
import ReviewPanel from './components/ReviewPanel.vue'
import ProductPanel from './components/ProductPanel.vue'
import TicketPanel from './components/TicketPanel.vue'
import ShipmentPlanPanel from './components/ShipmentPlanPanel.vue'
import ServiceSchedulePanel from './components/ServiceSchedulePanel.vue'

const { message, modal } = App.useApp()
const route = useRoute()
const router = useRouter()
const appStore = useAppStore()
const companyId = computed(() => route.params.companyId)
const isPlatform = computed(() => appStore.isPlatform)
const canEdit = computed(() => detail.value?.status !== 'archived')
const canManage = computed(() => isPlatform.value)

const detail = ref({}), loading = ref(false), notFound = ref(false)
const activeTab = ref('profile')
const profileRef = ref(null)

const tabItems = [
  { key: 'profile', label: '客户资料' },
  { key: 'product', label: '已对接产品' },
  { key: 'dashboard', label: '数据看板' },
  { key: 'review', label: '项目复盘' },
  { key: 'ticket', label: '客户工单' },
  { key: 'shipment', label: '出货计划' },
  { key: 'schedule', label: '服务排期' },
]

async function loadDetail() {
  loading.value = true; notFound.value = false
  try { detail.value = (await getCrmCustomerDetail(companyId.value)).data } catch (e) { if (e?.code === 40600) notFound.value = true; else message.error('加载失败') } finally { loading.value = false }
}

function statusTagType(s) { if (s === 2) return 'success'; if (s === 1) return 'warning'; return 'default' }
function statusLabel(s) { if (s === 2) return '已认证'; if (s === 1) return '待审核'; if (s === 3) return '未通过'; return '未知' }

function handleArchive() {
  modal.confirm({
    title: '确认',
    content: '确定归档该客户？归档后只读',
    okText: '归档',
    cancelText: '取消',
    onOk: async () => {
      try {
        const ar = await archiveCrmCustomer(companyId.value)
        if (ar.code === 0) { message.success('已归档'); loadDetail() }
      } catch {}
    },
  })
}
function handleRestore() {
  modal.confirm({
    title: '确认',
    content: '确定恢复该客户？',
    okText: '恢复',
    cancelText: '取消',
    onOk: async () => {
      try {
        const rr = await restoreCrmCustomer(companyId.value)
        if (rr.code === 0) { message.success('已恢复'); loadDetail() }
      } catch {}
    },
  })
}

onMounted(loadDetail)
</script>

<template>
  <hmContainer>
    <a-result v-if="notFound" status="error" title="客户不存在" sub-title="该客户跟踪记录不存在" />
    <template v-else>
      <!-- 头部 -->
      <div class="detail-header">
        <div class="header-left">
          <a-button type="text" @click="router.back()" class="back-btn">
            <template #icon><ArrowLeftOutlined /></template>
          </a-button>
          <span class="header-title">{{ detail.companyName || '客户详情' }}</span>
          <div class="header-tags">
            <a-tag :color="statusTagType(detail.companyStatus)">{{ statusLabel(detail.companyStatus) }}</a-tag>
            <a-tag v-if="detail.status === 'archived'" color="default">已归档</a-tag>
            <span class="header-id">企业ID：{{ detail.companyId }}</span>
          </div>
        </div>
        <div class="header-actions">
          <a-button v-hasPermi="'crm:customer:archive'" v-if="canManage && detail.status === 'active'" @click="handleArchive"><template #icon><FolderOutlined /></template>归档</a-button>
          <a-button v-if="canManage && detail.status === 'archived'" color="green" variant="solid" @click="handleRestore"><template #icon><UndoOutlined /></template>恢复</a-button>
        </div>
      </div>

      <!-- Tab -->
      <a-card variant="borderless" :loading="loading">
        <a-tabs v-model:active-key="activeTab" :items="tabItems">
          <template #contentRender="{ item }">
            <CustomerProfile v-if="item.key === 'profile'" ref="profileRef" :company-id="companyId" :detail="detail" :can-edit="canEdit" @refresh="loadDetail" />
            <ProductPanel v-else-if="item.key === 'product'" :company-id="companyId" />
            <DashboardPanel v-else-if="item.key === 'dashboard'" :company-id="companyId" />
            <ReviewPanel v-else-if="item.key === 'review'" :company-id="companyId" :crm-status="detail.status" />
            <TicketPanel v-else-if="item.key === 'ticket'" :company-id="companyId" />
            <ShipmentPlanPanel v-else-if="item.key === 'shipment'" :company-id="companyId" :readonly="!canEdit" />
            <ServiceSchedulePanel v-else-if="item.key === 'schedule'" :company-id="companyId" :readonly="!canEdit" />
          </template>
        </a-tabs>
      </a-card>
    </template>
  </hmContainer>
</template>

<style scoped>
.detail-header {
  display: flex; align-items: center; justify-content: space-between;
  background: #fff; padding: 16px 20px; border-radius: 4px;
  margin-bottom: 16px; box-shadow: 0 1px 2px rgba(0,0,0,.06);
}
.header-left { flex: 1; min-width: 0; display: flex; align-items: center; gap: 8px }
.back-btn { padding: 0; margin-right: 4px }
.header-title { font-size: 18px; font-weight: 600; color: #303133 }
.header-tags { display: flex; align-items: center; gap: 8px }
.header-id { color: #909399; font-size: 12px }
.header-actions { flex-shrink: 0 }
.tab-card { border-radius: 4px }
</style>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { App } from 'antdv-next'
import { LoadingOutlined, ReloadOutlined, MonitorOutlined, GoldOutlined, ReconciliationOutlined, RocketOutlined, GlobalOutlined, PlusOutlined, CopyOutlined } from '@antdv-next/icons'
import { getMyDeployOrder, saveCustomDomain } from '@/api/applicationService/privateDeploy.js'
import { formatUtcTime } from '@/utils/index.js'
import DeployFormDrawer from './components/DeployFormDrawer.vue'
import BillDrawer from './components/BillDrawer.vue'

const { message } = App.useApp()

const router = useRouter()

const loading = ref(false)
const order = ref(null)
const drawerVisible = ref(false)
const billDrawerVisible = ref(false)
const isRetry = ref(false)
const lastParams = ref({})

const customDomainForm = ref({ customDomain: '' })
const customDomainSaving = ref(false)
const domainModalVisible = ref(false)

// 已完成（含升级中）时展示自定义域名配置模块
const showCustomDomainCard = computed(() => {
  if (!order.value) return false
  return order.value.auditStatus === 1 && (order.value.deployStatus === 2 || order.value.deployStatus === 4)
})

function openDomainModal() {
  customDomainForm.value.customDomain = order.value?.customDomain || ''
  domainModalVisible.value = true
}

async function copyDomain(text) {
  if (!text) return
  try {
    await navigator.clipboard.writeText(text)
    message.success('已复制')
  } catch (e) {
    message.error('复制失败')
  }
}

async function handleSaveCustomDomain() {
  const domain = (customDomainForm.value.customDomain || '').trim()
  if (!domain) {
    message.warning('请填写自定义域名')
    return
  }
  customDomainSaving.value = true
  try {
    const res = await saveCustomDomain({ customDomain: domain })
    if (res.code !== 0 && res.code !== 200) return
    message.success('保存成功')
    domainModalVisible.value = false
    fetchOrder()
  } finally {
    customDomainSaving.value = false
  }
}

const deployStepList = [
  { key: 'create_server', label: '开通服务器', desc: '正在申请云服务器资源' },
  { key: 'deploy_paas', label: '部署PaaS服务', desc: '正在部署平台核心服务' },
  { key: 'deploy_saas', label: '部署SaaS服务', desc: '正在部署应用服务实例' },
  { key: 'config_network', label: '配置网络', desc: '正在配置网络与安全策略' }
]

const instanceColumns = [
  { key: 'instanceCategory', title: '云主机类型', dataIndex: 'instanceCategory', align: 'center' },
  { key: 'instanceType', title: '机型', dataIndex: 'instanceType', align: 'center' },
  { key: 'spec', title: '规格', dataIndex: 'spec', align: 'center' },
  { key: 'disk', title: '磁盘(G)', dataIndex: 'disk', align: 'center' },
  { key: 'count', title: '数量(台)', dataIndex: 'count', align: 'center' },
]

const deploySteps = computed(() => {
  if (!order.value) return []
  const stage = order.value.deployStage || ''
  const keys = deployStepList.map(s => s.key)
  const idx = keys.indexOf(stage)
  return deployStepList.map((s, i) => ({
    ...s,
    status: idx === -1 ? 'wait' : i < idx ? 'done' : i === idx ? 'active' : 'wait'
  }))
})

onMounted(() => { fetchOrder() })

async function fetchOrder() {
  loading.value = true
  try {
    const res = await getMyDeployOrder()
    order.value = res?.data?.order || null
    customDomainForm.value.customDomain = order.value?.customDomain || ''
  } catch (e) {
    // 空状态
  } finally {
    loading.value = false
  }
}

function openDrawer(retry = false) {
  isRetry.value = retry
  if (retry && order.value) {
    lastParams.value = { regionAreaCode: order.value.regionAreaCode, maxDevices: order.value.maxDevices }
  } else {
    lastParams.value = {}
  }
  drawerVisible.value = true
}

function handleSuccess() {
  drawerVisible.value = false
  fetchOrder()
}

function goToSaas() {
  router.push('/app/self-saas')
}

const showFeeCard = computed(() => {
  if (!order.value) return false
  const { auditStatus } = order.value
  return auditStatus !== 0 && auditStatus !== 2  // 非待审核、非已驳回
})
</script>

<template>
  <div class="private-deploy-page">
    <a-skeleton v-if="loading" active :paragraph="{ rows: 8 }" />

    <div v-else-if="!order" class="empty-state">
      <a-result status="info" title="尚未发起私有部署" sub-title="发起私有化部署申请，平台审核通过后将为您部署服务">
        <template #extra>
          <a-button v-hasPermi="'app:privateDeploy:create'" type="primary" @click="openDrawer(false)"><template #icon><RocketOutlined /></template>发起私有部署</a-button>
        </template>
      </a-result>
    </div>

    <div v-else class="deploy-content">
      <!-- 顶部信息栏 -->
      <div class="deploy-header-bar">
        <div class="header-info">
          <span class="header-label">部署编号：</span>
          <span class="header-value">{{ order.orderNo }}</span>
          <span class="header-divider"></span>
          <span class="header-value">{{ order.regionAreaName || order.regionAreaCode }}</span>
          <span class="header-divider"></span>
          <span class="header-value">最大设备数 {{ (order.maxDevices / 10000).toLocaleString() }} 万</span>
          <span class="header-divider"></span>
          <span class="header-value">提交时间 {{ formatUtcTime(order.submitTime) }}</span>
        </div>
        <div class="header-actions">
          <!-- 待审核 -->
          <template v-if="order.auditStatus === 0">
            <a-tag color="warning">待审核</a-tag>
          </template>
          <!-- 已通过 -->
          <template v-else-if="order.auditStatus === 1">
            <!-- 已完成 / 升级中(透明)：均显示已完成 -->
            <template v-if="order.deployStatus === 2 || order.deployStatus === 4">
              <a-tag color="success">已完成</a-tag>
              <a-button type="primary" class="deploy-btn" @click="goToSaas"><template #icon><MonitorOutlined /></template>查看 SaaS 应用</a-button>
              <a-button color="green" variant="solid" class="deploy-btn" @click="billDrawerVisible = true"><template #icon><ReconciliationOutlined /></template>查看账单</a-button>
            </template>
            <!-- 部署失败：显示已通过 + 部署失败 + 等待提示 -->
            <template v-else-if="order.deployStatus === 3">
              <a-tag color="success">已通过</a-tag>
              <a-tag color="red">部署失败</a-tag>
              <span class="wait-redeploy-hint">等待平台管理员重新部署</span>
            </template>
            <!-- 待部署 / 部署中：显示已通过 -->
            <template v-else>
              <a-tag color="success">已通过</a-tag>
              <a-tag v-if="order.deployStatus === 0" color="default">待部署</a-tag>
            </template>
          </template>
          <!-- 已驳回 -->
          <template v-else-if="order.auditStatus === 2">
            <a-tag color="red" class="large-tag">已驳回</a-tag>
            <a-button type="primary" class="deploy-btn" @click="openDrawer(true)">
              <template #icon><ReloadOutlined /></template>重新申请
            </a-button>
          </template>
        </div>
      </div>

      <!-- 驳回原因卡片 -->
      <div v-if="order.auditStatus === 2 && order.rejectReason" class="reject-banner">
        <div class="reject-banner-label">驳回原因</div>
        <div class="reject-banner-content">{{ order.rejectReason }}</div>
        <div v-if="order.auditTime" class="reject-banner-time">驳回时间：{{ formatUtcTime(order.auditTime) }}</div>
      </div>

      <!-- 部署失败原因 -->
      <div v-if="order.auditStatus === 1 && order.deployStatus === 3 && order.deployFailReason" class="fail-reason-line">
        <span class="fail-reason-text">失败原因：{{ order.deployFailReason }}</span>
      </div>

      <!-- 待审核提示 -->
      <div v-if="order.auditStatus === 0" class="pending-hint">
        <a-alert title="申请已提交，等待平台审核通过后将为您部署服务" type="info" show-icon />
      </div>

      <!-- 部署进度 -->
      <div v-if="order.auditStatus === 1 && order.deployStatus === 1" class="progress-card">
        <div class="progress-banner">
          <LoadingOutlined class="progress-icon" spin />
          <span class="progress-title">部署进行中</span>
          <span class="progress-estimate">预计耗时 5-10 分钟</span>
        </div>
        <div class="progress-steps">
          <div v-for="step in deploySteps" :key="step.key" class="progress-step" :class="{ active: step.status === 'active', done: step.status === 'done' }">
            <div class="step-marker">{{ step.status === 'done' ? '✓' : step.status === 'active' ? '●' : '○' }}</div>
            <div class="step-body">
              <div class="step-title">{{ step.label }}</div>
              <div class="step-desc">{{ step.desc }}</div>
            </div>
          </div>
        </div>
      </div>

      <!-- 单月费用 -->
      <a-card v-if="showFeeCard" variant="borderless" class="fee-card" style="margin-top: 16px">
        <template #title>
          <div class="card-header-with-icon">
            <GoldOutlined class="card-header-icon fee-icon" />
            <span class="card-header-title">单月费用</span>
          </div>
        </template>
        <div class="fee-content">
          <div class="fee-item">
            <div class="fee-amount">
              <span class="fee-symbol">&yen;</span>
              <span class="fee-number">{{ ((order.enterpriseCost || 0)).toFixed(2) }}</span>
              <span class="fee-period">/ 月</span>
            </div>
          </div>
        </div>
      </a-card>

      <a-row :gutter="16" style="margin-top: 16px">
        <a-col :span="showCustomDomainCard ? 12 : 24">
          <a-card variant="borderless" class="config-card">
            <template #title>
              <div class="card-header-with-icon">
                <MonitorOutlined class="card-header-icon" />
                <span class="card-header-title">服务器配置</span>
              </div>
            </template>
            <template v-if="order.configSnapshot">
              <div v-if="order.configSnapshot.details?.length" class="config-instances">
                <a-table :data-source="order.configSnapshot.details" :columns="instanceColumns" size="small" bordered
                  :pagination="false" :scroll="{ x: 480 }" row-key="instanceType" />
              </div>
            </template>
            <a-empty v-else description="暂无配置信息" :styles="{ image: { height: '60px' } }" />
          </a-card>
        </a-col>
        <a-col v-if="showCustomDomainCard" :span="12">
          <!-- 自定义域名配置（仅已完成状态） -->
          <div class="custom-domain-card">
            <div class="domain-card-header">
              <div class="card-header-with-icon">
                <GlobalOutlined class="card-header-icon domain-icon" />
                <span class="card-header-title">自定义域名配置</span>
              </div>
              <span class="domain-resolve-badge">解析方式：<em>CNAME</em></span>
            </div>
            <div class="domain-card-body">
              <div class="domain-field">
                <div class="domain-label">CNAME 目标地址</div>
                <div class="domain-value-wrap">
                  <span class="domain-target">{{ order.domain || '-' }}</span>
                  <CopyOutlined v-if="order.domain" class="domain-copy-icon" @click="copyDomain(order.domain)" />
                </div>
              </div>
              <div class="domain-field">
                <div class="domain-label">自定义域名</div>
                <div class="domain-value">{{ order.customDomain || '-' }}</div>
              </div>
              <button type="button" class="domain-config-btn" @click="openDomainModal">
                <PlusOutlined />
                <span>配置自定义域名</span>
              </button>
            </div>
            <div class="domain-steps">配置步骤：保存自定义域名后，到域名服务商添加 CNAME 记录，将域名指向上述目标地址，等待解析生效（通常 10 分钟）。</div>
          </div>
        </a-col>
      </a-row>
    </div>

    <DeployFormDrawer v-model:visible="drawerVisible" :is-retry="isRetry" :last-params="lastParams" @submit-success="handleSuccess" />
    <BillDrawer v-model:visible="billDrawerVisible" :order="order" />

    <a-modal v-model:open="domainModalVisible" title="配置自定义域名" :confirm-loading="customDomainSaving" ok-text="保存" cancel-text="取消" @ok="handleSaveCustomDomain">
      <a-input v-model:value="customDomainForm.customDomain" placeholder="请输入自定义域名" allow-clear />
    </a-modal>
  </div>
</template>

<style scoped>
.private-deploy-page { padding: 16px; }
.empty-state { display: flex; justify-content: center; padding: 80px 0; }
.deploy-content { }

/* 顶部信息栏 */
.deploy-header-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 24px;
  background: #fff;
  border-radius: 8px;
  border: 1px solid #e4e7ed;
}
.header-info {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 14px;
  color: #303133;
  flex-wrap: wrap;
}
.header-label {
  font-weight: 600;
  color: #303133;
}
.header-value {
  color: #606266;
}
.header-divider {
  width: 1px;
  height: 14px;
  background: #dcdfe6;
  margin: 0 12px;
}
.header-actions {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-shrink: 0;
}
.status-tag {
  font-size: 13px;
  padding: 4px 12px;
}
.large-tag {
  font-size: 14px;
  padding: 8px 16px;
  height: 32px;
  line-height: 1;
}
.deploy-btn {
  height: 32px;
  font-size: 14px;
  padding: 0 16px;
}
.btn-icon {
  margin-right: 4px;
}
.wait-redeploy-hint {
  font-size: 13px;
  color: #e6a23c;
  font-weight: 500;
}
.fail-reason-line {
  margin-top: 12px;
  padding-left: 24px;
}
.fail-reason-text {
  font-size: 13px;
  color: #f56c6c;
  line-height: 1.5;
}

/* 驳回原因横幅 */
.reject-banner {
  margin-top: 16px;
  padding: 16px 20px;
  background: #fef0f0;
  border-left: 4px solid #f56c6c;
  border-radius: 4px;
}
.reject-banner-label {
  font-size: 12px;
  color: #f56c6c;
  margin-bottom: 6px;
  font-weight: 500;
}
.reject-banner-content {
  font-size: 14px;
  color: #f56c6c;
  line-height: 1.6;
  font-weight: 500;
}
.reject-banner-time {
  font-size: 12px;
  color: #909399;
  margin-top: 8px;
}

/* 待审核提示 */
.pending-hint {
  margin-top: 16px;
}

/* 卡片标题带图标 */
.card-header-with-icon {
  display: flex;
  align-items: center;
  gap: 8px;
}
.card-header-icon {
  font-size: 18px;
  color: #409eff;
}
.fee-icon {
  color: #e6a23c;
}
.card-header-title { font-weight: 600; font-size: 15px; color: #303133; }

/* 服务器配置卡片 */
.config-card :deep(.ant-card-body) { padding: 16px 24px 20px; }
.config-row { display: flex; align-items: flex-start; gap: 16px; margin-bottom: 12px; font-size: 14px; line-height: 1.6; }
.config-row:last-of-type { margin-bottom: 0; }
.config-instances { margin-bottom: 12px; }
.clabel { color: #909399; min-width: 48px; flex-shrink: 0; }
.cvalue { color: #303133; font-weight: 500; }

/* 月费卡片 */
.fee-card :deep(.ant-card-body) { padding: 24px 24px 20px; }
.fee-content { }
.fee-item { display: flex; align-items: baseline; gap: 16px; }
.fee-label { font-size: 14px; color: #606266; }
.fee-amount { display: flex; align-items: baseline; }
.fee-symbol { font-size: 18px; color: #409eff; margin-right: 2px; }
.fee-number { font-size: 32px; font-weight: 700; color: #409eff; line-height: 1; }
.fee-period { font-size: 14px; color: #909399; margin-left: 4px; }
.fee-pending { font-size: 15px; color: #909399; padding: 16px 0; }

/* 自定义域名配置卡片 */
.custom-domain-card {
  height: 100%;
  background: #fff;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  overflow: hidden;
}
.domain-card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 24px;
  border-bottom: 1px solid #f0f0f0;
}
.domain-icon { color: #722ed1; }
.domain-resolve-badge {
  font-size: 13px;
  color: #303133;
  background: #e6f4ff;
  border-radius: 4px;
  padding: 3px 10px;
  line-height: 1.4;
}
.domain-resolve-badge em { font-style: normal; color: #409eff; }
.domain-card-body { padding: 16px 24px; }
.domain-field { margin-bottom: 20px; }
.domain-field + .domain-field { padding-top: 16px; border-top: 1px solid #f5f5f5; }
.domain-label { font-size: 13px; color: #909399; margin-bottom: 8px; }
.domain-value { font-size: 14px; color: #303133; font-weight: 500; }
.domain-value-wrap { display: flex; align-items: center; gap: 8px; }
.domain-target { font-size: 14px; color: #409eff; font-weight: 500; word-break: break-all; }
.domain-copy-icon { color: #409eff; cursor: pointer; font-size: 15px; }
.domain-copy-icon:hover { color: #66b1ff; }
.domain-config-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  width: 100%;
  padding: 12px 0;
  font-size: 14px;
  color: #303133;
  background: #fff;
  border: 1px dashed #d9d9d9;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;
}
.domain-config-btn:hover { color: #409eff; border-color: #409eff; }
.domain-steps {
  padding: 12px 24px 16px;
  border-top: 1px solid #f0f0f0;
  font-size: 12px;
  color: #909399;
  line-height: 1.6;
}

/* 部署进度 */
.progress-card { background: #fff; border: 1px solid #e4e7ed; border-radius: 8px; padding: 0; margin-top: 16px; overflow: hidden; }
.progress-banner { background: #f0f9eb; padding: 16px 24px; display: flex; align-items: center; gap: 10px; border-bottom: 1px solid #b7eb8f; }
.progress-icon { font-size: 22px; color: #52c41a; }
.progress-title { font-size: 20px; font-weight: 600; color: #52c41a; }
.progress-estimate { font-size: 13px; color: #73d13d; margin-left: 8px; }
.progress-steps { padding: 16px 24px 20px; }
.progress-step { display: flex; gap: 14px; padding: 10px 0; align-items: flex-start; }
.progress-step + .progress-step { border-top: 1px solid #f0f0f0; }
.step-marker { font-size: 18px; width: 28px; text-align: center; flex-shrink: 0; color: #c0c4cc; line-height: 1.6; }
.progress-step.active .step-marker { color: #409eff; animation: pulse 1.5s infinite; }
.progress-step.done .step-marker { color: #67c23a; }
.step-body { flex: 1; }
.step-title { font-size: 14px; font-weight: 500; color: #c0c4cc; }
.step-desc { font-size: 12px; color: #c0c4cc; margin-top: 2px; }
.progress-step.active .step-title { color: #409eff; font-weight: 600; }
.progress-step.active .step-desc { color: #409eff; }
.progress-step.done .step-title { color: #303133; }
.progress-step.done .step-desc { color: #909399; }
@keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }
</style>

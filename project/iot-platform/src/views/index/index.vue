<script setup>
import { useRouter } from 'vue-router'
import { markRaw, ref } from 'vue'
import { useAppStore } from '@/stores/app'
import HmContainer from '@/layouts/hmContainer.vue'

import {
  ClockCircleOutlined,
  WarningFilled,
  RocketOutlined,
  CloseCircleFilled,
  CheckCircleFilled,
  AppstoreOutlined,
  MonitorOutlined,
  UserOutlined,
  AuditOutlined,
  EyeOutlined,
  ReloadOutlined,
} from '@antdv-next/icons'
const router = useRouter()
const appStore = useAppStore()

// 快照：缓存初始状态，退出登录时不会因 store reset 导致页面闪烁
const snapshot = ref({
  isPlatform: appStore.isPlatform,
  companyStatus: appStore.companyInfo?.status,
  companyRejectReason: appStore.companyInfo?.rejectReason,
  companySubmitTime: appStore.companyInfo?.createdAt ? new Date(appStore.companyInfo.createdAt * 1000).toLocaleString('zh-CN') : '',
  companyCertifiedTime: appStore.companyInfo?.registerTime ? new Date(appStore.companyInfo.registerTime * 1000).toLocaleString('zh-CN') : '',
  companyAuditor: appStore.companyInfo?.auditor || '',
  companyRejectTime: appStore.companyInfo?.auditTime ? new Date(appStore.companyInfo.auditTime * 1000).toLocaleString('zh-CN') : '',
  companyRejectBy: appStore.companyInfo?.auditBy || appStore.companyInfo?.auditor || '',
  userName: appStore.userInfo?.username,
})

// 快捷入口
const quickLinks = ref([
  {
    title: '产品管理',
    icon: markRaw(AppstoreOutlined),
    color: '#409EFF',
    bgColor: '#ECF5FF',
    path: '/product',
    description: '创建和管理产品'
  },
  {
    title: '设备管理',
    icon: markRaw(MonitorOutlined),
    color: '#67C23A',
    bgColor: '#F0F9FF',
    path: '/device/list',
    description: '查看和管理设备'
  },
  {
    title: '用户信息',
    icon: markRaw(UserOutlined),
    color: '#F56C6C',
    bgColor: '#FEF0F0',
    path: '/user/info',
    description: '管理个人信息'
  }
])
// 跳转到指定路径
const navigateTo = (path) => {
  if (path) {
    router.push(path)
  }
}
</script>

<template>
  <HmContainer>
    <div class="welcome-container">
      <!-- 快捷入口 -->
      <div class="section-container" v-if="snapshot.isPlatform || snapshot.companyStatus === 2">
        <!-- 认证完成横幅 -->
        <div class="certified-banner" v-if="!snapshot.isPlatform">
          <div class="certified-banner-body">
            <div class="certified-banner-left">
              <div class="certified-banner-header">
                <CheckCircleFilled :style="{ fontSize: '20px', color: '#fff' }" />
                <span class="certified-banner-title">企业认证已完成！</span>
                <a-tag class="certified-status-tag">✓ 已认证</a-tag>
              </div>
              <p class="certified-banner-desc">您已享受平台全部企业权益</p>
              <a-tag class="certified-time-tag" v-if="snapshot.companyCertifiedTime">
                认证时间：{{ snapshot.companyCertifiedTime }}
              </a-tag>
            </div>
          </div>
        </div>

        <div class="section-header">
          <RocketOutlined />
          <span class="section-title">快捷入口</span>
        </div>
        <a-row :gutter="20" class="quick-links-row">
          <a-col v-for="(link, index) in quickLinks" :key="index" :xs="12" :sm="12" :md="6" :lg="6">
            <a-card hoverable class="quick-link-card" @click="navigateTo(link.path)">
              <div class="quick-link-content">
                <div class="icon-wrapper" :style="{
                  backgroundColor: link.bgColor,
                  color: link.color
                }">
                  <component :is="link.icon" :style="{ fontSize: '32px' }" />
                </div>
                <div class="link-info">
                  <h3 class="link-title">{{ link.title }}</h3>
                  <p class="link-description">{{ link.description }}</p>
                </div>
              </div>
            </a-card>
          </a-col>
        </a-row>
      </div>
      <div class="section-container" v-else-if="snapshot.companyStatus === 1">
        <div class="audit-banner">
          <div class="audit-banner-body">
            <div class="audit-banner-left">
              <div class="audit-banner-header">
                <ClockCircleOutlined :style="{ fontSize: '20px', color: '#fff' }" />
                <span class="audit-banner-title">企业认证审核中</span>
                <a-tag class="audit-status-tag">
                  <div class="flex items-center">
                    <ClockCircleOutlined :style="{ fontSize: '12px' }" /> 审核中
                  </div>
                </a-tag>
              </div>
              <p class="audit-banner-desc">您的认证申请已提交，预计1-3个工作日完成审核</p>
              <a-tag class="audit-time-tag" v-if="snapshot.companySubmitTime">
                提交时间：{{ snapshot.companySubmitTime }}
              </a-tag>
            </div>
            <div class="audit-banner-right">
              <a-button class="audit-banner-btn" @click="navigateTo('/authentication')"><template #icon><EyeOutlined /></template>查看进度</a-button>
            </div>
          </div>
        </div>
      </div>
      <!-- 企业认证驳回提示 -->
      <div class="section-container" v-else-if="snapshot.companyStatus === 3">
        <div class="rejected-banner">
          <div class="rejected-banner-body">
            <div class="rejected-banner-header">
              <CloseCircleFilled :style="{ fontSize: '20px', color: '#fff' }" />
              <span class="rejected-banner-title">企业认证未通过</span>
              <a-tag class="rejected-status-tag">
                <div class="flex items-center gap-4">
                  <CloseCircleFilled :style="{ fontSize: '12px' }" /> 认证失败
                </div>
              </a-tag>
            </div>
            <p class="rejected-banner-desc">很抱歉，您的认证申请未能通过审核</p>
            <div class="rejected-reason-box">
              <div class="rejected-reason-label">失败原因：</div>
              <div class="rejected-reason-content">{{ snapshot.companyRejectReason || '暂无驳回理由' }}</div>
            </div>
            <div class="rejected-meta">
              <a-tag class="rejected-meta-tag" v-if="snapshot.companyRejectTime">
                驳回时间：{{ snapshot.companyRejectTime }}
              </a-tag>
              <a-tag class="rejected-meta-tag" v-else-if="snapshot.companySubmitTime">
                提交时间：{{ snapshot.companySubmitTime }}
              </a-tag>
              <a-tag class="rejected-meta-tag" v-if="snapshot.companyRejectBy">
                审核人：{{ snapshot.companyRejectBy }}
              </a-tag>
            </div>
            <a-button class="rejected-banner-btn" size="large" @click="navigateTo('/authentication')"><template #icon><ReloadOutlined /></template>重新认证</a-button>
          </div>
        </div>
      </div>
      <!-- 企业未认证提示 -->
      <div class="section-container" v-else>
        <div class="auth-banner">
          <div class="auth-banner-content">
            <div class="auth-banner-header">
              <WarningFilled :style="{ fontSize: '20px', color: '#fff' }" />
              <span class="auth-banner-title">完成企业认证，解锁平台全部权益！</span>
              <a-tag class="auth-status-tag">
                <div class="flex items-center">
                  <WarningFilled :style="{ fontSize: '12px' }" /> 未认证
                </div>
              </a-tag>
            </div>
            <p class="auth-banner-desc">认证后可享受平台采购折扣、套餐优惠、流量优惠、专属客服等服务</p>
            <a-button class="auth-banner-btn" @click="navigateTo('/authentication')"><template #icon><AuditOutlined /></template>立即认证</a-button>
          </div>
        </div>
      </div>
    </div>
  </HmContainer>
</template>

<style scoped>
.welcome-container {
  width: 100%;
  animation: fadeIn 0.5s ease-in;
}

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateY(20px);
  }

  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* 区块容器 */
.section-container {
  margin-bottom: 24px;
}

.section-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 16px;
  font-size: 18px;
  font-weight: 600;
  color: #303133;
}

.section-title {
  font-size: 18px;
  font-weight: 600;
}

/* 快捷入口 */
.quick-links-row {
  margin: 0 -10px;
}

.quick-link-card {
  cursor: pointer;
  transition: all 0.3s ease;
  border-radius: 12px;
  height: 100%;
}

.quick-link-card:hover {
  transform: translateY(-8px);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);
}

.quick-link-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 12px 0;
}

.icon-wrapper {
  width: 64px;
  height: 64px;
  border-radius: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 16px;
  transition: all 0.3s ease;
}

.quick-link-card:hover .icon-wrapper {
  transform: scale(1.1) rotate(5deg);
}

.link-info {
  width: 100%;
}

.link-title {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  margin: 0 0 8px 0;
}

.link-description {
  font-size: 13px;
  color: #909399;
  margin: 0;
}


/* 企业认证完成 */
.certified-banner {
  background: #2db87a;
  border-radius: 8px;
  overflow: hidden;
  margin-bottom: 24px;
}

.certified-banner-body {
  padding: 24px 32px;
}

.certified-banner-left {
  flex: 1;
}

.certified-banner-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.certified-banner-title {
  font-size: 18px;
  font-weight: 600;
  color: #fff;
}

.certified-status-tag {
  background: rgba(255, 255, 255, 0.25);
  border-color: rgba(255, 255, 255, 0.4);
  color: #fff;
  font-size: 12px;
}

.certified-banner-desc {
  font-size: 14px;
  color: rgba(255, 255, 255, 0.9);
  margin: 0 0 12px 0;
}

.certified-time-tag {
  background: rgba(255, 255, 255, 0.2);
  border-color: rgba(255, 255, 255, 0.35);
  color: #fff;
  font-size: 13px;
}

/* 企业认证提示 */
.auth-banner {
  background: #E6A23C;
  border-radius: 8px;
  overflow: hidden;
}

.auth-banner-content {
  padding: 24px 32px;
}

.auth-banner-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.auth-banner-title {
  font-size: 18px;
  font-weight: 600;
  color: #fff;
}

.auth-status-tag {
  background: #fff;
  color: #E6A23C;
  border-color: #fff;
  font-size: 12px;
}

.auth-banner-desc {
  font-size: 14px;
  color: rgba(255, 255, 255, 0.9);
  margin: 0 0 16px 0;
}

.auth-banner-btn {
  background: #fff;
  color: #E6A23C;
  border: none;
  font-weight: 600;
  border-radius: 4px;
}

.auth-banner-btn:hover {
  background: rgba(255, 255, 255, 0.9);
  color: #E6A23C;
}

/* 企业认证审核中 */
.audit-banner {
  background: #2F6CEA;
  border-radius: 8px;
  overflow: hidden;
}

.audit-banner-body {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  padding: 24px 32px;
}

.audit-banner-left {
  flex: 1;
}

.audit-banner-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.audit-banner-title {
  font-size: 18px;
  font-weight: 600;
  color: #fff;
}

.audit-status-tag {
  background: rgba(255, 255, 255, 0.2);
  color: #fff;
  border-color: rgba(255, 255, 255, 0.4);
  font-size: 12px;
}

.audit-banner-desc {
  font-size: 14px;
  color: rgba(255, 255, 255, 0.9);
  margin: 0 0 12px 0;
}

.audit-time-tag {
  background: rgba(255, 255, 255, 0.15);
  color: #fff;
  border-color: rgba(255, 255, 255, 0.3);
  font-size: 13px;
}

.audit-banner-right {
  flex-shrink: 0;
  margin-left: 24px;
  padding-top: 4px;
}

.audit-banner-btn {
  background: transparent;
  color: #fff;
  border: 1px solid rgba(255, 255, 255, 0.6);
  font-weight: 500;
  border-radius: 4px;
}

.audit-banner-btn:hover {
  background: rgba(255, 255, 255, 0.15);
  color: #fff;
  border-color: #fff;
}

/* 企业认证驳回 */
.rejected-banner {
  background: #E63636;
  border-radius: 8px;
  overflow: hidden;
}

.rejected-banner-body {
  padding: 24px 32px;
}

.rejected-banner-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.rejected-banner-title {
  font-size: 18px;
  font-weight: 600;
  color: #fff;
}

.rejected-status-tag {
  background: rgba(255, 255, 255, 0.25);
  border-color: rgba(255, 255, 255, 0.4);
  color: #fff;
  font-size: 12px;
}

.rejected-banner-desc {
  font-size: 14px;
  color: rgba(255, 255, 255, 0.9);
  margin: 0 0 16px 0;
}

.rejected-reason-box {
  background: rgba(255, 255, 255, 0.2);
  border-radius: 6px;
  padding: 12px 16px;
  margin-bottom: 16px;
}

.rejected-reason-label {
  font-size: 14px;
  font-weight: 600;
  color: #fff;
  margin-bottom: 4px;
}

.rejected-reason-content {
  font-size: 14px;
  color: rgba(255, 255, 255, 0.9);
  line-height: 1.6;
  word-break: break-word;
}

.rejected-meta {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
  margin-bottom: 20px;
}

.rejected-meta-tag {
  background: rgba(255, 255, 255, 0.2);
  border-color: rgba(255, 255, 255, 0.35);
  color: #fff;
  font-size: 13px;
}

.rejected-banner-btn {
  background: #fff;
  color: #F56C6C;
  border: none;
  font-weight: 600;
  font-size: 16px;
  border-radius: 6px;
  min-width: 140px;
}

.rejected-banner-btn:hover {
  background: rgba(255, 255, 255, 0.9);
  color: #F56C6C;
}

/* 响应式设计 */
@media (max-width: 768px) {
  .welcome-banner {
    padding: 24px;
  }

  .greeting-title {
    font-size: 24px;
  }

  .greeting-subtitle {
    font-size: 14px;
  }

  .banner-decoration {
    display: none;
  }

  .quick-link-card {
    margin-bottom: 16px;
  }

  .section-header {
    font-size: 16px;
  }
}
</style>

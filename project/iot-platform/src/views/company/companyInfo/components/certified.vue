<template>
  <hmContainer>
    <a-card hoverable :styles="{ body: { padding: '0' } }">
      <div v-if="companyData.status === 2" class="status-banner status-success">
        <div>
          <div class="banner-title">
            <CheckCircleOutlined style="font-size: 22px" />
            企业认证已完成！
            <a-tag class="certified-tag">✓ 已认证</a-tag>
          </div>
          <div class="banner-desc">您已享受平台全部企业权益！</div>
          <a-tag class="time-tag">
            认证时间：{{ formatDate(companyData.registerTime * 1000) }}
          </a-tag>
        </div>
      </div>
      <div v-else-if="companyData.status === 1" class="status-banner status-pending">
        <div>
          <div class="banner-title">
            <WarningOutlined style="font-size: 22px" />
            企业认证审核中
            <a-tag :color="'orange'">待审核</a-tag>
          </div>
          <div class="banner-desc">您的企业认证信息正在审核中，请耐心等待。</div>
        </div>
      </div>
      <div v-else-if="companyData.status === 3" class="status-banner status-rejected">
        <div>
          <div class="banner-title">
            <CloseCircleOutlined style="font-size: 22px" />
            企业认证被拒绝
            <a-tag :color="'red'">已拒绝</a-tag>
          </div>
          <div class="banner-desc">请修改认证信息后重新提交。</div>
        </div>
      </div>
    </a-card>

    <a-tabs v-model:active-key="activeName" :items="tabItems">
      <template #contentRender="{ item }">
        <template v-if="item.key === 'info'">
          <companyInfoDetail :companyData="companyData" @reset="$emit('reset')" />
        </template>
        <template v-else-if="item.key === 'basic'">
          <businessInfo :companyData="companyData" :disabled="true" :show-pricing="false" :show-deploy="false" @reset="$emit('reset')" />
        </template>
        <template v-else-if="item.key === 'pricing'">
          <pricingBusinessInfo :companyData="companyData" :disabled="true" />
        </template>
        <template v-else-if="item.key === 'deploy'">
          <deployBusinessInfo :companyData="companyData" :disabled="true" />
        </template>
      </template>
    </a-tabs>
  </hmContainer>
</template>

<script setup>
import { formatDate } from '@/utils'
import { CheckCircleOutlined, WarningOutlined, CloseCircleOutlined } from '@antdv-next/icons'
import companyInfoDetail from './companyInfoDetail.vue'
import businessInfo from '../../subCompany/components/businessInfo.vue'
import pricingBusinessInfo from '../../subCompany/components/pricingBusinessInfo.vue'
import deployBusinessInfo from '../../subCompany/components/deployBusinessInfo.vue'

defineProps(['companyData'])
defineEmits(['reset'])

const activeName = ref('info')
const tabItems = [
  { key: 'info', label: '企业信息' },
  { key: 'basic', label: '基础商务' },
  { key: 'pricing', label: '底价与抽佣' },
  { key: 'deploy', label: '私有化部署' },
]
</script>

<style scoped>
.status-banner {
  padding: 16px 24px;
  border-radius: 8px;
  color: #fff;
}
.status-success {
  background: #2db87a;
}
.status-pending {
  background: #e6a23c;
}
.status-rejected {
  background: #f56c6c;
}
.banner-title {
  font-size: 16px;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 8px;
  color: #fff;
}
.banner-desc {
  font-size: 13px;
  color: rgba(255, 255, 255, 0.85);
  margin-top: 6px;
}
.certified-tag {
  background: rgba(255, 255, 255, 0.25);
  border: 1px solid rgba(255, 255, 255, 0.4);
  color: #fff;
}
.time-tag {
  margin-top: 8px;
  background: rgba(255, 255, 255, 0.2);
  border: 1px solid rgba(255, 255, 255, 0.35);
  color: #fff;
}
</style>

<template>
  <hmContainer>
    <a-card hoverable>
      <div class="status-banner">
        <div>
          <div class="banner-title">
            完成企业认证，解锁平台全部权益！
            <a-tag class="uncertified-tag">未认证</a-tag>
          </div>
          <div class="banner-desc">认证后可享受平台采购折扣、套餐优惠、流量优惠、专属客服等服务</div>
        </div>
        <a-button class="cert-btn" @click="router.push('/authentication')">
          <template #icon><SafetyCertificateOutlined /></template>立即认证
        </a-button>
      </div>
    </a-card>
  </hmContainer>
</template>

<script setup>
import { SafetyCertificateOutlined } from '@antdv-next/icons'
const router = useRouter()
</script>

<style scoped>
.status-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 24px 32px;
  border-radius: 8px;
  background: #e97a2b;
  color: #fff;
}
.banner-title {
  font-size: 18px;
  font-weight: 600;
  color: #fff;
  display: flex;
  align-items: center;
  gap: 8px;
}
.uncertified-tag {
  background: transparent;
  border-color: #fff;
  color: #fff;
}
.banner-desc {
  font-size: 13px;
  color: rgba(255, 255, 255, 0.85);
  margin-top: 8px;
}
.cert-btn {
  background: #fff;
  color: #e97a2b;
  border: none;
  font-weight: 500;
}
.cert-btn:hover {
  background: rgba(255, 255, 255, 0.9);
  color: #d06a1f;
}
</style>

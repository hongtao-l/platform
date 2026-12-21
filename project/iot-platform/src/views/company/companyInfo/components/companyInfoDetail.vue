<template>
  <div class="detail-wrapper">
    <a-card hoverable>
      <companyContact :companyData="companyData" @reset="$emit('reset')" />
    </a-card>

    <a-card hoverable class="mt-12">
      <div class="section-header">
        <span class="section-title">资质证明</span>
      </div>
      <div class="license-section">
        <div class="license-preview" v-if="companyData.licenseAttachment">
          <a-image
            :src="companyData.licenseAttachment"
            :preview="{
              src: companyData.licenseAttachment,
              mask: false,
            }"
            class="license-img"
          />
          <div class="license-label">营业执照</div>
        </div>
        <span class="license-tip">营业执照信息已通过审核，如需更换请联系平台客服进行更新审核。</span>
      </div>
    </a-card>

    <a-card hoverable class="mt-12">
      <companyDescription :companyData="companyData" @reset="$emit('reset')" />
    </a-card>
  </div>
</template>

<script setup>
import companyContact from './companyContact.vue'
import companyDescription from './companyDescription.vue'

defineProps(['companyData'])
defineEmits(['reset'])
</script>

<style scoped>
.section-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}
.section-title {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}
.license-section {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 24px;
}
.license-preview {
  flex-shrink: 0;
  width: 100%;
  text-align: center;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  padding: 12px;
  background: #fff;
}
.license-img {
  width: 100px;
  height: 100px;
  border-radius: 6px;
  cursor: pointer;
  /* a-image 内层 .ant-image-img 默认 width:100%，需限制实际尺寸防止撑爆 */
  :deep(img) {
    width: 100px;
    height: 100px;
    object-fit: cover;
  }
}
.license-label {
  font-size: 13px;
  color: #606266;
  margin-top: 8px;
}
.license-tip {
  font-size: 13px;
  color: #909399;
  line-height: 1.6;
}
</style>

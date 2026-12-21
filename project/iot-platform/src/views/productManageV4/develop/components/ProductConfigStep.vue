<template>
  <a-spin :spinning="loading">
    <div class="product-config-step">
      <div v-if="inheritedFromCategoryName" class="inherit-bar">
        <a-alert
          type="info"
          show-icon
          :title="`当前已继承类目「${inheritedFromCategoryName}」的配置；修改并保存后会重新生成本产品的独立配置。`"
        />
      </div>
      <div v-else-if="ownConfig" class="inherit-bar">
        <a-alert type="success" show-icon title="当前使用本产品的独立配置" />
      </div>

      <ProductConfigEditor :config="config" />
    </div>
  </a-spin>
</template>

<script setup>
import ProductConfigEditor from '@/views/thingModelV4/category/components/ProductConfigEditor.vue'

defineProps({
  config: { type: Object, required: true },
  loading: { type: Boolean, default: false },
  ownConfig: { type: Boolean, default: false },
  inheritedFromCategoryName: { type: String, default: '' }
})
</script>

<style scoped>
.inherit-bar {
  margin-bottom: 12px;
}
</style>

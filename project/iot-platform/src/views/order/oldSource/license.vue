<template>
  <hmContainer>
    <a-card variant="borderless">
      <a-tabs v-model:active-key="activeName" :items="tabItems">
        <template #contentRender="{ item }">
          <template v-if="item.key === 'list'">
            <a-alert
              type="info"
              :closable="false"
              style="margin-bottom: 20px;"
            >
              <template #description>
                以下订单来源：其他企业授权给你（对你可见的订单）
              </template>
            </a-alert>
            <AuthViewOrder />
          </template>

          <template v-else-if="item.key === 'product'">
            <a-alert
              type="info"
              :closable="false"
              style="margin-bottom: 20px;"
            >
              <template #description>
                以下订单将开放给其他企业（你的App订单授权给其他企业查看）
              </template>
            </a-alert>
            <ExternalOrder />
          </template>
        </template>
      </a-tabs>
    </a-card>
  </hmContainer>
</template>

<script setup>
import { ref } from 'vue'
import AuthViewOrder from './authorization-vue3/orderComp/authViewOrder.vue'
import ExternalOrder from './authorization-vue3/orderComp/externalOrder.vue'

// 定义组件名称
defineOptions({
  name: 'LicenseOrder'
})

// 响应式数据
const activeName = ref('list')
const tabItems = [
  { key: 'list', label: '被授权查看' },
  { key: 'product', label: '对外授权订单' },
]
</script>

<style scoped>
/* 使用项目统一的hmContainer布局,无需额外样式 */
</style>

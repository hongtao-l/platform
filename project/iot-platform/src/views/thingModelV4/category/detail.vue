<template>
  <hmContainer>
    <PageBackBar
      title="类目配置详情"
      :subtitle="detail.categoryName || ''"
      back-text="返回类目"
      back-to="/thing-model-v4/category"
    />

    <a-card variant="borderless">
      <a-tabs v-model:active-key="activeTab" :items="tabItems">
        <template #contentRender="{ item }">
          <CapabilityTab
            v-if="item.key === 'capability'"
            :category-id="categoryId"
            @changed="loadDetail"
          />
          <AppConfigTab
            v-else-if="item.key === 'app'"
            :category-id="categoryId"
            @changed="loadDetail"
          />
          <ProductConfigTab
            v-else-if="item.key === 'product'"
            :category-id="categoryId"
            @changed="loadDetail"
          />
          <ServiceTab
            v-else-if="item.key === 'service'"
            :category-id="categoryId"
            @changed="loadDetail"
          />
        </template>
      </a-tabs>
    </a-card>
  </hmContainer>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { App } from 'antdv-next'
import { useRoute } from 'vue-router'
import { v4CategoryDetail } from '@/api/thingModelV4'
import PageBackBar from '../components/PageBackBar.vue'
import CapabilityTab from './components/CapabilityTab.vue'
import AppConfigTab from './components/AppConfigTab.vue'
import ProductConfigTab from './components/ProductConfigTab.vue'
import ServiceTab from './components/ServiceTab.vue'

const { message } = App.useApp()
const route = useRoute()

const categoryId = computed(() => Number(route.params.id) || 0)
const detail = ref({})
const activeTab = ref(normalizeTab(route.query.tab))

const tabItems = computed(() => [
  { key: 'capability', label: `能力项 ${detail.value.capabilityCount || 0}` },
  { key: 'app', label: `个性能力项 ${detail.value.appConfigCount || 0}` },
  { key: 'product', label: `产品配置项 ${detail.value.productConfigCount || 0}` },
  { key: 'service', label: `服务项 ${detail.value.serviceCount || 0}` }
])

onMounted(async () => {
  if (!categoryId.value) {
    message.warning('缺少类目ID')
    return
  }
  await loadDetail()
})

function normalizeTab(tab) {
  return ['capability', 'app', 'product', 'service'].includes(tab) ? tab : 'capability'
}

async function loadDetail() {
  const res = await v4CategoryDetail({ categoryId: categoryId.value })
  if (res?.code !== 0) return
  detail.value = res.data || {}
}
</script>

<script setup>
import { ref, computed } from 'vue'
import AppShare from './appShare.vue'
import AutoShare from './autoShare.vue'

// 需求约定的默认企业（与 PlatformCompanyStatsSelect 保持一致）
const DEFAULT_COMPANY_ID = 'DrS1623205604012'

const activeTab = ref('appShare')
const tabItems = [
  { key: 'appShare', label: 'App分润' },
  { key: 'autoShare', label: '自动分润配置' },
]

// ── 页面级企业作用域：三个位置（App分润 / 产品分润配置 / 企业分润配置）共享 ──
const scopeCompanyId = ref('')
const companyStatsList = ref([])
let defaultApplied = false

const appCompanyName = computed(() => {
  const found = companyStatsList.value.find(item => item.companyId === scopeCompanyId.value)
  return found?.companyName || ''
})

// 任一子页面的企业下拉加载完成后回调：缓存企业名称，并只在首次应用默认企业
function handleCompanyLoaded(list) {
  if (Array.isArray(list) && list.length) companyStatsList.value = list
  if (defaultApplied) return
  defaultApplied = true
  if (!scopeCompanyId.value && Array.isArray(list) && list.some(item => item.companyId === DEFAULT_COMPANY_ID)) {
    scopeCompanyId.value = DEFAULT_COMPANY_ID
  }
}
</script>

<template>
  <hmContainer>
    <a-card variant="borderless">
      <a-tabs v-model:active-key="activeTab" :items="tabItems">
        <template #contentRender="{ item }">
          <template v-if="item.key === 'appShare'">
            <AppShare v-model:scope-company-id="scopeCompanyId" :app-company-name="appCompanyName"
              @company-loaded="handleCompanyLoaded" />
          </template>
          <template v-else-if="item.key === 'autoShare'">
            <AutoShare v-model:scope-company-id="scopeCompanyId" :app-company-name="appCompanyName"
              @company-loaded="handleCompanyLoaded" />
          </template>
        </template>
      </a-tabs>
    </a-card>
  </hmContainer>
</template>

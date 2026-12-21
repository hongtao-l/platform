<script setup>
import { ref, computed } from 'vue'
import PackageFunnelList from './components/PackageFunnelList.vue'
import StrategyList from './components/StrategyList.vue'
import FixedPositionList from './components/FixedPositionList.vue'
import SceneTemplateList from './components/SceneTemplateList.vue'
import CopyLibraryList from './components/CopyLibraryList.vue'

// 顶层 Tab：弹窗类型 / 固定类型
const activeType = ref('popup')
// 弹窗类型下子 Tab：推荐位套餐漏斗 / 推荐位策略
const activePopupTab = ref('slot')

const typeItems = computed(() => [
  { key: 'popup', label: '弹窗类型' },
  { key: 'fixed', label: '固定类型' },
])

const popupTabItems = computed(() => [
  { key: 'slot', label: '推荐位套餐漏斗' },
  { key: 'strategy', label: '推荐位策略' },
  { key: 'scene', label: '场景模版' },
  { key: 'copy', label: '文案库' },
])
</script>

<template>
  <hmContainer :padding="false">
    <a-card class="recommend-card" variant="borderless">
      <a-tabs v-model:active-key="activeType" :items="typeItems" />

      <div class="tab-body">
        <!-- 弹窗类型：原推荐位两个子 Tab -->
        <div v-show="activeType === 'popup'" class="popup-body">
          <a-tabs v-model:active-key="activePopupTab" :items="popupTabItems" />
          <div class="popup-content">
            <PackageFunnelList v-show="activePopupTab === 'slot'" />
            <StrategyList v-show="activePopupTab === 'strategy'" @switch-tab="(tab) => activePopupTab = tab" />
            <SceneTemplateList v-show="activePopupTab === 'scene'" />
            <CopyLibraryList v-show="activePopupTab === 'copy'" />
          </div>
        </div>

        <!-- 固定类型 -->
        <FixedPositionList v-show="activeType === 'fixed'" />
      </div>
    </a-card>
  </hmContainer>
</template>

<style scoped>
.recommend-card {
  margin: 20px;
  height: calc(100% - 40px);
  display: flex;
  flex-direction: column;
}

:deep(.recommend-card > .ant-card-body) {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  padding-bottom: 0;
}

:deep(.recommend-card .ant-tabs-content) {
  display: none;
}

.tab-body {
  flex: 1;
  overflow: hidden;
  display: flex;
  margin-top: 16px;
}
.popup-body {
  flex: 1;
  min-width: 0;
  display: flex;
}

.popup-content {
  flex: 1;
  overflow: hidden;
  display: flex;
  margin-top: 16px;
}
</style>

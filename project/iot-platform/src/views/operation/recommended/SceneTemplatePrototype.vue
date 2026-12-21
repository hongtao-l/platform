<script setup>
/**
 * 推荐位运营 —— 交互原型入口（免登录、纯本地 mock）
 *
 * Tab 结构与真实页面 index.vue 完全一致：
 *   推荐位套餐漏斗 / 推荐位策略 / 场景模版 / 文案库
 * 每个 Tab 都复用真实组件，只通过 prototypeOnly 开关把接口数据换成本地 mock，
 * 因此"新增 / 编辑 / 关联 / 删除"的交互与线上一致。
 */
import { ref } from 'vue'
import FunnelConfigPrototype from './components/FunnelConfigPrototype.vue'
import StrategyList from './components/StrategyList.vue'
import SceneTemplateList from './components/SceneTemplateList.vue'
import CopyLibraryList from './components/CopyLibraryList.vue'

const activeTab = ref('slot')

const tabItems = [
  { key: 'slot', label: '推荐位套餐漏斗' },
  { key: 'strategy', label: '推荐位策略' },
  { key: 'scene', label: '场景模版' },
  { key: 'copy', label: '文案库' }
]
</script>

<template>
  <a-app>
    <div class="proto-page">
      <div class="proto-head">
        <div class="proto-title">推荐位运营</div>
        <div class="proto-sub">原型预览 · 免登录 · 数据为本地模拟</div>
      </div>

      <div class="proto-card">
        <a-tabs v-model:active-key="activeTab" :items="tabItems" class="proto-tabs" />

        <div class="proto-body">
          <FunnelConfigPrototype v-show="activeTab === 'slot'" />
          <!-- 与真实页面同一个策略列表 + 同一套 3 步抽屉，只是数据走 mock -->
          <StrategyList
            v-show="activeTab === 'strategy'"
            prototype-only
            @switch-tab="(tab) => (activeTab = tab)"
          />
          <SceneTemplateList v-show="activeTab === 'scene'" prototype-only />
          <CopyLibraryList v-show="activeTab === 'copy'" prototype-only />
        </div>
      </div>
    </div>
  </a-app>
</template>

<style scoped>
.proto-page {
  min-height: 100vh;
  padding: 16px;
  box-sizing: border-box;
  background: #f5f6f8;
}

.proto-head {
  display: flex;
  align-items: baseline;
  gap: 10px;
  margin-bottom: 12px;
}

.proto-title {
  font-size: 17px;
  font-weight: 600;
  color: #2b2933;
}

.proto-sub {
  font-size: 12px;
  color: #8b8794;
}

.proto-card {
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 1px 2px rgba(20, 18, 30, 0.04), 0 8px 24px rgba(20, 18, 30, 0.05);
  overflow: hidden;
}

.proto-tabs {
  padding: 0 16px;
}

.proto-body {
  height: calc(100vh - 210px);
  min-height: 560px;
  padding: 16px;
  box-sizing: border-box;
  overflow: auto;
}
</style>

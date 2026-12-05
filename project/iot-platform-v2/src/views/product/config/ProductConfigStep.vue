<template>
  <div class="pcs">
    <!-- 左侧二级导航 -->
    <aside class="pcs-nav">
      <button
        v-for="t in TABS"
        :key="t.key"
        class="pcs-nav-item"
        :class="{ active: active === t.key }"
        @click="active = t.key"
      >
        <span class="pcs-nav-label">{{ t.label }}</span>
        <span class="pcs-nav-desc">{{ t.desc }}</span>
      </button>
    </aside>

    <!-- 右侧内容区 -->
    <div class="pcs-content">
      <NetworkConfig v-show="active === 'network'" :model="model.network" />
      <InstallGuide v-show="active === 'guide'" :model="model.installGuide" />
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import NetworkConfig from './NetworkConfig.vue'
import InstallGuide from './InstallGuide.vue'

const TABS = [
  { key: 'network', label: '配网信息', desc: '联网方式、配网方式与配网步骤' },
  { key: 'guide', label: '安装指引', desc: '引导用户完成安装与激活' }
]

const active = ref('network')

const model = reactive({
  network: {
    netTypes: ['wifi'],
    supportDualBand: 'no',
    byNet: {},
    steps: []          // 配网步骤全局一套，所有通讯方式共用
  },
  installGuide: { steps: [] },
  homeCard: { template: 'standard' }
})

</script>

<style lang="scss" scoped>
.pcs {
  display: flex;
  gap: 16px;
  align-items: flex-start;
}

/* ---------- 左侧导航 ---------- */
.pcs-nav {
  width: 200px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.pcs-nav-item {
  position: relative;
  display: block;
  width: 100%;
  padding: 12px 14px;
  text-align: left;
  background: #fff;
  border: 1px solid var(--border-lighter, #e4e7ed);
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.15s;

  &:hover {
    border-color: var(--sky-400, #38bdf8);
  }

  &.active {
    background: #eaf3ff;
    border-color: #bcdcff;

    &::before {
      content: '';
      position: absolute;
      left: 0;
      top: 10px;
      bottom: 10px;
      width: 3px;
      border-radius: 0 3px 3px 0;
      background: var(--sky-500, #0ea5e9);
    }
  }
}

.pcs-nav-label {
  display: block;
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
}

.pcs-nav-item.active .pcs-nav-label {
  color: var(--sky-700, #0369a1);
}

.pcs-nav-desc {
  display: block;
  margin-top: 3px;
  font-size: 11px;
  line-height: 1.5;
  color: var(--text-placeholder);
}

/* ---------- 右侧内容 ---------- */
.pcs-content {
  flex: 1;
  min-width: 0;
}

</style>

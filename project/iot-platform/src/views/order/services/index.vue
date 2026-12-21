<script setup>
import OrderTab from './OrderTab.vue'
import { ORDER_TAB_VAS, visibleTabs } from './tabMeta.js'
import { useAppStore } from '@/stores/app.js'

const appStore = useAppStore()

// 当前账号可见的 tab：
// - 企业账号：App订单 + 分成订单（仅分入本企业，收益视角）；
// - 平台管理员：App订单 + 企业分成订单（全平台，可按分成上级/下级筛选）。
// 判定见 tabMeta.visibleTabs。
const tabs = computed(() => visibleTabs(appStore.isPlatform))

// 当前 tab：默认落在「App订单」（key=vas，原「增值服务订单」）——各 tab 的可见范围由后端按接口决定，
// 前端只负责选择请求哪一组接口（见 tabMeta.js / tabsApi.js 的 ORDER_TAB_API）。
// ⚠️ 初值恒为 ORDER_TAB_VAS，而 visibleTabs 在任何入参下都包含它 → 不存在「唯一 tab 被隐藏导致空白」。
const activeTab = ref(ORDER_TAB_VAS)
</script>

<template>
    <hmContainer>
        <a-tabs v-model:activeKey="activeTab">
            <a-tab-pane v-for="tab in tabs" :key="tab.key" :tab="tab.label" />
        </a-tabs>

        <!--
            各 tab 内容独立挂载（v-if 而非 v-show）：
            - 两 tab 的筛选条件 / 分页 / 统计 / 列配置互不复用，销毁重建即天然隔离，无需跨 tab 同步状态；
            - v-show 会让两份宽表同时留在 DOM 中参与布局与横向滚动计算，且隐藏一侧的列配置 watch 仍在后台写库。
            取舍：切走再切回时筛选条件重置。详见页面设计文档 §4.2。

            ⚠️ 内容**也在可见 tab 列表里遍历**（而不是为每个 tab 各写一条写死 key 的 v-else-if 分支）：
            这样「tab 不可见」与「内容不可渲染」是同一处判断 —— 被隐藏的 tab 即使 activeTab 被外部污染
            也**结构上不可能**渲染出内容（页面设计 §12.3 / RULE-016）。
        -->
        <template v-for="tab in tabs" :key="tab.key">
            <OrderTab v-if="activeTab === tab.key" :mode="tab.key" />
        </template>
    </hmContainer>
</template>

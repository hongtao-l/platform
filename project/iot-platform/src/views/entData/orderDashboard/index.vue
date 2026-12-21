<template>
  <hmContainer>
    <!-- 提示条：独立一行 -->
    <a-alert type="warning" show-icon class="mb-16"
      title="本看板展示贵司 App 增值服务订单的经营情况，涵盖订单量、营收、退款、首复购、畅销套餐及客户价值等；统计范围为本企业名下 App 产生的订单（不含赠送套餐）。" />

    <!-- ① 核心指标（全量累计，占满整行） -->
    <OverviewCards class="mb-16" />

    <!-- ② 订单量趋势 + ③ 首复购 / ④ 营收趋势 + ⑤ 畅销套餐 / ⑥⑦ 双排名 -->
    <!-- 使用 CSS Grid：每行两卡强制等高（grid-auto-rows 拉伸），卡片内部弹性填满，杜绝高度错位 -->
    <div class="dashboard-grid mb-16">
      <OrderTrendChart />
      <FirstRepeatPanel />
    </div>
    <div class="dashboard-grid mb-16">
      <RevenueTrendChart />
      <HotPackageTable />
    </div>
    <div class="dashboard-grid">
      <RankTable type="customer" />
      <RankTable type="product" />
    </div>
  </hmContainer>
</template>

<script setup>
// 页面为纯布局容器：各区域数据请求/loading/错误提示均已下沉到子组件内部自治（高内聚），
// 两张趋势图共享的「时间范围 + 趋势数据」由 useTrendRange 模块级单例承载，组件间直接联动，无需父级中转。
// 布局：三组 2 列 CSS Grid，配合组件内部 h-full/flex 使同行卡片严格等高。
import hmContainer from '@/layouts/hmContainer.vue'
import OverviewCards from './components/OverviewCards.vue'
import OrderTrendChart from './components/OrderTrendChart.vue'
import RevenueTrendChart from './components/RevenueTrendChart.vue'
import FirstRepeatPanel from './components/FirstRepeatPanel.vue'
import HotPackageTable from './components/HotPackageTable.vue'
import RankTable from './components/RankTable.vue'
</script>

<style scoped>
/* 三组 2 列等高 Grid：items 默认 stretch，卡片根节点(dash-card)撑满网格单元 */
.dashboard-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}
</style>

<!-- 共享卡样式（非 scoped）：随组件作用域一起打包。
     等高原理：Grid 单元内卡片 height:100%，body 纵向 flex；
     a-spin 纵向伸展，内容区(min-height 兜底 + flex:1)铺满剩余高度 —— 卡片高度只随 Grid 行决定，不随内部数据量变化 -->
<style>
.dash-card {
  height: 100%;
  display: flex;
  flex-direction: column;
}
.dash-card .ant-card-body {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
}
.dash-card .dash-spin {
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
}
.dash-card .dash-spin > .ant-spin-container {
  width: 100%;
  position: relative;
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
  flex-direction: column;
}
/* 表格卡：wrapper 随内容区 flex 拉伸（与同行图卡等高），表格内容保持自然高度顶对齐，多余空间留白不撑破卡片 */
.dash-table-wrap > .ant-table-wrapper {
  flex: 1 1 auto;
  min-height: 0;
}
</style>

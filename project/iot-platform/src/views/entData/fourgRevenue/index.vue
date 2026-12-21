<script setup>
import MetricsCards from './components/MetricsCards.vue'
import OrderTrendChart from './components/OrderTrendChart.vue'
import RevenueTrendChart from './components/RevenueTrendChart.vue'
import FirstRechargePanel from './components/FirstRechargePanel.vue'
import TopPackageTable from './components/TopPackageTable.vue'
import RankTable from './components/RankTable.vue'
import { getFourGMerchantRank, getFourGPackageRank } from '@/api/data/fourgRevenue'

// 每张卡片完全自治：各自 loading/数据/失败态/筛选状态，互不影响互不联动。
// 下拉控件（时间范围/剔除退款等）由各卡片内部自持，切换仅触发本卡重新请求。
</script>

<template>
  <hm-container>
    <div class="frg-header">
      <a-typography-title :level="4" class="frg-title">4G流量收益</a-typography-title>
      <a-alert type="warning" show-icon class="frg-alert" message="本看板展示贵司导入流量卡产生的 4G 流量订单经营情况，涵盖订单量、营收、退款、首充复充、套餐畅销及卡商排名等，统计范围为本企业导入的流量卡。" />
    </div>

    <!-- ① 核心指标 -->
    <MetricsCards />

    <!-- ② 订单量趋势（左）+ 首充复充（右） -->
    <a-row :gutter="16" class="frg-row">
      <a-col :xs="24" :lg="12">
        <OrderTrendChart />
      </a-col>
      <a-col :xs="24" :lg="12">
        <FirstRechargePanel />
      </a-col>
    </a-row>

    <!-- ③ 营收趋势（左）+ 套餐畅销（右） -->
    <a-row :gutter="16" class="frg-row">
      <a-col :xs="24" :lg="12">
        <RevenueTrendChart />
      </a-col>
      <a-col :xs="24" :lg="12">
        <TopPackageTable />
      </a-col>
    </a-row>

    <!-- ④ 卡商排名（左）+ 流量套餐排名（右） -->
    <a-row :gutter="16" class="frg-row">
      <a-col :xs="24" :lg="12">
        <RankTable title="卡商排名" name-col-title="卡商" fallback-name="未识别卡商"
          :fetch-fn="getFourGMerchantRank" name-key="merchantName" />
      </a-col>
      <a-col :xs="24" :lg="12">
        <RankTable title="流量套餐排名" name-col-title="套餐" fallback-name="未知套餐"
          :fetch-fn="getFourGPackageRank" name-key="packageName" id-key="packageId" />
      </a-col>
    </a-row>
  </hm-container>
</template>

<style scoped>
.frg-row {
  margin-top: 16px;
}
.frg-header {
  margin-bottom: 4px;
}
.frg-title {
  margin: 0 0 8px !important;
}
.frg-alert {
  margin-bottom: 4px;
}
</style>

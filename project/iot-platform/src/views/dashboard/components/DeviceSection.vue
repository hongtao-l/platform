<script setup>
import { WarningFilled } from '@antdv-next/icons'
import DeviceOnlineTrend from './DeviceOnlineTrend.vue'

const props = defineProps({
  data: { type: Object, required: true }
})

function fmtInt(val) {
  if (val == null) return 0
  return val.toLocaleString()
}

function fmtPercent(val) {
  if (val == null) return '0.0'
  return val.toFixed(1)
}
</script>

<template>
  <div class="section">
    <h2 class="section-title">设备统计</h2>

    <a-row :gutter="16" class="stat-row">
      <a-col :xs="12" :sm="8" :md="4">
        <a-card hoverable class="device-card">
          <p class="device-label">
            License总数
            <a-tooltip title="企业授权码的总数，即所有License汇总" placement="top">
              <WarningFilled class="device-tip-icon" />
            </a-tooltip>
          </p>
          <p class="device-value">{{ fmtInt(data.licenseTotal) }}</p>
        </a-card>
      </a-col>
      <a-col :xs="12" :sm="8" :md="4">
        <a-card hoverable class="device-card">
          <p class="device-label">
            生产数量
            <a-tooltip title="使用平台产测工具，License烧录到设备中 + 非平台产测的License（因为未上报烧录状态，所以工单按已生产统计）" placement="top">
              <WarningFilled class="device-tip-icon" />
            </a-tooltip>
          </p>
          <p class="device-value">{{ fmtInt(data.producedCount) }}</p>
        </a-card>
      </a-col>
      <a-col :xs="12" :sm="8" :md="4">
        <a-card hoverable class="device-card">
          <p class="device-label">
            激活数量
            <a-tooltip title="设备首次联网即视为激活，激活率=激活数量/生产数量×100%" placement="top">
              <WarningFilled class="device-tip-icon" />
            </a-tooltip>
          </p>
          <p class="device-value">{{ fmtInt(data.activeCount) }}</p>
          <p class="device-rate">激活率 {{ fmtPercent(data.activationRate) }}%</p>
        </a-card>
      </a-col>
      <a-col :xs="12" :sm="8" :md="4">
        <a-card hoverable class="device-card">
          <p class="device-label">绑定数量</p>
          <p class="device-value">{{ fmtInt(data.bindCount) }}</p>
          <p class="device-rate">绑定率 {{ fmtPercent(data.bindRate) }}%</p>
        </a-card>
      </a-col>
      <a-col :xs="12" :sm="8" :md="4">
        <a-card hoverable class="device-card">
          <p class="device-label">在线数量</p>
          <p class="device-value">{{ fmtInt(data.onlineCount) }}</p>
          <p class="device-rate">留存率 {{ fmtPercent(data.retentionRate) }}%</p>
        </a-card>
      </a-col>
    </a-row>

    <div class="trend-row">
      <DeviceOnlineTrend :data="data.onlineTrend7Days" />
    </div>
  </div>
</template>

<style scoped>
.section { margin-bottom: 24px; }
.section-title {
  font-size: 18px; font-weight: 600; color: #303133;
  margin: 0 0 16px 0; padding-left: 12px; border-left: 4px solid #E6A23C;
}
.stat-row { margin-bottom: 16px; }
.device-card { margin-bottom: 12px; }
.device-label {
  font-size: 13px; color: #909399; margin: 0 0 6px 0;
  display: flex; align-items: center; gap: 4px;
}
.device-tip-icon {
  font-size: 14px; color: #E6A23C; cursor: pointer;
}
.device-value { font-size: 22px; font-weight: 700; color: #303133; margin: 0; }
.device-rate { font-size: 12px; color: #67C23A; margin-top: 4px; }
.trend-row { margin-top: 16px; }
</style>
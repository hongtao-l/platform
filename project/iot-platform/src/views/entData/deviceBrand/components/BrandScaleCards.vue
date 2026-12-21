<script setup>
import { computed } from 'vue'

const props = defineProps({
  data: { type: Object, default: null },
  loading: { type: Boolean, default: false },
  // 空态文案由父组件按角色传入（企业端不得出现「屏蔽」字样，静默原则）
  emptyText: { type: String, default: '暂无数据' },
})

// 千分位；空值统一显示 -
const formatNum = (v) => (v === '' || v == null ? '-' : Number(v).toLocaleString('en-US'))
// 在线率（后端下发 0~1）→ 百分比展示
const formatRate = (v) => `${((Number(v) || 0) * 100).toFixed(1)}%`
const ratePercent = (v) => Number(((Number(v) || 0) * 100).toFixed(1))

const onlineTip = '数据来源数仓，按日更新（T+1），为数据截止日统计时点的在线设备数，非实时'

// 在线率可视条配色：0 值为灰（避免满屏红色），有值按高低取色
const rateStroke = (v) => {
  const p = ratePercent(v)
  if (p <= 0) return '#d9d9d9'
  if (p >= 80) return '#52c41a'
  if (p >= 50) return '#1677ff'
  return '#fa8c16'
}

const brands = computed(() => props.data?.brands || [])
const hasData = computed(() => brands.value.length > 0)

// 被屏蔽的版本数：**仅平台端选定具体企业时** >0（企业端后端不下发任何屏蔽元信息 → 恒为 0）
const maskedTotalCount = computed(() => props.data?.maskedVersionCount || 0)
</script>

<template>
  <a-card variant="borderless" class="scale-card">
    <template #title>
      <div class="block-header">
        <span class="block-title">品牌设备规模</span>
        <span v-if="data?.dataDate" class="block-sub">数据更新 {{ data.dataDate }}</span>
      </div>
    </template>

    <a-spin :spinning="loading">
      <a-empty v-if="!hasData" :description="emptyText" />

      <div v-else class="card-wrap">
        <!-- 合计卡 -->
        <div class="brand-card total-card">
          <div class="brand-name">合计</div>
          <div class="metrics">
            <div class="metric">
              <div class="metric-label">累计绑定（台）</div>
              <div class="metric-value">{{ formatNum(data.totalBindCount) }}</div>
            </div>
            <div class="metric">
              <div class="metric-label">
                在线设备（台）
                <a-tooltip :title="onlineTip">
                  <span class="tip-dot">?</span>
                </a-tooltip>
              </div>
              <div class="metric-value">{{ formatNum(data.totalOnlineCount) }}</div>
            </div>
            <div class="metric">
              <div class="metric-label">在线率</div>
              <div class="metric-value">{{ formatRate(data.totalOnlineRate) }}</div>
            </div>
          </div>
          <a-progress :percent="ratePercent(data.totalOnlineRate)" :show-info="false" :stroke-color="rateStroke(data.totalOnlineRate)"
            size="small" />
          <div class="brand-foot">
            共 {{ data.brandCount ?? 0 }} 个品牌 / {{ data.versionCount ?? 0 }} 个版本
          </div>
          <!-- 被屏蔽部分**不计入合计**（仅平台端选定具体企业时出现；企业端后端不下发该字段） -->
          <!-- 「（N 台）」包 nowrap：否则窄卡里会把「19」与「台）」拆成两行（难看且费解） -->
          <div v-if="maskedTotalCount > 0" class="brand-foot excluded">
            已剔除 {{ maskedTotalCount }} 个被屏蔽的 App-系统-区域<span class="nowrap">（{{ formatNum(data.maskedDeviceCount) }} 台）</span>
          </div>
        </div>

        <!-- 各品牌卡（被屏蔽的 App **保留卡片**，便于核对被屏蔽的是哪个 App、原数据量多少） -->
        <div v-for="b in brands" :key="b.appName" class="brand-card" :class="{ 'is-masked-all': b.maskedAll }">
          <span v-if="b.maskedAll" class="masked-badge">已屏蔽</span>
          <div class="brand-name" :class="{ dim: b.maskedVersionCount > 0 }">{{ b.appName }}</div>
          <!-- 指标区随「有被屏蔽版本」一起置灰（与品牌名、版本行同一语义：该卡数字含被屏蔽部分、不计入合计） -->
          <div class="metrics" :class="{ dim: b.maskedVersionCount > 0 }">
            <div class="metric">
              <div class="metric-label">累计绑定（台）</div>
              <div class="metric-value">{{ formatNum(b.bindCount) }}</div>
            </div>
            <div class="metric">
              <div class="metric-label">
                在线设备（台）
                <a-tooltip :title="onlineTip">
                  <span class="tip-dot">?</span>
                </a-tooltip>
              </div>
              <div class="metric-value">{{ formatNum(b.onlineCount) }}</div>
            </div>
            <div class="metric">
              <div class="metric-label">在线率</div>
              <div class="metric-value">{{ formatRate(b.onlineRate) }}</div>
            </div>
          </div>
          <a-progress :percent="ratePercent(b.onlineRate)" :show-info="false" :stroke-color="rateStroke(b.onlineRate)"
            size="small" />

          <!-- 版本明细 -->
          <div class="version-list">
            <div class="version-head">
              <span class="col-version">版本</span>
              <span class="col-num">累计绑定</span>
              <span class="col-num">在线设备</span>
            </div>
            <div v-for="v in b.versions" :key="v.appId" class="version-row" :class="{ dim: v.masked }">
              <!-- 被屏蔽版本：置灰 + 行内红色「已屏蔽」标签（**追加在版本名之后**，
                   否则标签会挤占版本名列的左侧空间、各行的版本名起点参差）；数字照常展示（便于核对原数据量） -->
              <a-tooltip :title="v.versionName">
                <span class="col-version version-name">
                  <span class="vname">{{ v.versionName }}</span>
                  <span v-if="v.masked" class="masked-tag">已屏蔽</span>
                </span>
              </a-tooltip>
              <span class="col-num">{{ formatNum(v.bindCount) }}</span>
              <span class="col-num">{{ formatNum(v.onlineCount) }}</span>
            </div>
          </div>
          <div v-if="b.maskedAll" class="brand-foot masked-foot">该 App 已全部屏蔽，不计入合计</div>
          <div v-else-if="b.maskedVersionCount > 0" class="brand-foot masked-foot">
            已屏蔽 {{ b.maskedVersionCount }} 个版本，不计入合计
          </div>
        </div>
      </div>
    </a-spin>
  </a-card>
</template>

<style scoped>
.block-header {
  display: flex;
  align-items: baseline;
  gap: 12px;
}
.block-title {
  font-size: 15px;
  font-weight: 600;
  color: #303133;
}
.block-sub {
  font-size: 12px;
  color: #909399;
}
.card-wrap {
  display: flex;
  flex-wrap: wrap;
  gap: 16px;
}
.brand-card {
  position: relative;
  flex: 0 0 calc(25% - 12px);
  min-width: 240px;
  border: 1px solid #f0f0f0;
  border-radius: 8px;
  padding: 12px;
  background: #fff;
}
.total-card {
  background: #fafafa;
}
.brand-name {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 8px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.metrics {
  display: flex;
  gap: 12px;
  margin-bottom: 8px;
}
.metric {
  flex: 1;
  min-width: 0;
}
.metric-label {
  font-size: 12px;
  color: #909399;
  white-space: nowrap;
}
.metric-value {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  margin-top: 2px;
}
.tip-dot {
  display: inline-block;
  width: 14px;
  height: 14px;
  line-height: 14px;
  text-align: center;
  border-radius: 50%;
  background: #e6e6e6;
  color: #909399;
  font-size: 10px;
  cursor: help;
}
.brand-foot {
  margin-top: 6px;
  font-size: 12px;
  color: #909399;
}
/* ---- 被屏蔽（仅平台端选定企业时出现）---- */
.brand-card.is-masked-all {
  background: #fafafa;
}
.masked-badge {
  position: absolute;
  top: 8px;
  right: 10px;
  font-size: 11px;
  line-height: 18px;
  padding: 0 6px;
  border-radius: 9px;
  color: #ff4d4f;
  background: rgba(255, 77, 79, 0.1);
  border: 1px solid rgba(255, 77, 79, 0.3);
}
.masked-tag {
  flex: 0 0 auto;
  align-self: center;
  font-size: 10px;
  line-height: 14px;
  padding: 0 3px;
  border-radius: 2px;
  color: #ff4d4f;
  background: rgba(255, 77, 79, 0.1);
  border: 1px solid rgba(255, 77, 79, 0.3);
}
/* 置灰（被屏蔽）：⚠️ 必须写成「目标 class + .dim」的组合选择器。
   单独写 `.dim { color }` 时它与 `.brand-name` / `.version-row` 同优先级(0,1,0)，
   而后者在本文件中更靠后 → **会被覆盖**（品牌名因顺序恰好在前而正常，版本行则没置灰）。 */
.brand-name.dim,
.version-row.dim {
  color: #bfbfbf;
}
/* 指标区（标签 + 数值）置灰：两者各自有 color 规则(0-1-0)，故用后代选择器(0-3-0)确保生效
   —— 「有被屏蔽版本」的品牌卡，其数字含被屏蔽部分（不计入合计），与品牌名/版本行同一语义 */
.metrics.dim .metric-label,
.metrics.dim .metric-value {
  color: #bfbfbf;
}
.masked-foot {
  color: #ff4d4f;
}
.excluded {
  color: #fa8c16;
}
.version-list {
  margin-top: 10px;
  border-top: 1px dashed #f0f0f0;
  padding-top: 8px;
}
.version-head,
.version-row {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  padding: 3px 0;
}
.version-head {
  color: #909399;
}
.version-row {
  color: #606266;
}
.col-version {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
/* 版本名 + 「已屏蔽」标签同一格：版本名占满剩余宽度并省略，标签固定宽贴在名字之后 */
.version-name {
  display: flex;
  align-items: center;
  gap: 4px;
}
.vname {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
/* 数字列：3~4 位数字 + 千分位以内足够，收窄后把宽度让给版本名 */
.col-num {
  flex: 0 0 54px;
  text-align: right;
}
.nowrap {
  white-space: nowrap;
}
</style>

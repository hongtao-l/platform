<template>
  <a-card class="mb-20 saas-binding-card" variant="borderless">
    <template #title>
      <div class="card-header">
        <span class="header-bar" style="background: #eb2f96;"></span>
        绑定SaaS节点
      </div>
    </template>
    <a-skeleton :paragraph="{ rows: 3 }" active v-if="loading" />

    <template v-else-if="saasList && saasList.length > 0">
      <!-- 表头 -->
      <div class="saas-grid-header">
        <span class="col-saas">SaaSID</span>
        <span class="col-time">绑定时间</span>
      </div>
      <!-- 数据行 -->
      <div class="saas-grid-row" v-for="item in saasList" :key="item.saasId">
        <div class="col-saas">
          <template v-if="item.saasId === 'G001'">
            <span class="saas-name-main">公版SaaS</span>
          </template>
          <template v-else>
            <div>
              <span class="saas-id-mono">{{ item.saasId }}</span>
              <span class="saas-name-sub">{{ item.saasName || '-' }}</span>
            </div>
          </template>
        </div>
        <div class="col-time">
          {{ formatTime(item.bindTime) }}
        </div>
      </div>
    </template>
    <a-empty v-else description="暂无数据" />
  </a-card>
</template>

<script setup>
import dayjs from 'dayjs';

defineProps({
  loading: {
    type: Boolean,
    default: false,
  },
  saasList: {
    type: Array,
    default: () => [],
  },
});

function formatTime(str) {
  if (!str) return '-';
  return str;
}
</script>

<style scoped>
.card-header {
  display: flex;
  align-items: center;
  font-weight: 600;
  font-size: 14px;
}

.header-bar {
  display: inline-block;
  width: 4px;
  height: 16px;
  border-radius: 2px;
  margin-right: 8px;
  flex-shrink: 0;
}

.saas-binding-card {
  border-radius: 8px;
}

/* grid 布局 */
.saas-grid-header,
.saas-grid-row {
  display: grid;
  grid-template-columns: 1fr 180px;
  align-items: center;
  padding: 10px 12px;
}

.saas-grid-header {
  color: #86909c;
  font-size: 12px;
  font-weight: 500;
  border-bottom: 1px solid #f0f0f0;
}

.saas-grid-row {
  font-size: 13px;
  color: #1d2129;
  border-bottom: 1px solid #f5f5f5;
}

.saas-grid-row:last-child {
  border-bottom: none;
}

.saas-name-main {
  font-weight: 500;
}

.saas-id-mono {
  font-family: monospace;
  font-size: 12px;
  color: #1d2129;
}

.saas-name-sub {
  display: block;
  color: #999;
  font-size: 11px;
  margin-top: 1px;
}
</style>

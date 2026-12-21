<script setup>
import { CloseOutlined } from '@antdv-next/icons'
import { ref, watch, computed } from 'vue'
import { getUserSegmentBindStrategies } from '@/api/operation/userGroup.js'

const props = defineProps({
  segmentId: {
    type: Number,
    default: null,
  },
})

// 使用 defineModel 简化 v-model 处理
const visible = defineModel({ type: Boolean, default: false })

// 数据
const loading = ref(false)
const segmentInfo = ref({
  segmentName: '',
  segmentCode: '',
})
const strategyList = ref([])

// 按 APP 分组，再按推荐位分组
const groupedData = computed(() => {
  const appMap = new Map()
  for (const item of strategyList.value) {
    const appKey = item.appCode || item.appName
    if (!appMap.has(appKey)) {
      appMap.set(appKey, {
        appName: item.appName,
        appCode: item.appCode,
        slots: new Map(),
      })
    }
    const app = appMap.get(appKey)
    const slotKey = item.slotCode || item.slotName
    if (!app.slots.has(slotKey)) {
      app.slots.set(slotKey, {
        slotName: item.slotName,
        slotCode: item.slotCode,
        strategies: [],
      })
    }
    app.slots.get(slotKey).strategies.push({
      strategyName: item.strategyName,
      strategyId: item.strategyId,
      conditions: item.conditions || [],
    })
  }
  // 转为数组
  return Array.from(appMap.values()).map(app => ({
    ...app,
    slots: Array.from(app.slots.values()),
  }))
})

// 监听抽屉打开，加载数据
watch(visible, (val) => {
  if (val && props.segmentId) {
    loadBindStrategies()
  }
})

// 加载绑定策略数据
async function loadBindStrategies() {
  loading.value = true
  try {
    const res = await getUserSegmentBindStrategies(props.segmentId)
    if (res.code === 0) {
      segmentInfo.value = {
        segmentName: res.data?.segmentName || '',
        segmentCode: res.data?.segmentCode || '',
      }
      strategyList.value = res.data?.list || []
    }
  } catch (error) {
    console.error('加载绑定策略失败:', error)
  } finally {
    loading.value = false
  }
}

// 关闭抽屉
function handleClose() {
  visible.value = false
}
</script>

<template>
  <a-drawer v-model:open="visible" title="查看绑定策略" :size="800" :mask="{ closable: false }" destroy-on-hidden>
    <div class="drawer-content">
    <a-spin :spinning="loading">
      <!-- 分群信息 -->
      <div class="segment-info">
        <span class="segment-label">当前分群：</span>
        <span class="segment-name">{{ segmentInfo.segmentName }}</span>
        <span class="segment-code">（{{ segmentInfo.segmentCode }}）</span>
      </div>

      <!-- 按APP分组展示 -->
      <div v-if="groupedData.length > 0" class="app-list">
        <div v-for="app in groupedData" :key="app.appCode" class="app-card">
          <div class="app-header">
            <span class="app-name">{{ app.appName }}</span>
            <span class="app-code">{{ app.appCode }}</span>
          </div>

          <!-- 推荐位 -->
          <div v-for="slot in app.slots" :key="slot.slotCode" class="slot-section">
            <div class="slot-header">
              <span class="slot-name">{{ slot.slotName }}</span>
              <span class="slot-code">{{ slot.slotCode }}</span>
            </div>

            <!-- 策略 -->
            <div v-for="strategy in slot.strategies" :key="strategy.strategyId" class="strategy-block">
              <div class="strategy-name">
                <span class="strategy-name-label">策略名称：</span>
                <span class="strategy-name-value">{{ strategy.strategyName }}</span>
              </div>

              <!-- 条件列表 -->
              <div v-if="strategy.conditions.length > 0" class="condition-table">
                <div class="condition-header">
                  <span class="condition-col">优先级 / 分群</span>
                  <span class="funnel-col">漏斗</span>
                </div>
                <div v-for="(cond, ci) in strategy.conditions" :key="ci" class="condition-row">
                  <span class="condition-col">{{ cond.conditionName }}</span>
                  <span class="funnel-col funnel-name">{{ cond.funnelName }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 空状态 -->
      <a-empty v-else description="暂无绑定策略" />
    </a-spin>
    </div>

    <template #footer>
      <div class="flex justify-end">
        <a-button @click="handleClose"><template #icon><CloseOutlined /></template>关闭</a-button>
      </div>
    </template>
  </a-drawer>
</template>

<style scoped>
.drawer-content {
  height: 100%;
  overflow-y: auto;
}

.segment-info {
  padding-bottom: 20px;
  margin-bottom: 24px;
  border-bottom: 1px solid #e4e7ed;
}

.segment-label {
  font-size: 15px;
  color: #606266;
}

.segment-name {
  font-size: 15px;
  font-weight: 600;
  color: #303133;
}

.segment-code {
  font-size: 14px;
  color: #909399;
  margin-left: 4px;
}

.app-list {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.app-card {
  padding: 20px 24px;
  border: 1px solid #e4e7ed;
  border-radius: 6px;
  background-color: #fff;
}

.app-header {
  margin-bottom: 16px;
}

.app-name {
  font-size: 16px;
  font-weight: 700;
  color: #303133;
}

.app-code {
  font-size: 13px;
  color: #909399;
  margin-left: 10px;
}

.slot-section {
  margin-left: 12px;
  padding: 16px 20px;
  border-left: 3px solid #409eff;
  border-radius: 4px;
  background-color: #f9fafc;
  margin-bottom: 12px;
}

.slot-section:last-child {
  margin-bottom: 0;
}

.slot-header {
  margin-bottom: 12px;
}

.slot-name {
  font-size: 14px;
  font-weight: 600;
  color: #409eff;
}

.slot-code {
  font-size: 12px;
  color: #909399;
  margin-left: 8px;
}

.strategy-block {
  margin-top: 8px;
  margin-bottom: 12px;
}

.strategy-block:last-child {
  margin-bottom: 0;
}

.strategy-name {
  font-size: 14px;
  color: #606266;
  margin-bottom: 10px;
}

.strategy-name-label {
  color: #909399;
}

.strategy-name-value {
  font-weight: 600;
  color: #303133;
}

.condition-table {
  margin-left: 8px;
}

.condition-header {
  display: flex;
  padding: 8px 0;
  border-bottom: 1px solid #e4e7ed;
  font-size: 13px;
  font-weight: 600;
  color: #606266;
}

.condition-row {
  display: flex;
  padding: 10px 0;
  border-bottom: 1px solid #f0f0f0;
  font-size: 13px;
  color: #606266;
}

.condition-row:last-child {
  border-bottom: none;
}

.condition-col {
  flex: 1;
}

.funnel-col {
  flex: 1;
  text-align: center;
}

.funnel-name {
  color: #409eff;
  font-weight: 600;
}
</style>

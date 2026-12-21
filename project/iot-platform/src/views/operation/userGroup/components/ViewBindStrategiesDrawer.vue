<script setup>
import { CloseOutlined } from '@antdv-next/icons'
import { ref, watch } from 'vue'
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
  <a-drawer
    v-model:open="visible"
    title="查看绑定策略"
    :size="800"
    :mask="{ closable: false }"
    destroy-on-hidden
  >
    <div class="drawer-content">
    <a-spin :spinning="loading">
      <!-- 分群信息 -->
      <div class="segment-info">
        <span class="segment-label">当前分群：</span>
        <span class="segment-name">{{ segmentInfo.segmentName }}</span>
        <span class="segment-code">（{{ segmentInfo.segmentCode }}）</span>
      </div>

      <!-- 策略列表 -->
      <div v-if="strategyList.length > 0" class="strategy-list">
        <div
          v-for="(strategy, index) in strategyList"
          :key="index"
          class="strategy-card"
        >
          <div class="strategy-app">
            <span class="app-name">{{ strategy.appName }}</span>
            <span class="app-code">{{ strategy.appCode }}</span>
          </div>
          <div class="strategy-name">
            <span class="strategy-name-label">策略名称：</span>
            <span class="strategy-name-value">{{ strategy.strategyName }}</span>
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

.strategy-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.strategy-card {
  padding: 20px 24px;
  border: 1px solid #e4e7ed;
  border-left: 3px solid #dcdfe6;
  border-radius: 6px;
  background-color: #fff;
}

.strategy-app {
  margin-bottom: 12px;
}

.app-name {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}

.app-code {
  font-size: 13px;
  color: #909399;
  margin-left: 10px;
}

.strategy-name {
  font-size: 14px;
  color: #606266;
}

.strategy-name-label {
  color: #909399;
}

.strategy-name-value {
  font-weight: 600;
  color: #303133;
}
</style>

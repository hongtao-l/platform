<script setup>
import { ref, onMounted } from 'vue'
import { DownOutlined } from '@antdv-next/icons'
import { useAppStore } from '@/stores/app.js'
import { getAppRecommendSlots } from '@/api/operation/recommend.js'
import { MOCK_RECOMMEND_APPS } from './strategyMock.js'

const props = defineProps({
  /** 原型模式：使用本地模拟的应用 / 推荐位树，不调接口 */
  prototypeOnly: { type: Boolean, default: false }
})

const appStore = useAppStore()
const emit = defineEmits(['change'])

// 应用列表（直接使用后端数据结构）
const appList = ref([])
const loading = ref(false)

// 当前选中的推荐位 ID
const currentSlotId = ref(null)

// 折叠状态（记录已折叠的 appCode）
const collapsedApps = ref(new Set())

// 切换应用的展开/收起
function toggleApp(appCode) {
  const s = new Set(collapsedApps.value)
  if (s.has(appCode)) {
    s.delete(appCode)
  } else {
    s.add(appCode)
  }
  collapsedApps.value = s
}

// 获取应用推荐位列表
async function fetchAppRecommendSlots() {
  if (props.prototypeOnly) {
    appList.value = MOCK_RECOMMEND_APPS
    autoSelectFirstSlot()
    return
  }

  try {
    loading.value = true
    const res = await getAppRecommendSlots()
    if (res.code === 0) {
      appList.value =( res.data || []).filter(item => item.slots && item.slots.length > 0)
      autoSelectFirstSlot()
    }
  } catch (error) {
    console.error('获取应用推荐位列表失败:', error)
  } finally {
    loading.value = false
  }
}

// 如果有数据且没有选中推荐位，自动选中第一个
function autoSelectFirstSlot() {
  if (appList.value.length > 0 && !currentSlotId.value) {
    const firstApp = appList.value[0]
    if (firstApp.slots && firstApp.slots.length > 0) {
      handleSlotClick(firstApp.slots[0], firstApp.appCode)
    }
  }
}

// 推荐位点击
function handleSlotClick(slot, appCode) {
  currentSlotId.value = slot.id
  emit('change', {
    slotId: slot.id,
    slotName: slot.name,
    slotCode: slot.code,
    appCode
  })
}

// 判断推荐位是否选中
function isSlotActive(slotId) {
  return slotId === currentSlotId.value
}

// 初始化
onMounted(() => {
  fetchAppRecommendSlots()
})
</script>

<template>
  <a-spin :spinning="loading" class="recommend-slot-tree">
    <div class="tree-header">
      <span class="tree-title">应用 / 推荐位</span>
    </div>

    <div class="tree-content">
      <!-- 遍历应用列表 -->
      <div v-for="app in appList" :key="app.appCode" class="app-group">
        <!-- 应用标题（带折叠图标） -->
        <div class="app-header" :class="{ 'is-clickable': app.slots?.length > 0 }" @click="app.slots?.length > 0 && toggleApp(app.appCode)">
          <DownOutlined v-if="app.slots?.length > 0" class="expand-icon" :class="{ 'is-collapsed': collapsedApps.has(app.appCode) }" />
          <div v-else class="expand-icon-placeholder"></div>
          <div class="app-info">
            <div class="app-name">{{ app.appName }}</div>
            <div class="app-id">{{ app.appCode }}</div>
          </div>
        </div>

        <!-- 推荐位列表 -->
        <div v-show="!collapsedApps.has(app.appCode)" class="slot-list">
          <div
            v-for="slot in app.slots"
            :key="slot.id"
            class="slot-item"
            :class="{ 'is-active': isSlotActive(slot.id) }"
            @click="handleSlotClick(slot, app.appCode)"
          >
            <div class="slot-info">
              <div class="slot-name">{{ slot.name }}</div>
              <div class="slot-code">{{ slot.code }}</div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 空状态 -->
    <a-empty
      v-if="!loading && appList.length === 0"
      description="暂无应用数据"
    />
  </a-spin>
</template>

<style scoped>
.recommend-slot-tree {
  height: 100%;
  display: flex;
  flex-direction: column;
  background: #fff;
  overflow: hidden;
  border-right: 1px solid #ebeef5;
}

:deep(.ant-spin-container) {
  height: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.tree-header {
  padding: 14px 16px;
  border-bottom: 1px solid #ebeef5;
  flex-shrink: 0;
}

.tree-title {
  font-size: 14px;
  color: #303133;
  font-weight: 600;
}

.tree-content {
  flex: 1;
  overflow-y: auto;
  padding: 8px 0;
}

/* 应用分组 */
.app-group {
  margin-bottom: 0;
}

.app-group + .app-group {
  border-top: 1px solid #ebeef5;
}

/* 应用头部 */
.app-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  cursor: default;
  background: #f8f9fb;
}

.expand-icon {
  font-size: 14px;
  color: #c0c4cc;
  flex-shrink: 0;
  transition: transform 0.3s;
}

.expand-icon.is-collapsed {
  transform: rotate(-90deg);
}

.expand-icon-placeholder {
  width: 14px;
  flex-shrink: 0;
}

.app-header.is-clickable {
  cursor: pointer;
}

.app-header.is-clickable:hover {
  background: #f5f7fa;
}

.app-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.app-name {
  font-size: 13px;
  color: #303133;
  font-weight: 600;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  line-height: 1.3;
}

.app-id {
  font-size: 11px;
  color: #c0c4cc;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  line-height: 1.2;
}

/* 推荐位列表 */
.slot-list {
  display: flex;
  flex-direction: column;
}

/* 推荐位项 */
.slot-item {
  display: flex;
  align-items: center;
  padding: 7px 12px 7px 36px;
  cursor: pointer;
  transition: all 0.2s;
  position: relative;
}

.slot-item::before {
  content: '';
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 3px;
  background: transparent;
  transition: background 0.2s;
}

.slot-item:hover {
  background: #f5f7fa;
}

.slot-item.is-active {
  background: #ecf5ff;
}

.slot-item.is-active::before {
  background: #409eff;
}

.slot-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.slot-name {
  font-size: 13px;
  color: #606266;
  font-weight: 400;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  line-height: 1.3;
}

.slot-item.is-active .slot-name {
  color: #409eff;
}

.slot-code {
  font-size: 11px;
  color: #c0c4cc;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  line-height: 1.2;
}
</style>

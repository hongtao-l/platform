<script setup>
import { ref, watch } from 'vue'
import { useDebounceFn } from '@vueuse/core'
import { SearchOutlined } from '@antdv-next/icons'
import { getPackageListForSelect } from '@/api/operation/mall.js'

const emit = defineEmits(['confirm'])

// 抽屉显示状态
const visible = defineModel({ type: Boolean, default: false })

// 搜索关键字
const searchKeyword = ref('')

// 套餐列表
const packageList = ref([])
const loading = ref(false)

// 当前选中的套餐
const selectedPackage = ref(null)

// 获取套餐列表
async function fetchPackageList() {
  loading.value = true
  try {
    const params = {}
    if (searchKeyword.value) params.keyword = searchKeyword.value

    const res = await getPackageListForSelect(params)
    if (res.code === 0) {
      packageList.value = res.data?.list || res.data || []
    }
  } catch (error) {
    console.error('获取套餐列表失败:', error)
  } finally {
    loading.value = false
  }
}

// 统一防抖查询（300ms）
const debouncedFetch = useDebounceFn(() => {
  fetchPackageList()
}, 300)

// 选中套餐
function handleSelect(pkg) {
  selectedPackage.value = pkg
}

// 判断是否选中
function isSelected(pkg) {
  return selectedPackage.value?.packageId === pkg.packageId
}

// 获取套餐名称
function getPackageName(pkg) {
  return pkg.name || pkg.packageName || ''
}

// 确认选择
function handleConfirm() {
  if (!selectedPackage.value) return
  emit('confirm', selectedPackage.value)
  visible.value = false
}

// 取消
function handleCancel() {
  visible.value = false
}

// 打开抽屉时加载数据
watch(visible, (val) => {
  if (val) {
    selectedPackage.value = null
    searchKeyword.value = ''
    fetchPackageList()
  }
})
</script>

<template>
  <a-drawer v-model:open="visible" title="选择套餐" :size="480" :mask-closable="false" destroy-on-hidden>
    <div class="selector-body">
      <!-- 搜索栏 -->
      <a-input
        v-model:value="searchKeyword"
        placeholder="搜索套餐名称或ID"
        allow-clear
        @change="debouncedFetch"
      >
        <template #prefix>
          <SearchOutlined />
        </template>
      </a-input>

      <div class="select-hint">从套餐配置模块的套餐列表中选择（单选）</div>

      <!-- 套餐列表 -->
      <a-spin :spinning="loading" class="package-list-wrap">
        <div class="package-list">
          <div
            v-for="pkg in packageList"
            :key="pkg.packageId"
            class="package-item"
            :class="{ 'is-selected': isSelected(pkg) }"
            @click="handleSelect(pkg)"
          >
            <div class="package-radio">
              <div class="radio-dot" :class="{ active: isSelected(pkg) }"></div>
            </div>
            <div class="package-info">
              <div class="package-name">{{ getPackageName(pkg) }}</div>
              <div class="package-meta">
                <a-tag color="default">{{ pkg.packageId }}</a-tag>
              </div>
            </div>
          </div>

          <a-empty v-if="!loading && packageList.length === 0" description="暂无可用套餐" />
        </div>
      </a-spin>
    </div>

    <template #footer>
      <div class="drawer-footer">
        <a-button @click="handleCancel"><template #icon><CloseOutlined /></template>取消</a-button>
        <a-button type="primary" :disabled="!selectedPackage" @click="handleConfirm"><template #icon><CheckOutlined /></template>确定</a-button>
      </div>
    </template>
  </a-drawer>
</template>

<style scoped>
.selector-body {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.select-hint {
  font-size: 12px;
  color: #909399;
  margin-top: 12px;
  margin-bottom: 8px;
}

.package-list-wrap {
  flex: 1;
  display: block;
}

:deep(.ant-spin-container) {
  height: 100%;
}

.package-list {
  height: 100%;
  overflow-y: auto;
  border-top: 1px solid #ebeef5;
}

.package-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px;
  border-bottom: 1px solid #ebeef5;
  cursor: pointer;
  transition: all 0.2s;
}

.package-item:hover {
  background: #f5f7fa;
}

.package-item.is-selected {
  background: #ecf5ff;
}

.package-radio {
  flex-shrink: 0;
}

.radio-dot {
  width: 16px;
  height: 16px;
  border: 2px solid #dcdfe6;
  border-radius: 50%;
  transition: all 0.2s;
  position: relative;
}

.radio-dot.active {
  border-color: #1677ff;
}

.radio-dot.active::after {
  content: '';
  position: absolute;
  top: 3px;
  left: 3px;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #1677ff;
}

.package-info {
  flex: 1;
  min-width: 0;
}

.package-name {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 6px;
}

.package-meta {
  display: flex;
  align-items: center;
  gap: 8px;
}

.drawer-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding: 16px 0;
}
</style>

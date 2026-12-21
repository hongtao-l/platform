<script setup>
import { ref, watch, computed } from 'vue'
import { useDebounceFn } from '@vueuse/core'
import { SearchOutlined, CheckOutlined, CloseOutlined } from '@antdv-next/icons'
import { getPackageListForSelect } from '@/api/operation/mall.js'
import { getPackageCategoryList } from '@/api/packages/packageLabelConfig.js'
import { getAppListByPermission } from '@/api/app/index.js'

const emit = defineEmits(['confirm'])

// 原型模式：不调接口，使用本地模拟数据（交互与真实一致）
const props = defineProps({
  prototypeOnly: { type: Boolean, default: false }
})

// 对话框显示状态
const visible = defineModel({ type: Boolean, default: false })

/* ---------------- 原型模拟数据 ---------------- */

const MOCK_CATEGORIES = [
  { id: 1, name: '云存储套餐' },
  { id: 2, name: '增值服务' }
]

const MOCK_APPS = [
  { appCode: 'CameraPro', appName: 'CameraPro' },
  { appCode: 'Cleaner', appName: 'Cleaner' }
]

const MOCK_PACKAGES = [
  {
    packageId: 'PKG_50G_Y', name: '50GB 云存储年卡', categoryId: 1, categoryName: '云存储套餐',
    isSubscription: 1, salePriceCny: 1500, salePriceUsd: 199,
    isNoSubscription: 1, noSubscriptionPriceCny: 18000,
    platformCostCny: 900, platformCostUsd: 120,
    releaseArea: 1, releaseApp: 'CameraPro'
  },
  {
    packageId: 'PKG_100G_Y', name: '100GB 云存储年卡', categoryId: 1, categoryName: '云存储套餐',
    isSubscription: 1, salePriceCny: 2500, salePriceUsd: 349,
    isNoSubscription: 1, noSubscriptionPriceCny: 29800,
    platformCostCny: 1500, platformCostUsd: 210,
    releaseArea: 1, releaseApp: 'CameraPro'
  },
  {
    packageId: 'PKG_200G_Y', name: '200GB 云存储年卡', categoryId: 1, categoryName: '云存储套餐',
    isSubscription: 1, salePriceCny: 4500, salePriceUsd: 599,
    platformCostCny: 2700, platformCostUsd: 380,
    releaseArea: 2, releaseApp: 'CameraPro'
  },
  {
    packageId: 'PKG_500G_Y', name: '500GB 云存储年卡', categoryId: 1, categoryName: '云存储套餐',
    isSubscription: 1, salePriceCny: 8800, salePriceUsd: 1199,
    platformCostCny: 5200, platformCostUsd: 700,
    releaseArea: 1, releaseApp: 'Cleaner'
  },
  {
    packageId: 'PKG_AI_001', name: 'AI 智能修图增值包', categoryId: 2, categoryName: '增值服务',
    isSubscription: 0, isNoSubscription: 1, noSubscriptionPriceCny: 6800,
    platformCostCny: 3200,
    releaseArea: 1, releaseApp: 'CameraPro'
  }
]

/** 原型模式下的本地筛选（字段与真实接口返回一致） */
function filterMockPackages() {
  loading.value = true
  const kw = (filterForm.value.searchKeyword || '').trim().toLowerCase()
  const list = MOCK_PACKAGES.filter((pkg) => {
    if (filterForm.value.categoryId && pkg.categoryId !== filterForm.value.categoryId) return false
    if (filterForm.value.releaseArea && pkg.releaseArea !== filterForm.value.releaseArea) return false
    if (filterForm.value.releaseApp && pkg.releaseApp !== filterForm.value.releaseApp) return false
    if (kw && !`${pkg.name}${pkg.packageId}`.toLowerCase().includes(kw)) return false
    return true
  })
  setTimeout(() => {
    packageList.value = list
    loading.value = false
  }, 150)
}

// 筛选条件
const filterForm = ref({
  categoryId: null,
  releaseArea: null,
  releaseApp: null,
  operationPosition: null,
  searchKeyword: ''
})

// 套餐列表
const packageList = ref([])
const loading = ref(false)

// 分类列表
const categoryList = ref([])

// APP 列表
const appList = ref([])

// 当前选中的套餐
const selectedPackage = ref(null)

// 投放区域选项
const areaOptions = [
  { label: '国内', value: 1 },
  { label: '海外', value: 2 },
]

// 投放运营位选项
const operationPositionOptions = [
  { label: '商城位', value: 1 },
  { label: '推荐位', value: 2 }
]

// 分类选项
const categoryOptions = computed(() => categoryList.value.map(cat => ({
  label: cat.name,
  value: cat.id,
})))

// APP 选项
const appOptions = computed(() => appList.value.map(app => ({
  label: app.appName,
  value: app.appCode,
})))

// 获取套餐列表
async function fetchPackageList() {
  if (props.prototypeOnly) {
    filterMockPackages()
    return
  }
  loading.value = true
  try {
    const params = {}
    if (filterForm.value.categoryId) params.categoryId = filterForm.value.categoryId
    if (filterForm.value.releaseArea) params.releaseArea = filterForm.value.releaseArea
    if (filterForm.value.releaseApp) params.releaseApp = filterForm.value.releaseApp
    if (filterForm.value.operationPosition) params.operationPosition = filterForm.value.operationPosition
    if (filterForm.value.searchKeyword) params.keyword = filterForm.value.searchKeyword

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

// 获取分类列表
async function fetchCategoryList() {
  if (props.prototypeOnly) {
    categoryList.value = MOCK_CATEGORIES
    return
  }
  try {
    const res = await getPackageCategoryList()
    if (res.code === 0) {
      categoryList.value = res.data?.list || []
    }
  } catch (error) {
    console.error('获取分类列表失败:', error)
  }
}

// 获取 APP 列表
async function fetchAppList() {
  if (props.prototypeOnly) {
    appList.value = MOCK_APPS
    return
  }
  try {
    const res = await getAppListByPermission()
    if (res.code === 0) {
      appList.value = Array.isArray(res.data) ? res.data : []
    }
  } catch (error) {
    console.error('获取APP列表失败:', error)
  }
}

// 初始化数据
async function initData() {
  selectedPackage.value = null
  filterForm.value = {
    categoryId: null,
    releaseArea: null,
    releaseApp: null,
    operationPosition: null,
    searchKeyword: ''
  }
  await Promise.all([
    fetchPackageList(),
    fetchCategoryList(),
    fetchAppList()
  ])
}

// 筛选条件变化时重新查询（防抖）
function handleFilterChange() {
  debouncedFetch()
}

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

// 格式化价格（动态展示订阅/非订阅价格）
function getSubscriptionPrice(pkg) {
  if (pkg.isSubscription !== 1) return ''
  const sub = []
  if (pkg.salePriceCny != null) sub.push(`¥${(pkg.salePriceCny / 100).toFixed(2)}`)
  if (pkg.salePriceUsd != null) sub.push(`$${(pkg.salePriceUsd / 100).toFixed(2)}`)
  return sub.length ? `订阅价: ${sub.join(' / ')}` : ''
}
function getNoSubscriptionPrice(pkg) {
  if (pkg.isNoSubscription !== 1) return ''
  const noSub = []
  if (pkg.noSubscriptionPriceCny != null) noSub.push(`¥${(pkg.noSubscriptionPriceCny / 100).toFixed(2)}`)
  if (pkg.noSubscriptionPriceUsd != null) noSub.push(`$${(pkg.noSubscriptionPriceUsd / 100).toFixed(2)}`)
  return noSub.length ? `非订阅价: ${noSub.join(' / ')}` : ''
}

// 分 → 元（空值、0 或非法值返回空串）
function fmtYuan(v) {
  const n = Number(v)
  if (!Number.isFinite(n) || n <= 0) return ''
  return (n / 100).toFixed(2)
}

// 区域定价（海外）：是否已配置（与后端 isZeroRegionalPriceConfig 口径一致）
function hasRegionalPricing(cfg) {
  return !!cfg && (Number(cfg.defaultPriceUsd) > 0 || (cfg.overrides || []).length > 0)
}

// 区域定价（海外）摘要：默认价 + 覆盖国数量；未配置返回空串
function regionalSummary(cfg) {
  if (!hasRegionalPricing(cfg)) return ''
  const parts = []
  const dv = Number(cfg.defaultPriceUsd)
  parts.push(dv > 0 ? `默认 $${(dv / 100).toFixed(2)}` : '无默认价')
  parts.push(`${(cfg.overrides || []).length} 国覆盖`)
  return parts.join(' · ')
}

// 海外售价（区域）：订阅 / 非订阅各自默认价 + 覆盖国数
function getRegionalPrice(pkg) {
  const parts = []
  const sub = regionalSummary(pkg.regionalPricingSub)
  if (sub) parts.push(`订阅 ${sub}`)
  const nonSub = regionalSummary(pkg.regionalPricingNonSub)
  if (nonSub) parts.push(`非订阅 ${nonSub}`)
  return parts.length ? `海外售价（区域）: ${parts.join(' | ')}` : ''
}

// 套餐底价（平台成本）：¥ / $，只读
function getPlatformCostPrice(pkg) {
  const parts = []
  const cny = fmtYuan(pkg.platformCostCny)
  if (cny) parts.push(`¥${cny}`)
  const usd = fmtYuan(pkg.platformCostUsd)
  if (usd) parts.push(`$${usd}`)
  return parts.length ? `套餐底价: ${parts.join(' / ')}` : ''
}

// 获取分类名称
function getCategoryName(pkg) {
  return pkg.categoryName || '-'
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

// 打开对话框时加载数据
watch(visible, (val) => {
  if (val) {
    initData()
  }
})
</script>

<template>
  <a-modal v-model:open="visible" title="选择套餐" :width="900" :mask="{ closable: false }" destroy-on-hidden>
    <!-- 筛选栏 -->
    <div class="filter-bar">
      <a-select v-model:value="filterForm.categoryId" placeholder="全部分类" allow-clear style="width: 140px"
        :options="categoryOptions" @change="handleFilterChange" />

      <a-select v-model:value="filterForm.releaseArea" placeholder="投放区域" allow-clear style="width: 140px"
        :options="areaOptions" @change="handleFilterChange" />

      <a-select v-model:value="filterForm.releaseApp" placeholder="投放APP" allow-clear style="width: 140px"
        :options="appOptions" @change="handleFilterChange" />

      <a-select v-model:value="filterForm.operationPosition" placeholder="投放运营位" allow-clear style="width: 140px"
        :options="operationPositionOptions" @change="handleFilterChange" />
    </div>

    <!-- 搜索栏 -->
    <div class="search-bar">
      <a-input v-model:value="filterForm.searchKeyword" placeholder="搜索套餐名称或ID" allow-clear
        @input="debouncedFetch" @clear="debouncedFetch">
        <template #prefix><SearchOutlined /></template>
      </a-input>
    </div>

    <div class="select-hint">
      从套餐配置模块的套餐列表中选择（单选）
      <span v-if="prototypeOnly" class="hint-mock">· 原型演示，使用本地模拟套餐</span>
    </div>

    <!-- 套餐列表 -->
    <a-spin :spinning="loading" class="package-list-wrap">
      <div class="package-list">
        <div v-for="pkg in packageList" :key="pkg.packageId" class="package-item"
          :class="{ 'is-selected': isSelected(pkg) }" @click="handleSelect(pkg)">
          <div class="package-radio">
            <div class="radio-dot" :class="{ active: isSelected(pkg) }"></div>
          </div>
          <div class="package-info">
            <div class="package-name">{{ getPackageName(pkg) }}</div>
            <div class="package-meta">
              <a-tag color="default">{{ pkg.packageId }}</a-tag>
              <span class="package-category">{{ getCategoryName(pkg) }}</span>
            </div>
            <div class="package-prices">
              <span v-if="getSubscriptionPrice(pkg)" class="package-price">{{ getSubscriptionPrice(pkg) }}</span>
              <span v-if="getNoSubscriptionPrice(pkg)" class="package-price">{{ getNoSubscriptionPrice(pkg) }}</span>
              <span v-if="getRegionalPrice(pkg)" class="package-price">{{ getRegionalPrice(pkg) }}</span>
              <span v-if="getPlatformCostPrice(pkg)" class="package-price">{{ getPlatformCostPrice(pkg) }}</span>
            </div>
          </div>
        </div>

        <a-empty v-if="!loading && packageList.length === 0" description="暂无套餐数据" />
      </div>
    </a-spin>

    <template #footer>
      <a-button @click="handleCancel"><template #icon><CloseOutlined /></template>取消</a-button>
      <a-button type="primary" :disabled="!selectedPackage" @click="handleConfirm"><template #icon><CheckOutlined /></template>确定</a-button>
    </template>
  </a-modal>
</template>

<style scoped>
.filter-bar {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.search-bar {
  margin-top: 12px;
}

.select-hint {
  font-size: 12px;
  color: #909399;
  margin-top: 12px;
  margin-bottom: 8px;
}

.hint-mock {
  color: #c58b00;
}

.package-list-wrap {
  display: block;
}

.package-list {
  max-height: 400px;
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
  border-color: #b3d8ff;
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
  border-color: #409eff;
}

.radio-dot.active::after {
  content: '';
  position: absolute;
  top: 3px;
  left: 3px;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #409eff;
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
  font-size: 12px;
  color: #909399;
}

.package-category {
  color: #909399;
}

.package-prices {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 12px;
  margin-top: 4px;
  font-size: 12px;
}

.package-price {
  color: #409eff;
  font-weight: 500;
}
</style>

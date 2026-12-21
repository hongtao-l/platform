<script setup>
import { ref, computed, watch } from 'vue'
import { useDebounceFn } from '@vueuse/core'
import { App } from 'antdv-next'
import { AppstoreOutlined, ArrowRightOutlined, SearchOutlined, ArrowDownOutlined, ArrowUpOutlined, CheckOutlined, CloseOutlined, SettingOutlined } from '@antdv-next/icons'
import { getAppListByPermission } from '@/api/app/index.js'
import {
  addStrategyPackage,
  getStrategyCategoryList,
  getStrategyPackageList,
  getPackageListForSelect
} from '@/api/operation/mall.js'
import { getPackageCategoryList } from '@/api/packages/packageLabelConfig.js'
import CategoryManageDialog from './CategoryManageDialog.vue'

const props = defineProps({
  strategyId: {
    type: [String, Number],
    required: true
  }
})

const emit = defineEmits(['refresh'])

const { message } = App.useApp()

// 对话框显示状态
const dialogVisible = defineModel({ type: Boolean, default: false })

// 分类管理对话框
const categoryDialogVisible = ref(false)

// 筛选条件
const filterForm = ref({
  categoryId: null,      // 套餐分类
  releaseArea: null,     // 投放区域
  releaseApp: null,      // 投放APP
  operationPosition: null, // 运营位
  searchKeyword: ''      // 搜索关键词
})

// 可选套餐列表（所有套餐）
const availablePackages = ref([])
const loading = ref(false)

// 顶部筛选用的分类列表（来自 category/list 接口）
const filterCategoryList = ref([])

// 右侧目标分类面板列表（来自 package/list 接口，含已配置套餐）
const categoryList = ref([])

// APP列表
const appList = ref([])

// 已选套餐ID列表
const selectedPackageIds = ref([])

// 当前选中的目标分类ID列表（多选）
const selectedCategoryIds = ref([])

// 转移映射：记录哪些套餐被转移到哪些分类
const transferMap = ref({}) // { packageId: [categoryId1, categoryId2, ...] }

// 缓存已转移套餐的信息（避免筛选后 availablePackages 变化导致 tag 消失）
const transferredPackagesCache = ref({}) // { packageId: packageObj }

// 分类展开/收起状态
const expandedCategories = ref(new Set())

const filteredPackages = computed(() => availablePackages.value)

// 筛选下拉选项
const filterCategoryOptions = computed(() => {
  if (filterForm.value.categoryId === undefined || filterForm.value.categoryId === null) {
    return [{ label: '全部分类', value: '__all__' }, ...filterCategoryList.value.map(item => ({ label: item.name, value: item.id }))]
  }
  return filterCategoryList.value.map(item => ({ label: item.name, value: item.id }))
})

const releaseAreaOptions = [
  { label: '国内', value: 1 },
  { label: '海外', value: 2 }
]

const operationPositionOptions = [
  { label: '商城位', value: 1 },
  { label: '推荐位', value: 2 }
]

// 根据分类ID获取该分类下已配置的套餐数量（从分类数据中获取）
function getExistingPackageCount(categoryId) {
  const category = categoryList.value.find(cat => cat.id === categoryId)
  return category?.packageCount ?? 0
}

// 获取分类下待转移的套餐数量
function getPendingPackageCount(categoryId) {
  return Object.values(transferMap.value).filter(
    categoryIds => categoryIds.includes(categoryId)
  ).length
}

// 获取分类下待转移的套餐列表
function getPendingPackages(categoryId) {
  const packageIds = Object.keys(transferMap.value).filter(
    packageId => transferMap.value[packageId]?.includes(categoryId)
  )
  return packageIds.map(id => transferredPackagesCache.value[id]).filter(Boolean)
}

// 从分类中移除已配置的套餐
function removeExistingPackage(categoryId, packageId) {
  const category = categoryList.value.find(cat => cat.id === categoryId)
  if (category) {
    category.packages = category.packages.filter(pkg => pkg.packageId !== packageId)
  }
}

// 从分类中移除待转移的套餐
function removePackageFromCategory(categoryId, packageId) {
  if (transferMap.value[packageId]) {
    transferMap.value[packageId] = transferMap.value[packageId].filter(
      id => id !== categoryId
    )
    // 如果该套餐不再转移到任何分类，删除该条目
    if (transferMap.value[packageId].length === 0) {
      delete transferMap.value[packageId]
    }
  }
}

// 切换分类展开/收起状态
function toggleCategoryExpand(categoryId) {
  if (expandedCategories.value.has(categoryId)) {
    expandedCategories.value.delete(categoryId)
  } else {
    expandedCategories.value.add(categoryId)
  }
}

// 检查分类是否展开
function isCategoryExpanded(categoryId) {
  return expandedCategories.value.has(categoryId)
}

// 切换套餐选中
function togglePackageSelected(pkg) {
  const id = pkg.packageId
  if (selectedPackageIds.value.includes(id)) {
    selectedPackageIds.value = selectedPackageIds.value.filter(i => i !== id)
  } else {
    selectedPackageIds.value = [...selectedPackageIds.value, id]
  }
}

// 切换分类选中
function toggleCategorySelected(category) {
  const id = category.id
  if (selectedCategoryIds.value.includes(id)) {
    selectedCategoryIds.value = selectedCategoryIds.value.filter(i => i !== id)
  } else {
    selectedCategoryIds.value = [...selectedCategoryIds.value, id]
  }
}

// 转移套餐到选中的分类
function handleTransfer() {
  if (selectedPackageIds.value.length === 0) {
    message.warning('请先选择套餐')
    return
  }

  if (selectedCategoryIds.value.length === 0) {
    message.warning('请先选择目标分类')
    return
  }

  // 将选中的套餐转移到选中的所有分类
  selectedPackageIds.value.forEach(packageId => {
    if (!transferMap.value[packageId]) {
      transferMap.value[packageId] = []
    }
    // 缓存套餐信息
    const pkg = availablePackages.value.find(p => p.packageId === packageId)
    if (pkg) {
      transferredPackagesCache.value[packageId] = pkg
    }
    // 添加所有选中的分类（去重）
    selectedCategoryIds.value.forEach(categoryId => {
      if (!transferMap.value[packageId].includes(categoryId)) {
        transferMap.value[packageId].push(categoryId)
      }
    })
  })
  // 清空选择
  selectedPackageIds.value = []
  selectedCategoryIds.value = []
}

// 获取可选套餐列表（使用 packagelistForSelect 接口，支持服务端筛选）
async function fetchAvailablePackages() {
  try {
    const params = { strategyId: props.strategyId }
    if (filterForm.value.categoryId && filterForm.value.categoryId !== '__all__') params.categoryId = filterForm.value.categoryId
    if (filterForm.value.releaseArea) params.releaseArea = filterForm.value.releaseArea
    if (filterForm.value.releaseApp) params.releaseApp = filterForm.value.releaseApp
    if (filterForm.value.operationPosition) params.operationPosition = filterForm.value.operationPosition
    if (filterForm.value.searchKeyword) params.keyword = filterForm.value.searchKeyword

    const res = await getPackageListForSelect(params)
    if (res.code === 0) {
      availablePackages.value = res.data?.list || res.data || []
    }
  } catch (error) {
    console.error('获取套餐列表失败:', error)
    message.error('获取套餐列表失败')
  }
}

// 统一防抖查询（300ms）
const debouncedFetch = useDebounceFn(() => {
  fetchAvailablePackages()
}, 300)

// 获取顶部筛选用的分类列表（来自 /package/category/list）
async function fetchFilterCategoryList() {
  try {
    const res = await getPackageCategoryList()
    if (res.code === 0) {
      filterCategoryList.value = res.data?.list || []
    }
  } catch (error) {
    console.error('获取筛选分类列表失败:', error)
  }
}

// 获取右侧目标分类面板数据（含已配置套餐）
async function fetchTargetCategoryList() {
  try {
    const res = await getStrategyPackageList(props.strategyId)
    if (res.code === 0) {
      const list = res.data?.list || []
      // 映射分类列表
      categoryList.value = list.map(item => ({
        id: item.categoryId,
        name: item.categoryName,
        nameMultilingual: item.nameMultilingual,
        sortOrder: item.sortOrder,
        packageCount: item.packages?.length || 0,
        packages: item.packages || [],
      }))
    }
  } catch (error) {
    console.error('获取目标分类套餐列表失败:', error)
  }
}

// 获取投放APP列表
async function fetchAppList() {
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
  loading.value = true
  try {
    await Promise.all([
      fetchAvailablePackages(),
      fetchFilterCategoryList(),
      fetchTargetCategoryList(),
      fetchAppList()
    ])
  } finally {
    loading.value = false
  }
}

// 确认添加（全量覆盖提交）
async function handleConfirm() {
  try {
    // 构建每个分类的全量套餐ID（已配置 + 待转移）
    const submitCategories = categoryList.value.map(category => {
      // 已配置的套餐ID
      const existingIds = (category.packages || []).map(pkg => pkg.packageId)
      // 待转移的套餐ID
      const pendingIds = Object.keys(transferMap.value).filter(
        packageId => transferMap.value[packageId]?.includes(category.id)
      )
      // 合并去重
      const packageIds = [...new Set([...existingIds, ...pendingIds])]
      return {
        categoryId: category.id,
        packageIds
      }
    })

    const submitData = {
      strategyId: props.strategyId,
      categories: submitCategories
    }

    const res = await addStrategyPackage(submitData)
    if (res.code === 0) {
      message.success('保存成功')
      dialogVisible.value = false
      emit('refresh')
    }
  } catch (error) {
    console.error('保存失败:', error)
    message.error('保存失败，请重试')
  }
}

// 取消
function handleCancel() {
  dialogVisible.value = false
}

// 重置状态
function resetState() {
  selectedPackageIds.value = []
  selectedCategoryIds.value = []
  transferMap.value = {}
  transferredPackagesCache.value = {}
  availablePackages.value = []
  filterCategoryList.value = []
  categoryList.value = []
  appList.value = []
  expandedCategories.value = new Set()
  filterForm.value = {
    categoryId: null,
    releaseArea: null,
    releaseApp: null,
    operationPosition: null,
    searchKeyword: ''
  }
}

// 筛选条件变化时重新从服务端获取套餐列表（防抖）
function handleFilterChange() {
  debouncedFetch()
}

// 打开对话框时加载数据
watch(dialogVisible, (val) => {
  if (val) {
    initData()
  } else {
    resetState()
  }
})

// 获取套餐名称（兼容不同API返回的字段名）
function getPackageName(pkg) {
  return pkg.name || pkg.packageName || ''
}
function getApplicationDirectionText(direction) {
  const directionMap = {
    1: '设备',
    2: '用户'
  }
  return directionMap[direction] ?? '-'
}

function getReleaseOpsPositionText(val) {
  if (!val) return '-'
  const arr = Array.isArray(val) ? val : (typeof val === 'string' ? JSON.parse(val) : [val])
  const map = { 1: '推荐位', 2: '商城位' }
  return arr.map(v => map[v] || v).join(' / ') || '-'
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

// 套餐底价（平台成本）：¥ / $，只读
function getPlatformCost(pkg) {
  const parts = []
  const cny = fmtYuan(pkg.platformCostCny)
  if (cny) parts.push(`¥${cny}`)
  const usd = fmtYuan(pkg.platformCostUsd)
  if (usd) parts.push(`$${usd}`)
  return parts.join(' / ')
}

// 价格行：国内售价 / 海外售价（区域）/ 套餐底价 三类
function buildPriceText(label, cnyValue, regionalCfg, pkg) {
  const parts = []
  const cny = fmtYuan(cnyValue)
  if (cny) parts.push(`国内 ¥${cny}`)
  const regional = regionalSummary(regionalCfg)
  if (regional) parts.push(`海外 ${regional}`)
  const cost = getPlatformCost(pkg)
  if (cost) parts.push(`底价 ${cost}`)
  return parts.length ? `${label}：${parts.join(' · ')}` : ''
}

// 格式化价格（动态展示订阅/非订阅价格）
function getSubscriptionPrice(pkg) {
  if (pkg.isFree === 1) return ''
  if (pkg.isSubscription !== 1) return ''
  return buildPriceText('订阅', pkg.salePriceCny, pkg.regionalPricingSub, pkg)
}
function getNoSubscriptionPrice(pkg) {
  if (pkg.isFree === 1) return ''
  if (pkg.isNoSubscription !== 1) return ''
  return buildPriceText('非订阅', pkg.noSubscriptionPriceCny, pkg.regionalPricingNonSub, pkg)
}
function getFreePrice(pkg) {
  if (pkg.isFree !== 1) return ''
  return '免费套餐'
}
</script>

<template>
  <a-modal v-model:open="dialogVisible" title="添加套餐" :width="1000" :mask="{ closable: false }" destroy-on-hidden>
    <!-- 筛选栏 -->
    <div class="filter-bar">
      <a-select v-model:value="filterForm.categoryId" placeholder="全部分类" allow-clear style="width: 150px"
        :options="filterCategoryOptions" @change="handleFilterChange" />

      <a-select v-model:value="filterForm.releaseArea" placeholder="投放区域" allow-clear style="width: 150px"
        :options="releaseAreaOptions" @change="handleFilterChange" />

      <a-select v-model:value="filterForm.releaseApp" placeholder="投放APP" allow-clear style="width: 150px"
        :options="appList.map(item => ({ label: item.appName, value: item.appCode }))" @change="handleFilterChange" />

      <a-select v-model:value="filterForm.operationPosition" placeholder="运营位" allow-clear style="width: 150px"
        :options="operationPositionOptions" @change="handleFilterChange" />

      <a-input v-model:value="filterForm.searchKeyword" placeholder="搜索套餐名称或ID" allow-clear
        style="width: 200px" @input="debouncedFetch" @change="debouncedFetch">
        <template #prefix><SearchOutlined /></template>
      </a-input>
    </div>

    <div class="add-package-container">
      <!-- 左侧：可选套餐列表 -->
      <div class="left-panel">
        <div class="panel-header">
          <span class="panel-title">可选套餐</span>
          <span class="package-count">已选 {{ selectedPackageIds.length }}</span>
        </div>

        <!-- 套餐列表 -->
        <div class="package-list">
          <a-spin :spinning="loading">
            <!-- 套餐项 -->
            <div v-for="pkg in filteredPackages" :key="pkg.packageId" class="package-item">
              <a-checkbox class="package-checkbox" :checked="selectedPackageIds.includes(pkg.packageId)"
                @change="togglePackageSelected(pkg)">
                <div class="package-info">
                  <div class="package-name mb-4">{{ getPackageName(pkg) }}</div>
                  <div class="package-meta">
                    <span class="package-id">{{ pkg.packageId }}</span>
                    <span class="package-direction">{{ getApplicationDirectionText(pkg.applicationDirection) }}</span>
                    <span class="package-ops">{{ getReleaseOpsPositionText(pkg.releaseOpsPosition) }}</span>
                  </div>
                  <div class="package-prices">
                    <span v-if="getFreePrice(pkg)" class="package-price">{{ getFreePrice(pkg) }}</span>
                    <span v-if="getSubscriptionPrice(pkg)" class="package-price">{{ getSubscriptionPrice(pkg) }}</span>
                    <span v-if="getNoSubscriptionPrice(pkg)" class="package-price">{{ getNoSubscriptionPrice(pkg) }}</span>
                  </div>
                </div>
              </a-checkbox>
            </div>

            <!-- 空状态 -->
            <a-empty v-if="filteredPackages.length === 0 && !loading" description="暂无可添加的套餐" />
          </a-spin>
        </div>
      </div>

      <!-- 中间：转移按钮 -->
      <div class="middle-action">
        <a-button type="primary" shape="circle"
          :disabled="selectedPackageIds.length === 0 || selectedCategoryIds.length === 0" @click="handleTransfer">
          <template #icon><ArrowRightOutlined /></template>
        </a-button>
      </div>

      <!-- 右侧：目标分类 -->
      <div class="right-panel">
        <div class="panel-header">
          <span class="panel-title">目标分类</span>
          <a-button type="link" size="small" class="p-0" @click="categoryDialogVisible = true">
            <template #icon><SettingOutlined /></template>管理
          </a-button>
        </div>

        <!-- 分类列表 -->
        <div class="category-list">
          <div v-for="category in categoryList" :key="category.id" class="category-item mb-6"
            :class="{ 'is-selected': selectedCategoryIds.includes(category.id) }">
            <div class="category-header">
              <a-checkbox :checked="selectedCategoryIds.includes(category.id)" @change="toggleCategorySelected(category)">
                <div class="category-info">
                  <AppstoreOutlined />
                  <span class="category-name">{{ category.name }}</span>
                  <span class="category-count">
                    {{ (category.packages?.length || 0) + getPendingPackageCount(category.id) }} 个套餐
                  </span>
                </div>
              </a-checkbox>

              <!-- 展开/收起按钮 -->
              <span v-if="(category.packages?.length || 0) + getPendingPackageCount(category.id) > 0" class="expand-icon"
                @click.stop="toggleCategoryExpand(category.id)">
                <ArrowDownOutlined v-if="!isCategoryExpanded(category.id)" />
                <ArrowUpOutlined v-else />
              </span>
            </div>

            <!-- 已配置和待添加的套餐 -->
            <div v-if="((category.packages?.length || 0) + getPendingPackageCount(category.id) > 0) && isCategoryExpanded(category.id)"
              class="category-packages">
              <a-tag v-for="pkg in category.packages" :key="'existing-' + pkg.packageId" closable
                @close="removeExistingPackage(category.id, pkg.packageId)">
                {{ pkg.packageName }}
              </a-tag>
              <a-tag v-for="pkg in getPendingPackages(category.id)" :key="'pending-' + pkg.packageId" closable
                @close="removePackageFromCategory(category.id, pkg.packageId)">
                {{ getPackageName(pkg) }}
              </a-tag>
            </div>
          </div>

          <!-- 空状态 -->
          <a-empty v-if="categoryList.length === 0" description="暂无分类，请先创建分类" />
        </div>
      </div>
    </div>

    <template #footer>
      <a-button @click="handleCancel"><template #icon><CloseOutlined /></template>取消</a-button>
      <a-button type="primary" @click="handleConfirm"><template #icon><CheckOutlined /></template>确定添加</a-button>
    </template>
  </a-modal>

  <!-- 分类管理对话框 -->
  <CategoryManageDialog
    v-model="categoryDialogVisible"
    :strategy-id="strategyId"
    @refresh="() => { fetchTargetCategoryList(); emit('refresh') }"
  />
</template>

<style scoped>
.filter-bar {
  display: flex;
  gap: 8px;
  padding: 12px;
  flex-wrap: wrap;
}

.add-package-container {
  display: flex;
  gap: 12px;
  height: 500px;
}

.left-panel,
.right-panel {
  flex: 1;
  display: flex;
  flex-direction: column;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  overflow: hidden;
}

.middle-action {
  display: flex;
  align-items: center;
  padding: 0 4px;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 12px;
  background: #f5f7fa;
  border-bottom: 1px solid #dcdfe6;
}

.panel-title {
  font-weight: 600;
}

.package-count,
.category-count {
  font-size: 11px;
  color: #909399;
}

.package-list,
.category-list {
  flex: 1;
  overflow-y: auto;
  padding: 8px;
}

.package-item {
  padding: 10px;
  border-bottom: 1px solid #f0f0f0;
  cursor: pointer;
}

.package-item:hover,
.category-item:hover {
  background: #f5f7fa;
}

/* checkbox label 自适应内容高度，避免 3 行内容溢出 46px 固定行高 */
.package-item :deep(.package-checkbox) {
  width: 100%;
  align-items: flex-start;
}

.package-item :deep(.package-checkbox .ant-checkbox) {
  margin-top: 2px;
}

.package-item :deep(.package-checkbox .ant-checkbox-wrapper) {
  display: flex;
  align-items: flex-start;
  width: 100%;
}

.package-info {
  display: flex;
  flex-direction: column;
  gap: 3px;
  margin-left: 6px;
  min-width: 0;
  line-height: 1.4;
}

.package-name,
.category-name {
  font-size: 13px;
  font-weight: 600;
}

.package-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  font-size: 11px;
  color: #909399;
}

.package-prices {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 12px;
  margin-top: 2px;
  font-size: 11px;
}

.package-price {
  color: #409eff;
  font-weight: 500;
}


.category-item {
  padding: 10px;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.2s;
}

.category-item:hover {
  border-color: #409eff;
}

.category-item.is-selected {
  border-color: #409eff;
  background: #ecf5ff;
}

.category-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.expand-icon {
  flex-shrink: 0;
  cursor: pointer;
  color: #909399;
  font-size: 16px;
  padding: 4px;
  margin-left: 8px;
}

.expand-icon:hover {
  color: #409eff;
}

.category-header :deep(.ant-checkbox-wrapper) {
  flex: 1;
}

.category-info {
  display: flex;
  align-items: center;
  gap: 6px;
}

.category-packages {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 10px;
  padding-top: 10px;
  border-top: 1px solid #f0f0f0;
}
</style>

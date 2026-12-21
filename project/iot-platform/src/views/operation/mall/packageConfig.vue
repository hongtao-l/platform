<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { App } from 'antdv-next'
import { PlusOutlined, EditOutlined, AppstoreOutlined, DeleteOutlined } from '@antdv-next/icons'
import editHeader from '@/components/editHeader/index.vue'
import CategoryManageDialog from './components/CategoryManageDialog.vue'
import AddPackageDialog from './components/AddPackageDialog.vue'
import {
  getMallStrategyDetail,
  getStrategyPackageList,
  removeStrategyPackage,
  updatePackageStatus,
  updatePackageSort
} from '@/api/operation/mall.js'

const route = useRoute()
const router = useRouter()

const { message, modal } = App.useApp()

// 策略ID
const strategyId = ref(parseInt(route.query.id))

// 策略信息
const strategyInfo = ref({})

// 分类列表
const categoryList = ref([])

// 套餐列表（已废弃，现在从 category.packages 获取）
const packageList = ref([])
const loading = ref(false)

// 分类管理对话框
const categoryDialogVisible = ref(false)

// 添加套餐对话框
const addPackageDialogVisible = ref(false)

// 是否有分类数据
const hasCategories = computed(() => categoryList.value.length > 0)

// 获取策略详情
async function fetchStrategyDetail() {
  try {
    const res = await getMallStrategyDetail(strategyId.value)
    if (res.code === 0) {
      strategyInfo.value = res.data || {}
    }
  } catch (error) {
    console.error('获取策略详情失败:', error)
  }
}

// 获取按分类分组的套餐列表
async function fetchCategoryList() {
  try {
    const res = await getStrategyPackageList(strategyId.value)
    if (res.code === 0) {
      categoryList.value = (res.data?.list || []).map(item => ({
        id: item.categoryId,
        name: item.categoryName,
        nameMultilingual: item.nameMultilingual,
        sortOrder: item.sortOrder,
        packages: item.packages || [],
      }))
      // 更新 packageList 用于统计总数
      packageList.value = categoryList.value.flatMap(cat => cat.packages || [])
    }
  } catch (error) {
    console.error('获取套餐列表失败:', error)
  }
}

// 获取套餐列表（已废弃，现在从分类列表中获取）
async function fetchPackageList() {
  await fetchCategoryList()
}

// 排序值编辑态：同一时间只允许一行处于编辑中
const editingSortId = ref(null)
const editingSortValue = ref(0)

// 点击编辑图标进入编辑态
function handleSortEdit(record) {
  editingSortId.value = record.id
  editingSortValue.value = record.sortOrder ?? 0
}

// 失去焦点（或回车）退出编辑态，恢复「数字 + 编辑图标」并提交排序值
async function handleSortEditEnd(category, record) {
  if (editingSortId.value !== record.id) return
  editingSortId.value = null
  await handleSortChange(category, record, editingSortValue.value)
}

// 修改某个套餐的排序值：数值越小越靠上
async function handleSortChange(category, record, value) {
  // 清空或非法值直接回滚显示
  if (value === null || value === undefined || value === '') {
    await fetchCategoryList()
    return
  }
  const newValue = Number(value)
  if (!Number.isInteger(newValue) || newValue < 0) {
    message.warning('排序值需为不小于 0 的整数')
    await fetchCategoryList()
    return
  }
  if (newValue === record.sortOrder) return

  try {
    const res = await updatePackageSort({
      items: [{ id: record.id, sortOrder: newValue }]
    })
    if (res.code !== 0) {
      message.error(res.msg || '排序更新失败')
      await fetchCategoryList()
      return
    }
    // 本地按排序值升序重排，相同值保持原有相对顺序
    const list = (category.packages || []).map(pkg =>
      pkg.id === record.id ? { ...pkg, sortOrder: newValue } : pkg
    )
    list.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
    category.packages = list
    message.success('排序已更新')
  } catch (error) {
    console.error('排序更新失败:', error)
    message.error('排序更新失败')
    await fetchCategoryList()
  }
}

// 初始化数据 - 只需要加载分类列表（包含套餐）
async function initData() {
  loading.value = true
  try {
    const [detailRes, categoryRes] = await Promise.all([
      getMallStrategyDetail(strategyId.value),
      getStrategyPackageList(strategyId.value)
    ])

    // 处理策略详情
    if (detailRes.code === 0) {
      strategyInfo.value = detailRes.data || {}
    }

    // 处理按分类分组的套餐列表
    if (categoryRes.code === 0) {
      categoryList.value = (categoryRes.data?.list || []).map(item => ({
        id: item.categoryId,
        name: item.categoryName,
        nameMultilingual: item.nameMultilingual,
        sortOrder: item.sortOrder,
        packages: item.packages || [],
      }))
      // 更新 packageList 用于统计总数
      packageList.value = categoryList.value.flatMap(cat => cat.packages || [])
    }
  } catch (error) {
    console.error('初始化数据失败:', error)
    message.error('加载数据失败，请重试')
  } finally {
    loading.value = false
  }
}

// 分类管理
function handleCategoryManage() {
  categoryDialogVisible.value = true
}

// 分类管理刷新回调
async function handleCategoryRefresh() {
  await fetchCategoryList()
}

// 添加套餐
function handleAddPackage() {
  addPackageDialogVisible.value = true
}

// 移除套餐
function handleRemovePackage(pkg) {
  modal.confirm({
    title: '移除确认',
    content: `确定要移除套餐"${pkg.packageName}"吗？`,
    okText: '确定',
    cancelText: '取消',
    okButtonProps: { danger: true },
    onOk: async () => {
      const res = await removeStrategyPackage(pkg.id)
      if (res.code === 0) {
        message.success('移除成功')
        await fetchCategoryList()
      }
    },
  })
}

// 切换上架状态
async function handleToggleStatus(pkg) {
  const newStatus = pkg.status === 1 ? 2 : 1
  const statusText = newStatus === 1 ? '上架' : '下架'

  try {
    const res = await updatePackageStatus({
      id: pkg.id,
      status: newStatus
    })

    if (res.code === 0) {
      message.success(`${statusText}成功`)
      pkg.status = newStatus
    }
  } catch (error) {
    console.error('更新状态失败:', error)
  }
}

// 获取应用方向文本
function getApplicationDirectionText(direction) {
  const directionMap = {
    1: '设备',
    2: '用户'
  }
  return directionMap[direction] ?? '-'
}

// 获取订阅类型文本
function getSubscriptionTypeText(type) {
  const typeMap = {
    2: '非订阅',
    1: '订阅制'
  }
  return typeMap[type] ?? '-'
}

// 格式化价格
function formatPrice(priceCny, priceUsd) {
  const cny = (priceCny / 100).toFixed(2)
  const usd = (priceUsd / 100).toFixed(2)
  return `¥${cny} / $${usd}`
}

// 分 → 元（空值返回 '-'）
function fmtYuan(v) {
  return (v === undefined || v === null) ? '-' : (v / 100).toFixed(2)
}

// 区域定价（海外）：单套配置是否有内容（与后端「零值落 NULL」口径一致）
function hasRegionalPricing(cfg) {
  return !!cfg && (Number(cfg.defaultPriceUsd) > 0 || (cfg.overrides || []).length > 0)
}

// 区域定价摘要：默认价 + 覆盖国数量
function regionalSummary(cfg) {
  if (!hasRegionalPricing(cfg)) return ''
  const overrideCount = (cfg.overrides || []).length
  return `${Number(cfg.defaultPriceUsd) > 0 ? `$${fmtYuan(cfg.defaultPriceUsd)}` : '无默认价'} · ${overrideCount} 国`
}

onMounted(() => {
  if (!strategyId.value) {
    message.error('缺少策略ID参数')
    router.back()
    return
  }
  initData()
})

// 套餐表格列
const packageColumns = [
  {
    title: '排序',
    key: 'sortOrder',
    dataIndex: 'sortOrder',
    width: 110,
    align: 'center',
    // 表头点击切换正序/倒序（仅影响前端展示，不改动已保存的排序值）
    sorter: (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0),
    sortDirections: ['ascend', 'descend'],
    defaultSortOrder: 'ascend',
  },
  { title: '套餐信息', key: 'packageInfo', width: 220 },
  { title: '应用方向', key: 'applicationDirection', width: 100, align: 'center' },
  { title: '订阅类型', key: 'subscriptionType', width: 180, align: 'center' },
  { title: '售价（国内）', key: 'price', width: 180 },
  { title: '海外售价（区域）', key: 'regionalPrice', width: 220 },
  { title: '套餐底价', key: 'platformCost', width: 180 },
  { title: '上架状态', key: 'status', width: 100, align: 'center' },
  { title: '操作', key: 'action', width: 100, align: 'center', fixed: 'right' },
]
const packageScroll = { x: 1490 }
</script>

<template>
  <hmContainer hide-title>
    <a-card variant="borderless">
      <!-- 头部 -->
      <template #title>
        <editHeader :title="strategyInfo.name || '默认策略'">
          <template #extra>
            <a-space>
              <a-button @click="handleCategoryManage">
                <template #icon>
                  <EditOutlined />
                </template>
                分类管理
              </a-button>
              <a-button type="primary" @click="handleAddPackage">
                <template #icon>
                  <PlusOutlined />
                </template>
                添加套餐
              </a-button>
            </a-space>
          </template>
        </editHeader>

        <p class="strategy-desc">
          套餐配置：当前已配置 {{ packageList.length }} 个套餐，按照可选择分类内排序
        </p>
      </template>

      <!-- 套餐列表 -->
      <div class="package-container">
        <a-spin :spinning="loading">
          <div v-for="category in categoryList" :key="category.id" class="category-section">
            <!-- 分类标题 -->
            <div class="category-header">
              <AppstoreOutlined class="category-icon" />
              <span class="category-name">{{ category.name }}</span>
              <span class="category-count">{{ category.packages?.length || 0 }} 个套餐</span>
            </div>

            <!-- 套餐表格 -->
            <a-table :data-source="category.packages || []" bordered class="package-table" :columns="packageColumns"
              :scroll="packageScroll" :pagination="false" row-key="id">
              <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'sortOrder'">
                  <div class="sort-cell">
                    <a-input-number
                      v-if="editingSortId === record.id"
                      v-model:value="editingSortValue"
                      class="sort-input"
                      :min="0"
                      :precision="0"
                      size="small"
                      autofocus
                      @blur="handleSortEditEnd(category, record)"
                      @press-enter="handleSortEditEnd(category, record)"
                    />
                    <template v-else>
                      <span class="sort-order-value">{{ record.sortOrder ?? 0 }}</span>
                      <span class="sort-edit-icon" title="编辑排序" @click="handleSortEdit(record)">
                        <EditOutlined />
                      </span>
                    </template>
                  </div>
                </template>

                <template v-else-if="column.key === 'packageInfo'">
                  <div class="package-info">
                    <div class="package-name">{{ record.packageName }}</div>
                    <div class="package-id">{{ record.packageId }}</div>
                  </div>
                </template>

                <template v-else-if="column.key === 'applicationDirection'">
                  {{ getApplicationDirectionText(record.applicationDirection) }}
                </template>

                <template v-else-if="column.key === 'subscriptionType'">
                  <a-tag v-if="record.isFree === 1" color="green" class="mr-4">免费套餐</a-tag>
                  <template v-else>
                    <a-tag v-if="record.isSubscription === 1" color="blue" class="mr-4">订阅制</a-tag>
                    <a-tag v-if="record.isNoSubscription === 1" color="orange">非订阅</a-tag>
                    <span v-if="record.isSubscription !== 1 && record.isNoSubscription !== 1">-</span>
                  </template>
                </template>

                <template v-else-if="column.key === 'price'">
                  <div v-if="record.isFree === 1" class="text-12 text-gray-400">免费</div>
                  <template v-else>
                    <div v-if="record.isSubscription === 1" class="mb-4">
                      <div class="text-12 text-gray-400 mb-2">订阅制</div>
                      <div v-if="record.salePriceCny != null"><span class="text-red-500">¥ {{
                        fmtYuan(record.salePriceCny) }}</span></div>
                    </div>
                    <div v-if="record.isNoSubscription === 1">
                      <div class="text-12 text-gray-400 mb-2">非订阅</div>
                      <div v-if="record.noSubscriptionPriceCny != null"><span class="text-red-500">¥ {{
                        fmtYuan(record.noSubscriptionPriceCny) }}</span></div>
                    </div>
                    <span v-if="record.isSubscription !== 1 && record.isNoSubscription !== 1">-</span>
                  </template>
                </template>

                <template v-else-if="column.key === 'regionalPrice'">
                  <div v-if="record.isSubscription === 1" class="mb-4">
                    <div class="text-12 text-gray-400 mb-2">订阅制</div>
                    <a-tooltip v-if="hasRegionalPricing(record.regionalPricingSub)">
                      <span>{{ regionalSummary(record.regionalPricingSub) }}</span>
                      <template #title>
                        <div v-for="o in record.regionalPricingSub.overrides" :key="o.countryCode">
                          {{ o.countryCode }} · ${{ fmtYuan(o.priceUsd) }}
                        </div>
                      </template>
                    </a-tooltip>
                    <span v-else class="text-gray-400">未配置</span>
                  </div>
                  <div v-if="record.isNoSubscription === 1">
                    <div class="text-12 text-gray-400 mb-2">非订阅</div>
                    <a-tooltip v-if="hasRegionalPricing(record.regionalPricingNonSub)">
                      <span>{{ regionalSummary(record.regionalPricingNonSub) }}</span>
                      <template #title>
                        <div v-for="o in record.regionalPricingNonSub.overrides" :key="o.countryCode">
                          {{ o.countryCode }} · ${{ fmtYuan(o.priceUsd) }}
                        </div>
                      </template>
                    </a-tooltip>
                    <span v-else class="text-gray-400">未配置</span>
                  </div>
                  <span v-if="record.isSubscription !== 1 && record.isNoSubscription !== 1">-</span>
                </template>

                <template v-else-if="column.key === 'platformCost'">
                  <span v-if="record.platformCostCny || record.platformCostUsd">
                    {{ formatPrice(record.platformCostCny || 0, record.platformCostUsd || 0) }}
                  </span>
                  <span v-else class="text-gray-400">-</span>
                </template>

                <template v-else-if="column.key === 'status'">
                  <a-switch :checked="record.status === 1" @change="handleToggleStatus(record)" />
                </template>

                <template v-else-if="column.key === 'action'">
                  <a-button type="link" size="small" class="p-0" danger @click="handleRemovePackage(record)">
                    <template #icon><DeleteOutlined /></template>移除
                  </a-button>
                </template>
              </template>
            </a-table>
          </div>

          <!-- 空状态 -->
          <a-empty v-if="!hasCategories && !loading" description="暂无分类配置">
            <a-button type="primary" @click="handleCategoryManage">
              <template #icon>
                <EditOutlined />
              </template>
              分类管理
            </a-button>
          </a-empty>
        </a-spin>
      </div>
    </a-card>

    <!-- 分类管理对话框 -->
    <CategoryManageDialog v-model="categoryDialogVisible" :strategy-id="strategyId" @refresh="handleCategoryRefresh" />

    <!-- 添加套餐对话框 -->
    <AddPackageDialog v-model="addPackageDialogVisible" :strategy-id="strategyId" @refresh="initData" />
  </hmContainer>
</template>

<style scoped>
.strategy-desc {
  margin: 0;
  padding: 0 0 16px 0;
  font-size: 14px;
  color: #909399;
}

.package-container {
  min-height: 400px;
}

.category-section {
  margin-bottom: 32px;
}

.category-section:last-child {
  margin-bottom: 0;
}

.category-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 16px;
  background: #f5f7fa;
  border-radius: 4px;
  margin-bottom: 16px;
}

.category-icon {
  font-size: 18px;
  color: #409eff;
}

.category-name {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}

.category-count {
  font-size: 14px;
  color: #909399;
  margin-left: auto;
}

.package-table {
  margin-bottom: 0;
}

.sort-cell {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.sort-input {
  width: 80px;
}

.sort-order-value {
  font-size: 13px;
  color: #303133;
  min-width: 16px;
}

.sort-edit-icon {
  color: #909399;
  cursor: pointer;
  transition: color 0.2s;
}

.sort-edit-icon:hover {
  color: #409eff;
}

.package-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.package-name {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
}

.package-id {
  font-size: 12px;
  color: #909399;
  font-family: 'Courier New', monospace;
}
</style>

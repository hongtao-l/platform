<template>
  <a-drawer v-model:open="drawerVisible" :size="720" placement="right" destroy-on-hidden :closable="false"
    :mask-closable="false">
    <!-- 自定义头部：左侧关闭图标 + 标题 -->
    <template #title>
      <div class="drawer-header">
        <a-button type="text" size="small" class="p-0 drawer-close" @click="drawerVisible = false">
          <template #icon><CloseOutlined /></template>
        </a-button>
        <span class="drawer-title">{{ isEdit ? '编辑增值转化运营策略' : '添加增值转化运营策略' }}</span>
      </div>
    </template>

    <a-form ref="formRef" :model="form" layout="vertical">
      <!-- 基础信息：两列 -->
      <div class="basic-row">
        <a-form-item label="策略名称" required class="basic-item">
          <a-input v-model:value="form.title" placeholder="请输入策略名称" :maxlength="128" />
        </a-form-item>
        <a-form-item label="转化服务类型" required class="basic-item">
          <a-select v-model:value="form.serviceId" :disabled="isEdit" placeholder="请选择转化服务类型" style="width: 100%"
            :options="serviceOptions" />
        </a-form-item>
      </div>

      <!-- 服务内容配置 -->
      <div class="section-title mt-24 mb-12">
        <span class="section-bar"></span>
        <span class="font-600 text-16">已选服务内容的配置</span>
      </div>

      <template v-if="allDisplayAlgorithms.length">
        <a-alert type="info" :closable="false" show-icon class="mb-16"
          title="以下算法由所选服务类型自动关联，仅支持修改参数值。" />

        <div class="service-group">
          <div class="service-group-header">
            <span class="dot"></span>
            <span class="font-600">{{ currentServiceName || '算法配置' }}</span>
          </div>
          <div class="service-group-body">
            <div v-for="algo in allDisplayAlgorithms" :key="algo.AlgorithmType" class="model-config-card">
              <div class="model-config-header" @click="toggleCollapse(algo.AlgorithmType)">
                <span class="collapse-arrow" :class="{ 'is-collapsed': collapsedMap[algo.AlgorithmType] }">
                  <CaretDownOutlined :style="{ fontSize: '12px' }" />
                </span>
                <a-tag color="blue" class="ml-8">{{ algo.AlgorithmType }}</a-tag>
                <span class="ml-8">{{ algo.AIIoTName }}</span>
                <a-tag v-if="!getAlgorithmComponent(algo.AlgorithmType)" color="default"
                  class="ml-auto">无配置项</a-tag>
              </div>
              <div v-show="!collapsedMap[algo.AlgorithmType]" class="model-config-body">
                <component v-if="getAlgorithmComponent(algo.AlgorithmType)"
                  :is="getAlgorithmComponent(algo.AlgorithmType)" :serviceId="form.serviceId"
                  v-model:config="form.algorithmConfigs[algo.AlgorithmType]" />
                <a-empty v-else description="暂无配置项" />
              </div>
            </div>
          </div>
        </div>
      </template>
      <a-alert v-else type="warning" :closable="false" show-icon title="暂无配置项" />

      <!-- 转化策略 -->
      <div class="section-title mt-24 mb-12">
        <span class="section-bar"></span>
        <span class="font-600 text-16">转化策略</span>
      </div>
      <a-form-item label="免费回看时长（秒）" required>
        <a-input v-model:value="form.freeReviewDuration" placeholder="如 30" :maxlength="10" />
      </a-form-item>

      <div class="price-row">
        <a-form-item label="单次解锁定价（国内）" required class="price-item">
          <a-input v-model:value="form.unlockPriceCny" placeholder="如 9.90">
            <template #prefix><span class="currency">¥</span></template>
          </a-input>
        </a-form-item>
        <a-form-item label="单次解锁定价（海外）" required class="price-item">
          <a-input v-model:value="form.unlockPriceUsd" placeholder="如 1.49">
            <template #prefix><span class="currency">$</span></template>
          </a-input>
        </a-form-item>
      </div>

      <!-- 适用范围 -->
      <div class="section-title mt-24 mb-12">
        <span class="section-bar"></span>
        <span class="font-600 text-16">适用范围</span>
      </div>
      <div class="app-select-wrap">
        <AppSelect v-model="form.appId" />
      </div>

      <!-- 绑定产品（表格化：批量移除 / 按企业分组排序 / 列表内搜索过滤） -->
      <div class="bound-card">
        <div class="bound-header">
          <span class="bound-title">绑定产品</span>
          <span class="bound-count">（已绑定 {{ boundRows.length }} 个）</span>
          <a-space :size="8" class="bound-actions">
            <a-button danger :disabled="!selectedBoundKeys.length" @click="handleBatchRemove">
              <template #icon><DeleteOutlined /></template>批量移除{{ selectedBoundKeys.length ? `(${selectedBoundKeys.length})` : '' }}
            </a-button>
            <a-button @click="addProductVisible = true"><template #icon><PlusOutlined /></template>添加产品</a-button>
          </a-space>
        </div>

        <div class="bound-toolbar">
          <a-select
            v-model:value="boundSearchType"
            :options="boundSearchTypeOptions"
            :style="{ width: '100px', flex: '0 0 100px' }"
            @change="handleBoundSearchTypeChange"
          />
          <!-- flex 尺寸只挂在自己的 div 上，antd 输入框用内联 width:100% 填充，避免长关键字把工具条顶出去 -->
          <div class="bound-search-wrap">
            <a-input
              v-model:value="boundSearchKeyword"
              allow-clear
              :placeholder="boundSearchPlaceholder"
              :style="{ width: '100%', minWidth: 0 }"
              @change="handleBoundSearchChange"
            >
              <template #prefix><SearchOutlined class="bound-search-icon" /></template>
            </a-input>
          </div>
        </div>

        <a-spin :spinning="productLoading">
          <a-table
            :data-source="boundPageInfo.rows"
            :columns="boundColumns"
            :pagination="boundPagination"
            :row-selection="boundRowSelection"
            row-key="key"
            size="small"
            @change="handleBoundTableChange"
          >
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'productName'">
                <span class="bound-product-name" :title="record.productName">{{ record.productName }}</span>
              </template>
              <template v-else-if="column.key === 'productId'">
                <div class="bound-pid-cell">
                  <span class="bound-pid" :title="`PID_${record.productId}`">PID_{{ record.productId }}</span>
                  <a-tooltip title="复制产品ID">
                    <a-button type="link" size="small" class="p-0 bound-copy" @click="copyProductId(record)">
                      <template #icon><CopyOutlined /></template>
                    </a-button>
                  </a-tooltip>
                </div>
              </template>
              <template v-else-if="column.key === 'companyName'">
                <div class="bound-company-name" :title="record.companyName">{{ record.companyName }}</div>
                <div class="bound-company-id" :title="record.companyId">{{ record.companyId }}</div>
              </template>
              <template v-else-if="column.key === 'action'">
                <a-button type="link" size="small" class="p-0" danger @click="removeBoundProduct(record)">
                  <template #icon><DeleteOutlined /></template>移除
                </a-button>
              </template>
            </template>
            <template #emptyText>
              <a-empty :description="boundEmptyText" />
            </template>
          </a-table>
        </a-spin>
      </div>

      <!-- 状态 -->
      <a-form-item label="状态" required class="status-item">
        <a-radio-group v-model:value="form.status" :options="statusOptions" />
      </a-form-item>
    </a-form>

    <template #footer>
      <div class="drawer-footer">
        <a-button @click="drawerVisible = false"><template #icon><CloseOutlined /></template>取消</a-button>
        <a-button type="primary" :loading="submitLoading" @click="handleSubmit"><template #icon><SaveOutlined /></template>保存策略</a-button>
      </div>
    </template>

    <AddProductModal v-model:show="addProductVisible" :excluded-products="form.boundProduct" @confirm="onAddProduct" />
  </a-drawer>
</template>

<script setup>
import { ref, reactive, computed, watch, nextTick } from 'vue'
import { App } from 'antdv-next'
import { CloseOutlined, CaretDownOutlined, PlusOutlined, DeleteOutlined, CopyOutlined, SearchOutlined, SaveOutlined } from '@antdv-next/icons'
import { getPackageService } from '@/api/packages/packageService.js'
import { getProductListAPI } from '@/api/productManage/product.js'
import { getVasConvertStrategyDetail, createVasConvertStrategy, updateVasConvertStrategy } from '@/api/operation/vasConvert.js'
import { boundKey, mergeBoundProducts, filterBoundRows, sortBoundRows, paginateList } from '../helper.js'
import AppSelect from './AppSelect.vue'
import AddProductModal from './AddProductModal.vue'

// 算法参数配置动态组件（套餐本地 > 产品开发）
const packageAiIotTypeModules = import.meta.glob(
  '@/views/packageManage/template/components/aiIotType/*.vue',
  { import: 'default', eager: true }
)
const productAiIotTypeModules = import.meta.glob(
  '@/views/productManage/product/develop/step/algorithmConfig/aiIotType/*.vue',
  { import: 'default', eager: true }
)
const aiIotTypeMap = {}
for (const path in productAiIotTypeModules) {
  const match = path.match(/\/(\d+)\.vue$/)
  if (match) aiIotTypeMap[match[1]] = productAiIotTypeModules[path]
}
for (const path in packageAiIotTypeModules) {
  const match = path.match(/\/(\d+)\.vue$/)
  if (match) aiIotTypeMap[match[1]] = packageAiIotTypeModules[path]
}

const { message, modal } = App.useApp()

const emit = defineEmits(['success'])

const drawerVisible = ref(false)
const formRef = ref(null)
const submitLoading = ref(false)
const editId = ref(null)
const addProductVisible = ref(false)
const serviceDetail = ref(null)
const productLoading = ref(false)

// 转化服务类型写死为 package_service 主键 id=1（事件云存/事件云存储）
const EVENT_CLOUD_SERVICE_ID = 1

const isEdit = computed(() => !!editId.value)

// 转化服务类型 select 选项（写死为事件云存 id=1）
const serviceOptions = computed(() =>
  currentServiceName.value ? [{ label: currentServiceName.value, value: String(EVENT_CLOUD_SERVICE_ID) }] : []
)

// 状态选项
const statusOptions = [
  { label: '启用', value: 1 },
  { label: '禁用', value: 0 },
]

// 算法配置卡片折叠状态
const collapsedMap = reactive({})
function toggleCollapse(key) {
  collapsedMap[key] = !collapsedMap[key]
}

const form = reactive({
  title: '',
  serviceId: String(EVENT_CLOUD_SERVICE_ID),  // 转化服务类型写死：package_service 主键 id=1（事件云存）
  algorithmConfigs: {}, // 算法配置对象，key 是 AlgorithmType
  freeReviewDuration: '', // 界面输入秒
  unlockPriceCny: '',  // 界面输入元
  unlockPriceUsd: '',  // 界面输入元
  appId: [],           // 适用 AppId 数组
  boundProduct: [],    // [{companyId, productId}]
  status: 1,
})

// ── 绑定产品（表格：批量移除 / 按企业分组排序 / 列表内搜索） ──
const BOUND_PAGE_SIZE = 8

// 产品名称 / 企业名称 展示映射：`{companyId}:{productId}` -> { productName, companyName }
const productInfoMap = ref({})
const selectedBoundKeys = ref([])
const boundSearchType = ref('1')
const boundSearchKeyword = ref('')
const boundPage = ref(1)

const boundSearchTypeOptions = [
  { label: '产品名称', value: '1' },
  { label: '产品ID', value: '2' },
]
const boundSearchPlaceholder = computed(() =>
  boundSearchType.value === '2' ? '请输入产品ID' : '请输入产品名称'
)

// 绑定产品展示行（企业名称/产品名称取映射，缺失时回落 ID，避免空白）
const boundRows = computed(() =>
  sortBoundRows(form.boundProduct.map((p) => {
    const info = productInfoMap.value[boundKey(p.companyId, p.productId)] || {}
    return {
      key: boundKey(p.companyId, p.productId),
      companyId: p.companyId,
      productId: p.productId,
      productName: info.productName || p.productId,
      companyName: info.companyName || p.companyId,
    }
  }))
)

// 列表内搜索过滤
const filteredBoundRows = computed(() =>
  filterBoundRows(boundRows.value, boundSearchType.value, boundSearchKeyword.value)
)

// 前端分页（页码越界自动回落到末页）
const boundPageInfo = computed(() =>
  paginateList(filteredBoundRows.value, boundPage.value, BOUND_PAGE_SIZE)
)

// a-table 内置分页：纯配置对象（翻页事件走 @change），故不写 onChange
const boundPagination = computed(() => ({
  current: boundPageInfo.value.currentPage,
  pageSize: BOUND_PAGE_SIZE,
  total: filteredBoundRows.value.length,
  size: 'small',
  showSizeChanger: false,
  showTotal: (t) => `共 ${t} 个产品`,
}))

// 行多选（必须 computed 包整个对象，否则预选/清空不回显）
const boundRowSelection = computed(() => ({
  type: 'checkbox',
  selectedRowKeys: selectedBoundKeys.value,
  onChange: (keys) => { selectedBoundKeys.value = keys },
}))

const boundEmptyText = computed(() =>
  boundSearchKeyword.value.trim() ? '未找到匹配的产品' : '暂无绑定产品，请点击「添加产品」选择'
)

// 列宽固定 + ellipsis（antd 在 column.ellipsis 时把 tableLayout 置为 fixed），
// 长产品名/长产品ID/长企业名一律省略号截断，不允许把抽屉内容顶出去
const boundColumns = [
  { key: 'productName', dataIndex: 'productName', title: '产品名称', width: 160, ellipsis: true },
  { key: 'productId', dataIndex: 'productId', title: '产品ID', width: 150, ellipsis: true },
  { key: 'companyName', dataIndex: 'companyName', title: '所属企业', width: 190, ellipsis: true },
  { key: 'action', title: '操作', width: 70, align: 'center' },
]

function handleBoundTableChange(pager) {
  boundPage.value = pager?.current || 1
}

function handleBoundSearchTypeChange() {
  boundSearchKeyword.value = ''
  boundPage.value = 1
  // 过滤条件变化时清空勾选：批量移除只作用于当前可见结果，避免误删被过滤掉的行
  selectedBoundKeys.value = []
}

function handleBoundSearchChange() {
  boundPage.value = 1
  selectedBoundKeys.value = []
}

// 按企业ID批量解析产品名/企业名（getProductList 返回含 companyName），
// 替代原先「关联企业 + productId 兜底扫描」的实现：绑定产品归属企业不在关联列表时也能正确展示
async function loadProductInfo() {
  if (!form.boundProduct.length) {
    productInfoMap.value = {}
    return
  }
  const companyIds = [...new Set(form.boundProduct.map((p) => p.companyId).filter(Boolean))]
  productLoading.value = true
  try {
    const results = await Promise.all(
      companyIds.map((cid) => getProductListAPI(cid).catch(() => ({ code: -1, data: [] })))
    )
    const map = { ...productInfoMap.value }
    results.forEach((res, index) => {
      if (!res || (res.code !== 0 && res.code !== 200) || !Array.isArray(res.data)) return
      const cid = companyIds[index]
      res.data.forEach((p) => {
        if (!p?.productId) return
        map[boundKey(cid, p.productId)] = {
          productName: p.productName || p.productId,
          companyName: p.companyName || cid,
        }
      })
    })
    productInfoMap.value = map
  } finally {
    productLoading.value = false
  }
}

function getAlgorithmComponent(id) {
  return aiIotTypeMap[id] || aiIotTypeMap[String(id)] || null
}

// 当前服务类型名称（来自 /package/service/:id 详情，写死为事件云存 id=1）
const currentServiceName = computed(() => serviceDetail.value?.serviceName || '')

// 当前服务类型的算法选项
const allDisplayAlgorithms = computed(() => {
  const st = serviceDetail.value
  if (!st) return []
  let algorithms = []
  try { algorithms = JSON.parse(st.aiiotTypeConfig || '[]') } catch { algorithms = [] }
  return algorithms
})

// 选中服务类型变化时，初始化所有算法的配置和折叠状态
watch(() => form.serviceId, () => {
  form.algorithmConfigs = {}
  allDisplayAlgorithms.value.forEach(algo => {
    if (!form.algorithmConfigs[algo.AlgorithmType]) {
      form.algorithmConfigs[algo.AlgorithmType] =
        algo.Config && Object.keys(algo.Config).length ? { ...algo.Config } : {}
    }
    if (!(algo.AlgorithmType in collapsedMap)) {
      collapsedMap[algo.AlgorithmType] = !getAlgorithmComponent(algo.AlgorithmType)
    }
  })
})

// 元转分
function yuanToFen(yuan) {
  return Math.round(Number(yuan) * 100)
}
// 分转元
function fenToYuan(fen) {
  return (Number(fen) / 100).toFixed(2)
}

// 加载转化服务详情配置：转化服务类型写死为 package_service 主键 id=1（事件云存），
// 通过 /package/service/:id 获取详情配置（serviceName + aiiotTypeConfig）
async function loadServiceDetail() {
  try {
    const res = await getPackageService(EVENT_CLOUD_SERVICE_ID)
    if (res.code === 0 && res.data) {
      serviceDetail.value = res.data
      form.serviceId = String(EVENT_CLOUD_SERVICE_ID)
    }
  } catch { /* ignore */ }
}

function resetForm() {
  form.title = ''
  form.serviceId = ''
  serviceDetail.value = null
  form.algorithmConfigs = {}
  form.freeReviewDuration = ''
  form.unlockPriceCny = ''
  form.unlockPriceUsd = ''
  form.appId = []
  form.boundProduct = []
  form.status = 1
}

// 弹窗确认添加：合并去重 → 回写绑定列表 → 刷新表格（清空搜索词、回到第 1 页、清空勾选）
function onAddProduct(products) {
  if (!Array.isArray(products) || !products.length) return
  const { list, added, duplicateCount } = mergeBoundProducts(form.boundProduct, products)
  form.boundProduct = list

  // 弹窗已带回产品名/企业名，直接写入映射，无需二次请求
  const map = { ...productInfoMap.value }
  products.forEach((p) => {
    if (!p?.companyId || !p?.productId) return
    map[boundKey(p.companyId, p.productId)] = {
      productName: p.productName || p.productId,
      companyName: p.companyName || p.companyId,
    }
  })
  productInfoMap.value = map

  // 刷新绑定产品列表展示
  boundSearchKeyword.value = ''
  boundPage.value = 1
  selectedBoundKeys.value = []

  if (added > 0) message.success(`已添加 ${added} 个产品`)
  else if (duplicateCount > 0) message.warning('所选产品均已添加')
}

// 单行移除：按唯一键删除（不用 index，避免排序/分页后错删）
function removeBoundProduct(record) {
  form.boundProduct = form.boundProduct.filter(
    (p) => boundKey(p.companyId, p.productId) !== record.key
  )
  selectedBoundKeys.value = selectedBoundKeys.value.filter((k) => k !== record.key)
  message.success('已移除')
}

// 批量移除（确认框必须用 onOk：取消/遮罩/ESC 也会 resolve）
function handleBatchRemove() {
  const keys = [...selectedBoundKeys.value]
  if (!keys.length) return
  modal.confirm({
    title: '提示',
    content: `确认移除选中的 ${keys.length} 个产品？`,
    okText: '确认移除',
    okButtonProps: { danger: true },
    cancelText: '取消',
    onOk: () => {
      const keySet = new Set(keys)
      form.boundProduct = form.boundProduct.filter(
        (p) => !keySet.has(boundKey(p.companyId, p.productId))
      )
      selectedBoundKeys.value = []
      message.success(`已移除 ${keys.length} 个产品`)
    },
  })
}

function copyProductId(record) {
  navigator.clipboard?.writeText(String(record.productId))
    .then(() => message.success('已复制'))
    .catch(() => message.warning('复制失败'))
}

async function loadDetail(id) {
  try {
    const res = await getVasConvertStrategyDetail({ id })
    if (res.code === 0 && res.data) {
      const d = res.data
      form.title = d.title || ''
      // 转化服务类型始终写死为事件云存(id=1)，form.serviceId 已在 loadServiceDetail 设置，此处不覆盖
      await nextTick()
      let savedConfigs = []
      try { savedConfigs = JSON.parse(d.serviceConfig || '[]') } catch { savedConfigs = [] }
      savedConfigs.forEach(c => {
        if (c.Config) {
          form.algorithmConfigs[c.AlgorithmType] = { ...form.algorithmConfigs[c.AlgorithmType], ...c.Config }
        }
      })
      form.freeReviewDuration = d.freeReviewDuration ?? ''
      form.unlockPriceCny = fenToYuan(d.unlockPriceCny || 0)
      form.unlockPriceUsd = fenToYuan(d.unlockPriceUsd || 0)
      try { form.appId = JSON.parse(d.appId || '[]') } catch { form.appId = [] }
      try { form.boundProduct = JSON.parse(d.boundProduct || '[]') } catch { form.boundProduct = [] }
      form.status = d.status ?? 1
    }
  } catch { message.error('加载策略详情失败') }
}

async function open(row) {
  editId.value = row?.id || null
  resetForm()
  selectedBoundKeys.value = []
  boundSearchKeyword.value = ''
  boundSearchType.value = '1'
  boundPage.value = 1
  productInfoMap.value = {}
  await loadServiceDetail()
  if (row?.id) {
    await loadDetail(row.id)
  }
  await loadProductInfo()
  drawerVisible.value = true
}

async function handleSubmit() {
  if (!form.title) { message.warning('请输入策略名称'); return }
  if (!form.serviceId) { message.warning('请选择转化服务类型'); return }
  if (form.freeReviewDuration === '' || isNaN(Number(form.freeReviewDuration))) { message.warning('请输入免费回看时长'); return }
  if (form.unlockPriceCny === '' || isNaN(Number(form.unlockPriceCny))) { message.warning('请输入单次解锁定价(国内)'); return }
  if (form.unlockPriceUsd === '' || isNaN(Number(form.unlockPriceUsd))) { message.warning('请输入单次解锁定价(海外)'); return }
  if (!form.appId || form.appId.length === 0) { message.warning('请为适用 App 至少选择一个系统平台-区域'); return }
  if (!form.boundProduct || form.boundProduct.length === 0) { message.warning('请至少添加一个绑定产品'); return }

  const serviceConfig = allDisplayAlgorithms.value.map(algo => ({
    AlgorithmType: algo.AlgorithmType,
    AIIoTName: algo.AIIoTName,
    Config: form.algorithmConfigs[algo.AlgorithmType] || {},
  }))

  const payload = {
    title: form.title,
    serviceId: parseInt(form.serviceId, 10),
    serviceConfig: JSON.stringify(serviceConfig),
    freeReviewDuration: Number(form.freeReviewDuration) || 0,
    unlockPriceCny: yuanToFen(form.unlockPriceCny),
    unlockPriceUsd: yuanToFen(form.unlockPriceUsd),
    appId: JSON.stringify(form.appId),
    boundProduct: JSON.stringify(form.boundProduct),
    status: form.status,
  }

  submitLoading.value = true
  try {
    const res = isEdit.value
      ? await updateVasConvertStrategy({ id: editId.value, ...payload })
      : await createVasConvertStrategy(payload)
    if (res.code !== 0 && res.code !== 200) return
    message.success(isEdit.value ? '更新成功' : '创建成功')
    drawerVisible.value = false
    emit('success')
  } catch { /* 拦截器已弹错误 */ } finally {
    submitLoading.value = false
  }
}

defineExpose({ open })
</script>

<style scoped>
:deep(.ant-form-item-label > label) {
  font-weight: 600;
  color: #303133;
}

.drawer-header {
  display: flex;
  align-items: center;
  gap: 4px;
}

.drawer-close {
  font-size: 14px;
  color: #909399;
  cursor: pointer;
}

.drawer-close:hover {
  color: #303133;
}

.drawer-title {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}

/* 基础信息两列 */
.basic-row {
  display: flex;
  gap: 16px;
}

.basic-item {
  flex: 1;
  min-width: 0;
}

/* 分组标题（参考 TemplateDrawer：左侧蓝色竖条 + 标题） */
.section-title {
  display: flex;
  align-items: center;
  gap: 8px;
}

.section-bar {
  width: 4px;
  height: 18px;
  background: #1677ff;
  border-radius: 2px;
}

/* 两列价格 */
.price-row {
  display: flex;
  gap: 16px;
}

.price-item {
  flex: 1;
  min-width: 0;
}

.currency {
  font-size: 13px;
  color: #909399;
}

/* 服务内容配置分组（参考 TemplateDrawer 关联算法参数配置） */
.service-group {
  border: 1px solid #e5e6eb;
  border-radius: 8px;
  margin-bottom: 16px;
  overflow: hidden;
}

.service-group-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 16px;
  background: #f7f7f8;
  border-bottom: 1px solid #e5e6eb;
}

.service-group-header .dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #faad14;
}

.service-group-body {
  padding: 16px;
}

.model-config-card {
  border: 1px solid #e5e6eb;
  border-radius: 8px;
  margin-bottom: 12px;
  overflow: hidden;
}

.model-config-card:last-child {
  margin-bottom: 0;
}

.model-config-header {
  display: flex;
  align-items: center;
  padding: 10px 16px;
  background: #f7f7f8;
  border-bottom: 1px solid #e5e6eb;
  cursor: pointer;
  user-select: none;
}

.model-config-header:hover {
  background: #f0f0f1;
}

.collapse-arrow {
  display: inline-flex;
  align-items: center;
  transition: transform 0.2s;
  color: #606266;
}

.collapse-arrow.is-collapsed {
  transform: rotate(-90deg);
}

.model-config-body {
  padding: 16px;
}

/* 绑定产品卡片 */
.app-select-wrap {
  margin-bottom: 18px;
}

.bound-card {
  margin-top: 4px;
  background: #fff;
  border: 1px solid #ebeef5;
  border-radius: 8px;
  padding: 12px;
  /* 兜底：任何超长内容都不得把卡片/抽屉撑宽（配合列 ellipsis 截断） */
  min-width: 0;
  overflow: hidden;
}

.bound-header {
  display: flex;
  align-items: center;
  margin-bottom: 10px;
}

.bound-title {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
}

.bound-count {
  font-size: 13px;
  color: #909399;
}

.bound-actions {
  margin-left: auto;
}

/* 绑定产品工具条（查询模式 + 搜索框） */
.bound-toolbar {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
  width: 100%;
  min-width: 0;
}

/* ⚠️ a-select / a-input 的组件根节点是 Fragment，拿不到父组件 scoped 样式的 data-v 属性，
   宽度/flex 必须走内联 :style（查询模式下拉的 100px 写在模板 :style 上） */
.bound-search-wrap {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
}

/* 输入框占位/内容超长不撑破工具条 */
.bound-search-wrap :deep(.ant-input) {
  min-width: 0;
}

.bound-search-icon {
  color: #bfbfbf;
}

/* 绑定产品表格单元格（全部省略号截断，内容不得撑破抽屉） */
.bound-product-name {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: #303133;
}

.bound-pid-cell {
  display: flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
}

.bound-pid {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 12px;
  color: #606266;
}

.bound-copy {
  flex-shrink: 0;
  font-size: 12px;
  color: #909399;
}

.bound-company-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: #303133;
}

.bound-company-id {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 12px;
  color: #909399;
  line-height: 1.4;
}

.status-item {
  margin-top: 16px;
}

.drawer-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}
</style>

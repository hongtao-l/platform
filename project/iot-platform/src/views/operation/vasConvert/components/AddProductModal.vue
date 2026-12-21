<template>
  <a-modal
    v-model:open="show"
    title="添加产品"
    :width="480"
    :mask="{ closable: false }"
    destroy-on-hidden
  >
    <a-form layout="vertical">
      <!-- ① 选择企业：企业名称（模糊查询）/ 企业ID（精准查询）双模式 -->
      <a-form-item label="选择企业" required class="company-item">
        <!-- 布局说明：flex 尺寸只挂在自己的 div 上（模式选择 100px 固定，控件容器占满剩余），
             antd 控件再用内联 width:100% 填满容器 —— 否则长企业名会让 select 根节点按内容撑宽，顶出弹窗 -->
        <div class="company-row">
          <a-select
            v-model:value="companyQueryType"
            :options="companyQueryTypeOptions"
            :style="{ width: '100px', flex: '0 0 100px' }"
            @change="handleQueryTypeChange"
          />
          <div class="company-control">
            <!-- 模式一：企业名称，本地模糊查询下拉单选 -->
            <a-select
              v-if="companyQueryType === '1'"
              v-model:value="selectedCompanyId"
              show-search
              allow-clear
              :filter-option="false"
              :loading="companyLoading"
              :options="companyOptions"
              placeholder="可输入企业名称查询"
              :style="{ width: '100%', minWidth: 0 }"
              @search="handleCompanyNameSearch"
              @open-change="handleCompanyDropdown"
              @change="handleCompanySelect"
            />
            <!-- 模式二：企业ID，输入框精准查询（命中即自动选中） -->
            <a-input
              v-else
              v-model:value="companyIdInput"
              placeholder="请输入完整企业ID"
              allow-clear
              :style="{ width: '100%', minWidth: 0 }"
              @change="handleCompanyIdInput"
            />
          </div>
        </div>
      </a-form-item>

      <!-- 已选企业回显：企业名称 + 企业ID -->
      <div v-if="selectedCompany" class="company-selected">
        <span class="company-selected-label">已选企业</span>
        <span class="company-selected-name">{{ selectedCompany.companyName }}</span>
        <span class="company-selected-id">{{ selectedCompany.companyId }}</span>
      </div>
      <div v-else-if="companyIdMissed" class="company-selected company-selected--miss">
        <InfoCircleOutlined class="company-selected-tip-icon" />
        <span>未找到该企业，请检查企业ID</span>
      </div>

      <!-- ② 选择产品：搜索（名称/ID 双模式）+ 平铺复选列表（前端过滤 + 分页、自动排除已绑定） -->
      <div class="product-section">
        <div class="product-header">
          <span class="required-mark">*</span>
          <span class="product-title">选择产品</span>
          <!-- 已勾选计数：搜索/翻页后已勾选产品可能不在当前可见结果里，用计数兜住认知缺口 -->
          <span v-if="selectedProductIds.length" class="product-selected-count">
            已勾选 {{ selectedProductIds.length }} 个
          </span>
          <a-button
            type="link"
            size="small"
            class="p-0 product-clear"
            :disabled="!selectedProductIds.length"
            @click="clearSelectedProducts"
          >
            <template #icon><ClearOutlined /></template>清空
          </a-button>
        </div>

        <!-- 搜索工具条：与抽屉绑定产品表格同构（模式下拉 100px + 关键字输入框占满剩余），本地过滤无请求 -->
        <div v-if="selectedCompany" class="product-search">
          <a-select
            v-model:value="productSearchType"
            :options="productSearchTypeOptions"
            :style="{ width: '100px', flex: '0 0 100px' }"
            @change="handleProductSearchTypeChange"
          />
          <!-- flex 尺寸只挂在自己的 div 上，antd 输入框用内联 width:100% 填充，避免长关键字把弹窗顶出去 -->
          <div class="product-search-wrap">
            <a-input
              v-model:value="productSearchKeyword"
              allow-clear
              :placeholder="productSearchPlaceholder"
              :style="{ width: '100%', minWidth: 0 }"
              @change="handleProductSearchChange"
            >
              <template #prefix><SearchOutlined class="product-search-icon" /></template>
            </a-input>
          </div>
        </div>

        <a-spin :spinning="productLoading">
          <div v-if="!selectedCompany" class="product-placeholder">
            <InfoCircleOutlined class="product-placeholder-icon" />
            <span>请先选择企业</span>
          </div>
          <template v-else>
            <div v-if="pagedProducts.length" class="product-list">
              <div
                v-for="p in pagedProducts"
                :key="p.productId"
                class="product-row"
                :class="{ 'is-checked': selectedProductIds.includes(p.productId) }"
                @click="toggleProduct(p.productId)"
              >
                <a-checkbox
                  class="product-check"
                  :checked="selectedProductIds.includes(p.productId)"
                  @click.stop
                  @change="() => toggleProduct(p.productId)"
                />
                <span class="product-name" :title="p.productName">{{ p.productName }}</span>
                <span class="product-id" :title="`PID_${p.productId}`">PID_{{ p.productId }}</span>
              </div>
            </div>
            <a-empty
              v-else
              :description="productEmptyText"
              :image="Empty.PRESENTED_IMAGE_SIMPLE"
              class="product-empty"
            />

            <div v-if="filteredProducts.length" class="product-pager">
              <a-pagination
                size="small"
                :show-size-changer="false"
                :current="productPageInfo.currentPage"
                :page-size="PRODUCT_PAGE_SIZE"
                :total="filteredProducts.length"
                :show-total="(t) => `共 ${t} 个产品`"
                @change="handleProductPageChange"
              />
            </div>
          </template>
        </a-spin>

        <div class="product-exclude-tip">已在绑定列表中的产品已自动排除</div>
      </div>
    </a-form>

    <template #footer>
      <a-space>
        <a-button @click="show = false"><template #icon><CloseOutlined /></template>取消</a-button>
        <a-button type="primary" @click="handleConfirm"><template #icon><CheckOutlined /></template>确认添加</a-button>
      </a-space>
    </template>
  </a-modal>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { App, Empty } from 'antdv-next'
import { CheckOutlined, CloseOutlined, ClearOutlined, InfoCircleOutlined, SearchOutlined } from '@antdv-next/icons'
import { getRelatedCompanies } from '@/api/company/cooperation.js'
import { getProductListAPI } from '@/api/productManage/product.js'
import { buildProductPickerList, excludeBoundProducts, paginateList } from '../helper.js'

const { message } = App.useApp()

const show = defineModel('show', { default: false })
const props = defineProps({
  // 抽屉中已绑定的产品 [{ companyId, productId }]，用于「已在绑定列表中的产品已自动排除」
  excludedProducts: { type: Array, default: () => [] },
})
const emit = defineEmits(['confirm'])

const PRODUCT_PAGE_SIZE = 6

// ── 企业选择（数据源沿用 getRelatedCompanies：当前企业 + 下级/合作企业，搜索在前端完成） ──
const companyQueryType = ref('1')
const companyQueryTypeOptions = [
  { label: '企业名称', value: '1' },
  { label: '企业ID', value: '2' },
]
const allCompanies = ref([])               // 关联企业全量 [{ companyId, companyName }]
const companyOptions = ref([])             // 下拉选项（本地过滤结果）
const companyLoading = ref(false)
const selectedCompanyId = ref(undefined)   // 企业名称模式：下拉选中的 companyId
const companyIdInput = ref('')             // 企业ID 模式：输入框内容
const selectedCompany = ref(null)          // { companyId, companyName }
const companyIdMissed = ref(false)

// ── 产品选择 ──
const companyProducts = ref([])            // 当前企业全量产品（含 productId / productName）
const productLoading = ref(false)
const selectedProductIds = ref([])
const productPage = ref(1)

// 产品搜索（2026-10-21 新增）：模式 1 名称模糊 / 模式 2 产品ID 模糊，本地过滤（无接口请求）
const productSearchType = ref('1')
const productSearchTypeOptions = [
  { label: '产品名称', value: '1' },
  { label: '产品ID', value: '2' },
]
const productSearchKeyword = ref('')
const productSearchPlaceholder = computed(() =>
  productSearchType.value === '2' ? '请输入产品ID' : '请输入产品名称'
)

// 排除已绑定产品后的可添加列表（空态判定与候选集裁剪都用它）
const availableProducts = computed(() =>
  excludeBoundProducts(companyProducts.value, props.excludedProducts)
)
// 候选集 = 排除已绑定 → 关键字过滤（纯函数收口，见 helper.buildProductPickerList）
const filteredProducts = computed(() =>
  buildProductPickerList(
    companyProducts.value,
    props.excludedProducts,
    productSearchType.value,
    productSearchKeyword.value
  )
)
// 分页结果（页码越界自动回落到末页，勾选跨页/跨搜索保留）
const productPageInfo = computed(() => paginateList(filteredProducts.value, productPage.value, PRODUCT_PAGE_SIZE))
const pagedProducts = computed(() => productPageInfo.value.rows)

// 空态文案三态：该企业本就没有可添加产品 ／ 有产品但被关键字过滤掉
const productEmptyText = computed(() =>
  availableProducts.value.length ? '未找到匹配的产品' : '该企业暂无可添加产品'
)

function isOk(res) {
  return !!res && (res.code === 0 || res.code === 200)
}

function toCompanyOptions(list) {
  return (list || []).map((c) => ({
    value: c.companyId,
    label: `${c.companyName}（${c.companyId}）`,
    companyId: c.companyId,
    companyName: c.companyName,
  }))
}

// 下拉选项 = 本地过滤结果 + 保证已选企业始终在列表中
// （否则重新搜索后 antd 下拉会回退显示原始 companyId 而不是企业名称）
function buildCompanyOptions(keyword = '') {
  const kw = String(keyword || '').trim().toLowerCase()
  const matched = kw
    ? allCompanies.value.filter((c) => String(c.companyName || '').toLowerCase().includes(kw))
    : allCompanies.value
  const options = toCompanyOptions(matched)
  const cur = selectedCompany.value
  if (cur && !options.some((o) => o.value === cur.companyId)) {
    options.unshift({ value: cur.companyId, label: `${cur.companyName}（${cur.companyId}）`, companyId: cur.companyId, companyName: cur.companyName })
  }
  return options
}

// 关联企业列表只请求一次（数据源不变），后续名称/ID 查询全部在前端完成
async function loadCompanies() {
  if (allCompanies.value.length) {
    companyOptions.value = buildCompanyOptions()
    return
  }
  companyLoading.value = true
  try {
    const res = await getRelatedCompanies()
    if (isOk(res) && res.data) {
      const seen = new Set()
      const list = []
      for (const item of [...(res.data.subCompanies || []), ...(res.data.partnerCompanies || [])]) {
        if (!item.companyId || seen.has(item.companyId)) continue
        seen.add(item.companyId)
        list.push({ companyId: item.companyId, companyName: item.companyName || item.companyId })
      }
      allCompanies.value = list
      companyOptions.value = buildCompanyOptions()
    }
  } catch { /* 拦截器已提示 */ } finally {
    companyLoading.value = false
  }
}

// 重置产品搜索（模式回到名称、清空关键字）—— 换企业/切查询模式时用，避免上一家的关键字静默过滤新企业产品
function resetProductSearch() {
  productSearchType.value = '1'
  productSearchKeyword.value = ''
}

function resetState() {
  companyQueryType.value = '1'
  selectedCompanyId.value = undefined
  companyIdInput.value = ''
  selectedCompany.value = null
  companyIdMissed.value = false
  companyProducts.value = []
  selectedProductIds.value = []
  productPage.value = 1
  resetProductSearch()
}

// 每次打开：重置 + 加载（或复用）关联企业列表
watch(show, (val) => {
  if (!val) return
  resetState()
  loadCompanies()
})

function handleQueryTypeChange() {
  // 切换查询模式：清空已选企业、已加载产品与勾选（统一走函数，避免模板内联赋值因 ref 解包失效）
  selectedCompanyId.value = undefined
  companyIdInput.value = ''
  selectedCompany.value = null
  companyIdMissed.value = false
  companyProducts.value = []
  selectedProductIds.value = []
  productPage.value = 1
  resetProductSearch()
  companyOptions.value = buildCompanyOptions()
}

// 企业名称模糊查询（本地过滤，无需请求）
function handleCompanyNameSearch(keyword) {
  companyOptions.value = buildCompanyOptions(keyword)
}

// 首次展开下拉时兜底加载企业列表
function handleCompanyDropdown(open) {
  if (open) loadCompanies()
}

// 选中企业：记录企业名称 + ID，并按企业加载产品
async function handleCompanySelect(value) {
  if (!value) {
    selectedCompany.value = null
    companyProducts.value = []
    selectedProductIds.value = []
    productPage.value = 1
    return
  }
  const hit = companyOptions.value.find((c) => c.value === value)
  selectedCompany.value = { companyId: value, companyName: hit?.companyName || value }
  companyIdInput.value = ''
  companyIdMissed.value = false
  await loadCompanyProducts(value)
}

// 企业ID 精准查询（本地匹配完整企业ID；命中即自动选中，未命中给出行内提示）
function handleCompanyIdInput() {
  const keyword = String(companyIdInput.value || '').trim().toLowerCase()
  if (!keyword) {
    selectedCompany.value = null
    companyIdMissed.value = false
    companyProducts.value = []
    selectedProductIds.value = []
    productPage.value = 1
    return
  }
  if (selectedCompany.value?.companyId.toLowerCase() === keyword) return
  const hit = allCompanies.value.find((c) => String(c.companyId).toLowerCase() === keyword)
  if (!hit) {
    selectedCompany.value = null
    companyIdMissed.value = true
    companyProducts.value = []
    selectedProductIds.value = []
    productPage.value = 1
    return
  }
  companyIdMissed.value = false
  selectedCompany.value = { companyId: hit.companyId, companyName: hit.companyName }
  companyOptions.value = buildCompanyOptions()
  loadCompanyProducts(hit.companyId)
}

// 加载企业产品（切换企业时重置勾选、页码与产品搜索条件）
async function loadCompanyProducts(companyId) {
  companyProducts.value = []
  selectedProductIds.value = []
  productPage.value = 1
  resetProductSearch()
  productLoading.value = true
  try {
    const res = await getProductListAPI(companyId)
    if (isOk(res) && Array.isArray(res.data)) {
      companyProducts.value = res.data
        .filter((p) => p && p.productId)
        .map((p) => ({
          productId: p.productId,
          productName: p.productName || p.productId,
        }))
    }
  } catch { /* 拦截器已提示 */ } finally {
    productLoading.value = false
  }
}

function toggleProduct(productId) {
  const idx = selectedProductIds.value.indexOf(productId)
  if (idx > -1) selectedProductIds.value.splice(idx, 1)
  else selectedProductIds.value.push(productId)
}

function clearSelectedProducts() {
  selectedProductIds.value = []
}

function handleProductPageChange(page) {
  productPage.value = page
}

// 切换查询模式：模式语义互斥，清空关键字并回到第 1 页（**不清空勾选**）
function handleProductSearchTypeChange() {
  productSearchKeyword.value = ''
  productPage.value = 1
}

// 搜索词变更：本地过滤由 filteredProducts 计算属性完成，这里只回落页码（**不清空勾选**）
// ⚠️ 与抽屉表格的差异：抽屉搜索变更要清空勾选（批量移除只作用于可见结果），
//    弹窗的勾选是「待添加集合」，跨搜索/跨页必须保留，否则先搜 A 勾选、再搜 B 时前面的勾选会被静默丢弃；
//    被过滤掉的已勾选项由标题行「已勾选 N 个」计数兜住。
function handleProductSearchChange() {
  productPage.value = 1
}

function handleConfirm() {
  if (!selectedCompany.value) {
    message.warning('请选择企业')
    return
  }
  if (!selectedProductIds.value.length) {
    message.warning('请至少选择一个产品')
    return
  }
  const { companyId, companyName } = selectedCompany.value
  const products = selectedProductIds.value.map((productId) => {
    const hit = companyProducts.value.find((p) => p.productId === productId)
    return { companyId, companyName, productId, productName: hit?.productName || productId }
  })
  emit('confirm', products)
  show.value = false
}
</script>

<style scoped>
.company-item {
  margin-bottom: 12px;
}

.company-item :deep(.ant-form-item-label) {
  padding-bottom: 4px;
}

/* 一行两段布局：模式选择固定 100px（宽度用内联 style，见下方说明），控件容器独占剩余宽度 */
.company-row {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  min-width: 0;
}

/* ⚠️ 关键坑位：a-select / a-input 的组件根节点是 Fragment，**拿不到父组件 scoped 样式的 data-v 属性**，
   因此 .company-type{width:100px} 这类 scoped 规则对它们完全无效（实测：长企业名会把 select 撑宽顶出弹窗）。
   规则：布局相关的 width / flex / min-width 一律用**内联 :style**，或挂在自己的 div 上；
   只有 :deep() 形式（如 .company-control :deep(.ant-select-content)）才能命中 antd 内部元素。 */
.company-control {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
}

/* 选中项文本超长省略（antdv-next 1.5.x 的选中值容器是 .ant-select-content，兼容旧类名） */
.company-control :deep(.ant-select-content),
.company-control :deep(.ant-select-selection-item) {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* 已选企业回显条 */
.company-selected {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: -4px 0 16px;
  padding: 8px 10px;
  background: #fafafa;
  border: 1px solid #f0f0f0;
  border-radius: 4px;
  font-size: 13px;
  line-height: 1.4;
}

.company-selected-label {
  color: #909399;
  flex-shrink: 0;
}

.company-selected-name {
  font-weight: 600;
  color: #303133;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.company-selected-id {
  color: #909399;
  flex-shrink: 0;
}

.company-selected--miss {
  color: #d48806;
  background: #fffbe6;
  border-color: #ffe58f;
}

.company-selected-tip-icon {
  color: #faad14;
  flex-shrink: 0;
}

/* 选择产品区块 */
.product-section {
  margin-top: 4px;
}

.product-header {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-bottom: 8px;
}

.required-mark {
  color: #ff4d4f;
  font-size: 14px;
  line-height: 1;
}

.product-title {
  font-size: 14px;
  color: #303133;
}

/* 已勾选计数：被搜索过滤掉的已选产品靠它可见，故不随可见列表变化 */
.product-selected-count {
  margin-left: 4px;
  font-size: 12px;
  color: #909399;
}

.product-clear {
  margin-left: auto;
  font-size: 13px;
}

/* 产品搜索工具条：与抽屉绑定产品表格工具条同构（模式固定 100px + 输入框占满剩余） */
.product-search {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  min-width: 0;
  margin-bottom: 8px;
}

/* 同上：a-input 根节点是 Fragment，flex 尺寸只能挂在自己的 div 上 */
.product-search-wrap {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
}

.product-search-wrap :deep(.ant-input) {
  min-width: 0;
}

.product-search-icon {
  color: #bfbfbf;
}

.product-list {
  max-height: 288px;
  overflow-y: auto;
  overflow-x: hidden;
  border: 1px solid #f0f0f0;
  border-radius: 4px;
}

/* 行内布局：复选框 + 产品名称(flex 收缩省略) + 产品ID(定宽省略)，
   全部 min-width:0 + 省略号，避免长名称/长ID 把弹窗内容顶出去 */
.product-row {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 10px 12px;
  border-bottom: 1px solid #f5f5f5;
  font-size: 13px;
  cursor: pointer;
  overflow: hidden;
}

.product-row:last-child {
  border-bottom: none;
}

.product-row:hover {
  background: #fafafa;
}

.product-row.is-checked {
  background: #f0f7ff;
}

.product-check {
  flex-shrink: 0;
  display: flex;
  align-items: center;
}

.product-name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: #303133;
}

.product-id {
  flex-shrink: 0;
  max-width: 45%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 12px;
  color: #909399;
}

.product-placeholder {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 24px 12px;
  border: 1px dashed #e5e6eb;
  border-radius: 4px;
  font-size: 13px;
  color: #909399;
}

.product-placeholder-icon {
  color: #bfbfbf;
}

.product-empty {
  padding: 16px 0;
}

.product-pager {
  display: flex;
  justify-content: flex-end;
  margin-top: 10px;
}

.product-exclude-tip {
  margin-top: 10px;
  font-size: 12px;
  color: #909399;
  line-height: 1.5;
}

.p-0 {
  padding: 0;
}
</style>

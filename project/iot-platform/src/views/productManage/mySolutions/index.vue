<template>
  <hmContainer>
    <!-- 搜索栏 -->
    <a-card variant="borderless" class="mb-12">
      <a-form :model="searchForm" layout="inline">
        <a-form-item>
          <a-space-compact>
            <a-select v-model:value="searchForm.checkProductName" style="width: 100px"
              :options="checkProductNameOptions" />
            <a-input v-model:value="searchForm.productName" allow-clear style="width: 220px"
              :placeholder="searchForm.checkProductName === '2' ? '请输入产品ID' : '请输入产品名称'"
              @press-enter="handleSearch" />
          </a-space-compact>
        </a-form-item>
        <a-form-item>
          <a-select v-model:value="searchForm.status" placeholder="请选择上架状态" allow-clear style="width: 130px"
            :options="statusOptions" />
        </a-form-item>
        <a-form-item>
          <a-space>
            <a-button type="primary" @click="handleSearch"><template #icon><SearchOutlined /></template>搜索</a-button>
            <a-button @click="handleReset"><template #icon><ReloadOutlined /></template>重置</a-button>
          </a-space>
        </a-form-item>
      </a-form>
    </a-card>

    <!-- 列表 -->
    <a-card variant="borderless">
      <div class="flex justify-between items-center mb-16">
        <span class="text-gray text-sm">共 {{ pageTotal }} 个方案</span>
        <a-button v-hasPermi="'product:mySolutions:add'" type="primary" @click="openCreateDrawer">
          <template #icon><PlusOutlined /></template>添加方案
        </a-button>
      </div>
      <a-table :data-source="tableData" :columns="columns" :loading="loading" bordered row-key="solutionId"
        :scroll="{ x: 1400 }" :pagination="tablePagination" @change="handlePageChange">
        <template #bodyCell="{ column, record, index }">
          <template v-if="column.key === 'index'">
            {{ (page - 1) * pageSize + index + 1 }}
          </template>
          <template v-else-if="column.key === 'product'">
            <div class="product-cell">
              <a-tooltip :title="record.productName" :open="(record.productName?.length || 0) > 10 ? undefined : false">
                <a-button type="link" size="small" class="p-0 product-name-btn" @click="toProduct(record)">
                  <template #icon><SettingOutlined /></template>
                  <span class="product-name-text">{{ record.productName }}</span>
                </a-button>
              </a-tooltip>
              <div class="text-gray text-sm product-id">{{ record.productId }}</div>
            </div>
          </template>
          <template v-else-if="column.key === 'status'">
            <a-tag :color="statusColor(record)">{{ statusLabel(record) }}</a-tag>
          </template>
          <template v-else-if="column.key === 'openScope'">
            <a-tag v-if="record.openScope === 1" color="success">公开</a-tag>
            <a-tag v-else color="warning">{{ record.targetMode === 2 ? '指定合作企业' : '仅合作企业' }}</a-tag>
          </template>
          <template v-else-if="column.key === 'hardwarePrice'">
            <span v-if="record.hardwarePrice">¥{{ record.hardwarePrice.toFixed(2) }}</span>
            <span v-else class="text-gray">—</span>
          </template>
          <template v-else-if="column.key === 'adoptCount'">
            <a-button v-if="record.adoptCount" type="link" size="small" class="p-0" @click="showStats(record)"><template #icon><SettingOutlined /></template>{{ record.adoptCount }}</a-button>
            <span v-else>0</span>
          </template>
          <template v-else-if="column.key === 'rejectReason'">
            <a-tooltip v-if="record.status === 0 && record.rejectReason" :title="record.rejectReason" :mouse-enter-delay="300">
              <span class="reject-reason-text">{{ record.rejectReason.length > 10 ? record.rejectReason.slice(0, 10) + '...' : record.rejectReason }}</span>
            </a-tooltip>
            <span v-else class="text-gray">—</span>
          </template>
          <template v-else-if="column.key === 'action'">
            <template v-if="record.status === 1">
              <a-button v-hasPermi="'product:mySolutions:edit'" type="link" size="small" class="mr-10" @click="editSolution(record)"><template #icon><EditOutlined /></template>编辑</a-button>
              <a-button type="link" size="small" danger class="mr-10" @click="handleRemove(record)"><template #icon><ArrowDownOutlined /></template>下架</a-button>
              <a-button type="link" size="small" class="mr-10" @click="showStats(record)"><template #icon><AccountBookOutlined /></template>统计</a-button>
              <a-button type="link" size="small" @click="adoptSolution(record)"><template #icon><CheckOutlined /></template>选用方案</a-button>
            </template>
            <template v-else-if="record.status === 0">
              <template v-if="record.rejectReason">
                <a-button v-hasPermi="'product:mySolutions:edit'" type="link" size="small" class="mr-10" @click="editSolution(record)"><template #icon><EditOutlined /></template>编辑</a-button>
                <a-button type="link" size="small" @click="handleResubmit(record)"><template #icon><ReloadOutlined /></template>重新提交</a-button>
              </template>
              <span v-else class="text-gray">—</span>
            </template>
            <template v-else-if="record.status === 2">
              <a-button v-hasPermi="'product:mySolutions:edit'" type="link" size="small" class="mr-10" @click="editSolution(record)"><template #icon><EditOutlined /></template>编辑</a-button>
              <a-button type="link" size="small" class="mr-10" @click="showStats(record)"><template #icon><AccountBookOutlined /></template>统计</a-button>
              <a-button type="link" size="small" class="mr-10" @click="handleResubmit(record)"><template #icon><ReloadOutlined /></template>重新上架</a-button>
              <a-button type="link" size="small" @click="adoptSolution(record)"><template #icon><CheckOutlined /></template>选用方案</a-button>
            </template>
          </template>
        </template>
      </a-table>
    </a-card>

    <!-- 编辑抽屉 -->
    <a-drawer v-model:open="editVisible" :title="`编辑方案 — ${currentEditRow?.productName || ''}`" :size="550"
      destroy-on-hidden>
      <a-form v-if="editForm" :model="editForm" :label-col="{ span: 6 }" :wrapper-col="{ span: 18 }"
        class="listing-form">
        <!-- 产品信息 -->
        <div class="info-box mb-16">
          <div class="info-row"><span class="info-label">产品名称</span><span>{{ currentEditRow?.productName }}</span></div>
          <div class="info-row"><span class="info-label">产品ID</span><span>{{ currentEditRow?.productId }}</span></div>
        </div>
        <a-divider />
        <!-- 方案信息 -->
        <a-form-item label="方案描述">
          <a-textarea v-model:value="editForm.description" :rows="4" placeholder="方案适用场景、核心优势等"
            :maxlength="500" show-count />
        </a-form-item>
        <a-form-item label="技术参数">
          <a-textarea v-model:value="editForm.techParams" :rows="3" placeholder="硬件规格、功耗、工作温度等"
            :maxlength="500" show-count />
        </a-form-item>
        <a-form-item label="方案图片">
          <div>
            <uploadImage v-model="editImages" :limit="9" />
          </div>
        </a-form-item>
        <a-form-item label="方案文档">
          <div>
            <uploadImage v-model="editDocs" :limit="5" :accept="'.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx'"
              list-type="text" />
          </div>
        </a-form-item>
        <a-form-item label="硬件定价（元）">
          <a-input-number v-model:value="editForm.hardwarePrice" :min="0" :precision="2" style="width: 200px" />
        </a-form-item>
        <a-form-item label="联系方式">
          <a-input v-model:value="editForm.contactInfo" placeholder="方案咨询联系方式" />
        </a-form-item>
        <a-divider />
        <a-form-item label="开放范围">
          <a-radio-group v-model:value="editForm.openScope" :options="openScopeOptions" />
        </a-form-item>
        <a-form-item v-if="editForm.openScope === 2" label="定向范围">
          <a-radio-group v-model:value="editForm.targetMode" :options="targetModeOptions" />
        </a-form-item>
        <a-form-item v-if="editForm.openScope === 2 && editForm.targetMode === 2" label="合作企业">
          <a-select v-model:value="editForm.enterpriseIds" mode="multiple" show-search allow-clear
            :options="editCompanyOptions" :field-names="{ label: 'partnerCompanyName', value: 'partnerCompanyId' }"
            :option-filter-prop="['partnerCompanyName', 'partnerCompanyId']" placeholder="输入企业名称搜索"
            :loading="editCompanyLoading" style="width: 100%" />
        </a-form-item>
        <div class="flex justify-end gap-12 pt-16 border-t">
          <a-button @click="editVisible = false"><template #icon><CloseOutlined /></template>取消</a-button>
          <a-button type="primary" :loading="saving" @click="handleSaveEdit"><template #icon><SaveOutlined /></template>保存</a-button>
        </div>
      </a-form>
    </a-drawer>

    <!-- 添加方案抽屉（两阶段） -->
    <a-drawer v-model:open="showCreateDrawer" title="添加方案" :size="550" destroy-on-hidden :mask="{ closable: false }">
      <!-- 阶段一：选择自研已发布产品 -->
      <template v-if="createStep === 1">
        <a-form :label-col="{ span: 6 }" :wrapper-col="{ span: 18 }">
          <a-form-item label="选择产品" required>
            <a-select v-model:value="createProductId" show-search allow-clear placeholder="请选择自研已发布产品"
              style="width: 100%" :loading="createProductsLoading" :options="createProductSelectOptions"
              :option-filter-prop="['label']" />
          </a-form-item>
          <div class="flex justify-end gap-12 pt-16 border-t">
            <a-button @click="showCreateDrawer = false"><template #icon><CloseOutlined /></template>取消</a-button>
            <a-button type="primary" :disabled="!createProductId" @click="createStep = 2"><template #icon><ArrowRightOutlined /></template>下一步</a-button>
          </div>
        </a-form>
      </template>
      <!-- 阶段二：方案信息 -->
      <template v-else>
        <a-form :model="createForm" :label-col="{ span: 6 }" :wrapper-col="{ span: 18 }" class="listing-form">
          <div class="info-box mb-16">
            <div class="info-row"><span class="info-label">产品名称</span><span>{{ selectedCreateProduct?.productName }}</span></div>
            <div class="info-row"><span class="info-label">产品ID</span><span>{{ selectedCreateProduct?.productId }}</span></div>
          </div>
          <a-divider />
          <a-form-item label="方案描述" required>
            <a-textarea v-model:value="createForm.description" :rows="4" placeholder="方案适用场景、核心优势等"
              :maxlength="500" show-count />
          </a-form-item>
          <a-form-item label="技术参数">
            <a-textarea v-model:value="createForm.techParams" :rows="3" placeholder="硬件规格、功耗、工作温度等"
              :maxlength="500" show-count />
          </a-form-item>
          <a-form-item label="方案图片">
            <div>
              <uploadImage v-model="createImages" :limit="9" />
            </div>
          </a-form-item>
          <a-form-item label="方案文档">
            <div>
              <uploadImage v-model="createDocs" :limit="5" :accept="'.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx'"
                list-type="text" />
            </div>
          </a-form-item>
          <a-form-item label="硬件定价（元）">
            <a-input-number v-model:value="createForm.hardwarePrice" :min="0" :precision="2" style="width: 200px" />
          </a-form-item>
          <a-form-item label="联系方式">
            <a-input v-model:value="createForm.contactInfo" placeholder="方案咨询联系方式" />
          </a-form-item>
          <a-divider />
          <a-form-item label="开放范围">
            <a-radio-group v-model:value="createForm.openScope" :options="openScopeOptions" />
          </a-form-item>
          <a-form-item v-if="createForm.openScope === 2" label="定向范围">
            <a-radio-group v-model:value="createForm.targetMode" :options="targetModeOptions" />
          </a-form-item>
          <a-form-item v-if="createForm.openScope === 2 && createForm.targetMode === 2" label="合作企业">
            <a-select v-model:value="createForm.enterpriseIds" mode="multiple" show-search allow-clear
              :options="editCompanyOptions" :field-names="{ label: 'partnerCompanyName', value: 'partnerCompanyId' }"
              :option-filter-prop="['partnerCompanyName', 'partnerCompanyId']" placeholder="输入企业名称搜索"
              :loading="editCompanyLoading" style="width: 100%" />
          </a-form-item>
          <div class="flex justify-end gap-12 pt-16 border-t">
            <a-button @click="createStep = 1"><template #icon><ArrowLeftOutlined /></template>上一步</a-button>
            <a-button @click="showCreateDrawer = false"><template #icon><CloseOutlined /></template>取消</a-button>
            <a-button type="primary" :loading="creating" @click="handleCreateSolution"><template #icon><CheckOutlined /></template>提交上架申请</a-button>
          </div>
        </a-form>
      </template>
    </a-drawer>

    <!-- 选用方案弹窗 -->
    <a-modal v-model:open="adoptVisible" title="选用方案产品" :width="450"
      @after-close="adoptForm.derivedProductName = ''">
      <a-descriptions :items="adoptItems" :column="1" bordered size="small" />
      <a-form class="mt-16" :label-col="{ span: 6 }" :wrapper-col="{ span: 18 }">
        <a-form-item label="派生产品名称" required>
          <a-input v-model:value="adoptForm.derivedProductName" placeholder="请输入派生产品名称" />
        </a-form-item>
      </a-form>
      <template #footer>
        <a-space>
          <a-button @click="adoptVisible = false"><template #icon><CloseOutlined /></template>取消</a-button>
          <a-button type="primary" :loading="adopting" @click="handleAdopt"><template #icon><CheckOutlined /></template>确认选用</a-button>
        </a-space>
      </template>
    </a-modal>

    <!-- 统计抽屉 -->
    <a-drawer v-model:open="statsVisible" :title="`方案使用统计 - ${statsData?.productName || ''}`" :size="860"
      destroy-on-hidden>
      <a-spin :spinning="statsLoading" class="stats-drawer">
        <template v-if="statsData">
          <!-- 统计卡片 -->
          <div class="stats-cards">
            <div class="stats-card stats-card--green">
              <div class="stats-card__label">选用企业</div>
              <div class="stats-card__value">{{ statsData.totalEnterprises }}<span class="stats-card__unit">家</span></div>
            </div>
            <div class="stats-card stats-card--blue">
              <div class="stats-card__label">License 总数</div>
              <div class="stats-card__value">{{ statsData.totalAuthCount.toLocaleString() }}</div>
            </div>
            <div class="stats-card stats-card--orange">
              <div class="stats-card__label">设备总数</div>
              <div class="stats-card__value">{{ statsData.totalDeviceCount.toLocaleString() }}</div>
            </div>
          </div>

          <!-- 选用企业明细 -->
          <div class="stats-section-header">
            <span class="stats-section-title">选用企业明细</span>
          </div>

          <a-table :data-source="statsData.enterpriseList || []" :columns="statsColumns" bordered size="small"
            table-layout="fixed" row-key="adoptedAt" :pagination="statsTablePagination" @change="handleStatsPageChange">
            <template #bodyCell="{ column, record }">
              <template v-if="column.key === 'company'">
                <div class="company-cell">
                  <div class="company-name" :title="record.companyName">{{ record.companyName || '—' }}</div>
                  <div class="company-id" :title="record.companyId">{{ record.companyId }}</div>
                </div>
              </template>
              <template v-else-if="column.key === 'derivedProduct'">
                <div class="company-cell">
                  <div class="company-name" :title="record.derivedProductName">{{ record.derivedProductName }}</div>
                  <div class="company-id" :title="record.derivedProductId">{{ record.derivedProductId }}</div>
                </div>
              </template>
              <template v-else-if="column.key === 'authCount'">
                <strong>{{ record.authCount }}</strong>
              </template>
              <template v-else-if="column.key === 'deviceCount'">
                <strong>{{ record.deviceCount }}</strong>
              </template>
              <template v-else-if="column.key === 'adoptedAt'">
                {{ fmtUnix(record.adoptedAt) }}
              </template>
            </template>
          </a-table>
        </template>
      </a-spin>
    </a-drawer>
  </hmContainer>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { App } from 'antdv-next'
import { PlusOutlined, AccountBookOutlined, ArrowDownOutlined, ArrowLeftOutlined, ArrowRightOutlined, CheckOutlined, CloseOutlined, EditOutlined, ReloadOutlined, SaveOutlined, SearchOutlined, SettingOutlined } from '@antdv-next/icons'
import { getMySolutionListAPI, removeSolutionAPI, updateSolutionAPI, resubmitSolutionAPI, getSolutionUsageStatsAPI, adoptEcosystemSolutionAPI, submitEcosystemSolutionAPI } from '@/api/productManage/ecosystem.js'
import { getProductList } from '@/api/productManage/product.js'
import { getCooperationCompanyList, getRelatedCompanies } from '@/api/company/cooperation.js'
import { useAppStore } from '@/stores/app'
import { fmtUnix } from '@/utils'
import uploadImage from '@/components/upload/uploadImage.vue'

const { message, modal } = App.useApp()
const router = useRouter()

const loading = ref(false), tableData = ref([]), page = ref(1), pageSize = ref(10), pageTotal = ref(0)
const searchForm = reactive({ productName: '', checkProductName: '1', status: undefined })
const editVisible = ref(false), saving = ref(false), editForm = ref(null), currentEditRow = ref(null)
const editImages = ref([])  // 已上传图片 URL 数组
const editDocs = ref([])    // 已上传文档 URL 数组
const editCompanyOptions = ref([]), editCompanyLoading = ref(false)

// ===== 添加方案（两阶段抽屉） =====
const showCreateDrawer = ref(false), createStep = ref(1), creating = ref(false)
const createProductId = ref('')
const createProductOptions = ref([]), createProductsLoading = ref(false)
const createImages = ref([]), createDocs = ref([])
const createForm = reactive({ description: '', techParams: '', hardwarePrice: 0, contactInfo: '', openScope: 2, targetMode: 1, enterpriseIds: [] })
const selectedCreateProduct = computed(() => createProductOptions.value.find(p => p.productId === createProductId.value) || null)

// ===== 选用方案 =====
const adoptVisible = ref(false), adopting = ref(false), adoptRow = ref(null)
const adoptForm = reactive({ derivedProductName: '' })

const statsVisible = ref(false), statsLoading = ref(false), statsData = ref(null)
const statsPage = ref(1), statsPageSize = ref(10)

// a-table 内置分页（纯配置，翻页事件统一由表格 @change 触发）
const tablePagination = computed(() => ({
  current: page.value,
  pageSize: pageSize.value,
  total: pageTotal.value,
  showSizeChanger: true,
  showQuickJumper: true,
  showTotal: (t) => `共 ${t} 条`,
}))

const statsTablePagination = computed(() => ({
  current: statsPage.value,
  pageSize: statsPageSize.value,
  total: statsData.value?.enterpriseList?.length || 0,
  showSizeChanger: true,
  showTotal: (t) => `共 ${t} 条`,
}))

const checkProductNameOptions = [
  { label: '产品名称', value: '1' },
  { label: '产品ID', value: '2' },
]
const statusOptions = [
  { label: '待审核', value: 0 },
  { label: '已上架', value: 1 },
  { label: '已驳回', value: 3 },
  { label: '已下架', value: 2 },
]
const openScopeOptions = [
  { label: '公开（所有人可见）', value: 1 },
  { label: '定向开放', value: 2 },
]
const targetModeOptions = [
  { label: '仅合作企业可见', value: 1 },
  { label: '指定合作企业可见', value: 2 },
]

const columns = [
  { key: 'index', title: '序号', width: 70, align: 'center' },
  { key: 'product', title: '产品信息', width: 180 },
  { key: 'categoryPath', title: '产品类目', dataIndex: 'categoryPath', width: 150 },
  { key: 'status', title: '上架状态', width: 90 },
  { key: 'openScope', title: '开放范围', width: 130 },
  { key: 'hardwarePrice', title: '硬件定价', width: 110 },
  { key: 'adoptCount', title: '选用企业数', width: 110, align: 'center' },
  { key: 'totalAuthCount', title: 'License总数', dataIndex: 'totalAuthCount', width: 110, align: 'center' },
  { key: 'totalDeviceCount', title: '设备总数', dataIndex: 'totalDeviceCount', width: 100, align: 'center' },
  { key: 'rejectReason', title: '驳回原因', dataIndex: 'rejectReason', width: 120, ellipsis: true },
  { key: 'listedAt', title: '上架时间', dataIndex: 'listedAt', width: 170 },
  { key: 'action', title: '操作', width: 230, fixed: 'right' },
]

const statsColumns = [
  { key: 'company', title: '选用企业', width: 180 },
  { key: 'derivedProduct', title: '派生产品', width: 180 },
  { key: 'adoptedAt', title: '选用时间', dataIndex: 'adoptedAt', width: 170 },
  { key: 'authCount', title: 'License总数', width: 110, align: 'right' },
  { key: 'deviceCount', title: '设备总数', width: 90, align: 'right' },
]

const adoptItems = computed(() => [
  { key: 'productName', label: '方案产品', content: adoptRow.value?.productName || '—' },
  { key: 'companyName', label: '方案商', content: adoptRow.value?.companyName || '—' },
])

const createProductSelectOptions = computed(() =>
  createProductOptions.value.map(p => ({ label: `${p.productName}（${p.productId}）`, value: p.productId }))
)

onMounted(() => getList())

async function getList() {
  loading.value = true
  try {
    const params = { page: page.value, pageSize: pageSize.value, status: searchForm.status }
    if (searchForm.productName) { if (searchForm.checkProductName === '2') params.productId = searchForm.productName; else params.productName = searchForm.productName }
    const res = await getMySolutionListAPI(params)
    if (res.code === 0) { tableData.value = res.data?.list || []; pageTotal.value = res.data?.page?.totalCount || 0 }
  } finally { loading.value = false }
}
function handlePageChange(pager) { page.value = pager.current; pageSize.value = pager.pageSize; getList() }
function handleStatsPageChange(pager) { statsPage.value = pager.current; statsPageSize.value = pager.pageSize }
function handleSearch() { page.value = 1; getList() }
function handleReset() { searchForm.productName = ''; searchForm.checkProductName = '1'; searchForm.status = undefined; page.value = 1; getList() }
function statusColor(row) {
  if (row.status === 1) return 'success'
  if (row.status === 2) return 'error'
  return row.rejectReason ? 'error' : 'warning'
}
function statusLabel(row) { return row.status === 1 ? '已上架' : row.status === 2 ? '已下架' : row.rejectReason ? '已驳回' : '待审核' }
function toProduct(row) { router.push({ path: '/product/info', query: { productId: row.productId } }) }
function editSolution(row) {
  currentEditRow.value = row
  editForm.value = {
    solutionId: row.solutionId,
    description: row.description || '',
    techParams: row.techParams || '',
    hardwarePrice: row.hardwarePrice || 0,
    contactInfo: row.contactInfo || '',
    openScope: row.openScope || 2,
    targetMode: row.targetMode || 1,
    enterpriseIds: row.enterpriseIds || [],
  }
  editImages.value = row.images || []
  editDocs.value = row.documents || []
  loadEditCompanies(row.enterpriseIds || [])
  editVisible.value = true
}
async function loadEditCompanies(preSelectedIds = []) {
  editCompanyLoading.value = true
  try {
    // 合作企业分页列表：传大 pageSize 避免截断，确保下拉可选企业完整
    const res = await getCooperationCompanyList({ page: 1, pageSize: 100 })
    let list = res.code === 0 ? (res.data?.list || []) : []
    // 把已选中的企业也加入列表，确保下拉显示名称而非 ID
    // （已选企业可能不在当前企业建立过合作关系的列表中，用 getRelatedCompanies 全量补齐名称）
    if (preSelectedIds.length > 0) {
      const existingIds = new Set(list.map(c => c.partnerCompanyId))
      const missing = preSelectedIds.filter(id => !existingIds.has(id))
      if (missing.length > 0) {
        const detailRes = await getRelatedCompanies()
        if (detailRes.code === 0) {
          const related = detailRes.data?.partnerCompanies || []
          for (const id of missing) {
            const found = related.find(r => r.companyId === id)
            if (found) list.unshift({ partnerCompanyId: id, partnerCompanyName: found.companyName || id })
          }
        }
      }
    }
    editCompanyOptions.value = list
  } finally { editCompanyLoading.value = false }
}
async function handleSaveEdit() {
  if (editForm.value.openScope === 2 && editForm.value.targetMode === 2 && (!editForm.value.enterpriseIds || editForm.value.enterpriseIds.length === 0)) {
    message.warning('指定合作企业可见时请至少选择一家合作企业')
    return
  }
  saving.value = true
  try {
    const payload = {
      ...editForm.value,
      images: editImages.value,
      documents: editDocs.value,
    }
    // 公开范围或「仅合作企业可见」时强制清空企业列表
    if (payload.openScope === 1 || payload.targetMode === 1) {
      payload.enterpriseIds = []
    }
    const res = await updateSolutionAPI(payload)
    if (res.code === 0) { message.success('保存成功'); editVisible.value = false; getList() }
  } finally { saving.value = false }
}

// ===== 添加方案 =====
// 抽屉打开时加载候选产品（自研已发布 + 未在生态方案库）
async function loadCreateProducts() {
  createProductsLoading.value = true
  try {
    const [productRes, solutionRes] = await Promise.all([
      // 方案商暂只支持旧版产品：候选产品为旧版方案产品（productKind=1, modelVersion=1）
      getProductList({ page: 1, pageSize: 100, productKind: 1, productStatus: 4, modelVersion: 1 }),
      getMySolutionListAPI({ page: 1, pageSize: 100 }),
    ])
    const allProducts = productRes.code === 0 ? (productRes.data?.list || []) : []
    const listedIds = new Set((solutionRes.code === 0 ? (solutionRes.data?.list || []) : []).map(s => s.productId))
    createProductOptions.value = allProducts.filter(p => !listedIds.has(p.productId))
  } finally { createProductsLoading.value = false }
}
function openCreateDrawer() {
  createStep.value = 1
  createProductId.value = ''
  createForm.description = ''
  createForm.techParams = ''
  createForm.hardwarePrice = 0
  createForm.contactInfo = ''
  createForm.openScope = 2
  createForm.targetMode = 1
  createForm.enterpriseIds = []
  createImages.value = []
  createDocs.value = []
  showCreateDrawer.value = true
  loadCreateProducts()
  // 添加方案抽屉的「定向开放→合作企业」下拉也依赖 editCompanyOptions，
  // 必须先加载合作企业列表，否则接口不触发、下拉无数据
  loadEditCompanies([])
}
async function handleCreateSolution() {
  if (!createForm.description) { message.warning('请填写方案描述'); return }
  if (createForm.openScope === 2 && createForm.targetMode === 2 && (!createForm.enterpriseIds || createForm.enterpriseIds.length === 0)) {
    message.warning('指定合作企业可见时请至少选择一家合作企业')
    return
  }
  creating.value = true
  try {
    const payload = {
      productId: createProductId.value,
      description: createForm.description,
      techParams: createForm.techParams,
      images: createImages.value,
      documents: createDocs.value,
      hardwarePrice: createForm.hardwarePrice,
      contactInfo: createForm.contactInfo,
      openScope: createForm.openScope,
      targetMode: createForm.targetMode,
      // 公开或「仅合作企业可见」时企业列表为空
      enterpriseIds: createForm.openScope === 1 || createForm.targetMode === 1 ? [] : createForm.enterpriseIds,
    }
    const res = await submitEcosystemSolutionAPI(payload)
    if (res.code === 0) {
      message.success('已提交上架申请，请等待平台审核')
      showCreateDrawer.value = false
      getList()
    }
  } finally { creating.value = false }
}

// ===== 选用方案 =====
function adoptSolution(row) { adoptRow.value = row; adoptForm.derivedProductName = ''; adoptVisible.value = true }
async function handleAdopt() {
  if (!adoptForm.derivedProductName) { message.warning('请输入派生产品名称'); return }
  adopting.value = true
  try {
    const res = await adoptEcosystemSolutionAPI({ solutionId: adoptRow.value.solutionId, derivedProductName: adoptForm.derivedProductName })
    if (res.code === 0) {
      message.success('选用成功，已创建派生产品「' + adoptForm.derivedProductName + '」')
      adoptVisible.value = false
      router.push({ path: '/product' })
    } else {
      message.warning(res.message || '选用失败')
    }
  } finally { adopting.value = false }
}
function handleRemove(row) {
  modal.confirm({
    title: '下架确认',
    content: '确认下架该方案？下架后新企业将无法选用，已选用的企业不受影响。',
    okText: '确认下架',
    okButtonProps: { danger: true },
    cancelText: '取消',
    onOk: async () => {
      const res = await removeSolutionAPI({ solutionId: row.solutionId })
      if (res.code === 0) { message.success('已下架'); getList() }
    },
  })
}
async function handleResubmit(row) {
  const res = await resubmitSolutionAPI({ solutionId: row.solutionId })
  if (res.code === 0) { message.success('已重新提交上架申请'); getList() }
}
async function showStats(row) {
  statsVisible.value = true
  statsLoading.value = true
  statsData.value = null
  statsPage.value = 1
  try {
    const res = await getSolutionUsageStatsAPI(row.solutionId)
    if (res.code === 0) statsData.value = res.data
  } finally { statsLoading.value = false }
}
</script>

<style scoped>
.my-solutions-page { padding: 0; }
.text-gray { color: #909399; }
.text-sm { font-size: 12px; }
.listing-form { padding: 0 8px; }
.info-box { background: #f5f7fa; border-radius: 6px; padding: 12px 16px; }
.info-row { display: flex; line-height: 28px; font-size: 13px; }
.info-label { width: 70px; color: #909399; flex-shrink: 0; }

/* 统计抽屉 */
.stats-drawer { padding: 8px 4px; }

.stats-cards {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
  margin-bottom: 24px;
}

.stats-card {
  border-radius: 8px;
  padding: 20px 24px;
}
.stats-card--green { background: #f0f9eb; }
.stats-card--blue  { background: #ecf5ff; }
.stats-card--orange { background: #fdf6ec; }

.stats-card__label {
  font-size: 13px;
  color: #909399;
  margin-bottom: 8px;
}
.stats-card__value {
  font-size: 28px;
  font-weight: 700;
  line-height: 1;
}
.stats-card--green .stats-card__value  { color: #67c23a; }
.stats-card--blue .stats-card__value   { color: #409eff; }
.stats-card--orange .stats-card__value { color: #e6a23c; }
.stats-card__unit {
  font-size: 16px;
  font-weight: 400;
  margin-left: 2px;
}

.stats-section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}
.stats-section-title {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
}

.product-cell {
  width: 100%;
  min-width: 0;
  overflow: hidden;
}

.product-name-btn {
  max-width: 100%;
}

.product-name-text {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  text-align: left;
}

.product-id {
  line-height: 20px;
  word-break: break-all;
}

.company-cell { line-height: 1.4; min-width: 0; overflow: hidden; }
.company-name { font-size: 13px; color: #303133; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.company-id { font-size: 12px; color: #909399; margin-top: 2px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.reject-reason-text {
  font-size: 12px;
  color: #f56c6c;
  cursor: pointer;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 100%;
}
</style>

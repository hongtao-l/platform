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
              :placeholder="searchForm.checkProductName === '2' ? '请输入产品ID' : '请输入产品名称'" @press-enter="handleSearch" />
          </a-space-compact>
        </a-form-item>
        <a-form-item>
          <a-input v-model:value="searchForm.companyName" placeholder="搜索方案商" allow-clear style="width: 200px"
            @press-enter="handleSearch" />
        </a-form-item>
        <a-form-item>
          <a-select v-model:value="searchForm.auditStatus" placeholder="请选择审核状态" allow-clear style="width: 120px"
            :options="auditStatusOptions" />
        </a-form-item>
        <a-form-item>
          <a-range-picker :placeholder="['提交开始时间', '提交结束时间']" v-model:value="searchForm.dateRange" value-format="x" style="width: 260px" />
        </a-form-item>
        <a-form-item>
          <a-space>
            <a-button type="primary" @click="handleSearch"><template #icon>
                <SearchOutlined />
              </template>查询</a-button>
            <a-button @click="handleReset"><template #icon>
                <ReloadOutlined />
              </template>重置</a-button>
          </a-space>
        </a-form-item>
      </a-form>
    </a-card>

    <!-- 列表 -->
    <a-card variant="borderless">
      <a-table :data-source="tableData" :columns="columns" :loading="loading" bordered row-key="auditId"
        :scroll="{ x: 1300 }" :pagination="tablePagination" @change="handlePageChange">
        <template #bodyCell="{ column, record, index }">
          <template v-if="column.key === 'index'">
            {{ (page - 1) * pageSize + index + 1 }}
          </template>
          <template v-else-if="column.key === 'product'">
            <div class="product-cell">
              <a-tooltip :title="record.productName" :open="record.productName?.length > 10 ? undefined : false">
                <a-button type="link" size="small" class="p-0 product-name-btn" @click="toDetail(record)">
                  <template #icon>
                    <SettingOutlined />
                  </template>
                  <span class="product-name-text">{{ record.productName }}</span>
                </a-button>
              </a-tooltip>
              <div class="text-gray text-sm product-id">{{ record.productId }}</div>
            </div>
          </template>
          <template v-else-if="column.key === 'openScope'">
            <a-tag v-if="record.openScope === 1" color="success">公开</a-tag>
            <a-tag v-else color="warning">{{ record.targetMode === 2 ? '指定合作企业' : '仅合作企业' }}</a-tag>
          </template>
          <template v-else-if="column.key === 'hardwarePrice'">
            <span v-if="record.hardwarePrice">¥{{ record.hardwarePrice.toFixed(2) }}</span>
            <span v-else class="text-gray">—</span>
          </template>
          <template v-else-if="column.key === 'auditStatus'">
            <a-tag :color="auditTagColor(record.auditStatus)">{{ auditLabel(record.auditStatus) }}</a-tag>
          </template>
          <template v-else-if="column.key === 'action'">
            <a-button type="link" size="small" class="mr-8" @click="toDetail(record)"><template #icon>
                <EyeOutlined />
              </template>查看</a-button>
            <template v-if="record.auditStatus === 1">
              <a-button type="link" size="small" class="mr-8" @click="handleApprove(record)"><template #icon>
                  <CheckOutlined />
                </template>通过</a-button>
              <a-button type="link" size="small" danger @click="handleReject(record)"><template #icon>
                  <CloseOutlined />
                </template>驳回</a-button>
            </template>
          </template>
        </template>
      </a-table>
    </a-card>

    <!-- 驳回弹窗 -->
    <a-modal v-model:open="rejectVisible" title="驳回上架申请" :width="420">
      <a-form :model="rejectForm" :label-col="{ span: 6 }" :wrapper-col="{ span: 18 }">
        <a-form-item label="方案产品">{{ rejectForm.productName }}</a-form-item>
        <a-form-item label="驳回原因" required>
          <a-textarea v-model:value="rejectForm.reason" :rows="3" placeholder="请输入驳回原因" />
        </a-form-item>
      </a-form>
      <template #footer>
        <a-space>
          <a-button @click="rejectVisible = false"><template #icon>
              <CloseOutlined />
            </template>取消</a-button>
          <a-button type="primary" danger :loading="rejecting" @click="handleRejectConfirm"><template #icon>
              <CloseOutlined />
            </template>确认驳回</a-button>
        </a-space>
      </template>
    </a-modal>
  </hmContainer>
</template>

<script setup>
import { CheckOutlined, CloseOutlined, EyeOutlined, ReloadOutlined, SearchOutlined, SettingOutlined } from '@antdv-next/icons'

import { ref, reactive, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { App } from 'antdv-next'
import { getEcosystemSolutionAuditListAPI } from '@/api/productManage/ecosystem.js'
import { getProductAudits } from '@/api/productManage/product.js'

const { message } = App.useApp()
const router = useRouter()
const loading = ref(false), tableData = ref([]), page = ref(1), pageSize = ref(10), pageTotal = ref(0)
const searchForm = reactive({ productName: '', checkProductName: '1', companyName: '', auditStatus: undefined, dateRange: null })
const rejectVisible = ref(false), rejecting = ref(false)
const rejectForm = reactive({ auditId: 0, productName: '', reason: '' })

// a-table 内置分页（纯配置，翻页事件统一由表格 @change 触发）
const tablePagination = computed(() => ({
  current: page.value,
  pageSize: pageSize.value,
  total: pageTotal.value,
  showSizeChanger: true,
  showQuickJumper: true,
  showTotal: (t) => `共 ${t} 条`,
}))

const checkProductNameOptions = [
  { label: '产品名称', value: '1' },
  { label: '产品ID', value: '2' },
]
const auditStatusOptions = [
  { label: '待审核', value: 1 },
  { label: '已通过', value: 2 },
  { label: '已驳回', value: 3 },
]

const columns = [
  { key: 'index', title: '序号', width: 60, align: 'center' },
  { key: 'product', title: '方案产品信息', width: 200 },
  { key: 'categoryPath', title: '产品类目', dataIndex: 'categoryPath', width: 150 },
  { key: 'companyName', title: '方案商', dataIndex: 'companyName', width: 160 },
  { key: 'openScope', title: '开放范围', width: 130 },
  { key: 'hardwarePrice', title: '硬件定价', width: 110 },
  { key: 'auditStatus', title: '审核状态', width: 90 },
  { key: 'submittedAt', title: '提交时间', dataIndex: 'submittedAt', width: 170 },
  { key: 'auditedAt', title: '审核时间', dataIndex: 'auditedAt', width: 170 },
  { key: 'action', title: '操作', width: 170, fixed: 'right' },
]

onMounted(() => getList())

async function getList() {
  loading.value = true
  try {
    const params = { page: page.value, pageSize: pageSize.value, auditStatus: searchForm.auditStatus }
    if (searchForm.productName) { if (searchForm.checkProductName === '2') params.productId = searchForm.productName; else params.productName = searchForm.productName }
    if (searchForm.companyName) params.companyName = searchForm.companyName
    if (searchForm.dateRange?.length === 2) { params.startTime = Math.floor(Number(searchForm.dateRange[0]) / 1000); params.endTime = Math.floor(Number(searchForm.dateRange[1]) / 1000) + 86399 }
    const res = await getEcosystemSolutionAuditListAPI(params)
    if (res.code === 0) { tableData.value = res.data?.list || []; pageTotal.value = res.data?.page?.totalCount || 0 }
  } finally { loading.value = false }
}
// 分页变化回调（a-table @change，首参为 pager 对象）
function handlePageChange(pager) { page.value = pager.current; pageSize.value = pager.pageSize; getList() }
function handleSearch() { page.value = 1; getList() }
function handleReset() { Object.assign(searchForm, { productName: '', checkProductName: '1', companyName: '', auditStatus: undefined, dateRange: null }); page.value = 1; getList() }
function auditTagColor(s) { return s === 1 ? 'warning' : s === 2 ? 'success' : 'error' }
function auditLabel(s) { return { 1: '待审核', 2: '已通过', 3: '已驳回' }[s] || '未知' }
function toDetail(row) { router.push({ path: '/product/ecosystem/detail', query: { solutionId: row.solutionId } }) }
async function handleApprove(row) {
  try {
    const res = await getProductAudits({ auditId: row.auditId, auditStatus: 2, auditType: 2 })
    if (res.code === 0) { message.success('审核通过'); getList() }
  } catch { /* ignore */ }
}
function handleReject(row) { rejectForm.auditId = row.auditId; rejectForm.productName = row.productName; rejectForm.reason = ''; rejectVisible.value = true }
async function handleRejectConfirm() {
  if (!rejectForm.reason) { message.warning('请填写驳回原因'); return }
  rejecting.value = true
  try {
    const res = await getProductAudits({ auditId: rejectForm.auditId, auditStatus: 3, auditRemark: rejectForm.reason, auditType: 2 })
    if (res.code === 0) { message.success('已驳回'); rejectVisible.value = false; getList() }
  } finally { rejecting.value = false }
}
</script>

<style scoped>
.ecosystem-audit-page {
  padding: 0;
}

.text-gray {
  color: #909399;
}

.text-sm {
  font-size: 12px;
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
</style>

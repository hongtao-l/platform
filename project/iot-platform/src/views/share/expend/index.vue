<script setup>
import { ref, computed, watch } from 'vue'
import { App } from 'antdv-next'
import ToCompanySelect from '@/views/share/components/ToCompanySelect.vue'
import {
  getShareExpendList,
  settleShareExpendBill,
} from '@/api/share/expend.js'
import BillOrderDrawer from './components/BillOrderDrawer.vue'
import ManualAdjustDrawer from './components/ManualAdjustDrawer.vue'
import ExportMonthlyBillModal from '@/views/share/components/ExportMonthlyBillModal.vue'
import PlatformCompanyStatsSelect from '@/components/searchSelect/platformCompanyStatsSelect.vue'
import { useAppStore } from '@/stores/app.js'
import dayjs from 'dayjs'
import { SearchOutlined, ReloadOutlined, FileTextOutlined, WarningOutlined, SettingOutlined, CheckCircleOutlined } from '@antdv-next/icons'
// ── 搜索 ──
const appStore = useAppStore()
const isPlatform = computed(() => appStore.isPlatform)
const { message, modal } = App.useApp()

// ── 平台企业作用域 ──
const scopeCompanyId = ref('')
// 企业下拉数据（含企业名称），用于「支出企业」列展示
const scopeCompanies = ref([])
const scopeCompanyName = computed(() => {
  const item = scopeCompanies.value.find(i => i.companyId === scopeCompanyId.value)
  return item?.companyName || ''
})
watch(scopeCompanyId, () => {
  page.value = 1
  queryForm.value.toCompanyId = ''
  getList()
})

const queryForm = ref({
  toCompanyId: '',
  orderId: '',
  date: [],
})

const tableData = ref([])
const loading = ref(false)
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)

// a-table 内置分页（后端分页：dataSource 为当前页数据，total 来自接口）
const tablePagination = computed(() => ({
  current: page.value,
  pageSize: pageSize.value,
  total: total.value,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50', '100'],
  showTotal: (t) => `共 ${t} 条`,
}))

// ── 表格分页 ──
function handlePageChange(pager) {
  if (pager.current === page.value && pager.pageSize === pageSize.value) return
  page.value = pager.current || 1
  pageSize.value = pager.pageSize || 10
  getList()
}

function handleSearch() {
  page.value = 1
  getList()
}

function handleReset() {
  queryForm.value = {
    toCompanyId: '',
    orderId: '',
    date: [],
  }
  page.value = 1
  getList()
}

async function getList() {
  // 平台账号未选择企业时页面为空，不请求后端
  if (isPlatform.value && !scopeCompanyId.value) {
    tableData.value = []
    total.value = 0
    amountCny.value = 0
    amountUsd.value = 0
    return
  }
  loading.value = true
  try {
    const params = { page: page.value, pageSize: pageSize.value }
    if (isPlatform.value) params.fromCompanyId = scopeCompanyId.value
    if (queryForm.value.toCompanyId) params.toCompanyId = queryForm.value.toCompanyId
    if (queryForm.value.orderId) params.orderId = queryForm.value.orderId.trim()
    if (queryForm.value.date && queryForm.value.date.length === 2) {
      // a-range-picker 的值为 [dayjs, dayjs]，转回 'YYYY-MM-DD' 提交
      params.billStartTime = dayjs(queryForm.value.date[0]).format('YYYY-MM-DD')
      params.billEndTime = dayjs(queryForm.value.date[1]).format('YYYY-MM-DD')
    }
    const res = await getShareExpendList(params)
    if (res.code === 0) {
      tableData.value = res.data?.list || []
      total.value = res.data?.page?.totalCount || 0
      amountCny.value = Number(res.data?.statistics?.amountCny) || 0
      amountUsd.value = Number(res.data?.statistics?.amountUsd) || 0
    }
  } finally {
    loading.value = false
  }
}

// ── 订单明细抽屉 ──
const drawerVisible = ref(false)
const currentBill = ref(null)

// ── 人工冲账抽屉 ──
const adjustDrawerVisible = ref(false)

// 平台账号必须先选择支出企业（平台代该企业冲账）
function handleManualAdjust() {
  if (isPlatform.value && !scopeCompanyId.value) {
    message.warning('请先选择支出企业')
    return
  }
  adjustDrawerVisible.value = true
}

// ── 批量操作（月度账单导出/结算） ──
const exportVisible = ref(false)

// ── 结算账单 ──
function handleSettle(row) {
  if (row.isSettled === 1) return
  modal.confirm({
    title: '确认结算',
    content: '确认后分润账单将会被冻结（完成结算），不会再允许修正！',
    okText: '确认',
    cancelText: '取消',
    onOk: async () => {
      try {
        const res = await settleShareExpendBill({
          billIds: row.billIds,
          scopeCompanyId: isPlatform.value ? scopeCompanyId.value : undefined,
        })
        if (res.code === 0) {
          message.success('结算成功')
          await getList()
        }
      } catch (e) {
        /* ignore */
      }
    },
  })
}

function openOrderDrawer(row) {
  currentBill.value = row
  drawerVisible.value = true
}

// 格式化分润总额（支持多币种）
function formatAmount(row) {
  const parts = []
  if (row.amountCny != null) parts.push(`¥ ${(Number(row.amountCny) / 100).toFixed(2)}`)
  if (row.amountUsd != null) parts.push(`$ ${(Number(row.amountUsd) / 100).toFixed(2)}`)
  return parts.length ? parts.join('\n') : '—'
}

// ── 总计（接口返回） ──
const amountCny = ref(0)
const amountUsd = ref(0)

// ── 本页小计（前端计算） ──
const subtotalCny = computed(() => {
  return tableData.value.reduce((sum, row) => sum + (Number(row.amountCny) || 0), 0)
})
const subtotalUsd = computed(() => {
  return tableData.value.reduce((sum, row) => sum + (Number(row.amountUsd) || 0), 0)
})

function formatCent(val) {
  return (val / 100).toFixed(2)
}

const columns = computed(() => {
  const list = [
    { key: 'date', title: '账单日期', dataIndex: 'date', width: 120, align: 'center' },
    { key: 'company', title: '分润下级', width: 200, align: 'center' },
  ]
  // 平台账号：展示支出企业（顶部所选企业，即分润分出方）
  if (isPlatform.value) {
    list.push({ key: 'expendCompany', title: '支出企业', width: 200, align: 'center' })
  }
  list.push(
    { key: 'billType', title: '出账方式', width: 100, align: 'center' },
    { key: 'orderCount', title: '分润订单数', width: 120, align: 'center' },
    { key: 'amount', title: '分润总额', width: 140, align: 'center' },
    { key: 'desc', title: '冲账原因', width: 120, align: 'center' },
    { key: 'isSettled', title: '结算状态', width: 100, align: 'center' },
    { key: 'action', title: '操作', width: 100, align: 'center' },
  )
  return list
})

getList()
</script>

<template>
  <hmContainer>
    <a-card variant="borderless">
      <div class="flex items-center justify-end mb-16">
        <a-button v-hasPermi="'share:profit:expend:export'" type="primary" @click="exportVisible = true">
          <template #icon>
            <FileTextOutlined />
          </template>批量操作
        </a-button>
      </div>
      <a-alert class="mb-14" show-icon :closable="false" type="info"
        title="T+1 出账：每日 UTC 0:00 / 北京时间 8:00，生成前一日 UTC 全天（北京时间 8:00 ~ 次日 8:00）的订单分润账单。" />

      <!-- 平台账号：企业作用域 -->
      <div v-if="isPlatform" class="mb-16">
        <PlatformCompanyStatsSelect v-model="scopeCompanyId" module="expend" type="profit" placeholder="请选择企业查看分润支出"
          @loaded="scopeCompanies = $event" />
      </div>

      <!-- 搜索表单 -->
      <a-form :model="queryForm" layout="inline" class="mb-16" @submit.prevent>
        <a-form-item>
          <ToCompanySelect v-model="queryForm.toCompanyId" :scope-company-id="isPlatform ? scopeCompanyId : ''" />
        </a-form-item>
        <a-form-item>
          <a-input v-model:value="queryForm.orderId" placeholder="订单编号" allow-clear style="width: 200px" />
        </a-form-item>
        <a-form-item>
          <a-range-picker v-model:value="queryForm.date" value-format="YYYY-MM-DD" format="YYYY-MM-DD" separator="→"
            :placeholder="['账单开始日期', '账单结束日期']" allow-clear style="width: 260px" />
        </a-form-item>
        <a-form-item>
          <a-space size="small">
            <a-button type="primary" @click="handleSearch">
              <template #icon>
                <SearchOutlined />
              </template>查询
            </a-button>
            <a-button @click="handleReset">
              <template #icon>
                <ReloadOutlined />
              </template>重置
            </a-button>
            <a-button color="gold" :disabled="isPlatform && !scopeCompanyId" @click="handleManualAdjust">
              <template #icon>
                <WarningOutlined />
              </template>人工冲账
            </a-button>
          </a-space>
        </a-form-item>
      </a-form>

      <!-- 本页小计 & 总计 -->
      <div
        class="flex items-center gap-24 px-12 py-10 text-14 color-#606266 border-1 border-b-0 border-solid border-#ebeef5">
        <span>人民币小计：<span class="font-600 color-#67c23a">¥ {{ formatCent(subtotalCny) }}</span></span>
        <span>美元小计：<span class="font-600 color-#67c23a">$ {{ formatCent(subtotalUsd) }}</span></span>
        <span>人民币总计：<span class="font-600 color-#409eff">¥ {{ formatCent(amountCny) }}</span></span>
        <span>美元总计：<span class="font-600 color-#409eff">$ {{ formatCent(amountUsd) }}</span></span>
      </div>

      <!-- 数据表格 -->
      <a-table :data-source="tableData" :columns="columns" :loading="loading" bordered row-key="id"
        :pagination="tablePagination" :scroll="{ x: 1300 }" @change="handlePageChange">
        <template #bodyCell="{ column, record }">
          <!-- 账单日期 -->
          <template v-if="column.key === 'date'">
            {{ record.date || '—' }}
          </template>
          <!-- 分润下级 -->
          <template v-else-if="column.key === 'company'">
            <div class="font-600">{{ record.companyName || '—' }}</div>
            <div class="text-12 color-#999">{{ record.companyId || '' }}</div>
          </template>
          <!-- 支出企业（平台账号：顶部所选企业，分润分出方） -->
          <template v-else-if="column.key === 'expendCompany'">
            <div class="font-600">{{ scopeCompanyName || '—' }}</div>
            <div class="text-12 color-#999">{{ scopeCompanyId }}</div>
          </template>
          <!-- 出账方式 -->
          <template v-else-if="column.key === 'billType'">
            <a-tag v-if="record.billType === 1" color="blue">系统出账</a-tag>
            <a-tag v-else-if="record.billType === 2" color="warning">人工冲账</a-tag>
            <span v-else>—</span>
          </template>
          <!-- 分润订单数 -->
          <template v-else-if="column.key === 'orderCount'">
            <a-button v-if="record.orderCount" type="link" size="small" @click="openOrderDrawer(record)">
              <template #icon>
                <SettingOutlined />
              </template>{{ record.orderCount }} 笔
            </a-button>
            <span v-else>—</span>
          </template>
          <!-- 分润总额 -->
          <template v-else-if="column.key === 'amount'">
            <div v-for="(line, idx) in formatAmount(record).split('\n')" :key="idx" class="color-#f56c6c font-600">
              {{ line }}
            </div>
          </template>
          <!-- 冲账原因 -->
          <template v-else-if="column.key === 'desc'">
            {{ record.desc || '—' }}
          </template>
          <!-- 结算状态 -->
          <template v-else-if="column.key === 'isSettled'">
            <a-tag v-if="record.isSettled === 1" color="green">已结算</a-tag>
            <a-tag v-else color="warning">待结算</a-tag>
          </template>
          <!-- 操作：已结算不可操作 -->
          <template v-else-if="column.key === 'action'">
            <a-button v-if="record.isSettled !== 1" type="link" size="small" @click="handleSettle(record)">
              <template #icon><CheckCircleOutlined /></template>结算
            </a-button>
          </template>
        </template>
      </a-table>
    </a-card>

    <!-- 订单明细抽屉 -->
    <BillOrderDrawer v-model="drawerVisible" :bill="currentBill" />

    <!-- 人工冲账抽屉 -->
    <ManualAdjustDrawer v-model="adjustDrawerVisible" :company-id="isPlatform ? scopeCompanyId : ''"
      :company-name="isPlatform ? scopeCompanyName : ''" @success="getList" />

    <!-- 批量操作弹窗 -->
    <ExportMonthlyBillModal v-model="exportVisible" :type="1" :scope-company-id="isPlatform ? scopeCompanyId : ''"
      @settled="getList" />
  </hmContainer>
</template>

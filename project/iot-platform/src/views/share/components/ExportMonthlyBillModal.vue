<script setup>
import { ref, computed, watch } from 'vue'
import { App } from 'antdv-next'
import { saveAs } from '@/utils/download'
import { getShareBillSearchCondition, getMonthlyBillPreview as getIncomePreview, exportMonthlyBill as exportIncomeBill } from '@/api/share/income.js'
import { getMonthlyBillPreview as getExpendPreview, exportMonthlyBill as exportExpendBill, settleMonthlyBill as settleExpendMonthlyBill } from '@/api/share/expend.js'
import dayjs from 'dayjs'
import { DownloadOutlined, SearchOutlined } from '@antdv-next/icons'
const { message, modal } = App.useApp()

const emit = defineEmits(['settled'])

const props = defineProps({
  type: { type: Number, required: true }, // 1=分润支出, 2=分润收益
  // 平台管理账号所选企业；企业账号为空
  scopeCompanyId: { type: String, default: '' },
})

const visible = defineModel({ type: Boolean, default: false })

// ── 企业列表 ──
const companyList = ref([])
const companyOptions = computed(() => companyList.value.map(item => ({
  value: item.companyId,
  label: `${item.companyName} (${item.companyId})`,
})))

const isIncome = computed(() => props.type === 2)

const enterpriseLabel = computed(() => isIncome.value ? '分润上级' : '分润下级')

async function loadCompanyList() {
  const res = await getShareBillSearchCondition({ companyId: props.scopeCompanyId || undefined })
  if (res.code === 0 && res.data) {
    const list = isIncome.value
      ? (res.data.fromCompanyList || [])
      : (res.data.toCompanyList || [])
    companyList.value = list
  }
}

// ── 表单 ──
const selectedCompanyId = ref(null)
const selectedMonth = ref(null) // a-date-picker month 值为 dayjs

const selectedCompany = computed(() => companyList.value.find(c => c.companyId === selectedCompanyId.value) || null)

const canPreview = computed(() => selectedCompany.value && selectedMonth.value)

// ── 预览 ──
const previewing = ref(false)
const preview = ref(null) // { companyName, month, amountCny, amountUsd, orderCount, billCount }
const previewError = ref('')

async function handlePreview() {
  if (!canPreview.value) return
  previewing.value = true
  previewError.value = ''
  preview.value = null
  try {
    const params = {
      companyId: selectedCompany.value.companyId,
      month: dayjs(selectedMonth.value).format('YYYY-MM'),
      scopeCompanyId: props.scopeCompanyId || undefined,
    }
    const fn = isIncome.value ? getIncomePreview : getExpendPreview
    const res = await fn(params)
    if (res.code === 0 && res.data) {
      if (res.data.billCount === 0) {
        previewError.value = `${res.data.companyName || selectedCompany.value.companyName} 在 ${dayjs(selectedMonth.value).format('YYYY-MM')} 无账单记录`
      } else {
        preview.value = res.data
      }
    } else {
      previewError.value = `${selectedCompany.value.companyName} 在 ${dayjs(selectedMonth.value).format('YYYY-MM')} 无账单记录`
    }
  } catch {
    previewError.value = '获取预览数据失败，请重试'
  } finally {
    previewing.value = false
  }
}

// ── 导出 ──
const exporting = ref(false)

async function handleExport() {
  if (!preview.value) return
  exporting.value = true
  try {
    const params = {
      companyId: selectedCompany.value.companyId,
      month: dayjs(selectedMonth.value).format('YYYY-MM'),
      scopeCompanyId: props.scopeCompanyId || undefined,
    }
    const fn = isIncome.value ? exportIncomeBill : exportExpendBill
    const blob = await fn(params)
    const name = preview.value.companyName || selectedCompany.value.companyName
    saveAs(blob, `分润月度账单-${name}-${dayjs(selectedMonth.value).format('YYYY-MM')}.xlsx`)
  } catch {
    // handled by request interceptor
  } finally {
    exporting.value = false
  }
}

function formatCent(val) {
  return (Number(val) / 100).toFixed(2)
}

// ── 结算账单（仅分润支出） ──
const settling = ref(false)

function handleSettleBill() {
  if (!preview.value || isIncome.value) return
  modal.confirm({
    title: '确认结算',
    content: '确认后该月份的所有分润账单将会被冻结（完成结算），不会再允许修正！',
    okText: '确认',
    cancelText: '取消',
    onOk: async () => {
      settling.value = true
      try {
        const res = await settleExpendMonthlyBill({
          companyId: selectedCompany.value.companyId,
          month: dayjs(selectedMonth.value).format('YYYY-MM'),
          scopeCompanyId: props.scopeCompanyId || undefined,
        })
        if (res.code === 0) {
          message.success('结算成功')
          emit('settled')
        }
      } catch (e) {
        /* ignore */
      } finally {
        settling.value = false
      }
    },
  })
}

// ── 打开时初始化 ──
watch(visible, (val) => {
  if (val) {
    selectedCompanyId.value = null
    selectedMonth.value = null
    preview.value = null
    previewError.value = ''
    loadCompanyList()
  }
})
</script>

<template>
  <a-modal
    v-model:open="visible"
    :title="isIncome ? '导出月账单' : '批量操作'"
    :width="520"
    :mask="{ closable: false }"
    destroy-on-hidden
  >
    <!-- ① 企业选择 -->
    <div class="mb-16">
      <div class="text-14 font-500 mb-8 color-#303133">{{ enterpriseLabel }}</div>
      <a-select
        v-model:value="selectedCompanyId"
        show-search
        allow-clear
        :option-filter-prop="['label', 'value']"
        :options="companyOptions"
        :placeholder="`请选择${enterpriseLabel}`"
        style="width: 100%"
      />
    </div>

    <!-- ② 月份选择 -->
    <div class="mb-20">
      <div class="text-14 font-500 mb-8 color-#303133">账单月份</div>
      <a-date-picker
        v-model:value="selectedMonth"
        picker="month"
        placeholder="请选择账单月份"
        style="width: 100%"
      />
    </div>

    <!-- ③ 查询预览按钮 -->
    <a-button
      v-if="canPreview"
      type="primary"
      :loading="previewing"
      style="width: 100%"
      @click="handlePreview"
    >
      <template #icon><SearchOutlined /></template>{{ previewing ? '查询中...' : '查询预览' }}
    </a-button>

    <!-- 无数据提示 -->
    <a-alert
      v-if="previewError"
      class="mt-16"
      type="warning"
      show-icon
      :closable="false"
      :title="previewError"
    />

    <!-- 预览卡片 -->
    <div v-if="preview" class="mt-16 p-16 border-1 border-solid border-#e4e7ed rounded-6 bg-#fafafa">
      <div class="text-16 font-600 mb-12 color-#303133">账单预览</div>

      <div class="flex justify-between items-center mb-8">
        <span class="text-14 color-#909399">企业</span>
        <span class="text-14 font-500 color-#303133">{{ preview.companyName }}</span>
      </div>
      <div class="flex justify-between items-center mb-8">
        <span class="text-14 color-#909399">月份</span>
        <span class="text-14 font-500 color-#303133">{{ preview.month }}</span>
      </div>
      <div class="flex justify-between items-center mb-8">
        <span class="text-14 color-#909399">分润总额</span>
        <span class="text-14 font-600 color-#52c41a">
          ¥ {{ formatCent(preview.amountCny) }}
          <span class="mx-4 color-#e4e7ed">|</span>
          $ {{ formatCent(preview.amountUsd) }}
        </span>
      </div>
      <div class="flex justify-between items-center mb-8">
        <span class="text-14 color-#909399">订单笔数</span>
        <span class="text-14 font-500 color-#303133">{{ preview.orderCount }} 笔</span>
      </div>

      <a-alert class="mt-12" type="info" :closable="false" show-icon
        :title="`导出内容：汇总摘要 (Sheet1) + ${preview.orderCount} 条订单明细 (Sheet2)`" />

      <!-- 导出按钮 / 结算按钮（结算按钮仅分润支出） -->
      <div class="mt-12" :class="isIncome ? '' : 'flex items-center gap-12'">
        <a-button
          color="green"
          :loading="exporting"
          :style="isIncome ? 'width: 100%' : 'flex: 1'"
          @click="handleExport"
        >
          <template #icon><DownloadOutlined /></template>
          {{ exporting ? '导出中...' : '导出 Excel' }}
        </a-button>
        <a-button
          v-if="!isIncome"
          danger
          type="primary"
          :loading="settling"
          @click="handleSettleBill"
        >
          结算账单
        </a-button>
      </div>
    </div>

    <!-- 原版 el-dialog 无底部按钮，隐藏 a-modal 默认 footer -->
    <template #footer></template>
  </a-modal>
</template>

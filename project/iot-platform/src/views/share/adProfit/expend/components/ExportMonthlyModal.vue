<script setup>
import { ref, computed, watch } from 'vue'
import { saveAs } from '@/utils/download'
import { getBillSearchCondition, getBillPreview, exportBill } from '@/api/share/adProfit.js'
import { DownloadOutlined, SearchOutlined } from '@antdv-next/icons'
const props = defineProps({
  visible: { type: Boolean, default: false },
  type: { type: String, default: 'expend' }, // 'expend' | 'income'
  // 平台管理账号所选企业；企业账号为空
  scopeCompanyId: { type: String, default: '' },
})
const emit = defineEmits(['close'])

const apiType = computed(() => (props.type === 'income' ? 2 : 1))
const enterpriseLabel = computed(() => (props.type === 'income' ? '分润来源企业' : '分润下级'))

const companyList = ref([])
const selectedCompanyId = ref(null)
const selectedMonth = ref('')

const selectedCompany = computed(() => companyList.value.find(c => c.companyId === selectedCompanyId.value) || null)

const canPreview = computed(() => !!selectedCompany.value && !!selectedMonth.value)

const previewing = ref(false)
const preview = ref(null)
const previewError = ref('')
const exporting = ref(false)

async function loadCompanyList() {
  try {
    const res = await getBillSearchCondition({ type: apiType.value, scopeCompanyId: props.scopeCompanyId || undefined })
    if (res.code === 0) {
      companyList.value = (res.data?.list || []).map(it => ({
        companyId: it.companyId,
        companyName: it.companyName || it.companyId,
      }))
    }
  } catch { /* ignore */ }
}

async function handlePreview() {
  if (!canPreview.value) return
  previewing.value = true
  previewError.value = ''
  preview.value = null
  try {
    const params = {
      companyId: selectedCompany.value.companyId,
      billMonth: selectedMonth.value,
      type: apiType.value,
      scopeCompanyId: props.scopeCompanyId || undefined,
    }
    const res = await getBillPreview(params)
    if (res.code === 0 && res.data && res.data.billCount > 0) {
      preview.value = res.data
    } else {
      previewError.value = `${res.data?.companyName || selectedCompany.value.companyName} 在 ${selectedMonth.value} 无账单记录`
    }
  } catch {
    previewError.value = '获取预览数据失败，请重试'
  } finally {
    previewing.value = false
  }
}

async function handleExport() {
  if (!preview.value) return
  exporting.value = true
  try {
    const params = {
      companyId: selectedCompany.value.companyId,
      billMonth: selectedMonth.value,
      type: apiType.value,
      scopeCompanyId: props.scopeCompanyId || undefined,
    }
    const blob = await exportBill(params)
    const name = preview.value.companyName || selectedCompany.value.companyName
    saveAs(blob, `分润月度账单-${name}-${selectedMonth.value}.xlsx`)
  } catch {
    // handled by request interceptor
  } finally {
    exporting.value = false
  }
}

function formatCent(val) {
  return (Number(val) / 100).toFixed(2)
}

watch(() => props.visible, (val) => {
  if (val) {
    selectedCompanyId.value = null
    selectedMonth.value = ''
    preview.value = null
    previewError.value = ''
    loadCompanyList()
  }
})

const companyOptions = computed(() => companyList.value.map(item => ({
  value: item.companyId,
  label: `${item.companyName} (${item.companyId})`,
})))
</script>

<template>
  <a-modal
    :open="visible"
    title="导出月账单"
    :width="520"
    :mask="{ closable: false }"
    destroy-on-hidden
    @cancel="emit('close')"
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
        value-format="YYYY-MM"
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
        <span class="text-14 color-#909399">账单笔数</span>
        <span class="text-14 font-500 color-#303133">{{ preview.billCount }} 笔</span>
      </div>

      <a-alert class="mt-12" type="info" :closable="false" show-icon
        :title="`导出内容：汇总摘要 (Sheet1) + ${preview.billCount} 条账单明细 (Sheet2)`" />

      <!-- 导出按钮 -->
      <a-button
        color="green"
        variant="solid"
        :loading="exporting"
        style="width: 100%; margin-top: 12px"
        @click="handleExport"
      >
        <template #icon><DownloadOutlined v-if="!exporting" /></template>
        {{ exporting ? '导出中...' : '导出 Excel' }}
      </a-button>
    </div>

    <!-- 原版 el-dialog 无底部按钮，隐藏 a-modal 默认 footer -->
    <template #footer></template>
  </a-modal>
</template>

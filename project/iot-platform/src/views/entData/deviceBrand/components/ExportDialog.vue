<script setup>
import { ref, computed, watch } from 'vue'
import { App } from 'antdv-next'
import dayjs from 'dayjs'
import { getExportPreview, exportBrand } from '@/api/entData/deviceBrand.js'
import { saveAs } from '@/utils/download.js'

const props = defineProps({
  open: { type: Boolean, default: false },
  companyId: { type: String, default: '' },
  // 平台端才展示「已屏蔽 App 版本」标注（企业端静默，后端也不下发该字段）
  isPlatform: { type: Boolean, default: false },
})
const emit = defineEmits(['update:open'])

const { message } = App.useApp()

// 导出时间范围 6 档（RULE-021）
const rangeOptions = [
  { label: '近7日', value: 1 },
  { label: '近30天', value: 2 },
  { label: '本月', value: 3 },
  { label: '上月', value: 4 },
  { label: '近6个月', value: 5 },
  { label: '近1年', value: 6 },
]

// 初值用 undefined 而非 null：antdv select 对 null 处理有坑（指南 §6.1）
const rangeType = ref(undefined)
const preview = ref(null)
const previewLoading = ref(false)
const exporting = ref(false)

const hasRange = computed(() => rangeType.value !== undefined && rangeType.value !== null)
const canExport = computed(() => hasRange.value && !previewLoading.value)

// a-descriptions 统一用 :items 数组（项目规范禁子组件写法）；纯文本项放 content
const previewItems = computed(() => {
  const p = preview.value
  if (!p) return []
  const items = [
    { key: 'range', label: '导出范围', content: `${p.startDate} ~ ${p.endDate}` },
    { key: 'days', label: '天数', content: String(p.days) },
    { key: 'versionCount', label: '覆盖版本数', content: String(p.versionCount) },
    { key: 'endBindCount', label: '期末绑定设备数', content: String(p.endBindCount) },
    { key: 'endOnlineCount', label: '期末在线设备数', content: String(p.endOnlineCount) },
    { key: 'dataScope', label: '数据范围', content: p.dataScope },
  ]
  // 「已屏蔽 App 版本」仅平台端且确实有屏蔽时出现；`span: 2` 独占一行，
  // 保证「每行 span 之和 = :column(2)」（否则 antd 会告警并错位）
  if (props.isPlatform && (p.maskedVersionCount || 0) > 0) {
    items.push({ key: 'masked', label: '已屏蔽 App 版本', content: `${p.maskedVersionCount} 个`, span: 2 })
  }
  return items
})

// 打开时重置：不自动选范围（UIDesign §3.6「未选范围时底部仅『关闭』」）
function onOpen() {
  rangeType.value = undefined
  preview.value = null
  previewLoading.value = false
  exporting.value = false
}
watch(() => props.open, (v) => {
  if (v) onOpen()
})

function close() {
  emit('update:open', false)
}

async function fetchPreview() {
  if (!hasRange.value) {
    preview.value = null
    return
  }
  previewLoading.value = true
  try {
    const res = await getExportPreview({ companyId: props.companyId || undefined, rangeType: rangeType.value })
    if (res.code === 0) preview.value = res.data || null
  } catch { /* 拦截器已提示 */ } finally {
    previewLoading.value = false
  }
}

async function handleExport() {
  if (!canExport.value) return

  // 行数 = 天数 × 覆盖版本数（RULE-019），两者都在预览里已下发，无需再请求后端
  const rows = (preview.value?.days || 0) * (preview.value?.versionCount || 0)
  // 0 行兜底（UIDesign §3.6.3）：全被屏蔽时行数为 0，直接中断并给可操作的提示。
  // ⚠️ 文案分角色：企业端**不得出现「屏蔽配置」字样**（静默原则，§3.7.3）
  if (rows <= 0) {
    message.warning(props.isPlatform
      ? '当前导出范围为 0 行，请调整导出时间范围或屏蔽配置'
      : '当前导出范围为 0 行，请调整导出时间范围')
    return
  }

  exporting.value = true
  try {
    const blob = await exportBrand({ companyId: props.companyId || undefined, rangeType: rangeType.value })
    saveAs(blob, `设备品牌统计_${dayjs().format('YYYYMMDD')}.csv`)
    message.success(`导出成功（共 ${rows} 行）`)
    close()
  } catch {
    /* 拦截器已提示 */
  } finally {
    exporting.value = false
  }
}
</script>

<template>
  <a-modal :open="open" title="导出设备品牌统计" :width="560" :mask="true" :confirm-loading="exporting"
    :footer="null" @update:open="(v) => emit('update:open', v)">
    <div class="export-body">
      <!-- ① 导出时间范围 -->
      <div class="section">
        <div class="section-title">导出时间范围</div>
        <a-select v-model:value="rangeType" :options="rangeOptions" placeholder="请选择" allow-clear
          :style="{ width: '200px' }" @change="fetchPreview" />
        <div class="hint">按天导出：每一天 × 每个 App 版本（App名称-系统-区域）各一行</div>
      </div>

      <!-- ② 数据预览 -->
      <a-spin :spinning="previewLoading">
        <div v-if="hasRange && preview" class="section">
          <div class="section-title">数据预览</div>
          <!-- 复杂渲染走 #contentRender（按 item.key 分支，必须有 v-else 回退） -->
          <a-descriptions :items="previewItems" :column="2" bordered size="small">
            <template #contentRender="{ item }">
              <span v-if="item.key === 'masked'" class="masked-count">{{ item.content }}</span>
              <template v-else>{{ item.content }}</template>
            </template>
          </a-descriptions>
        </div>
      </a-spin>

      <!-- ③ 导出内容说明 -->
      <div v-if="hasRange && preview" class="section">
        <div class="section-title">导出内容</div>
        <div class="hint">
          天数 × 版本数 = {{ preview.days }} × {{ preview.versionCount }} = {{ preview.days * preview.versionCount }} 行
        </div>
        <div class="hint">
          表头：日期、App名称-系统-区域、绑定设备数、在线设备数（绑定设备数为「截至当天」的累计值）
        </div>
      </div>
    </div>

    <div class="export-footer">
      <a-button v-if="!hasRange" @click="close">关闭</a-button>
      <template v-else>
        <a-button class="mr-8" @click="close">取消</a-button>
        <a-button type="primary" :loading="exporting" :disabled="!canExport" @click="handleExport">
          导出 Excel
        </a-button>
      </template>
    </div>
  </a-modal>
</template>

<style scoped>
.export-body {
  max-height: 52vh;
  overflow-y: auto;
}
.section {
  margin-bottom: 16px;
}
.section-title {
  font-size: 13px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 8px;
}
.hint {
  margin-top: 8px;
  font-size: 12px;
  color: #909399;
  line-height: 1.6;
}
.export-footer {
  display: flex;
  justify-content: flex-end;
  margin-top: 8px;
}
.mr-8 {
  margin-right: 8px;
}
/* 「已屏蔽 App 版本」橙色强调（仅平台端出现） */
.masked-count {
  color: #fa8c16;
  font-weight: 600;
}
</style>

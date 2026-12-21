<template>
  <a-modal
    v-model:open="open"
    title="导入 unique_id 生成 License"
    :width="720"
    :mask="{ closable: false }"
    :confirm-loading="submitting"
    ok-text="确认生成"
    cancel-text="取消"
    :ok-button-props="{ disabled: !canGenerate }"
    @ok="handleConfirm"
    @cancel="handleCancel"
  >
    <a-form ref="formRef" :model="form" :rules="rules" layout="vertical">
      <a-form-item v-if="isPlatform" label="目标企业" name="companyId">
        <companyAllSelect v-model="form.companyId" />
      </a-form-item>

      <a-form-item label="生产产品" name="productId">
        <productRepleaseSelect v-model="form.productId" :company-id="form.companyId" :product-kind="2" />
      </a-form-item>

      <a-form-item label="unique_id 文件" name="fileUrl">
        <uploadDragOnceFile
          v-model="form.fileUrl"
          accept=".xlsx,.csv"
          splicing-domain
          label="点击或拖拽文件到此处上传"
          hint="支持 .xlsx / .csv 格式，首列列名为 unique_id，单次最多 5000 条"
          @success="handleFileSuccess"
        />
        <div class="upload-tip">
          还没有可用模板？<a-button type="link" size="small" class="p-0" @click="downloadTemplate">下载导入模板</a-button>
        </div>
      </a-form-item>
    </a-form>

    <!-- 查重结果区 -->
    <div v-if="checked" class="check-result">
      <div class="stat-row">
        <span>解析总数：<strong>{{ result.parseTotal }}</strong></span>
        <span>可生成：<strong class="green">{{ result.generateCount }}</strong></span>
        <span>重复（跳过）：<strong class="orange">{{ result.duplicateCount }}</strong></span>
        <span>无效：<strong class="gray">{{ result.invalidCount }}</strong></span>
      </div>

      <template v-if="result.duplicates && result.duplicates.length">
        <div class="dup-title">重复 / 异常清单</div>
        <a-table
          :data-source="result.duplicates"
          :columns="dupColumns"
          size="small"
          bordered
          :pagination="false"
          :scroll="{ y: 220 }"
          row-key="uniqueId"
        />
      </template>

      <a-alert
        v-if="result.generateCount === 0"
        type="warning"
        show-icon
        class="mt-12"
        message="本次没有可生成的 unique_id（全部重复或无效），无法生成 License"
      />
    </div>
  </a-modal>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { App } from 'antdv-next'
import { useAppStore } from '@/stores/app.js'
import { checkUniqueIdLicense, importUniqueIdLicense } from '@/api/production/uniqueIdLicense.js'
import companyAllSelect from '@/components/searchSelect/companyAllSelect.vue'
import productRepleaseSelect from '@/components/select/productRepleaseSelect.vue'
import uploadDragOnceFile from '@/components/upload/uploadDragOnceFile.vue'

const { message } = App.useApp()
const appStore = useAppStore()
const isPlatform = computed(() => appStore.isPlatform)

const open = defineModel('open', { type: Boolean, default: false })
const emit = defineEmits(['success'])

const formRef = ref()
const submitting = ref(false)
const checked = ref(false)
const checking = ref(false)

const form = ref({
  companyId: '',
  productId: '',
  fileUrl: '',
})

const result = ref({
  parseTotal: 0,
  generateCount: 0,
  duplicateCount: 0,
  invalidCount: 0,
  duplicates: [],
})

const dupColumns = [
  { key: 'uniqueId', title: 'unique_id', dataIndex: 'uniqueId' },
  { key: 'reason', title: '原因', dataIndex: 'reason', width: 160 },
]

const rules = computed(() => {
  const r = {
    productId: [{ required: true, message: '请选择生产产品', trigger: 'change' }],
    fileUrl: [{ required: true, message: '请上传 unique_id 文件', trigger: 'change' }],
  }
  if (isPlatform.value) {
    r.companyId = [{ required: true, message: '请选择目标企业', trigger: 'change' }]
  }
  return r
})

const canGenerate = computed(() => checked.value && result.value.generateCount > 0 && !submitting.value)

watch(open, (val) => {
  if (val) resetForm()
})

// 切换产品/目标企业后，之前的查重结果失效，需重新上传解析
watch(
  () => [form.value.productId, form.value.companyId],
  () => {
    if (checked.value) {
      checked.value = false
      form.value.fileUrl = ''
      result.value = { parseTotal: 0, generateCount: 0, duplicateCount: 0, invalidCount: 0, duplicates: [] }
    }
  }
)

function resetForm() {
  form.value = { companyId: '', productId: '', fileUrl: '' }
  result.value = { parseTotal: 0, generateCount: 0, duplicateCount: 0, invalidCount: 0, duplicates: [] }
  checked.value = false
  checking.value = false
  submitting.value = false
  formRef.value?.clearValidate?.()
}

function downloadTemplate() {
  window.open('/unique_id导入模板.xlsx')
}

// 平台必须先选目标企业
function ensureUploadPrerequisite() {
  if (isPlatform.value && !form.value.companyId) {
    message.warning('请先选择目标企业')
    return false
  }
  if (!form.value.productId) {
    message.warning('请先选择生产产品')
    return false
  }
  return true
}

async function handleFileSuccess() {
  if (!ensureUploadPrerequisite()) {
    form.value.fileUrl = ''
    return
  }
  await doCheck()
}

async function doCheck() {
  if (!ensureUploadPrerequisite() || !form.value.fileUrl) return
  checking.value = true
  checked.value = false
  try {
    const res = await checkUniqueIdLicense({
      productId: form.value.productId,
      companyId: isPlatform.value ? form.value.companyId : undefined,
      fileUrl: form.value.fileUrl,
    })
    if (res.code === 0) {
      result.value = {
        parseTotal: res.data.parseTotal ?? 0,
        generateCount: res.data.generateCount ?? 0,
        duplicateCount: res.data.duplicateCount ?? 0,
        invalidCount: res.data.invalidCount ?? 0,
        duplicates: res.data.duplicates ?? [],
      }
      checked.value = true
    } else {
      message.error(res.msg || '文件解析失败')
    }
  } catch (e) {
    message.error(e?.msg || '文件解析失败')
  } finally {
    checking.value = false
  }
}

async function handleConfirm() {
  try {
    await formRef.value.validate()
  } catch {
    return
  }
  if (result.value.generateCount === 0) {
    message.warning('本次没有可生成的 unique_id')
    return
  }
  submitting.value = true
  try {
    const res = await importUniqueIdLicense({
      productId: form.value.productId,
      companyId: isPlatform.value ? form.value.companyId : undefined,
      fileUrl: form.value.fileUrl,
    })
    if (res.code === 0) {
      message.success(`已创建工单「${res.data.orderName}」，生成 License ${res.data.licenseCount} 条`)
      emit('success')
      open.value = false
    } else {
      message.error(res.msg || '导入失败')
    }
  } catch (e) {
    message.error(e?.msg || '导入失败')
  } finally {
    submitting.value = false
  }
}

function handleCancel() {
  open.value = false
}
</script>

<style scoped>
.upload-tip {
  margin-top: 4px;
  font-size: 12px;
  color: #909399;
}
.check-result {
  margin-top: 8px;
}
.stat-row {
  display: flex;
  gap: 24px;
  font-size: 14px;
  color: #606266;
  margin-bottom: 12px;
}
.stat-row .green {
  color: #389e0d;
}
.stat-row .orange {
  color: #d46b08;
}
.stat-row .gray {
  color: #909399;
}
.dup-title {
  font-size: 13px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 8px;
}
</style>

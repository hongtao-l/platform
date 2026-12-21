<template>
  <a-drawer v-model:open="visible" title="发起设备转移" :size="700" destroy-on-hidden
    :mask="{ closable: false }">

    <a-form ref="formRef" :model="form" :rules="formRules" :label-col="{ flex: '100px' }">
      <!-- 接收企业 -->
      <a-form-item label="接收企业" name="targetCompanyId">
        <cooperativeCompanySelect v-model="form.targetCompanyId" placeholder="搜索合作企业名称或ID"
          @change="onTargetCompanyChange" />
      </a-form-item>

      <!-- 转移产品 -->
      <a-form-item label="转移产品" name="productId">
        <a-select v-model:value="form.productId" show-search placeholder="选择产品"
          @change="onProductChange" style="width: 100%"
          :options="productOptions" :disabled="!form.targetCompanyId"
          :option-filter-prop="['productName', 'productId']" />
        <div class="hint-text">仅展示您名下可转移的产品（不包括已下架产品）</div>
      </a-form-item>

      <!-- 选中产品信息卡片 -->
      <div v-if="selectedProductInfo" class="product-info-card">
        <div class="info-row">
          <div class="info-label">产品名称</div>
          <div class="info-value">{{ selectedProductInfo.productName }}</div>
        </div>
        <div class="info-row">
          <div class="info-label">可用设备数</div>
          <div class="info-value text-primary">{{ selectedProductInfo.availableCount }} 台</div>
        </div>
      </div>

      <!-- 分隔线 -->
      <div class="section-divider">
        <span>选择转移设备</span>
      </div>

      <!-- 设备选择区域 -->
      <div class="device-select-area" :class="{ disabled: !form.productId }">
        <div v-if="!form.productId" class="empty-hint">
          请先选择转移产品
        </div>
        <template v-else>
          <!-- 设备选择方式 -->
          <div class="form-row">
            <label class="form-label">设备选择方式</label>
            <a-radio-group v-model:value="form.selectType" :options="selectTypeOptions" option-type="button"
              @change="onSelectTypeChange" />
          </div>

          <!-- 方式一：全部可用设备 -->
          <template v-if="form.selectType === 1">
            <div class="device-total-card">
              <div class="device-total-title">
                将转移 <strong>{{ selectedProductName }}</strong> 下全部可用设备，共 <span class="text-primary">{{ backendAvailableCount }}</span> 台
              </div>
              <div class="device-total-hint">若存在转移中的设备将被自动排除</div>
            </div>
          </template>

          <!-- 方式二：按生产工单 -->
          <template v-if="form.selectType === 2">
            <a-select v-model:value="form.productionOrderId" show-search
              placeholder="选择生产工单" @change="onOrderChange" style="width: 100%"
              :options="productionOrderOptions" :option-filter-prop="['orderName', 'orderId']" />
          </template>

          <!-- 方式三：导入 License -->
          <template v-if="form.selectType === 3">
            <!-- 上传 License 文件 -->
            <div class="license-upload-section">
              <div class="license-section-label">
                <span>上传 License 文件</span>
                <a-button type="link" size="small" @click="downloadTemplate">
                  <template #icon><DownloadOutlined /></template>
                  下载模板
                </a-button>
              </div>
              <uploadButtonFile v-model="form.licenseFile" accept=".xlsx,.xls,.csv"
                placeholder="选择文件" @success="handleImportUploadSuccess" />
              <div v-if="form.licenseFile" class="uploaded-file-name">
                <FileTextOutlined />
                <span>{{ getFileName(form.licenseFile) }}</span>
                <a-button type="link" danger size="small" @click="handleRemoveFile">
                  <template #icon><CloseOutlined /></template>
                </a-button>
              </div>
              <div class="text-12 text-gray-400 mt-2">
                支持 Excel (.xlsx, .xls) 或 CSV 格式，单次最多 10,000 条
              </div>
            </div>

          </template>
        </template>
      </div>

      <!-- 冲突检测提示 -->
      <div v-if="showConflictTip" class="conflict-tip">
        <div class="conflict-tip-title">
          <WarningOutlined />
          <span>检测到以下设备正在转移中，将被自动排除</span>
        </div>
        <div class="conflict-license-list">
          <span v-for="license in conflictLicenses" :key="license" class="conflict-license-item">{{ license }}</span>
        </div>
        <a-button type="primary" size="small" @click="onContinueTransfer">
          <template #icon><RightOutlined /></template>
          排除冲突，继续转移
        </a-button>
      </div>

      <!-- 转移备注 -->
      <div class="section-divider">
        <span><span class="required-star">*</span>转移备注</span>
      </div>
      <a-textarea v-model:value="form.remark" :rows="3"
        placeholder="请简要说明此次设备调拨的原因或用途" :maxlength="500" show-count />

      <!-- 转移须知 -->
      <div class="transfer-notice">
        <div class="notice-title">
          <WarningOutlined />
          <span>转移须知</span>
        </div>
        <ol class="notice-list">
          <li>提交后设备将被立即锁定（转移中状态），直到对方确认或拒绝。</li>
          <li>对方确认接收后，您将<span class="text-danger">无法恢复</span>对这些设备的管理权限。</li>
          <li>转移完成后，设备<span class="text-danger">永久禁止</span>二次转移，已配置的分销链路将被清除。</li>
        </ol>
      </div>
    </a-form>

    <!-- 底部按钮 -->
    <template #footer>
      <div class="flex justify-end gap-8">
        <a-button @click="visible = false"><template #icon><CloseOutlined /></template>取消</a-button>
        <a-button type="primary" :loading="loading" @click="handleSubmit">
          <template #icon><SendOutlined /></template>
          确认发起
        </a-button>
      </div>
    </template>
  </a-drawer>
</template>

<script setup>
import { ref, reactive, computed, watch } from 'vue'
import { App } from 'antdv-next'
import { WarningOutlined, FileTextOutlined, DownloadOutlined, CloseOutlined, RightOutlined, SendOutlined } from '@antdv-next/icons'
import { getTransferProductsAPI, getTransferProductionOrdersAPI, createTransferAPI, checkTransferConflictAPI } from '@/api/device/transfer.js'
import cooperativeCompanySelect from '@/components/select/cooperativeCompanySelect.vue'
import uploadButtonFile from '@/components/upload/uploadButtonFile.vue'

const { message } = App.useApp()

const visible = defineModel({ default: false })
const emit = defineEmits(['success'])

const formRef = ref(null)
const loading = ref(false)

const formRules = {
  targetCompanyId: [{ required: true, message: '请选择接收企业', trigger: 'change' }],
  productId: [{ required: true, message: '请选择转移产品', trigger: 'change' }],
}

const form = reactive({
  targetCompanyId: '',
  productId: '',
  selectType: 1,
  productionOrderId: '',
  licenseFile: '',
  selectedLicenses: [],
  selectAll: false,
  remark: '',
})

const selectTypeOptions = [
  { label: '产品下全部可用设备', value: 1 },
  { label: '按生产工单', value: 2 },
  { label: '导入 License', value: 3 },
]

const ownedProducts = ref([])
const selectedProductName = ref('')
const selectedProductInfo = ref(null)

const backendAvailableCount = ref(0)

// 生产工单
const productionOrders = ref([])

const productOptions = computed(() =>
  ownedProducts.value.map(p => ({
    label: `${p.productName}（${p.productId}）— 可用 ${p.availableCount || 0} 台`,
    value: p.productId,
  }))
)
const productionOrderOptions = computed(() =>
  productionOrders.value.map(o => ({
    label: `${o.orderName}(${o.orderId}) - ${selectedProductName.value}(${o.deviceCount}台)`,
    value: o.orderId,
  }))
)

// 冲突检测
const conflictLicenses = ref([])
const showConflictTip = ref(false)
const skipConflictCheck = ref(false)

// 打开时重置（antd 无 @open 事件，用 watch visible）
watch(visible, (val) => {
  if (val) handleOpen()
})

async function loadOwnedProducts() {
  if (!form.targetCompanyId) return
  try {
    const res = await getTransferProductsAPI(form.targetCompanyId)
    if (res.code === 0) {
      ownedProducts.value = res.data?.list || []
    }
  } catch {
    ownedProducts.value = []
  }
}

async function onTargetCompanyChange(company) {
  // 切换企业时重置产品和设备选择
  form.productId = ''
  selectedProductName.value = ''
  selectedProductInfo.value = null
  ownedProducts.value = []
  clearSelection()
  await loadOwnedProducts()
}

async function onProductChange(val) {
  const p = ownedProducts.value.find(item => item.productId === val)
  selectedProductName.value = p?.productName || ''
  selectedProductInfo.value = null
  clearSelection()
  if (!val) return
  // 产品列表已包含可用设备数，直接展示信息卡片
  selectedProductInfo.value = {
    productName: p?.productName || '',
    availableCount: p?.availableCount || 0,
  }
  backendAvailableCount.value = p?.availableCount || 0

  // 如果当前是按生产工单模式，加载工单列表
  if (form.selectType === 2) {
    await loadProductionOrders()
  }
}

function clearSelection() {
  form.selectedLicenses = []
  form.selectAll = false
  form.productionOrderId = ''
  backendAvailableCount.value = 0
  form.licenseFile = ''
  productionOrders.value = []
}

async function onSelectTypeChange() {
  await loadBySelectType()
}

async function loadBySelectType() {
  if (form.selectType === 1) {
    // 全部设备：直接展示数量
    backendAvailableCount.value = selectedProductInfo.value?.availableCount || 0
  } else if (form.selectType === 2) {
    // 按生产工单：加载工单列表
    await loadProductionOrders()
  }
  // 导入 License：不做额外加载
}

async function loadProductionOrders() {
  if (!form.productId) return
  try {
    const res = await getTransferProductionOrdersAPI(form.productId)
    if (res.code === 0) {
      productionOrders.value = res.data?.list || []
    }
  } catch (e) {
    console.error(e)
    productionOrders.value = []
  }
}

async function onOrderChange(orderId) {
  if (!orderId) return
  form.productionOrderId = orderId
  form.selectedLicenses = []
  form.selectAll = false
  // 按工单模式：选择工单后直接记录，不再拉取设备列表
  const order = productionOrders.value.find(o => o.orderId === orderId)
  if (order) {
    backendAvailableCount.value = order.deviceCount || 0
  }
}

function getFileName(url) {
  return url.split('/').pop()
}

function handleImportUploadSuccess(file) {
  // uploadButtonFile 已挂 file.raw、file.url（含拼接域名），v-model 已回写 form.licenseFile
  if (!form.licenseFile) {
    message.error('文件上传失败，请重试')
    return
  }
  resetConflictState()
  message.success('文件上传成功')
  doCheckConflict()
}

function handleRemoveFile() {
  form.licenseFile = ''
  resetConflictState()
}

function resetConflictState() {
  showConflictTip.value = false
  skipConflictCheck.value = false
  conflictLicenses.value = []
}

async function doCheckConflict() {
  if (!form.productId) return
  if (form.selectType !== 3) return
  if (!form.licenseFile) return

  loading.value = true
  try {
    const checkRes = await checkTransferConflictAPI({
      productId: form.productId,
      selectType: form.selectType,
      productionOrderId: form.productionOrderId,
      licenseFile: form.licenseFile,
      licenseList: [],
    })
    if (checkRes.code === 0 && checkRes.data?.hasConflict) {
      conflictLicenses.value = checkRes.data.conflictLicenses || []
      showConflictTip.value = true
    }
  } catch (err) {
    console.error('冲突检测失败', err)
  } finally {
    loading.value = false
  }
}

function onContinueTransfer() {
  skipConflictCheck.value = true
  showConflictTip.value = false
  handleSubmit()
}

async function handleSubmit() {
  if (!form.targetCompanyId) {
    return message.warning('请选择接收企业')
  }
  if (!form.productId) {
    return message.warning('请选择转移产品')
  }
  // 按工单模式需校验已选工单
  if (form.selectType === 2 && !form.productionOrderId) {
    return message.warning('请选择生产工单')
  }
  if (!form.remark || !form.remark.trim()) {
    return message.warning('请填写转移备注')
  }

  // 导入License模式：校验文件
  if (form.selectType === 3 && !form.licenseFile) {
    return message.warning('请上传 License 文件')
  }

  // 冲突检测
  if (!skipConflictCheck.value) {
    await doCheckConflict()
    if (showConflictTip.value) return
  }

  loading.value = true
  try {
    const res = await createTransferAPI({
      targetCompanyId: form.targetCompanyId,
      productId: form.productId,
      selectType: form.selectType,
      productionOrderId: form.productionOrderId,
      licenseFile: form.licenseFile,
      remark: form.remark,
    })
    if (res.code === 0) {
      message.success(`转移任务已创建，单号：${res.data.transferNo}`)
      emit('success')
      visible.value = false
    }
  } catch (err) {
    if (err.response?.data?.message?.includes('已被其他转移锁定')) {
      message.error('所选设备已被其他转移锁定，请重新选择')
    } else {
      message.error(err.response?.data?.message || '提交失败，请重试')
    }
  } finally {
    loading.value = false
  }
}

function downloadTemplate() {
  const link = document.createElement('a')
  link.href = '/license模版.xlsx'
  link.download = 'license模版.xlsx'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

function handleOpen() {
  form.targetCompanyId = ''
  form.productId = ''
  form.selectType = 1
  form.productionOrderId = ''
  form.licenseFile = ''
  form.selectedLicenses = []
  form.selectAll = false
  form.remark = ''
  selectedProductName.value = ''
  selectedProductInfo.value = null
  ownedProducts.value = []
  conflictLicenses.value = []
  showConflictTip.value = false
  skipConflictCheck.value = false
  clearSelection()
}
</script>

<style scoped>
.text-danger { color: #f56c6c; }
.text-primary { color: #1677ff; }
.required-star { color: #f56c6c; margin-right: 4px; }
.hint-text {
  font-size: 12px;
  color: #909399;
  margin-top: 4px;
}
.product-info-card {
  background-color: #ecf5ff;
  border-radius: 4px;
  padding: 16px 20px;
  margin-top: 8px;
  display: flex;
  gap: 48px;
}
.info-row {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.info-label {
  font-size: 13px;
  color: #909399;
}
.info-value {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
}
.section-divider {
  display: flex;
  align-items: center;
  margin: 24px 0 16px;
  font-size: 14px;
  color: #606266;
}
.section-divider::before,
.section-divider::after {
  content: '';
  flex: 1;
  height: 1px;
  background-color: #e4e7ed;
}
.section-divider span {
  padding: 0 16px;
  white-space: nowrap;
}
.device-select-area {
  position: relative;
}
.device-select-area.disabled {
  opacity: 0.5;
  pointer-events: none;
}
.empty-hint {
  text-align: center;
  padding: 40px 0;
  color: #909399;
  font-size: 14px;
}
.form-row {
  display: flex;
  align-items: center;
  margin-bottom: 16px;
}
.form-label {
  width: 100px;
  font-size: 14px;
  color: #606266;
  flex-shrink: 0;
}
.device-total-card {
  background-color: #f6ffed;
  border: 1px solid #b7eb8f;
  border-radius: 4px;
  padding: 16px 20px;
  margin: 12px 0;
}
.device-total-title {
  font-size: 14px;
  color: #303133;
  line-height: 1.6;
}
.device-total-title strong {
  color: #303133;
}
.device-total-hint {
  font-size: 12px;
  color: #909399;
  margin-top: 6px;
}
.transfer-notice {
  background-color: #fdf6ec;
  border: 1px solid #f5dab1;
  border-radius: 4px;
  padding: 16px 20px;
  margin-top: 20px;
}
.notice-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  font-weight: 600;
  color: #e6a23c;
  margin-bottom: 8px;
}
.notice-list {
  margin: 0;
  padding-left: 20px;
  font-size: 13px;
  color: #606266;
  line-height: 2;
}
.notice-list li .text-danger {
  font-weight: 600;
}
.license-upload-section {
  margin-bottom: 16px;
}
.license-section-label {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 14px;
  color: #606266;
  margin-bottom: 8px;
}
.uploaded-file-name {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 8px;
  font-size: 13px;
  color: #606266;
}
.uploaded-file-name .anticon {
  color: #909399;
}
.conflict-tip {
  background-color: #fdf6ec;
  border: 1px solid #f5dab1;
  border-radius: 4px;
  padding: 16px 20px;
  margin: 16px 0;
}
.conflict-tip-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  font-weight: 600;
  color: #e6a23c;
  margin-bottom: 12px;
}
.conflict-license-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 12px;
}
.conflict-license-item {
  font-size: 13px;
  color: #e6a23c;
  background-color: #fff;
  padding: 2px 8px;
  border-radius: 4px;
  border: 1px solid #f5dab1;
}
</style>

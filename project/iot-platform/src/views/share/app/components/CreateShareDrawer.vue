<script setup>
import { ref, watch, computed, nextTick, h } from 'vue'
import { App } from 'antdv-next'
import { DownloadOutlined, CloseOutlined, SaveOutlined, ShareAltOutlined } from '@antdv-next/icons'
import cooperativeCompanySelect from '@/components/select/cooperativeCompanySelect.vue'
import productSelect from '@/components/select/productSelect.vue'
import appPlatformCascader from '@/components/select/appPlatformCascader.vue'
import uploadDragOnceFile from '@/components/upload/uploadDragOnceFile.vue'
import productionBatchSelect from './productionBatchSelect.vue'
import { createShareApp, overwriteShareLicense } from '@/api/share/app.js'
import { useAppStore } from '@/stores/app.js'
import { parseLicenseErrorMsg } from '../licenseError.js'

// 导入报错/覆盖确认弹窗宽度（antdv modal 默认 416px 过窄）
const IMPORT_ERROR_MODAL_WIDTH = 720

const { message, modal } = App.useApp()
const appStore = useAppStore()
const isPlatform = computed(() => appStore.isPlatform)

const props = defineProps({
  // 平台账号代操作：所选 App 企业（分出方）
  appCompanyId: { type: String, default: '' },
  appCompanyName: { type: String, default: '' },
})

const visible = defineModel({ type: Boolean, default: false })
const emit = defineEmits(['success', 'continueShare'])

// ── 表单 ──
const formRef = ref()
const submitting = ref(false)
const form = ref({
  appPlatforms: [],
  deviceSource: 1,
  partnerCompanyId: '',
  productId: '',
  deviceScope: 1,
  productionBatchNo: '',
  licenseFileUrl: '',
})

const rules = computed(() => ({
  appPlatforms: [{ required: true, message: '请选择分润应用', trigger: 'change', type: 'array', min: 1 }],
  deviceSource: [{ required: true, message: '请选择设备来源', trigger: 'change' }],
  partnerCompanyId: [{ required: needPartner.value, message: '请选择合作企业', trigger: 'change' }],
  productId: [{ required: needProduct.value, message: '请选择产品', trigger: 'change' }],
  deviceScope: [{ required: true, message: '请选择分润设备范围', trigger: 'change' }],
  productionBatchNo: [{ required: isProduction.value, message: '请选择生产批次', trigger: 'change' }],
  licenseFileUrl: [{ required: isDevice.value, message: '请上传License文件', trigger: 'change' }],
}))

const needPartner = computed(() => form.value.deviceSource === 2)
const isProduction = computed(() => form.value.deviceScope === 1)
const isDevice = computed(() => form.value.deviceScope === 2)
const needProduct = computed(() => !(form.value.deviceSource === 1 && form.value.deviceScope === 2))
const isOwnSpecifyDevice = computed(() => form.value.deviceSource === 1 && form.value.deviceScope === 2)

const deviceSourceOptions = [
  { label: '自有设备', value: 1 },
  { label: '合作设备', value: 2 },
]

const deviceScopeOptions = [
  { label: '按生产分润', value: 1 },
  { label: '指定设备分润', value: 2 },
]

// ── 选中的产品信息 ──
const selectedProduct = ref(null)

function handleProductChange(value, product) {
  selectedProduct.value = product || null
}

// ── 选中的批次信息 ──
const selectedBatch = ref(null)

function handleBatchChange(val, item) {
  selectedBatch.value = item || null
}

// 重置表单
function resetForm() {
  form.value = {
    appPlatforms: [],
    deviceSource: 1,
    partnerCompanyId: '',
    productId: '',
    deviceScope: 1,
    productionBatchNo: '',
    licenseFileUrl: '',
  }
  selectedProduct.value = null
  selectedBatch.value = null
  formRef.value?.clearValidate()
}

// 设备来源切换时清空合作企业和产品
watch(() => form.value.deviceSource, () => {
  form.value.partnerCompanyId = ''
  form.value.productId = ''
  form.value.productionBatchNo = ''
  form.value.licenseFileUrl = ''
  selectedProduct.value = null
  selectedBatch.value = null
  nextTick(() => formRef.value?.clearValidate(['partnerCompanyId', 'productId', 'productionBatchNo', 'licenseFileUrl']))
})

// 合作企业切换时清空产品和批次
watch(() => form.value.partnerCompanyId, () => {
  form.value.productId = ''
  form.value.productionBatchNo = ''
  selectedProduct.value = null
  selectedBatch.value = null
  nextTick(() => formRef.value?.clearValidate(['productId', 'productionBatchNo']))
})

// 产品切换时清空批次
watch(() => form.value.productId, () => {
  form.value.productionBatchNo = ''
  selectedBatch.value = null
  nextTick(() => formRef.value?.clearValidate(['productionBatchNo']))
})

// 分润设备范围切换时清空批次、文件和产品
watch(() => form.value.deviceScope, () => {
  form.value.productionBatchNo = ''
  form.value.licenseFileUrl = ''
  form.value.productId = ''
  selectedProduct.value = null
  selectedBatch.value = null
  nextTick(() => formRef.value?.clearValidate(['productionBatchNo', 'licenseFileUrl', 'productId']))
})

// 下载导入模板
function downloadTemplate() {
  window.open('/license模版.xlsx')
}

// 分润应用勾选后立即触发该校验，避免自定义组件 change 时序导致错误提示滞后
function handleAppsChange() {
  nextTick(() => formRef.value?.validateFields('appPlatforms').catch(() => {}))
}

// ── 提交 ──
// 覆盖流程进行中标志：覆盖确认弹窗的 onOk 内需要连续调用「覆盖接口 + 重建接口」，
// 这段时间同样必须阻断重复提交，否则会二次执行 overwrite 删除 License
const overwriting = ref(false)

async function handleSubmit(continueShare = false) {
  // 防连点重入守卫：请求未返回前忽略重复点击
  // （后端另有企业级 Redis 互斥锁兜底，见 App分润防重复提交-技术方案.md）
  if (submitting.value || overwriting.value) return

  // 先在同步阶段占位，再进入 await：校验与请求都是异步的，
  // 若在 await 之后才置位，这些等待窗口内按钮仍可被点击造成重复提交
  submitting.value = true
  // 覆盖流程由 onOk 全程自持 submitting，此处置位表示「本次提交尚未落定」
  let keepLocked = false
  try {
    await formRef.value.validate()
    const data = {
      app: JSON.stringify(form.value.appPlatforms),
      deviceSource: form.value.deviceSource,
      deviceScope: form.value.deviceScope,
    }
    if (props.appCompanyId) data.fromCompanyId = props.appCompanyId
    if (needProduct.value) data.productId = form.value.productId
    if (needPartner.value) data.cooperationCompanyId = form.value.partnerCompanyId
    if (isProduction.value) data.produceOrderId = form.value.productionBatchNo
    if (isDevice.value) data.deviceFile = form.value.licenseFileUrl
    const res = await createShareApp(data)
    if (res.code === 40200) {
      const duplicateInfo = parseLicenseErrorMsg(res.msg)

      // 指定设备分润：确认覆盖模式（无论自有设备还是合作设备）
      if (isDevice.value) {
        // 弹窗仍处于待确认状态，submitting 需由 onOk（或用户取消）继续持有，
        // 不能在本函数的 finally 中复位，否则抽屉按钮会重新可用而开启第二次提交
        keepLocked = true
        // onOk 确认覆盖才执行覆盖逻辑；点「取消覆盖」、X、ESC 或遮罩均不执行任何变更
        // onOk 返回 Promise，组件库会自动为确认按钮加 loading 并阻断其重复点击
        modal.confirm({
          title: '分润设备重复',
          width: IMPORT_ERROR_MODAL_WIDTH,
          content: h('div', [
            h('div', {
              style: { marginBottom: '12px', fontSize: '14px', color: '#303133' }
            }, `导入设备中存在 ${duplicateInfo.total} 台已分配过分润的设备：`),
            h('div', {
              style: {
                background: '#fdf6ec', border: '1px solid #faecd8', borderRadius: '6px',
                padding: '12px 16px', color: '#e6a23c', fontSize: '13px', lineHeight: '1.8',
                wordBreak: 'break-all', maxHeight: '240px', overflowY: 'auto',
              }
            }, duplicateInfo.text),
            h('div', {
              style: { marginTop: '12px', fontSize: '14px', color: '#303133' }
            }, '若继续分配，则存在配置的设备分润将按照当前配置生效。'),
          ]),
          okText: '确认覆盖',
          okButtonProps: { danger: true },
          // 取消按钮显式展示：用户可主动放弃覆盖，不执行任何变更
          cancelText: '取消覆盖',
          onOk: async () => {
            // 覆盖流程重入守卫：确认覆盖要连打「覆盖接口 + 重建接口」，
            // 两次调用之间若被重入，会重复删除 License 并产生重复批次
            if (overwriting.value) return false
            if (!keepLocked) return false // 已由取消路径落定，忽略迟到的确认
            overwriting.value = true
            try {
              // 用户确认覆盖 → 先调用覆盖接口删除重复license，再重新创建
              await overwriteShareLicense({ deviceFile: form.value.licenseFileUrl })
              const retryRes = await createShareApp(data)
              if (retryRes.code === 0) {
                message.success('创建成功')
                visible.value = false
                emit('success')
                if (continueShare) {
                  emit('continueShare', retryRes.data, {
                    deviceSource: form.value.deviceSource,
                    deviceScope: form.value.deviceScope,
                  })
                }
              }
            } finally {
              // 覆盖流程落定，此时才放开抽屉按钮
              overwriting.value = false
              keepLocked = false
              submitting.value = false
            }
            return true
          },
          // 用户取消（点「取消覆盖」、X、ESC 或遮罩）：不执行任何变更，
          // 必须在此释放 submitting，否则抽屉按钮会永久停留在 loading 状态
          onCancel: () => {
            // 覆盖流程已在执行（覆盖接口 + 重建接口尚未返回）：忽略本次取消，
            // 避免复位 submitting/keepLocked 后抽屉按钮恢复可用而发起第二次提交；
            // 该流程的 finally 会负责复位
            if (overwriting.value) return
            if (!keepLocked) return
            keepLocked = false
            overwriting.value = false
            submitting.value = false
          },
        })
        return
      }

      // 按生产分润：拒绝模式（批次已配置则不可覆盖）
      modal.error({
        title: '导入报错',
        width: IMPORT_ERROR_MODAL_WIDTH,
        content: h('div', [
          h('div', {
            style: { marginBottom: '12px', fontSize: '14px', color: '#303133' }
          }, `导入设备中存在 ${duplicateInfo.total} 台已分配过分润的设备，请重新选择分润设备`),
          h('div', {
            style: {
              background: '#fef0f0', border: '1px solid #fde2e2', borderRadius: '6px',
              padding: '12px 16px', color: '#f56c6c', fontSize: '13px', lineHeight: '1.8',
              wordBreak: 'break-all', maxHeight: '240px', overflowY: 'auto',
            }
          }, duplicateInfo.text),
        ]),
        okText: '我知道了',
      })
      return
    }
    if (res.code === 40201) {
      // License企业归属不合法（自有设备）
      const invalidInfo = parseLicenseErrorMsg(res.msg)
      modal.error({
        title: '导入报错',
        width: IMPORT_ERROR_MODAL_WIDTH,
        content: h('div', [
          h('div', {
            style: { marginBottom: '12px', fontSize: '14px', color: '#303133' }
          }, `导入设备中存在 ${invalidInfo.total} 台设备非法，请重新导入：`),
          h('div', {
            style: {
              background: '#fef0f0', border: '1px solid #fde2e2', borderRadius: '6px',
              padding: '12px 16px', color: '#f56c6c', fontSize: '13px', lineHeight: '1.8',
              wordBreak: 'break-all', maxHeight: '240px', overflowY: 'auto',
            }
          }, invalidInfo.text),
        ]),
        okText: '我知道了',
      })
      return
    }
    if (res.code === 40202) {
      // 设备已被转移到其他企业，无法创建分成
      const transferredInfo = parseLicenseErrorMsg(res.msg)
      modal.error({
        title: '导入报错',
        width: IMPORT_ERROR_MODAL_WIDTH,
        content: h('div', [
          h('div', {
            style: { marginBottom: '12px', fontSize: '14px', color: '#303133' }
          }, `导入设备中存在 ${transferredInfo.total} 台设备已被转移到其他企业，无法创建分成：`),
          h('div', {
            style: {
              background: '#fef0f0', border: '1px solid #fde2e2', borderRadius: '6px',
              padding: '12px 16px', color: '#f56c6c', fontSize: '13px', lineHeight: '1.8',
              wordBreak: 'break-all', maxHeight: '240px', overflowY: 'auto',
            }
          }, transferredInfo.text),
        ]),
        okText: '我知道了',
      })
      return
    }
    if (res.code === 40203) {
      // 同一应用+设备企业下已存在企业分润配置
      modal.error({
        title: '导入报错',
        width: IMPORT_ERROR_MODAL_WIDTH,
        content: h('div', [
          h('div', {
            style: { marginBottom: '12px', fontSize: '14px', color: '#303133' }
          }, '创建失败'),
          h('div', {
            style: {
              background: '#fef0f0', border: '1px solid #fde2e2', borderRadius: '6px',
              padding: '12px 16px', color: '#f56c6c', fontSize: '13px', lineHeight: '1.8',
              wordBreak: 'break-all',
            }
          }, res.msg || '同一应用下已存在该设备企业的分润配置，无法重复创建'),
        ]),
        okText: '我知道了',
      })
      return
    }
    if (res.code === 0) {
      message.success('创建成功')
      visible.value = false
      emit('success')
      if (continueShare) {
        emit('continueShare', res.data, {
          deviceSource: form.value.deviceSource,
          deviceScope: form.value.deviceScope,
        })
      }
    } else {
      // 兜底：其他未预期的错误码
      message.error(res.msg || `请求失败，错误码：${res.code}`)
    }
  } finally {
    // 覆盖确认弹窗仍在等待用户操作时不复位：由 onOk（或用户取消后的下一次提交）
    // 负责放开，避免弹窗停留期间抽屉按钮恢复可用而开启第二次提交
    if (!keepLocked) submitting.value = false
  }
}

// 打开时重置
watch(visible, (val) => {
  if (val) resetForm()
})
</script>

<template>
  <a-drawer v-model:open="visible" title="创建分润" :size="'50%'" destroy-on-hidden>
    <a-form ref="formRef" :model="form" :rules="rules" layout="vertical" class="pr-20">
      <!-- App 企业（平台代企业操作） -->
      <a-form-item v-if="isPlatform" label="App 企业">
        <div class="font-600">{{ appCompanyName || appCompanyId || '—' }}</div>
        <div class="text-12 color-#999">{{ appCompanyId }}</div>
      </a-form-item>

      <!-- 分润应用 -->
      <a-form-item label="分润应用" name="appPlatforms">
        <appPlatformCascader v-model="form.appPlatforms" :company-id="appCompanyId" multiple placeholder="请选择分润应用"
          class="w-full" @change="handleAppsChange" />
      </a-form-item>

      <!-- 设备来源 -->
      <a-form-item label="设备来源" name="deviceSource">
        <a-radio-group v-model:value="form.deviceSource" :options="deviceSourceOptions" />
      </a-form-item>

      <!-- 合作企业（仅合作设备时显示） -->
      <a-form-item v-if="needPartner" label="合作企业" name="partnerCompanyId">
        <cooperativeCompanySelect v-model="form.partnerCompanyId" :company-id="appCompanyId"
          placeholder="请选择合作企业" class="w-full" />
      </a-form-item>

      <!-- 分润设备范围（自有设备时在产品选择之前） -->
      <a-form-item v-if="form.deviceSource === 1" label="分润设备方式" name="deviceScope">
        <a-radio-group v-model:value="form.deviceScope" :options="deviceScopeOptions" option-type="button" />
      </a-form-item>

      <!-- 选择产品（自有设备+指定设备时隐藏） -->
      <a-form-item v-if="needProduct" label="选择产品" name="productId">
        <productSelect v-model="form.productId" :company-id="needPartner ? form.partnerCompanyId : appCompanyId"
          :product-kind="2" :disabled="needPartner && !form.partnerCompanyId" class="w-full"
          @change="handleProductChange" />
        <div v-show="selectedProduct" class="text-12 color-#999 mt-4">
          产品ID: {{ selectedProduct?.productId }}
        </div>
      </a-form-item>

      <!-- 分润设备范围（合作设备时在产品选择之后） -->
      <a-form-item v-if="needPartner" label="分润设备范围" name="deviceScope">
        <a-radio-group v-model:value="form.deviceScope" :options="deviceScopeOptions" option-type="button" />
      </a-form-item>

      <!-- 选择生产批次（仅按生产分润时显示） -->
      <a-form-item v-if="isProduction" label="选择生产批次" name="productionBatchNo">
        <productionBatchSelect v-model="form.productionBatchNo" :product-id="form.productId"
          :company-id="needPartner ? form.partnerCompanyId : appCompanyId" :disabled="!form.productId"
          @change="handleBatchChange" />
        <div v-show="selectedBatch" class="text-12 color-#999 mt-4">
          工单ID: {{ selectedBatch?.produceOrderId }}
        </div>
        <a-alert v-show="selectedBatch" type="success" :closable="false" show-icon class="mt-8"
          :title="`该生产批次包含设备：${selectedBatch?.licenseCount ?? ''} 台`" />
      </a-form-item>

      <!-- 导入分润设备License（仅指定设备分润时显示） -->
      <a-form-item v-if="isDevice" label="导入分润设备（License）" name="licenseFileUrl">
        <div class="w-full">

        <uploadDragOnceFile
          v-model="form.licenseFileUrl"
          accept=".xlsx,.xls"
          label="点击或拖拽License文件上传"
          hint="支持 xlsx/xls 格式，单次最多5000条"
        />
          <div class="mt-8">
            <a-button type="link" @click="downloadTemplate">
              <template #icon><DownloadOutlined /></template>下载导入模板
            </a-button>
            <div class="text-12 color-#999 mt-4">单次最多导入5000个License。</div>
          </div>
        </div>
      </a-form-item>
    </a-form>

    <template #footer>
      <div class="flex items-center justify-between w-full">
        <div class="text-12 color-#999">
          <!-- 底部状态提示预留 -->
        </div>
        <div class="flex gap-8">
          <a-button @click="visible = false"><template #icon><CloseOutlined /></template>取消</a-button>
          <a-button v-if="!isOwnSpecifyDevice" :loading="submitting" :disabled="submitting"
            @click="handleSubmit(false)"><template #icon><SaveOutlined /></template>仅保存</a-button>
          <a-button type="primary" :loading="submitting" :disabled="submitting" @click="handleSubmit(true)">
            <template #icon><ShareAltOutlined /></template>继续分润
          </a-button>
        </div>
      </div>
    </template>
  </a-drawer>
</template>

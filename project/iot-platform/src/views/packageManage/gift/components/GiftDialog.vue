<script setup>
import { computed, nextTick, reactive, ref, watch } from 'vue'
import { App } from 'antdv-next'
import { CheckOutlined, CloseOutlined, DownloadOutlined } from '@antdv-next/icons'
import { giftPackage, validatePackageOpen } from '@/api/packages/packageGift.js'
import PackageSelect from '@/components/searchSelect/packageSelect.vue'
import { useAppStore } from '@/stores/app.js'
import UploadOnceFile from '@/components/upload/uploadOnceFile.vue'
import ProduceOrderSelect from '@/components/produceOrderSelect/ProduceOrderSelect.vue'
import LicensePreview from '@/components/produceOrderSelect/LicensePreview.vue'
import InvalidDeviceModal from './InvalidDeviceModal.vue'
import InvalidUserModal from './InvalidUserModal.vue'
import RepeatGiftModal from './RepeatGiftModal.vue'
import { downloadInvalidDeviceCSV, downloadInvalidUserCSV, downloadRepeatGiftCSV } from '@/utils/csvDownload.js'

const { message, modal } = App.useApp()

const show = defineModel('show', { default: false })
const emit = defineEmits(['success'])

// 校验/开通管线ID：取消或重新打开时递增，使进行中的异步链失效，防止"校验中取消后仍静默开通"
let pipelineId = 0

const props = defineProps({
  defaultOrderId: { type: String, default: '' },
  defaultOrderName: { type: String, default: '' },
  defaultLicenseCount: { type: Number, default: 0 },
  defaultCompanyId: { type: String, default: '' },
})

const appStore = useAppStore()

// 按钮状态机
const buttonState = ref('idle') // 'idle' | 'validating' | 'modal' | 'granting'
const validatedTargets = ref([])
const parsedTargets = ref([])

// 弹窗状态（Promise resolve 模式）
const showInvalidDeviceModal = ref(false)
const showInvalidUserModal = ref(false)
const showRepeatGiftModal = ref(false)
const deviceModalResolve = ref(null)
const userModalResolve = ref(null)
const repeatModalResolve = ref(null)
const deviceValidateResult = ref(null)
const userValidateResult = ref(null)
const repeatValidateResult = ref(null)

// 表单数据
const form = reactive({
    applicationDirection: 1,
    targetType: 1,
    inputMode: 2,
    manualInput: '',
    fileUrl: '',
    effectType: 1,
    packageId: '',
    remark: '',
    sourceType: 1,
    produceOrderId: '',
})

// 选中工单的完整信息
const selectedOrder = ref(null)

// 生效企业：按工单赠送时取所选工单所属企业，否则取当前登录企业（平台管理员为 "0"）
const effectiveCompanyId = computed(() => {
  if (form.inputMode === 3 && selectedOrder.value?.companyId) {
    return selectedOrder.value.companyId
  }
  return appStore.companyId || ''
})

const identTypeOptions = computed(() => {
    if (form.applicationDirection === 1) {
        return [
            { label: 'License', value: 1 },
            { label: 'DID', value: 2 },
        ]
    }
    return [
        { label: 'UID', value: 3 },
        { label: '账号', value: 4 },
        { label: 'License', value: 1 },
        { label: 'DID', value: 2 },
    ]
})

// 处理方式选项（按工单选择仅在设备方向且非DID时显示）
const inputModeOptions = computed(() => {
    const list = [
        { label: '手动输入', value: 1 },
        { label: '文件导入', value: 2 },
    ]
    if (form.applicationDirection === 1 && form.targetType !== 2) list.push({ label: '按工单选择', value: 3 })
    return list
})

const identLabel = computed(() => {
    const found = identTypeOptions.value.find(o => o.value === form.targetType)
    return found?.label || ''
})

// 「后生效」仅支持「设备方向 + License」：用户方向禁用；DID 两个方向均禁用（v3）
const effectDisabled = computed(() => form.applicationDirection === 2 || form.targetType === 2)
const showAccountWarning = computed(() => form.applicationDirection === 2 && form.targetType === 4)
const uploadBtnText = computed(() => `选取 ${identLabel.value} 数据文件`)

const footerDeterminedText = computed(() => {
    if (buttonState.value === 'validating') return '校验中...'
    if (buttonState.value === 'granting') return '开通中...'
    return '确定'
})

watch(() => form.targetType, (val) => {
    // DID 不支持「后生效」：切到 DID 时一律重置为立即生效（v3）
    if (val === 2) form.effectType = 1
    if (val === 2 && form.inputMode === 3) {
        form.inputMode = 2
        form.produceOrderId = ''
        selectedOrder.value = null
        form.sourceType = 1
        form.effectType = 1
    }
})

watch(() => form.applicationDirection, (val) => {
    form.targetType = identTypeOptions.value[0].value
    form.packageId = ''
    if (val === 2) {
        form.effectType = 1
        if (form.inputMode === 3) {
            form.inputMode = 2
            form.produceOrderId = ''
            selectedOrder.value = null
        }
    }
})

watch(() => form.inputMode, (val, oldVal) => {
    if (oldVal === 3) {
        form.produceOrderId = ''
        selectedOrder.value = null
        form.effectType = 1
    }
    form.sourceType = val === 3 ? 2 : 1
    if (val === 3) form.effectType = 2
})

function handleOrderChange(info) { selectedOrder.value = info }
function handleOrderClear() { selectedOrder.value = null }

function handleOpen() {
  pipelineId++ // 使上一轮未完成的校验/开通异步链失效
  form.applicationDirection = 1
  form.targetType = 1
  form.inputMode = 2
  form.manualInput = ''
  form.fileUrl = ''
  form.effectType = 1
  form.packageId = ''
  form.remark = ''
  form.sourceType = 1
  form.produceOrderId = ''
  selectedOrder.value = null
  buttonState.value = 'idle'
  validatedTargets.value = []
  parsedTargets.value = []
  showInvalidDeviceModal.value = false
  showInvalidUserModal.value = false
  showRepeatGiftModal.value = false
  deviceValidateResult.value = null
  userValidateResult.value = null
  repeatValidateResult.value = null
  deviceModalResolve.value = null
  userModalResolve.value = null
  repeatModalResolve.value = null

  if (props.defaultOrderId) {
    nextTick(() => {
      form.inputMode = 3
      form.produceOrderId = props.defaultOrderId
      form.effectType = 2
      form.sourceType = 2
      selectedOrder.value = {
        orderId: props.defaultOrderId,
        orderName: props.defaultOrderName || '',
        licenseCount: props.defaultLicenseCount || 0,
        companyId: props.defaultCompanyId || '',
      }
    })
  }
}

// 打开初始化（统一 watch，勿用 @open/@after-open-change）
watch(show, (val) => { if (val) handleOpen() })

function handleClose() {
    pipelineId++ // 用户取消/关闭 Drawer：使进行中的校验/开通异步链失效，防止静默开通
    show.value = false
}

function handleDownloadTemplate() {
    // 按标识类型下载对应模板：License→license模版、DID→设备id模板、UID→uid模板、账号→账号模板
    const templateMap = {
        1: '/license模版.xlsx',
        2: '/设备id模板.xlsx',
        3: '/uid模板.xlsx',
        4: '/账号模板.xlsx',
    }
    window.open(templateMap[form.targetType] || '/license模版.xlsx')
}

// --------------- 校验流水线 ---------------
async function callValidate(params) {
    try {
        const res = await validatePackageOpen(params)
        if (res.code !== 0) {
            // 错误提示已由 request 拦截器统一弹窗（含后端返回的具体错误文案），这里不重复提示
            return null
        }
        return res.data || {}
    } catch {
        return null
    }
}

function showDeviceModal(result) {
    return new Promise((resolve) => {
        deviceValidateResult.value = result
        deviceModalResolve.value = resolve
        showInvalidDeviceModal.value = true
        buttonState.value = 'modal'
    })
}
function showUserModal(result) {
    return new Promise((resolve) => {
        userValidateResult.value = result
        userModalResolve.value = resolve
        showInvalidUserModal.value = true
        buttonState.value = 'modal'
    })
}
function showRepeatModal(result) {
    return new Promise((resolve) => {
        repeatValidateResult.value = result
        repeatModalResolve.value = resolve
        showRepeatGiftModal.value = true
        buttonState.value = 'modal'
    })
}

function onDeviceModalCancel() { showInvalidDeviceModal.value = false; deviceModalResolve.value?.('cancel') }
function onDeviceModalDownloadOnly() { showInvalidDeviceModal.value = false; deviceModalResolve.value?.('download_only') }
function onDeviceModalContinue() { showInvalidDeviceModal.value = false; deviceModalResolve.value?.('continue') }

function onUserModalCancel() { showInvalidUserModal.value = false; userModalResolve.value?.('cancel') }
function onUserModalDownloadOnly() { showInvalidUserModal.value = false; userModalResolve.value?.('download_only') }
function onUserModalContinue() { showInvalidUserModal.value = false; userModalResolve.value?.('continue') }

function onRepeatModalCancel() { showRepeatGiftModal.value = false; repeatModalResolve.value?.('cancel') }
function onRepeatModalAll() { showRepeatGiftModal.value = false; repeatModalResolve.value?.('all') }
function onRepeatModalFilter() { showRepeatGiftModal.value = false; repeatModalResolve.value?.('filter') }

async function handleSubmit() {
    // 记录当前管线ID，后续每个异步步骤后校验，若已失效（用户取消/重开）则终止，防止静默开通
    const currentPipeline = ++pipelineId
    const isStale = () => pipelineId !== currentPipeline
    const staleReset = () => { if (!isStale()) buttonState.value = 'idle' }

    // --- 表单校验 ---
    if (form.inputMode === 1 && !form.manualInput.trim()) { message.warning('请输入内容'); return }
    if (form.inputMode === 2 && !form.fileUrl) { message.warning('请上传文件'); return }
    if (form.inputMode === 3) {
        if (!form.produceOrderId) { message.warning('请选择生产工单'); return }
        if (selectedOrder.value?.licenseCount === 0) { message.warning('该工单下暂无License，请选择其他工单'); return }
    }
    if (!form.packageId) { message.warning('请选择套餐'); return }

    if (form.inputMode === 3) {
        // modal.confirm 取消不 reject，用 onOk/onCancel 决定是否继续
        const confirmed = await new Promise((resolve) => {
            modal.confirm({
                title: '确认开通',
                content: `确认为工单「${selectedOrder.value?.orderName || form.produceOrderId}」下的 ${selectedOrder.value?.licenseCount ?? 0} 个 License 开通所选套餐？`,
                okText: '确认',
                cancelText: '取消',
                onOk: () => resolve(true),
                onCancel: () => resolve(false),
            })
        })
        if (!confirmed) return
    }

    buttonState.value = 'validating'
    const companyId = effectiveCompanyId.value

    const baseParams = {
        applicationDirection: form.applicationDirection,
        targetType: form.targetType,
        targets: form.inputMode === 1 ? form.manualInput.split(/[,，\n]/).map(s => s.trim()).filter(Boolean) : [],
        file: form.inputMode === 2 ? (form.fileUrl || undefined) : undefined,
        sourceType: form.sourceType,
        produceOrderId: form.sourceType === 2 ? form.produceOrderId : undefined,
        effectType: form.effectType,
        companyId: companyId,
        deviceCompanyId: companyId,
    }

    // 首阶段解析完成后，后续 stage 与开通请求以已解析 targets 为准（sourceType=1 手动模式），
    // 不再携带 file/工单来源参数，避免后端对完整文件/工单列表重复解析导致过滤子集失效
    const resolvedParams = (targets) => ({
        applicationDirection: form.applicationDirection,
        targetType: form.targetType,
        targets,
        sourceType: 1,
        file: undefined,
        produceOrderId: undefined,
        effectType: form.effectType,
        companyId: companyId,
        deviceCompanyId: companyId,
    })

    // 根据应用方向决定先校验设备还是用户
    if (form.applicationDirection === 1) {
        // ===== 设备方向 =====
        const deviceResult = await callValidate({ ...baseParams, stage: 1 })
        if (isStale()) return
        if (!deviceResult) { staleReset(); return }
        if (deviceResult.parsedTargets?.length) { parsedTargets.value = deviceResult.parsedTargets }

        if (deviceResult.deviceResult?.invalidLicenses?.length > 0) {
            const action = await showDeviceModal(deviceResult.deviceResult)
            if (isStale()) return
            if (action === 'cancel') { staleReset(); return }
            if (action === 'download_only') {
                downloadInvalidDeviceCSV(deviceResult.deviceResult.invalidLicenses, form.targetType)
                staleReset()
                return
            }
            downloadInvalidDeviceCSV(deviceResult.deviceResult.invalidLicenses, form.targetType)
            validatedTargets.value = deviceResult.deviceResult.validLicenses
            if (validatedTargets.value.length === 0) {
                message.warning('过滤后无可开通目标')
                staleReset()
                return
            }
        } else {
            validatedTargets.value = parsedTargets.value
        }

        // 重复赠送校验（以已解析的有效子集为准）
        const repeatResult = await callValidate({ ...resolvedParams(validatedTargets.value), stage: 3 })
        if (isStale()) return
        if (!repeatResult) { staleReset(); return }

        if (repeatResult.repeatResult?.giftedTargets?.length > 0) {
            const action = await showRepeatModal(repeatResult.repeatResult)
            if (isStale()) return
            if (action === 'cancel') { staleReset(); return }
            if (action === 'filter') {
                validatedTargets.value = repeatResult.repeatResult.notGiftedTargets
            }
            downloadRepeatGiftCSV(repeatResult.repeatResult, action, form.targetType, form.applicationDirection === 1 ? '设备' : '用户')
            if (action === 'filter' && validatedTargets.value.length === 0) {
                message.warning('过滤后无可开通目标，未执行开通操作')
                staleReset()
                return
            }
        }
    } else {
        // ===== 用户方向 =====
        const userResult = await callValidate({ ...baseParams, stage: 2 })
        if (isStale()) return
        if (!userResult) { staleReset(); return }
        if (userResult.parsedTargets?.length) { parsedTargets.value = userResult.parsedTargets }

        if (userResult.userResult?.invalidTargets?.length > 0) {
            const action = await showUserModal(userResult.userResult)
            if (isStale()) return
            if (action === 'cancel') { staleReset(); return }
            if (action === 'download_only') {
                downloadInvalidUserCSV(userResult.userResult.invalidTargets, form.targetType)
                staleReset()
                return
            }
            downloadInvalidUserCSV(userResult.userResult.invalidTargets, form.targetType)
            validatedTargets.value = userResult.userResult.validTargets
            if (validatedTargets.value.length === 0) {
                message.warning('过滤后无可开通目标')
                staleReset()
                return
            }
        } else {
            validatedTargets.value = parsedTargets.value
        }

        // 重复赠送校验（以已解析的有效子集为准）
        const repeatResult = await callValidate({ ...resolvedParams(validatedTargets.value), stage: 3 })
        if (isStale()) return
        if (!repeatResult) { staleReset(); return }

        if (repeatResult.repeatResult?.giftedTargets?.length > 0) {
            const action = await showRepeatModal(repeatResult.repeatResult)
            if (isStale()) return
            if (action === 'cancel') { staleReset(); return }
            if (action === 'filter') {
                validatedTargets.value = repeatResult.repeatResult.notGiftedTargets
            }
            downloadRepeatGiftCSV(repeatResult.repeatResult, action, form.targetType, form.applicationDirection === 1 ? '设备' : '用户')
            if (action === 'filter' && validatedTargets.value.length === 0) {
                message.warning('过滤后无可开通目标，未执行开通操作')
                staleReset()
                return
            }
        }
    }

    if (isStale()) return
    if (validatedTargets.value.length === 0) {
        message.warning('校验通过但无有效开通目标')
        staleReset()
        return
    }

    // 执行开通
    buttonState.value = 'granting'
    try {
        const res = await giftPackage({
            applicationDirection: form.applicationDirection,
            targetType: form.targetType,
            targets: validatedTargets.value,
            companyId: companyId,
            deviceCompanyId: companyId,
            packageCompanyId: companyId,
            packageId: form.packageId,
            effectType: form.effectType,
            // 开通请求需保留真实来源：按工单模式携带工单来源，供后端记录来源信息
            sourceType: form.sourceType,
            produceOrderId: form.sourceType === 2 ? form.produceOrderId : undefined,
            remark: form.remark,
        })
        if (isStale()) return
        if (res.code === 0) {
            message.success('操作成功')
            show.value = false
            emit('success')
        }
    } catch { /* ignore */ } finally {
        staleReset()
    }
}
</script>

<template>
    <a-drawer v-model:open="show" :size="'60%'" placement="right"
        :mask="{ closable: false }" destroy-on-hidden>
        <template #title>
            <span class="text-16 font-600">套餐开通</span>
        </template>

        <!-- 温馨提示 -->
        <a-alert type="warning" show-icon :closable="false" class="mb-20"
            title="温馨提示"
            description="开通(赠送)套餐将会扣除套餐底价，请确保企业余额充足，欠费将会影响平台服务使用。" />

        <a-form layout="vertical" class="gift-form">
            <!-- 应用方向 & 标识类型 -->
            <div class="flex gap-40">
                <a-form-item label="应用方向" required class="flex-1">
                    <a-radio-group v-model:value="form.applicationDirection" option-type="button"
                        :options="[{ label: '设备', value: 1 }, { label: '用户', value: 2 }]" />
                </a-form-item>
                <a-form-item label="标识类型" required class="flex-1">
                    <a-radio-group v-model:value="form.targetType" option-type="button"
                        :options="identTypeOptions" />
                </a-form-item>
            </div>

            <!-- 处理方式 -->
            <a-form-item label="处理方式" required>
                <a-radio-group v-model:value="form.inputMode" :options="inputModeOptions" />
            </a-form-item>

            <!-- 手动输入 -->
            <template v-if="form.inputMode === 1">
                <div v-if="showAccountWarning" class="text-red-500 text-12 mb-8">若用户账号为手机号，请输入国际区号，例如：国内的账号为 18100001234，则输入86-18100001234</div>
                <a-form-item>
                    <a-textarea v-model:value="form.manualInput" :rows="6"
                        placeholder="请输入，多个请用英文逗号或换行分隔" />
                </a-form-item>
            </template>

            <!-- 文件导入 -->
            <template v-if="form.inputMode === 2">
                <div v-if="showAccountWarning" class="text-red-500 text-12 mb-8">若用户账号为手机号，请输入国际区号，例如：国内的账号为 18100001234，则输入86-18100001234</div>
                <div class="upload-area">
                    <UploadOnceFile v-model="form.fileUrl" accept=".xlsx,.xls" :label="uploadBtnText" />
                    <div class="upload-tip">请上传 大小不超过 10MB 格式为 xlsx/xls 的文件</div>
                    <div class="download-link" @click="handleDownloadTemplate">
                        <DownloadOutlined class="mr-4" />下载标准模板
                    </div>
                </div>
            </template>

            <!-- 按工单选择 -->
            <template v-if="form.inputMode === 3">
                <a-form-item label="选择生产工单" required>
                    <ProduceOrderSelect
                        v-model="form.produceOrderId"
                        @change="handleOrderChange"
                        @clear="handleOrderClear"
                    />
                </a-form-item>
                <LicensePreview
                    v-if="form.produceOrderId"
                    :order-id="form.produceOrderId"
                    :license-count="selectedOrder?.licenseCount ?? 0"
                />
            </template>

            <!-- 生效方式 -->
            <a-form-item label="生效方式" required>
                <a-radio-group v-model:value="form.effectType" :disabled="effectDisabled"
                    :options="[{ label: '立即生效', value: 1 }, { label: '后生效（用户绑定后）', value: 2 }]" />
            </a-form-item>

            <!-- 选择套餐 -->
            <a-form-item label="选择套餐" required>
                <div class="flex gap-8" style="width: 100%;">
                    <PackageSelect :company-id="effectiveCompanyId" v-model="form.packageId" :application-direction="form.applicationDirection" />
                </div>
            </a-form-item>

            <!-- 备注 -->
            <a-form-item label="备注">
                <a-textarea v-model:value="form.remark" :rows="4" :maxlength="200"
                    show-count placeholder="请输入赠送用途，如：售后补偿、活动促销等" />
            </a-form-item>
        </a-form>

        <template #footer>
            <a-space>
                <a-button @click="handleClose" :disabled="buttonState === 'modal' || buttonState === 'granting'">
                    <template #icon><CloseOutlined /></template>取消
                </a-button>
                <a-button type="primary" :loading="buttonState === 'validating' || buttonState === 'granting'"
                    :disabled="buttonState === 'modal'" @click="handleSubmit">
                    <template #icon><CheckOutlined /></template>{{ footerDeterminedText }}
                </a-button>
            </a-space>
        </template>

        <!-- 弹窗A：非法设备 -->
        <InvalidDeviceModal
            v-model="showInvalidDeviceModal"
            :valid-licenses="deviceValidateResult?.validLicenses ?? []"
            :invalid-licenses="deviceValidateResult?.invalidLicenses ?? []"
            :ident-label="identLabel"
            @cancel="onDeviceModalCancel"
            @download-only="onDeviceModalDownloadOnly"
            @continue="onDeviceModalContinue"
        />
        <!-- 弹窗B：非法用户 -->
        <InvalidUserModal
            v-model="showInvalidUserModal"
            :valid-targets="userValidateResult?.validTargets ?? []"
            :invalid-targets="userValidateResult?.invalidTargets ?? []"
            :is-device-target="form.targetType === 1 || form.targetType === 2"
            @cancel="onUserModalCancel"
            @download-only="onUserModalDownloadOnly"
            @continue="onUserModalContinue"
        />
        <!-- 弹窗C：重复赠送 -->
        <RepeatGiftModal
            v-model="showRepeatGiftModal"
            :not-gifted-targets="repeatValidateResult?.notGiftedTargets ?? []"
            :gifted-targets="repeatValidateResult?.giftedTargets ?? []"
            :ident-label="form.applicationDirection === 1 ? '设备' : '用户'"
            @cancel="onRepeatModalCancel"
            @all="onRepeatModalAll"
            @filter="onRepeatModalFilter"
        />
    </a-drawer>
</template>

<style scoped>
.gift-form { padding: 0 4px; }
.upload-area {
    border: 1px dashed #d9d9d9;
    border-radius: 8px;
    padding: 24px;
    margin-bottom: 20px;
    text-align: center;
}
.upload-tip {
    color: #999;
    font-size: 12px;
    margin-top: 8px;
}
.download-link {
    display: inline-flex;
    align-items: center;
    color: #1677ff;
    cursor: pointer;
    font-size: 14px;
    margin-top: 12px;
}
.download-link:hover { opacity: 0.8; }
</style>

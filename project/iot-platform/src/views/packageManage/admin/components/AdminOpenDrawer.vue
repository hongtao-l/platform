<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { App } from 'antdv-next'
import { CloseOutlined, CheckOutlined, DownloadOutlined } from '@antdv-next/icons'
import PackageSelect from '@/components/searchSelect/packageSelect.vue'
import CompanySelect from '@/components/searchSelect/companySelect.vue'
import { giftPackage, validatePackageOpen } from '@/api/packages/packageGift.js'
import { getCompanyBusinessConfig } from '@/api/company/businessConfig.js'
import UploadOnceFile from '@/components/upload/uploadOnceFile.vue'
import ProduceOrderSelect from '@/components/produceOrderSelect/ProduceOrderSelect.vue'
import LicensePreview from '@/components/produceOrderSelect/LicensePreview.vue'
import InvalidDeviceModal from '../../gift/components/InvalidDeviceModal.vue'
import InvalidUserModal from '../../gift/components/InvalidUserModal.vue'
import RepeatGiftModal from '../../gift/components/RepeatGiftModal.vue'
import { downloadInvalidDeviceCSV, downloadInvalidUserCSV, downloadRepeatGiftCSV } from '@/utils/csvDownload.js'

const { message, modal } = App.useApp()

const show = defineModel('show', { default: false })
const emit = defineEmits(['success'])

// 校验/开通管线ID：取消或重新打开时递增，使进行中的异步链失效，防止"校验中取消后仍静默开通"
let pipelineId = 0

// 按钮状态机
const buttonState = ref('idle')
const validatedTargets = ref([])
const parsedTargets = ref([])

// 弹窗状态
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
    deviceCompanyId: '',
    packageCompanyId: '',
    companyId: '',
    sourceType: 1,
    produceOrderId: '',
})

const selectedOrder = ref(null)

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

const packageCompanyMode = ref('enterprise')
const deductionCompanyMode = ref('enterprise')

// 扣底价企业默认赠送套餐扣底价配置提示（仅文字展示，不影响表单可选扣或不扣）
const deductionGiftConfig = ref(null)

async function loadDeductionGiftConfig(companyId) {
    deductionGiftConfig.value = null
    if (!companyId || companyId === '0') return
    try {
        const res = await getCompanyBusinessConfig({ companyId })
        if (res.code === 0) deductionGiftConfig.value = res.data?.giftConfig || null
    } catch {
        deductionGiftConfig.value = null
    }
}

function onDeductCompanyChange(companyId) {
    loadDeductionGiftConfig(companyId)
}

// radio 选项（统一 :options）
const applicationDirectionOptions = [
    { label: '设备', value: 1 },
    { label: '用户', value: 2 },
]

const inputModeOptions = computed(() => {
    const list = [
        { label: '手动输入', value: 1 },
        { label: '文件导入', value: 2 },
    ]
    if (form.applicationDirection === 1 && form.targetType !== 2) {
        list.push({ label: '按工单选择', value: 3 })
    }
    return list
})

const effectTypeOptions = [
    { label: '立即生效', value: 1 },
    { label: '后生效（用户绑定后）', value: 2 },
]

const packageCompanyModeOptions = [
    { label: '平台', value: 'platform' },
    { label: '企业', value: 'enterprise' },
]

watch(packageCompanyMode, (val) => {
    if (val === 'platform') {
        form.packageCompanyId = '0'
        deductionCompanyMode.value = 'platform'
        form.companyId = '0'
    } else {
        form.packageCompanyId = ''
        // 套餐企业切回「企业」时，扣底价企业同步切回「企业」（清空已选企业，由用户重新选择）
        deductionCompanyMode.value = 'enterprise'
    }
})

watch(deductionCompanyMode, (val) => {
    if (val === 'platform') form.companyId = '0'
    else form.companyId = ''
})

watch(() => form.packageCompanyId, () => { form.packageId = '' })

watch(() => form.targetType, (val) => {
    // DID 不支持「后生效」：切到 DID 时一律重置为立即生效（v3）
    if (val === 2) form.effectType = 1
    if (val === 2 && form.inputMode === 3) {
        form.inputMode = 2
        form.produceOrderId = ''
        selectedOrder.value = null
        form.sourceType = 1
    }
})

watch(() => form.applicationDirection, (val) => {
    form.targetType = identTypeOptions.value[0].value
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
    }
    form.sourceType = val === 3 ? 2 : 1
})

const inputModeDisabled = computed(() => form.applicationDirection === 1 && !form.deviceCompanyId)

function handleOrderChange(info) { selectedOrder.value = info }
function handleOrderClear() { selectedOrder.value = null }

// 打开抽屉时重置（watch 打开方向，勿用 @after-open-change）
watch(show, (val) => { if (val) handleOpen() })

function handleOpen() {
    pipelineId++ // 使上一轮未完成的校验/开通异步链失效
    form.applicationDirection = 1
    form.targetType = 1
    form.inputMode = 2
    form.manualInput = ''
    form.fileUrl = ''
    form.effectType = 1
    form.deviceCompanyId = ''
    form.packageCompanyId = ''
    form.companyId = ''
    form.packageId = ''
    form.remark = ''
    form.sourceType = 1
    form.produceOrderId = ''
    packageCompanyMode.value = 'enterprise'
    deductionCompanyMode.value = 'enterprise'
    deductionGiftConfig.value = null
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
}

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

    if (!form.deviceCompanyId) { message.warning('请选择设备企业'); return }
    if (form.inputMode === 1 && !form.manualInput.trim()) { message.warning('请输入内容'); return }
    if (form.inputMode === 2 && !form.fileUrl) { message.warning('请上传文件'); return }
    if (form.inputMode === 3) {
        if (!form.produceOrderId) { message.warning('请选择生产工单'); return }
        if (selectedOrder.value?.licenseCount === 0) { message.warning('该工单下暂无License，请选择其他工单'); return }
    }
    if (!form.packageCompanyId && packageCompanyMode.value === 'enterprise') { message.warning('请选择套餐企业'); return }
    if (!form.packageId) { message.warning('请选择套餐'); return }
    if (packageCompanyMode.value === 'platform') { form.packageCompanyId = '0' }
    if (deductionCompanyMode.value === 'platform') { form.companyId = '0' }

    if (form.inputMode === 3) {
        // modal.confirm 取消也 resolve，必须用 onOk/onCancel 回调判断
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

    const baseParams = {
        applicationDirection: form.applicationDirection,
        targetType: form.targetType,
        targets: form.inputMode === 1 ? form.manualInput.split(/[,，\n]/).map(s => s.trim()).filter(Boolean) : [],
        file: form.inputMode === 2 ? (form.fileUrl || undefined) : undefined,
        sourceType: form.sourceType,
        produceOrderId: form.sourceType === 2 ? form.produceOrderId : undefined,
        effectType: form.effectType,
        companyId: form.companyId,
        deviceCompanyId: form.deviceCompanyId,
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
        companyId: form.companyId,
        deviceCompanyId: form.deviceCompanyId,
    })

    // 校验流水线（与 GiftDialog 完全一致，仅 baseParams 不同）
    if (form.applicationDirection === 1) {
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
                message.warning('过滤后无可开通目标'); staleReset(); return
            }
        } else {
            validatedTargets.value = parsedTargets.value
        }

        const repeatResult = await callValidate({ ...resolvedParams(validatedTargets.value), stage: 3 })
        if (isStale()) return
        if (!repeatResult) { staleReset(); return }
        if (repeatResult.repeatResult?.giftedTargets?.length > 0) {
            const action = await showRepeatModal(repeatResult.repeatResult)
            if (isStale()) return
            if (action === 'cancel') { staleReset(); return }
            if (action === 'filter') validatedTargets.value = repeatResult.repeatResult.notGiftedTargets
            downloadRepeatGiftCSV(repeatResult.repeatResult, action, form.targetType, form.applicationDirection === 1 ? '设备' : '用户')
            if (action === 'filter' && validatedTargets.value.length === 0) {
                message.warning('过滤后无可开通目标，未执行开通操作')
                staleReset()
                return
            }
        }
    } else {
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
                message.warning('过滤后无可开通目标'); staleReset(); return
            }
        } else {
            validatedTargets.value = parsedTargets.value
        }

        const repeatResult = await callValidate({ ...resolvedParams(validatedTargets.value), stage: 3 })
        if (isStale()) return
        if (!repeatResult) { staleReset(); return }
        if (repeatResult.repeatResult?.giftedTargets?.length > 0) {
            const action = await showRepeatModal(repeatResult.repeatResult)
            if (isStale()) return
            if (action === 'cancel') { staleReset(); return }
            if (action === 'filter') validatedTargets.value = repeatResult.repeatResult.notGiftedTargets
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

    buttonState.value = 'granting'
    try {
        const res = await giftPackage({
            applicationDirection: form.applicationDirection,
            targetType: form.targetType,
            targets: validatedTargets.value,
            companyId: form.companyId,
            deviceCompanyId: form.deviceCompanyId,
            packageCompanyId: form.packageCompanyId,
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
            <span class="text-16 font-600">开通套餐</span>
        </template>

        <a-form layout="vertical" class="admin-form">
            <div class="flex gap-40">
                <a-form-item label="应用方向" required class="flex-1">
                    <a-radio-group v-model:value="form.applicationDirection" option-type="button"
                        :options="applicationDirectionOptions" />
                </a-form-item>
                <a-form-item label="标识类型" required class="flex-1">
                    <a-radio-group v-model:value="form.targetType" option-type="button"
                        :options="identTypeOptions" />
                </a-form-item>
            </div>

            <a-form-item :label="form.applicationDirection === 2 ? '用户企业' : '设备企业'" required>
                <CompanySelect v-model="form.deviceCompanyId" style="width: 100%;" />
            </a-form-item>

            <a-form-item label="处理方式" required>
                <a-radio-group v-model:value="form.inputMode" :disabled="inputModeDisabled"
                    :options="inputModeOptions" />
                <div v-if="inputModeDisabled" class="text-gray-400 text-12 mt-4">请先选择设备企业</div>
            </a-form-item>

            <template v-if="form.inputMode === 1">
                <div v-if="showAccountWarning" class="text-red-500 text-12 mb-8">若用户账号为手机号，请输入国际区号，例如：国内的账号为 18100001234，则输入86-18100001234</div>
                <a-form-item :label="`${identLabel} 标识输入`" required>
                    <a-textarea v-model:value="form.manualInput" :rows="6"
                        placeholder="请输入，多个请用英文逗号或换行分隔" />
                    <div class="text-gray-400 text-12 mt-4">支持批量录入，每行一个标识符。</div>
                </a-form-item>
            </template>

            <template v-if="form.inputMode === 2">
                <div v-if="showAccountWarning" class="text-red-500 text-12 mb-8">若用户账号为手机号，请输入国际区号，例如：国内的账号为 18100001234，则输入86-18100001234</div>
                <div class="upload-area">
                    <UploadOnceFile v-model="form.fileUrl" accept=".xlsx,.xls" :label="uploadBtnText" />
                    <div class="upload-tip">请上传 大小不超过 10MB 格式为 xlsx/xls 的文件</div>
                    <a-button type="link" class="p-0" @click="handleDownloadTemplate">
                        <template #icon><DownloadOutlined /></template>下载标准模板
                    </a-button>
                </div>
            </template>

            <template v-if="form.inputMode === 3">
                <a-form-item label="选择生产工单" required>
                    <ProduceOrderSelect v-model="form.produceOrderId" :company-id="form.deviceCompanyId"
                        :disabled="!form.deviceCompanyId" @change="handleOrderChange" @clear="handleOrderClear" />
                </a-form-item>
                <LicensePreview v-if="form.produceOrderId" :order-id="form.produceOrderId"
                    :license-count="selectedOrder?.licenseCount ?? 0" />
            </template>

            <a-form-item label="生效方式" required>
                <a-radio-group v-model:value="form.effectType" :disabled="effectDisabled"
                    :options="effectTypeOptions" />
            </a-form-item>

            <a-form-item label="套餐(App)企业" required>
                <div>
                    <a-radio-group v-model:value="packageCompanyMode"
                        :options="packageCompanyModeOptions" />
                    <CompanySelect v-if="packageCompanyMode === 'enterprise'" v-model="form.packageCompanyId" style="width: 100%;" />
                    <div v-else class="text-gray-500">平台套餐</div>
                </div>
            </a-form-item>

            <a-form-item label="选择套餐" required>
                <div class="flex gap-8" style="width: 100%;">
                    <PackageSelect v-model="form.packageId" :company-id="form.packageCompanyId"
                        :application-direction="form.applicationDirection" :disabled="!form.packageCompanyId" />
                </div>
            </a-form-item>

            <a-form-item label="扣底价企业" required>
                <div>
                    <a-radio-group v-model:value="deductionCompanyMode"
                        :options="packageCompanyModeOptions" />
                    <CompanySelect v-if="deductionCompanyMode === 'enterprise'" v-model="form.companyId" style="width: 100%;"
                        @change="onDeductCompanyChange" />
                    <div v-else class="text-gray-500">平台承担底价</div>
                </div>
                <div v-if="deductionCompanyMode === 'enterprise' && form.companyId && deductionGiftConfig"
                    class="text-12 mt-4" style="color: #ff4d4f">
                    已选企业{{ deductionGiftConfig.isDeductBasePrice ? '扣除套餐底价' : '不扣除套餐底价' }}
                </div>
            </a-form-item>

            <a-form-item label="备注">
                <a-textarea v-model:value="form.remark" :rows="4" :maxlength="200"
                    show-count placeholder="请输入备注说明" />
            </a-form-item>
        </a-form>

        <template #footer>
            <a-space>
                <a-button @click="handleClose" :disabled="buttonState === 'modal' || buttonState === 'granting'">
                    <template #icon><CloseOutlined /></template>取消
                </a-button>
                <a-button type="primary"
                    :loading="buttonState === 'validating' || buttonState === 'granting'"
                    :disabled="buttonState === 'modal'" @click="handleSubmit">
                    <template #icon><CheckOutlined /></template>{{ footerDeterminedText }}
                </a-button>
            </a-space>
        </template>

        <!-- 弹窗A/B/C 与 GiftDialog 共享 -->
        <InvalidDeviceModal
            v-model="showInvalidDeviceModal"
            :valid-licenses="deviceValidateResult?.validLicenses ?? []"
            :invalid-licenses="deviceValidateResult?.invalidLicenses ?? []"
            :ident-label="identLabel"
            @cancel="onDeviceModalCancel"
            @download-only="onDeviceModalDownloadOnly"
            @continue="onDeviceModalContinue"
        />
        <InvalidUserModal
            v-model="showInvalidUserModal"
            :valid-targets="userValidateResult?.validTargets ?? []"
            :invalid-targets="userValidateResult?.invalidTargets ?? []"
            :is-device-target="form.targetType === 1 || form.targetType === 2"
            @cancel="onUserModalCancel"
            @download-only="onUserModalDownloadOnly"
            @continue="onUserModalContinue"
        />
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
.admin-form { padding: 0 4px; }
.upload-area {
    border: 1px dashed var(--ant-color-border);
    border-radius: 8px;
    padding: 24px;
    margin-bottom: 20px;
    text-align: center;
}
.upload-tip {
    color: var(--ant-color-text-quaternary);
    font-size: 12px;
    margin-top: 4px;
}
</style>

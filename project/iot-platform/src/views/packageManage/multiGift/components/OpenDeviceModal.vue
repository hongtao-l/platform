<template>
    <div>
        <a-modal v-model:open="open" :width="640" :mask="{ closable: false }" destroy-on-hidden
            title="指定设备开通" :confirm-loading="submitting" ok-text="提交开通" cancel-text="取消"
            @ok="handleSubmit" @cancel="handleClose">
            <a-alert type="info" show-icon :closable="false" class="mb-16"
                :title="`剩余可开通数量：${currentRemaining} 台，本次发起不得超过该数量`" />

            <a-form layout="vertical">
                <a-form-item label="设备标识类型" required>
                    <a-radio-group v-model:value="form.targetType" option-type="button"
                        :options="[
                            { label: 'License', value: 1 },
                            { label: 'DID', value: 2 },
                        ]" />
                </a-form-item>

                <a-form-item label="开通方式" required>
                    <a-radio-group v-model:value="form.inputMode"
                        :options="[
                            { label: '手动输入', value: 1 },
                            { label: '文件导入', value: 2 },
                        ]" />
                </a-form-item>

                <a-form-item v-if="form.inputMode === 1" label="设备标识" required>
                    <a-textarea v-model:value="form.manualInput" :rows="6"
                        placeholder="请输入，多个请用英文逗号或换行分隔" />
                </a-form-item>

                <a-form-item v-else label="文件导入" required>
                    <UploadOnceFile v-model="form.fileUrl" accept=".xlsx,.xls,.csv"
                        :label="`选取 ${identLabel} 数据文件`" />
                    <div class="text-gray-400 text-12 mt-4">单文件不超过 10MB，支持 xlsx/xls/csv</div>
                    <a-button type="link" class="p-0 mt-4" @click="handleDownloadTemplate">
                        <template #icon><DownloadOutlined /></template>下载标准模板
                    </a-button>
                </a-form-item>
            </a-form>
        </a-modal>

        <InvalidDeviceModal v-model="showInvalidDeviceModal"
            :valid-licenses="deviceValidateResult?.validLicenses ?? []"
            :invalid-licenses="deviceValidateResult?.invalidLicenses ?? []"
            :ident-label="identLabel" @cancel="onDeviceCancel" @download-only="onDeviceDownloadOnly"
            @continue="onDeviceContinue" />

        <RepeatGiftModal v-model="showRepeatGiftModal"
            :not-gifted-targets="repeatValidateResult?.notGiftedTargets ?? []"
            :gifted-targets="repeatValidateResult?.giftedTargets ?? []" ident-label="设备"
            @cancel="onRepeatCancel" @all="onRepeatAll" @filter="onRepeatFilter" />
    </div>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { App } from 'antdv-next'
import { DownloadOutlined } from '@antdv-next/icons'
import UploadOnceFile from '@/components/upload/uploadOnceFile.vue'
import InvalidDeviceModal from '@/views/packageManage/gift/components/InvalidDeviceModal.vue'
import RepeatGiftModal from '@/views/packageManage/gift/components/RepeatGiftModal.vue'
import { downloadInvalidDeviceCSV, downloadRepeatGiftCSV, downloadCSV } from '@/utils/csvDownload.js'
import { validateMultiGiftTargets, openMultiGiftTargets } from '@/api/packages/multiGift.js'
import { TARGET_TYPE } from './statusMaps.js'

const { message } = App.useApp()
const open = defineModel('open', { default: false })
const props = defineProps({
    task: { type: Object, default: null },
})
const emit = defineEmits(['success'])

const form = reactive({
    targetType: 1,
    inputMode: 1,
    manualInput: '',
    fileUrl: '',
})

const submitting = ref(false)
const currentRemaining = ref(0)

// 校验弹窗（Promise resolve 模式）
const showInvalidDeviceModal = ref(false)
const showRepeatGiftModal = ref(false)
const deviceModalResolve = ref(null)
const repeatModalResolve = ref(null)
const deviceValidateResult = ref(null)
const repeatValidateResult = ref(null)

// 关闭/重开时使在途异步链失效，防止关闭后仍提交
let pipelineId = 0

const identLabel = computed(() => TARGET_TYPE[form.targetType] || 'License')

watch(open, (visible) => {
    if (visible) init()
})

function init() {
    pipelineId++
    form.targetType = props.task?.targetType || 1
    form.inputMode = 1
    form.manualInput = ''
    form.fileUrl = ''
    currentRemaining.value = props.task?.pendingCount ?? props.task?.packageDeviceNum ?? 0
    deviceValidateResult.value = null
    repeatValidateResult.value = null
    submitting.value = false
}

function manualTargets() {
    const list = form.manualInput
        .split(/[,，\n]/)
        .map((item) => item.trim())
        .filter(Boolean)
    // 与后端一致：去重后再做剩余额度校验，避免重复行误触发“超出剩余”
    return [...new Set(list)]
}

function showDeviceModal(result) {
    return new Promise((resolve) => {
        deviceValidateResult.value = result
        deviceModalResolve.value = resolve
        showInvalidDeviceModal.value = true
    })
}

function showRepeatModal(result) {
    return new Promise((resolve) => {
        repeatValidateResult.value = result
        repeatModalResolve.value = resolve
        showRepeatGiftModal.value = true
    })
}

function onDeviceCancel() { showInvalidDeviceModal.value = false; deviceModalResolve.value?.('cancel') }
function onDeviceDownloadOnly() { showInvalidDeviceModal.value = false; deviceModalResolve.value?.('download_only') }
function onDeviceContinue() { showInvalidDeviceModal.value = false; deviceModalResolve.value?.('continue') }
function onRepeatCancel() { showRepeatGiftModal.value = false; repeatModalResolve.value?.('cancel') }
function onRepeatAll() { showRepeatGiftModal.value = false; repeatModalResolve.value?.('all') }
function onRepeatFilter() { showRepeatGiftModal.value = false; repeatModalResolve.value?.('filter') }

async function callValidate(payload) {
    try {
        const res = await validateMultiGiftTargets(props.task.id, payload)
        if (res.code !== 0) return null
        return res.data || {}
    } catch {
        return null
    }
}

async function handleSubmit() {
    const currentPipeline = ++pipelineId
    const isStale = () => pipelineId !== currentPipeline

    if (form.inputMode === 1 && manualTargets().length === 0) {
        message.warning('请输入设备标识')
        return
    }
    if (form.inputMode === 2 && !form.fileUrl) {
        message.warning('请上传文件')
        return
    }
    if (form.inputMode === 1 && manualTargets().length > currentRemaining.value) {
        message.warning('本次数量超过剩余可开通')
        return
    }

    submitting.value = true
    try {
        // 阶段一：设备合法性
        const deviceResult = await callValidate({
            targetType: form.targetType,
            targets: form.inputMode === 1 ? manualTargets() : [],
            file: form.inputMode === 2 ? form.fileUrl : undefined,
            stage: 1,
        })
        if (isStale()) return
        if (!deviceResult) return

        currentRemaining.value = deviceResult.remaining ?? currentRemaining.value
        if (deviceResult.taskExistingTargets?.length > 0) {
            message.error(`以下设备在当前任务中已开通：${deviceResult.taskExistingTargets.join('、')}`)
            return
        }

        let validatedTargets = deviceResult.parsedTargets || []
        if (deviceResult.deviceResult?.invalidLicenses?.length > 0) {
            const action = await showDeviceModal(deviceResult.deviceResult)
            if (isStale()) return
            if (action === 'cancel') return
            if (action === 'download_only') {
                downloadInvalidDeviceCSV(deviceResult.deviceResult.invalidLicenses, form.targetType)
                return
            }
            downloadInvalidDeviceCSV(deviceResult.deviceResult.invalidLicenses, form.targetType)
            validatedTargets = deviceResult.deviceResult.validLicenses || []
            if (validatedTargets.length === 0) {
                message.warning('过滤后无可开通目标')
                return
            }
        }

        // 阶段二：重复赠送（以已解析目标为准，不再传文件）
        const repeatResult = await callValidate({
            targetType: form.targetType,
            targets: validatedTargets,
            stage: 3,
        })
        if (isStale()) return
        if (!repeatResult) return

        if (repeatResult.repeatResult?.giftedTargets?.length > 0) {
            const action = await showRepeatModal(repeatResult.repeatResult)
            if (isStale()) return
            if (action === 'cancel') return
            if (action === 'filter') {
                validatedTargets = repeatResult.repeatResult.notGiftedTargets || []
            }
            downloadRepeatGiftCSV(repeatResult.repeatResult, action, form.targetType, '设备')
            if (action === 'filter' && validatedTargets.length === 0) {
                message.warning('过滤后无可开通目标')
                return
            }
        }

        if (validatedTargets.length === 0) {
            message.warning('校验通过但无有效开通目标')
            return
        }

        // 提交开通
        const res = await openMultiGiftTargets(props.task.id, {
            targetType: form.targetType,
            targets: validatedTargets,
        })
        if (isStale()) return
        if (res.code === 0) {
            const data = res.data || {}
            message.success(`开通完成：成功 ${data.successCount || 0} 台，失败 ${data.failedCount || 0} 台`)
            open.value = false
            emit('success')
        }
    } catch {
        /* 拦截器已提示 */
    } finally {
        if (!isStale()) submitting.value = false
    }
}

function handleDownloadTemplate() {
    const header = form.targetType === 2 ? 'did' : 'license'
    downloadCSV(`${header}\n`, `${header}模板.csv`)
}

function handleClose() {
    pipelineId++
    open.value = false
}
</script>

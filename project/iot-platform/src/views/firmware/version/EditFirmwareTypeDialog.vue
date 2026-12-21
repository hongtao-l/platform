<template>
    <a-modal v-model:open="visible" title="编辑固件类型" :width="550" destroy-on-hidden>
        <a-spin :spinning="loading">
            <a-descriptions :column="1" bordered size="small" style="margin-bottom: 16px;" :items="summaryItems">
                <template #contentRender="{ item }">
                    <template v-if="item.key === 'status'">
                        <a-tag :color="statusTagColor">{{ statusText }}</a-tag>
                    </template>
                    <template v-else>{{ item.content }}</template>
                </template>
            </a-descriptions>

            <a-form ref="formRef" :model="form" layout="vertical">
                <a-form-item label="固件类型" name="selectedTypes"
                    :rules="[{ validator: validateTypes, trigger: 'change' }]">
                    <a-checkbox-group v-model:value="form.selectedTypes" :options="[
                        { label: '生产固件', value: FW_TYPE.PRODUCTION },
                        { label: '升级固件', value: FW_TYPE.UPGRADE },
                    ]" />
                </a-form-item>

                <template v-if="showProduceTestArea">
                    <a-card variant="borderless" size="small">
                        <template #title>生产测试项</template>
                        <a-checkbox-group v-model:value="form.produceTestSelections">
                            <a-row :gutter="0">
                                <a-col :span="8" v-for="item in testList" :key="item.value">
                                    <a-checkbox :value="parseInt(`${item.value}`)">{{ item.key }}</a-checkbox>
                                </a-col>
                            </a-row>
                        </a-checkbox-group>
                    </a-card>
                </template>

                <template v-if="showProduceTestArea">
                    <a-card variant="borderless" size="small">
                        <template #title>固件配置</template>
                        <a-radio-group v-model:value="form.hasFirmwareConfig" :options="hasConfigOptions" />
                        <template v-if="form.hasFirmwareConfig === 1">
                            <div class="flex items-center gap-8 flex-wrap" style="margin-top: 12px;">
                                <uploadButtonFile v-model="form.firmwareConfigFile" accept="json"
                                    :splicing-domain="false" placeholder="上传固件配置" upload-url="/common/uploadFirmwareCos"
                                    @success="handleConfigUploadSuccess" />
                                <a-button v-if="form.firmwareConfigData" type="link" size="small"
                                    @click="showFirmwareConfigViewer = true"><template #icon><EditOutlined /></template>修改配置</a-button>
                            </div>
                        </template>
                    </a-card>
                </template>

            </a-form>
        </a-spin>
        <template #footer>
            <a-button @click="visible = false">
                <template #icon><CloseOutlined /></template>
                取消
            </a-button>
            <a-button type="primary" :loading="saving" @click="handleSave">
                <template #icon><SaveOutlined /></template>
                保存
            </a-button>
        </template>
    </a-modal>
    <FirmwareConfig v-model="showFirmwareConfigViewer" v-model:config="form.firmwareConfigData" />
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { App } from 'antdv-next'
import { EditOutlined, CloseOutlined, SaveOutlined } from '@antdv-next/icons'
import { editFirmwareTypeAPI } from '@/api/productManage/firmware.js'
import { getSystemConfigList } from '@/api/common.js'
import { parseFirmwareTypes, FW_TYPE } from '@/utils/firmwareType.js'
import uploadButtonFile from '@/components/upload/uploadButtonFile.vue'
import FirmwareConfig from '@/views/production/productionOrder/FirmwareConfig.vue'
import { file2Json } from '@/utils'

const { message, modal } = App.useApp()
const props = defineProps({
    row: { type: Object, default: null },
})
const visible = defineModel({ type: Boolean, default: false })

const emit = defineEmits(['success'])

// 打开时初始化表单（不依赖 afterOpenChange 动画回调，保证必然执行）
watch(visible, (val) => {
    if (val) initForm()
})

const loading = ref(false)
const saving = ref(false)
const formRef = ref(null)
const testList = ref([])
const showFirmwareConfigViewer = ref(false)

const hasConfigOptions = [
    { label: '否', value: 0 },
    { label: '是', value: 1 },
]

const form = ref(getDefaultForm())

function getDefaultForm() {
    return {
        selectedTypes: [],
        produceTestSelections: [],
        hasFirmwareConfig: 0,
        firmwareConfigFile: null,
        firmwareConfigData: null,
        firmwareConfig: null,
    }
}

const statusText = computed(() => {
    const s = props.row?.firmwareStatus
    if (s === 3) return '测试通过'
    if (s === 2) return '测试中'
    return '待测试'
})

const statusTagColor = computed(() => {
    const s = props.row?.firmwareStatus
    if (s === 3) return 'success'
    if (s === 2) return 'warning'
    return 'default'
})

const summaryItems = computed(() => [
    { key: 'name', label: '固件名称', content: props.row?.firmwareName || '-' },
    { key: 'version', label: '版本号', content: props.row?.firmwareVersion || '-' },
    { key: 'status', label: '当前测试状态' },
])

const originalTypes = computed(() => parseFirmwareTypes(props.row?.firmwareType || 0))

const removedTypes = computed(() =>
    originalTypes.value.filter(t => !form.value.selectedTypes.includes(t))
)

const newFirmwareType = computed(() => {
    let mask = 0
    form.value.selectedTypes.forEach(t => { mask |= t })
    return mask
})

const showProduceTestArea = computed(() =>
    form.value.selectedTypes.includes(FW_TYPE.PRODUCTION)
)

const needConfirmMessage = computed(() => {
    const hasConfigOrTest = parseConfigFromRow() || parseProduceTest().length > 0
    if (removedTypes.value.includes(FW_TYPE.PRODUCTION) && hasConfigOrTest) {
        return '取消生产固件类型将同时清除该固件的固件配置和生产测试项配置，确认继续？'
    }
    if (removedTypes.value.includes(FW_TYPE.UPGRADE) && props.row?.otaStatus === 3) {
        return '该固件已通过OTA能力测试，取消升级固件类型后OTA测试记录将保留但不再作为升级固件的判定依据，确认继续？'
    }
    return ''
})

function validateTypes(_, value) {
    if (!value || value.length === 0) {
        return Promise.reject(new Error('至少保留一种固件类型'))
    }
    return Promise.resolve()
}

function parseConfigFromRow() {
    if (!props.row?.firmwareConfig) return null
    try {
        return typeof props.row.firmwareConfig === 'string'
            ? JSON.parse(props.row.firmwareConfig)
            : props.row.firmwareConfig
    } catch {
        return null
    }
}

async function initForm() {
    if (!props.row) return
    const configData = parseConfigFromRow()
    form.value = {
        ...getDefaultForm(),
        selectedTypes: [...parseFirmwareTypes(props.row?.firmwareType || 0)],
        produceTestSelections: parseProduceTest(),
        hasFirmwareConfig: configData ? 1 : 0,
        firmwareConfigData: configData,
        firmwareConfig: configData ? JSON.stringify(configData) : null,
    }
    loading.value = true
    try {
        const res = await getSystemConfigList('produce_order_test_item')
        if (res.code === 0) {
            testList.value = res.data || []
        }
    } catch (e) {
        console.error(e)
    } finally {
        loading.value = false
    }
}

function parseProduceTest() {
    if (!props.row?.produceTest) return []
    try {
        const arr = typeof props.row.produceTest === 'string'
            ? JSON.parse(props.row.produceTest)
            : props.row.produceTest
        return Array.isArray(arr) ? arr : []
    } catch {
        return []
    }
}

async function handleConfigUploadSuccess(file) {
    try {
        const rawFile = file.raw
        if (!rawFile) {
            message.error('无法获取上传的原始文件')
            return
        }
        const text = await file2Json(rawFile)
        const parsed = JSON.parse(text)
        form.value.firmwareConfigData = parsed
        form.value.firmwareConfig = JSON.stringify(parsed)
        message.success('固件配置解析成功')
    } catch (e) {
        console.error('固件配置解析失败:', e)
        message.error('固件配置文件解析失败，请确认文件为有效的 JSON 格式')
    }
}

function getConfigPayloadValue() {
    const data = form.value.firmwareConfigData
    if (!data || data === 'null' || (typeof data === 'string' && JSON.parse(data) === null)) return null
    return data
}

async function handleSave() {
    await formRef.value.validate()

    if (showProduceTestArea.value && form.value.produceTestSelections.length === 0) {
        message.warning('请至少选择一项生产测试项')
        return
    }

    if (showProduceTestArea.value && form.value.hasFirmwareConfig === 1 && !getConfigPayloadValue()) {
        message.warning('请上传固件配置文件')
        return
    }

    if (needConfirmMessage.value) {
        modal.confirm({
            title: '操作确认',
            content: needConfirmMessage.value,
            okText: '继续',
            cancelText: '取消',
            onOk: () => doSave(),
        })
        return
    }

    doSave()
}

async function doSave() {
    saving.value = true
    try {
        const configData = form.value.hasFirmwareConfig === 1 ? getConfigPayloadValue() : undefined
        const payload = {
            id: props.row.id,
            firmwareType: newFirmwareType.value,
            produceTest: form.value.produceTestSelections.length > 0 ? form.value.produceTestSelections : undefined,
        }
        if (showProduceTestArea.value && form.value.hasFirmwareConfig === 1) {
            payload.firmwareConfig = typeof configData === 'object' ? JSON.stringify(configData) : configData
        }
        const res = await editFirmwareTypeAPI(payload)
        if (res.code === 0) {
            message.success('固件类型修改成功')
            if (res.data?.produceOrderCount > 0) {
                message.warning(`该固件已被${res.data.produceOrderCount}个生产工单引用，取消生产类型后新工单无法选择此固件，已使用的工单不受影响`)
            }
            emit('success')
            visible.value = false
        }
    } catch (e) {
        console.error(e)
        message.error('修改失败')
    } finally {
        saving.value = false
    }
}
</script>

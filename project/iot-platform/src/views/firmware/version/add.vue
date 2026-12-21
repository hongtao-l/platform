<template>
    <a-drawer v-model:open="visible" :title="title" :size="600" destroy-on-hidden>
        <a-form ref="formRef" :model="form" layout="vertical" :rules="rules">
            <a-spin :spinning="formLoading">
                <!-- 产品信息（只读） -->
                <div class="product-bar">
                    产品：<b>{{ product.productName || '-' }}</b>
                    <span class="product-id">{{ props.productId }}</span>
                </div>

                <a-form-item label="固件名称" name="firmwareName">
                    <a-input v-model:value="form.firmwareName" placeholder="请输入固件名称" :maxlength="40" show-count />
                </a-form-item>

                <a-form-item label="固件版本" name="firmwareVersion">
                    <a-input v-model:value="form.firmwareVersion" placeholder="请输入固件版本号" />
                </a-form-item>

                <a-form-item label="固件类型" name="firmwareTypeList">
                    <a-checkbox-group v-model:value="form.firmwareTypeList" @change="handleFirmwareTypeChange"
                        :options="[
                            { label: '生产固件', value: FW_TYPE.PRODUCTION },
                            { label: '升级固件', value: FW_TYPE.UPGRADE },
                        ]" />
                </a-form-item>

                <a-form-item v-if="isSolutionProduct" name="derivedRetest">
                    <template #label>
                        <span>派生整机再测试</span>
                        <a-tooltip title="基于此方案派生的整机是否需要对此固件进行再次测试。" placement="top">
                            <InfoCircleOutlined style="margin-left:4px;vertical-align:middle;" />
                        </a-tooltip>
                    </template>
                    <a-radio-group v-model:value="form.derivedRetest" :options="derivedRetestOptions" />
                    <div class="label-desc" style="margin-top: 4px;">
                        是：派生整机获取到的固件为待测试；否：派生整机获取到的固件直接为已定版。
                    </div>
                </a-form-item>

                <a-form-item label="上传固件" name="firmwareUrl">
                    <uploadOnceFile v-if="!formLoading" :splicing-domain="false" upload-url="/common/uploadFirmwareCos"
                        v-model="form.firmwareUrl" @success="handleFirmwareUploadSuccess" />
                </a-form-item>

                <a-form-item v-if="currentFirmwareType & FW_TYPE.PRODUCTION" name="hasFirmwareConfig">
                    <template #label>
                        <span>固件配置</span>
                        <a-tooltip title="固件配置文件用于设备端读取配置参数" placement="top">
                            <InfoCircleOutlined style="margin-left:4px;vertical-align:middle;" />
                        </a-tooltip>
                    </template>
                    <a-radio-group v-model:value="form.hasFirmwareConfig" :options="hasConfigOptions" />
                </a-form-item>

                <template v-if="form.hasFirmwareConfig === 1 && (currentFirmwareType & FW_TYPE.PRODUCTION)">
                    <a-form-item label="上传固件配置">
                        <div class="flex items-center gap-8 flex-wrap">
                            <uploadButtonFile v-model="form.firmwareConfigFile" accept="json" :splicing-domain="false"
                                placeholder="上传固件配置" upload-url="/common/uploadFirmwareCos"
                                @success="handleConfigUploadSuccess" />
                            <a-button v-if="form.firmwareConfigData" type="link" size="small"
                                @click="showFirmwareConfigViewer = true"><template #icon><EditOutlined /></template>修改配置</a-button>
                            <a-button v-else type="link" size="small" @click="downloadDemo"><template #icon><DownloadOutlined /></template>下载Demo</a-button>
                        </div>
                    </a-form-item>
                </template>

                <a-form-item name="sdkVersionHex">
                    <template #label>
                        <span>SDK版本</span>
                        <a-tooltip title="设备端使用的SDK版本号（十六进制）" placement="top">
                            <InfoCircleOutlined style="margin-left:4px;vertical-align:middle;" />
                        </a-tooltip>
                    </template>
                    <a-input v-model:value="form.sdkVersionHex" placeholder="请输入SDK版本号（十六进制）"
                        style="width: 100%;" />
                </a-form-item>

                <!-- 生产测试项（仅生产固件） -->
                <template v-if="currentFirmwareType & FW_TYPE.PRODUCTION">
                    <a-form-item name="produceTest">
                        <template #label>
                            <span class="required-star">*</span>生产测试项
                        </template>
                        <a-checkbox-group v-model:value="form.produceTest">
                            <a-row :gutter="0">
                                <a-col :span="8" v-for="item in testList" :key="item.value">
                                    <a-checkbox :value="parseInt(`${item.value}`)">{{ item.key }}</a-checkbox>
                                </a-col>
                            </a-row>
                        </a-checkbox-group>
                    </a-form-item>

                    <!-- 勾选OTA后显示迭代版本号和上传迭代固件包 -->
                    <template v-if="form.isOta === 1">
                        <a-form-item name="highFirmwareVersion">
                            <template #label>
                                <span>迭代版本号</span>
                                <span class="label-desc">（高于生产固件版本）</span>
                            </template>
                            <a-input v-model:value="form.highFirmwareVersion" placeholder="请输入迭代版本号，例如：v2.0.1" />
                        </a-form-item>

                        <a-form-item name="otaUrl">
                            <template #label>
                                <span>上传迭代固件包</span>
                                <span class="label-desc">（需高于当前版本）</span>
                            </template>
                            <uploadOnceFile v-if="!formLoading" :splicing-domain="false"
                                upload-url="/common/uploadFirmwareCos" v-model="form.otaUrl"
                                @success="handleOtaUploadSuccess" />
                        </a-form-item>
                    </template>
                </template>

                <a-form-item label="固件说明" name="descr">
                    <a-textarea show-count :maxlength="200" v-model:value="form.descr"
                        placeholder="请输入固件说明（选填）" />
                </a-form-item>
            </a-spin>
        </a-form>
        <template #footer>
            <div class="drawer-footer">
                <a-button @click="handleClose"><template #icon><CloseOutlined /></template>取消</a-button>
                <a-button type="primary" :disabled="formLoading" @click="handleSave"><template #icon><SaveOutlined /></template>保存</a-button>
            </div>
        </template>
    </a-drawer>
    <FirmwareConfig v-model="showFirmwareConfigViewer" v-model:config="form.firmwareConfigData" />
</template>

<script setup>
import { ref, watch, watchEffect, computed } from 'vue'
import { App } from 'antdv-next'
import { InfoCircleOutlined, EditOutlined, DownloadOutlined, CloseOutlined, SaveOutlined } from '@antdv-next/icons'
import { addFirmwareAPI } from '@/api/productManage/firmware.js'
import { getProductDetail } from '@/api/productManage/product'
import { getSystemConfigList } from '@/api/common.js'
import uploadOnceFile from '@/components/upload/uploadOnceFile.vue'
import uploadButtonFile from '@/components/upload/uploadButtonFile.vue'
import FirmwareConfig from '@/views/production/productionOrder/FirmwareConfig.vue'
import { disableUserInputSpace, getFileMd5, file2Json } from '@/utils'
import { FW_TYPE } from '@/utils/firmwareType.js'
import { useAppStore } from '@/stores/app.js'

const { message } = App.useApp()

const props = defineProps({
    productId: { type: String, required: true },
})

const visible = defineModel({ type: Boolean, default: false })
const emit = defineEmits(['success'])

const formRef = ref(null)
const formLoading = ref(false)
const app = useAppStore()
const product = ref({})
const testList = ref([])
const showFirmwareConfigViewer = ref(false)

const title = '新增固件'

const hasConfigOptions = [
    { label: '否', value: 0 },
    { label: '是', value: 1 },
]

const derivedRetestOptions = [
    { label: '是', value: 1 },
    { label: '否', value: 0 },
]

// 仅方案产品支持「派生整机再测试」配置
const isSolutionProduct = computed(() => product.value?.productKind === 1)

const form = ref(getDefaultForm())

function getDefaultForm() {
    return {
        firmwareName: '',
        firmwareVersion: '',
        firmwareTypeList: [FW_TYPE.PRODUCTION],
        firmwareUrl: null,
        firmwareMd5: null,
        firmwareSize: null,
        derivedRetest: 0,
        hasFirmwareConfig: 0,
        firmwareConfig: null,
        firmwareConfigFile: null,
        firmwareConfigData: null,
        sdkVersionHex: '',
        produceTest: [],
        isOta: 0,
        highFirmwareVersion: '',
        otaUrl: null,
        otaMd5: null,
        otaSize: null,
        descr: '',
        companyId: app.isCompany ? app.companyId : undefined,
    }
}

const currentFirmwareType = computed(() => {
    let mask = 0
    form.value.firmwareTypeList.forEach(t => { mask |= t })
    return mask
})

const rules = {
    firmwareName: [{ required: true, message: '请输入固件名称', trigger: 'blur' }],
    firmwareVersion: [{ required: true, message: '请输入固件版本号', trigger: 'blur' }],
    firmwareTypeList: [{
        validator: (_, value) => {
            if (!value || value.length === 0) return Promise.reject(new Error('请至少选择一种固件类型'))
            return Promise.resolve()
        },
        trigger: 'change',
    }],
    firmwareUrl: [{ required: true, message: '请上传固件文件', trigger: 'change' }],
    sdkVersionHex: [
        { required: true, message: '请输入SDK版本号', trigger: 'blur' },
        {
            validator: (_, value) => {
                if (value && !/^[0-9a-fA-F]+$/.test(value)) {
                    return Promise.reject(new Error('SDK版本号只能输入十六进制字符(0-9, a-f, A-F)'))
                }
                return Promise.resolve()
            },
            trigger: 'blur',
        },
    ],
    produceTest: [{
        validator: (_, value) => {
            if ((currentFirmwareType.value & FW_TYPE.PRODUCTION) && (!value || value.length === 0)) {
                return Promise.reject(new Error('请至少选择一项生产测试项'))
            }
            return Promise.resolve()
        },
        trigger: 'change',
    }],
    highFirmwareVersion: [{
        validator: (_, value) => {
            if (form.value.isOta === 1 && !value) {
                return Promise.reject(new Error('请输入迭代版本号'))
            }
            return Promise.resolve()
        },
        trigger: 'blur',
    }],
    otaUrl: [{
        validator: (_, value) => {
            if (form.value.isOta === 1 && !value) {
                return Promise.reject(new Error('请上传迭代固件包'))
            }
            return Promise.resolve()
        },
        trigger: 'change',
    }],
}

watchEffect(() => {
    form.value.firmwareName = disableUserInputSpace(form.value.firmwareName)
    form.value.firmwareVersion = disableUserInputSpace(form.value.firmwareVersion)
})

// 打开时加载数据
watch(visible, async (val) => {
    if (!val) return
    form.value = getDefaultForm()
    product.value = {}
    await Promise.all([fetchProductDetail(), fetchTestList()])
})
function handleFirmwareTypeChange() {
    formRef.value?.validateFields(['produceTest'])
}
function downloadDemo() {
    const a = document.createElement('a')
    a.href = '/firmware_config_demo.json'
    a.download = 'firmware_config_demo.json'
    a.click()
}
async function fetchProductDetail() {
    try {
        const res = await getProductDetail(props.productId)
        if (res.code === 0) {
            product.value = res.data
            if (!form.value.companyId && res.data.companyId) {
                form.value.companyId = res.data.companyId
            }
        }
    } catch (e) {
        console.error(e)
    }
}

async function fetchTestList() {
    try {
        const res = await getSystemConfigList('produce_order_test_item')
        if (res.code === 0) {
            testList.value = res.data || []
        }
    } catch (e) {
        console.error(e)
    }
}

function handleFirmwareUploadSuccess(file) {
    if (!file || !file.raw) {
        message.warning('文件读取失败,请重新上传')
        return
    }
    getFileMd5(file.raw)
        .then((md5) => { form.value.firmwareMd5 = md5 })
        .catch(() => { message.warning('文件读取失败,请重新上传') })
    form.value.firmwareSize = file.size
    const url = file.response.data.fileUrl
    form.value.firmwareUrl = new URL(url, location.origin).href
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
        // firmwareConfig 存储序列化 JSON 用于提交
        form.value.firmwareConfig = JSON.stringify(parsed)
        // firmwareConfigFile 保留上传 URL，供 uploadButtonFile 显示文件名
        message.success('固件配置解析成功')
    } catch (e) {
        console.error('固件配置解析失败:', e)
        message.error('固件配置文件解析失败，请确认文件为有效的 JSON 格式')
    }
}

function handleOtaUploadSuccess(file) {
    if (!file || !file.raw) {
        message.warning('文件读取失败,请重新上传')
        return
    }
    getFileMd5(file.raw)
        .then((md5) => { form.value.otaMd5 = md5 })
        .catch(() => { message.warning('文件读取失败,请重新上传') })
    form.value.otaSize = file.size
    const url = file.response.data.fileUrl
    form.value.otaUrl = new URL(url, location.origin).href
}

function buildParams() {
    const isProduceFirmware = currentFirmwareType.value & FW_TYPE.PRODUCTION

    // 固件配置仅生产固件提交
    let firmwareConfig = undefined
    if (isProduceFirmware && form.value.hasFirmwareConfig === 1 && form.value.firmwareConfigData) {
        firmwareConfig = typeof form.value.firmwareConfigData === 'object'
            ? JSON.stringify(form.value.firmwareConfigData)
            : form.value.firmwareConfigData
    }

    const params = {
        companyId: form.value.companyId,
        productId: props.productId,
        firmwareName: disableUserInputSpace(form.value.firmwareName),
        firmwareVersion: disableUserInputSpace(form.value.firmwareVersion),
        firmwareType: currentFirmwareType.value,
        firmwareUrl: form.value.firmwareUrl,
        firmwareMd5: form.value.firmwareMd5,
        firmwareSize: form.value.firmwareSize,
        sdkVersionHex: form.value.sdkVersionHex,
        descr: form.value.descr,
    }

    // 仅方案产品提交「派生整机再测试」配置
    if (isSolutionProduct.value) {
        params.derivedRetest = form.value.derivedRetest
    }

    // 生产固件才传这些字段
    if (isProduceFirmware) {
        params.firmwareConfig = firmwareConfig
        params.produceTest = JSON.stringify(form.value.produceTest)
        params.isOta = form.value.isOta
        if (form.value.isOta === 1) {
            params.highFirmwareVersion = form.value.highFirmwareVersion
            params.otaUrl = form.value.otaUrl
            params.otaMd5 = form.value.otaMd5
            params.otaSize = form.value.otaSize
        }
    }

    return params
}

async function handleSave() {
    await formRef.value.validate()
    const hide = message.loading('数据提交中...', 0)
    try {
        const result = await addFirmwareAPI(buildParams())
        hide()
        if (result.code === 0) {
            message.success('保存成功')
            visible.value = false
            emit('success')
        }
    } catch (error) {
        hide()
        console.error(error)
    }
}

function handleClose() {
    visible.value = false
}
</script>

<style lang="scss" scoped>
.drawer-footer {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
}
.required-star {
    color: #f56c6c;
    margin-right: 2px;
}
.product-bar {
    background: #f5f7fa;
    border-radius: 4px;
    padding: 10px 16px;
    margin-bottom: 20px;
    font-size: 14px;
    color: #606266;

    b {
        color: #303133;
        margin-right: 8px;
    }

    .product-id {
        color: #909399;
        font-size: 13px;
    }
}

.ota-check-row {
    display: flex;
    align-items: center;
    margin-bottom: 18px;
    padding: 8px 0;

    .ota-label {
        font-weight: 500;
        color: #409eff;
    }

    .ota-desc {
        color: #909399;
        font-size: 13px;
        margin-left: 4px;
    }
}

.label-desc {
    color: #909399;
    font-size: 12px;
    font-weight: normal;
}
</style>

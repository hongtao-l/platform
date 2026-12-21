<template>
    <hmContainer>
        <top />
        <a-card class="mt-12">
            <a-spin :spinning="loading">
                <SearchVue @search="handleSearch" />
                <div class="mb-12">
                    <a-button v-hasPermi="'firmware:version:add'" v-if="!isDerivedProduct" type="primary" @click="toDetali"><template #icon><PlusOutlined /></template>新增固件</a-button>
                    <a-button v-if="!isSolutionProduct" color="gold" variant="solid" style="margin-left: 12px;" @click="handleOpenTestLicense"><template #icon><SettingOutlined /></template>测试License</a-button>
                </div>
                <a-table :data-source="tableData" style="width: 100%" bordered :columns="columns" row-key="id"
                    :scroll="{ x: 2030 }" @change="handlePageChange"
                    :pagination="tablePagination">
                    <template #headerCell="{ column }">
                        <template v-if="column.key === 'firmwareTest'">
                            <a-tooltip title="此项必测，只有测试后人工确认通过后且确认定版，才可进行量产/全量设备OTA！"
                                placement="top">
                                <span>固件测试 <InfoCircleOutlined style="vertical-align: middle;" /></span>
                            </a-tooltip>
                        </template>
                        <template v-else-if="column.key === 'derivedRetest'">
                            <a-tooltip title="基于此方案派生的整机是否需要对此固件进行再次测试。" placement="top">
                                <span>整机再测 <InfoCircleOutlined style="vertical-align: middle;" /></span>
                            </a-tooltip>
                        </template>
                        <template v-else-if="column.key === 'otaTest'">
                            <a-tooltip title="用于检测固件的 OTA 功能是否丢失!" placement="top">
                                <span>OTA能力测试 <InfoCircleOutlined style="vertical-align: middle;" /></span>
                            </a-tooltip>
                        </template>
                    </template>
                    <template #bodyCell="{ column, record }">
                        <template v-if="column.key === 'firmware'">
                            <div class="firmware-info">
                                <div>{{ record.firmwareName || '-' }}</div>
                                <div class="firmware-version">{{ record.firmwareVersion || '-' }}</div>
                            </div>
                        </template>
                        <template v-else-if="column.key === 'modelVersion'">
                            <a-tag :color="record.modelVersion === 2 ? 'processing' : 'default'">
                                {{ record.modelVersion === 2 ? 'V4' : '旧版' }}
                            </a-tag>
                        </template>
                        <template v-else-if="column.key === 'modelSource'">
                            <a-tooltip :title="record.modelSource === 2
                                ? '该固件有独立物模型配置，不再跟随产品变更'
                                : '该固件物模型跟随产品配置，产品变更后自动生效'"
                                placement="top">
                                <a-tag :color="record.modelSource === 2 ? 'red' : 'default'"
                                    :class="{ 'fw-bold-tag': record.modelSource === 2 }">
                                    {{ record.modelSource === 2 ? '固件定义' : '继承产品' }}
                                </a-tag>
                            </a-tooltip>
                        </template>
                        <template v-else-if="column.key === 'sdkVersion'">
                            <div class="sdk-version-info">
                                <div>十六进制：{{ record.sdkVersionHex || '-' }}</div>
                                <div>十进制：{{ record.sdkVersion }}</div>
                            </div>
                        </template>
                        <template v-else-if="column.key === 'derivedRetest'">
                            <div class="fw-type-tags">
                                <a-tag :color="record.derivedRetest === 1 ? 'warning' : 'default'">
                                    {{ record.derivedRetest === 1 ? '需要测试' : '无需测试' }}
                                </a-tag>
                                <EditOutlined class="fw-type-edit-icon" @click="openEditDerivedRetestDialog(record)" />
                            </div>
                        </template>
                        <template v-else-if="column.key === 'fwType'">
                            <div class="fw-type-tags">
                                <a-tag v-for="type in parseFirmwareTypes(record.firmwareType)" :key="type"
                                    :color="type === FW_TYPE.PRODUCTION ? 'default' : 'success'">
                                    {{ type === FW_TYPE.PRODUCTION ? '生产固件' : '升级固件' }}
                                </a-tag>
                                <EditOutlined class="fw-type-edit-icon" @click="openEditTypeDialog(record)" />
                            </div>
                        </template>
                        <template v-else-if="column.key === 'produceTest'">
                            <a-button v-if="hasFirmwareType(record.firmwareType, FW_TYPE.PRODUCTION)" type="link"
                                size="small" @click="openProduceTestDialog(record)">
                                <template #icon><EditOutlined /></template>
                                {{ getProduceTestCount(record.produceTest) }}
                            </a-button>
                            <span v-else>-</span>
                        </template>
                        <template v-else-if="column.key === 'fwConfig'">
                            <a-space v-if="hasFirmwareType(record.firmwareType, FW_TYPE.PRODUCTION) && (record.firmwareConfig || record.modelVersion === 2)">
                                <a-button type="link" size="small" @click="viewConfig(record)"><template #icon><EyeOutlined /></template>查看</a-button>
                                <a-button v-hasPermi="'firmware:version:download'" type="link" size="small" @click="downloadConfig(record)"><template #icon><DownloadOutlined /></template>下载</a-button>
                            </a-space>
                            <span v-else>无</span>
                        </template>
                        <template v-else-if="column.key === 'firmwareTest'">
                            <div>
                                <div class="flex items-center" style="gap: 4px;">
                                    <component :is="getFirmwareTestStatus(record).icon"
                                        :style="{ color: getFirmwareTestStatus(record).color }" />
                                    <span>{{ getFirmwareTestStatus(record).value }}</span>
                                </div>
                                <div>
                                    <a-button v-if="record.firmwareStatus === 1" type="link" size="small"
                                        @click="handleFirmwareDispatch(record)"><template #icon><SendOutlined /></template>测试固件</a-button>
                                    <a-button v-else-if="record.firmwareStatus === 2" type="link" size="small"
                                        @click="handleFirmwareConfirm(record)"><template #icon><CheckOutlined /></template>确认通过</a-button>
                                    <a-button v-else-if="record.firmwareStatus === 3" type="link" size="small"
                                        @click="handleFinalize(record)"><template #icon><CheckOutlined /></template>确认定版</a-button>
                                </div>
                            </div>
                        </template>
                        <template v-else-if="column.key === 'otaTest'">
                            <div>
                                <div class="flex items-center" style="gap: 4px;">
                                    <component :is="getOtaStatus(record).icon"
                                        :style="{ color: getOtaStatus(record).color }" />
                                    <span>{{ getOtaStatus(record).value }}</span>
                                </div>
                                <div>
                                    <a-button v-if="hasFirmwareType(record.firmwareType, FW_TYPE.UPGRADE) && record.otaStatus === 1 && record.firmwareStatus >= 3"
                                        type="link" size="small" @click="handleOtaDispatch(record)">
                                        <template #icon><ExperimentOutlined /></template>
                                        测试OTA功能
                                    </a-button>
                                    <a-button v-else-if="record.otaStatus === 2 && record.firmwareStatus >= 3" type="link"
                                        size="small" @click="handleOtaConfirm(record)">
                                        <template #icon><CheckOutlined /></template>
                                        确认通过
                                    </a-button>
                                </div>
                            </div>
                        </template>
                        <template v-else-if="column.key === 'descr'">{{ record.descr || '-' }}</template>
                        <template v-else-if="column.key === 'createdAt'">{{ formatterTime(record.createdAt) }}</template>
                        <template v-else-if="column.key === 'updatedAt'">{{ formatterTime(record.updatedAt) }}</template>
                        <template v-else-if="column.key === 'action'">
                            <a-space :size="4" wrap>
                                <a-button type="link" size="small"
                                    :disabled="record.firmwareStatus === 1 && record.otaStatus === 1"
                                    @click="openRecordDrawer(record)"><template #icon><HistoryOutlined /></template>测试记录</a-button>
                                <a-button type="link" size="small" @click="toModelConfig(record)">
                                    <template #icon><SettingOutlined /></template>
                                    {{ modelConfigLabel(record) }}
                                </a-button>
                                <a-button v-hasPermi="'firmware:version:download'" type="link" size="small" @click="downloadFirmware(record)"><template #icon><DownloadOutlined /></template>下载</a-button>
                                <a-button v-hasPermi="'firmware:version:delete'" v-if="!isDerivedProduct" type="link" size="small" danger
                                    @click="handleDelete(record)"><template #icon><DeleteOutlined /></template>删除</a-button>
                            </a-space>
                        </template>
                    </template>
                </a-table>
            </a-spin>
        </a-card>
    </hmContainer>
    <FirmwareTestDialog ref="firmwareTestDialogRef" v-model="showFirmwareTestDialog" :row="firmwareTestRow" @success="getList" @open-test-license="handleOpenTestLicense" />
    <OtaTestDialog ref="otaTestDialogRef" v-model="showOtaTestDialog" :row="otaTestRow" @success="getList" @open-test-license="handleOpenTestLicense" />
    <TestLicenseDialog v-model="showTestLicenseDialog" :product-id="testLicenseProductId" @closed="handleTestLicenseClosed" @success="handleTestLicenseSuccess" />
    <FirmwareTestRecordDrawer v-model="showRecordDrawer" :row="recordRow" />
    <FirmwareAddDrawer v-model="showAddDrawer" :productId="productId" @success="handleAddSuccess" />
    <FirmwareConfig v-model="showConfigViewer" v-model:config="configViewerData" @save="handleConfigSave" />
    <ProduceTestDialog v-model="showProduceTestDialog" :firmwareId="produceTestFirmwareId" @success="getList" />
    <EditFirmwareTypeDialog v-model="showEditTypeDialog" :row="editTypeRow" @success="handleEditTypeSuccess" />
    <EditDerivedRetestDialog v-model="showEditDerivedRetestDialog" :row="editDerivedRetestRow" @success="handleEditDerivedRetestSuccess" />
    <FirmwareFinalizeDialog v-model="showFinalizeDialog" :row="finalizeRow" @success="getList" />
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { App } from 'antdv-next'
import { EditOutlined, InfoCircleOutlined, CloseCircleOutlined, WarningOutlined, CheckCircleOutlined, PlusOutlined, ExperimentOutlined, NumberOutlined, EyeOutlined, DownloadOutlined, CheckOutlined, HistoryOutlined, SettingOutlined, DeleteOutlined, SendOutlined } from '@antdv-next/icons'
import top from './top.vue'
import SearchVue from './search.vue'
import { getFirmwareListAPI, getFirmwareDetailAPI, deleteFirmwareAPI, updateFirmwareAPI, downloadFirmwareConfigAPI, firmwareFinalizeAPI, firmwareDeleteCheckAPI } from '@/api/productManage/firmware.js'
import { firmwareTestStatusAPI } from '@/api/productManage/firmwareVersionTest.js'
import { getProductDetail } from '@/api/productManage/product.js'
import FirmwareTestDialog from './FirmwareTestDialog.vue'
import OtaTestDialog from './OtaTestDialog.vue'
import TestLicenseDialog from './TestLicenseDialog.vue'
import FirmwareTestRecordDrawer from './FirmwareTestRecordDrawer.vue'
import FirmwareAddDrawer from './add.vue'
import FirmwareConfig from '@/views/production/productionOrder/FirmwareConfig.vue'
import ProduceTestDialog from './ProduceTestDialog.vue'
import EditFirmwareTypeDialog from './EditFirmwareTypeDialog.vue'
import EditDerivedRetestDialog from './EditDerivedRetestDialog.vue'
import FirmwareFinalizeDialog from './FirmwareFinalizeDialog.vue'
import { parseFirmwareTypes, hasFirmwareType, FW_TYPE } from '@/utils/firmwareType.js'
import { downloadByUrl } from '@/utils/download.js'
import dayjs from 'dayjs'
import { useAppStore } from '@/stores/app'

const { message, modal } = App.useApp()

/* 固件测试状态 */
const firmwareStatusMap = {
    1: { icon: CloseCircleOutlined, color: '#f56c6c', value: '待测试' },
    2: { icon: WarningOutlined, color: '#e6a23c', value: '测试中' },
    3: { icon: CheckCircleOutlined, color: '#67c23a', value: '测试通过' },
    4: { icon: CheckCircleOutlined, color: '#e6a23c', value: '已定版' },
}

/* OTA能力测试状态 */
const otaStatusMap = {
    1: { icon: CloseCircleOutlined, color: '#f56c6c', value: '待测试' },
    2: { icon: WarningOutlined, color: '#e6a23c', value: '测试中' },
    3: { icon: CheckCircleOutlined, color: '#67c23a', value: '测试成功' },
}

const loading = ref(true)
const page = ref(1)
const pageSize = ref(10)
const total = ref(0)
const tableData = ref([])
const searchParams = ref({})
const app = useAppStore()

// a-table 内置分页（skill：pagination 只做配置，翻页走 a-table @change）
const tablePagination = computed(() => ({
    current: page.value,
    pageSize: pageSize.value,
    total: total.value,
    showSizeChanger: true,
    showTotal: (t) => `共${t}条记录`,
}))

const isPlatform = computed(() => app.companyId === '0')

// 打开测试记录抽屉
function openRecordDrawer(row) {
    recordRow.value = row
    showRecordDrawer.value = true
}

// 固件测试 dialog
const showFirmwareTestDialog = ref(false)
const firmwareTestRow = ref(null)
const firmwareTestDialogRef = ref(null)

// OTA 测试 dialog
const showOtaTestDialog = ref(false)
const otaTestRow = ref(null)
const otaTestDialogRef = ref(null)

// 固件测试记录 drawer
const showRecordDrawer = ref(false)
const recordRow = ref(null)

// 新增固件 drawer
const showAddDrawer = ref(false)

// 查看固件配置
const showConfigViewer = ref(false)
const configViewerData = ref(null)
const configViewerRowId = ref(null)

// 生产测试项 dialog
const showProduceTestDialog = ref(false)
const produceTestFirmwareId = ref(null)

// 编辑固件类型 dialog
const showEditTypeDialog = ref(false)
const editTypeRow = ref(null)

// 编辑整机再测 dialog
const showEditDerivedRetestDialog = ref(false)
const editDerivedRetestRow = ref(null)

// 确认定版 dialog
const showFinalizeDialog = ref(false)
const finalizeRow = ref(null)

// 测试License dialog
const showTestLicenseDialog = ref(false)
const testLicenseProductId = ref('')

// 「整机再测」列仅方案产品展示，放在「固件类型」左侧
const columns = computed(() => {
    const base = [
        { key: 'firmware', title: '固件信息', width: 160 },
        { key: 'modelVersion', title: '物模型版本', width: 110, align: 'center' },
        { key: 'modelSource', title: '物模型来源', width: 110, align: 'center' },
        { key: 'sdkVersion', title: 'SDK版本', width: 160, align: 'center' },
    ]
    if (isSolutionProduct.value) {
        base.push({ key: 'derivedRetest', title: '整机再测', width: 130, align: 'center' })
    }
    base.push(
        { key: 'fwType', title: '固件类型', width: 120 },
        { key: 'produceTest', title: '生产测试项', width: 110, align: 'center' },
        { key: 'fwConfig', title: '固件配置', width: 160 },
        { key: 'firmwareTest', title: '固件测试', width: 120 },
        { key: 'otaTest', title: 'OTA能力测试', width: 140 },
        { key: 'descr', title: '固件说明', width: 120, ellipsis: true },
        { key: 'createdAt', title: '创建时间', width: 170 },
        { key: 'updatedAt', title: '更新时间', width: 170 },
        { key: 'action', title: '操作', width: 240, fixed: 'right' },
    )
    return base
})

function handleOpenTestLicense() {
    testLicenseProductId.value = productId
    showTestLicenseDialog.value = true
}

// TestLicenseDialog 关闭后，刷新第一层弹窗的 license 列表
function handleTestLicenseClosed() {
    if (showFirmwareTestDialog.value) {
        firmwareTestDialogRef.value?.loadAvailableLicenses()
    }
    if (showOtaTestDialog.value) {
        otaTestDialogRef.value?.loadAvailableLicenses()
    }
}

// TestLicenseDialog 内生成成功后，立即刷新第一层弹窗的 license 列表
function handleTestLicenseSuccess() {
    handleTestLicenseClosed()
}

const router = useRouter()
const route = useRoute()
const productId = route.query.productId

// 是否派生产品（来自生态方案），派生产品只读，不允许新增固件
const isDerivedProduct = ref(false)
// 方案产品不生成测试 License（测试 License 仅支持整机产品）
const isSolutionProduct = ref(false)
async function checkProductType() {
    if (!productId) return
    try {
        const res = await getProductDetail(productId)
        if (res.code === 0 && res.data) {
            isDerivedProduct.value = res.data.productSourceType === 2
            isSolutionProduct.value = res.data.productKind === 1
        }
    } catch { /* ignore */ }
}
checkProductType()

// 搜索
function handleSearch(params) {
    searchParams.value = params || {}
    page.value = 1
    getList()
}

// 新增固件成功回调
function handleAddSuccess(payload) {
    getList()
    // 如果点击了"保存并配置物模型"，跳转到固件开发页
    if (payload?.configModel && payload?.firmwareId) {
        router.push({
            path: '/firmware/modelConfig',
            query: { firmwareId: payload.firmwareId, productId, modelSource: 1 },
        })
    }
}

// 新增固件
function toDetali() {
    showAddDrawer.value = true
}

// 固件详情
function toFirmwareDetail(row) {
    router.push({
        path: '/firmware/detail',
        query: { id: row.id, productId },
    })
}

// 生产测试项计数
function getProduceTestCount(produceTest) {
    if (!produceTest) return '—'
    try {
        const arr = JSON.parse(produceTest)
        return Array.isArray(arr) ? `${arr.length}项` : '—'
    } catch {
        return '—'
    }
}

// 打开生产测试项编辑弹窗
function openProduceTestDialog(row) {
    produceTestFirmwareId.value = row.id
    showProduceTestDialog.value = true
}

// 打开编辑固件类型弹窗
function openEditTypeDialog(row) {
    editTypeRow.value = row
    showEditTypeDialog.value = true
}

// 编辑类型成功回调
function handleEditTypeSuccess() {
    showEditTypeDialog.value = false
    getList()
}

// 打开编辑整机再测弹窗
function openEditDerivedRetestDialog(row) {
    editDerivedRetestRow.value = row
    showEditDerivedRetestDialog.value = true
}

// 编辑整机再测成功回调
function handleEditDerivedRetestSuccess() {
    showEditDerivedRetestDialog.value = false
    getList()
}

// 查看固件配置（V4 使用 modelConfig，旧版使用 firmwareConfig）
async function viewConfig(row) {
    configViewerRowId.value = row.id
    configViewerData.value = row.firmwareConfig
    try {
        const res = await getFirmwareDetailAPI(row.id)
        if (res.code === 0 && res.data) {
            configViewerData.value = res.data.modelVersion === 2 ? res.data.modelConfig : res.data.firmwareConfig
        }
    } catch (e) { /* 回退到列表数据 */ }
    showConfigViewer.value = true
}

// 固件配置保存回调 — 调用 /firmware/update 更新
async function handleConfigSave(updatedConfig) {
    if (!configViewerRowId.value) return
    try {
        const configStr = typeof updatedConfig === 'object' ? JSON.stringify(updatedConfig) : updatedConfig
        const res = await updateFirmwareAPI({ id: configViewerRowId.value, firmwareConfig: configStr })
        if (res.code === 0) {
            message.success('固件配置更新成功')
            await getList()
        }
    } catch (e) {
        message.error('固件配置更新失败')
        console.error(e)
    }
}

// 打开定版确认弹窗
function handleFinalize(row) {
    finalizeRow.value = row
    showFinalizeDialog.value = true
}

// 下载固件配置
async function downloadConfig(row) {
    try {
        const res = await downloadFirmwareConfigAPI(row.id)
        if (res.code === 0 && res.data) {
            downloadByUrl(res.data.fileUrl)
        } else {
            message.error('获取下载地址失败')
        }
    } catch (e) {
        message.error('下载固件配置失败')
        console.error(e)
    }
}

// 物模型按钮文案
function modelConfigLabel(row) {
    // F-10：方案派生产品 + 来源=继承产品(1) → 企业/平台均只读，固定「查看物模型」
    if (isDerivedProduct.value && row.modelSource !== 2) return '查看物模型'
    if (isPlatform.value) return '管理物模型'
    if (row.firmwareStatus === 4) return '查看物模型'
    return '编辑物模型'
}

// 跳转物模型配置页
function toModelConfig(row) {
    const readonly = isDerivedProduct.value && row.modelSource !== 2
    router.push({
        path: '/firmware/modelConfig',
        query: {
            firmwareId: row.id,
            modelSource: row.modelSource || 1,
            ...(readonly ? { readonly: 1 } : {}),
        },
    })
}

const getFirmwareTestStatus = (row) =>
    firmwareStatusMap[row.firmwareStatus] || { icon: CloseCircleOutlined, color: '#909399', value: '未知' }

const getOtaStatus = (row) =>
    otaStatusMap[row.otaStatus] || { icon: CloseCircleOutlined, color: '#909399', value: '未知' }

async function handleFirmwareDispatch(row) {
    firmwareTestRow.value = row
    showFirmwareTestDialog.value = true
}

function handleFirmwareConfirm(row) {
    modal.confirm({
        title: '通过确认',
        content: '你确定此固件的功能通过测试，且功能在App上表现正常吗？',
        okText: '继续',
        cancelText: '取消',
        okButtonProps: { danger: true },
        onOk: async () => {
            const res = await firmwareTestStatusAPI({ id: row.id, firmwareStatus: 3 })
            if (res.code === 0) {
                message.success('确认通过成功')
                await getList()
            }
        },
    })
}

async function handleOtaDispatch(row) {
    otaTestRow.value = row
    showOtaTestDialog.value = true
}

function handleOtaConfirm(row) {
    modal.confirm({
        title: '通过确认',
        content: '你正在进行此固件版本的 OTA 能力测试通过～',
        okText: '继续',
        cancelText: '取消',
        okButtonProps: { danger: true },
        onOk: async () => {
            const res = await firmwareTestStatusAPI({ id: row.id, otaStatus: 3 })
            if (res.code === 0) {
                message.success('确认通过成功')
                await getList()
            }
        },
    })
}

// 下载固件
function downloadFirmware(row) {
    downloadByUrl(row.firmwareUrl)
}

// 删除固件
async function handleDelete(row) {
    let derivedCount = 0
    try {
        const checkRes = await firmwareDeleteCheckAPI(row.id)
        if (checkRes.code === 0) derivedCount = checkRes.data?.derivedCount || 0
    } catch { /* */ }

    const isFinalized = row.firmwareStatus === 4
    const hasDerived = derivedCount > 0

    let msg = `确定删除固件「${row.firmwareName} ${row.firmwareVersion}」？`
    if (isFinalized) {
        msg = `当前固件已定版，继续删除可能会影响此固件的生产和设备OTA，请谨慎操作！`
    }
    if (hasDerived) {
        msg += ` 系统检测到存在${derivedCount}个方案派生产品用到此固件，将一并删除。`
    }

    modal.confirm({
        title: '确认删除',
        content: msg,
        okText: '删除',
        cancelText: '取消',
        okButtonProps: { danger: true },
        onOk: () => executeDelete(row.id),
    })
}

async function executeDelete(id) {
    const res = await deleteFirmwareAPI(id)
    if (res.code === 0) {
        message.success('删除成功')
        await getList()
    }
}

// 获取列表数据
const getList = async () => {
    try {
        loading.value = true
        const res = await getFirmwareListAPI({
            page: page.value,
            pageSize: pageSize.value,
            productId,
            ...searchParams.value,
        })
        if (res.code === 0) {
            tableData.value = res.data.list
            total.value = res.data.page.totalCount
        }
    } catch (error) {
        console.error('获取列表失败:', error)
    } finally {
        loading.value = false
    }
}

// 分页变化回调（script 中定义，避免模板内联 .value 写入解包后的值）
function handlePageChange(pager) {
    page.value = pager.current
    pageSize.value = pager.pageSize
    getList()
}

function formatterTime(val) {
    return val ? dayjs.unix(val).format('YYYY-MM-DD HH:mm:ss') : '-'
}

getList()
</script>

<style scoped lang="scss">
.firmware-info {
    display: flex;
    flex-direction: column;
    gap: 2px;

    .firmware-version {
        font-size: 12px;
        color: #909399;
    }
}

.fw-bold-tag {
    font-weight: bold;
}

.sdk-version-info {
    display: flex;
    flex-direction: column;
    gap: 2px;
    font-size: 12px;

    div:last-child {
        color: #909399;
    }
}

.fw-type-tags {
    display: flex;
    flex-direction: column;
    gap: 4px;
    align-items: flex-start;
    position: relative;

    .fw-type-edit-icon {
        position: absolute;
        right: -4px;
        top: 50%;
        transform: translateY(-50%);
        cursor: pointer;
        color: #909399;
        font-size: 14px;

        &:hover {
            color: #409eff;
        }
    }
}
</style>

<template>
    <hmContainer hide-title>
        <editHeader title="物模型配置" :showBack="true">
            <template #extra>
                <a-select v-model:value="firmwareId" placeholder="切换固件版本" style="width: 240px" @change="switchVersion"
                    :options="versions.map(v => ({ label: `${v.firmwareName} (${v.firmwareVersion || '-'})`, value: v.firmwareId }))" />
            </template>
        </editHeader>
        <a-space direction="vertical" class="w-full" style="width: 100%">
            <BasicInfo :overview="overview" :is-platform="isPlatform" :model-source="overview.modelSource"
                :is-derived-product="isDerivedProduct" :disabled="disabled" />

            <!-- 物模型配置选项卡（弹窗内容搬到页面） -->
            <a-card variant="borderless">
                <template #title>
                    <div class="flex items-center justify-between">
                        <span class="card-title">物模型配置</span>
                        <a-button v-if="!disabled" type="primary" size="large" @click="handleSave" :loading="saving">
                            <template #icon><SaveOutlined /></template>
                            {{ saving ? '保存中...' : '保存物模型配置' }}
                        </a-button>
                    </div>
                </template>
                <template v-if="overview.firmwareId">
                    <CapabilityDefinition v-if="isV4" v-model="v4Capabilities" :disabled="disabled"
                        @view-tsl="tslVisible = true" @view-example="tslVisible = true" />
                    <CapabilityConfig v-else :product-info="productInfo" :disabled="disabled" />
                </template>
            </a-card>
        </a-space>

        <TslDialog v-if="isV4" v-model:open="tslVisible" :capabilities="v4Capabilities"
            :product-name="overview.productName" :category-name="overview.categoryName" />
    </hmContainer>
</template>

<script setup>
import { ref, computed, provide, reactive, onMounted, watch } from "vue"
import { useRoute, useRouter } from "vue-router"
import { App } from 'antdv-next'
import { SaveOutlined } from '@antdv-next/icons'
import { useAppStore } from "@/stores/app.js"
import hmContainer from "@/layouts/hmContainer.vue"
import editHeader from "@/components/editHeader/index.vue"
import CapabilityConfig from "./capabilityConfig/index.vue"
import CapabilityDefinition from "@/views/productManageV4/components/CapabilityDefinition.vue"
import TslDialog from "@/views/productManageV4/components/TslDialog.vue"
import {
    getFirmwareModelConfigOverviewAPI,
    getFirmwareModelConfigVersionsAPI,
    v4GetFirmwareCapabilityConfigAPI,
    v4SaveFirmwareCapabilityConfigAPI,
} from "@/api/productManage/firmwareManage.js"
import {
    getFirmwareDevelopConfigAPI,
    saveFirmwareDevelopConfigBatchAPI,
    getFirmwareAlgorithmCapabilitiesAPI,
} from "@/api/productManage/firmwareDevelop.js"
import BasicInfo from "./basicInfo.vue"

const { message, modal } = App.useApp()

const app = useAppStore()
const route = useRoute()
const router = useRouter()

const overview = ref({})
const versions = ref([])
const firmwareId = ref(Number(route.query.firmwareId) || "")
const saving = ref(false)
const v4Capabilities = ref([])
const tslVisible = ref(false)

const isV4 = computed(() => Number(overview.value.modelVersion) === 2)
const isPlatform = computed(() => app.companyId === "0" || !app.companyId)
const isFinalized = computed(() => overview.value.firmwareStatus === 4)
// 方案派生产品（productSourceType===2）
const isDerivedProduct = computed(() => overview.value.productSourceType === 2)
// F-10：方案派生 + 继承产品(1) → 企业/平台均强制只读（PRD R9）
// 以 overview.modelSource 为准（版本切换/加载后自动同步，避免旧值误判）
const disabled = computed(() => {
    if (isDerivedProduct.value && overview.value.modelSource === 1) return true
    return !isPlatform.value && isFinalized.value
})

const productInfo = computed(() => ({
    productId: overview.value.productId || "",
    productName: overview.value.productName || "",
    productModel: overview.value.productModel || "",
    companyId: overview.value.companyId || "",
    categoryId: overview.value.categoryId || 0,
    productStatus: overview.value.productStatus || 0,
    productSourceType: overview.value.productSourceType || 0,
    firmwareId: firmwareId.value,
}))

// 收集各 tab 页的配置数据，key 为 configType
const configDataStore = reactive({})
// 触发子组件收集数据
const collectTrigger = ref(0)

// 收集配置（子组件调用此函数替代原有 saveProductDevelopConfigAPI）
function collectConfig(data) {
    const ct = data.configType
    if (!configDataStore[ct]) {
        configDataStore[ct] = { configType: ct }
    }
    configDataStore[ct].configJson = data.configJson || ""
    configDataStore[ct].capabilitySelectedList = data.capabilitySelectedList || []
}

// 保存入口：按产品物模型版本分流
function handleSave() {
    return isV4.value ? handleV4Save() : handleBatchSave()
}

// V4 保存固件物模型
async function handleV4Save() {
    const wasInherited = overview.value.modelSource === 1
    if (wasInherited) {
        let confirmed = false
        await modal.confirm({
            title: '确认保存',
            content: '物模型变更后固件物模型将被单独定义，不再继承产品。',
            okText: '确认保存',
            cancelText: '取消',
            onOk: () => { confirmed = true },
        })
        if (!confirmed) return
    }

    saving.value = true
    try {
        const res = await v4SaveFirmwareCapabilityConfigAPI({
            firmwareId: firmwareId.value,
            capabilities: v4Capabilities.value,
        })
        if (res.code === 0) {
            await loadOverview()
            message.success(wasInherited ? "物模型配置已保存，该固件已脱离产品继承。" : "物模型配置已保存")
        }
    } catch (e) {
        message.error("保存失败，请重试")
    } finally {
        saving.value = false
    }
}

async function loadV4Capabilities() {
    if (!firmwareId.value) return
    try {
        const res = await v4GetFirmwareCapabilityConfigAPI(firmwareId.value)
        if (res.code === 0 && res.data) {
            v4Capabilities.value = res.data.list || []
        }
    } catch (e) { }
}

// 批量保存
async function handleBatchSave() {
    // 先清空收集器，然后触发所有子组件提交当前数据
    Object.keys(configDataStore).forEach(k => delete configDataStore[k])
    collectTrigger.value++

    // 等子组件处理完 → 用 nextTick 确保响应式更新
    await new Promise(r => setTimeout(r, 100))

    const configs = Object.values(configDataStore).filter(
        c => c.configJson || (c.capabilitySelectedList && c.capabilitySelectedList.length > 0)
    )
    if (configs.length === 0) {
        message.warning("没有可保存的配置")
        return
    }

    // 继承产品类型 → 确认弹窗
    if (overview.value.modelSource === 1) {
        let confirmed = false
        await modal.confirm({
            title: '确认保存',
            content: '物模型变更后固件物模型将被单独定义，不再继承产品。',
            okText: '确认保存',
            cancelText: '取消',
            onOk: () => { confirmed = true },
        })
        if (!confirmed) return
    }

    saving.value = true
    try {
        const res = await saveFirmwareDevelopConfigBatchAPI({
            firmwareId: firmwareId.value,
            configs,
        })
        if (res.code === 0 && overview.value.modelSource === 1) {
            await loadOverview()
            message.success("物模型配置已保存，该固件已脱离产品继承。")
        } else if (res.code === 0) {
            await loadOverview()
            message.success("物模型配置已保存")
        }
    } catch (e) {
        message.error("保存失败，请重试")
    } finally {
        saving.value = false
    }
}

// 适配固件维度的配置 API：get 用原始 API；save 改为收集数据
function wrappedGetConfig(configType) {
    return getFirmwareDevelopConfigAPI(firmwareId.value, configType)
}
function wrappedSaveConfig(data) {
    collectConfig(data)
    return Promise.resolve({ code: 0 })
}

provide("productDevelop", {
    disabled,
    ready: ref(true),
    showNextButton: ref(false),
    isManagement: ref(true),
    categoryId: computed(() => overview.value.categoryId || 0),
    getProductDevelopConfigAPI: wrappedGetConfig,
    saveProductDevelopConfigAPI: wrappedSaveConfig,
    productDevCompleteAPI: () => Promise.resolve({ code: 0 }),
})
provide("collectTrigger", collectTrigger)
provide("getAlgorithmCapabilitiesAPI", getFirmwareAlgorithmCapabilitiesAPI)

async function loadOverview() {
    if (!firmwareId.value) return
    try {
        const res = await getFirmwareModelConfigOverviewAPI(firmwareId.value)
        if (res.code === 0 && res.data) {
            overview.value = res.data
            // F-10 URL 直链兜底：方案派生 + 继承来源固件，前端二次校验强制只读并提示
            // （列表入口已带 readonly=1；此处兜底直链绕过的情况）
            if (res.data.productSourceType === 2 && res.data.modelSource === 1 && !route.query.readonly) {
                message.warning("该固件物模型继承自方案产品，不可修改。")
            }
            if (Number(res.data.modelVersion) === 2) {
                await loadV4Capabilities()
            } else {
                v4Capabilities.value = []
            }
        }
    } catch (e) { }
}

async function loadVersions() {
    if (!firmwareId.value) return
    try {
        const res = await getFirmwareModelConfigVersionsAPI(firmwareId.value)
        if (res.code === 0 && res.data) versions.value = res.data.list || []
    } catch (e) { }
}

function switchVersion(fwId) {
    firmwareId.value = fwId
    // 保留原 query 参数（readonly/modelSource 等），避免切换版本后只读标记丢失
    router.replace({ query: { ...route.query, firmwareId: fwId } })
    loadOverview()
}

onMounted(() => {
    loadOverview()
    loadVersions()
})

watch(firmwareId, () => {
    if (firmwareId.value) loadOverview()
})
</script>

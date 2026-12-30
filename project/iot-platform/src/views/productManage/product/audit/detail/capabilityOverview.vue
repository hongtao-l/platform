<!-- 设备配置概览卡片 -->
<script setup>
import { ref, computed, watch, provide } from "vue"
import { App } from "antdv-next"
import { SettingOutlined, SaveOutlined, CloseOutlined } from "@antdv-next/icons"

const emit = defineEmits(["refresh"])
import CapabilityConfig from "../../develop/step/capabilityConfig/index.vue"
import {
    getProductDevelopConfigAPI,
    saveProductDevelopConfigAPI,
} from "@/api/productManage/product"

const props = defineProps({
    productId: { type: String, default: "" },
    product: { type: Object, default: () => ({}) },
    statistics: {
        type: Object,
        default: () => ({ deviceGroupCount: 0 })
    }
})

const ready = ref(false)

// 向子组件（CapabilityConfig 及其子组件）注入 API
provide('productDevelop', {
    disabled: ref(false),
    isManagement: ref(true),
    ready,
    categoryId: computed(() => props.product?.categoryId),
    getProductDevelopConfigAPI: (configType) => getProductDevelopConfigAPI(props.productId, configType),
    saveProductDevelopConfigAPI: (data) => saveProductDevelopConfigAPI({ ...data, productId: props.productId }),
})

const { message } = App.useApp()

const showDialog = ref(false)

// 审核弹窗统一保存：调用 CapabilityConfig 暴露的聚合保存函数
const capabilityConfigRef = ref(null)
const saving = ref(false)
async function saveAllConfig() {
    if (!capabilityConfigRef.value) return
    if (saving.value) return
    saving.value = true
    try {
        await capabilityConfigRef.value.saveConfig()
        checkCapabilities()
        showDialog.value = false
        emit("refresh")
    } catch (e) {
        message.error(e.message || '保存失败，请检查网络后重试')
    } finally {
        saving.value = false
    }
}

// 能力配置分组：设备能力（含网络信息/喇叭/麦克风）+ 镜头配置 + 云端抓图
const capabilityGroups = [
    { name: "设备能力", configTypes: [1, 3, 5] },
    { name: "镜头配置", configTypes: [2] },
    { name: "云端抓图", configTypes: [7] },
]

const configuredNames = ref([])
const loading = ref(false)

const configuredCount = computed(() => configuredNames.value.length)
const configuredSummary = computed(() => {
    if (configuredNames.value.length === 0) return "暂无配置"
    const names = configuredNames.value
    if (names.length <= 2) return `已配置 ${names.join("、")}`
    return `已配置 ${names.slice(0, 2).join("、")}等`
})

async function checkCapabilities() {
    if (!props.productId || !props.product?.categoryId) return
    loading.value = true
    ready.value = false
    try {
        const results = await Promise.all(
            capabilityGroups.map(group =>
                Promise.all(
                    group.configTypes.map(configType =>
                        getProductDevelopConfigAPI(props.productId, configType)
                            .then(res => {
                                if (res.code === 0 && res.data) {
                                    const hasConfig = res.data.configJson && String(res.data.configJson).trim() !== ""
                                    const hasCapability = Array.isArray(res.data.capabilityConfigs) && res.data.capabilityConfigs.length > 0
                                    return hasConfig || hasCapability
                                }
                                return false
                            })
                            .catch(() => false)
                    )
                ).then(flags => flags.some(Boolean) ? group.name : null)
            )
        )
        configuredNames.value = results.filter(Boolean)
        ready.value = true
    } finally {
        loading.value = false
    }
}

watch(
    () => [props.productId, props.product?.categoryId],
    () => checkCapabilities(),
    { immediate: true }
)
</script>

<template>
    <a-card>
        <a-spin :spinning="loading">
            <div class="flex items-center gap-12">
                <div class="icon-wrap orange">
                    <SettingOutlined :style="{ fontSize: '24px' }" />
                </div>
                <div class="flex-1">
                    <div class="item-title">物模型配置</div>
                    <div class="item-count">
                        {{ configuredSummary }} <span class="highlight">{{ configuredCount }}</span> 个子项
                    </div>
                </div>
                <a-button type="link" @click="showDialog = true">
                    <template #icon><SettingOutlined /></template>
                    查看/修改
                </a-button>
            </div>
        </a-spin>
    </a-card>

    <!-- 设备配置详情弹窗 -->
    <a-modal v-model:open="showDialog" title="设备配置" :width="1000" destroy-on-hidden>
        <CapabilityConfig ref="capabilityConfigRef" :product-info="product" />
        <template #footer>
            <a-button type="primary" :loading="saving" @click="saveAllConfig">
                <template #icon><SaveOutlined /></template>保存
            </a-button>
            <a-button @click="showDialog = false">
                <template #icon><CloseOutlined /></template>关闭
            </a-button>
        </template>
    </a-modal>
</template>

<style scoped>
.icon-wrap {
    width: 48px;
    height: 48px;
    border-radius: 12px;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
}
.icon-wrap.orange {
    background: #fff7e6;
    color: #fa8c16;
}
.item-title {
    font-size: 12px;
    color: #909399;
    margin-bottom: 4px;
}
.item-count {
    font-size: 16px;
    font-weight: 600;
    color: #303133;
}
.highlight {
    color: #409eff;
}
</style>

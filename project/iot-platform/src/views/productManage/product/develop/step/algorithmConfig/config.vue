<script setup>
import { ref, watch, computed, inject } from 'vue'
import { CloseOutlined, CheckOutlined } from '@antdv-next/icons'
import { useAppStore } from '@/stores/app.js'
import { getProductAlgorithmCapabilitiesAPI } from '@/api/productManage/product.js'
import bindAbilityVue from '../capabilityConfig/bindAbility.vue'

// 允许外部注入替代 API（固件开发场景使用固件维度的接口）
const injectedGetAlgorithmCapabilities = inject('getAlgorithmCapabilitiesAPI', null)

let aiIotTypeModules = import.meta.glob('./aiIotType/*.vue', { import: 'default', eager: true });
delete aiIotTypeModules['./aiIotType/1011.vue']

const currentTypeComponent = computed(() => {
    const type = localAlgorithmData.value?.AlgorithmType
    if (!type) return null
    const key = `./aiIotType/${type}.vue`
    if (!aiIotTypeModules[key]) return null
    return aiIotTypeModules[key]
})

const show = defineModel('show')
const algorithmData = defineModel('algorithmData')
const { productInfo, disabled: propsDisabled } = defineProps(["productInfo", "disabled"])

const appStore = useAppStore()

const componentDisabled = computed(() => {
    if (propsDisabled === true) return true
    if (localAlgorithmData.value?.AlgorithmType === 1013 && appStore.isCompany) return true
    return propsDisabled ?? false
})

const localAlgorithmData = ref({
    Config: {},
    standard: { optional: [], selected: [] },
    custom: { optional: [], selected: [] },
})

// 记录哪些算法已经通过"确定"写回父级，用于区分"首次打开"和"确定后重开"
const confirmedAlgos = ref(new Set())

// 加载算法可选能力（从 algorithm_capability 关系表）
async function loadCapabilities() {
    const algo = localAlgorithmData.value
    if (!algo.AlgorithmType || !productInfo?.productId) return

    try {
        const apiFn = injectedGetAlgorithmCapabilities || getProductAlgorithmCapabilitiesAPI
        const res = await apiFn({
            AIIoTType: algo.AlgorithmType,
            productId: productInfo.productId,
            firmwareId: productInfo.firmwareId,
            companyId: appStore.companyId,
        })
        if (res.code === 0 && res.data) {
            if (!algo.standard) algo.standard = { optional: [], selected: [] }
            if (!algo.custom) algo.custom = { optional: [], selected: [] }
            // 更新可选列表（始终从 API 加载）
            algo.standard.optional = res.data.standard?.optional || []
            algo.custom.optional = res.data.custom?.optional || []
            // 仅首次打开（未点过"确定"）时从 API 加载 selected
            // 点过"确定"后 selected 已在父级 allAlgorithmList 中，重开会通过深拷贝拿到最新值
            if (!confirmedAlgos.value.has(algo.AlgorithmType)) {
                algo.standard.selected = res.data.standard?.selected || []
                algo.custom.selected = res.data.custom?.selected || []
            }
        }
    } catch { /* ignore */ }
}

watch(show, async val => {
    if (val) {
        // 打开时深拷贝父级数据，然后异步加载可选能力
        localAlgorithmData.value = JSON.parse(JSON.stringify(algorithmData.value || {}))
        await loadCapabilities()
    }
})

function handleConfirm() {
    algorithmData.value.standard = JSON.parse(JSON.stringify(localAlgorithmData.value.standard))
    algorithmData.value.custom = JSON.parse(JSON.stringify(localAlgorithmData.value.custom))
    algorithmData.value.Config = JSON.parse(JSON.stringify(localAlgorithmData.value.Config))
    confirmedAlgos.value.add(localAlgorithmData.value.AlgorithmType)
    show.value = false
}

function refreshAbilityList() {
    // 添加自定义能力后重载可选列表
    loadCapabilities()
}
</script>

<template>
    <a-drawer v-model:open="show" title="算法配置" :size="900" placement="right" destroy-on-hidden>
        <div class="px-8 flex flex-col">
            <h3 class="mb-16 text-16">{{ algorithmData.AIIoTName }}</h3>
            <!-- 渲染 AlgorithmType 对应的专属配置组件 -->
            <component :is="aiIotTypeModules[`./aiIotType/${localAlgorithmData.AlgorithmType}.vue`]" v-model:config="localAlgorithmData.Config" :product-info="productInfo" :disabled="componentDisabled"
                class="mb-24" />
            <a-divider>能力绑定</a-divider>
            <bindAbilityVue :product-info="productInfo" v-model:standard-table="localAlgorithmData.standard"
                v-model:custom-table="localAlgorithmData.custom" :disabled="propsDisabled" @refresh="refreshAbilityList" />
        </div>
        <template #footer>
            <div class="flex justify-end gap-8">
                <a-button @click="show = false">
                    <template #icon><CloseOutlined /></template>
                    取消
                </a-button>
                <a-button v-if="!propsDisabled" type="primary" @click="handleConfirm">
                    <template #icon><CheckOutlined /></template>
                    确定
                </a-button>
            </div>
        </template>
    </a-drawer>
</template>

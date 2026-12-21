<!-- 产品详情页（只读，复制自审核页布局） -->
<script setup>
import { ref, computed, onMounted, provide } from "vue"
import { useRoute } from "vue-router"
import { getProductDetail, getProductCapabilityStatistics, getProductDevelopConfigAPI, saveProductDevelopConfigAPI } from "@/api/productManage/product"
import BasicInfo from "./components/BasicInfoReadonly.vue"
import CapabilityOverview from "./components/CapabilityOverviewReadonly.vue"
import AlgorithmService from "./components/AlgorithmServiceReadonly.vue"
import PlatformService from "./components/PlatformServiceReadonly.vue"
import AppConfig from "./components/AppConfigReadonly.vue"
import FirmwareHistory from "../audit/detail/firmwareHistory.vue"
import ProductSidePanel from "./components/ProductSidePanel.vue"

const route = useRoute()
const productId = computed(() => route.query.productId)

const loading = ref(false)
const product = ref({})
const statistics = ref({ deviceGroupCount: 0, standardCount: 0, customCount: 0 })

const ready = ref(false)

// 依赖注入：供子组件（物模型配置等）使用
provide('productDevelop', {
    disabled: ref(true),
    ready,
    categoryId: computed(() => product.value?.categoryId),
    getProductDevelopConfigAPI,
    saveProductDevelopConfigAPI,
})

async function loadProduct() {
    if (!productId.value) return
    const res = await getProductDetail(productId.value)
    if (res.code === 0) {
        product.value = res.data
    }
}

async function loadStatistics() {
    if (!productId.value) return
    const res = await getProductCapabilityStatistics(productId.value)
    if (res.code === 0) {
        statistics.value = {
            deviceGroupCount: res.data.deviceGroupCount ?? 0,
            standardCount: res.data.standardCount ?? 0,
            customCount: res.data.customCount ?? 0,
        }
    }
}

async function refresh() {
    loading.value = true
    try {
        await Promise.all([loadProduct(), loadStatistics()])
        ready.value = true
    } finally {
        loading.value = false
    }
}

onMounted(refresh)
</script>

<template>
    <hmContainer hide-title>
        <a-spin :spinning="loading">
            <editHeader title="产品详情" />
            <div class="flex gap-16">
                <!-- 左侧主内容区 -->
                <div class="flex-1 flex flex-col gap-12 min-w-0">
                    <BasicInfo :product="product" />
                    <CapabilityOverview :product-id="productId" :product="product" :statistics="statistics" />
                    <AlgorithmService :product-info="product" />
                    <PlatformService :product-info="product" />
                    <AppConfig :product-id="productId" />
                    <FirmwareHistory :product-id="productId" :company-id="product.companyId" />
                </div>
                <!-- 右侧信息栏 -->
                <ProductSidePanel :product="product" />
            </div>
        </a-spin>
    </hmContainer>
</template>

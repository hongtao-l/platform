<script setup>
import { ref, computed, onMounted, provide } from "vue"
import { useRoute } from "vue-router"
import { getProductDetail, getProductCapabilityStatistics, getProductDevelopConfigAPI, saveProductDevelopConfigAPI } from "@/api/productManage/product"
import BasicInfo from "./basicInfo.vue"
import CapabilityOverview from "./capabilityOverview.vue"
import AlgorithmService from "./algorithmService.vue"
import PlatformService from "./platformService.vue"
import AppConfig from "./appConfig.vue"
import FirmwareHistory from "./firmwareHistory.vue"

const route = useRoute()
const productId = computed(() => route.query.productId)

const loading = ref(false)
const product = ref({})
const statistics = ref({ deviceGroupCount: 0, standardCount: 0, customCount: 0 })

const ready = ref(false)

// 依赖注入：供子组件（物模型配置等）使用
provide('productDevelop', {
    disabled: ref(false),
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

onMounted(refresh);
</script>

<template>
    <hmContainer hide-title>
        <a-spin :spinning="loading">
            <editHeader title="产品详情" />
            <div class="flex flex-col gap-12">
                <BasicInfo :product="product" @refresh="refresh" />
                <CapabilityOverview :product-id="productId" :product="product" :statistics="statistics" @refresh="refresh" />
                <AlgorithmService :product-info="product" @refresh="refresh" />
                <PlatformService :product-info="product" @refresh="refresh" />
                <AppConfig :product-id="productId" />
                <FirmwareHistory :product-id="productId" :company-id="product.companyId" />
            </div>
        </a-spin>
    </hmContainer>
</template>

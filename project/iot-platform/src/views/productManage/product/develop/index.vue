<template>
    <HmContainer>
        <a-spin :spinning="loading">
            <productInfoCard v-model:showEdit="showEdit" v-model:product="productInfo">
            </productInfoCard>
        </a-spin>
            <a-steps v-model:current="activeTab" :items="stepItems" class="steps w-100% mt-20 mb-20" />
        <a-card variant="borderless">
            <First ref="firstRef" v-model:combinationType="combinationType" v-show="activeTab === 0"
                :productInfo="productInfo" />
            <algorithm ref="algorithmRef" v-show="activeTab === 1" :productInfo="productInfo" />
            <platformService ref="platformServiceRef" v-show="activeTab === 2" :productInfo="productInfo" />
        </a-card>
        <createProduct :product-kind="2" :product="productInfo" v-model:show="showEdit" @success="initDetail()" />
    </HmContainer>
</template>

<script setup>
import createProduct from "../create/index.vue"
import HmContainer from '@/layouts/hmContainer.vue';
import platformService from "./step/platformService/index.vue"
import { ref, computed, provide } from 'vue';
import { useRoute } from 'vue-router';
import { App } from 'antdv-next';
import { getProductDetail } from '@/api/productManage/product';
import {
    getProductDevelopConfigAPI,
    saveProductDevelopConfigAPI,
    productDevCompleteAPI,
} from '@/api/productManage/product';
import productInfoCard from './productInfoCard.vue';
import First from './step/capabilityConfig/index.vue';
import algorithm from "./step/algorithmConfig/index.vue"

const { message } = App.useApp()
const loading = ref(true);
const firstRef = ref(null)
const algorithmRef = ref(null)
const platformServiceRef = ref(null)
const showEdit = ref(false)
const route = useRoute();
const productId = ref(route.query.productId);
const activeTab = ref(isNaN(parseInt(route.query.type)) ? 0 : parseInt(route.query.type))
const productInfo = ref({
    productName: '',
    productId: '',
    productModel: '',
    categoryName: '',
    sourceProductId: '',
    categoryId: "",
    productStatus: 0,
    capabilitySelectedList: [],
});
const combinationType = ref(1);

// 步骤项
const stepItems = [
    { title: '功能定义与配置' },
    { title: '设备算法服务' },
    { title: '平台服务' },
]

const disabled = computed(() => route.query.disabled == "1" ? true : [3,4].includes(productInfo.value?.productStatus));

function wrappedGetConfig(configType, options = {}) {
    // 统一绕过 alova 对 GET 的 1 秒内存缓存：多个步骤都会提交 configType=6 且各自"先读最新再合并"，
    // 命中缓存会读到保存前的配置，导致关联事件等字段被旧数据覆盖
    return getProductDevelopConfigAPI(productId.value, configType, undefined, { cacheFor: 0, ...options })
}

function wrappedSaveConfig(data) {
    return saveProductDevelopConfigAPI({ ...data, productId: productInfo.value.productId })
}

const ready = ref(false);

provide('productDevelop', {
    disabled,
    ready,
    firstRef,
    algorithmRef,
    platformServiceRef,
    categoryId: computed(() => productInfo.value.categoryId),
    getProductDevelopConfigAPI: wrappedGetConfig,
    saveProductDevelopConfigAPI: wrappedSaveConfig,
    productDevCompleteAPI,
});

const initDetail = async () => {
    try {
        loading.value = true
        const res = await getProductDetail(productId.value);
        if (res.code === 0) {
            productInfo.value = res.data;
            ready.value = true;
        }
    } catch (error) {
        message.error('获取产品详情失败');
    } finally {
        loading.value = false
    }
};

if (productId.value) {
    initDetail();
}
</script>

<style lang="scss" scoped>
.steps{
    padding: 0 24px;
    :deep(.ant-steps-item-title){
        cursor: pointer;
    }
}
</style>

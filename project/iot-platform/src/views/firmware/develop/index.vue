<template>
    <HmContainer>
        <a-alert v-if="isFinalizedReadonly" type="warning" show-icon :closable="false" class="mb-20"
            title="固件已定版，物模型不可修改" />
        <a-spin :spinning="loading">
            <productInfoCard v-model:product="productInfo">
            </productInfoCard>
        </a-spin>
        <a-steps v-model:current="activeTab" :items="stepItems" class="steps w-100% mb-20" />
        <a-card variant="borderless">
            <First ref="firstRef" v-model:combinationType="combinationType" v-show="activeTab === 0"
                :productInfo="productInfo" />
            <algorithm ref="algorithmRef" v-show="activeTab === 1" :productInfo="productInfo" />
            <platformService ref="platformServiceRef" v-show="activeTab === 2" :productInfo="productInfo" />
        </a-card>
    </HmContainer>
</template>

<script setup>
import HmContainer from '@/layouts/hmContainer.vue';
import platformService from "@/views/productManage/product/develop/step/platformService/index.vue"
import { ref, computed, provide, watch } from 'vue';
import { useRoute } from 'vue-router';
import {
    getFirmwareDevelopConfigAPI,
    saveFirmwareDevelopConfigAPI,
    getFirmwareAlgorithmCapabilitiesAPI,
} from '@/api/productManage/firmwareDevelop';
import productInfoCard from './productInfoCard.vue';
import First from '@/views/productManage/product/develop/step/capabilityConfig/index.vue';

import algorithm from "@/views/productManage/product/develop/step/algorithmConfig/index.vue"
const loading = ref(false);
const route = useRoute();
const firmwareId =parseInt(route.query.firmwareId) ;
const activeTab = ref(isNaN(parseInt(route.query.type)) ? 0 : parseInt(route.query.type))
// 产品信息
const productInfo = ref({
    productName: '',
    productId: '',
    productModel: '',
    categoryName: '',
    sourceProductId: '',
    categoryId: "",
    productStatus: 0,
    firmwareId: firmwareId,

    capabilitySelectedList: [],
});
const combinationType = ref(1);
const firstRef = ref(null)
const algorithmRef = ref(null)
const platformServiceRef = ref(null)
const isFinalizedReadonly = ref(false)

// 步骤项
const stepItems = [
    { title: '功能定义与配置' },
    { title: '设备算法服务' },
    { title: '平台服务' },
]

// 计算属性：当产品状态为 4 时禁用
const disabled = computed(() => {
    if (isFinalizedReadonly.value) return true
    return route.query.disabled == "1" ? true : [3, 4].includes(productInfo.value?.productStatus)
})

// 适配层：子组件只需传 configType，内部自动补全 firmwareId
function wrappedGetConfig(configType) {
    return getFirmwareDevelopConfigAPI(
        firmwareId,
        configType
    )
}

// 适配层：子组件不需要传 productId，内部自动补全 firmwareId
function wrappedSaveConfig(data) {
    return saveFirmwareDevelopConfigAPI({ ...data, firmwareId })
}

// 数据就绪标志：固件场景下 firmwareId 从路由直接获取，立即就绪
const ready = ref(!!firmwareId);

// 依赖注入：供子组件使用
provide('productDevelop', {
    disabled,
    ready,
    firstRef,
    algorithmRef,
    platformServiceRef,
    categoryId: computed(() => productInfo.value.categoryId),
    getProductDevelopConfigAPI: wrappedGetConfig,
    saveProductDevelopConfigAPI: wrappedSaveConfig,
    productDevCompleteAPI: () => Promise.resolve({ code: 0 }),
});

// 固件场景下，为算法配置组件提供固件维度的能力查询接口
provide('getAlgorithmCapabilitiesAPI', getFirmwareAlgorithmCapabilitiesAPI);


// 监听产品信息加载，当固件状态为已定版（4）时设为只读
watch(() => productInfo.value?.firmwareStatus, (status) => {
    if (status !== undefined) {
        isFinalizedReadonly.value = status === 4
    }
})
</script>

<style lang="scss" scoped>
.steps {
    :deep(.ant-steps-item-title) {
        cursor: pointer;
    }
}
</style>
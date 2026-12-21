<template>
    <a-space-compact style="width: 100%">

        <a-select :style="typeSelectStyle" v-model:value="productType" @change="productId = ''"
            :options="productTypeOptions" />
        <a-select :loading="loading" :style="searchStyle" v-if="productType === '1'" v-model:value="productId"
            allow-clear show-search :option-filter-prop="['productName', 'productId']" :field-names="{ label: 'productName', value: 'productId' }" :options="productList"
            placeholder="可输入产品名称或产品Id查询" />
        <a-input :style="searchStyle" placeholder="请输入产品Id" v-else v-model:value="productId" />
    </a-space-compact>
</template>

<script setup>
import { ref, computed, watch } from 'vue';
import { getProductListAPI, getProductOptions } from '@/api/productManage/product';

const loading = ref(true);
const productId = defineModel();
const props = defineProps(['disabled', 'type1Label', 'type2Label', 'typeSelectWidth', 'searchWidth', 'productKind', 'companyId']);
const { type1Label = '产品名称', type2Label = '产品Id' } = props;
const typeSelectStyle = computed(() => ({ width: `${props.typeSelectWidth ?? 110}px` }))
const searchStyle = computed(() => ({ width: `${props.searchWidth ?? 250}px` }))
const productType = ref('1');

// 由 label props 动态派生类型下拉 options（skill 推荐 :options 写法）
const productTypeOptions = computed(() => [
    { value: '1', label: type1Label },
    { value: '2', label: type2Label },
])

const productList = ref([]);

async function getProductList() {
    loading.value = true;
    try {
        // 平台账号：按指定企业取产品；未指定则由接口回退到登录企业
        const result = props.productKind
            ? await getProductOptions({ productKind: props.productKind, companyId: props.companyId || undefined })
            : await getProductListAPI(props.companyId || undefined);
        if (result.code == 0 && result.data && Array.isArray(result.data)) {
            productList.value = result.data;
        }
    } finally {
        loading.value = false;
    }
}

watch(() => props.companyId, () => {
    productId.value = '';
    productList.value = [];
    getProductList();
})

getProductList();
</script>

<template>
    <a-select v-model:value="productId" allow-clear show-search :option-filter-prop="['productName', 'productId']"
        :field-names="{ label: 'productName', value: 'productId' }" placeholder="可输入产品名称或产品Id查询" :mode="multiple ? 'multiple' : undefined" @change="change" :disabled="disabled"
        :options="productList" />
</template>

<script setup>
import { getRepleaseProductList } from '@/api/production/order.js';
import { ref, watch, watchEffect } from 'vue';

const productId = defineModel();
const { multiple = false, disabled = false, companyId = "", productKind = undefined, disabledProductIds = [] } = defineProps(["multiple", "disabled", 'companyId', "productKind", "disabledProductIds"]);

watchEffect(() => {
    if (multiple && productId.value === "") {
        productId.value = [];
    }
});

const emit = defineEmits(["change", 'success']);

let sourceProductList = [];
const productList = ref([]);

const change = (value) => {
    const product = sourceProductList.find(item => item.productId === value);
    emit("change", value, product, sourceProductList);
};

async function getProductList() {
    const result = await getRepleaseProductList(companyId, productKind);
    if (result.code == 0 && result.data && Array.isArray(result.data)) {
        sourceProductList = result.data;
        // 标记 disabled 选项，供 fieldNames 映射
        productList.value = result.data.map(item => ({ ...item, disabled: disabledProductIds.includes(item.productId) }));
        emit("success", result.data);
    }
}

// 编辑/复制回显时（companyId 从空到有值）不主动清空已回显的产品；
// 仅当用户在创建流程中真实切换企业时才清空产品
watch(() => companyId, (newVal, oldVal) => {
    if (oldVal !== "" && oldVal !== undefined && oldVal !== null) {
        productId.value = "";
    }
    getProductList();
});
watch(() => productKind, () => {
    productId.value = multiple ? [] : "";
    getProductList();
});

getProductList();
</script>

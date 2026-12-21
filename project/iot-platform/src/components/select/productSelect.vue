<template>
    <a-select v-model:value="productId" allow-clear show-search :option-filter-prop="['label', 'value']"
        placeholder="可输入产品名称或产品Id查询" :mode="props.multiple ? 'multiple' : undefined" @change="change"
        :disabled="props.disabled" :options="displayOptions" />
</template>

<script setup>
import { getProductListAPI, getProductOptions } from '@/api/productManage/product.js';
import { ref, watch, watchEffect } from 'vue';

const productId = defineModel();
const props = defineProps({
    multiple: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
    companyId: { type: String, default: "" },
    disabledProductIds: { type: Array, default: () => [] },
    showId: { type: Boolean, default: false },
    productKind: { type: [Number, String], default: undefined },
});

watchEffect(() => {

    if (props.multiple && productId.value === "") {
        productId.value = [];
    }
});

const emit = defineEmits(["change", 'success']);

let sourceProductList = [];
const displayOptions = ref([]);

function toOptions(list) {
    return list.map(item => ({
        value: item.productId,
        label: props.showId ? `${item.productId} : ${item.productName}` : item.productName,
        disabled: props.disabledProductIds.includes(item.productId),
    }));
}

const change = (value) => {
    const product = sourceProductList.find(item => item.productId === value);
    emit("change", value, product, sourceProductList);
};

async function getProductList() {
    const result = props.productKind
        ? await getProductOptions({ productKind: Number(props.productKind), companyId: props.companyId })
        : await getProductListAPI(props.companyId);
    if (result.code == 0 && result.data && Array.isArray(result.data)) {
        sourceProductList = result.data;
        displayOptions.value = toOptions(result.data);
        emit("success", result.data);
    }
}


watch(() => props.companyId, (newval, oldval) => {
    if (oldval) productId.value = "";
    getProductList();
});

getProductList();
</script>

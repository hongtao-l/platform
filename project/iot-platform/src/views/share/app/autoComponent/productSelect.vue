<template>
    <a-select v-model:value="productId" allow-clear show-search :option-filter-prop="['label', 'value']"
        placeholder="可输入产品名称或产品Id查询" :disabled="disabled" :multiple="multiple" @change="change"
        :options="displayOptions" style="width: 100%">
        <template #optionRender="{ option }">
            <div class="flex items-center justify-between w-full">
                <span>{{ option.label }}</span>
                <a-tag v-if="isConfigured(option)" color="warning" class="ml-8">已配置</a-tag>
                <a-tag v-else color="default" class="ml-8">未配置</a-tag>
            </div>
        </template>
    </a-select>
</template>

<script setup>
import { getAutoShareProductList } from '@/api/share/autoShare.js'

import { ref, shallowRef, watch, watchEffect } from 'vue';

const productId = defineModel();
const { multiple, disabled, companyId } = defineProps({
    multiple: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
    companyId: { type: [String, Number], default: "" }
});

watchEffect(() => {
    if (multiple && productId.value === "") {
        productId.value = [];
    }
});

const emit = defineEmits(["change", 'success']);

const sourceProductList = shallowRef([]);
const displayOptions = ref([]);

function toOptions(list) {
    return list.map(item => ({
        value: item.productId,
        label: item.productName,
        isConfigurable: !!item.isConfigurable,
        disabled: disabled ? false : !item.isConfigurable,
    }));
}

// antdv-next 的 optionRender 中自定义字段挂在 option.data 上（部分版本也可能平铺在 option 上），两者兼容读取
function isConfigured(option) {
    const isConfigurable = option?.data?.isConfigurable ?? option?.isConfigurable;
    return !isConfigurable;
}

const change = (value) => {
    const product = sourceProductList.value.find(item => item.productId === value);
    emit("change", value, product, sourceProductList.value);
};

async function getProductList() {
    const result = await getAutoShareProductList(companyId);
    if (result.code == 0 && result.data && Array.isArray(result.data)) {
        sourceProductList.value = result.data;
        displayOptions.value = toOptions(result.data);
        emit("success", result.data);
    }
}

watch(() => companyId, (newval, oldval) => {
    if (oldval && oldval !== newval && !disabled) productId.value = "";
    getProductList();
}, { immediate: true });

watch(() => disabled, () => {
    displayOptions.value = toOptions(sourceProductList.value);
});
</script>

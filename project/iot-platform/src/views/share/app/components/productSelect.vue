<template>
  <div class="flex items-center">
    <!-- 宽度用内联 style：a-select 通过 Fragment 渲染，class 宽度会被 antd 内部样式覆盖，导致下拉宽度随选中 label 变化 -->
    <a-select style="width: 110px; min-width: 100px" v-model:value="productType" :options="productTypeList"
      @change="productId = ''" />
    <a-select
      :loading="loading"
      style="width: 200px"
      v-if="productType === '1'"
      v-model:value="productId"
      show-search
      allow-clear
      :option-filter-prop="['label', 'value']"
      :options="displayOptions"
      placeholder="可输入产品名称或产品Id查询"
    />
    <a-input style="width: 200px" placeholder="请输入产品Id" v-else v-model:value="productId" />
  </div>
</template>

<script setup>
import { getFromCompanyProductList } from "@/api/share/again.js";
import { ref, watch } from "vue";

const loading = ref(true);
const productId = defineModel();
const props = defineProps({
  disabled: { type: Boolean, default: false },
  type: { type: String, default: "1" },
  productTypeList: { type: Array, default: () => [{ value: "1", label: "产品名称" }, { value: "2", label: "产品Id" }] },
  // 平台代企业操作：按所选企业取产品（与企业账号登录同口径）；为空则用登录企业
  companyId: { type: String, default: "" },
});
const productType = ref("1");

const displayOptions = ref([]);

function toOptions(list) {
  return list.map((item) => ({ value: item.productId, label: item.productName }));
}

async function getProductList() {
  loading.value = true;
  try {
    const result = await getFromCompanyProductList(props.type, props.companyId);
    if (result.code === 0 && result.data?.productList && Array.isArray(result.data.productList)) {
      displayOptions.value = toOptions(result.data.productList);
    }
  } catch (e) {
    console.error("获取产品列表失败:", e);
  } finally {
    loading.value = false;
  }
}

watch(() => props.companyId, () => {
  productId.value = '';
  displayOptions.value = [];
  getProductList();
});

getProductList();
</script>

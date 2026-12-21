<template>
  <div>
    <a-form :model="form" layout="inline" class="mb-16">
      <a-form-item>
        <a-space-compact>
          <a-select v-model:value="form.orderNoType" style="width: 120px"
            :options="[
              { label: '交易单号', value: 'serialNumber' },
              { label: '渠道流水号', value: 'outTradeNo' },
            ]" />
          <a-input v-model:value="form.orderNo" placeholder="请输入交易单号或渠道流水号" style="width: 260px" allow-clear />
        </a-space-compact>
      </a-form-item>
      <a-form-item>
        <a-cascader @change="handleTypeChange" v-model:value="form.typeValueList" :options="typeList" change-on-select
          style="width: 240px" allow-clear placeholder="请选择类型"
          :field-names="{ label: 'key', value: 'value', children: 'subList' }" />
      </a-form-item>
      <a-form-item>
        <a-range-picker v-model:value="form.tradeTime" :placeholder="['交易开始日期', '交易结束日期']"
          format="YYYY-MM-DD" />
      </a-form-item>
      <a-form-item>
        <a-button type="primary" @click="search">
          <template #icon><SearchOutlined /></template>查询
        </a-button>
        <a-button @click="reset" class="ml-8">
          <template #icon><ReloadOutlined /></template>重置
        </a-button>
      </a-form-item>
    </a-form>
    <div class="flex justify-end mb-20">
      <a-button @click="download">
        <template #icon><DownloadOutlined /></template>
      </a-button>
    </div>
  </div>
</template>
<script setup>
import { ref } from "vue";
import { SearchOutlined, ReloadOutlined, DownloadOutlined } from "@antdv-next/icons";
import { tradeTypeList } from "@/api/fund/index";


const emit = defineEmits(["search", "reset", 'download']);

const form = defineModel({
  default: () => ({
    orderNoType: "serialNumber",
    orderNo: "",
    type: "",
    tradeType: "",
    tradeSubType: "",
    tradeTime: [],
    typeValueList: [],
  }),
});
const props = defineProps(["typeList"]);
function search() {
  emit("search", form.value);
}

function download() {
  emit("download");
}

function reset() {
  form.value = {
    orderNoType: "serialNumber",
    orderNo: "",
    type: "",
    tradeType: "",
    tradeSubType: "",
    tradeTime: [],
    typeValueList: [],
  };
  emit("reset");
}

function handleTypeChange(value) {
  console.log(value);
}
</script>

<style scoped></style>

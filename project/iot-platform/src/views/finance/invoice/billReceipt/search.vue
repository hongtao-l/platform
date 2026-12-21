<script setup>
import { ref, reactive } from "vue";
import { SearchOutlined, ReloadOutlined } from "@antdv-next/icons";
import companySelect from "@/components/searchSelect/companySelect.vue";
import { getEndTimeStamp } from "@/utils/index";
import { useRoute } from "vue-router";
// 定义emit
const emit = defineEmits(["search", "reset"]);
const route = useRoute()
// 表单数据
const form = reactive({
  serialNumber: route.query.serialNumber ? route.query.serialNumber : "", // 提现编号
  companyId: "", // 企业ID
  status: null, // 状态
  timeRange: [], // 时间范围
});

// 状态选项
// 0待生效、1已生效、2已作废
const statusOptions = [
  { label: "待生效", value: "0" },
  { label: "已生效", value: "2" },
  { label: "已作废", value: "1" },
];

// 表单ref
const formRef = ref();

// 搜索处理
const handleSearch = () => {
  const params = { ...form };
  // 过滤空值
  Object.keys(params).forEach((key) => {
    if (
      params[key] === "" ||
      params[key] === null ||
      params[key] === undefined
    ) {
      delete params[key];
    }
  });
  if (params.timeRange && params.timeRange.length > 0) {
    const start = params.timeRange[0]?.unix?.()
    const end = params.timeRange[1]?.unix?.()
    params.invoiceStartTime = start;
    params.invoiceEndTime = getEndTimeStamp(end);
  }
  delete params.timeRange;
  params.status = Number(params.status == null ? -1 : params.status);
  emit("search", params);
};
handleSearch();
// 重置处理
const handleReset = () => {
  formRef.value?.resetFields();
  form.serialNumber = "";
  form.companyId = "";
  form.status = null;
  form.timeRange = [];
  emit("reset");
};
</script>

<template>
  <a-form ref="formRef" :model="form" layout="inline" class="mt-16 mb-16" @submit.prevent>
    <a-form-item name="serialNumber">
      <a-input v-model:value="form.serialNumber" placeholder="请输入提现编号" allow-clear style="width: 200px" />
    </a-form-item>

    <a-form-item name="companyId">
      <companySelect v-model="form.companyId" placeholder="请选择企业" />
    </a-form-item>

    <a-form-item name="status">
      <a-select v-model:value="form.status" :options="statusOptions" placeholder="请选择状态" allow-clear style="width: 150px" />
    </a-form-item>

    <a-form-item name="timeRange">
      <a-range-picker :placeholder="['开票开始时间', '开票结束时间']" v-model:value="form.timeRange" separator="至" format="YYYY-MM-DD"
        style="width: 300px; margin-left: 8px" />
    </a-form-item>

    <a-form-item>
      <a-space size="small">
        <a-button type="primary" @click="handleSearch">
          <template #icon><SearchOutlined /></template>查询
        </a-button>
        <a-button @click="handleReset">
          <template #icon><ReloadOutlined /></template>重置
        </a-button>
      </a-space>
    </a-form-item>
  </a-form>
</template>

<style scoped lang="scss"></style>

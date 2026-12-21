<script setup>
import { ref } from "vue";
import { SearchOutlined, ReloadOutlined } from "@antdv-next/icons";
import companySelect from "@/components/searchSelect/companySelect.vue";
import { getEndTimeStamp } from "@/utils/index";
// 定义emit
const emit = defineEmits(["search", "reset"]);

// 表单数据
const form = defineModel({
  default: () => ({
    serialNumber: "", // 申请编号
    companyId: "", // 企业ID
    companyName: "", // 企业名称
    status: null, // 状态
    timeType: "applyTime", // 时间类型：applyTime-申请时间，invoiceTime-开票时间
    timeRange: [], // 时间范围
  })
});

// 状态选项
const statusOptions = [
  { label: "待审核", value: 0 },
  { label: "审核未通过", value: 1 },
  { label: "开票中", value: 2 },
  { label: "已开票", value: 3 },
];

// 时间类型选项
const timeTypeOptions = [
  { label: "申请时间", value: "applyTime" },
  { label: "开票时间", value: "invoiceTime" },
];

// 表单ref
const formRef = ref();

// 搜索处理
const handleSearch = () => {
  const params = {
    serialNumber: form.value.serialNumber,
    companyId: form.value.companyId,
    status: Number(form.value.status == null ? -1 : form.value.status)
  };
  // 处理时间
  if (form.value.timeRange && form.value.timeRange.length === 2) {
    const start = form.value.timeRange[0]?.unix?.()
    const end = form.value.timeRange[1]?.unix?.()
    if (form.value.timeType === "applyTime") {
      params.createdStartTime = start;
      params.createdEndTime = getEndTimeStamp(end);
    } else if (form.value.timeType === "invoiceTime") {
      // 参数名须与后端 GetFapiaoRecordListReq 一致（invoiceStartTime/invoiceEndTime），
      // 写成 invoiceTimeStart/invoiceTimeEnd 会被 go-zero 静默忽略，导致「开票时间」筛选不生效
      params.invoiceStartTime = start;
      params.invoiceEndTime = getEndTimeStamp(end);
    }
  }

  emit("search", params);
};

// 重置处理
const handleReset = () => {
  formRef.value?.resetFields();
  form.value = {
    serialNumber: "",
    companyId: "",
    companyName: "",
    status: null,
    timeType: "applyTime",
    timeRange: [],
  };
  emit("reset");
};
</script>

<template>
  <a-form ref="formRef" :model="form" layout="inline" class="flex-wrap mt-16 mb-16" @submit.prevent>
    <a-form-item name="serialNumber">
      <a-input
        v-model:value="form.serialNumber"
        placeholder="请输入申请编号"
        allow-clear
        style="width: 200px"
      />
    </a-form-item>

    <a-form-item name="companyId">
      <companySelect
        v-model="form.companyId"
        placeholder="请选择企业"
      />
    </a-form-item>

    <a-form-item name="status">
      <a-select
        v-model:value="form.status"
        placeholder="请选择状态"
        allow-clear
        style="width: 150px"
        :options="statusOptions"
      />
    </a-form-item>

    <a-form-item name="timeRange">
      <div class="flex">
        <a-select v-model:value="form.timeType" style="width: 120px" :options="timeTypeOptions" />
        <a-range-picker
          v-model:value="form.timeRange"
          :placeholder="['开始日期', '结束日期']"
          style="width: 300px; margin-left: 8px"
        />
      </div>
    </a-form-item>

    <a-form-item>
      <a-space size="small">
        <a-button type="primary" @click="handleSearch"><template #icon><SearchOutlined /></template>查询</a-button>
        <a-button @click="handleReset"><template #icon><ReloadOutlined /></template>重置</a-button>
      </a-space>
    </a-form-item>
  </a-form>
</template>

<style scoped lang="scss"></style>

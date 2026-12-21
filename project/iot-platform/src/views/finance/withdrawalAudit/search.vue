<template>
  <a-form :model="form" layout="inline" class="flex-wrap mb-16" @submit.prevent>
    <a-form-item>
      <companySelect v-model="form.companyId" />
    </a-form-item>
    <a-form-item>
      <a-input v-model:value="form.serialNumber" placeholder="提现编号" allow-clear />
    </a-form-item>
    <a-form-item>
      <a-select v-model:value="form.status" placeholder="状态" style="width: 200px;"
        :options="statusOptions" allow-clear />
    </a-form-item>
    <a-form-item>
      <div class="flex">
        <a-select v-model:value="form.date_type" style="width: 100px;" :options="dateTypeOptions" />
        <a-range-picker v-model:value="form.date" :placeholder="['开始日期', '结束日期']" style="width: 220px;" />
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

<script setup>
import { SearchOutlined, ReloadOutlined } from "@antdv-next/icons";
import companySelect from "@/components/searchSelect/companySelect.vue";
import { getEndTimeStamp } from "@/utils/index";
const emit = defineEmits(["search", "reset"]);
const form = defineModel({
  default: () => ({
    companyId: null,
    serialNumber: '',
    date_type: "submit_time",
    date: [],
    status: null,
  })
});

const statusOptions = [
  { label: "待审核", value: "0" },
  { label: "审核拒绝", value: "1" },
  { label: "待打款", value: "2" },
  { label: "已打款", value: "3" },
];

const dateTypeOptions = [
  { label: "提交时间", value: "submit_time" },
  { label: "审核时间", value: "audit_time" },
  { label: "打款时间", value: "pay_time" },
];

const handleSearch = () => {
  const params = {
    companyId: form.value.companyId,
    serialNumber: form.value.serialNumber || undefined,
    status: form.value.status == null ? -1 : form.value.status,
  };
  const date = form.value.date
  if (Array.isArray(date) && date.length === 2) {
    const start = date[0]?.unix?.()
    const end = date[1]?.unix?.()
    if (form.value.date_type === "submit_time") {
      params.createdStartTime = start;
      params.createdEndTime = getEndTimeStamp(end);
    } else if (form.value.date_type === "audit_time") {
      params.auditStartTime = start;
      params.auditEndTime = getEndTimeStamp(end);
    } else if (form.value.date_type === "pay_time") {
      params.payStartTime = start;
      params.payEndTime = getEndTimeStamp(end);
    }
  }

  emit("search", params);
};

const handleReset = () => {
  form.value = {
    companyId: null,
    serialNumber: '',
    date_type: "submit_time",
    date: [],
    status: null,
  };
  emit("reset");
};
</script>

<style scoped lang="scss"></style>

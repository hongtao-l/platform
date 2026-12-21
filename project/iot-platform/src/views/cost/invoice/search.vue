<template>
  <a-form :model="form" layout="inline">
    <a-form-item>
      <a-input
        v-model:value="form.serialNumber"
        placeholder="请输入申请编号"
        style="width: 200px"
        allow-clear
      />
    </a-form-item>
    <a-form-item>
      <a-input
        v-model:value="form.orderID"
        placeholder="请输入订单号"
        style="width: 200px"
        allow-clear
      />
    </a-form-item>
    <a-form-item>
      <a-range-picker
        v-model:value="form.applyTime"
        :placeholder="['开始时间', '结束时间']"
        format="YYYY-MM-DD"
        style="width: 240px"
      />
    </a-form-item>

    <a-form-item>
      <a-select
        v-model:value="form.status"
        placeholder="请选择开票状态"
        style="width: 200px"
        :options="statusOptions"
      />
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
</template>

<script setup>
import { ref, nextTick } from "vue";
import { SearchOutlined, ReloadOutlined } from "@antdv-next/icons";
import { getEndTimeStamp } from "@/utils";
import { useRouter } from "vue-router";
const router = useRouter();
const emit = defineEmits(["search"]);

const form = defineModel({
  default: () => ({
    serialNumber: "",
    orderID: "",
    applyTime: [],
    status: -1,
  })
})


if (router.currentRoute.value.query.status) {
  form.value.status = Number(router.currentRoute.value.query.status);
}

// 开票状态选项
const statusOptions = ref([
  { label: "全部", value: -1 },
  { label: "待审核", value: 0 },
  { label: "审核未通过", value: 1 },
  { label: "开票中", value: 2 },
  { label: "已开票", value: 3 },
]);

function search() {
  let params = { ...form.value };
  if (params.applyTime && params.applyTime.length === 2) {
    // a-range-picker 绑 dayjs；.unix() 得秒时间戳（与原 value-format="X" 等价）
    params.createdStartTime = params.applyTime[0].unix();
    params.createdEndTime = getEndTimeStamp(params.applyTime[1].unix());
  }
  delete params.applyTime;
  emit("search", params);
}
async function reset() {
  form.value = {
    serialNumber: "",
    orderID: "",
    applyTime: [],
    status: -1,
  };
  await nextTick();
  search();
}
</script>

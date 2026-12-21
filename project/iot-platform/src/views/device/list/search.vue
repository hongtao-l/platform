<template>
  <a-form :model="form" ref="formRef" layout="inline">
    <a-form-item name="idValue">
      <a-space-compact>
        <a-select v-model:value="form.idType" style="width: 100px" :options="idTypeOptions" />
        <a-input
          v-model:value="form.idValue"
          style="width: 200px"
          placeholder="License、设备DID"
        ></a-input>
      </a-space-compact>
    </a-form-item>
    <a-form-item name="productId">
      <productSelect v-model="form.productId" :product-kind="2" />
    </a-form-item>
    <a-form-item name="isUserBind">
      <a-select v-model:value="form.isUserBind" placeholder="请选择绑定状态" style="width: 200px" allow-clear :options="userBindOptions" />
    </a-form-item>
    <a-form-item name="belongType">
      <a-select v-model:value="form.belongType" placeholder="请选择设备来源" style="width: 200px" allow-clear :options="belongTypeOptions" />
    </a-form-item>
    <a-form-item name="companyId" v-if="appStore.isPlatform">
      <companySelect class="w-200" v-model="form.companyId" />
    </a-form-item>
    <a-form-item name="firmwareVersion">
      <a-input
        v-model:value="form.firmwareVersion"
        placeholder="请输入固件版本号"
        class="w-240 mr-24"
        allow-clear
      />
    </a-form-item>
    <a-form-item name="bindUserValue">
      <a-space-compact>
        <a-select v-model:value="form.bindUserType" style="width: 110px" :options="bindUserTypeOptions" />
        <a-input
          v-model:value="form.bindUserValue"
          style="width: 200px"
          placeholder="请输入完整手机号/邮箱"
          allow-clear
        />
      </a-space-compact>
    </a-form-item>
    <a-form-item>
      <a-button type="primary" @click="search">
        <template #icon><SearchOutlined /></template>
        搜索
      </a-button>
      <a-button class="ml-12" @click="reset">
        <template #icon><ReloadOutlined /></template>
        重置
      </a-button>
      <a-button v-hasPermi="'device:list:export'" class="ml-12" color="green" variant="solid" :loading="exportLoading" @click="exportExcel">
        <template #icon><DownloadOutlined /></template>
        导出
      </a-button>
    </a-form-item>
  </a-form>
</template>
<script setup>
import { ref } from "vue";
import { SearchOutlined, ReloadOutlined, DownloadOutlined } from "@antdv-next/icons";
import { exportMyDeviceList } from "@/api/device/myDevice";
import productSelect from "@/components/searchSelect/productSelect.vue";
import companySelect from "@/components/searchSelect/companySelect.vue";
import { App } from "antdv-next";
import { saveAs } from "@/utils/download.js";
import { useAppStore } from "@/stores/app.js";
const appStore = useAppStore();
const { message } = App.useApp()
const formRef = ref(null);
const exportLoading = ref(false);
const emit = defineEmits(["search"]);
const form = defineModel();
const idTypeOptions = [
  { label: "License", value: "1" },
  { label: "设备DID", value: "2" },
]
const bindUserTypeOptions = [
  { label: "手机号", value: "phone" },
  { label: "邮箱", value: "email" },
]
const userBindOptions = [
  { label: "已绑定", value: 1 },
  { label: "未绑定", value: 2 },
]
const belongTypeOptions = [
  { label: "全部", value: 0 },
  { label: "自有设备", value: 1 },
  { label: "转入设备", value: 2 },
]
const search = () => {
  const params = getParams();
  emit("search", params);
};
function getParams() {
  const params = JSON.parse(JSON.stringify(form.value));

  // 去掉固件版本号前后空格
  if (params.firmwareVersion) {
    params.firmwareVersion = params.firmwareVersion.trim();
  }

  // 处理 License 或 DID
  if (params.idType === "1") {
    params.license = params.idValue;
  } else {
    params.did = params.idValue;
  }


  delete params.idValue;
  delete params.idType;

  // 处理绑定用户：下拉选中项决定写入邮箱还是手机号
  if (params.bindUserValue) {
    if (params.bindUserType === "email") {
      params.userEmail = params.bindUserValue;
    } else {
      params.userPhone = params.bindUserValue;
    }
  }
  delete params.bindUserValue;
  delete params.bindUserType;

  return params;
}
const reset = () => {
  formRef.value.resetFields();
  emit("search", {});
};
const exportExcel = async () => {
  const params = getParams();
  if (appStore.companyId && appStore.companyId !== "0") {
    params.companyId = appStore.companyId;
  }
  exportLoading.value = true;
  try {
    const result = await exportMyDeviceList({ ...params, bindType: 1 });
    if (result instanceof Blob) {
      const today = new Date().toISOString().slice(0, 10);
      saveAs(result, `设备列表-${today}.csv`);
    }
  } catch (e) {
    message.error("设备导出失败");
  } finally {
    exportLoading.value = false;
  }
};
defineExpose({
  search,
});
</script>

<style lang="scss" scoped></style>

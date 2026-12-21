<template>
  <a-card>
    <a-form :model="form" ref="formRef" layout="inline">
      <a-form-item name="appName">
        <a-input v-model:value="form.appName" style="width: 200px;" placeholder="请输入应用名称" allow-clear />
      </a-form-item>
      <a-form-item name="appId">
        <a-input v-model:value="form.appId" style="width: 200px;" placeholder="请输入 AppID" allow-clear />
      </a-form-item>
      <a-form-item name="packageName">
        <a-input v-model:value="form.packageName" style="width: 200px;" placeholder="请输入应用包名" allow-clear />
      </a-form-item>
      <a-form-item v-if="app.isPlatform" name="companyId">
        <CompanySelect v-model="form.companyId" @change="handleEnterpriseChange" />
      </a-form-item>
      <a-form-item>
        <a-space size="small">
          <a-button type="primary" @click="search"><template #icon><SearchOutlined /></template>搜索</a-button>
          <a-button @click="reset"><template #icon><ReloadOutlined /></template>重置</a-button>
        </a-space>
      </a-form-item>
    </a-form>
  </a-card>
</template>
<script setup>
import { ref } from 'vue'
import { SearchOutlined, ReloadOutlined } from '@antdv-next/icons'
import CompanySelect from '@/components/searchSelect/companySelect.vue'
import { useAppStore } from '@/stores/app.js'
const app = useAppStore()

const emit = defineEmits(["search"]);
const form = defineModel({
  default: () => ({
    appName: "",
    packageName: "",
    companyId: undefined,
    appId: "",
  })
})

const search = () => {
  const searchData = {
    companyId: app.isPlatform ? form.value.companyId : app.companyId
  }

  // 输入框类条件：左右去空格后再下发（后端同样会 trim 一次）
  const appName = (form.value.appName || '').trim()
  const packageName = (form.value.packageName || '').trim()
  const appId = (form.value.appId || '').trim()
  if (appName) searchData.appName = appName
  if (packageName) searchData.packageName = packageName
  if (appId) searchData.appId = appId
  emit("search", searchData)
}
const reset = () => {
  form.value.appName = "";
  form.value.packageName = "";
  form.value.appId = "";
  if (app.isCompany) {
    form.value.companyId = app.companyId;
  } else {
    form.value.companyId = undefined
  }
  search();
}

const handleEnterpriseChange = () => {
  // 企业选择变化时可以执行其他操作
}

</script>

<style lang="scss" scoped></style>

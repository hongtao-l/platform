<template>
  <a-card hoverable>
    <a-form :model="form" ref="formRef" layout="inline" class="mb-16">
      <a-form-item name="name">
        <a-input v-model:value="form.name" placeholder="请输入企业名称/别名" :maxlength="20" allow-clear style="width: 240px" />
      </a-form-item>
      <a-form-item name="companyId">
        <a-input v-model:value="form.companyId" placeholder="请输入企业ID" :maxlength="20" allow-clear style="width: 150px" />
      </a-form-item>
      <a-form-item name="registerPhone">
        <a-input v-model:value="form.registerPhone" placeholder="请输入注册手机号" :maxlength="20" allow-clear style="width: 150px" />
      </a-form-item>
      <a-form-item name="contactPerson">
        <a-input v-model:value="form.contactPerson" placeholder="请输入联系人" :maxlength="20" allow-clear style="width: 150px" />
      </a-form-item>
      <a-form-item name="companyCode">
        <a-input v-model:value="form.companyCode" placeholder="请输入唯一识别码" :maxlength="20" allow-clear style="width: 150px" />
      </a-form-item>
      <a-form-item name="status">
        <a-select v-model:value="form.status" placeholder="请选择认证状态" allow-clear style="width: 150px" :options="[
          { value: 1, label: '待审核' },
          { value: 2, label: '已认证' },
          { value: 3, label: '已拒绝' },
        ]" />
      </a-form-item>
      <a-form-item name="entryType">
        <a-select v-model:value="form.entryType" placeholder="请选择入驻类型" allow-clear style="width: 150px" :options="[
          { value: 1, label: '常规企业' },
          { value: 2, label: '测试企业' },
        ]" />
      </a-form-item>
      <a-form-item name="registerDateRange">
        <a-range-picker v-model:value="form.registerDateRange" :placeholder="['注册时间', '注册时间']" style="width: 240px" />
      </a-form-item>
      <a-form-item>
        <a-space size="small">
          <a-button type="primary" @click="search">
            <template #icon><SearchOutlined /></template>搜索
          </a-button>
          <a-button @click="reset">
            <template #icon><ReloadOutlined /></template>重置
          </a-button>
        </a-space>
      </a-form-item>
    </a-form>
  </a-card>
</template>
<script setup>
import dayjs from 'dayjs'
import { SearchOutlined, ReloadOutlined } from '@antdv-next/icons'
const emit = defineEmits(["search"])
const formRef = ref(null)
const form = defineModel({
  default: () => ({
    name: '',
    registerPhone: '',
    contactPerson: '',
    companyId: '',
    companyCode: '',
    status: undefined,
    entryType: undefined,
    registerDateRange: [],
  })
})
const search = () => {
  const params = {
    ...form.value
  }

  // 处理时间范围参数（a-range-picker 返回 [dayjs, dayjs]，转回秒级时间戳提交，与原 value-format="X" 保持一致）
  if (params.registerDateRange && params.registerDateRange.length === 2) {
    params.startTime = Math.floor(dayjs(params.registerDateRange[0]).valueOf() / 1000)
    params.endTime = Math.floor(dayjs(params.registerDateRange[1]).valueOf() / 1000)
  }
  delete params.registerDateRange

  // 字符串去首尾空格 + 过滤空值参数
  Object.keys(params).forEach(key => {
    if (typeof params[key] === 'string') {
      params[key] = params[key].trim()
    }
    if (params[key] === '' || params[key] === null || params[key] === undefined) {
      delete params[key]
    }
  })

  emit("search", params)
}
const reset = () => {
  formRef.value.resetFields();
  search()
}
</script>

<style lang="scss" scoped></style>

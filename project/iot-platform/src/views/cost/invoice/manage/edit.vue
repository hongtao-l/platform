<template>
  <a-modal v-model:open="show" title="修改发票抬头" :width="640" :mask="{ closable: false }" destroy-on-hidden>
    <a-form :model="form" layout="vertical" :rules="rules" ref="formRef" class="mt-16">
      <a-form-item label="开具类型">
        <span>企业</span>
      </a-form-item>
      <a-form-item label="发票抬头" name="title" required>
        <a-input v-model:value="form.title" placeholder="请输入" />
      </a-form-item>
      <a-form-item label="默认发票类型" name="proofType" required>
        <a-radio-group v-model:value="form.proofType"
          :options="[
            { label: '增值税普通发票', value: 2 },
            { label: '增值税专用发票', value: 1 },
          ]" />
      </a-form-item>
      <a-form-item label="纳税人识别号" name="code" required>
        <a-input v-model:value="form.code" placeholder="请填写您的纳税人识别号" />
      </a-form-item>
      <a-form-item label="开户银行名称" name="bankTitle">
        <a-input
          v-model:value="form.bankTitle"
          placeholder="请填写开户许可证上的开户银行"
        />
      </a-form-item>
      <a-form-item label="开户银行账号" name="bankAccount">
        <a-input
          v-model:value="form.bankAccount"
          placeholder="请输入开户许可证上的银行账号"
        />
      </a-form-item>
      <a-form-item label="注册地址" name="address">
        <a-input
          v-model:value="form.address"
          placeholder="请填写营业执照上的注册地址"
        />
      </a-form-item>
      <a-form-item label="注册固定电话" name="phone">
        <a-input v-model:value="form.phone" placeholder="请填写公司有效的联系电话" />
      </a-form-item>
    </a-form>
    <template #footer>
      <a-button @click="show = false">
        <template #icon><CloseOutlined /></template>取消
      </a-button>
      <a-button type="primary" :loading="submitting" @click="handleSave">
        <template #icon><CheckOutlined /></template>确定
      </a-button>
    </template>
  </a-modal>
</template>

<script setup>
import { ref, watch } from "vue";
import { App } from "antdv-next";
import { CloseOutlined, CheckOutlined } from "@antdv-next/icons";
import { addFapiaoHeader, updateFapiaoHeader } from "@/api/fund/index.js";

const { message } = App.useApp()
const show = defineModel("show");
const formRef = ref();
const submitting = ref(false);

// 接收传入的发票数据
const props = defineProps({
  fapiao: {
    type: Object,
    default: () => ({
      title: "",
      proofType: 0,
      code: "",
      bankTitle: "",
      bankAccount: "",
      address: "",
      phone: "",
    }),
  },
});
const form = ref({
  title: props.fapiao.title || "",
  proofType: props.fapiao.proofType || 2,
  code: props.fapiao.code || "",
  bankTitle: props.fapiao.bankTitle || "",
  bankAccount: props.fapiao.bankAccount || "",
  address: props.fapiao.address || "",
  phone: props.fapiao.phone || "",
});

// 监听fapiao变化，更新表单数据
watch(
  () => props.fapiao,
  (newFapiao) => {
    if (newFapiao) {
      form.value = {
        title: newFapiao.title || "",
        proofType: newFapiao.proofType || 2,
        code: newFapiao.code || "",
        bankTitle: newFapiao.bankTitle || "",
        bankAccount: newFapiao.bankAccount || "",
        address: newFapiao.address || "",
        phone: newFapiao.phone || "",
      };
    }
  },
  { immediate: true, deep: true }
);
const rules = {
  title: [{ required: true, message: "请输入发票抬头", trigger: "blur" }],
  proofType: [{ required: true, message: "请选择发票类型", trigger: "change" }],
  code: [{ required: true, message: "请输入纳税人识别号", trigger: "blur" }],
};

const emit = defineEmits(["success", "update:fapiao"]);

// 保存处理函数
const handleSave = async () => {
  try {
    await formRef.value.validate();
    submitting.value = true;

    const fapiaoData = { ...props.fapiao, ...form.value };

    let res;
    if (fapiaoData.id) {
      res = await updateFapiaoHeader(fapiaoData);
    } else {
      res = await addFapiaoHeader(fapiaoData);
    }

    if (res.code === 0) {
      message.success("保存成功");
      show.value = false;
      emit("success", fapiaoData);
      emit("update:fapiao", fapiaoData);
    }
  } catch (error) {
    console.error("保存失败:", error);
  } finally {
    submitting.value = false;
  }
};
</script>
<style scoped lang="scss"></style>

<template>
  <a-modal v-model:open="show" title="提现账户设置" :width="480" :mask="{ closable: false }" destroy-on-hidden>
    <a-form
      :model="form"
      :rules="rules"
      ref="formRef"
      layout="vertical"
      class="mt-16"
    >
      <a-form-item label="户名" name="accountTitle" required>
        <a-input
          v-model:value="form.accountTitle"
          placeholder="请输入银行账户户名"
        />
      </a-form-item>

      <a-form-item label="开户银行名称" name="bankTitle" required>
        <a-input v-model:value="form.bankTitle" placeholder="请输入开户银行名称" />
      </a-form-item>

      <a-form-item label="开户银行行号" name="bankCode" required>
        <a-input
          v-model:value="form.bankCode"
          placeholder="请输入开户银行行号"
          :maxlength="19"
        />
      </a-form-item>

      <a-form-item label="开户银行账号" name="bankAccount" required>
        <a-input v-model:value="form.bankAccount" placeholder="请输入银行账号" />
      </a-form-item>
    </a-form>
    <template #footer>
      <a-button @click="handleCancel">
        <template #icon><CloseOutlined /></template>取消
      </a-button>
      <a-button type="primary" @click="handleConfirm">
        <template #icon><CheckOutlined /></template>确定
      </a-button>
    </template>
  </a-modal>
</template>

<script setup>
import { ref, watch } from "vue";
import { CloseOutlined, CheckOutlined } from "@antdv-next/icons";
const emit = defineEmits(["update:show", "update:account"]);
const show = defineModel("show");
const formRef = ref();

// 接收传入的账户数据
const props = defineProps({
  account: {
    type: Object,
    default: () => ({
      accountTitle: "",
      bankAccount: "",
      bankCode: "",
      bankTitle: "",
    }),
  },
});

const form = ref({
  accountTitle: props.account.accountTitle || "",
  bankAccount: props.account.bankAccount || "",
  bankCode: props.account.bankCode || "",
  bankTitle: props.account.bankTitle || "",
});

// 监听props变化，更新表单数据
watch(
  () => props.account,
  (newAccount) => {
    if (newAccount) {
      form.value = {
        accountTitle: newAccount.accountTitle || "",
        bankAccount: newAccount.bankAccount || "",
        bankCode: newAccount.bankCode || "",
        bankTitle: newAccount.bankTitle || "",
      };
    }
  },
  { immediate: true, deep: true }
);

const rules = {
  accountTitle: [
    { required: true, message: "请输入户名", trigger: "blur" },
    { min: 2, max: 20, message: "户名长度在 2 到 20 个字符", trigger: "blur" },
  ],
  bankTitle: [
    { required: true, message: "请输入开户银行名称", trigger: "blur" },
  ],
  bankCode: [
    { required: true, message: "请输入开户银行行号", trigger: "blur" },
  ],
  bankAccount: [
    { required: true, message: "请输入银行账号", trigger: "blur" },
    {
      pattern: /^\d{10,20}$/,
      message: "请输入正确的银行账号",
      trigger: "blur",
    },
  ],
};

const handleCancel = () => {
  show.value = false;
  // 重置表单到原始值
  form.value = {
    accountTitle: props.account.accountTitle || "",
    bankAccount: props.account.bankAccount || "",
    bankCode: props.account.bankCode || "",
    bankTitle: props.account.bankTitle || "",
  };
  formRef.value?.resetFields();
};

const handleConfirm = async () => {
  try {
    await formRef.value.validate();
    // 这里可以调用API保存数据
    emit("update:account", form.value);
    show.value = false;
  } catch (error) {
    console.log("表单验证失败:", error);
  }
};

// 监听对话框关闭，重置表单
const handleClose = () => {
  form.value = {
    accountTitle: props.account.accountTitle || "",
    bankAccount: props.account.bankAccount || "",
    bankCode: props.account.bankCode || "",
    bankTitle: props.account.bankTitle || "",
  };
  formRef.value?.resetFields();
};
</script>

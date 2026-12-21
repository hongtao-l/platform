<template>
  <a-modal v-model:open="openSetting" title="设置余额报警" :width="480" :mask="{ closable: false }" destroy-on-hidden
    @cancel="close">
    <a-alert type="info" :closable="false" show-icon
      title="余额低于「提醒阈值」时，每天短信提醒一次（最多提醒3天）" />
    <a-form
      ref="formRef"
      :model="form"
      layout="vertical"
      class="mt-16"
      :rules="rules"
    >
      <a-form-item label="预警阈值" name="threshold">
        <a-input-number
          v-model:value="form.threshold"
          :min="1"
          :max="1000000"
          :step="1"
          :controls="false"
          style="width: 100%"
        />
      </a-form-item>
      <a-form-item label="提醒手机" name="phone">
        <a-input v-model:value="form.phone" placeholder="请输入提醒手机" />
      </a-form-item>
    </a-form>
    <template #footer>
      <a-button @click="close">
        <template #icon><CloseOutlined /></template>取消
      </a-button>
      <a-button type="primary" @click="submitForm">
        <template #icon><CheckOutlined /></template>确定
      </a-button>
    </template>
  </a-modal>
</template>

<script setup>
import { ref, watch } from "vue";
import { CloseOutlined, CheckOutlined } from "@antdv-next/icons";
const props = defineProps({
  threshold: {
    type: Number,
    default: 0,
  },
  phone: {
    type: String,
    default: "",
  },
});
const emit = defineEmits(["submit", "close"]);
const openSetting = defineModel("show");
const formRef = ref(null);

const form = ref({
  threshold: props.threshold,
  phone: props.phone,
});
const rules = ref({
  threshold: [{ required: true, message: "请输入预警阈值" }],
  phone: [
    { required: true, message: "请输入提醒手机" },
    {
      pattern: /^1\d{10}$/,
      message: "请输入正确的手机号格式",
      trigger: "blur",
    },
  ],
});

watch(
  () => openSetting.value,
  (val) => {
    if (val) {
      form.value = {
        threshold: props.threshold,
        phone: props.phone,
      };
      formRef.value?.clearValidate?.();
    }
  }
);

const submitForm = async () => {
  if (!formRef.value) return;
  try {
    await formRef.value.validate();
  } catch {
    return;
  }
  emit("submit", form.value);
  formRef.value?.clearValidate?.();
};
const close = () => {
  formRef.value?.clearValidate?.();
  emit("close");
};
</script>

<style scoped></style>

<script setup>
import { ref, watch } from "vue";
import { fapiaoRecordAudit } from "@/api/finance/index.js";
import { App } from "antdv-next";
import { CloseOutlined, CheckOutlined } from "@antdv-next/icons";

const { message } = App.useApp()

const show = defineModel("show");
const props = defineProps({
  row: {
    type: Object,
    default: () => ({}),
  },
});
const emit = defineEmits(["success"]);

const form = ref({
  status: "2",
  auditReason: "",
});
const formRef = ref();
const submitting = ref(false);

const rules = {
  auditReason: [
    { required: true, message: "请输入审核未通过原因", trigger: "blur" },
  ],
};

watch(show, (val) => {
  if (!val) {
    form.value = { status: "2", auditReason: "" };
    formRef.value?.clearValidate();
  }
});

const submit = async () => {
  try {
    await formRef.value.validate()
  } catch {
    return
  }
  submitting.value = true;
  try {
    const params = {
      serialNumber: props.row.serialNumber,
      status: Number(form.value.status),
      auditReason: form.value.auditReason,
    };
    const res = await fapiaoRecordAudit(params);
    if (res.code == 0) {
      message.success("成功");
      show.value = false;
      emit("success");
    }
  } finally {
    submitting.value = false;
  }
};
</script>

<template>
  <a-modal title="开票审核" v-model:open="show" :width="480">
    <a-form ref="formRef" :model="form" :rules="rules" layout="vertical">
      <a-form-item label="开票审核" name="status">
        <a-radio-group v-model:value="form.status">
          <a-radio value="2">通过</a-radio>
          <a-radio value="1">未通过</a-radio>
        </a-radio-group>
      </a-form-item>
      <a-form-item v-if="form.status == '2'">
        <a-alert type="info" show-icon :closable="false" title="审核通过后记得确认并上传开票凭证。" />
      </a-form-item>
      <a-form-item
        label="原因"
        name="auditReason"
        v-if="form.status === '1'"
        required
      >
        <a-textarea
          v-model:value="form.auditReason"
          placeholder="请认真填写审核未通过原因"
        />
      </a-form-item>
    </a-form>
    <template #footer>
      <a-button @click="show = false"><template #icon><CloseOutlined /></template>取消</a-button>
      <a-button type="primary" :loading="submitting" @click="submit"><template #icon><CheckOutlined /></template>确定</a-button>
    </template>
  </a-modal>
</template>

<style scoped></style>

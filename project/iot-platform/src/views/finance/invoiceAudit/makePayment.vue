<script setup>
import { ref } from "vue";
import { CloseOutlined, CheckOutlined } from "@antdv-next/icons";
import uploadImage from "@/components/upload/uploadImage.vue";
const show = defineModel("show");
const emit = defineEmits(["submit"]);
const form = ref({
  certificate: [],
});
const formRef = ref();
const uploadImageRef = ref();
const submit = async () => {
  try {
    await formRef.value.validate();
  } catch {
    return
  }
  const fileList = uploadImageRef.value.getFileListValue();
  emit("submit", fileList);
  show.value = false;
};
const rules = {
  certificate: {
    required: true,
    validator: (_, __) => {
      const fileList = uploadImageRef.value.getFileListValue();
      if (fileList && fileList.length > 0) {
        return Promise.resolve();
      } else {
        return Promise.reject(new Error("请上传凭证"));
      }
    },
    trigger: "change",
  },
};
</script>

<template>
  <a-modal v-model:open="show" title="确认开票" :width="560" :mask="{ closable: false }" destroy-on-hidden>
    <a-form :model="form" :rules="rules" ref="formRef" layout="vertical">
      <a-form-item label="开票凭证" name="certificate">
        <upload-image :limit="4" ref="uploadImageRef" />
      </a-form-item>
    </a-form>
    <template #footer>
      <a-button @click="show = false"><template #icon><CloseOutlined /></template>取消</a-button>
      <a-button type="primary" @click="submit"><template #icon><CheckOutlined /></template>提交</a-button>
    </template>
  </a-modal>
</template>

<style scoped></style>

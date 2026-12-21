<script setup>
import { ref, onMounted } from "vue";
import { UserOutlined, LockOutlined, SettingOutlined } from '@antdv-next/icons'

const emit = defineEmits(["submit"]);
defineProps({
  /** 品牌链接模式：隐藏「鹤梦云 + 用户协议 + 隐私政策」整行 */
  hideAgreement: { type: Boolean, default: false },
});
const formRef = ref();
const formData = ref({
  username: "",
  password: "",
  remember: false,
});
const viewPassword = ref(false); // 是否显示pwd
// 初始化时读取保存的账号

const rules = {
  username: [{ required: true, message: "请输入账户名" }],
  password: [{ required: true, message: "请输入密码" }],
};

defineExpose({
  validate: () => formRef.value.validate(),
  formData,
});
</script>

<template>
  <a-form ref="formRef" :model="formData" :rules="rules">
    <a-form-item name="username">
      <a-input v-model:value="formData.username" autocomplete="username" placeholder="账号" allow-clear>
        <template #prefix>
          <UserOutlined />
        </template>
      </a-input>
    </a-form-item>

    <a-form-item name="password">
      <a-input autocomplete="current-password" :type="viewPassword ? 'text' : 'password'" v-model:value="formData.password" placeholder="密码">
        <template #prefix>
          <LockOutlined />
        </template>
        <template #suffix>
          <div class="flex items-center justify-center flex-1" style="cursor: pointer;height: 100%;width: 100%;"
            @click="viewPassword = !viewPassword">
            <img src="../images/eyeClose.png" width="18" height="18" v-show="!viewPassword" />
            <img src="../images/eye.png" width="18" height="18" v-show="viewPassword"></img>
          </div>
        </template>
      </a-input>
    </a-form-item>
    <div v-if="!hideAgreement" class="mt-20 flex items-baseline">
      登录视为您已阅读并同意鹤梦云<a-button class="p-0" type="link">用户协议</a-button>和<a-button class="p-0" type="link">隐私政策</a-button>
    </div>

  </a-form>
</template>

<style scoped lang="scss">
:deep(.ant-form-item) {
  margin-bottom: 20px !important;
  position: relative;
}

:deep(.ant-input-affix-wrapper) {
  height: 46px !important;
  border-radius: 6px;


  .ant-input-prefix {
    margin-inline-end: 8px;

    .anticon {
      color: rgba(0, 0, 0, 0.45);
      font-size: 14px;
    }
  }
}


:deep(.ant-form-item-explain-error) {
  position: absolute;
  height: 17px !important;
  line-height: 17px !important;
  left: 0;
}

.form-actions {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  margin-top: 15px;
  height: 32px;
}

.btn {
  color: #2b7af3;
}
</style>

<script setup>
import { ref } from "vue";
import { getCode } from "../api/loginApi.js";
import { App } from 'antdv-next';
import { UserOutlined, LockOutlined, SafetyCertificateOutlined, SettingOutlined } from '@antdv-next/icons'

const { message } = App.useApp();
const emit = defineEmits(["submit"]);
defineProps({
  /** 品牌链接模式：隐藏「鹤梦云 + 用户协议 + 隐私政策」整行 */
  hideAgreement: { type: Boolean, default: false },
});

const formRef = ref();
const formData = ref({
  phone: "",
  code: "",
});
const rules = {
  phone: [
    { required: true, message: "请输入手机号码", trigger: "blur" },
    { pattern: /^1[3-9]\d{9}$/, message: "请输入正确手机号", trigger: "blur" },
  ],
  code: [{ required: true, message: "请输入验证码", trigger: "blur" }],
};

const countdown = ref(0);
const timer = ref(null);

// 发送验证码
const sendCode = async () => {
  try {
    await formRef.value.validateFields(["phone"]);

    let params = {
      phone: formData.value.phone,
      smsMessageType: "LOGIN",
    };

    let res = await getCode(params);
    if (res.code == 0) {
      message.success("验证码已发送，注意查收");
      countdown.value = 60;
      timer.value = setInterval(() => {
        countdown.value--;
        if (countdown.value <= 0) {
          clearInterval(timer.value);
        }
      }, 1000);
    }
  } catch (error) { }
};

defineExpose({
  validate: () => formRef.value.validate(),
  formData,
});
</script>

<template>
  <a-form ref="formRef" :model="formData" :rules="rules">
    <a-form-item name="phone">
      <a-input autocomplete="new-phone" v-model:value="formData.phone" maxlength="11" placeholder="请输入手机号" allow-clear>
        <template #prefix>
          <UserOutlined />
        </template>
      </a-input>
    </a-form-item>

    <a-form-item name="code">
      <a-space-compact style="width: 100%">
        <a-input autocomplete="new-code" v-model:value="formData.code" maxlength="4" placeholder="请输入验证码" allow-clear
          @input="formData.code = formData.code.replace(/[^\d]/g, '')">
          <template #prefix>
            <LockOutlined />
          </template>
        </a-input>
        <a-button :disabled="countdown > 0" @click="sendCode" class="sms-code-btn" style="height: 46px">
          <template #icon><SafetyCertificateOutlined /></template>{{ countdown > 0 ? `${countdown}s后重试` : "获取验证码" }}
        </a-button>
      </a-space-compact>
    </a-form-item>
    <div v-if="!hideAgreement" class="mt-20 flex items-baseline agree-line">
      登录视为您已阅读并同意鹤梦云
      <a-button type="link"> <template #icon><SettingOutlined /></template>用户协议</a-button>
      和
      <a-button type="link"><template #icon><SettingOutlined /></template>隐私政策</a-button>
    </div>
  </a-form>
</template>

<style scoped lang="scss">
:deep(.ant-form-item) {
  margin-bottom: 20px !important;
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
  top: calc(100% + 4px);
  height: 17px !important;
  line-height: 17px !important;
  left: 0;
}

.agree-line {
  .ant-btn-link {
    padding: 0 4px !important;
  }
}

.sms-code-btn {
  color: #67c23a !important;
  padding: 0 12px !important;
  font-size: 12px !important;
  white-space: nowrap !important;
  border-radius: 0 6px 6px 0 !important;
  background: #f6ffed !important;
  border: 1px solid #b7eb8f !important;
  border-left: none !important;

  &[disabled] {
    color: rgba(0, 0, 0, 0.25) !important;
    background: #fafafa !important;
    border-color: #d9d9d9 !important;
  }
}
</style>
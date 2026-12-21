<script setup>
import { ref, onUnmounted } from "vue";
import { getCode, resetAccountAPI } from "./api/loginApi.js";
import { useCountdown } from "@vueuse/core";
import { App } from 'antdv-next';
import { UserOutlined, LockOutlined, WarningOutlined, LoginOutlined, ReloadOutlined, SafetyCertificateOutlined } from '@antdv-next/icons'


const { message } = App.useApp();
const emit = defineEmits(["close"]);
const viewPassword = ref(false); // 是否显示pwd

// 使用 VueUse 的倒计时 - 60秒倒计时
const { remaining, start, stop, pause, resume } = useCountdown(60, {
  onComplete() {
    console.log('倒计时结束');
    isCounting.value = false;
  }
});

// 添加倒计时状态标识
const isCounting = ref(false);

const isLoading = ref(false);
const formRef = ref();
const formData = ref({
  phone: "",
  smsCode: "",
  newPassword: "",
});


const validatePass = (rule, value) => {
  const regex = /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d]{6,16}$/;
  if (!value) {
    return Promise.reject(new Error('密码不能为空'));
  } else if (!regex.test(value)) {
    return Promise.reject(new Error('密码需6-16位且包含字母和数字'));
  } else {
    return Promise.resolve();
  }
};

const rules = {
  phone: [
    { required: true, message: "请输入手机号码", trigger: "blur" },
    { pattern: /^1[3-9]\d{9}$/, message: "请输入正确手机号", trigger: "blur" },
  ],
  smsCode: [
    { required: true, message: "请输入验证码", trigger: "blur" },
    { min: 6, max: 6, message: "验证码为6位数字", trigger: "blur" }
  ],
  newPassword: [
    { required: true, message: "请输入密码" },
    { validator: validatePass, trigger: "blur" },
  ]
};

// 发送验证码
const sendCode = async () => {
  await formRef.value.validateFields(["phone"]);
  try {

    let params = {
      phone: formData.value.phone,
    };

    let res = await getCode(params);
    if (res.code == 0) {
      message.success("验证码已发送，注意查收");
      // 启动倒计时
      isCounting.value = true;
      start();
    }
  } catch (error) {
    console.log('发送验证码失败:', error);
  }
};

const handleBack = () => {
  emit("close");
};

// 组件卸载时清理倒计时
onUnmounted(() => {
  if (isCounting.value) {
    stop();
    isCounting.value = false;
  }
});

async function submit() {
  await formRef.value.validate();
  try {
    isLoading.value = true;

    // 准备 API 所需的参数格式
    const resetParams = {
      phone: formData.value.phone,
      smsCode: formData.value.smsCode,
      newPassword: formData.value.newPassword
    };

    let res = await resetAccountAPI(resetParams);

    if (res.code == 0) {
      message.success('重置成功')
      // 重置表单
      formRef.value.clearValidate();
      // 重置倒计时状态
      if (isCounting.value) {
        stop();
        isCounting.value = false;
      }
      handleBack();
    }
  } catch (error) {
    console.log('重置失败:', error);
  } finally {
    isLoading.value = false;
  }
}
</script>

<template>
  <div class="flex flex-col flex-1">
    <div class="title">忘记密码</div>

    <a-form ref="formRef" :model="formData" :rules="rules" :disabled="isLoading">
      <a-form-item name="phone">
        <a-input autocomplete="new-phone" v-model:value="formData.phone" maxlength="11" placeholder="请输入账号绑定的手机号+86"
          allow-clear :disabled="isLoading">
          <template #prefix>
            <UserOutlined />
          </template>
        </a-input>
      </a-form-item>

      <a-form-item name="smsCode">
        <a-space-compact style="width: 100%">
          <a-input v-model:value="formData.smsCode" maxlength="6" placeholder="请输入短信验证码" allow-clear
            @input="formData.smsCode = formData.smsCode.replace(/[^\d]/g, '')" :disabled="isLoading">
            <template #prefix>
              <LockOutlined />
            </template>
          </a-input>
          <a-button :disabled="isCounting || isLoading" @click="sendCode" class="sms-code-btn" style="height: 46px">
            <template #icon><SafetyCertificateOutlined /></template>{{ isCounting ? `${remaining}s后重试` : "获取验证码" }}
          </a-button>
        </a-space-compact>
      </a-form-item>


      <a-form-item name="newPassword">
        <a-input autocomplete="new-password" :type="viewPassword ? 'text' : 'password'"
          v-model:value="formData.newPassword" placeholder="请设置新密码" :disabled="isLoading">
          <template #prefix>
            <LockOutlined />
          </template>
          <template #suffix>
            <div class="flex items-center justify-center flex-1" style="cursor: pointer;height: 100%;width: 100%;"
              @click="viewPassword = !viewPassword">
              <img src="./images/eyeClose.png" width="18" height="18" v-show="!viewPassword" />
              <img src="./images/eye.png" width="18" height="18" v-show="viewPassword"></img>
            </div>

            <a-tooltip title="密码请输入数字字母字符至少两种">
              <WarningOutlined class="m-l-10" style="color: #C0C4CC;" />
            </a-tooltip>
          </template>
        </a-input>
      </a-form-item>
    </a-form>

    <a-button type="primary" class="login-btn" :loading="isLoading" @click="submit">
      <template #icon><ReloadOutlined /></template>重置密码
    </a-button>
    <div class="flex justify-center items-baseline mt-12">
      想起密码?点击前往
      <a-button class="btn" type="link" @click="handleBack"><template #icon><LoginOutlined /></template>登录</a-button>
    </div>
  </div>
</template>

<style scoped lang="scss">
.title {
  font-family: Alibaba PuHuiTi, Alibaba PuHuiTi;
  font-weight: bold;
  font-size: 36px;
  color: #303133;
  margin-bottom: 60px;
}

.login-btn {
  margin-top: 72px;
  width: 100%;
  height: 52px;
  border-radius: 6px;
  background-color: #2b7af3;
}

.btn {
  color: #2b7af3;
}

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

// 验证码按钮样式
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

:deep(.ant-form-item-explain-error) {
  position: absolute;
  top: calc(100% + 4px);
  height: 17px !important;
  line-height: 17px !important;
  left: 0;
}

// 底部"登录"链接按钮 padding
.btn {
  color: #2b7af3;
  padding: 0 4px !important;
}
</style>

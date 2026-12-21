<script setup>
import { LoginOutlined, PlusOutlined, QuestionCircleOutlined } from '@antdv-next/icons'

import { ref } from "vue";
import { useRouter } from "vue-router";
import { login } from "./api/loginApi.js";
import { useAppStore } from "@/stores/app";
import { useUserStore as useLegacyUserStore, useLogin as useLegacyLogin } from "@/stores/legacy-login.js";
// 添加子组件导入
import AccountLogin from "./components/accountLogin.vue";
import RegisterForm from './components/registerForm.vue'
import ForgetPassword from './forgetPassword.vue'
import { syncLocalCatch } from "../../stores/app.js";

defineProps({
  /** 品牌链接模式：隐藏「鹤梦云 + 用户协议 + 隐私政策」整行 */
  hideAgreement: { type: Boolean, default: false },
});

const appStore = useAppStore();
const { loginOnly: legacyLoginOnly } = useLegacyLogin();
const router = useRouter();
const activeName = ref("first");
const accountRef = ref(); // 账号登录组件ref
const codeRef = ref(); // 验证码组件ref
const isLoading = ref(false);

const tabItems = [{ key: 'first', label: '账号登录' }]

const showforGetPass = ref(false); // 是否显示注册弹窗

const showRegister = ref(false); // 是否显示注册弹窗
const emit = defineEmits(["forgot-password"]);

const handleForgotPassword = () => {
  emit("forgot-password");
};

async function submit() {
  try {
    isLoading.value = true;
    let formData = {};

    // 根据当前tab类型处理不同登录方式
    if (activeName.value === "first") {
      await accountRef.value.validate();
      formData = {
        ...accountRef.value.formData,
      };
    } else {
      await codeRef.value.validate();
      formData = {
        ...codeRef.value.formData,
      };
    }
    let res = await login(formData);
    if (res && res.code === 0) {
      appStore.token = res.data.token;
      await syncLocalCatch(true);
      // 同步触发老平台登录（先存cookie再登录）
      try {
        await legacyLoginOnly(formData.username, formData.password)
      } catch (e) {
        console.warn('老平台登录失败，不影响主流程', e)
      }
      console.log("登录成功")
      router.replace({
        path: "/"
      })
    }
  } catch (err) {
    console.error(err)
  } finally {
    isLoading.value = false;

  }
}
const title = import.meta.env.VITE_APP_TITLE
</script>

<template>
  <div class="flex flex-col flex-1" v-if="showRegister === false && showforGetPass === false" @keyup.enter="submit">
    <h2 class="text-34 font-bold">欢迎回来！</h2>
    <a-tabs v-model:active-key="activeName" class="custom-tabs" :items="tabItems">
      <template #contentRender="{ item }">
        <AccountLogin v-if="item.key === 'first'" ref="accountRef" :hide-agreement="hideAgreement" />
      </template>
    </a-tabs>

    <!-- 添加统一登录按钮 -->
    <a-button type="primary" class="login-btn" :loading="isLoading" @click="submit">
      <template #icon><LoginOutlined /></template>登录
    </a-button>
    <div class="flex  items-baseline mt-12">
      还没有账号?
      <a-button class="register-btn" type="link" @click="showRegister = true">立即注册</a-button>
      <a-button class="ml-auto" type="link" @click="showforGetPass = true">忘记密码?</a-button>
    </div>
  </div>
  <RegisterForm v-if="showRegister" :hide-agreement="hideAgreement" @close="showRegister = false" />
  <ForgetPassword v-if="showforGetPass" @close="showforGetPass = false" />
</template>

<style scoped lang="scss">
.title {
  font-family: Alibaba PuHuiTi, Alibaba PuHuiTi;
  font-weight: bold;
  font-size: clamp(28px, 2.5vw, 40px);
  color: #303133;
  margin-bottom: clamp(8px, 1vw, 16px);
}

.login-btn {
  margin-top: clamp(16px, 1.5vw, 24px);
  width: 100%;
  height: clamp(44px, 4vw, 56px);
  border-radius: clamp(4px, 0.5vw, 8px);
  background-color: #2b7af3;
  font-size: clamp(14px, 1.2vw, 16px);
  transition: all 0.3s ease;

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba(43, 122, 243, 0.3);
  }

  &:active {
    transform: translateY(0);
  }
}

.register-btn {
  color: #2b7af3;
  font-size: clamp(13px, 1.1vw, 15px);
  padding: 0 4px !important;
}

:deep(.ml-auto.ant-btn-link) {
  padding: 0 4px !important;
}

.error {
  font-family: PingFang SC, PingFang SC;
  font-weight: 500;
  font-size: clamp(11px, 1vw, 13px);
  color: #ff2c2c;
  position: absolute;
  top: 0;
  left: 0;
}

.custom-tabs {
  margin-top: clamp(20px, 2.5vw, 36px);
  position: relative;

  :deep(.ant-tabs-nav) {
    margin-bottom: clamp(16px, 1.5vw, 24px);

    .ant-tabs-nav-wrap {
      justify-content: flex-start;
    }
  }

  :deep(.ant-tabs-tab) {
    color: #606266;
    width: clamp(70px, 8vw, 90px);
    font-size: clamp(13px, 1.1vw, 15px);
    padding: clamp(8px, 1vw, 12px) 0;
    transition: color 0.3s ease;
    justify-content: center;

    &:hover {
      color: #2b7af3;
    }
  }

  :deep(.ant-tabs-tab-active) {
    font-weight: 500;

    .ant-tabs-tab-btn {
      color: #2b7af3;
    }
  }

  // 表单内容区域
  :deep(.ant-form-item) {
    margin-bottom: clamp(16px, 1.8vw, 24px);

    .ant-input-affix-wrapper {
      height: clamp(40px, 3.5vw, 48px);
      font-size: clamp(13px, 1.1vw, 15px);
    }
  }
}

// 底部操作区域样式
.flex.items-baseline {
  font-size: clamp(13px, 1.1vw, 15px);
  gap: clamp(4px, 0.5vw, 8px);

  .ant-btn-link {
    font-size: clamp(13px, 1.1vw, 15px);
  }
}

// 移动端优化 - 小于768px
@media (max-width: 767px) {
  .title {
    font-size: 28px;
    text-align: center;
  }

  .custom-tabs {
    margin-top: 20px;

    :deep(.ant-tabs-tab) {
      width: 80px;
      font-size: 14px;
    }
  }

  .login-btn {
    height: 48px;
    font-size: 15px;
    margin-top: 20px;
  }

  .flex.items-baseline {
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;

    .ant-btn-link {
      margin-left: 0 !important;
    }
  }
}

// 平板优化 - 768px到1024px
@media (min-width: 768px) and (max-width: 1024px) {
  .title {
    font-size: 32px;
  }

  .custom-tabs {
    margin-top: 24px;

    :deep(.ant-tabs-tab) {
      width: 85px;
      font-size: 14px;
    }
  }

  .login-btn {
    height: 50px;
    font-size: 15px;
  }
}

// 桌面优化 - 1025px到1920px
@media (min-width: 1025px) and (max-width: 1920px) {
  .title {
    font-size: 36px;
  }

  .custom-tabs {
    :deep(.ant-tabs-tab) {
      width: 80px;
    }
  }

  .login-btn {
    height: 52px;
  }
}

// 2K分辨率优化 - 1921px到2560px
@media (min-width: 1921px) and (max-width: 2560px) {
  .title {
    font-size: 42px;
    margin-bottom: 16px;
  }

  .custom-tabs {
    margin-top: 36px;

    :deep(.ant-tabs-nav) {
      margin-bottom: 28px;
    }

    :deep(.ant-tabs-tab) {
      width: 100px;
      font-size: 16px;
      padding: 14px 0;
    }

    :deep(.ant-form-item) {
      margin-bottom: 28px;

      .ant-input-affix-wrapper {
        height: 52px;
        font-size: 16px;
      }
    }
  }

  .login-btn {
    height: 58px;
    font-size: 17px;
    margin-top: 28px;
  }

  .register-btn,
  .flex.items-baseline {
    font-size: 16px;
  }
}

// 4K分辨率优化 - 2561px以上
@media (min-width: 2561px) {
  .title {
    font-size: 48px;
    margin-bottom: 20px;
  }

  .custom-tabs {
    margin-top: 44px;

    :deep(.ant-tabs-nav) {
      margin-bottom: 32px;
    }

    :deep(.ant-tabs-tab) {
      width: 120px;
      font-size: 18px;
      padding: 16px 0;
    }

    :deep(.ant-form-item) {
      margin-bottom: 32px;

      .ant-input-affix-wrapper {
        height: 60px;
        font-size: 18px;
      }
    }
  }

  .login-btn {
    height: 64px;
    font-size: 19px;
    margin-top: 32px;
    border-radius: 10px;
  }

  .register-btn,
  .flex.items-baseline {
    font-size: 17px;
  }

  .error {
    font-size: 14px;
  }
}

// 超宽屏优化
@media (min-width: 3840px) {
  .title {
    font-size: 56px;
  }

  .custom-tabs {
    :deep(.ant-tabs-tab) {
      width: 140px;
      font-size: 20px;
    }
  }

  .login-btn {
    height: 72px;
    font-size: 21px;
  }
}
</style>

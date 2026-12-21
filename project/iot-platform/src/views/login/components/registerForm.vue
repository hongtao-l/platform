<script setup>
import { computed, ref } from "vue";
import { getCode, registerUser } from "../api/loginApi.js";
import { App } from 'antdv-next';
import { UserOutlined, LockOutlined, MobileOutlined, ArrowLeftOutlined, PlusOutlined, SafetyCertificateOutlined, SettingOutlined } from '@antdv-next/icons'

import { useCountdown } from "@vueuse/core";

const { message } = App.useApp();
const emit = defineEmits(['close']);
const props = defineProps({
    /** 品牌链接模式：隐藏「鹤梦云 + 用户协议 + 隐私政策」整行 */
    hideAgreement: { type: Boolean, default: false },
});

const formRef = ref();
const formData = ref({
    // 账号登录字段
    username: "",
    password: "",
    // 验证码登录字段
    phone: "",
    smsCode: "",
    // 额外字段
    // cooperationCode: "",
    // 用户协议
    agreeTerms: false,
});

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

// 添加注册加载状态
const isRegistering = ref(false);



const rules = computed(() => {
    const base = {
        username: [{ required: true, message: "请输入账户名" }],
        password: [{ required: true, message: "请输入密码" }],
        phone: [
            { required: true, message: "请输入手机号码", trigger: "blur" },
            { pattern: /^1[3-9]\d{9}$/, message: "请输入正确手机号", trigger: "blur" },
        ],
        smsCode: [{ required: true, message: "请输入验证码", trigger: "blur" }],
        // cooperationCode: [
        //     { required: false, message: "请输入合作邀请码", trigger: "blur" },
        // ],
    };
    // 品牌链接模式整行协议已隐藏，不能再要求勾选，否则注册会被阻断
    if (!props.hideAgreement) {
        base.agreeTerms = [
            { required: true, message: "请先同意用户协议和隐私政策", trigger: "change" },
        ];
    }
    return base;
});

// 发送验证码
const sendCode = async () => {
    try {
        await formRef.value.validateFields(["phone"]);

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
    } catch (error) { }
};

// 处理注册
const handleRegister = async () => {
    try {
        // 表单验证
        await formRef.value.validate();
        
        // 设置加载状态
        isRegistering.value = true;
        
        // 准备注册参数
        const registerParams = {
            username: formData.value.username,
            password: formData.value.password,
            phone: formData.value.phone,
            smsCode: formData.value.smsCode,
        };
        
        // // 如果填写了合作邀请码，则添加到参数中
        // if (formData.value.cooperationCode.trim()) {
        //     registerParams.cooperationCode = formData.value.cooperationCode.trim();
        // }
        
        // 调用注册API
        const res = await registerUser(registerParams);
        
        if (res.code === 0) {
            message.success("注册成功！请登录");
            // 发送关闭事件，返回登录页面
            emit('close');
            // 重置表单
            formRef.value.clearValidate();
        } 
        
    } catch (error) {
        console.log('注册失败:', error);
        message.error("注册失败，请检查网络连接或联系客服");
    } finally {
        // 重置加载状态
        isRegistering.value = false;
    }
};

</script>

<template>
    <a-form ref="formRef" :model="formData" :rules="rules" :disabled="isRegistering" class="flex-1">
        <!-- 账户名 -->
         <h2 class="text-24 font-bold">加入我们</h2>
        <a-form-item name="username">
            <a-input v-model:value="formData.username" autocomplete="new-username" placeholder="账号" allow-clear :disabled="isRegistering">
                <template #prefix>
                    <UserOutlined />
                </template>
            </a-input>
        </a-form-item>

        <!-- 密码 -->
        <a-form-item name="password">
            <a-input autocomplete="new-password" :type="viewPassword ? 'text' : 'password'"
                v-model:value="formData.password" placeholder="密码" :disabled="isRegistering">
                <template #prefix>
                    <LockOutlined />
                </template>
                <template #suffix>
                    <div class="flex items-center justify-center flex-1"
                        style="cursor: pointer;height: 100%;width: 100%;" @click="viewPassword = !viewPassword">
                        <img src="../images/eyeClose.png" width="18" height="18" v-show="!viewPassword" />
                        <img src="../images/eye.png" width="18" height="18" v-show="viewPassword"></img>
                    </div>
                </template>
            </a-input>
        </a-form-item>

        <!-- 手机号 -->
        <a-form-item name="phone">
            <a-input autocomplete="new-phone" v-model:value="formData.phone" maxlength="11" placeholder="请输入手机号"
                allow-clear :disabled="isRegistering">
                <template #prefix>
                    <MobileOutlined />
                </template>
            </a-input>
        </a-form-item>

        <!-- 验证码 -->
        <a-form-item name="smsCode">
            <a-space-compact style="width: 100%">
                <a-input v-model:value="formData.smsCode" maxlength="6" placeholder="请输入验证码" allow-clear
                    @input="formData.smsCode = formData.smsCode.replace(/[^\d]/g, '')" :disabled="isRegistering">
                    <template #prefix>
                        <LockOutlined />
                    </template>
                </a-input>
                <a-button :disabled="isCounting || isRegistering" @click="sendCode" class="sms-code-btn"
                    style="height: 46px">
                    <template #icon><SafetyCertificateOutlined /></template>{{ isCounting ? `${remaining}s后重试` : "获取验证码" }}
                </a-button>
            </a-space-compact>
        </a-form-item>

    

        <!-- 用户协议：品牌链接模式下整行隐藏 -->
        <a-form-item v-if="!hideAgreement" name="agreeTerms" class="mt-20">
            <a-checkbox v-model:checked="formData.agreeTerms" :disabled="isRegistering">
                <div class="flex items-baseline">
                    阅读并同意鹤梦云
                    <a-button type="link" class="p-0">用户协议</a-button>
                    和
                    <a-button type="link" class="p-0">隐私政策</a-button>
                </div>
            </a-checkbox>
        </a-form-item>
        <!-- 注册按钮 -->
        <div class="w-full flex justify-center mt-30">
            <a-button 
                type="primary" 
                size="large" 
                class="register-btn" 
                :loading="isRegistering"
                :disabled="isRegistering"
                @click="handleRegister"
            >
                <template #icon><PlusOutlined /></template>{{ isRegistering ? "注册中..." : "注册" }}
            </a-button>
        </div>

        <!-- 返回登录 -->
        <div class="flex items-center justify-center mt-20">
            <span class="text-gray-500 mr-4">已有账号？</span>
            <a-button type="link" @click="emit('close')" class="back-login-btn"><template #icon><ArrowLeftOutlined /></template>返回登录</a-button>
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

// 验证码按钮样式
.sms-code-btn {
    color: #67c23a !important;
    padding: 0 12px !important;
    font-size: 12px !important;
    white-space: nowrap !important;
    min-width: 80px !important;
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

// 用户协议checkbox样式
:deep(.ant-checkbox-wrapper) {
    .ant-checkbox + span {
        color: #6b7280;
        font-size: 14px;
        line-height: 1.5;

        .ant-btn {
            font-size: 14px;
            margin-left: 2px;
            margin-right: 2px;
            padding: 0 4px !important;
        }
    }
}

// 返回登录按钮
.back-login-btn {
    padding: 0 4px !important;
}

// 注册按钮特定样式
.register-btn {
    width: 100% !important;
    height: 48px !important;
    font-size: 16px !important;
    font-weight: 500 !important;
    border-radius: 6px !important;
}
</style>

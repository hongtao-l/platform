<script setup>
import { computed, ref, h } from 'vue'
import uploadOnceImage from '@/components/upload/uploadOnceImage.vue'
import { App } from 'antdv-next'
import { CheckCircleFilled, ProfileOutlined, ArrowLeftOutlined, EditOutlined } from '@antdv-next/icons'
import { getCompanyDetailAPI, submitCompanyAPI, resubmitCompanyAPI, submitUpdateCompanyAPI } from '@/api/company.js'
import { useAppStore } from '@/stores/app.js'
import { useRouter } from 'vue-router'
import { getInfo } from '@/api/sync.js'
import { formatDate } from '@/utils'
import { syncLocalCatch } from '@/stores/app.js'
import { getCompanyInfo } from '@/api/common'

const { message } = App.useApp()

// 表单引用
const formRef = ref()

// 当前步骤
const currentStep = ref(0)

// 表单数据
const formData = ref({
    name: '', // 企业名称 
    creditCode: '', // 统一社会信用代码
    address: '', // 注册地址 
    licenseAttachment: '', // 企业营业执照 
    contactPerson: '', // 联系人 
    contactPosition: '', // 联系人职务 
    contactPhone: '', // 联系人电话 
    scale: '', // 公司规模 
    contactEmail: '', // 联系邮箱 
    description: '', // 公司介绍 
    usedInvitationCode: "",
    legalRepresentative: "",//法定代表人
});
const app = useAppStore()

// 初始化数据
async function init() {
    try {
        const result = await getCompanyDetailAPI({ companyId: app.companyId })

        if (result.code === 0 && result.data) {
            const data = result.data

            // 填充表单字段
            formData.value = {
                name: data.name || '', // 企业名称
                creditCode: data.creditCode || '', // 统一社会信用代码
                address: data.address || '', // 注册地址
                licenseAttachment: data.licenseAttachment || '', // 企业营业执照
                contactPerson: data.contactPerson || '', // 联系人
                contactPosition: data.contactPosition || '', // 联系人职务
                contactPhone: data.contactPhone || '', // 联系人电话
                scale: data.scale || '', // 公司规模
                contactEmail: data.contactEmail || '', // 联系邮箱
                description: data.description || '', // 公司介绍
                legalRepresentative: data.legalRepresentative || '', // 公司介绍
            }
            console.log('企业信息加载成功:', data)
        }
    } catch (error) {
        console.error('请求企业信息失败:', error)
        message.error('网络错误，请稍后重试')
    }
}
const disabled = computed(() => {
    return Boolean(app.companyId && app.companyInfo && app.companyInfo.status === 2)
})
if (app.companyId) init();
if (app.companyId && app.companyInfo.status === 1) currentStep.value = 1
// 验证规则
const rules = {
    name: [
        { required: true, message: '请输入企业名称', trigger: 'blur' }
    ],
    creditCode: [
        { required: true, message: '请输入统一社会信用代码', trigger: 'blur' },
        // { pattern: /^[0-9A-HJ-NPQRTUWXY]{2}\d{6}[0-9A-HJ-NPQRTUWXY]{10}$/, message: '请输入正确的统一社会信用代码格式', trigger: 'blur' }
    ],
    legalRepresentative: [
        { required: true, message: '请输入法定代表人', trigger: 'blur' }
    ],
    address: [
        { required: true, message: '请输入注册地址', trigger: 'blur' }
    ],
    licenseAttachment: [
        { required: true, message: '请上传企业营业执照', trigger: 'blur' }
    ],
    contactPerson: [
        { required: true, message: '请输入联系人姓名', trigger: 'blur' }
    ],
    contactPosition: [
        { required: true, message: '请输入联系人职务', trigger: 'blur' }
    ],
    contactPhone: [
        { required: true, message: '请输入联系人电话', trigger: 'blur' },
        { pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号码', trigger: 'blur' }
    ]
}

// 提交表单
const handleSubmit = async () => {
    if (!formRef.value) return

    try {
        await formRef.value.validate()

        // 准备提交数据 - 只发送API需要的字段
        const submitData = {
            ...formData.value
        }

        let result

        // 判断调用哪个API
        if (app.companyId && app.companyInfo) {
            submitData.companyId = app.companyId

            if (app.companyInfo.status === 3) {
                // 状态为3：认证驳回，调用重新提交API
                result = await resubmitCompanyAPI(submitData)
            } else if (app.companyInfo.status === 2) {
                // 状态为2：已认证，调用修改信息API
                result = await submitUpdateCompanyAPI(submitData)
            }
        } else {
            // 没有 companyId：首次提交认证
            result = await submitCompanyAPI(submitData)
        }
        if (result.code === 0) {
            if (app.companyId && app.companyInfo?.status === 2) {
                // 修改模式：直接提示并跳转首页
                message.success('企业信息修改完毕')
                router.replace('/')
            } else {
                // 新增模式或重新提交：显示审核提示
                currentStep.value = 1
                message.success('认证信息提交成功')
            }
            const userInfo = await getInfo();
            console.log(userInfo, '用户信息')
            if (!userInfo || userInfo.code !== 0) throw new Error("获取用户信息失败")
            if (userInfo.data.companyId) {
                const accountcompany = await getCompanyInfo(userInfo.data.companyId);
                if (!accountcompany) throw new Error("获取企业审核状态失败")
                appStore.companyInfo = accountcompany.data;
            }
            appStore.userInfo = userInfo.data;
            // await syncLocalCatch(true);
        }

    } catch (error) {
        console.log('表单验证失败:', error)
        // message.error(error.message || '表单验证失败，请检查输入项')
    }
}
const router = useRouter()
// 返回首页
const goToHome = () => {
    // 这里可以添加路由跳转逻辑
    router.replace('/')
}
const appStore = useAppStore();

// 提交成功页：审核进度步骤条
const progressSteps = computed(() => [
    {
        title: '提交认证',
        content: appStore.companyInfo
            ? h('span', { class: 'step-time' }, formatDate(appStore.companyInfo.registerTime * 1000))
            : null,
    },
    { title: '企业认证审核', content: h('span', { class: 'step-status' }, '进行中') },
    { title: '审核通过', content: h('span', { class: 'step-status not-started' }, '未开始') },
])

</script>

<template>
    <hmContainer :padding="false">
        <div class="authentication-container">
            <div class="w-700  ml-auto mr-auto">
                <!-- 步骤条 -->
                <a-steps :current="currentStep" class="mb-40" v-if="!(app.companyId && app.companyInfo.status === 1)"
                    :items="[
                        { title: '填写认证信息' },
                        { title: '提交企业认证' }
                    ]" />

                <!-- 表单内容 - 第一步 -->
                <div v-if="currentStep === 0">
                    <a-form :model="formData" :rules="rules" ref="formRef" :label-col="{ flex: '140px' }">
                        <!-- 企业信息 -->
                        <a-divider>企业信息</a-divider>

                        <a-form-item label="企业名称" name="name" required>
                            <a-input :disabled v-model:value="formData.name" placeholder="请输入企业全名" style="width: 500px" />
                        </a-form-item>

                        <a-form-item label="统一社会信用代码" prop="creditCode" required>
                            <a-input :disabled v-model:value="formData.creditCode" placeholder="请输入统一社会信用代码"
                                style="width: 500px" />
                        </a-form-item>
                        <a-form-item label="法定代表人" prop="legalRepresentative" required>
                            <a-input :disabled v-model:value="formData.legalRepresentative" placeholder="请输入法定代表人"
                                style="width: 500px" />
                        </a-form-item>
                        <a-form-item label="注册地址" prop="address" required>
                            <div class="flex flex-col w-500">
                                <a-textarea :disabled v-model:value="formData.address" placeholder="请输入详细注册地址"
                                    class="mt-6" />
                            </div>
                        </a-form-item>

                        <a-form-item label="企业营业执照" prop="licenseAttachment" required>
                            <div style="display: flex; flex-direction: column; align-items: flex-start;">
                                <uploadOnceImage upload-url="/common/uploadCos" :disabled
                                    v-model="formData.licenseAttachment" size="120" />
                            </div>
                        </a-form-item>



                        <!-- 联系人 -->
                        <a-divider>联系人</a-divider>

                        <a-form-item label="联系人" prop="contactPerson" required>
                            <a-input v-model:value="formData.contactPerson" placeholder="请输入联系人姓名" style="width: 500px" />
                        </a-form-item>

                        <a-form-item label="联系人职务" prop="contactPosition" required>
                            <a-input v-model:value="formData.contactPosition" placeholder="请输入联系人职务" style="width: 500px" />
                        </a-form-item>

                        <a-form-item label="联系人电话" prop="contactPhone" required>
                            <a-input v-model:value="formData.contactPhone" placeholder="请输入联系人电话" style="width: 500px" />
                        </a-form-item>
                        <!-- 合作邀请码 - 额外添加的字段 -->
                        <a-form-item prop="usedInvitationCode" label="邀请码">
                            <a-input style="width: 500px" v-model:value="formData.usedInvitationCode"
                                placeholder="请输入邀请码（选填）" allow-clear>
                                <template #prefix>
                                    <ProfileOutlined />
                                </template>
                            </a-input>
                        </a-form-item>
                        <!-- 其他信息 -->
                        <a-divider>其他信息</a-divider>

                        <a-form-item label="公司规模">
                            <a-select v-model:value="formData.scale" placeholder="请选择" style="width: 500px"
                                :options="[
                                    { label: '1-50人', value: '1-50' },
                                    { label: '51-200人', value: '51-200' },
                                    { label: '201-500人', value: '201-500' },
                                    { label: '500人以上', value: '500+' }
                                ]" />
                        </a-form-item>

                        <a-form-item label="联系邮箱">
                            <a-input v-model:value="formData.contactEmail" placeholder="请输入联系邮箱" style="width: 500px" />
                        </a-form-item>

                        <a-form-item label="公司介绍">
                            <a-textarea v-model:value="formData.description" :rows="4" placeholder="请输入公司介绍"
                                style="width: 500px" />
                        </a-form-item>

                        <!-- 提交按钮 -->
                        <a-form-item>
                            <div style="display: flex; justify-content: center; width: 100%; margin-top: 30px;">
                                <a-button type="primary" @click="handleSubmit" size="large">
                                    <template #icon><EditOutlined /></template>{{ !app.companyId ? "提交认证" : "修改信息" }}
                                </a-button>
                            </div>
                        </a-form-item>
                    </a-form>
                </div>

                <!-- 提交成功页面 - 第二步 -->
                <div v-if="currentStep === 1" class="success-container">
                    <!-- 成功图标 -->
                    <div class="success-icon">
                        <CheckCircleFilled :style="{ fontSize: '60px', color: '#67c23a' }" />
                    </div>

                    <!-- 标题 -->
                    <h2 class="success-title">企业认证信息提交成功</h2>

                    <!-- 描述 -->
                    <p class="success-description">
                        您的企业认证信息已提交，我们会在1-3个工作日内完成审核工作，审核结果会发送至平台通知，请留意查看审核结果。
                    </p>

                    <!-- 返回按钮 -->
                    <div class="success-actions">
                        <a-button type="primary" size="large" @click="goToHome">
                            <template #icon><ArrowLeftOutlined /></template>返回首页
                        </a-button>
                    </div>

                    <!-- 当前进度 -->
                    <div class="progress-section w-600 ml-auto mr-auto">
                        <div class="progress-title">当前进度</div>
                        <a-steps :current="1" :items="progressSteps" />
                    </div>
                </div>

            </div>
        </div>
    </hmContainer>
</template>

<style scoped>
.authentication-container {
    display: flex;
    flex-direction: column;
    justify-content: center;
    /* margin: 0 auto; */
    background-color: #fff;
    padding: 20px;
}

.success-container {
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    min-height: 400px;
}

.success-content {
    text-align: center;
    max-width: 500px;
}

.success-icon {
    margin-bottom: 24px;
}

.success-title {
    font-size: 24px;
    font-weight: 600;
    color: #303133;
    margin-bottom: 16px;
}

.success-description {
    font-size: 16px;
    color: #606266;
    line-height: 1.6;
    margin-bottom: 32px;
}

.success-actions {
    display: flex;
    justify-content: center;
    margin-bottom: 40px;
}

.progress-section {
    margin-top: 40px;
    padding: 24px;
    background: #f5f7fa;
    border-radius: 8px;
}

.progress-title {
    font-size: 16px;
    font-weight: 600;
    color: #303133;
    margin-bottom: 24px;
    text-align: left;
}

.step-time {
    font-size: 12px;
    color: #606266;
}

.step-status {
    font-size: 12px;
    color: #409eff;
}

.step-status.not-started {
    color: #909399;
}
</style>
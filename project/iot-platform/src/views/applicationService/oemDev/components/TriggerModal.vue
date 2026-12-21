<template>
    <a-modal v-model:open="open" title="发起 AI 开发" width="640" :confirm-loading="submitting"
        ok-text="确认发起" @ok="onSubmit" @cancel="onCancel">
        <a-alert type="info" show-icon class="mb-12"
            message="将为该项目当前阶段发起 AI 开发，预计 60–120 分钟；期间该阶段不可重复发起。" />
        <a-form ref="formRef" :model="form" :rules="rules" layout="vertical">
            <a-row :gutter="12">
                <a-col :span="12">
                    <a-form-item label="项目 ID" name="projectId">
                        <a-input-number v-model:value="form.projectId" :min="1" style="width: 100%"
                            placeholder="定制项目 ID" />
                    </a-form-item>
                </a-col>
                <a-col :span="12">
                    <a-form-item label="企业 ID" name="companyId">
                        <a-input-number v-model:value="form.companyId" :min="1" style="width: 100%" placeholder="企业 ID" />
                    </a-form-item>
                </a-col>
            </a-row>
            <a-form-item label="项目名称" name="projectName">
                <a-input v-model:value="form.projectName" :maxlength="128" show-count placeholder="用于任务列表展示（快照）" />
            </a-form-item>
            <a-row :gutter="12">
                <a-col :span="12">
                    <a-form-item label="开发阶段" name="stage">
                        <a-radio-group v-model:value="form.stage" @change="onStageChange">
                            <a-radio :value="1">一阶段（0.9.0）</a-radio>
                            <a-radio :value="2">二阶段（1.0.0）</a-radio>
                        </a-radio-group>
                    </a-form-item>
                </a-col>
                <a-col :span="12">
                    <a-form-item label="基座分支">
                        <a-input :value="form.baseBranch" disabled />
                    </a-form-item>
                </a-col>
            </a-row>
            <a-form-item label="模块范围">
                <a-select v-model:value="form.modules" mode="tags" allow-clear placeholder="留空=清单内全部可开发模块"
                    :token-separators="[',', ' ']" />
                <div class="hint">模块清单在任务「准备阶段」由后端从工作分支解析；此处可手动指定模块名。</div>
            </a-form-item>
            <a-row :gutter="12">
                <a-col :span="12">
                    <a-form-item label="打包平台" name="platforms">
                        <a-checkbox-group v-model:value="form.platforms" :options="PLATFORM_OPTIONS" @change="onPlatformChange" />
                    </a-form-item>
                </a-col>
                <a-col :span="12">
                    <a-form-item label="上架区域" name="regions">
                        <a-select v-model:value="form.regions" mode="multiple" allow-clear placeholder="选择区域"
                            :options="regionOptions" />
                    </a-form-item>
                </a-col>
            </a-row>
            <a-form-item label="备注">
                <a-textarea v-model:value="form.remark" :maxlength="200" show-count :rows="2"
                    placeholder="可选，例如：本次只改首页与设备列表" />
            </a-form-item>
            <a-form-item label="定制范围（JSON，可选）">
                <a-textarea v-model:value="form.customScope" :rows="2"
                    placeholder='{"appName":"XX","packageName":"com.xx.app"}' />
            </a-form-item>
        </a-form>
    </a-modal>
</template>

<script setup>
import { ref, reactive, computed, watch } from 'vue'
import { App } from 'antdv-next'
import { triggerDevTask } from '@/api/oemDev.js'
import { errText } from '../constants.js'

const props = defineProps({
    open: { type: Boolean, default: false }
})
const emit = defineEmits(['update:open', 'success'])

const { message } = App.useApp()

const open = computed({
    get: () => props.open,
    set: (v) => emit('update:open', v)
})

const PLATFORM_OPTIONS = [
    { label: 'Android', value: 'android' },
    { label: 'iOS', value: 'ios' }
]
// 区域与平台联动：一期只有腾讯 COS + 国内/海外两个上架区域口径，后续按项目定制范围收窄
const REGION_MAP = {
    android: [{ label: '中国大陆', value: 'CN' }, { label: '海外', value: 'OVERSEA' }],
    ios: [{ label: '中国大陆', value: 'CN' }, { label: '海外', value: 'OVERSEA' }]
}

const formRef = ref(null)
const submitting = ref(false)
const form = reactive({
    projectId: undefined,
    companyId: undefined,
    projectName: '',
    stage: 1,
    versionCode: '0.9.0',
    baseBranch: 'OKsee_v1.0.0',
    modules: [],
    platforms: ['android'],
    regions: ['CN'],
    remark: '',
    customScope: ''
})

const rules = {
    projectId: [{ required: true, message: '请填写项目 ID' }],
    companyId: [{ required: true, message: '请填写企业 ID' }],
    projectName: [{ required: true, message: '请填写项目名称' }],
    platforms: [{ required: true, type: 'array', min: 1, message: '至少选择一个打包平台' }],
    regions: [{ required: true, type: 'array', min: 1, message: '至少选择一个上架区域' }]
}

const regionOptions = computed(() => {
    const set = new Map()
    form.platforms.forEach((p) => (REGION_MAP[p] || []).forEach((r) => set.set(r.value, r)))
    return Array.from(set.values())
})

function onStageChange() {
    form.versionCode = form.stage === 1 ? '0.9.0' : '1.0.0'
}

function onPlatformChange() {
    const allowed = new Set(regionOptions.value.map((r) => r.value))
    form.regions = form.regions.filter((r) => allowed.has(r))
}

async function onSubmit() {
    try {
        await formRef.value.validate()
    } catch (e) {
        return
    }
    if (form.customScope) {
        try {
            JSON.parse(form.customScope)
        } catch (e) {
            message.error('定制范围不是合法 JSON')
            return
        }
    }
    submitting.value = true
    try {
        const res = await triggerDevTask({
            projectId: form.projectId,
            projectName: form.projectName,
            companyId: form.companyId,
            stage: form.stage,
            versionCode: form.versionCode,
            modules: form.modules,
            baseBranch: form.baseBranch,
            platforms: form.platforms,
            regions: form.regions,
            customScope: form.customScope || '',
            remark: form.remark
        })
        if (res.code !== 0 && res.code !== 200) {
            message.error(errText(res.code, res.msg))
            return
        }
        message.success(`已创建任务 ${res.data?.taskNo || ''}`)
        emit('success', res.data?.taskId)
    } finally {
        submitting.value = false
    }
}

function onCancel() {
    open.value = false
}

// 弹窗初始化统一用 watch(visible)
watch(open, (val) => {
    if (!val) return
    formRef.value?.clearValidate()
})
</script>

<style scoped>
.mb-12 {
    margin-bottom: 12px;
}
.hint {
    color: #8c8c8c;
    font-size: 12px;
    margin-top: 4px;
}
</style>

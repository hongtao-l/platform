<template>
    <a-modal v-model:open="visible" :title="isEdit ? '编辑产测账号' : '添加产测账号'" :width="540"
        :mask="{ closable: false }" destroy-on-hidden>
        <a-spin :spinning="loading">
            <a-form :model="form" :rules="rules" ref="formRef" :label-col="{ span: 5 }" :wrapper-col="{ span: 17 }">
                <a-form-item v-if="isPlatform" label="所属企业" name="companyId" required>
                    <a-select v-model:value="form.companyId" placeholder="请选择企业（可输入企业名称查询）" show-search
                        :option-filter-prop="['companyName', 'companyId']"
                        :options="companyOptions.map(item => ({ ...item, label: item.companyName, value: item.companyId }))"
                        style="width: 100%" @change="onCompanyChange" />
                </a-form-item>

                <a-form-item label="登录账号" name="account" required>
                    <a-input v-model:value="form.account" placeholder="请输入">
                        <template #prefix>
                            <span v-if="prefix">{{ prefix }}</span>
                        </template>
                    </a-input>
                </a-form-item>

                <a-form-item label="登录密码" name="password" required>
                    <a-input v-model:value="form.password" :type="showPwd ? 'text' : 'password'" placeholder="请输入"
                        autocomplete="off">
                        <template #suffix>
                            <EyeOutlined v-if="!showPwd" @click="showPwd = !showPwd" style="cursor: pointer; color: #999" />
                            <EyeInvisibleOutlined v-else @click="showPwd = !showPwd" style="cursor: pointer; color: #999" />
                        </template>
                    </a-input>
                </a-form-item>

                <a-form-item v-if="isPlatform" label="账号分组" name="groupId" required>
                    <a-select v-model:value="form.groupId" placeholder="请选择分组" :disabled="!form.companyId"
                        :options="groupOptions.map(item => ({ label: item.name, value: item.id }))"
                        style="width: 100%" />
                </a-form-item>

                <a-form-item v-else label="当前分组" name="groupId">
                    <a-input :value="props.group.name" disabled placeholder="无分组" />
                </a-form-item>

                <a-form-item label="状态" name="status">
                    <a-switch v-model:checked="form.status" :checked-value="1" :un-checked-value="2" />
                </a-form-item>

                <a-form-item label="备注信息" name="remark">
                    <a-textarea v-model:value="form.remark" placeholder="请输入备注信息" :rows="3" />
                </a-form-item>
            </a-form>
        </a-spin>
        <template #footer>
            <span>
                <a-button :loading="loading" @click="handleCancel"><template #icon><CloseOutlined /></template>取消</a-button>
                <a-button class="ml-12" :loading="loading" type="primary" @click="handleSave"><template #icon><SaveOutlined /></template>保存</a-button>
            </span>
        </template>
    </a-modal>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { App } from 'antdv-next'
import { EyeOutlined, EyeInvisibleOutlined, CloseOutlined, SaveOutlined } from '@antdv-next/icons'
import { addAccountAPI } from '@/api/production/account'
import { getProduceTestGroupPlatformTreeAPI } from '@/api/production/group'
import { useAppStore } from '@/stores/app.js'

const { message } = App.useApp()
const appStore = useAppStore()
const isPlatform = computed(() => appStore.isPlatform)
const loading = ref(false)

// 使用 defineModel 控制对话框显示
const visible = defineModel('open', { type: Boolean, default: false })

const props = defineProps({
    editData: { type: Object, default: () => ({}) },
    group: { type: Object, default: () => ({}) },
})

const emit = defineEmits(['success'])

const form = ref({
    account: '',
    password: '',
    status: 1,
    remark: '',
    companyId: '',
    groupId: '',
})

const companyTree = ref([])
const companyOptions = computed(() =>
    companyTree.value.map(c => ({
        companyId: c.companyId,
        companyCode: c.companyCode,
        companyName: c.companyName,
    }))
)
const groupOptions = computed(() => {
    if (!form.value.companyId) return []
    const c = companyTree.value.find(c => c.companyId === form.value.companyId)
    return c ? c.groups : []
})

// 登录账号前缀：企业=当前企业编码，平台=所选企业编码
const prefix = computed(() => {
    if (isPlatform.value) {
        const c = companyOptions.value.find(c => c.companyId === form.value.companyId)
        return c ? c.companyCode : ''
    }
    return appStore.companyInfo?.companyCode || ''
})

const rules = computed(() => {
    const base = {
        account: [{ required: true, message: '请输入登录账号', trigger: 'blur' }],
        password: [
            { required: true, message: '请输入登录密码', trigger: 'blur' },
            { min: 6, message: '密码至少6位', trigger: 'blur' }
        ],
    }
    if (isPlatform.value) {
        base.companyId = [{ required: true, message: '请选择所属企业', trigger: 'change' }]
        base.groupId = [{ required: true, message: '请选择账号分组', trigger: 'change' }]
    }
    return base
})

const showPwd = ref(false)
const isEdit = ref(false)
const formRef = ref()

async function loadCompanyTree() {
    if (!isPlatform.value) return
    const res = await getProduceTestGroupPlatformTreeAPI()
    if (res.code === 0) {
        companyTree.value = res.data?.list || []
    }
}

function onCompanyChange() {
    form.value.groupId = ''
}

// 监听对话框显示状态，重置表单
watch(visible, (newVal) => {
    if (newVal) {
        resetForm()
        if (props.editData && props.editData.id) {
            isEdit.value = true
            form.value = {
                account: props.editData.account,
                password: '',
                status: props.editData.status,
                remark: props.editData.remark || '',
                companyId: props.editData.companyId || '',
                groupId: props.editData.groupId || '',
            }
        } else {
            isEdit.value = false
        }
        if (isPlatform.value) {
            loadCompanyTree()
        }
    }
})

const resetForm = () => {
    form.value = {
        account: '',
        password: '',
        status: 1,
        remark: '',
        companyId: '',
        groupId: '',
    }
    showPwd.value = false
    if (formRef.value) {
        formRef.value.clearValidate()
    }
}

const handleCancel = () => {
    visible.value = false
}

const handleSave = async () => {
    try {
        await formRef.value.validate()
        loading.value = true
        await add()
    } catch (error) {
        console.log('表单验证失败:', error)
    } finally {
        loading.value = false
    }
}

async function add() {
    const payload = {
        ...form.value,
        account: prefix.value + form.value.account,
    }
    if (isPlatform.value) {
        payload.testGroupID = form.value.groupId
    } else {
        payload.testGroupID = props.group.id
        delete payload.companyId
        delete payload.groupId
    }
    const res = await addAccountAPI(payload)
    if (res.code === 0) {
        emit("success")
        visible.value = false
        message.success('账号保存成功')
    }
}
</script>

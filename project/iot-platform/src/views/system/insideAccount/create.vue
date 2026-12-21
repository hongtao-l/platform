<script setup>
import { CloseOutlined, SettingOutlined } from '@antdv-next/icons'
import { ref, reactive, computed, watch } from 'vue'
import { App } from 'antdv-next'
import { createSubAccount, getSubAccount, updateSubAccount } from '@/api/system/insideAccount.js'
import { getRoles } from '@/api/system/role.js'
import { useAppStore } from '@/stores/app.js'

const { message } = App.useApp()

const app = useAppStore()
const formRef = ref()
const loading = ref(false)
const pageLoading = ref(false)

const show = defineModel('show', { default: false })
const props = defineProps({
    editId: { type: [Number, String], default: null },
})
const emit = defineEmits(['success'])

const isEditMode = computed(() => !!props.editId)
const dialogTitle = computed(() => isEditMode.value ? '编辑账号' : '创建账号')
const submitText = computed(() => isEditMode.value ? '确认保存' : '确认创建')

const form = reactive({
    id: '',
    name: '',
    username: '',
    password: '',
    phone: '',
    roleIds: [],
    status: 1,
    email: '',
    parent_id: app.userInfo.id,
})

const rules = computed(() => ({
    username: [
        { required: true, message: '请输入登录账号', trigger: 'blur' },
        { min: 6, max: 18, message: '6-18位', trigger: 'blur' },
    ],
    password: isEditMode.value
        ? [{ min: 6, message: '密码长度不能少于6位', trigger: 'blur' }]
        : [
            { required: true, message: '请输入登录密码', trigger: 'blur' },
            { min: 6, message: '密码长度不能少于6位', trigger: 'blur' },
        ],
    roleIds: [{ required: true, message: '请选择角色', trigger: 'change' }],
}))

const roleOptions = ref([])
const roleSelectOptions = computed(() => roleOptions.value.map(r => ({ value: r.id, label: r.roleName })))

// 打开时初始化（文档：禁止用 @after-open-change/@open，统一 watch）
watch(show, (val) => { if (val) handleOpen(); else resetForm() })

async function loadRoleList() {
    try {
        const res = await getRoles({
            applicableCompanyLevel: app.companyInfo?.level || 0,
        })
        if (res?.code === 0 && Array.isArray(res.data)) {
            roleOptions.value = res.data
        }
    } catch { /* ignore */ }
}

async function loadDetail() {
    if (!props.editId) return
    pageLoading.value = true
    try {
        const res = await getSubAccount(props.editId)
        if (res?.code === 0 && res.data) {
            const d = res.data
            form.id = d.id
            form.name = d.name || ''
            form.username = d.username || ''
            form.phone = d.phone || ''
            form.email = d.email || ''
            form.roleIds = d.roleIds || []
        }
    } catch { /* ignore */ } finally {
        pageLoading.value = false
    }
}

function resetForm() {
    form.id = ''
    form.name = ''
    form.username = ''
    form.password = ''
    form.phone = ''
    form.roleIds = []
    form.email = ''
    form.parent_id = app.userInfo.id
}

function handleOpen() {
    loadRoleList()
    if (isEditMode.value) {
        loadDetail()
    } else {
        resetForm()
    }
}

async function handleSubmit() {
    await formRef.value?.validate()
    loading.value = true
    try {
        const submitData = { ...form }
        if (isEditMode.value && !submitData.password) {
            delete submitData.password
        }
        const res = isEditMode.value
            ? await updateSubAccount(submitData)
            : await createSubAccount(submitData)
        if (res.code === 0) {
            message.success(isEditMode.value ? '账号更新成功' : '账号创建成功')
            show.value = false
            emit('success')
        }
    } catch { /* ignore */ } finally {
        loading.value = false
    }
}
</script>

<template>
    <a-modal v-model:open="show" :title="dialogTitle" width="600px" :mask="{ closable: false }" destroy-on-hidden>
        <a-spin :spinning="pageLoading">
            <a-form ref="formRef" :model="form" :rules="rules" layout="vertical" :disabled="loading">
                <a-form-item label="登录账号" name="username" required>
                    <a-input v-model:value="form.username" placeholder="6-18位，非中文" />
                </a-form-item>

                <a-form-item label="登录密码" name="password" :required="!isEditMode">
                    <a-input-password v-model:value="form.password"
                        :placeholder="isEditMode ? '留空表示不修改密码' : '请输入登录密码'" />
                </a-form-item>

                <a-form-item label="姓名" name="name">
                    <a-input v-model:value="form.name" placeholder="请输入姓名（可选）" />
                    <div class="form-tip">不填则默认使用登录账号</div>
                </a-form-item>

                <a-form-item label="手机号" name="phone">
                    <a-input v-model:value="form.phone" placeholder="请输入手机号（可选）" />
                </a-form-item>

                <a-form-item label="邮箱" name="email">
                    <a-input v-model:value="form.email" placeholder="请输入邮箱（可选）" />
                </a-form-item>

                <a-form-item label="关联角色" name="roleIds" required>
                    <a-select v-model:value="form.roleIds" mode="multiple" placeholder="请选择角色" style="width: 100%;"
                        :options="roleSelectOptions" />
                </a-form-item>
            </a-form>
        </a-spin>

        <template #footer>
            <a-button @click="show = false" :disabled="loading"><template #icon><CloseOutlined /></template>取消</a-button>
            <a-button type="primary" @click="handleSubmit" :loading="loading"><template #icon><SettingOutlined /></template>{{ submitText }}</a-button>
        </template>
    </a-modal>
</template>

<style scoped>
.form-tip {
    font-size: 12px;
    color: #999;
    margin-top: 4px;
}
</style>

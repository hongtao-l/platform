<template>
    <a-modal v-model:open="visible" :title="props.editData ? '编辑产测分组' : '添加产测分组'" :width="540"
        :mask="{ closable: false }" destroy-on-hidden>
        <a-form :model="form" :rules="rules" ref="formRef" :label-col="{ span: 4 }" :wrapper-col="{ span: 18 }">
            <a-form-item v-if="isPlatform" label="所属企业" name="companyId" required>
                <a-select v-model:value="form.companyId" placeholder="请选择企业（可输入企业名称或企业ID查询）" show-search
                    :disabled="isEdit"
                    :option-filter-prop="['label', 'value']"
                    :options="companyOptions.map(item => ({ ...item, label: item.companyName, value: item.companyId }))"
                    style="width: 100%" />
            </a-form-item>

            <a-form-item label="产测分组" name="name">
                <a-input v-model:value="form.name" placeholder="请输入" />
            </a-form-item>
        </a-form>
        <template #footer>
            <span>
                <a-button @click="handleCancel"><template #icon><CloseOutlined /></template>取消</a-button>
                <a-button class="ml-12" type="primary" :loading="loading" @click="handleSave"><template #icon><SaveOutlined /></template>保存</a-button>
            </span>
        </template>
    </a-modal>
</template>

<script setup>
import { CloseOutlined, SaveOutlined } from '@antdv-next/icons'

import { ref, computed, watch } from 'vue'
import { App } from 'antdv-next'
import { groupAddAPI, groupUpdateAPI, getProduceTestGroupPlatformTreeAPI } from '@/api/production/group'
import { useAppStore } from '@/stores/app.js'

const { message } = App.useApp()
// 使用 defineModel 控制对话框显示
const visible = defineModel('show', { type: Boolean, default: false })

const props = defineProps({
    editData: {
        type: Object,
        default: null
    }
})

// 定义 emits
const emit = defineEmits(['success', 'cancel'])

const appStore = useAppStore()
const isPlatform = computed(() => appStore.isPlatform)

const form = ref({
    companyId: '',
    name: '',
})

const rules = {
    name: [
        { required: true, message: '请输入产测分组', trigger: 'blur' }
    ],
    companyId: [
        { required: true, message: '请选择所属企业', trigger: 'change' }
    ]
}

const formRef = ref()
const loading = ref(false)
const isEdit = ref(false)
const companyOptions = ref([])

async function loadCompanyOptions() {
    if (!isPlatform.value) return
    const res = await getProduceTestGroupPlatformTreeAPI()
    if (res.code === 0) {
        companyOptions.value = (res.data?.list || []).map(c => ({
            companyId: c.companyId,
            companyName: c.companyName,
        }))
    }
}

// 监听对话框显示状态，重置表单
watch(visible, (newVal) => {
    if (newVal) {
        isEdit.value = !!(props.editData && props.editData.id)
        resetForm()
        if (props.editData) {
            form.value = {
                companyId: props.editData.companyId || '',
                name: props.editData.name,
            }
        }
        if (isPlatform.value) {
            loadCompanyOptions()
        }
    }
})

const resetForm = () => {
    form.value = {
        companyId: '',
        name: '',
    }
    if (formRef.value) {
        formRef.value.clearValidate()
    }
}

const handleCancel = () => {
    visible.value = false
    emit('cancel')
}

const handleSave = async () => {
    try {
        loading.value = true
        await formRef.value.validate()
        if (props.editData && props.editData.id) {
            await updateGroup()
        } else {
            await addGroup()
        }
    } catch (error) {
        console.log('表单验证失败:', error)
    } finally {
        loading.value = false
    }
}

async function addGroup() {
    const payload = { ...form.value }
    if (!isPlatform.value) delete payload.companyId
    const res = await groupAddAPI(payload)
    if (res.code === 0) {
        emit('success')
        visible.value = false
        message.success('分组保存成功')
    }
}

async function updateGroup() {
    const payload = {
        id: props.editData.id,
        ...form.value
    }
    if (!isPlatform.value) delete payload.companyId
    const res = await groupUpdateAPI(payload)
    if (res.code === 0) {
        emit('success')
        visible.value = false
        message.success('分组保存成功')
    }
}
</script>

<style scoped>
.error-tip {
    margin-left: 100px;
}
</style>

<script setup>
import { ref, reactive, computed, watch } from 'vue'
import { App } from 'antdv-next'
import { CloseOutlined, CheckOutlined } from '@antdv-next/icons'
import {
    addPackageServiceList,
    updatePackageServiceList,
    getPackageServiceCategoryList,
} from '@/api/packages/packageService.js'
import BoundAlgorithmList from './BoundAlgorithmList.vue'

const { message } = App.useApp()

const show = defineModel('show', { default: false })
const props = defineProps({
    editData: { type: Object, default: null },
    categoryId: { type: Number, default: null },
})
const emit = defineEmits(['success'])

const formRef = ref()
const submitting = ref(false)
const categoryList = ref([])

const form = reactive({
    serviceName: '',
    serviceId: '',
    descr: '',
    categoryId: 0,
})

const rules = {
    serviceName: [{ required: true, message: '请输入服务名称', trigger: 'blur' }],
    serviceId: [{ required: true, message: '请输入服务ID', trigger: 'blur' }],
}

const drawerTitle = computed(() => props.editData?.id ? '修改服务类型' : '创建服务类型')
const isEdit = computed(() => !!props.editData?.id)

async function loadCategories() {
    try {
        const res = await getPackageServiceCategoryList()
        if (res.code === 0) categoryList.value = res.data?.list || []
    } catch { /* ignore */ }
}

function resetForm() {
    if (props.editData?.id) {
        form.serviceName = props.editData.serviceName || ''
        form.serviceId = props.editData.serviceId || ''
        form.descr = props.editData.descr || ''
        form.categoryId = props.editData.categoryId || 0
    } else {
        form.serviceName = ''
        form.serviceId = ''
        form.descr = ''
        form.categoryId = props.categoryId || 0
    }
}

watch(() => show.value, (val) => {
    if (val) {
        loadCategories()
        resetForm()
    }
})

async function handleSubmit() {
    try { await formRef.value?.validate() } catch { return }
    submitting.value = true
    try {
        const payload = {
            serviceName: form.serviceName,
            serviceId: form.serviceId,
            descr: form.descr,
            categoryId: Number(form.categoryId) || 0,
            // 编辑时保留已有的 aiiotTypeConfig（算法库侧维护），新增时初始化为 []
            aiiotTypeConfig: props.editData?.aiiotTypeConfig || '[]',
        }
        const res = props.editData?.id
            ? await updatePackageServiceList({ id: props.editData.id, ...payload })
            : await addPackageServiceList(payload)
        if (res.code === 0) {
            message.success(props.editData?.id ? '修改成功' : '创建成功')
            show.value = false
            emit('success')
        }
    } catch { /* ignore */ } finally {
        submitting.value = false
    }
}
</script>

<template>
    <a-drawer
        v-model:open="show"
        :title="drawerTitle"
        :size="600"
        placement="right"
        :mask="{ closable: false }"
        destroy-on-hidden
    >
        <a-form ref="formRef" :model="form" :rules="rules" layout="vertical" :disabled="submitting">
            <a-form-item label="服务名称" name="serviceName">
                <a-input v-model:value="form.serviceName" placeholder="例如：全天云存" />
            </a-form-item>

            <a-form-item label="服务ID" name="serviceId">
                <a-input v-model:value="form.serviceId" placeholder="例如：300010" :disabled="isEdit" />
            </a-form-item>

            <a-form-item label="描述">
                <a-textarea v-model:value="form.descr" :rows="3" placeholder="请输入服务描述" />
            </a-form-item>

            <a-form-item label="所属分类">
                <a-select
                    v-model:value="form.categoryId"
                    placeholder="请选择服务分类"
                    allow-clear
                    style="width: 100%"
                    :options="categoryList.map(cat => ({ label: cat.name, value: cat.id }))"
                />
            </a-form-item>

            <!-- 已绑定物模型（只读反显，编辑时可见） -->
            <template v-if="isEdit && form.serviceId">
                <a-divider />
                <div class="bound-section">
                    <div class="bound-title">已绑定物模型（{{ form.serviceId }}）</div>
                    <BoundAlgorithmList :aiiotTypeConfig="props.editData?.aiiotTypeConfig || ''" />
                </div>
            </template>
        </a-form>

        <template #footer>
            <a-space>
                <a-button @click="show = false"><template #icon><CloseOutlined /></template>取消</a-button>
                <a-button type="primary" :loading="submitting" @click="handleSubmit"><template #icon><CheckOutlined /></template>保存</a-button>
            </a-space>
        </template>
    </a-drawer>
</template>

<style scoped>
.bound-section {
    margin-top: 12px;
}
.bound-title {
    font-size: 14px;
    font-weight: 600;
    color: rgba(0, 0, 0, 0.65);
    margin-bottom: 12px;
}
</style>

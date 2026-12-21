<template>
    <a-modal v-model:open="visible" :title="isReupload ? '重新上传编译链' : '上传编译链'" :width="600"
        :mask="{ closable: false }" :destroy-on-hidden="true" @cancel="handleCancel">
        <a-form ref="formRef" :model="form" layout="vertical" :rules="rules">
            <a-form-item v-if="isPlatform" label="所属企业" name="companyId">
                <companySelect v-model="form.companyId" :disabled="isReupload" />
            </a-form-item>
            <a-form-item label="编译链名称" name="name">
                <a-input v-model:value="form.name" :maxlength="50" show-count placeholder="请输入编译链名称" />
            </a-form-item>
            <a-form-item label="编译链压缩包" required>
                <uploadChunkFile ref="uploaderRef" :prepare="prepareInit" :reupload-id="reuploadRow?.id || 0"
                    @success="handleUploadSuccess" />
            </a-form-item>
            <a-form-item label="备注" name="remark">
                <a-textarea v-model:value="form.remark" :maxlength="200" show-count :rows="3"
                    placeholder="请输入备注（选填）" />
            </a-form-item>
        </a-form>
        <template #footer>
            <a-space>
                <a-button @click="handleCancel">
                    <template #icon><CloseOutlined /></template>取消
                </a-button>
                <a-button type="primary" :loading="submitting" @click="handleSubmit">
                    <template #icon><CheckOutlined /></template>保存
                </a-button>
            </a-space>
        </template>
    </a-modal>
</template>

<script setup>
import { App } from 'antdv-next';
import { CloseOutlined, CheckOutlined } from '@antdv-next/icons';
import { computed, reactive, ref, watch } from 'vue';
import companySelect from '@/components/searchSelect/companySelect.vue';
import uploadChunkFile from '@/components/upload/uploadChunkFile.vue';

const props = defineProps({
    isPlatform: { type: Boolean, default: false },
    reuploadRow: { type: Object, default: null },
});

const emit = defineEmits(['success']);
const { message } = App.useApp();

const visible = defineModel({ type: Boolean, default: false });
const formRef = ref();
const uploaderRef = ref();
const submitting = ref(false);

const isReupload = computed(() => !!props.reuploadRow?.id);

const form = reactive({
    companyId: '',
    name: '',
    remark: '',
});

const rules = {
    companyId: [{ required: true, message: '请选择所属企业', trigger: 'change' }],
    name: [{ required: true, message: '请输入编译链名称', trigger: 'blur' }],
};

watch(visible, (val) => {
    if (!val) return;
    if (props.reuploadRow) {
        form.companyId = props.reuploadRow.companyId || '';
        form.name = props.reuploadRow.name || '';
        form.remark = props.reuploadRow.remark || '';
    } else {
        form.companyId = '';
        form.name = '';
        form.remark = '';
    }
});

// 由上传组件调用，返回 init 需要的参数（企业名称由后端取所属企业别名转拼音生成）
async function prepareInit() {
    await formRef.value.validate();
    return {
        companyId: props.isPlatform ? form.companyId : undefined,
        name: form.name,
        remark: form.remark,
    };
}

function handleUploadSuccess() {
    message.success('上传成功');
    visible.value = false;
    emit('success');
}

// 提交：先校验必填项，再触发分片上传
async function handleSubmit() {
    try {
        await formRef.value.validate();
    } catch (e) {
        return;
    }
    if (!uploaderRef.value?.hasFile) {
        message.error('请先选择编译链压缩包');
        return;
    }
    submitting.value = true;
    try {
        await uploaderRef.value.submit();
    } finally {
        submitting.value = false;
    }
}

function handleCancel() {
    if (submitting.value || uploaderRef.value?.isUploading) {
        message.warning('上传进行中，请等待完成或点击取消上传');
        return;
    }
    visible.value = false;
}
</script>

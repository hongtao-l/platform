<template>
    <a-modal v-model:open="visible" :title="title" :width="520" :mask="{ closable: false }"
        :destroy-on-hidden="true" :confirm-loading="saving" @ok="handleSave">
        <a-form ref="formRef" :model="form" layout="vertical" :rules="rules">
            <a-form-item label="服务名称" name="serviceName">
                <a-input v-model:value="form.serviceName" :maxlength="64" show-count placeholder="请输入服务名称" />
            </a-form-item>
            <a-form-item label="仓库地址" name="repoUrl">
                <a-input v-model:value="form.repoUrl" :maxlength="512" placeholder="请输入Git仓库地址" />
            </a-form-item>
            <a-form-item label="运维平台Job名称" name="jobName">
                <a-input v-model:value="form.jobName" :maxlength="64"
                    placeholder="Jenkins Job 名称，如 singlecamV2 / multicamV2" />
            </a-form-item>
            <a-form-item label="描述" name="descr">
                <a-textarea v-model:value="form.descr" :maxlength="255" show-count :rows="3"
                    placeholder="请输入描述（选填）" />
            </a-form-item>
        </a-form>
    </a-modal>
</template>

<script setup>
import { App } from 'antdv-next';
import { computed, reactive, ref, watch } from 'vue';
import { addSdkServiceAPI, updateSdkServiceAPI } from '@/api/productManage/deviceSdk.js';

const props = defineProps({
    categoryId: { type: Number, default: 0 },
    categoryName: { type: String, default: '' },
    row: { type: Object, default: null },
});
const emit = defineEmits(['success']);
const { message } = App.useApp();

const visible = defineModel({ type: Boolean, default: false });
const formRef = ref();
const saving = ref(false);

const isEdit = computed(() => !!props.row?.id);
const title = computed(() => `${isEdit.value ? '编辑' : '新增'}SDK服务 - ${props.categoryName || ''}`);

const form = reactive({ id: 0, serviceName: '', repoUrl: '', jobName: '', descr: '' });
const rules = {
    serviceName: [{ required: true, message: '请输入服务名称', trigger: 'blur' }],
    repoUrl: [{ required: true, message: '请输入仓库地址', trigger: 'blur' }],
    jobName: [{ required: true, message: '请输入运维平台Job名称', trigger: 'blur' }],
};

watch(visible, (val) => {
    if (!val) return;
    form.id = props.row?.id || 0;
    form.serviceName = props.row?.serviceName || '';
    form.repoUrl = props.row?.repoUrl || '';
    form.jobName = props.row?.jobName || '';
    form.descr = props.row?.descr || '';
});

async function handleSave() {
    await formRef.value.validate();
    saving.value = true;
    try {
        const payload = {
            serviceName: form.serviceName,
            repoUrl: form.repoUrl,
            jobName: form.jobName,
            descr: form.descr,
        };
        const res = isEdit.value
            ? await updateSdkServiceAPI({ id: form.id, ...payload })
            : await addSdkServiceAPI({ categoryId: props.categoryId, ...payload });
        if (res.code === 0) {
            message.success('保存成功');
            visible.value = false;
            emit('success');
        }
    } finally {
        saving.value = false;
    }
}
</script>

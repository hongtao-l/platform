<template>
    <a-modal v-model:open="visible" title="编辑编译链" :width="520" :mask="{ closable: false }"
        :destroy-on-hidden="true" :confirm-loading="saving" @ok="handleSave">
        <a-form ref="formRef" :model="form" layout="vertical" :rules="rules">
            <a-form-item label="编译链名称" name="name">
                <a-input v-model:value="form.name" :maxlength="50" show-count placeholder="请输入编译链名称" />
            </a-form-item>
            <a-form-item label="备注" name="remark">
                <a-textarea v-model:value="form.remark" :maxlength="200" show-count :rows="3"
                    placeholder="请输入备注（选填）" />
            </a-form-item>
        </a-form>
    </a-modal>
</template>

<script setup>
import { App } from 'antdv-next';
import { reactive, ref, watch } from 'vue';
import { updateToolchainAPI } from '@/api/productManage/deviceSdk.js';

const props = defineProps({
    row: { type: Object, default: null },
});
const emit = defineEmits(['success']);
const { message } = App.useApp();

const visible = defineModel({ type: Boolean, default: false });
const formRef = ref();
const saving = ref(false);

const form = reactive({ id: 0, name: '', remark: '' });
const rules = {
    name: [{ required: true, message: '请输入编译链名称', trigger: 'blur' }],
};

watch(visible, (val) => {
    if (!val) return;
    form.id = props.row?.id || 0;
    form.name = props.row?.name || '';
    form.remark = props.row?.remark || '';
});

async function handleSave() {
    await formRef.value.validate();
    saving.value = true;
    try {
        const res = await updateToolchainAPI({ id: form.id, name: form.name, remark: form.remark });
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

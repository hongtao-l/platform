<template>
    <a-modal v-model:open="show" :title="title" :mask="{ closable: false }" :keyboard="false" width="500px" destroy-on-hidden>
        <a-form :model="form" :label-col="{ flex: '120px' }" :rules="rules" ref="formRef">
            <a-form-item label="模块名称" name="name">
                <a-input :disabled="loading" :maxlength="20" show-count v-model:value="form.name"
                    placeholder="请输入模块名称" />
            </a-form-item>
            <a-form-item label="标识符" name="identifier">
                <a-input :disabled="loading" :maxlength="100" show-count v-model:value="form.identifier"
                    placeholder="功能的字符串表示，全局唯一，支持字母、数字和下划线，以字母开头" />
            </a-form-item>
        </a-form>
        <template #footer>
            <div style="flex: auto">
                <a-space>
                    <a-button @click="show = false" :disabled="loading"><template #icon><CloseOutlined /></template>取消</a-button>
                    <a-button type="primary" @click="submit" :loading="loading"><template #icon><SaveOutlined /></template>保存</a-button>
                </a-space>
            </div>
        </template>
    </a-modal>
</template>
<script setup>
import { CloseOutlined, SaveOutlined } from '@antdv-next/icons'

import { addIotCategorModule, updateIotCategorModule } from '@/api/iot/custom';
import { App } from 'antdv-next';
import { nextTick } from 'vue';

const { message } = App.useApp();

const show = defineModel("show", { default: false, required: true });
const { tableRow = {}, category } = defineProps(["tableRow", "category"]);
const emit = defineEmits(['success']);

const title = computed(() => tableRow.id ? "编辑模块" : "添加模块");
const formRef = ref(null);
const loading = ref(false);

const form = ref({
    name: tableRow.name,
    identifier: tableRow.identifier,
    descr: ""
});

const rules = {
    name: [{ required: true, message: "请输入模块名称" }],
    identifier: [
        { required: true, message: "请输入标识符" },
        { pattern: /[a-zA-Z0-9_]*$/, message: '标识符只能包含字母、数字和下划线', trigger: 'blur' }
    ],
};

async function submit() {
    if (!formRef.value) return;

    try {
        await formRef.value.validate();
        loading.value = true;
        let result;
        if (tableRow.id) {
            // 编辑
            result = await updateIotCategorModule({ id: tableRow.id, ...form.value });
        } else {
            // 新增
            result = await addIotCategorModule({ categoryId: category.id, ...form.value });
        }

        if (result.code === 0) {
            let msg = tableRow.id ? "更新成功" : "添加成功"
            show.value = false;
            emit('success');
            message.success(msg);
        }

    } finally {
        loading.value = false;
    }
}

watch(show, (val) => {
    if (val) {
        // 打开对话框时初始化表单
        if (tableRow && tableRow.id) {
            form.value = {
                name: tableRow.name || '',
                identifier: tableRow.identifier || '',
                descr: tableRow.descr || '',
            };
        } else {
            nextTick(() => {
                formRef.value?.resetFields()
            })
        }
    } else {
        // 关闭对话框时清空表单
        nextTick(() => {
            form.value = {
                name: '',
                identifier: '',
                descr: ''
            };
            formRef.value?.clearValidate();
        });
    }
});
</script>
<style scoped></style>

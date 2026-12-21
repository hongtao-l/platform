<template>
    <a-drawer v-model:open="show" :title="title" placement="right" :mask="{ closable: false }" :keyboard="false" destroy-on-hidden>
        <a-form :model="form" :label-col="{ flex: '80px' }" :rules="rules" ref="formRef">
            <a-form-item label="类目名称" name="name">
                <a-input :disabled="loading" :maxlength="40" show-count v-model:value="form.name"
                    placeholder="请输入类目名称" />
            </a-form-item>
            <a-form-item label="备注" name="descr">
                <a-textarea :disabled="loading" :maxlength="200" show-count v-model:value="form.descr"
                    placeholder="请输入备注" />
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
    </a-drawer>
</template>
<script setup>
import { CloseOutlined, SaveOutlined } from '@antdv-next/icons'

import { addIotCategory, updateIotCategory } from '@/api/iot/category';
import { disableUserInputSpace } from '@/utils';
import { App } from 'antdv-next';
import { nextTick, watchEffect } from 'vue';

const { message } = App.useApp();

const show = defineModel("show", { default: false, required: true });
const { tableRow = {} } = defineProps(["tableRow"]);
const emit = defineEmits(['success']);

const title = computed(() => tableRow.id ? "编辑类目" : "添加类目");
const formRef = ref(null);
const loading = ref(false);

const form = ref({
    name: tableRow.name || '',
    descr: tableRow.descr || '',
});
watchEffect(() => {
    form.value.name = disableUserInputSpace(form.value.name)
    form.value.descr = disableUserInputSpace(form.value.descr)
})
const rules = {
    name: [{ required: true, message: "请输入类目名称" }],
};

async function submit() {
    if (!formRef.value) return;

    try {
        await formRef.value.validate();
        loading.value = true;
        let result;
        if (tableRow.id) {
            // 编辑
            result = await updateIotCategory(tableRow.id, form.value);
        } else {
            // 新增
            result = await addIotCategory(form.value);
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
        form.value = {
            name: tableRow?.name || '',
            descr: tableRow?.descr || '',
        };
    } else {
        nextTick(() => {
            formRef.value?.resetFields()
        })
    }
});
</script>
<style scoped></style>

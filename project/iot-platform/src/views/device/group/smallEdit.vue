<template>
    <a-modal v-model:open="show" title="修改名称" :mask="{ closable: false }" destroy-on-hidden>
        <a-spin :spinning="loading">
            <a-form :model="form" ref="formRef" :label-col="{ span: 6 }" :wrapper-col="{ span: 18 }"
                class="pr-50" :rules="rules">
                <a-form-item label="分组名称" name="name">
                    <a-input v-model:value="form.name" placeholder="请输入分组名称"></a-input>
                </a-form-item>
                <a-form-item label="分组描述" name="desc">
                    <a-textarea v-model:value="form.desc" placeholder="请输入分组描述"></a-textarea>
                </a-form-item>
            </a-form>
        </a-spin>
        <template #footer>
            <a-button @click="close">
                <template #icon><CloseOutlined /></template>
                取消
            </a-button>
            <a-button type="primary" @click="submit">
                <template #icon><SaveOutlined /></template>
                保存
            </a-button>
        </template>
    </a-modal>
</template>
<script setup>
import { editDeviceGroupName } from '@/api/device/group';
import { App } from 'antdv-next';
import { CloseOutlined, SaveOutlined } from '@antdv-next/icons';
import { ref, watch, nextTick } from 'vue'
const { message } = App.useApp()
const show = defineModel('show')
const { row = {} } = defineProps(['row'])
const emit = defineEmits(["success"]);
const loading = ref(false);
const submit = async () => {
    await formRef.value.validate();
    const result = await editDeviceGroupName({
        ...form.value,
        id: row.id
    });
    if (result.code === 0) {
        message.success("更新成功");
        show.value = false
        emit("success", form.value)
    }
}
const rules = {
    name: [{ required: true, message: '请输入分组名称', trigger: 'blur' }],
}


const formRef = ref(null)
const form = ref({
    name: '',
    desc: '',
})
watch(show, (newVal) => {
    if (newVal) {
        // 打开时回显当前分组名称/描述（勿用 setup 时固化的空 row）
        form.value = { name: row.name, desc: row.desc }
        nextTick(() => {
            formRef.value.resetFields()
        })
    }
})
const close = () => {
    show.value = false
}
</script>
<style scoped></style>

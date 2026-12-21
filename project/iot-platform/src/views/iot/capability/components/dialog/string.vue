<template>

    <a-form-item label="数据长度" :name="[...modelPath, 'Limit']" :rules="[rules.Limit]">
        <a-input-number v-model:value="json.Limit" placeholder="请输入数据长度" style="width: 200px">
            <template #suffix>字节</template>
        </a-input-number>
    </a-form-item>
    <a-form-item label="默认值" :name="[...modelPath, 'DefaultValue']">
        <a-textarea :rows="5" v-model:value="json.DefaultValue" placeholder="请输入默认值" style="width: 400px" />
    </a-form-item>

</template>
<script setup>
import { inject } from 'vue'
const json = defineModel("json")
const modelPath = inject('modelPath', [])

const rules = {
    Limit: {
        required: true,
        validator: (_, value) => {
            if (!json.value.Limit) return Promise.reject(new Error("请输入最大长度"))
            return Promise.resolve()
        }, trigger: 'blur'
    },
    AccessMode: {
        required: true,
        validator: (_, value) => {
            if (!json.value.AccessMode) return Promise.reject(new Error("请选择读写类型"))
            return Promise.resolve()
        }, trigger: 'change'
    }
}


</script>
<style scoped></style>

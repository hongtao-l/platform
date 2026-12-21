<template>

    <a-form-item label="1" :name="[...modelPath, 'Enum', 0, 'Name']" :rules="[rules[0]]">
        <a-input v-model:value="json.Enum[0].Name" placeholder="请输入文案" />
    </a-form-item>
    <a-form-item label="0" :name="[...modelPath, 'Enum', 1, 'Name']" :rules="[rules[1]]">
        <a-input v-model:value="json.Enum[1].Name" placeholder="请输入文案" />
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
    0: { validator: (_, value) => valiDateFormItem(0), trigger: 'change' },
    1: { validator: (_, value) => valiDateFormItem(1), trigger: 'change' },
}
function valiDateFormItem(index) {
    if (json.value.Enum[index].Name === '') {
        return Promise.reject(new Error('请输入文案'))
    }
    return Promise.resolve()
}
</script>
<style scoped></style>

<template>
    <a-form-item name="deviceDisableType" label="操作类型">
        <a-radio-group v-model:value="form.deviceDisableType" :options="disableOptions" />
    </a-form-item>
</template>
<script setup>
const form = defineModel("form")

const disableOptions = [
    { label: '设备禁用', value: 1 },
    { label: '解除禁用', value: 2 },
]
</script>
<style></style>

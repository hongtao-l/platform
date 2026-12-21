<script setup>
import { watch } from 'vue'

defineProps({ disabled: { type: Boolean, default: false } })
const config = defineModel('config')

const defaultConfig = {
    "RecogAbility": 0,
    "AutoInputFlag": "0",
}

function applyDefaults() {
    if (!config.value) {
        config.value = JSON.parse(JSON.stringify(defaultConfig))
        return
    }
    const defaults = JSON.parse(JSON.stringify(defaultConfig))
    Object.keys(defaults).forEach(key => {
        if (!(key in config.value)) {
            config.value[key] = defaults[key]
        }
    })
}
watch(config, applyDefaults, { immediate: true })
</script>

<template>
    <a-form :label-col="{ flex: '120px' }" :disabled="disabled">
        <a-form-item label="识别能力:">
            <a-select v-model:value="config.RecogAbility" :options="[{ value: 0, label: '不识别' }, { value: 1, label: '端侧识别' }, { value: 2, label: '云端识别' }]" class="w-200" />
        </a-form-item>
        <a-form-item label="自动录入开关:">
            <a-switch v-model:checked="config.AutoInputFlag" checked-value="1" un-checked-value="0" />
        </a-form-item>
    </a-form>
</template>

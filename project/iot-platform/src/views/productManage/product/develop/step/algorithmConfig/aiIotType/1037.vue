<script setup>
import { watch } from 'vue'

defineProps({ disabled: { type: Boolean, default: false } })
const config = defineModel('config')

const defaultConfig = {
    "OneClickCall": 0,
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
        <a-form-item label="一键呼叫:">
            <a-radio-group v-model:value="config.OneClickCall">
                <a-radio :value="1">支持</a-radio>
                <a-radio :value="0">不支持</a-radio>
            </a-radio-group>
        </a-form-item>
    </a-form>
</template>

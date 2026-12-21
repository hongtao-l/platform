<script setup>
import { watch } from 'vue'

defineProps({ disabled: { type: Boolean, default: false } })
const config = defineModel('config')

const defaultConfig = {
    "AutoUpFlag": "0",
    "Interval": "5"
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
        <a-form-item label="上报间隔 (秒):">
            <a-input v-model:value="config.Interval" class="w-200">
                <template #addonAfter>秒</template>
            </a-input>
        </a-form-item>
    </a-form>
</template>

<style scoped></style>

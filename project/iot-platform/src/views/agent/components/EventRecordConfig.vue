<script setup>
import { watch } from 'vue'

defineProps({ disabled: { type: Boolean, default: false } })
const config = defineModel('modelValue')

const defaultConfig = {
    LoopDays: 1,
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
    <a-form :label-col="{ flex: '100px' }" layout="horizontal" :disabled="disabled">
        <a-form-item label="存储天数">
            <a-input-number v-model:value="config.LoopDays" :min="1" style="width: 200px" />
        </a-form-item>
    </a-form>
</template>

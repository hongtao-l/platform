<script setup>
import { watch } from 'vue'

defineProps({ disabled: { type: Boolean, default: false } })
const config = defineModel('config')

const defaultConfig = {
    WorkType: '1',
    StreamID: '0',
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
    <a-form :label-col="{ flex: '100px' }" :disabled="disabled">
        <a-form-item label="工作方式:">
            <a-radio-group v-model:value="config.WorkType">
                <a-radio value="1">云端</a-radio>
                <a-radio value="2">本地</a-radio>
            </a-radio-group>
        </a-form-item>

        <a-form-item label="录制码流:">
            <a-radio-group v-model:value="config.StreamID">
                <a-radio value="0">主码流</a-radio>
                <a-radio value="1">子码流</a-radio>
                <a-radio value="2">次码流</a-radio>
            </a-radio-group>
        </a-form-item>
    </a-form>
</template>

<script setup>
import { watch } from 'vue'

defineProps({ disabled: { type: Boolean, default: false } })
const config = defineModel('config')

const defaultConfig = {
    WorkType: '1',
    bussConfig: {
        StreamID: '0',
    },
}

function applyDefaults() {
    if (!config.value) {
        config.value = JSON.parse(JSON.stringify(defaultConfig))
        return
    }
    // 兼容旧数据：历史版本把录制码流误存为顶层 StreamID，统一迁移到 bussConfig.StreamID
    if ('StreamID' in config.value && !(config.value.bussConfig && 'StreamID' in config.value.bussConfig)) {
        config.value.bussConfig = config.value.bussConfig || {}
        config.value.bussConfig.StreamID = config.value.StreamID
        delete config.value.StreamID
    }
    const defaults = JSON.parse(JSON.stringify(defaultConfig))
    if (!('WorkType' in config.value)) {
        config.value.WorkType = defaults.WorkType
    }
    if (!config.value.bussConfig) {
        config.value.bussConfig = {}
    }
    if (!('StreamID' in config.value.bussConfig)) {
        config.value.bussConfig.StreamID = defaults.bussConfig.StreamID
    }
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
            <a-radio-group v-model:value="config.bussConfig.StreamID">
                <a-radio value="0">主码流</a-radio>
                <a-radio value="1">子码流</a-radio>
                <a-radio value="2">次码流</a-radio>
            </a-radio-group>
        </a-form-item>
    </a-form>
</template>

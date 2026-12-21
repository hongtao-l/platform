<script setup>
import { watch } from 'vue'

defineProps({ disabled: { type: Boolean, default: false } })
const config = defineModel('config')

const defaultConfig = {
    StayTime: 0,
    StayOpenFlag: 0,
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
    <a-form :label-col="{ flex: '140px' }" :disabled="disabled">
        <a-form-item label="逗留开关:">
            <a-radio-group v-model:value="config.StayOpenFlag">
                <a-radio :value="1">开启</a-radio>
                <a-radio :value="0">关闭</a-radio>
            </a-radio-group>
        </a-form-item>

        <a-form-item label="逗留时间阈值(秒):">
            <a-input-number v-model:value="config.StayTime" :min="0" class="w-200" />
        </a-form-item>
    </a-form>
</template>

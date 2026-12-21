<script setup>
import { watch } from 'vue'

defineProps({ disabled: { type: Boolean, default: false } })
const config = defineModel('config')

const defaultConfig = {
    ActivateFlag: 0,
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
        <a-form-item label="默认去广告:">
            <a-switch v-model:checked="config.ActivateFlag" :checked-value="1" :un-checked-value="0" checked-children="开启"
                un-checked-children="关闭" />
        </a-form-item>
    </a-form>
</template>

<script setup>
import { watch } from 'vue'

defineProps({
    disabled: { type: Boolean, default: false },
})
const config = defineModel('config')

const defaultConfig = {
    ForceStreamID: -1,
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

// ForceStreamID 变更时同步 StreamID
watch(() => config.value?.ForceStreamID, (val) => {
    if (config.value && val !== undefined) {
        config.value.StreamID = val
    }
})
</script>

<template>
    <a-form :label-col="{ flex: '180px' }" :disabled="disabled">
        <a-form-item label="指定码流:">
            <a-select v-model:value="config.ForceStreamID" :options="[{ value: -1, label: '不指定(码流ID: -1)' }, { value: 0, label: '主码流(码流ID: 0)' }, { value: 1, label: '子码流(码流ID: 1)' }, { value: 2, label: '次码流(码流ID: 2)' }]" class="w-160" />
            <div class="text-gray-400 text-12 mt-4">不指定通常以套餐服务配置为准</div>
        </a-form-item>
    </a-form>
</template>

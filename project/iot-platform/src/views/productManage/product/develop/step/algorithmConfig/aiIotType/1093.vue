<script setup>
import { watch } from 'vue'
import Schedule from '../components/schedule.vue'

defineProps({ disabled: { type: Boolean, default: false } })
const config = defineModel('config')

const defaultConfig = {
    "Buss": {
        "Status": 1,
        "Schedule": []
    },
    "Prop": {
        "StoreFlag": 1
    },
    "AIIoTID": "0",
    "OpenFlag": 0,
    "AIIoTType": "1093"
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
        <a-form-item label="业务开启:">
            <a-switch v-model:checked="config.Buss.Status" :checked-value="1" :un-checked-value="0" />
        </a-form-item>

        <a-form-item label="离线监控是否开启:">
            <a-switch v-model:checked="config.OpenFlag" :checked-value="1" :un-checked-value="0" />
        </a-form-item>

        <a-form-item label="后台是否存储事件:">
            <a-switch v-model:checked="config.Prop.StoreFlag" :checked-value="1" :un-checked-value="0" />
        </a-form-item>

        <a-divider />

        <a-form-item label="定时设置:">
            <Schedule v-model="config.Buss.Schedule" :disabled="disabled" />
        </a-form-item>
    </a-form>
</template>

<style scoped></style>

<script setup>
import { watch } from 'vue'
import FeedSchedule from '../components/feedSchedule.vue'

defineProps({ disabled: { type: Boolean, default: false } })
const config = defineModel('config')

const defaultConfig = {
    "AutoFeedSwitch": "1",
    "FeedSpeed": "5",
    "TotalVolume": "12",
    "CurVolume": "0",
    "FeedSchedule": []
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
        <a-form-item label="自动喂食开关:">
            <a-switch v-model:checked="config.AutoFeedSwitch" checked-value="1" un-checked-value="0" />
            <span class="ml-12 text-gray-400 text-12">0-关闭，1-开启</span>
        </a-form-item>
        <a-form-item label="宠物喂食速度:">
            <a-input v-model:value="config.FeedSpeed" class="w-200" />
            <span class="ml-12 text-gray-400 text-12">设置值范围：1 ~ 10</span>
        </a-form-item>
        <a-form-item label="食物总量:">
            <a-input v-model:value="config.TotalVolume" class="w-200" />
            <span class="ml-12 text-gray-400 text-12">设置值范围：0 ~ 100</span>
        </a-form-item>
        <a-form-item label="剩余食物份数:">
            <a-input v-model:value="config.CurVolume" class="w-200" />
            <span class="ml-12 text-gray-400 text-12">设置值范围：0 ~ 100</span>
        </a-form-item>
        <a-form-item label="定时设置:">
            <FeedSchedule v-model="config.FeedSchedule" :disabled="disabled" />
        </a-form-item>
    </a-form>
</template>

<style scoped></style>

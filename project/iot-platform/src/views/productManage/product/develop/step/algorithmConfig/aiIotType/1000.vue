<script setup>
import { watch } from 'vue'

defineProps({ disabled: { type: Boolean, default: false } })
const config = defineModel('config')

const defaultConfig = {
    ABILITY: {
        FaceAbility: 0,
        HumanAbility: 0,
        TraceAbility: 0,
        MotionAbility: 0,
    },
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
    <a-form :label-col="{ flex: '120px' }" :disabled="disabled" v-if="config.ABILITY">
        <a-form-item label="人脸检测:">
            <a-radio-group v-model:value="config.ABILITY.FaceAbility">
                <a-radio :value="0">不支持</a-radio>
                <a-radio :value="1">支持</a-radio>
            </a-radio-group>
        </a-form-item>

        <a-form-item label="人形跟踪能力:">
            <a-radio-group v-model:value="config.ABILITY.HumanAbility">
                <a-radio :value="0">不支持</a-radio>
                <a-radio :value="1">支持</a-radio>
            </a-radio-group>
        </a-form-item>

        <a-form-item label="人形追踪:">
            <a-radio-group v-model:value="config.ABILITY.TraceAbility">
                <a-radio :value="0">不支持</a-radio>
                <a-radio :value="1">支持</a-radio>
            </a-radio-group>
        </a-form-item>

        <a-form-item label="运动侦测:">
            <a-radio-group v-model:value="config.ABILITY.MotionAbility">
                <a-radio :value="0">不支持</a-radio>
                <a-radio :value="1">支持</a-radio>
            </a-radio-group>
        </a-form-item>
    </a-form>
</template>

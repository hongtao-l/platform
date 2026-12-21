<script setup>
import { watch } from 'vue'

defineProps({ disabled: { type: Boolean, default: false } })
const config = defineModel('config')

const defaultConfig = {
    GifFlag: 0,
    GifOpenFlag: 0,
    PicType: 1,
    LoopDays: 1,
    RecordType: 1,
    SnapJpgCnt: 0,
    StorageType: 0,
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
    <a-form :label-col="{ flex: '130px' }" :disabled="disabled">
        <a-form-item label="支持动图:">
            <a-radio-group v-model:value="config.GifFlag">
                <a-radio :value="1">是</a-radio>
                <a-radio :value="0">否</a-radio>
            </a-radio-group>
        </a-form-item>

        <a-form-item v-if="config.GifFlag === 1" label="动图开关:">
            <a-radio-group v-model:value="config.GifOpenFlag">
                <a-radio :value="1">开启</a-radio>
                <a-radio :value="0">关闭</a-radio>
            </a-radio-group>
        </a-form-item>

        <a-form-item label="抓图质量:">
            <a-select v-model:value="config.PicType" :options="[{ value: 1, label: '大图' }, { value: 2, label: '小图' }, { value: 4, label: '320*240' }, { value: 8, label: '64*48' }]" class="w-160" />
        </a-form-item>

        <a-form-item label="抓图数量:">
            <a-input-number v-model:value="config.SnapJpgCnt" class="w-160" />
        </a-form-item>

        <a-form-item label="存储时长(天):">
            <a-input-number v-model:value="config.LoopDays" :min="1" class="w-160" />
        </a-form-item>

        <a-form-item label="存储方式:">
            <a-radio-group v-model:value="config.RecordType">
                <a-radio :value="1">事件</a-radio>
                <a-radio :value="2">定时</a-radio>
            </a-radio-group>
        </a-form-item>

        <a-form-item label="存储类型:">
            <a-input-number v-model:value="config.StorageType" :min="0" class="w-160" />
        </a-form-item>
    </a-form>
</template>

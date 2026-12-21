<script setup>
import { watch } from 'vue'

defineProps({ disabled: { type: Boolean, default: false } })
const config = defineModel('config')

const defaultConfig = {
    GifFlag: 0,
    GifOpenFlag: 0,
    PicType: 1,
    LoopDays: 7,
    RecordType: 1,
    SnapJpgCnt: 1,
    StorageType: 0,
    Interval: 30,
    OpenFlag: 1,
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
        <a-form-item label="抓图质量:">
            <a-select v-model:value="config.PicType" class="w-200"
                :options="[{ value: 1, label: '大图' }, { value: 2, label: '小图' }, { value: 4, label: '320*240' }, { value: 8, label: '64*48' }]" />
        </a-form-item>

        <a-form-item label="保存天数:">
            <a-input-number v-model:value="config.LoopDays" :min="1" class="w-200" />
            <span class="ml-8 text-gray-500">天</span>
        </a-form-item>

        <a-form-item label="默认开启:">
            <a-radio-group v-model:value="config.OpenFlag"
                :options="[{ label: '开启', value: 1 }, { label: '关闭', value: 0 }]" />
        </a-form-item>

        <a-form-item label="支持动图:">
            <a-radio-group v-model:value="config.GifFlag"
                :options="[{ label: '是', value: 1 }, { label: '否', value: 0 }]" />
        </a-form-item>

        <a-form-item v-if="config.GifFlag === 1" label="动图开关:">
            <a-radio-group v-model:value="config.GifOpenFlag"
                :options="[{ label: '开启', value: 1 }, { label: '关闭', value: 0 }]" />
        </a-form-item>

        <a-form-item label="抓图数量:">
            <a-input-number v-model:value="config.SnapJpgCnt" :min="1" :max="100" class="w-200" />
        </a-form-item>

        <a-form-item label="抓拍间隔:">
            <a-select v-model:value="config.Interval" class="w-200"
                :options="[{ value: 30, label: '30秒' }, { value: 60, label: '60秒' }]" />
        </a-form-item>

        <a-form-item label="存储方式:">
            <a-radio-group v-model:value="config.RecordType"
                :options="[{ label: '事件', value: 1 }, { label: '定时', value: 2 }]" />
        </a-form-item>

        <a-form-item label="存储类型:">
            <a-radio-group v-model:value="config.StorageType"
                :options="[{ label: '私有格式', value: 0 }, { label: '标准jpg', value: 1 }]" />
        </a-form-item>
    </a-form>
</template>

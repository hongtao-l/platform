<script setup>
import { watch } from 'vue'
import pointList from '../components/pointList.vue'
import { PlusOutlined, DeleteOutlined } from '@antdv-next/icons'

defineProps({ disabled: { type: Boolean, default: false } })
const config = defineModel('config', { default: () => ({}) })
const defaultConfig = {
    "Status": 1,
    "OSDStatus": 0,
    "CalcStatus": 1,
    "DetectArea": [],
    "CalcInterval": "60"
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
function addDetectArea() {
    config.value.DetectArea.push({ DoorLine: [], Area: [] })
}

function removeDetectArea(index) {
    config.value.DetectArea.splice(index, 1)
}
</script>

<template>
    <a-form :label-col="{ flex: '120px' }" :disabled="disabled">
        <a-form-item label="统计间隔:">
            <a-input v-model:value="config.CalcInterval" class="w-200">
                <template #addonAfter>秒</template>
            </a-input>
        </a-form-item>
        <a-form-item label="OSD水印:">
            <a-switch v-model:checked="config.OSDStatus" :checked-value="1" :un-checked-value="0" />
        </a-form-item>
        <a-form-item label="上报:">
            <a-switch v-model:checked="config.CalcStatus" :checked-value="1" :un-checked-value="0" />
        </a-form-item>

        <a-divider />

        <div class="flex items-center justify-between mb-12">
            <span class="font-bold text-14">检测区域 (DetectArea)</span>
            <a-button type="primary" size="small" @click="addDetectArea" :disabled="disabled">
                <template #icon><PlusOutlined /></template>添加区域
            </a-button>
        </div>

        <div v-for="(item, idx) in config.DetectArea" :key="idx" class="detect-area-card mb-16">
            <div class="flex items-center justify-between mb-8">
                <span class="font-bold text-13">区域 {{ idx + 1 }}</span>
                <a-button type="link" danger :disabled="disabled" @click="removeDetectArea(idx)">
                    <template #icon><DeleteOutlined /></template>删除
                </a-button>
            </div>
            <a-form-item label="门线(DoorLine):">
                <pointList v-model="item.DoorLine" :disabled="disabled" />
            </a-form-item>
            <a-form-item label="区域(Area):">
                <pointList v-model="item.Area" :disabled="disabled" />
            </a-form-item>
        </div>
    </a-form>
</template>

<style scoped>
.detect-area-card {
    border: 1px solid #e4e7ed;
    border-radius: 6px;
    padding: 12px;
    background: #fafafa;
}
</style>

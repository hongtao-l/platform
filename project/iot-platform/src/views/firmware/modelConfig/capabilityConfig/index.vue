<template>
    <a-tabs type="card" v-model:active-key="activeTab" :items="tabItems">
        <template #contentRender="{ item }">
            <Device v-if="item.key === '0'" ref="deviceRef" :product-info="productInfo" />
            <Lens v-else-if="item.key === '1'" ref="lensRef" :product-info="productInfo" />
            <Microphone v-else-if="item.key === '2'" ref="microphoneRef" :product-info="productInfo" />
            <Horn v-else-if="item.key === '4'" ref="hornRef" :product-info="productInfo" />
            <CloudSnapshot v-else-if="item.key === '5'" ref="cloudSnapshotRef" :product-info="productInfo" />
        </template>
    </a-tabs>
</template>

<script setup>
import { ref } from 'vue'
import Device from './device.vue'
import Horn from './horn.vue'
import Lens from './lens.vue'
import Microphone from './microphone.vue'
import CloudSnapshot from './cloudSnapshot.vue'

const { productInfo = {}, disabled = false } = defineProps(["productInfo", "disabled"])

const activeTab = ref('0')

const tabItems = [
    { key: '0', label: '设备能力' },
    { key: '1', label: '镜头配置' },
    { key: '2', label: '麦克风配置' },
    { key: '4', label: '喇叭配置' },
    { key: '5', label: '云端抓图' },
]

// 5 个 Tab 子组件 ref（聚合保存）
const deviceRef = ref(null)
const lensRef = ref(null)
const microphoneRef = ref(null)
const hornRef = ref(null)
const cloudSnapshotRef = ref(null)

// 聚合保存：逐个 await 各 Tab 子组件 saveConfig（严格串行，防止并发覆盖）
async function saveConfig() {
    const saves = [
        deviceRef.value?.saveConfig,
        lensRef.value?.saveConfig,
        microphoneRef.value?.saveConfig,
        hornRef.value?.saveConfig,
        cloudSnapshotRef.value?.saveConfig,
    ]
    for (const fn of saves) {
        if (fn) await fn()
    }
}

// 对外暴露聚合保存函数（由壳组件统一收集，保存物模型配置后不切换 tab）
defineExpose({ saveConfig })
</script>

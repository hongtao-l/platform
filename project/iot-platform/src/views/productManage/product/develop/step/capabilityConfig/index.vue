<template>
    <a-tabs type="card" v-model:active-key="activeTab" :items="tabItems">
        <template #contentRender="{ item }">
            <template v-if="item.key === 'network'">
                <Network :product-info="productInfo" />
            </template>
            <template v-else-if="item.key === 'device'">
                <Device ref="deviceRef" :product-info="productInfo" />
            </template>
            <template v-else-if="item.key === 'lens'">
                <Lens ref="lensRef" :product-info="productInfo" />
            </template>
            <template v-else-if="item.key === 'snapshot'">
                <Snapshot ref="snapshotRef" :product-info="productInfo" />
            </template>
        </template>
    </a-tabs>
</template>

<script setup>
import { ref, reactive, provide } from 'vue'
import Network from './network.vue'
import Device from './device.vue'
import Lens from './lens.vue'
import Snapshot from './snapshot.vue'

const { productInfo = {}, disabled = false } = defineProps(["productInfo", "disabled"])

const activeTab = ref('network')

// 「网络信息」与「设备能力」共享的网络字段（随 configType=1 的 DeviceInfo 一起加载/保存）
// 所有 Tab 强制渲染，保证保存时各子组件均已挂载
const networkConfig = reactive({
    SupportNetAccessMode: [],
    DualFrequencyAbility: 0,
    SupportConfigNetMode: [],
    isSupportHotspotPasswordSet: 0,
    PriorConfigNetMode: null,
})
provide('capabilityNetworkConfig', networkConfig)

// 网络信息 + 「设备能力」「镜头配置」「云端抓图」；喇叭/麦克风配置项已合并到「设备能力」平铺列表中
const tabItems = [
    { key: 'network', label: '网络信息', forceRender: true },
    { key: 'device', label: '设备能力', forceRender: true },
    { key: 'lens', label: '镜头配置', forceRender: true },
    { key: 'snapshot', label: '云端抓图', forceRender: true },
]

const deviceRef = ref(null)
const lensRef = ref(null)
const snapshotRef = ref(null)

// 聚合保存：逐个 await 各 Tab 子组件 saveConfig（严格串行，防止并发覆盖）
async function saveConfig() {
    const saves = [
        deviceRef.value?.saveConfig,
        lensRef.value?.saveConfig,
        snapshotRef.value?.saveConfig,
    ]
    for (const fn of saves) {
        if (fn) await fn()
    }
}

// 对外暴露聚合保存函数（按钮 DOM 已删除，由壳组件 ref 统一调用）
defineExpose({ saveConfig })
</script>

<style scoped></style>

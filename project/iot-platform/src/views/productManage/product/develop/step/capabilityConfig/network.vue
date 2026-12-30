<template>
    <div class="network-config-container">
        <a-form :disabled="disabled">
            <a-table
                class="cap-config-table"
                :data-source="configRows"
                :columns="columns"
                :pagination="false"
                row-key="key"
                bordered
                size="small"
                :scroll="{ x: 760 }"
            >
                <template #bodyCell="{ column, record }">
                    <template v-if="column.key === 'name'">
                        <span class="cap-name">{{ record.name }}</span>
                    </template>
                    <template v-else-if="column.key === 'control'">
                        <a-checkbox-group v-if="record.key === 'SupportNetAccessMode'"
                            v-model:value="networkConfig.SupportNetAccessMode" :options="optNetAccessMode"
                            @change="handleNetAccessChange" />
                        <a-radio-group v-else-if="record.key === 'DualFrequencyAbility'"
                            v-model:value="networkConfig.DualFrequencyAbility" :options="optYesNo" />
                        <a-checkbox-group v-else-if="record.key === 'SupportConfigNetMode'"
                            v-model:value="networkConfig.SupportConfigNetMode" :options="optConfigNetMode"
                            @change="handleConfigNetChange" />
                        <a-select v-else-if="record.key === 'PriorConfigNetMode'"
                            v-model:value="priorConfigNetModeProxy" style="width: 200px"
                            :options="priorConfigNetModeOptions" />
                        <a-radio-group v-else-if="record.key === 'isSupportHotspotPasswordSet'"
                            v-model:value="networkConfig.isSupportHotspotPasswordSet" :options="optYesNo" />
                    </template>
                </template>
            </a-table>
        </a-form>
    </div>
</template>

<script setup>
import { computed, inject } from 'vue'

const productDevelopCtx = inject('productDevelop', { disabled: null })
const disabled = productDevelopCtx.disabled

// 与「设备能力」Tab 共享的网络信息配置（随 configType=1 的 DeviceInfo 一起保存）
const networkConfig = inject('capabilityNetworkConfig')

const optYesNo = [
    { label: '否', value: 0 },
    { label: '是', value: 1 },
]
const optNetAccessMode = [
    { label: '有线', value: 1 },
    { label: 'WIFI', value: 2 },
    { label: '移动网络', value: 8 },
]
const optConfigNetMode = [
    { label: 'AP', value: 1 },
    { label: '声音', value: 2 },
    { label: 'smartlink', value: 4 },
    { label: '摄像机识别二维码添加', value: 8 },
    { label: '局域网', value: 16 },
    { label: 'APP扫码添加', value: 32 },
    { label: '蓝牙添加', value: 256 },
]

// 平铺列表列定义：能力项 / 配置
const columns = [
    { title: '能力项', dataIndex: 'name', key: 'name', width: 300 },
    { title: '配置', key: 'control', width: 380 },
]

const hasWifi = computed(() => (networkConfig?.SupportNetAccessMode || []).includes(2))

// 联动项：选中前置项后才展示对应配置行（不置灰）
const configRows = computed(() => {
    const rows = [
        { key: 'SupportNetAccessMode', name: '联网方式' },
    ]
    if (hasWifi.value) {
        rows.push({ key: 'DualFrequencyAbility', name: '是否支持双频路由器(5Ghz)' })
    }
    rows.push({ key: 'SupportConfigNetMode', name: '配网方式' })
    if ((networkConfig?.SupportConfigNetMode || []).length > 0) {
        rows.push({ key: 'PriorConfigNetMode', name: '默认配网方式' })
    }
    if (hasWifi.value) {
        rows.push({ key: 'isSupportHotspotPasswordSet', name: '热点是否支持设置密码' })
    }
    return rows
})

// 默认配网方式：可选项仅来自已勾选的「配网方式」
const priorConfigNetModeOptions = computed(() => {
    const modes = networkConfig?.SupportConfigNetMode || []
    return modes.map(mode => {
        const matched = optConfigNetMode.find(opt => opt.value === mode)
        return { value: mode, label: matched ? matched.label : String(mode) }
    })
})

// 归一化 PriorConfigNetMode 类型，解决 string/number 回显不匹配问题
const priorConfigNetModeProxy = computed({
    get() {
        const val = networkConfig?.PriorConfigNetMode
        return val === null || val === undefined || val === '' ? null : Number(val)
    },
    set(val) {
        if (!networkConfig) return
        networkConfig.PriorConfigNetMode = val === null || val === undefined || val === '' ? null : Number(val)
    }
})

// 取消 WIFI 时：关闭双频能力 & 热点密码能力
function handleNetAccessChange() {
    if (!hasWifi.value) {
        networkConfig.DualFrequencyAbility = 0
        networkConfig.isSupportHotspotPasswordSet = 0
    }
}

// 调整配网方式后，若默认配网方式不在其中则置空
function handleConfigNetChange(modes) {
    const list = modes || []
    if (networkConfig.PriorConfigNetMode !== null && !list.includes(Number(networkConfig.PriorConfigNetMode))) {
        networkConfig.PriorConfigNetMode = null
    }
}
</script>

<style lang="scss" scoped>
.network-config-container {
    position: relative;
    width: 100%;
}

.cap-config-table :deep(.ant-table-thead > tr > th) {
    font-weight: 600;
    color: #475569;
    background: #f8fafc;
}

.cap-name {
    font-size: 13px;
    color: #1e293b;
}
</style>

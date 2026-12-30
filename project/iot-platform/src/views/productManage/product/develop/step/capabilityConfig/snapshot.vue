<template>
    <div class="snapshot-config-container flex flex-col">
        <div class="config-section">
            <a-spin :spinning="loading">
                <a-alert type="warning" :closable="false" class="mb-16"
                    title="云端抓图：该配置会影响设备的报警抓图能力，请谨慎选择" />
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
                                <a-radio-group v-if="record.key === 'OpenFlag'" v-model:value="snapshotConfig.OpenFlag"
                                    :options="optOpen" />
                                <a-radio-group v-else-if="record.key === 'GifFlag'" v-model:value="snapshotConfig.GifFlag"
                                    :options="optYesNoStr" />
                                <a-radio-group v-else-if="record.key === 'GifOpenFlag'"
                                    v-model:value="snapshotConfig.GifOpenFlag" :options="optOpen" />
                                <a-select v-else-if="record.key === 'PicType'" v-model:value="snapshotConfig.PicType"
                                    style="width: 160px" :options="optPicType" />
                                <a-input-number v-else-if="record.key === 'LoopDays'" v-model:value="snapshotConfig.LoopDays"
                                    :min="1" :disabled="disabled || appStore.isCompany" style="width: 160px" />
                                <a-radio-group v-else-if="record.key === 'RecordType'" v-model:value="snapshotConfig.RecordType"
                                    :options="optRecordType" />
                                <a-radio-group v-else-if="record.key === 'StorageType'"
                                    v-model:value="snapshotConfig.StorageType" :options="optStorageType" />
                                <a-input-number v-else-if="record.key === 'SnapJpgCnt'"
                                    v-model:value="snapshotConfig.SnapJpgCnt" :min="1" :max="100" style="width: 160px" />
                                <a-select v-else-if="record.key === 'Interval'" v-model:value="snapshotConfig.Interval"
                                    style="width: 160px" :options="optInterval" />
                            </template>
                        </template>
                    </a-table>
                </a-form>
            </a-spin>
        </div>
    </div>
</template>

<script setup>
import { ref, computed, inject, watch } from 'vue'
import { App } from 'antdv-next'
import { useAppStore } from '@/stores/app.js'

const { message } = App.useApp()
const appStore = useAppStore()

const configType = 7 // 云端抓图

const productDevelopCtx = inject('productDevelop', { disabled: ref(false), ready: ref(false) })
const disabled = productDevelopCtx.disabled
const { saveProductDevelopConfigAPI, getProductDevelopConfigAPI, ready } = productDevelopCtx

const optYesNoStr = [
    { label: '是', value: '1' },
    { label: '否', value: '0' },
]
const optOpen = [
    { label: '开启', value: '1' },
    { label: '关闭', value: '0' },
]
const optPicType = [
    { value: '1', label: '大图' },
    { value: '2', label: '小图' },
    { value: '4', label: '320*240' },
    { value: '8', label: '64*48' },
]
const optRecordType = [
    { value: '1', label: '事件' },
    { value: '2', label: '定时' },
]
const optStorageType = [
    { value: '0', label: '私有格式' },
    { value: '1', label: '标准jpg' },
]
const optInterval = [
    { value: '30', label: '30秒' },
    { value: '60', label: '60秒' },
]

// 平铺列表列定义：能力项 / 配置
const columns = [
    { title: '能力项', dataIndex: 'name', key: 'name', width: 300 },
    { title: '配置', key: 'control', width: 380 },
]

// 云端抓图配置（SnapshotInfo，值均为字符串）
const snapshotConfig = ref({
    GifFlag: "1",
    PicType: "2",
    Interval: "30",
    LoopDays: "1",
    OpenFlag: "1",
    RecordType: "1",
    SnapJpgCnt: "1",
    GifOpenFlag: "0",
    StorageType: "0",
})

// 保留原有已选能力项，保存时原样回传，避免丢失
let snapshotSelectedCapabilities = []

// 联动项：前置项选中后才展示对应配置行（不置灰）
const configRows = computed(() => {
    const rows = [
        { key: 'OpenFlag', name: '默认开启' },
    ]
    if (snapshotConfig.value.OpenFlag === '1') {
        rows.push({ key: 'GifFlag', name: '支持动图' })
        if (snapshotConfig.value.GifFlag === '1') {
            rows.push({ key: 'GifOpenFlag', name: '动图开关' })
        }
        rows.push(
            { key: 'PicType', name: '抓图质量' },
            { key: 'LoopDays', name: '存储时长（天）' },
            { key: 'RecordType', name: '存储方式' },
            { key: 'StorageType', name: '存储格式' },
            { key: 'SnapJpgCnt', name: '抓图数目' },
            { key: 'Interval', name: '抓拍间隔' },
        )
    }
    return rows
})

const loading = ref(false)

function applySnapshotConfig(result) {
    if (!result || result.code !== 0 || !result.data) return
    if (Array.isArray(result.data.capabilitySelectedList)) {
        snapshotSelectedCapabilities = result.data.capabilitySelectedList
    }
    const raw = result.data.configJson
    if (raw && String(raw).trim() !== '') {
        try {
            const parsed = JSON.parse(raw)
            const data = parsed.SnapshotInfo || parsed.Snapshot || parsed
            const stringified = Object.fromEntries(Object.entries(data).map(([k, v]) => [k, String(v)]))
            snapshotConfig.value = { ...snapshotConfig.value, ...stringified }
        } catch (e) { /* ignore */ }
    }
}

async function loadConfig() {
    try {
        loading.value = true
        const result = await getProductDevelopConfigAPI(configType)
        applySnapshotConfig(result)
    } catch (error) {
        console.log(error)
    } finally {
        loading.value = false
    }
}

async function saveConfig() {
    if (loading.value || disabled.value) return
    loading.value = true
    try {
        const snapshotRes = await saveProductDevelopConfigAPI({
            configType,
            configJson: JSON.stringify({ SnapshotInfo: { ...snapshotConfig.value } }),
            capabilitySelectedList: snapshotSelectedCapabilities,
        })
        if (snapshotRes?.code !== 0) {
            message.error(snapshotRes?.message || '云端抓图配置保存失败')
        }
    } catch (error) {
        console.log(error)
        message.error('保存失败，请重试')
    } finally {
        loading.value = false
    }
}

watch(ready, (val) => {
    if (val) loadConfig()
}, { immediate: true })

defineExpose({ saveConfig })
</script>

<style scoped>
.snapshot-config-container {
    position: relative;
    width: 100%;
}

.config-section {
    margin-bottom: 16px;
    padding: 16px;
    background: #fafbfc;
    border-radius: 8px;
    border: 1px solid #e4e7ed;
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

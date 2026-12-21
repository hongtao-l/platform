<script setup>
import { watch, ref, computed } from 'vue'
import { ArrowUpOutlined, ArrowDownOutlined, CloseOutlined, PlusOutlined } from '@antdv-next/icons'

const props = defineProps({
    disabled: { type: Boolean, default: false },
    serviceId: { type: [Number, String], default: '' },
})
const config = defineModel('config')

const STORAGE_ABILITY_MAP = Object.fromEntries(
    (import.meta.env.VITE_SERVICE_STORAGE_ABILITY || '').split(',').filter(Boolean).map(item => {
        const [sid, ability] = item.split(':')
        return [sid.trim(), Number(ability)]
    })
)

const storageDisabled = ref(true)

// NVR录制路数：后端约定 string 类型，页面以数字输入，写入时转回字符串
const channelCount = computed({
    get: () => {
        const v = config.value?.ChannelCount
        if (v === undefined || v === null || v === '') return 0
        return Number(v)
    },
    set: (val) => {
        if (config.value) config.value.ChannelCount = String(val ?? 0)
    },
})

const defaultConfig = {
    StorageAbility: 0,
    StorageList: [],
    StreamID: 0,
    Duration: 30,
    ChannelCount: '0',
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
watch(() => props.serviceId, (serviceId) => {
    const ability = STORAGE_ABILITY_MAP[String(serviceId)]
    if (ability !== undefined) {
        storageDisabled.value = false
        if (config.value) config.value.StorageAbility = ability
    } else {
        storageDisabled.value = true
    }
}, { immediate: true })

function addStorageItem() {
    config.value.StorageList.push({ LoopDays: '0', RecordType: '1' })
}

function removeStorageItem(index) {
    config.value.StorageList.splice(index, 1)
}

function moveUp(index) {
    if (index === 0) return
    const list = config.value.StorageList
    ;[list[index - 1], list[index]] = [list[index], list[index - 1]]
}

function moveDown(index) {
    const list = config.value.StorageList
    if (index === list.length - 1) return
    ;[list[index], list[index + 1]] = [list[index + 1], list[index]]
}
</script>

<template>
    <a-form :label-col="{ flex: '180px' }" :disabled="disabled">
        <a-form-item label="默认报警录制最大时长(秒):">
            <a-input-number v-model:value="config.Duration" :min="0" class="w-200" />
        </a-form-item>

        <a-form-item label="录制码流:">
            <a-select v-model:value="config.StreamID" class="w-160"
                :options="[{ value: 0, label: '主码流(码流ID: 0)' }, { value: 1, label: '子码流(码流ID: 1)' }, { value: 2, label: '次码流(码流ID: 2)' }]" />
        </a-form-item>

        <a-form-item label="NVR录制路数:">
            <a-input-number v-model:value="channelCount" :min="0" :max="32" class="w-200" />
        </a-form-item>

        <a-form-item label="存储列表:">
            <div class="storage-table">
                <div class="storage-table-header">
                    <span class="col-index">#</span>
                    <span class="col-days">存储天数</span>
                    <span class="col-type">存储方式</span>
                    <span class="col-actions">操作</span>
                </div>
                <div v-for="(item, index) in config.StorageList" :key="index" class="storage-table-row">
                    <span class="col-index">{{ index + 1 }}</span>
                    <span class="col-days">
                        <a-input-number v-model:value="item.LoopDays" :min="0" class="w-full" />
                    </span>
                    <span class="col-type">
                        <a-select v-model:value="item.RecordType" class="w-full"
                            :options="[{ value: '1', label: '全天' }, { value: '2', label: '事件' }]" />
                    </span>
                    <span class="col-actions">
                        <ArrowUpOutlined class="action-icon" title="上移" @click="moveUp(index)" />
                        <ArrowDownOutlined class="action-icon" title="下移" @click="moveDown(index)" />
                        <CloseOutlined class="action-icon action-delete" title="删除" @click="removeStorageItem(index)" />
                    </span>
                </div>
                <div class="storage-table-footer" @click="addStorageItem">
                    <PlusOutlined /> 添加
                </div>
            </div>
        </a-form-item>
        <!-- 老平台迁移功能 默认禁用，联动套餐模板外层功能 -->
        <a-form-item label="云存能力:">
            <a-select :disabled="storageDisabled" v-model:value="config.StorageAbility" class="w-160"
                :options="[{ value: 0, label: '不支持' }, { value: 1, label: '全天' }, { value: 2, label: '事件' }]" />
        </a-form-item>
    </a-form>
</template>

<style scoped>
.storage-table {
    width: 480px;
    border: 1px solid #e4e7ed;
    border-radius: 6px;
    overflow: hidden;
}

.storage-table-header,
.storage-table-row {
    display: flex;
    align-items: center;
    padding: 0 12px;
    gap: 8px;
}

.storage-table-header {
    background: #f5f7fa;
    height: 38px;
    font-size: 13px;
    color: #606266;
    font-weight: 500;
    border-bottom: 1px solid #e4e7ed;
}

.storage-table-row {
    height: 52px;
    border-bottom: 1px solid #f0f0f0;
    transition: background 0.15s;
}

.storage-table-row:last-of-type {
    border-bottom: none;
}

.storage-table-row:hover {
    background: #fafafa;
}

.col-index {
    width: 32px;
    text-align: center;
    color: #909399;
    font-size: 13px;
    flex-shrink: 0;
}

.col-days {
    flex: 1;
}

.col-type {
    flex: 1;
}

.col-actions {
    width: 72px;
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 8px;
    flex-shrink: 0;
}

.action-icon {
    cursor: pointer;
    color: #c0c4cc;
    font-size: 15px;
    transition: color 0.15s;
}

.action-icon:hover {
    color: #409eff;
}

.action-delete:hover {
    color: #f56c6c;
}

.storage-table-footer {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 4px;
    height: 40px;
    cursor: pointer;
    color: #909399;
    font-size: 13px;
    background: #fafafa;
    border-top: 1px dashed #e4e7ed;
    transition: color 0.15s, background 0.15s;
}

.storage-table-footer:hover {
    color: #409eff;
    background: #ecf5ff;
}
</style>

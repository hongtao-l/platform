<script setup>
import { watch } from 'vue'
import { CloseOutlined, PlusOutlined } from '@antdv-next/icons'

defineProps({ disabled: { type: Boolean, default: false } })
const config = defineModel('config')

const albumTypeOptions = [
    { label: '常规', value: '1' },
    { label: '老人', value: '2' },
    { label: '儿童', value: '3' },
    { label: '宠物', value: '4' },
]

const defaultConfig = {
    AlbumList: [],
    TimerPolicys: [],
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
function addAlbum() {
    config.value.AlbumList.push({ OpenFlag: '0', AlbumType: '1' })
}
function removeAlbum(index) {
    config.value.AlbumList.splice(index, 1)
}

function addTimerPolicy() {
    config.value.TimerPolicys.push({
        PolicyID: '101100',
        OpenFlag: '0',
        Week: '127',
        StartTime: '0',
        EndTime: '86400',
    })
}
function removeTimerPolicy(index) {
    config.value.TimerPolicys.splice(index, 1)
}
</script>

<template>
    <a-form :label-col="{ flex: '120px' }" :disabled="disabled">
        <div class="section-title">相册品类</div>
        <div class="config-table">
            <div class="config-table-header">
                <span class="col-idx">#</span>
                <span class="col-main">品类</span>
                <span class="col-flag">是否开启</span>
                <span class="col-act">操作</span>
            </div>
            <div v-for="(item, index) in config.AlbumList" :key="'a' + index" class="config-table-row">
                <span class="col-idx">{{ index + 1 }}</span>
                <span class="col-main">
                    <a-select v-model:value="item.AlbumType" class="w-full" :options="albumTypeOptions" />
                </span>
                <span class="col-flag">
                    <a-switch v-model:checked="item.OpenFlag" checked-value="1" un-checked-value="0" />
                </span>
                <span class="col-act">
                    <CloseOutlined v-if="!disabled" class="act-icon act-delete" @click="removeAlbum(index)" />
                </span>
            </div>
            <div v-if="!disabled" class="config-table-footer" @click="addAlbum">
                <PlusOutlined /> 添加品类
            </div>
        </div>

        <div class="section-title mt-24">定时策略</div>
        <div class="config-table">
            <div class="config-table-header">
                <span class="col-idx">#</span>
                <span class="col-sm">策略ID</span>
                <span class="col-sm">开启</span>
                <span class="col-sm">Week</span>
                <span class="col-sm">开始时间</span>
                <span class="col-sm">结束时间</span>
                <span class="col-act">操作</span>
            </div>
            <div v-for="(item, index) in config.TimerPolicys" :key="'t' + index" class="config-table-row">
                <span class="col-idx">{{ index + 1 }}</span>
                <span class="col-sm"><a-input v-model:value="item.PolicyID" disabled class="w-full" /></span>
                <span class="col-sm">
                    <a-radio-group v-model:value="item.OpenFlag">
                        <a-radio value="1">开</a-radio>
                        <a-radio value="0">关</a-radio>
                    </a-radio-group>
                </span>
                <span class="col-sm"><a-input v-model:value="item.Week" class="w-full" /></span>
                <span class="col-sm"><a-input v-model:value="item.StartTime" class="w-full" /></span>
                <span class="col-sm"><a-input v-model:value="item.EndTime" class="w-full" /></span>
                <span class="col-act">
                    <CloseOutlined v-if="!disabled" class="act-icon act-delete" @click="removeTimerPolicy(index)" />
                </span>
            </div>
            <div v-if="!disabled" class="config-table-footer" @click="addTimerPolicy">
                <PlusOutlined /> 添加策略
            </div>
        </div>
    </a-form>
</template>

<style scoped>
.section-title {
    font-size: 15px;
    font-weight: 600;
    color: #303133;
    margin-bottom: 12px;
}
.config-table {
    width: 100%;
    border: 1px solid #e4e7ed;
    border-radius: 6px;
    overflow: hidden;
    margin-bottom: 8px;
}
.config-table-header,
.config-table-row {
    display: flex;
    align-items: center;
    padding: 0 12px;
    gap: 8px;
}
.config-table-header {
    background: #f5f7fa;
    height: 38px;
    font-size: 13px;
    color: #606266;
    font-weight: 500;
    border-bottom: 1px solid #e4e7ed;
}
.config-table-row {
    min-height: 52px;
    padding-top: 8px;
    padding-bottom: 8px;
    border-bottom: 1px solid #f0f0f0;
    transition: background 0.15s;
}
.config-table-row:last-of-type { border-bottom: none; }
.config-table-row:hover { background: #fafafa; }
.col-idx {
    width: 32px;
    text-align: center;
    color: #909399;
    font-size: 13px;
    flex-shrink: 0;
}
.col-main { flex: 1; }
.col-flag { width: 100px; flex-shrink: 0; }
.col-sm { flex: 1; min-width: 0; }
.col-act {
    width: 48px;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
}
.act-icon {
    cursor: pointer;
    color: #c0c4cc;
    font-size: 15px;
    transition: color 0.15s;
}
.act-delete:hover { color: #f56c6c; }
.config-table-footer {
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
.config-table-footer:hover {
    color: #409eff;
    background: #ecf5ff;
}
.w-full { width: 100%; }
</style>

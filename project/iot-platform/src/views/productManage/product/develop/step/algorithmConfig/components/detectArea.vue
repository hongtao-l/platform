<script setup>
import { CloseOutlined, PlusOutlined, DeleteOutlined } from '@antdv-next/icons'

defineProps({ disabled: { type: Boolean, default: false } })
const list = defineModel({ default: () => [] })

function addRegion() {
    const maxId = list.value.reduce((m, r) => Math.max(m, Number(r.RegionID) || 0), 0)
    list.value.push({ RegionID: String(maxId + 1), RegionPoints: [{ x: '0.00', y: '0.00' }] })
}

function removeRegion(index) {
    list.value.splice(index, 1)
}

function isDuplicateId(rIndex) {
    const id = list.value[rIndex]?.RegionID
    if (!id) return false
    return list.value.some((r, i) => i !== rIndex && r.RegionID === id)
}

function addPoint(region) {
    region.RegionPoints.push({ x: '0.00', y: '0.00' })
}

function removePoint(region, pIndex) {
    region.RegionPoints.splice(pIndex, 1)
}
</script>

<template>
    <div class="detect-area-wrap">
        <div v-for="(region, rIndex) in list" :key="region.RegionID" class="region-card">
            <div class="region-header">
                <div class="region-id-wrap">
                    <span class="region-id-label">区域ID:</span>
                    <a-input size="small" v-model:value="region.RegionID" :disabled="disabled" class="region-id-input"
                        placeholder="ID" />
                    <span v-if="isDuplicateId(rIndex)" class="region-id-error">ID重复</span>
                </div>
                <div class="region-actions">
                    <a-button type="link" :disabled="disabled" @click="addPoint(region)">
                        <template #icon><PlusOutlined /></template>添加点位
                    </a-button>
                    <a-button type="link" danger :disabled="disabled" @click="removeRegion(rIndex)">
                        <template #icon><DeleteOutlined /></template>删除区域
                    </a-button>
                </div>
            </div>
            <div class="point-table">
                <div class="point-header">
                    <span class="col-idx">#</span>
                    <span class="col-coord">X</span>
                    <span class="col-coord">Y</span>
                    <span class="col-act">操作</span>
                </div>
                <div v-for="(point, pIndex) in region.RegionPoints" :key="pIndex" class="point-row">
                    <span class="col-idx">{{ pIndex + 1 }}</span>
                    <span class="col-coord">
                        <a-input v-model:value="point.x" :disabled="disabled" placeholder="0.00" />
                    </span>
                    <span class="col-coord">
                        <a-input v-model:value="point.y" :disabled="disabled" placeholder="0.00" />
                    </span>
                    <span class="col-act">
                        <CloseOutlined v-if="region.RegionPoints.length > 1 && !disabled" class="act-icon act-delete" title="删除"
                            @click="removePoint(region, pIndex)" />
                    </span>
                </div>
            </div>
        </div>

        <div class="add-region-btn" @click="addRegion" v-if="!disabled">
            <PlusOutlined /> 添加区域
        </div>
    </div>
</template>

<style scoped>
.detect-area-wrap {
    width: 100%;
}

.region-card {
    border: 1px solid #e4e7ed;
    border-radius: 6px;
    overflow: hidden;
    margin-bottom: 12px;
}

.region-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 10px 14px;
    background: #f5f7fa;
    border-bottom: 1px solid #e4e7ed;
}

.region-id-wrap {
    display: flex;
    align-items: center;
    gap: 6px;
}

.region-id-label {
    font-size: 14px;
    font-weight: 600;
    color: #303133;
    white-space: nowrap;
}

.region-id-input {
    width: 80px;
}

.region-id-error {
    font-size: 12px;
    color: #f56c6c;
    white-space: nowrap;
}

.region-actions {
    display: flex;
    gap: 12px;
}

.point-table {
    width: 100%;
}

.point-header,
.point-row {
    display: flex;
    align-items: center;
    padding: 0 14px;
    gap: 8px;
}

.point-header {
    height: 34px;
    font-size: 12px;
    color: #909399;
    border-bottom: 1px solid #f0f0f0;
}

.point-row {
    min-height: 44px;
    padding-top: 6px;
    padding-bottom: 6px;
    border-bottom: 1px solid #f0f0f0;
    transition: background 0.15s;
}

.point-row:last-child {
    border-bottom: none;
}

.point-row:hover {
    background: #fafafa;
}

.col-idx {
    width: 32px;
    text-align: center;
    color: #909399;
    font-size: 13px;
    flex-shrink: 0;
}

.col-coord {
    flex: 1;
    min-width: 0;
}

.col-act {
    width: 40px;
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

.act-delete:hover {
    color: #f56c6c;
}

.add-region-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 4px;
    height: 40px;
    cursor: pointer;
    color: #909399;
    font-size: 13px;
    border: 1px dashed #e4e7ed;
    border-radius: 6px;
    transition: color 0.15s, background 0.15s, border-color 0.15s;
}

.add-region-btn:hover {
    color: #409eff;
    background: #ecf5ff;
    border-color: #409eff;
}
</style>

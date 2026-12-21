<script setup>
import { CloseOutlined, PlusOutlined } from '@antdv-next/icons'

defineProps({ disabled: { type: Boolean, default: false } })
const list = defineModel({ default: () => [] })

function addPoint() {
    list.value.push({ x: '0.00', y: '0.00' })
}

function removePoint(index) {
    list.value.splice(index, 1)
}
</script>

<template>
    <div class="point-list-wrap">
        <div class="point-table">
            <div class="point-header">
                <span class="col-idx">#</span>
                <span class="col-coord">X</span>
                <span class="col-coord">Y</span>
                <span class="col-act">操作</span>
            </div>
            <div v-for="(point, index) in list" :key="index" class="point-row">
                <span class="col-idx">{{ index + 1 }}</span>
                <span class="col-coord">
                    <a-input v-model:value="point.x" :disabled="disabled" placeholder="0.00" />
                </span>
                <span class="col-coord">
                    <a-input v-model:value="point.y" :disabled="disabled" placeholder="0.00" />
                </span>
                <span class="col-act">
                    <CloseOutlined v-if="list.length > 1 && !disabled" class="act-icon act-delete" title="删除"
                        @click="removePoint(index)" />
                </span>
            </div>
        </div>

        <div class="add-point-btn" @click="addPoint" v-if="!disabled">
            <PlusOutlined /> 添加点位
        </div>
    </div>
</template>

<style scoped>
.point-list-wrap {
    width: 100%;
}

.point-table {
    border: 1px solid #e4e7ed;
    border-radius: 6px;
    overflow: hidden;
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
    background: #f5f7fa;
    border-bottom: 1px solid #e4e7ed;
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

.add-point-btn {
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
    margin-top: 12px;
    transition: color 0.15s, background 0.15s, border-color 0.15s;
}

.add-point-btn:hover {
    color: #409eff;
    background: #ecf5ff;
    border-color: #409eff;
}
</style>

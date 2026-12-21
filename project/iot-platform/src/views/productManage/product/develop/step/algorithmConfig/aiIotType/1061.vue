<script setup>
import { watch } from 'vue'
import { CloseOutlined, PlusOutlined } from '@antdv-next/icons'

defineProps({ disabled: { type: Boolean, default: false } })
const config = defineModel('config')

const algorithmOptions = [
  { value: 1, label: '移动检测' },
  { value: 2, label: '人形检测' },
  { value: 3, label: '人脸检测' },
  { value: 4, label: '人脸识别' },
  { value: 10, label: '鸟类识别' },
  { value: 11, label: '松鼠识别' },
  { value: 12, label: '区域闯入' },
  { value: 13, label: '区域离开' },
  { value: 14, label: '逗留提醒' },
  { value: 15, label: '人流统计' },
  { value: 18, label: '手势呼叫' },
  { value: 19, label: '定时提醒' },
]

const baseAlgorithmOptions = [
  { value: null, label: '无' },
  { value: 1, label: '移动检测' },
]

const workTypeOptions = [
  { value: 1, label: '云端' },
  { value: 2, label: '本地' },
  { value: 3, label: '云端和本地结合' },
]

const defaultConfig = {
  Algorithms: [],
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
function addAlgorithm() {
  config.value.Algorithms.push({
    AlgorithmID: 1,
    BaseAlgorithm: 1,
    WorkType: 1,
  })
}

function removeAlgorithm(index) {
  config.value.Algorithms.splice(index, 1)
}
</script>

<template>
  <a-form :label-col="{ flex: '150px' }" :disabled="disabled">
    <div class="section-title">算法列表</div>
    <div class="config-table">
      <div class="config-table-header">
        <span class="col-idx">#</span>
        <span class="col-main">算法</span>
        <span class="col-main">关联基础算法</span>
        <span class="col-main">工作方式</span>
        <span class="col-act">操作</span>
      </div>
      <div
        v-for="(item, index) in config.Algorithms"
        :key="index"
        class="config-table-row"
      >
        <span class="col-idx">{{ index + 1 }}</span>
        <span class="col-main">
          <a-select v-model:value="item.AlgorithmID" class="w-full" :options="algorithmOptions" />
        </span>
        <span class="col-main">
          <a-select v-model:value="item.BaseAlgorithm" class="w-full" :options="baseAlgorithmOptions" />
        </span>
        <span class="col-main">
          <a-select v-model:value="item.WorkType" class="w-full" :options="workTypeOptions" />
        </span>
        <span class="col-act">
          <CloseOutlined
            v-if="!disabled"
            class="act-icon act-delete"
            @click="removeAlgorithm(index)"
          />
        </span>
      </div>
      <div v-if="!disabled" class="config-table-footer" @click="addAlgorithm">
        <PlusOutlined /> 添加算法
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

.config-table-row:last-of-type {
  border-bottom: none;
}

.config-table-row:hover {
  background: #fafafa;
}

.col-idx {
  width: 32px;
  text-align: center;
  color: #909399;
  font-size: 13px;
  flex-shrink: 0;
}

.col-main {
  flex: 1;
}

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

.act-delete:hover {
  color: #f56c6c;
}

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

.w-full {
  width: 100%;
}

.w-240 {
  width: 240px;
}
</style>

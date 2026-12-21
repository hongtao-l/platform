<template>
  <a-form :model="form" ref="formRef" layout="inline">
    <a-form-item name="modulePaths">
      <a-cascader
        v-model:value="form.modulePaths"
        :options="moduleTree"
        :field-names="{ label: 'label', value: 'value', children: 'children' }"
        multiple
        :show-checked-strategy="SHOW_CHILD"
        placeholder="请选择操作模块"
        allow-clear
        show-search
        :max-tag-count="2"
        style="width: 240px"
      />
    </a-form-item>
    <a-form-item name="operator">
      <a-input v-model:value="form.operator" placeholder="请输入操作人姓名/账号" allow-clear style="width: 160px" />
    </a-form-item>
    <a-form-item name="operationTypes">
      <a-select v-model:value="form.operationTypes" mode="multiple" :max-tag-count="2"
        placeholder="请选择操作类型" allow-clear style="width: 200px" :options="opTypeOptions" />
    </a-form-item>
    <a-form-item name="timeRange">
      <a-range-picker :placeholder="['开始时间', '结束时间']"
        v-model:value="form.timeRange"
        value-format="X"
        style="width: 280px"
      />
    </a-form-item>
    <a-form-item name="targetObject">
      <a-input v-model:value="form.targetObject" placeholder="请输入操作对象名称/ID" allow-clear style="width: 160px" />
    </a-form-item>
    <a-form-item>
      <a-button type="primary" @click="handleSearch">
        <template #icon><SearchOutlined /></template>查询
      </a-button>
      <a-button class="ml-8" @click="handleReset">
        <template #icon><ReloadOutlined /></template>重置
      </a-button>
    </a-form-item>
  </a-form>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { Cascader } from 'antdv-next'
import { SearchOutlined, ReloadOutlined } from '@antdv-next/icons'
import dayjs from 'dayjs'
import { getEndTimeStamp } from '@/utils/index.js'

// 多选级联默认 SHOW_PARENT：选中主模块时 value 只回传父级路径，
// 后端按 module_path 精确匹配会查不到子模块日志，故改为 SHOW_CHILD 展开为叶子路径
const SHOW_CHILD = Cascader.SHOW_CHILD

const props = defineProps({
  moduleTree: { type: Array, default: () => [] },
})

const emit = defineEmits(['search', 'reset'])

const formRef = ref(null)

const form = reactive({
  modulePaths: [],
  operator: '',
  operationTypes: [],
  timeRange: [],
  targetObject: '',
})

const opTypeOptions = [
  { label: '创建', value: 'create' },
  { label: '编辑', value: 'edit' },
  { label: '删除', value: 'delete' },
  { label: '状态变更', value: 'status_change' },
  { label: '配置修改', value: 'config_modify' },
]

// value-format="X"：range-picker 直接绑定秒级时间戳数组，无需手动 dayjs 转换
function handleSearch() {
  const params = {}
  // antd multiple cascader 的 value 是完整路径数组（等价 el emitPath:true）
  // 需取每条路径的叶子值，还原 el 原版 emitPath:false 的扁平数组契约
  if (form.modulePaths.length) {
    params.modulePaths = form.modulePaths.map(path => path[path.length - 1])
  }
  if (form.operator) params.operator = form.operator
  if (form.operationTypes.length) params.operationTypes = form.operationTypes
  if (form.timeRange?.length === 2) {
    params.startTime = parseInt(form.timeRange[0])
    params.endTime = getEndTimeStamp(form.timeRange[1])
  }
  if (form.targetObject) params.targetObject = form.targetObject
  emit('search', params)
}

function handleReset() {
  form.modulePaths = []
  form.operator = ''
  form.operationTypes = []
  form.timeRange = []
  form.targetObject = ''
  emit('reset')
}
</script>

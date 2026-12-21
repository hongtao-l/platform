<template>
  <div class="value-def">
    <a-form-item label="数据类型" required>
      <a-select
        v-model:value="model.dataType"
        :options="DATA_TYPE_OPTIONS"
        style="width: 200px"
        @change="handleDataTypeChange"
      />
    </a-form-item>

    <template v-if="showAccessMode && model.dataType !== 'struct'">
      <a-form-item label="读写模式">
        <a-select v-model:value="model.accessMode" :options="ACCESS_MODE_OPTIONS" style="width: 200px" />
      </a-form-item>
    </template>

    <template v-if="model.dataType === 'enum'">
      <a-form-item label="枚举值" required>
        <div class="stack">
          <div v-for="(item, index) in model.enum" :key="index" class="row">
            <a-input v-model:value="item.name" placeholder="枚举名称" style="width: 200px" />
            <a-input-number v-model:value="item.value" placeholder="枚举值" style="width: 140px" />
            <a-button type="link" danger @click="model.enum.splice(index, 1)">删除</a-button>
          </div>
          <a-button type="dashed" size="small" @click="model.enum.push({ name: '', value: 0 })">+ 添加枚举值</a-button>
        </div>
      </a-form-item>
      <a-form-item v-if="allowDefault" label="默认值">
        <a-select
          v-model:value="model.defaultValue"
          :options="enumDefaultOptions"
          allow-clear
          placeholder="请选择默认值"
          style="width: 260px"
        />
      </a-form-item>
    </template>

    <template v-if="model.dataType === 'int' || model.dataType === 'double'">
      <a-form-item label="取值范围">
        <div class="row">
          <a-input-number v-model:value="model.min" placeholder="最小值" style="width: 160px" />
          <span class="sep">~</span>
          <a-input-number v-model:value="model.max" placeholder="最大值" style="width: 160px" />
          <a-input-number
            v-model:value="model.step"
            :placeholder="model.dataType === 'double' ? '步长（默认 0.1）' : '步长（默认 1）'"
            style="width: 170px"
          />
        </div>
      </a-form-item>
      <a-form-item :label="allowDefault ? '单位 / 默认值' : '单位'">
        <div class="row">
          <a-input v-model:value="model.unit" placeholder="单位" style="width: 160px" />
          <a-input v-if="allowDefault" v-model:value="model.defaultValue" placeholder="默认值" style="width: 200px" />
        </div>
      </a-form-item>
    </template>

    <template v-if="model.dataType === 'string'">
      <a-form-item label="最大长度">
        <a-input-number v-model:value="model.limit" :min="1" :max="65535" style="width: 200px" />
        <span class="tip">字节</span>
      </a-form-item>
      <a-form-item v-if="allowDefault" label="默认值">
        <a-input v-model:value="model.defaultValue" style="width: 260px" />
      </a-form-item>
    </template>

    <template v-if="model.dataType === 'boolean'">
      <a-form-item v-if="allowDefault" label="默认值">
        <a-radio-group v-model:value="model.defaultValue">
          <a-radio value="true">true</a-radio>
          <a-radio value="false">false</a-radio>
        </a-radio-group>
      </a-form-item>
    </template>

    <template v-if="model.dataType === 'array'">
      <a-form-item label="元素类型 / 最大个数">
        <div class="row">
          <a-select
            v-model:value="model.elementType"
            :options="ELEMENT_TYPE_OPTIONS"
            style="width: 200px"
            @change="handleElementTypeChange"
          />
          <a-input-number
            v-model:value="model.elementCount"
            :min="1"
            :max="1000"
            placeholder="最大个数"
            style="width: 160px"
          />
        </div>
      </a-form-item>
    </template>

    <template v-if="showFields">
      <a-form-item :label="fieldsLabel" required>
        <div class="stack">
          <a-space>
            <a-button type="primary" ghost size="small" @click="fieldsDialogVisible = true">
              {{ fieldsButtonText }}
            </a-button>
            <span class="tip">已配置 {{ (model.fields || []).length }} 个字段</span>
          </a-space>
          <div v-if="fieldSummary" class="field-summary">{{ fieldSummary }}</div>
        </div>
      </a-form-item>
    </template>

    <a-form-item v-if="allowDefault && model.dataType === 'array'" label="默认值">
      <a-textarea
        v-model:value="model.defaultValue"
        :rows="2"
        :placeholder="arrayDefaultPlaceholder"
        style="width: 100%"
      />
    </a-form-item>

    <a-form-item v-if="allowDefault && model.dataType === 'struct'" label="默认值">
      <a-textarea
        v-model:value="model.defaultValue"
        :rows="2"
        placeholder='JSON 对象，字段需与字段列表一致，如 {"osd_id":1}'
        style="width: 100%"
      />
    </a-form-item>

    <a-form-item label="描述">
      <a-input v-model:value="model.description" :maxlength="200" placeholder="0~200 个字符" />
    </a-form-item>

    <StructFieldsDialog
      v-if="showFields"
      v-model:open="fieldsDialogVisible"
      :fields="model.fields || []"
      :existing-keys="existingKeys"
      :title="fieldsDialogTitle"
      @confirm="handleFieldsConfirm"
    />
  </div>
</template>

<script setup>
import { computed, defineAsyncComponent, ref } from 'vue'
import {
  ACCESS_MODE_OPTIONS,
  DATA_TYPE_OPTIONS,
  ELEMENT_TYPE_OPTIONS,
  dataTypeLabel
} from '../utils/paramSchema'

// 字段编辑弹窗内会再次渲染本组件（支持数组/结构体嵌套），异步加载断开循环依赖
const StructFieldsDialog = defineAsyncComponent(() => import('./StructFieldsDialog.vue'))

const props = defineProps({
  model: { type: Object, required: true },
  // 当前参数之外已占用的标识（含各层级字段），用于嵌套字段的重复校验
  existingKeys: { type: Array, default: () => [] },
  // 默认值只允许配置在最外层参数上，字段层不展示
  allowDefault: { type: Boolean, default: true },
  // 仅属性能力项的参数展示读写模式
  showAccessMode: { type: Boolean, default: true }
})

// 结构体型与「数组+结构体元素」共用同一份字段编辑
const showFields = computed(() => props.model.dataType === 'struct'
  || (props.model.dataType === 'array' && props.model.elementType === 'struct'))
const fieldsLabel = computed(() => (props.model.dataType === 'struct' ? '字段列表' : '元素结构'))
const fieldsButtonText = computed(() => (props.model.dataType === 'struct' ? '配置字段' : '配置元素结构'))
const fieldsDialogTitle = computed(() => (props.model.dataType === 'struct'
  ? '配置结构体字段'
  : '配置数组元素结构'))
const fieldSummary = computed(() => (props.model.fields || [])
  .filter(Boolean)
  .map(field => `${field.key || '未命名'}（${dataTypeLabel(field.dataType)}）`)
  .join('、'))

const fieldsDialogVisible = ref(false)

// 枚举默认值只能从已配置的枚举值中选择
const enumDefaultOptions = computed(() => (props.model.enum || []).map(item => ({
  label: `${item.name || item.value}=${item.value}`,
  value: String(item.value)
})))

const arrayDefaultPlaceholder = computed(() => (props.model.elementType === 'struct'
  ? 'JSON 数组，元素为对象，字段需与元素结构一致，如 [{"osd_id":1}]'
  : 'JSON 数组，如 [1,2,3]'))

// 类型切换后旧默认值的数据结构已不成立，清空避免提交脏数据
function handleDataTypeChange() {
  props.model.defaultValue = ''
}

function handleElementTypeChange() {
  props.model.defaultValue = ''
}

function handleFieldsConfirm(fields) {
  // 字段结构变化后，旧的默认值已不对齐，清空避免提交脏数据
  const before = JSON.stringify(props.model.fields || [])
  if (before !== JSON.stringify(fields)) props.model.defaultValue = ''
  props.model.fields = fields
}
</script>

<style scoped>
.row {
  display: flex;
  align-items: center;
  gap: 8px;
}
.stack {
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
}
.sep {
  color: #94a3b8;
}
.tip {
  margin-left: 8px;
  font-size: 11px;
  color: #94a3b8;
}
.field-summary {
  font-size: 12px;
  color: #64748b;
  line-height: 18px;
  word-break: break-all;
}
</style>

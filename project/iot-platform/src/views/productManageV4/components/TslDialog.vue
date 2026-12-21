<template>
  <a-modal
    v-model:open="visible"
    title="查看 TSL"
    :width="760"
    :mask="{ closable: false }"
    destroy-on-hidden
    :footer="null"
  >
    <div class="tsl-meta">
      <span>产品：<b>{{ productName || '—' }}</b></span>
      <span class="divider" />
      <span>类目：<b>{{ categoryName || '—' }}</b></span>
      <span class="divider" />
      <span>属性：<b>{{ propertyCount }}</b> 个</span>
      <span class="divider" />
      <span>服务/事件：<b>{{ serviceEventCount }}</b> 个</span>
    </div>
    <a-alert
      type="info"
      show-icon
      class="tsl-note"
      message="一级键为模块标识符，二级键为能力标识符。属性给出默认值；服务给出指令出参、事件给出上报参数，供设备端实现。"
    />
    <div class="tsl-toolbar">
      <span class="tip">TSL 根据当前能力项实时生成（含未保存修改）</span>
      <a-button size="small" @click="handleCopy">复制</a-button>
    </div>
    <pre class="tsl-code">{{ tslJson }}</pre>
  </a-modal>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { App } from 'antdv-next'
import { parseCapabilityParams } from '@/views/thingModelV4/utils/paramSchema'

const props = defineProps({
  open: { type: Boolean, default: false },
  // 当前页面的能力项（含未保存修改）
  capabilities: { type: Array, default: () => [] },
  productName: { type: String, default: '' },
  categoryName: { type: String, default: '' }
})
const emit = defineEmits(['update:open'])
const { message } = App.useApp()

const propertyCount = computed(() =>
  (props.capabilities || []).filter(item => item && item.capabilityType === 1).length)
const serviceEventCount = computed(() =>
  (props.capabilities || []).filter(item => item && (item.capabilityType === 2 || item.capabilityType === 3)).length)

const visible = ref(false)

// 一级键模块标识、二级键能力项标识，叶子为参数默认值
const tslJson = computed(() => {
  const doc = {}
  ;(props.capabilities || []).forEach(item => {
    if (!item) return
    const moduleKey = item.moduleIdentifier || 'Default'
    if (!doc[moduleKey]) doc[moduleKey] = {}
    doc[moduleKey][item.identifier] = capabilityValue(item)
  })
  return JSON.stringify(doc, null, 2)
})

function capabilityValue(item) {
  const params = parseCapabilityParams(item.params).params
  if (!params.length) return null
  // 单个参数的属性直接输出默认值，其余输出参数对象
  if (item.capabilityType === 1 && params.length === 1) return paramValue(params[0])
  return paramsToObject(params)
}

function paramsToObject(params) {
  const result = {}
  ;(params || []).forEach(param => {
    if (!param || !param.key) return
    result[param.key] = paramValue(param)
  })
  return result
}

function paramValue(param) {
  switch (param.dataType) {
    case 'struct':
      return paramsToObject(param.fields)
    case 'array':
      if (param.defaultValue !== '' && param.defaultValue !== null && param.defaultValue !== undefined) {
        return numberOrDefault(param.defaultValue, [])
      }
      return []
    case 'boolean':
      return isTrue(param.defaultValue) ? 1 : 0
    case 'enum':
      return numberOrDefault(param.defaultValue, param.enum?.[0]?.value ?? 0)
    case 'string':
      return param.defaultValue ?? ''
    case 'int':
    case 'double':
      return numberOrDefault(param.defaultValue, 0)
    default:
      return param.defaultValue ?? ''
  }
}

function isTrue(value) {
  return value === true || value === 1 || value === '1' || value === 'true'
}

function numberOrDefault(value, fallback) {
  if (value === '' || value === null || value === undefined) return fallback
  const num = Number(value)
  return Number.isNaN(num) ? fallback : num
}

watch(
  () => props.open,
  val => {
    visible.value = val
  },
  { immediate: true }
)
watch(visible, val => emit('update:open', val))

async function handleCopy() {
  try {
    await navigator.clipboard.writeText(tslJson.value)
    message.success('已复制')
  } catch (e) {
    message.warning('复制失败，请手动选择文本复制')
  }
}
</script>

<style scoped>
.tsl-meta {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 10px;
  padding: 10px 12px;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  font-size: 12px;
  color: #64748b;
  white-space: nowrap;
  overflow-x: auto;
}
.tsl-meta b {
  color: #0f172a;
  font-weight: 600;
}
.divider {
  width: 1px;
  height: 12px;
  background: #e2e8f0;
}
.tsl-note {
  margin-bottom: 10px;
}
.tsl-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}
.tip {
  font-size: 11px;
  color: #94a3b8;
}
.tsl-code {
  max-height: 520px;
  overflow: auto;
  margin: 0;
  padding: 12px;
  background: #0f172a;
  color: #e2e8f0;
  border-radius: 8px;
  font-size: 12px;
  line-height: 1.6;
  font-family: monospace;
  white-space: pre-wrap;
  word-break: break-all;
}
</style>

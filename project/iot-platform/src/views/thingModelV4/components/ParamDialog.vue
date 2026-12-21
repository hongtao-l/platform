<template>
  <a-modal
    v-model:open="visible"
    :title="dialogTitle"
    :width="860"
    :mask="{ closable: false }"
    destroy-on-hidden
    @ok="handleSubmit"
  >
    <a-form :label-col="{ flex: '110px' }" :model="form">
      <a-form-item :label="nameLabel" required>
        <a-input v-model:value="form.name" :maxlength="50" placeholder="2~50 个字符" />
      </a-form-item>
      <a-form-item :label="keyLabel" required>
        <a-input v-model:value="form.key" :maxlength="50" :placeholder="keyPlaceholder" />
      </a-form-item>
      <ValueDefFields
        :model="form"
        :existing-keys="fieldExternalKeys"
        :allow-default="allowDefault"
        :show-access-mode="showAccessMode && isProperty"
      />
    </a-form>
  </a-modal>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { App } from 'antdv-next'
import ValueDefFields from './ValueDefFields.vue'
import {
  allKeys,
  cleanValueDef,
  newValueDef,
  trimFieldKeys,
  validateDefKey,
  validateValueDef
} from '../utils/paramSchema'

const props = defineProps({
  open: { type: Boolean, default: false },
  param: { type: Object, default: null },
  existingKeys: { type: Array, default: () => [] },
  editingKey: { type: String, default: '' },
  // 所属能力项类型：仅属性（1）展示并保存读写模式
  capabilityType: { type: Number, default: 1 },
  // 弹窗主体名：参数 / 字段（结构体字段复用本弹窗）
  subject: { type: String, default: '参数' },
  keyLabel: { type: String, default: '参数标识' },
  nameLabel: { type: String, default: '参数名称' },
  keyMinLength: { type: Number, default: 1 },
  // 默认值只允许最外层参数配置，字段弹窗设为 false
  allowDefault: { type: Boolean, default: true },
  // 结构体字段不配置读写模式
  showAccessMode: { type: Boolean, default: true }
})
const emit = defineEmits(['update:open', 'submit'])
const { message } = App.useApp()

// 兼容后端/历史数据把 capabilityType 传成字符串或缺失的情况
const isProperty = computed(() => Number(props.capabilityType ?? 1) === 1)

const visible = ref(false)
const isEdit = ref(false)
const form = reactive(defaultForm())
const dialogTitle = computed(() => `${isEdit.value ? '编辑' : '添加'}${props.subject}`)
const keyPlaceholder = computed(() => `${props.keyMinLength}~50 个字符，字母开头，仅字母/数字/下划线`)
// 编辑时排除自身整棵子树的标识，避免自己的嵌套字段被判重复
const ownKeys = computed(() => (props.param ? allKeys({ params: [props.param] }) : []))
const siblings = computed(() => (props.existingKeys || []).filter(
  key => key && key !== props.editingKey && !ownKeys.value.includes(key)
))
// 字段列表之外的标识：其他参数 + 当前参数自身标识（嵌套字段也不能与其重复）
const fieldExternalKeys = computed(() => {
  const keys = [...siblings.value]
  const currentKey = (form.key || '').trim()
  if (currentKey) keys.push(currentKey)
  return keys
})



function defaultForm() {
  return { key: '', name: '', ...newValueDef() }
}

watch(
  () => props.open,
  val => {
    visible.value = val
    if (!val) return
    Object.assign(form, defaultForm())
    if (props.param) {
      isEdit.value = true
      // 深拷贝，避免编辑枚举/字段时直接改动列表里的原参数
      const param = JSON.parse(JSON.stringify(props.param))
      Object.assign(form, {
        ...newValueDef(),
        ...param,
        key: param.key || param.identifier || '',
        identifier: undefined
      })
    } else {
      isEdit.value = false
    }
    // 字段模式不编辑读写模式：保留已有值，新字段不携带
    if (!props.showAccessMode) form.accessMode = props.param?.accessMode || ''
    // 字段层不支持默认值，避免与外层对象/数组默认值冲突
    if (!props.allowDefault) form.defaultValue = ''
  },
  { immediate: true }
)
watch(visible, val => emit('update:open', val))

function handleSubmit() {
  if (!form.name || form.name.trim().length < 2 || form.name.trim().length > 50) {
    message.warning(`${props.nameLabel}长度需为 2~50`)
    return
  }
  form.name = form.name.trim()
  const keyError = validateDefKey(form.key, props.keyLabel, props.keyMinLength)
  if (keyError) {
    message.warning(keyError)
    return
  }
  form.key = form.key.trim()
  trimFieldKeys(form)
  // 清理与当前数据类型无关的配置，避免切换类型后的残留字段落库
  const normalized = cleanValueDef(form)

  // 标识在能力项内全局唯一（含所有层级的字段）：先查本次提交内的重复，再查与其他参数的冲突
  const ownKeys = allKeys({ params: [normalized] })
  const duplicate = ownKeys.find((key, index) => ownKeys.indexOf(key) !== index)
  if (duplicate) {
    message.warning(`${props.keyLabel}重复：${duplicate}`)
    return
  }
  const clash = ownKeys.find(key => siblings.value.includes(key))
  if (clash) {
    message.warning(`${props.keyLabel}重复：${clash}`)
    return
  }
  const defError = validateValueDef(normalized, '参数定义')
  if (defError) {
    message.warning(defError)
    return
  }

  const payload = JSON.parse(JSON.stringify(normalized))
  delete payload.identifier
  if (!isProperty.value) delete payload.accessMode
  if (!props.allowDefault) delete payload.defaultValue
  emit('submit', payload)
  visible.value = false
}
</script>

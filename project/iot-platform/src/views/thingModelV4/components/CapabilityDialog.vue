<template>
  <a-modal
    v-model:open="visible"
    :title="isEdit ? '编辑能力项' : '添加能力项'"
    :width="960"
    :mask="{ closable: false }"
    destroy-on-hidden
    @ok="handleSubmit"
  >
    <a-form :label-col="{ flex: '100px' }" :model="form">
      <a-form-item label="能力项类型" required>
        <a-radio-group v-model:value="form.capabilityType">
          <a-radio :value="1">属性</a-radio>
          <a-radio :value="2">服务</a-radio>
          <a-radio :value="3">事件</a-radio>
        </a-radio-group>
      </a-form-item>
      <a-form-item label="能力项名称" required>
        <a-input v-model:value="form.capabilityName" :maxlength="50" placeholder="1~50 个字符" />
      </a-form-item>
      <a-form-item label="能力项标识" required>
        <a-input v-model:value="form.identifier" :maxlength="50" placeholder="字母开头，仅字母/数字/下划线" />
      </a-form-item>
      <a-form-item v-if="showModule" label="所属模块" required>
        <a-select
          v-model:value="form.moduleId"
          :options="moduleOptions"
          :placeholder="moduleOptions.length ? '请选择模块' : '请先在左侧添加能力模块'"
          style="width: 260px"
        />
      </a-form-item>
      <a-form-item :label="paramLabel">
        <div class="param-block">
          <div class="param-toolbar">
            <span class="param-tip">{{ paramTip }}</span>
            <a-button type="dashed" size="small" @click="openParamDialog()">+ 添加{{ paramLabel }}</a-button>
            <a-button size="small" @click="paramImportVisible = true">导入 JSON</a-button>
          </div>
          <ParamTable
            :params="form.params"
            editable
            @edit="openParamDialog"
            @remove="removeParam"
          />
        </div>
      </a-form-item>
      <a-form-item label="描述">
        <a-textarea v-model:value="form.descr" :maxlength="255" :rows="3" show-count placeholder="请输入能力项描述" />
      </a-form-item>
    </a-form>

    <ParamDialog
      v-model:open="paramVisible"
      :param="editingParam"
      :existing-keys="existingKeys"
      :editing-key="editingKey"
      :capability-type="form.capabilityType"
      @submit="handleParamSubmit"
    />

    <ParamImportDialog
      v-model:open="paramImportVisible"
      :existing-keys="existingKeys"
      :capability-type="form.capabilityType"
      @import="handleParamImport"
    />
  </a-modal>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { App } from 'antdv-next'
import ParamTable from './ParamTable.vue'
import ParamDialog from './ParamDialog.vue'
import ParamImportDialog from './ParamImportDialog.vue'
import {
  parseCapabilityParams,
  stringifyCapabilityParams,
  allKeys,
  validateDefKey
} from '../utils/paramSchema'

const props = defineProps({
  open: { type: Boolean, default: false },
  capability: { type: Object, default: null },
  modules: { type: Array, default: () => [] },
  defaultModuleId: { type: [Number, String], default: 0 },
  companyId: { type: String, default: '0' },
  sourceType: { type: Number, default: 1 },
  // 产品自定义能力项场景不需要选择模块
  showModule: { type: Boolean, default: true }
})
const emit = defineEmits(['update:open', 'submit'])
const { message } = App.useApp()

const visible = ref(false)
const isEdit = ref(false)
const paramVisible = ref(false)
const paramImportVisible = ref(false)
const editingParam = ref(null)
const editingKey = ref('')

const form = reactive(defaultForm())
const moduleOptions = computed(() => props.modules.map(m => ({ value: m.id, label: m.name })))
const existingKeys = computed(() => allKeys({ params: form.params }))

const paramLabel = computed(() => {
  if (form.capabilityType === 2) return '服务参数'
  if (form.capabilityType === 3) return '事件参数'
  return '参数'
})
const paramTip = '属性、服务、事件参数结构一致：标识 + 名称 + 数据定义'

function defaultForm() {
  return {
    id: 0,
    capabilityType: 1,
    capabilityName: '',
    identifier: '',
    moduleId: undefined,
    descr: '',
    params: []
  }
}

watch(
  () => props.open,
  val => {
    visible.value = val
    if (!val) return
    Object.assign(form, defaultForm())
    if (props.capability) {
      isEdit.value = true
      const payload = parseCapabilityParams(props.capability.params)
      Object.assign(form, {
        id: props.capability.id,
        capabilityType: props.capability.capabilityType,
        capabilityName: props.capability.capabilityName,
        identifier: props.capability.identifier,
        moduleId: props.capability.moduleId || undefined,
        descr: props.capability.descr,
        params: payload.params
      })
    } else {
      isEdit.value = false
      form.moduleId = Number(props.defaultModuleId) || undefined
    }
  },
  { immediate: true }
)
watch(visible, val => emit('update:open', val))

function openParamDialog(param) {
  editingParam.value = param || null
  editingKey.value = param?.key || ''
  paramVisible.value = true
}

function handleParamImport(params) {
  if (!Array.isArray(params) || !params.length) return
  form.params = [...form.params, ...params]
  message.success(`已导入 ${params.length} 个参数`)
}

function handleParamSubmit(param) {
  const list = [...form.params]
  const targetKey = editingKey.value || param.key
  const index = list.findIndex(item => item.key === targetKey)
  if (index >= 0) {
    list.splice(index, 1, param)
  } else {
    if (existingKeys.value.includes(param.key)) {
      message.warning('参数标识重复')
      return
    }
    list.push(param)
  }
  form.params = list
}

function removeParam(param) {
  form.params = form.params.filter(item => item.key !== param.key)
}

function handleSubmit() {
  const name = (form.capabilityName || '').trim()
  const identifier = (form.identifier || '').trim()
  if (name.length < 1 || name.length > 50) {
    message.warning('能力项名称长度需为 1~50')
    return
  }
  const keyError = validateDefKey(identifier, '能力项标识')
  if (keyError) {
    message.warning(keyError)
    return
  }
  if (props.showModule && !form.moduleId) {
    message.warning('请选择所属模块')
    return
  }
  emit('submit', {
    id: form.id || undefined,
    companyId: props.companyId,
    sourceType: props.sourceType,
    moduleId: props.showModule ? Number(form.moduleId) : 0,
    capabilityName: name,
    identifier,
    capabilityType: form.capabilityType,
    params: stringifyCapabilityParams({ params: form.params }),
    descr: form.descr
  })
  // 关闭动作交给父级：仅接口成功后关闭
}
</script>

<style scoped>
.param-block {
  width: 100%;
  border: 1px solid #f1f5f9;
  border-radius: 8px;
  padding: 8px;
}
.param-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
}
.param-tip {
  font-size: 11px;
  color: #94a3b8;
}
</style>

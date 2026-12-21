<script setup>
import { ref, reactive, computed, watch, nextTick } from 'vue'
import { App } from 'antdv-next'
import { addUserSegment, updateUserSegment } from '@/api/operation/userGroup.js'
import {
  RULE_TYPE_OPTIONS,
  buildAddSegmentPayload,
  buildUpdateSegmentPayload,
  buildSegmentRules,
} from '../helper.js'

const props = defineProps({
  // 分群类型：1商城、2推荐、3广告、4活动（由页面写死，弹窗内只读展示）
  type: {
    type: Number,
    required: true,
  },
  // 分群类型文案，如「商城用户分群」
  typeLabel: {
    type: String,
    required: true,
  },
  // 编辑对象：有值时进入编辑态（编码只读），无值为新增
  record: {
    type: Object,
    default: null,
  },
})

const emit = defineEmits(['success'])

const visible = defineModel({ type: Boolean, default: false })
const { message } = App.useApp()

const formRef = ref(null)
const submitting = ref(false)
const form = reactive({ id: undefined, name: '', code: '', description: '', ruleType: undefined })

const isEdit = computed(() => !!props.record)
const rules = computed(() => buildSegmentRules(isEdit.value))

function resetForm() {
  const record = props.record
  Object.assign(form, {
    id: record?.id,
    name: record?.name || '',
    code: record?.code || '',
    description: record?.description || '',
    ruleType: record?.ruleType || undefined,
  })
  nextTick(() => formRef.value?.clearValidate())
}

// 打开弹窗时按新增/编辑初始化表单
watch(visible, (val) => {
  if (val) resetForm()
})

async function handleSubmit() {
  try {
    await formRef.value.validate()
  } catch {
    return
  }

  submitting.value = true
  try {
    const res = isEdit.value
      ? await updateUserSegment(buildUpdateSegmentPayload(form))
      : await addUserSegment(buildAddSegmentPayload({ type: props.type, ...form }))
    if (res.code !== 0) return
    message.success(isEdit.value ? '编辑成功' : '新增成功')
    visible.value = false
    emit('success')
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <a-modal
    v-model:open="visible"
    :title="isEdit ? '编辑分群' : '新增分群'"
    width="520px"
    destroy-on-close
    :confirm-loading="submitting"
    @ok="handleSubmit"
    @cancel="visible = false"
  >
    <a-form ref="formRef" :model="form" :rules="rules" :label-col="{ span: 5 }" :wrapper-col="{ span: 18 }">
      <a-form-item label="分群类型">
        <span>{{ typeLabel }}</span>
      </a-form-item>
      <a-form-item label="分群名称" name="name">
        <a-input v-model:value="form.name" placeholder="请输入分群名称" :maxlength="64" allow-clear />
      </a-form-item>
      <a-form-item
        label="分群编码"
        name="code"
        :extra="isEdit ? '编码创建后不可修改' : '需与数仓分群标签键保持一致，创建后不可修改'"
      >
        <a-input v-model:value="form.code" placeholder="如 mall_new_user" :maxlength="64" :disabled="isEdit" allow-clear />
      </a-form-item>
      <a-form-item label="分群描述" name="description">
        <a-textarea v-model:value="form.description" placeholder="请输入分群描述" :maxlength="200" :rows="3" allow-clear />
      </a-form-item>
      <a-form-item label="规则类型" name="ruleType">
        <a-select v-model:value="form.ruleType" placeholder="请选择分群规则类型" :options="RULE_TYPE_OPTIONS" allow-clear />
      </a-form-item>
    </a-form>
  </a-modal>
</template>

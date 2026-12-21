<template>
  <a-drawer
    v-model:open="visible"
    :title="title"
    :size="500"
    :mask="{ closable: false }"
    destroy-on-hidden
    @close="handleClose"
  >
    <a-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      layout="vertical"
    >
      <a-form-item label="推荐位名称" name="name" required>
        <a-input
          v-model:value="formData.name"
          placeholder="请输入推荐位名称"
          :maxlength="50"
          show-count
        />
      </a-form-item>

      <a-form-item label="推荐位编码" name="code" required>
        <a-input
          v-model:value="formData.code"
          placeholder="请输入推荐位编码"
          :maxlength="50"
          show-count
        />
        <div class="code-tip">
          建议使用英文+下划线格式，如 rec_home_001；编码确定后如需修改请与APP端同步
        </div>
      </a-form-item>
    </a-form>

    <template #footer>
      <a-button @click="handleClose"><template #icon><CloseOutlined /></template>取消</a-button>
      <a-button type="primary" :loading="loading" @click="handleSubmit"><template #icon><CheckOutlined /></template>确定</a-button>
    </template>
  </a-drawer>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { App } from 'antdv-next'
import { CloseOutlined, CheckOutlined } from '@antdv-next/icons'
import { createRecommendSlot, updateRecommendSlot } from '@/api/operation/recommend.js'

const { message } = App.useApp()

const props = defineProps({
  editData: {
    type: Object,
    default: null
  },
  appCode: {
    type: String,
    default: ''
  }
})

const emit = defineEmits(['success'])

const visible = defineModel({ type: Boolean, default: false })

const formRef = ref(null)
const loading = ref(false)
const formData = ref({
  name: '',
  code: ''
})

const formRules = {
  name: [
    { required: true, message: '请输入推荐位名称', trigger: 'blur' }
  ],
  code: [
    { required: true, message: '请输入推荐位编码', trigger: 'blur' }
  ]
}

const isEdit = computed(() => !!props.editData)
const title = computed(() => isEdit.value ? '编辑推荐位' : '添加推荐位')

watch(() => props.editData, (newVal) => {
  if (newVal) {
    formData.value = {
      name: newVal.name || '',
      code: newVal.code || ''
    }
  }
}, { immediate: true })

watch(visible, (newVal) => {
  if (newVal) {
    if (props.editData) {
      formData.value = {
        name: props.editData.name || '',
        code: props.editData.code || ''
      }
    } else {
      resetForm()
    }
  }
})

function resetForm() {
  formData.value = { name: '', code: '' }
  formRef.value?.clearValidate()
}

function handleClose() {
  visible.value = false
  setTimeout(() => {
    resetForm()
  }, 300)
}

async function handleSubmit() {
  try {
    await formRef.value?.validate()
  } catch (error) {
    return
  }

  loading.value = true
  try {
    const submitData = {
      name: formData.value.name,
      code: formData.value.code,
      appCode: props.appCode
    }

    let res
    if (isEdit.value) {
      submitData.id = props.editData.id
      res = await updateRecommendSlot(submitData)
    } else {
      res = await createRecommendSlot(submitData)
    }

    if (res.code === 0) {
      message.success(isEdit.value ? '编辑成功' : '添加成功')
      emit('success')
      handleClose()
    }
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.code-tip {
  font-size: 12px;
  color: #909399;
  line-height: 1.6;
  margin-top: 4px;
}

:deep(.ant-form-item-label) {
  font-weight: 600;
  color: #303133;
}
</style>

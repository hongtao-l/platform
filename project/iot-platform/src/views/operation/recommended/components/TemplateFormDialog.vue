<script setup>
import { CheckOutlined, CloseOutlined } from '@antdv-next/icons'
import { ref, watch } from 'vue'
import uploadOnceImage from '@/components/upload/uploadOnceImage.vue'

const props = defineProps({
  editData: { type: Object, default: null },
})

const visible = defineModel({ type: Boolean, default: false })
const emit = defineEmits(['submit'])

const isEdit = ref(false)
const loading = ref(false)

const form = ref({
  id: null,
  code: '',
  name: '',
  image: '',
})

const rules = {
  code: [
    { required: true, message: '请输入模板ID', trigger: 'blur' },
    { pattern: /^[a-zA-Z0-9_]+$/, message: '仅支持字母、数字、下划线', trigger: 'blur' },
    { max: 100, message: '不超过100个字符', trigger: 'blur' },
  ],
  name: [
    { required: true, message: '请输入模板名称', trigger: 'blur' },
  ],
  image: [
    { required: true, message: '请上传模板图片', trigger: 'change' },
  ],
}

watch(visible, (val) => {
  if (val) {
    if (props.editData) {
      isEdit.value = true
      form.value = {
        id: props.editData.id,
        code: props.editData.code || '',
        name: props.editData.name || '',
        image: props.editData.image || '',
      }
    } else {
      isEdit.value = false
      form.value = { id: null, code: '', name: '', image: '' }
    }
  }
})

const formRef = ref(null)

async function handleConfirm() {
  try {
    await formRef.value?.validate()
  } catch { return }

  loading.value = true
  try {
    emit('submit', {
      id: form.value.id,
      code: form.value.code,
      name: form.value.name,
      image: form.value.image,
    })
    visible.value = false
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <a-modal
    v-model:open="visible"
    :title="isEdit ? '编辑模板' : '添加模板'"
    :width="500"
    :mask="{ closable: false }"
    destroy-on-hidden
  >
    <a-form ref="formRef" :model="form" :rules="rules" :label-col="{ flex: '80px' }">
      <a-form-item label="模板ID" name="code">
        <a-input
          v-model:value="form.code"
          placeholder="例如：tpl_chunjie"
          :disabled="isEdit"
          :maxlength="100"
          show-count
        />
      </a-form-item>

      <a-form-item label="模板名称" name="name">
        <a-input v-model:value="form.name" placeholder="例如：春节红包" :maxlength="50" show-count />
      </a-form-item>

      <a-form-item label="模板图片" name="image">
        <uploadOnceImage
          v-model="form.image"
          upload-url="/common/uploadCos"
        />
      </a-form-item>
    </a-form>

    <template #footer>
      <a-button @click="visible = false"><template #icon><CloseOutlined /></template>取消</a-button>
      <a-button type="primary" :loading="loading" @click="handleConfirm"><template #icon><CheckOutlined /></template>确定</a-button>
    </template>
  </a-modal>
</template>

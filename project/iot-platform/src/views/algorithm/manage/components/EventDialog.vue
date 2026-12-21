<script setup>
import { ref, reactive, watch, computed } from 'vue'
import { App } from 'antdv-next'
import { GlobalOutlined, CloseOutlined, CheckOutlined } from '@antdv-next/icons'
import {
  addEvent,
  updateEvent,
  getEventDetail
} from '@/api/algorithm'
import MultiLangDialog from '@/views/algorithm/components/MultiLangDialog.vue'

const visible = defineModel({ type: Boolean, default: false })

const props = defineProps({
  mode: { type: String, default: 'add' },
  data: { type: Object, default: () => ({}) }
})

const emit = defineEmits(['success'])

const { message } = App.useApp()

const formRef = ref(null)
const submitLoading = ref(false)
const detailLoading = ref(false)

// 多语言对话框
const i18nVisible = ref(false)
const i18nData = ref({})
const i18nPreviewText = ref('')
const i18nTarget = ref('') // 'name' | 'pushText'

const form = reactive({
  eventId: null,
  name: '',
  nameI18n: {},
  pushText: '',
  pushTextI18n: {}
})

const rules = {
  eventId: [{ required: true, message: '请输入 EventID', trigger: 'blur' }],
  name: [{ required: true, message: '请输入事件名称', trigger: 'blur' }],
  pushText: [{ required: true, message: '请输入推送文案', trigger: 'blur' }]
}

const title = computed(() => props.mode === 'add' ? '添加事件' : '编辑事件')

function safeJsonParse(str) {
  if (!str) return {}
  try { return JSON.parse(str) } catch { return {} }
}

function resetForm() {
  form.eventId = null
  form.name = ''
  form.nameI18n = {}
  form.pushText = ''
  form.pushTextI18n = {}
  formRef.value?.resetFields()
}

function openI18n(target) {
  i18nTarget.value = target
  if (target === 'name') {
    i18nData.value = JSON.parse(JSON.stringify(form.nameI18n || {}))
    i18nPreviewText.value = form.name
  } else if (target === 'pushText') {
    i18nData.value = JSON.parse(JSON.stringify(form.pushTextI18n || {}))
    i18nPreviewText.value = form.pushText
  }
  i18nVisible.value = true
}

function onI18nConfirm(data) {
  if (i18nTarget.value === 'name') {
    form.nameI18n = data
  } else if (i18nTarget.value === 'pushText') {
    form.pushTextI18n = data
  }
}

async function loadDetail() {
  if (!props.data?.id) return
  detailLoading.value = true
  try {
    const res = await getEventDetail({ id: props.data.id })
    if (res.code === 0 && res.data) {
      const d = res.data
      form.eventId = d.eventId
      form.name = d.eventName || ''
      form.nameI18n = safeJsonParse(d.i18nName)
      form.pushText = d.pushText || ''
      form.pushTextI18n = safeJsonParse(d.i18nPushMsg)
    }
  } finally {
    detailLoading.value = false
  }
}

async function handleSubmit() {
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return

  submitLoading.value = true
  try {
    const payload = {
      eventId: form.eventId,
      eventName: form.name,
      i18nName: JSON.stringify(form.nameI18n),
      pushText: form.pushText,
      i18nPushMsg: JSON.stringify(form.pushTextI18n)
    }

    let res
    if (props.mode === 'add') {
      res = await addEvent(payload)
    } else {
      res = await updateEvent({ ...payload, id: props.data?.id })
    }

    if (res.code === 0) {
      message.success(props.mode === 'add' ? '创建成功' : '保存成功')
      visible.value = false
      emit('success')
    }
  } finally {
    submitLoading.value = false
  }
}

watch(visible, (val) => {
  if (val) {
    if (props.mode === 'edit' && props.data) {
      loadDetail()
    } else {
      resetForm()
    }
  }
})
</script>

<template>
  <a-modal
    v-model:open="visible"
    :title="title"
    width="560px"
    :style="{ top: '5vh' }"
    :mask="{ closable: false }"
    destroy-on-hidden
  >
    <a-spin :spinning="detailLoading">
      <a-form ref="formRef" :model="form" :rules="rules" :label-col="{ flex: '100px' }">
        <a-form-item label="EventID" name="eventId">
          <a-input-number
            v-model:value="form.eventId"
            :min="1"
            :max="99999999"
            :disabled="mode === 'edit'"
            placeholder="请输入 EventID"
            style="width: 100%"
          />
        </a-form-item>

        <a-form-item label="事件名称" name="name">
          <a-space-compact style="width: 100%">
            <a-input v-model:value="form.name" placeholder="请输入事件名称" />
            <a-button @click="openI18n('name')"><template #icon><GlobalOutlined /></template>
              <span class="i18n-icon">🌐</span>
            </a-button>
          </a-space-compact>
        </a-form-item>

        <a-form-item label="推送文案" name="pushText">
          <a-space-compact style="width: 100%">
            <a-input v-model:value="form.pushText" placeholder="请输入推送文案" />
            <a-button @click="openI18n('pushText')">
              <span class="i18n-icon">🌐</span>
            </a-button>
          </a-space-compact>
        </a-form-item>
      </a-form>
    </a-spin>

    <template #footer>
      <a-button @click="visible = false"><template #icon><CloseOutlined /></template>取消</a-button>
      <a-button type="primary" :loading="submitLoading" @click="handleSubmit">
        <template #icon><CheckOutlined /></template>
        {{ mode === 'add' ? '确认创建' : '确认保存' }}
      </a-button>
    </template>
  </a-modal>

  <MultiLangDialog
    v-model="i18nVisible"
    :i18n-data="i18nData"
    :preview-text="i18nPreviewText"
    @confirm="onI18nConfirm"
  />
</template>

<style scoped>
.i18n-icon { font-size: 16px; }
</style>

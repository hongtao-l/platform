<script setup>
import { ref, watch } from 'vue'
import { CloseOutlined, CheckOutlined } from '@antdv-next/icons'

const visible = defineModel({ type: Boolean, default: false })

const props = defineProps({
  i18nData: { type: Object, default: () => ({}) },
  previewText: { type: String, default: '' }
})

const emit = defineEmits(['confirm'])

const languages = [
  { value: '2', label: 'English', code: 'en' },
  { value: '3', label: '繁體中文', code: 'zh-Hant' },
  { value: '4', label: 'Français', code: 'fr' },
  { value: '5', label: '日本語', code: 'ja' },
  { value: '6', label: 'Español', code: 'es' },
  { value: '7', label: '한국어', code: 'ko' },
  { value: '8', label: 'Deutsch', code: 'de' },
  { value: '9', label: 'Italiano', code: 'it' },
  { value: '10', label: 'Русский', code: 'ru' },
  { value: '11', label: 'Português', code: 'pt' },
  { value: '12', label: 'Tiếng Việt', code: 'vi' },
  { value: '13', label: 'ไทย', code: 'th' },
  { value: '14', label: 'Türkçe', code: 'tr' },
  { value: '15', label: 'فارسی', code: 'fa' },
  { value: '16', label: 'Indonesia', code: 'id' }
]

const localData = ref({})

function deepCopy(obj) {
  if (!obj) return {}
  return JSON.parse(JSON.stringify(obj))
}

watch(visible, (val) => {
  if (val) {
    localData.value = deepCopy(props.i18nData)
  }
})

function handleConfirm() {
  emit('confirm', deepCopy(localData.value))
  visible.value = false
}

function handleCancel() {
  visible.value = false
}
</script>

<template>
  <a-modal
    v-model:open="visible"
    title="配置多语言翻译"
    width="640px"
    :style="{ top: '5vh' }"
    :mask="{ closable: false }"
    destroy-on-hidden
  >
    <div class="preview-area">
      <div class="preview-label">默认展示文案（中文）：</div>
      <div class="preview-text">{{ previewText || '暂未填写' }}</div>
    </div>

    <div class="lang-grid">
      <div v-for="lang in languages" :key="lang.value" class="lang-item">
        <div class="lang-label">
          {{ lang.label }}<sup class="lang-code">{{ lang.code }}</sup>
        </div>
        <a-textarea
          :placeholder="`请输入${lang.label}翻译内容`"
          v-model:value="localData[lang.value]"
        />
      </div>
    </div>

    <template #footer>
      <a-button @click="handleCancel"><template #icon><CloseOutlined /></template>取消</a-button>
      <a-button type="primary" @click="handleConfirm"><template #icon><CheckOutlined /></template>确认</a-button>
    </template>
  </a-modal>
</template>

<style scoped>
.preview-area {
  background: #e6f4ff;
  border: 1px solid #91caff;
  border-radius: 6px;
  padding: 12px 16px;
  margin-bottom: 20px;
}
.preview-label {
  font-size: 13px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 6px;
}
.preview-text {
  font-size: 14px;
  color: #606266;
  min-height: 20px;
  white-space: pre-wrap;
  word-break: break-all;
}
.lang-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px 24px;
}
.lang-label {
  font-size: 13px;
  font-weight: 500;
  color: #303133;
  margin-bottom: 6px;
}
.lang-code {
  font-size: 11px;
  color: #909399;
  font-weight: normal;
  margin-left: 2px;
  vertical-align: super;
}
</style>

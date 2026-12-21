<template>
  <a-spin :spinning="loading">
    <div class="product-config-tab">
      <div v-if="ownConfig" class="inherit-bar">
        <a-alert type="success" show-icon title="当前使用本类目的独立配置" />
      </div>

      <ProductConfigEditor :config="config" />

      <div class="footer-bar">
        <a-button type="primary" :loading="saving" @click="handleSave">保存</a-button>
      </div>
    </div>
  </a-spin>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { App } from 'antdv-next'
import { v4CategoryProductConfig, v4SaveCategoryProductConfig } from '@/api/thingModelV4'
import ProductConfigEditor, {
  defaultProductConfig,
  hasProductConfigContent,
  parseProductConfig,
  validateProductConfig
} from './ProductConfigEditor.vue'

const props = defineProps({
  categoryId: { type: Number, default: 0 }
})
const emit = defineEmits(['changed'])
const { message } = App.useApp()

const config = ref(defaultProductConfig())
const loading = ref(false)
const saving = ref(false)
const ownConfig = ref(false)

onMounted(loadConfig)

async function loadConfig() {
  loading.value = true
  try {
    const res = await v4CategoryProductConfig({ categoryId: props.categoryId })
    if (res?.code !== 0) return
    config.value = parseProductConfig(res.data?.config)
    ownConfig.value = Boolean(res.data?.ownConfig)
  } finally {
    loading.value = false
  }
}

async function saveConfig(payload) {
  saving.value = true
  try {
    const res = await v4SaveCategoryProductConfig({
      categoryId: props.categoryId,
      config: JSON.stringify(payload)
    })
    if (res?.code !== 0) return false
    message.success('保存成功')
    await loadConfig()
    emit('changed')
    return true
  } finally {
    saving.value = false
  }
}

async function handleSave() {
  const error = validateProductConfig(config.value)
  if (error) {
    message.warning(error)
    return
  }
  if (!hasProductConfigContent(config.value)) {
    await saveConfig({})
    return
  }
  await saveConfig(config.value)
}
</script>

<style scoped>
.inherit-bar {
  margin-bottom: 12px;
}
.footer-bar {
  display: flex;
  justify-content: flex-end;
  margin-top: 16px;
}
</style>

<template>
  <a-spin :spinning="loading">
    <div class="app-config-tab">
      <div v-if="inheritedFromName" class="inherit-bar">
        <a-alert
          type="info"
          show-icon
          :title="`当前已继承类目「${inheritedFromName}」的配置；修改并保存后会重新生成本类目的独立配置。`"
        />
      </div>
      <div v-else-if="ownConfig" class="inherit-bar">
        <a-alert type="success" show-icon title="当前使用本类目的独立配置" />
      </div>

      <component v-if="appConfigComponent" ref="appConfigRef" :is="appConfigComponent" :save-handler="saveAppConfig" />
    </div>
  </a-spin>
</template>

<script setup>
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { v4CategoryAppConfig, v4CategoryDetail, v4SaveCategoryAppConfig } from '@/api/thingModelV4'

// 目录内 Vue 文件名 = 类目标识符，glob 导入后按标识符匹配动态挂载
const appConfigModules = import.meta.glob('../appConfigItems/*.vue', { import: 'default', eager: true })
const appConfigComponents = {}
for (const path in appConfigModules) {
  const match = path.match(/\/([^/]+)\.vue$/)
  if (match) appConfigComponents[normalizeIdentifier(match[1])] = appConfigModules[path]
}

function normalizeIdentifier(value) {
  return String(value || '').replace(/[^a-zA-Z0-9]/g, '').toLowerCase()
}

const props = defineProps({
  categoryId: { type: Number, default: 0 }
})

const loading = ref(false)
const categoryIdentifiers = ref([])
const ownConfig = ref(false)
const inheritedFromName = ref('')
const appConfigRef = ref(null)
const remoteValues = ref(null)
const appConfigComponent = computed(() => {
  for (const identifier of categoryIdentifiers.value) {
    const component = appConfigComponents[normalizeIdentifier(identifier)]
    if (component) return component
  }
  return null
})

onMounted(loadConfig)
watch(appConfigComponent, () => nextTick(applyValues))

function parseConfigObject(raw) {
  if (!raw) return {}
  try {
    const value = typeof raw === 'string' ? JSON.parse(raw) : raw
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {}
  } catch (e) {
    return {}
  }
}

function applyValues() {
  if (appConfigRef.value && remoteValues.value) {
    appConfigRef.value.setValues(remoteValues.value)
  }
}

async function loadConfig() {
  loading.value = true
  try {
    const [detailRes, configRes] = await Promise.all([
      v4CategoryDetail({ categoryId: props.categoryId }),
      v4CategoryAppConfig({ categoryId: props.categoryId })
    ])
    if (detailRes?.code === 0) {
      const chain = Array.isArray(detailRes.data?.chain) ? detailRes.data.chain : []
      categoryIdentifiers.value = chain.length
        ? chain.map(item => item.identifier).filter(Boolean)
        : [detailRes.data?.identifier].filter(Boolean)
    } else {
      categoryIdentifiers.value = []
    }
    if (configRes?.code === 0) {
      ownConfig.value = Boolean(configRes.data?.ownConfig)
      inheritedFromName.value = configRes.data?.inheritedFromName || ''
      remoteValues.value = parseConfigObject(configRes.data?.config)
    }
  } finally {
    loading.value = false
  }
  await nextTick()
  applyValues()
}

async function saveAppConfig(form) {
  const res = await v4SaveCategoryAppConfig({
    categoryId: props.categoryId,
    config: JSON.stringify(form)
  })
  if (res?.code !== 0) return false
  ownConfig.value = true
  inheritedFromName.value = ''
  return true
}
</script>

<style scoped>
.app-config-tab {
  min-height: 40px;
}
.inherit-bar {
  margin-bottom: 12px;
}
</style>

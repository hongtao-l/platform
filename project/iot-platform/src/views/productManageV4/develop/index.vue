<template>
  <hmContainer :scrollable="false">
    <div class="page-body">
      <PageBackBar
        title="开发产品"
        subtitle="功能定义与配置"
        back-text="返回列表"
        back-to="/product-v4/develop/list"
      />

    <a-card variant="borderless" class="mb-16">
      <div class="product-head">
        <div class="product-avatar">
          <img v-if="detail.picture" :src="detail.picture" alt="产品图" />
          <AppstoreOutlined v-else />
        </div>
        <div class="product-title">
          <div class="title-line">
            <h2>{{ detail.productName || '—' }}</h2>
            <a-tag :color="statusColor">{{ productStatusLabel(detail.productStatus) }}</a-tag>
          </div>
          <div class="product-desc">{{ detail.productDescr || '暂无描述' }}</div>
        </div>
        <div class="product-sdk">固件 SDK 版本：<b>—</b></div>
      </div>
      <div class="product-meta">
        <div class="meta-item">
          <span class="meta-label">产品 ID (Product ID)</span>
          <div class="meta-value">
            <span class="font-mono">{{ detail.productId || '—' }}</span>
            <a-button type="link" size="small" @click="copyProductId">复制</a-button>
          </div>
        </div>
        <div class="meta-item">
          <span class="meta-label">产品型号 (Product Model)</span>
          <span class="meta-value">{{ detail.productModel || '—' }}</span>
        </div>
        <div class="meta-item">
          <span class="meta-label">产品类目 (Category)</span>
          <span class="meta-value">{{ detail.categoryName || '—' }}</span>
        </div>
        <div class="meta-item">
          <span class="meta-label">能力项</span>
          <span class="meta-value">{{ detail.standardCount || 0 }} 标准 / {{ detail.customCount || 0 }} 自定义</span>
        </div>
      </div>
    </a-card>

    <a-card variant="borderless" class="mb-16">
      <a-steps :current="currentStep" :items="stepItems" @change="currentStep = $event" />
    </a-card>

    <!-- 步骤 1：功能定义与配置 -->
    <a-card v-if="currentStepKey === 'capability'" variant="borderless">
      <CapabilityDefinition
        v-model="capabilities"
        :product-id="productId"
        @view-tsl="tslVisible = true"
        @view-example="tslVisible = true"
      />
    </a-card>

    <!-- 步骤 3：产品配置（配网信息 / 安装指引） -->
    <a-card v-else-if="currentStepKey === 'product'" variant="borderless">
      <ProductConfigStep
        :config="productConfig"
        :loading="productConfigLoading"
        :own-config="productConfigOwn"
        :inherited-from-category-name="productConfigInheritedName"
      />
    </a-card>

    <!-- 步骤 2：个性能力配置（按类目标识符匹配组件；无匹配时整个步骤不出现） -->
    <a-card v-else-if="currentStepKey === 'app'" variant="borderless">
      <div v-if="appConfigInheritedName" class="mb-12">
        <a-alert
          type="info"
          show-icon
          :title="`当前已继承类目「${appConfigInheritedName}」的配置；修改并保存后会重新生成本产品的独立配置。`"
        />
      </div>
      <div v-else-if="appConfigOwn" class="mb-12">
        <a-alert type="success" show-icon title="当前使用本产品的独立配置" />
      </div>
      <component v-if="appConfigComponent" ref="appConfigRef" :is="appConfigComponent" :save-handler="saveAppConfig" />
    </a-card>

    <!-- 步骤 4：平台服务 & 发布（与旧版平台服务保持一致） -->
    <a-card v-else-if="currentStepKey === 'services'" variant="borderless">
      <a-table
        :data-source="serviceItems"
        :columns="serviceColumns"
        :pagination="false"
        row-key="serviceId"
        size="middle"
        bordered
      >
        <template #bodyCell="{ column, record }">
          <template v-if="column.key === 'description'">
            <span class="text-gray-500">{{ record.description || '—' }}</span>
          </template>
          <template v-else-if="column.key === 'enabled'">
            <a-switch v-model:checked="record.enabled" />
          </template>
        </template>
        <template #emptyText>
          <a-empty description="暂无平台服务" />
        </template>
      </a-table>
    </a-card>
    </div>

    <div class="footer-bar">
      <div class="flex-1" />
      <a-button @click="handleExit">取消并退出</a-button>
      <a-button type="primary" :loading="saving" @click="handleNext">
        {{ currentStepKey === 'services' ? '保存并完成' : '保存并下一步' }}
      </a-button>
    </div>

    <TslDialog
      v-model:open="tslVisible"
      :capabilities="capabilities"
      :product-name="detail.productName"
      :category-name="detail.categoryName"
    />
  </hmContainer>
</template>

<script setup>
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { App } from 'antdv-next'
import { AppstoreOutlined } from '@antdv-next/icons'
import { useRoute, useRouter } from 'vue-router'
import {
  v4GetProductDetail,
  v4GetProductCapabilityConfig,
  v4SaveProductCapabilityConfig,
  v4GetProductConfig,
  v4SaveProductConfig,
  v4GetProductAppConfig,
  v4SaveProductAppConfig,
  v4GetProductServices,
  v4SaveProductServices
} from '@/api/productManageV4'
import { v4CategoryDetail } from '@/api/thingModelV4'
import PageBackBar from '@/views/thingModelV4/components/PageBackBar.vue'
import CapabilityDefinition from '../components/CapabilityDefinition.vue'
import ProductConfigStep from './components/ProductConfigStep.vue'
import {
  defaultProductConfig,
  hasProductConfigContent,
  parseProductConfig,
  validateProductConfig
} from '@/views/thingModelV4/category/components/ProductConfigEditor.vue'
import { productStatusLabel } from '../utils/productStatus'
import TslDialog from '../components/TslDialog.vue'

// 目录内 Vue 文件名 = 类目标识符，glob 导入后按标识符匹配动态渲染
const appConfigModules = import.meta.glob(
  '@/views/thingModelV4/category/appConfigItems/*.vue',
  { import: 'default', eager: true }
)
const appConfigComponents = {}
for (const path in appConfigModules) {
  const match = path.match(/\/([^/]+)\.vue$/)
  if (match) appConfigComponents[normalizeIdentifier(match[1])] = appConfigModules[path]
}

function normalizeIdentifier(value) {
  return String(value || '').replace(/[^a-zA-Z0-9]/g, '').toLowerCase()
}

const { message, modal } = App.useApp()
const route = useRoute()
const router = useRouter()

const productId = computed(() => String(route.query.productId || ''))
const detail = ref({})
const capabilities = ref([])
const appConfigIdentifiers = ref([])
const appConfigOwn = ref(false)
const appConfigInheritedName = ref('')
const appConfigRef = ref(null)
const appConfigValues = ref(null)
const productConfig = ref(defaultProductConfig())
const productConfigLoading = ref(true)
const productConfigOwn = ref(false)
const productConfigInheritedName = ref('')
const serviceItems = ref([])
// 列表「App配置」入口带 step=2 定位个性能力配置；step=3 定位产品配置
const currentStep = ref(resolveStep(route.query.step))
const saving = ref(false)
const tslVisible = ref(false)

const appConfigComponent = computed(() => {
  for (const identifier of appConfigIdentifiers.value) {
    const component = appConfigComponents[normalizeIdentifier(identifier)]
    if (component) return component
  }
  return null
})
const hasAppConfig = computed(() => Boolean(appConfigComponent.value))

const stepDefs = computed(() => {
  const list = [
    { key: 'capability', title: '功能定义与配置', description: `物模型能力配置（${capabilities.value.length} 项数据）` }
  ]
  if (hasAppConfig.value) {
    list.push({ key: 'app', title: '个性能力配置', description: '个性能力配置' })
  }
  list.push({ key: 'product', title: '产品配置', description: '配网信息与安装指引' })
  list.push({ key: 'services', title: '平台服务 & 发布', description: '数据流转与固件联调' })
  return list
})
const stepItems = computed(() => stepDefs.value.map(({ title, description }) => ({ title, description })))
const currentStepKey = computed(() => stepDefs.value[currentStep.value]?.key)
watch(currentStepKey, key => {
  if (key === 'app') nextTick(applyAppConfigValues)
})
watch(appConfigComponent, () => nextTick(applyAppConfigValues))

const statusColor = computed(() => {
  const map = { 1: 'processing', 3: 'warning', 4: 'success', 5: 'error' }
  return map[detail.value.productStatus] || 'default'
})

const serviceColumns = [
  { key: 'serviceId', title: '服务ID', width: 120, align: 'center', dataIndex: 'serviceId' },
  { key: 'serviceName', title: '服务名称', width: 160, dataIndex: 'serviceName' },
  { key: 'description', title: '服务描述', width: 260, ellipsis: true, dataIndex: 'description' },
  { key: 'enabled', title: '是否支持', width: 110, align: 'center' }
]

function resolveStep(step) {
  const value = Number(step)
  if (value === 2) return 1
  if (value === 3) return 2
  return 0
}

onMounted(async () => {
  if (!productId.value) {
    message.warning('缺少产品ID')
    return
  }
  await loadDetail()
  await Promise.all([loadCapabilities(), loadProductConfig(), loadAppConfig(), loadServices()])
})

async function loadDetail() {
  const res = await v4GetProductDetail({ productId: productId.value })
  detail.value = res.data || {}
}

async function loadCapabilities() {
  const res = await v4GetProductCapabilityConfig({ productId: productId.value })
  capabilities.value = res.data?.list || []
}

async function loadAppConfig() {
  const categoryId = Number(detail.value.categoryId || 0)
  if (!categoryId) {
    appConfigIdentifiers.value = []
  } else {
    const detailRes = await v4CategoryDetail({ categoryId })
    if (detailRes?.code === 0) {
      const chain = Array.isArray(detailRes.data?.chain) ? detailRes.data.chain : []
      appConfigIdentifiers.value = chain.length
        ? chain.map(item => item.identifier).filter(Boolean)
        : [detailRes.data?.identifier].filter(Boolean)
    } else {
      appConfigIdentifiers.value = []
    }
  }
  const configRes = await v4GetProductAppConfig({ productId: productId.value })
  if (configRes?.code === 0) {
    appConfigOwn.value = Boolean(configRes.data?.ownConfig)
    appConfigInheritedName.value = configRes.data?.inheritedFromCategoryName || ''
    appConfigValues.value = parseConfigObject(configRes.data?.config)
  }
  await nextTick()
  applyAppConfigValues()
}

function parseConfigObject(raw) {
  if (!raw) return {}
  try {
    const value = typeof raw === 'string' ? JSON.parse(raw) : raw
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {}
  } catch (e) {
    return {}
  }
}

function applyAppConfigValues() {
  if (appConfigRef.value && appConfigValues.value) {
    appConfigRef.value.setValues(appConfigValues.value)
  }
}

async function saveAppConfig(form) {
  const res = await v4SaveProductAppConfig({
    productId: productId.value,
    config: JSON.stringify(form)
  })
  if (res?.code !== 0) return false
  appConfigOwn.value = true
  appConfigInheritedName.value = ''
  return true
}

async function loadProductConfig() {
  productConfigLoading.value = true
  try {
    const res = await v4GetProductConfig({ productId: productId.value })
    if (res?.code !== 0) return
    productConfig.value = parseProductConfig(res.data?.config)
    productConfigOwn.value = Boolean(res.data?.ownConfig)
    productConfigInheritedName.value = res.data?.inheritedFromCategoryName || ''
  } finally {
    productConfigLoading.value = false
  }
}

async function loadServices() {
  const res = await v4GetProductServices({ productId: productId.value })
  serviceItems.value = res.data?.list || []
}

async function copyProductId() {
  try {
    await navigator.clipboard.writeText(productId.value)
    message.success('已复制')
  } catch (e) {
    message.warning('复制失败，请手动复制')
  }
}

async function saveCurrentStep() {
  saving.value = true
  try {
    if (currentStepKey.value === 'capability') {
      const res = await v4SaveProductCapabilityConfig({
        productId: productId.value,
        capabilities: capabilities.value
      })
      if (res?.code !== 0) return false
    } else if (currentStepKey.value === 'product') {
      const error = validateProductConfig(productConfig.value)
      if (error) {
        message.warning(error)
        return false
      }
      const config = hasProductConfigContent(productConfig.value)
        ? JSON.stringify(productConfig.value)
        : '{}'
      const res = await v4SaveProductConfig({ productId: productId.value, config })
      if (res?.code !== 0) return false
    } else if (currentStepKey.value === 'app') {
      // 个性能力项由各动态组件内的保存按钮独立保存，此处不整体覆盖
      return true
    } else if (currentStepKey.value === 'services') {
      const list = serviceItems.value.map(item => ({
        serviceId: String(item.serviceId || ''),
        serviceName: item.serviceName || '',
        description: item.description || '',
        enabled: !!item.enabled
      }))
      const res = await v4SaveProductServices({ productId: productId.value, list })
      if (res?.code !== 0) return false
    }
    return true
  } finally {
    saving.value = false
  }
}

async function handleNext() {
  const ok = await saveCurrentStep()
  if (!ok) return
  if (currentStepKey.value !== 'app') {
    message.success('保存成功')
  }
  if (currentStepKey.value === 'services') {
    router.push('/product-v4/develop/list')
    return
  }
  currentStep.value += 1
  if (currentStepKey.value === 'product') await loadProductConfig()
  if (currentStepKey.value === 'app') await loadAppConfig()
  if (currentStepKey.value === 'services') await loadServices()
}

function handleExit() {
  modal.confirm({
    title: '退出开发',
    content: '未保存的修改将丢失，是否退出？',
    okText: '退出',
    onOk: () => router.push('/product-v4/develop/list')
  })
}
</script>

<style scoped>
.product-head {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}
.product-avatar {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 48px;
  height: 48px;
  flex: 0 0 48px;
  overflow: hidden;
  border-radius: 10px;
  background: #e0f2fe;
  color: #0284c7;
  font-size: 24px;
}
.product-avatar img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.product-title {
  flex: 1;
  min-width: 0;
}
.title-line {
  display: flex;
  align-items: center;
  gap: 8px;
}
.title-line h2 {
  margin: 0;
  font-size: 16px;
  font-weight: 700;
  color: #0f172a;
}
.product-desc {
  margin-top: 4px;
  font-size: 12px;
  color: #64748b;
}
.product-sdk {
  font-size: 12px;
  color: #94a3b8;
  white-space: nowrap;
}
.product-sdk b {
  color: #475569;
  font-weight: 600;
}
.product-meta {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
  margin-top: 14px;
}
.meta-item {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 10px 12px;
  border: 1px solid #f1f5f9;
  border-radius: 8px;
}
.meta-label {
  font-size: 11px;
  color: #94a3b8;
  white-space: nowrap;
}
.meta-value {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 13px;
  font-weight: 600;
  color: #0f172a;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.toolbar {
  display: flex;
  justify-content: flex-end;
  margin-bottom: 12px;
}
.page-body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
}
.footer-bar {
  flex: 0 0 auto;
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 12px;
  padding: 12px 16px;
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  box-shadow: 0 -2px 8px rgba(15, 23, 42, 0.06);
}
</style>

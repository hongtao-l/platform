<template>
  <hmContainer>
    <PageBackBar
      title="管理产品"
      :subtitle="detail.productName"
      back-text="返回审核列表"
      back-to="/product-v4/audit/list"
    />

    <a-card variant="borderless" class="mb-16">
      <a-descriptions :column="3" size="small">
        <a-descriptions-item label="产品名称">{{ detail.productName || '—' }}</a-descriptions-item>
        <a-descriptions-item label="产品ID">
          <span class="font-mono">{{ detail.productId || '—' }}</span>
        </a-descriptions-item>
        <a-descriptions-item label="产品型号">{{ detail.productModel || '—' }}</a-descriptions-item>
        <a-descriptions-item label="所属类目">{{ detail.categoryName || '—' }}</a-descriptions-item>
        <a-descriptions-item label="状态">{{ productStatusLabel(detail.productStatus) }}</a-descriptions-item>
        <a-descriptions-item label="产品描述">{{ detail.productDescr || '—' }}</a-descriptions-item>
      </a-descriptions>
    </a-card>

    <a-card variant="borderless" class="mb-16">
      <div class="cap-card">
        <div>
          <div class="cap-title">物模型配置</div>
          <div class="cap-summary">
            标准能力项 <span class="highlight">{{ detail.standardCount || 0 }}</span> 个 ·
            自定义能力项 <span class="highlight">{{ detail.customCount || 0 }}</span> 个 ·
            参数 <span class="highlight">{{ detail.paramCount || 0 }}</span> 个
          </div>
        </div>
        <a-button type="primary" @click="openDialog">查看/修改</a-button>
      </div>
    </a-card>

    <a-card v-if="hasAppConfig" variant="borderless" class="mb-16">
      <div class="cap-card mb-16">
        <div class="cap-title">APP 控制面板配置</div>
      </div>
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

    <a-card variant="borderless" class="mb-16">
      <div class="cap-card mb-16">
        <div class="cap-title">产品配置</div>
        <a-button type="primary" :loading="productConfigSaving" @click="saveProductConfig">保存</a-button>
      </div>
      <ProductConfigStep
        :config="productConfig"
        :loading="productConfigLoading"
        :own-config="productConfigOwn"
        :inherited-from-category-name="productConfigInheritedName"
      />
    </a-card>

    <a-card variant="borderless">
      <div class="cap-card mb-16">
        <div class="cap-title">平台服务配置</div>
        <a-button type="primary" :loading="serviceSaving" @click="saveServices">保存</a-button>
      </div>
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

    <a-modal
      v-model:open="dialogVisible"
      title="物模型配置"
      :width="1200"
      :mask="{ closable: false }"
      destroy-on-hidden
    >
      <div class="dialog-toolbar">
        <a-button @click="tslVisible = true">查看 TSL</a-button>
      </div>
      <CapabilityDefinition
        v-model="capabilities"
        :product-id="productId"
        @view-tsl="tslVisible = true"
        @view-example="tslVisible = true"
      />
      <template #footer>
        <a-button @click="dialogVisible = false">关闭</a-button>
        <a-button type="primary" :loading="saving" @click="handleSave">保存,完成</a-button>
      </template>
    </a-modal>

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
import { useRoute } from 'vue-router'
import {
  v4GetProductDetail,
  v4GetProductCapabilityConfig,
  v4SaveProductCapabilityConfig,
  v4GetProductAppConfig,
  v4SaveProductAppConfig,
  v4GetProductConfig,
  v4SaveProductConfig,
  v4GetProductServices,
  v4SaveProductServices
} from '@/api/productManageV4'
import { v4CategoryDetail } from '@/api/thingModelV4'
import PageBackBar from '@/views/thingModelV4/components/PageBackBar.vue'
import CapabilityDefinition from '../../components/CapabilityDefinition.vue'
import TslDialog from '../../components/TslDialog.vue'
import ProductConfigStep from '../../develop/components/ProductConfigStep.vue'
import {
  defaultProductConfig,
  hasProductConfigContent,
  parseProductConfig,
  validateProductConfig
} from '@/views/thingModelV4/category/components/ProductConfigEditor.vue'
import { productStatusLabel } from '../../utils/productStatus'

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

const { message } = App.useApp()
const route = useRoute()

const productId = computed(() => String(route.query.productId || ''))
const detail = ref({})
const capabilities = ref([])
const dialogVisible = ref(false)
const tslVisible = ref(false)
const saving = ref(false)

const appConfigIdentifiers = ref([])
const appConfigOwn = ref(false)
const appConfigInheritedName = ref('')
const appConfigRef = ref(null)
const appConfigValues = ref(null)
const serviceItems = ref([])
const serviceSaving = ref(false)
const productConfig = ref(defaultProductConfig())
const productConfigLoading = ref(true)
const productConfigOwn = ref(false)
const productConfigInheritedName = ref('')
const productConfigSaving = ref(false)

const appConfigComponent = computed(() => {
  for (const identifier of appConfigIdentifiers.value) {
    const component = appConfigComponents[normalizeIdentifier(identifier)]
    if (component) return component
  }
  return null
})
const hasAppConfig = computed(() => Boolean(appConfigComponent.value))
watch(appConfigComponent, () => nextTick(applyAppConfigValues))

const serviceColumns = [
  { key: 'serviceId', title: '服务ID', width: 120, align: 'center', dataIndex: 'serviceId' },
  { key: 'serviceName', title: '服务名称', width: 160, dataIndex: 'serviceName' },
  { key: 'description', title: '服务描述', width: 260, ellipsis: true, dataIndex: 'description' },
  { key: 'enabled', title: '是否支持', width: 110, align: 'center' }
]

onMounted(async () => {
  if (!productId.value) {
    message.warning('缺少产品ID')
    return
  }
  await loadDetail()
  await Promise.all([loadAppConfig(), loadProductConfig(), loadServices()])
})

async function loadDetail() {
  const res = await v4GetProductDetail({ productId: productId.value })
  if (res?.code !== 0) return
  detail.value = res.data || {}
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

async function saveProductConfig() {
  const error = validateProductConfig(productConfig.value)
  if (error) {
    message.warning(error)
    return
  }
  productConfigSaving.value = true
  try {
    const config = hasProductConfigContent(productConfig.value)
      ? JSON.stringify(productConfig.value)
      : '{}'
    const res = await v4SaveProductConfig({ productId: productId.value, config })
    if (res?.code !== 0) return
    message.success('产品配置保存成功')
    await loadProductConfig()
  } finally {
    productConfigSaving.value = false
  }
}

async function loadServices() {
  const res = await v4GetProductServices({ productId: productId.value })
  if (res?.code !== 0) return
  serviceItems.value = res.data?.list || []
}

async function saveServices() {
  serviceSaving.value = true
  try {
    const list = serviceItems.value.map(item => ({
      serviceId: String(item.serviceId || ''),
      serviceName: item.serviceName || '',
      description: item.description || '',
      enabled: !!item.enabled
    }))
    const res = await v4SaveProductServices({ productId: productId.value, list })
    if (res?.code !== 0) return
    message.success('平台服务配置保存成功')
  } finally {
    serviceSaving.value = false
  }
}

async function openDialog() {
  const res = await v4GetProductCapabilityConfig({ productId: productId.value })
  capabilities.value = res.data?.list || []
  dialogVisible.value = true
}

async function handleSave() {
  saving.value = true
  try {
    const res = await v4SaveProductCapabilityConfig({
      productId: productId.value,
      capabilities: capabilities.value
    })
    if (res?.code !== 0) return
    message.success('保存成功')
    dialogVisible.value = false
    loadDetail()
  } finally {
    saving.value = false
  }
}
</script>

<style scoped>
.cap-card {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.cap-title {
  font-size: 14px;
  font-weight: 700;
  color: #0f172a;
  margin-bottom: 6px;
}
.cap-summary {
  font-size: 12px;
  color: #64748b;
}
.highlight {
  color: #0284c7;
  font-weight: 600;
}
.dialog-toolbar {
  display: flex;
  justify-content: flex-end;
  margin-bottom: 12px;
}
</style>

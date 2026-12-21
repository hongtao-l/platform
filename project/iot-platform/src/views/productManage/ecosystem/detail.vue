<template>
  <hmContainer hide-title>
    <!-- 顶部标题栏 -->
    <div class="detail-topbar">
      <div class="detail-topbar-left">
        <a-button type="text" @click="router.back()" class="back-btn">
          <template #icon><ArrowLeftOutlined /></template> 返回
        </a-button>
        <span class="page-title">方案详情</span>
      </div>
      <div class="detail-topbar-right">
        <a-button v-if="!isPlatformAdmin && detail?.canAdopt" type="primary" @click="adoptVisible = true">
          <template #icon><CheckOutlined /></template>选用此方案
        </a-button>
        <a-tooltip v-else-if="!isPlatformAdmin && detail" :title="detail.adoptDisabledReason || '不可选用'">
          <a-button type="primary" disabled>
            <template #icon><CheckOutlined /></template>选用此方案
          </a-button>
        </a-tooltip>
      </div>
    </div>

    <a-card variant="borderless" class="detail-card">
      <a-spin :spinning="!detail">
        <template v-if="detail">
          <!-- 基础信息 descriptions -->
          <a-descriptions :items="baseItems" :column="2" bordered size="small" class="base-desc">
            <template #contentRender="{ item }">
              <template v-if="item.key === 'productId'">
                {{ detail.productId }}
                <a-tag color="default" class="ml-6">{{ detail.productModel || '—' }}</a-tag>
              </template>
              <template v-else-if="item.key === 'companyName'">
                {{ detail.companyName }}
                <a-tag color="default" class="ml-6">{{ detail.companyId }}</a-tag>
              </template>
              <template v-else-if="item.key === 'images'">
                <div v-if="detail.images?.length" class="image-list">
                  <a-image
                    v-for="(url, i) in detail.images"
                    :key="i"
                    :src="url"
                    :preview="{
                      src: url,
                      images: detail.images,
                      current: i,
                    }"
                    :width="100"
                    :height="100"
                    fit="cover"
                    class="solution-img"
                  />
                </div>
                <span v-else class="text-placeholder">—</span>
              </template>
              <template v-else-if="item.key === 'documents'">
                <template v-if="detail.documents?.length">
                  <div v-for="(url, i) in detail.documents" :key="i" class="doc-item">
                    <FileTextOutlined class="doc-icon" />
                    <a :href="url" target="_blank">{{ getFileName(url) }}</a>
                  </div>
                </template>
                <span v-else class="text-placeholder">—</span>
              </template>
              <template v-else-if="item.key === 'openScope'">
                <a-tag v-if="detail.openScope === 1" color="success">公开</a-tag>
                <a-tag v-else-if="detail.openScope === 2" color="warning">{{ detail.targetMode === 2 ? '指定合作企业可见' : '仅合作企业可见' }}</a-tag>
                <span v-else class="text-placeholder">—</span>
              </template>
              <template v-else>{{ item.content }}</template>
            </template>
          </a-descriptions>

          <a-divider />

          <!-- 物模型能力 -->
          <div class="section">
            <h3 class="section-title">物模型配置</h3>
            <a-table v-if="detail.modelVersion === 2" :data-source="v4CapabilityRows" :columns="v4CapabilityColumns"
              bordered size="small" :pagination="false" row-key="identifier"
              :locale="{ emptyText: '暂无物模型能力' }" />
            <CapabilityConfig v-else :product-info="productInfoForCfg" :disabled="true" />
          </div>

          <a-divider />

          <!-- 固件版本 -->
          <div class="section">
            <h3 class="section-title">固件版本（仅已定版 · {{ detail.firmwareCount || 0 }} 个）</h3>
            <a-table :data-source="detail.firmwareList || []" :columns="firmwareColumns" bordered size="small"
              :pagination="false" row-key="firmwareId">
              <template #bodyCell="{ column, record }">
                <template v-if="column.key === 'firmwareType'">
                  {{ record.firmwareType === 1 ? '生产固件' : '升级固件' }}
                </template>
              </template>
            </a-table>
          </div>
        </template>
      </a-spin>
    </a-card>

    <!-- 选用弹窗 -->
    <a-modal v-model:open="adoptVisible" title="选用此方案" :width="400" @after-close="adoptForm.derivedProductName = ''">
      <a-form :model="adoptForm" :label-col="{ span: 7 }" :wrapper-col="{ span: 16 }">
        <a-form-item label="派生产品名称" required>
          <a-input v-model:value="adoptForm.derivedProductName"
            :placeholder="'默认：' + (detail?.productName || '') + '-' + (detail?.companyName || '')" />
        </a-form-item>
      </a-form>
      <template #footer>
        <a-space>
          <a-button @click="adoptVisible = false"><template #icon><CloseOutlined /></template>取消</a-button>
          <a-button type="primary" :loading="adopting" @click="handleAdopt"><template #icon><CheckOutlined /></template>确认选用</a-button>
        </a-space>
      </template>
    </a-modal>
  </hmContainer>  
</template>

<script setup>
import { ref, computed, onMounted, provide } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { App } from 'antdv-next'
import { ArrowLeftOutlined, CheckOutlined, FileTextOutlined, CloseOutlined } from '@antdv-next/icons'
import { useAppStore } from '@/stores/app.js'
import { getEcosystemSolutionDetailAPI, adoptEcosystemSolutionAPI } from '@/api/productManage/ecosystem.js'
import { getProductDevelopConfigAPI } from '@/api/productManage/product.js'
import CapabilityConfig from '@/views/productManage/product/develop/step/capabilityConfig/index.vue'

const { message } = App.useApp()
const router = useRouter()
const route = useRoute()
const appStore = useAppStore()
const isPlatformAdmin = computed(() => appStore.isPlatform)
const detail = ref(null)
const adoptVisible = ref(false)
const adoptForm = ref({ derivedProductName: '' })
const adopting = ref(false)
const ready = ref(false)

const baseItems = computed(() => [
  { key: 'productName', label: '方案产品', content: detail.value?.productName || '—' },
  { key: 'productId', label: '产品ID' },
  { key: 'modelVersion', label: '产品版本', content: detail.value?.modelVersion === 2 ? 'V4' : '旧版' },
  { key: 'categoryPath', label: '产品类目', content: detail.value?.categoryPath || '—' },
  { key: 'companyName', label: '方案企业' },
  { key: 'description', label: '方案描述', span: 2, content: detail.value?.description || '—' },
  { key: 'contactInfo', label: '联系方式', content: detail.value?.contactInfo || '—' },
  { key: 'listedAt', label: '上架时间', content: detail.value?.listedAt || '—' },
  { key: 'techParams', label: '技术参数', span: 2, content: detail.value?.techParams || '—' },
  { key: 'images', label: '方案图片', span: 2 },
  { key: 'documents', label: '方案文档', span: 2 },
  { key: 'openScope', label: '开放范围', span: 2 },
])

const firmwareColumns = [
  { key: 'firmwareName', title: '固件名称', dataIndex: 'firmwareName', width: 140 },
  { key: 'firmwareVersion', title: '版本号', dataIndex: 'firmwareVersion', width: 120 },
  { key: 'firmwareType', title: '固件类型', width: 100 },
  { key: 'sdkVersion', title: 'SDK版本', dataIndex: 'sdkVersion', width: 120 },
]

// V4 方案：只读展示 tm_v4 能力项
const v4CapabilityColumns = [
  { key: 'capabilityName', title: '能力项', dataIndex: 'capabilityName', width: 180 },
  { key: 'identifier', title: '标识', dataIndex: 'identifier', width: 180 },
  { key: 'typeText', title: '类型', dataIndex: 'typeText', width: 90 },
  { key: 'sourceText', title: '来源', dataIndex: 'sourceText', width: 90 },
  { key: 'capabilityJson', title: '参数', dataIndex: 'capabilityJson', ellipsis: true },
]
const v4CapabilityRows = computed(() => {
  const rows = []
  const typeText = (t) => (t === 1 ? '属性' : t === 2 ? '服务' : t === 3 ? '事件' : '—')
  for (const cfg of detail.value?.capabilityConfigs || []) {
    for (const item of cfg.standard?.selected || []) {
      rows.push({ ...item, sourceText: '标准', typeText: typeText(item.capabilityType) })
    }
    for (const item of cfg.custom?.selected || []) {
      rows.push({ ...item, sourceText: '自定义', typeText: typeText(item.capabilityType) })
    }
  }
  return rows
})

const productInfoForCfg = computed(() => {
  if (!detail.value) return {}
  return {
    productId: detail.value.productId,
    productName: detail.value.productName,
    productModel: detail.value.productModel || '',
    categoryId: detail.value.categoryId,
    productType: detail.value.productType || 0,
  }
})

// 注入物模型上下文，供 CapabilityConfig 及其子组件使用（只读展示）
provide('productDevelop', {
  disabled: ref(true),
  ready,
  getProductDevelopConfigAPI: (configType) =>
    getProductDevelopConfigAPI(detail.value?.productId, configType),
  saveProductDevelopConfigAPI: () => Promise.resolve({ code: -1 }),
})

onMounted(() => {
  loadDetail()
})

async function loadDetail() {
  const id = route.query.solutionId
  if (!id) { message.error('缺少方案ID'); router.back(); return }
  try {
    const res = await getEcosystemSolutionDetailAPI(Number(id))
    if (res.code === 0) {
      detail.value = res.data
      ready.value = true
    }
  } catch { /* */ }
}

function getFileName(url) {
  if (!url) return ''
  return decodeURIComponent(url.split('/').pop().split('?')[0])
}

async function handleAdopt() {
  adopting.value = true
  try {
    const res = await adoptEcosystemSolutionAPI({
      solutionId: detail.value.solutionId,
      derivedProductName: adoptForm.value.derivedProductName,
      modelVersion: detail.value.modelVersion,
    })
    if (res.code === 0) {
      message.success('选用成功')
      adoptVisible.value = false
      router.push({ path: '/product' })
    }
  } finally { adopting.value = false }
}
</script>

<style scoped>
.detail-page { padding: 0; }

.detail-topbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 0 16px;
}
.detail-topbar-left { display: flex; align-items: center; gap: 8px; }
.back-btn { font-size: 14px; padding: 0 4px; }
.page-title { font-size: 16px; font-weight: 600; color: #303133; }

.detail-card { border-radius: 6px; }

.base-desc { margin-bottom: 0; }

.image-list { display: flex; flex-wrap: wrap; gap: 8px; }
.solution-img {
  border-radius: 4px;
  border: 1px solid #e4e7ed;
  cursor: pointer;
}

.doc-item { display: flex; align-items: center; gap: 4px; line-height: 28px; }
.doc-icon { color: #909399; }

.text-placeholder { color: #c0c4cc; }

.section { margin-bottom: 4px; }
.section-title { font-size: 15px; font-weight: 600; margin: 0 0 12px; color: #303133; }

</style>

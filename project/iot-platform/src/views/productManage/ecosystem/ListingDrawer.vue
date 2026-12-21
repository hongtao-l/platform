<template>
  <a-drawer v-model:open="open" :title="`上架到生态方案库 - ${currentProduct?.productName || ''}`" :size="560"
    destroy-on-hidden :mask="{ closable: false }" class="no-modal-close">
    <a-form :model="form" layout="vertical" class="listing-form">

      <!-- 产品信息只读区 -->
      <div class="info-box mb-24">
        <span class="info-item">产品名称：<strong>{{ currentProduct?.productName }}</strong></span>
        <span class="info-sep">　</span>
        <span class="info-item">产品ID：<strong>{{ currentProduct?.productId }}</strong></span>
      </div>

      <a-divider class="mb-24" />

      <!-- 方案描述 -->
      <a-form-item label="方案描述" required>
        <a-textarea
          v-model:value="form.description"
          :rows="4"
          placeholder="描述方案的卖点、适用场景"
          :maxlength="500"
          show-count
        />
      </a-form-item>

      <!-- 技术参数 -->
      <a-form-item label="技术参数说明">
        <a-textarea
          v-model:value="form.techParams"
          :rows="4"
          placeholder="主控、传感器、分辨率等技术参数"
          :maxlength="500"
          show-count
        />
      </a-form-item>

      <!-- 方案图片 -->
      <a-form-item label="方案图片">
        <uploadImage v-model="form.images" :limit="9" />
      </a-form-item>

      <!-- 方案文档 -->
      <a-form-item label="方案文档">
        <uploadImage v-model="form.documents" :limit="5" :accept="'.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx'"
          list-type="text" />
        <div class="upload-tip">支持 PDF、Word、Excel 等文档，单文件不超过 20MB</div>
      </a-form-item>

      <!-- 联系方式 -->
      <a-form-item label="联系方式">
        <a-input v-model:value="form.contactInfo" placeholder="邮箱或电话" />
      </a-form-item>

      <a-divider class="mb-24" />

      <!-- 硬件定价 -->
      <a-form-item label="硬件定价（元，选填）">
        <div class="price-input-wrap">
          <a-button circle size="small" @click="adjustPrice(-1)">
            <template #icon><MinusOutlined /></template>
          </a-button>
          <a-input-number
            v-model:value="form.hardwarePrice"
            class="price-input"
            placeholder="请输入硬件定价"
            :min="0"
            :precision="2"
          />
          <a-button circle size="small" @click="adjustPrice(1)">
            <template #icon><PlusOutlined /></template>
          </a-button>
          <span class="price-unit">元</span>
        </div>
      </a-form-item>

      <a-divider class="mb-24" />

      <!-- 开放范围 -->
      <a-form-item label="开放范围" required>
        <a-radio-group v-model:value="form.openScope" :options="openScopeOptions" />
      </a-form-item>
      <a-form-item v-if="form.openScope === 2" label="定向范围" required>
        <a-radio-group v-model:value="form.targetMode" :options="targetModeOptions" />
      </a-form-item>
      <a-form-item v-if="form.openScope === 2 && form.targetMode === 2" label="合作企业" required>
        <a-select
          v-model:value="form.enterpriseIds"
          mode="multiple"
          :options="companyOptions"
          :field-names="{ label: 'partnerCompanyName', value: 'partnerCompanyId' }"
          :option-filter-prop="['partnerCompanyName', 'partnerCompanyId']"
          placeholder="输入企业名称搜索"
          :loading="companyLoading"
          style="width: 100%"
          show-search
          allow-clear
        />
      </a-form-item>

    </a-form>

    <!-- 底部按钮固定在 drawer footer -->
    <template #footer>
      <a-space>
        <a-button @click="open = false"><template #icon><CloseOutlined /></template>取消</a-button>
        <a-button type="primary" :loading="submitting" @click="handleSubmit"><template #icon><CheckOutlined /></template>提交上架申请</a-button>
      </a-space>
    </template>
  </a-drawer>
</template>

<script setup>
import { ref, reactive, watch } from 'vue'
import { App } from 'antdv-next'
import { PlusOutlined, MinusOutlined, CheckOutlined, CloseOutlined } from '@antdv-next/icons'
import { useRouter } from 'vue-router'
import { submitEcosystemSolutionAPI } from '@/api/productManage/ecosystem.js'
import { getCooperationCompanyList } from '@/api/company/cooperation.js'
import uploadImage from '@/components/upload/uploadImage.vue'

const { message, modal } = App.useApp()
const props = defineProps({
  modelValue: Boolean,
  product: { type: Object, default: () => ({}) },
})
const emit = defineEmits(['update:modelValue', 'success'])

const router = useRouter()

const open = ref(false)
watch(() => props.modelValue, v => open.value = v)
watch(open, v => emit('update:modelValue', v))

const submitting = ref(false)
const currentProduct = ref(null)

const openScopeOptions = [
  { label: '公开（所有人可见）', value: 1 },
  { label: '定向开放', value: 2 },
]
const targetModeOptions = [
  { label: '仅合作企业可见', value: 1 },
  { label: '指定合作企业可见', value: 2 },
]

const form = reactive({
  description: '',
  techParams: '',
  hardwarePrice: null,
  contactInfo: '',
  openScope: 1,
  targetMode: 1,
  enterpriseIds: [],
  images: [],
  documents: [],
})

watch(open, v => {
  if (v) {
    currentProduct.value = props.product
    form.description = ''
    form.techParams = ''
    form.hardwarePrice = null
    form.contactInfo = ''
    form.openScope = 1
    form.targetMode = 1
    form.enterpriseIds = []
    form.images = []
    form.documents = []
    companyOptions.value = []
    loadAllCompanies()
  }
})

function adjustPrice(delta) {
  const cur = Number(form.hardwarePrice) || 0
  form.hardwarePrice = Math.max(0, +(cur + delta).toFixed(2))
}

const companyOptions = ref([])
const companyLoading = ref(false)

async function loadAllCompanies() {
  companyLoading.value = true
  try {
    const res = await getCooperationCompanyList({})
    if (res.code === 0) {
      companyOptions.value = res.data?.list || []
    }
  } finally { companyLoading.value = false }
}

async function handleSubmit() {
  if (!form.description.trim()) { message.warning('请填写方案描述'); return }
  if (form.openScope === 2 && form.targetMode === 2 && form.enterpriseIds.length === 0) { message.warning('指定合作企业可见时请至少选择一家合作企业'); return }
  submitting.value = true
  try {
    const res = await submitEcosystemSolutionAPI({
      productId: currentProduct.value?.productId,
      description: form.description,
      techParams: form.techParams,
      hardwarePrice: form.hardwarePrice || 0,
      images: form.images,
      documents: form.documents,
      contactInfo: form.contactInfo,
      openScope: form.openScope,
      targetMode: form.targetMode,
      // 公开或「仅合作企业可见」时企业列表为空
      enterpriseIds: form.openScope === 1 || form.targetMode === 1 ? [] : form.enterpriseIds,
    })
    if (res.code === 0) {
      emit('success')
      open.value = false
      // 提交成功后的引导确认：onOk 时跳转，取消则留在当前页
      modal.confirm({
        title: '提交成功',
        content: '您的方案已发布，等待平台审核。您可前往「我的方案产品」查看审核进度。',
        okText: '立即前往',
        cancelText: '我知道了',
        onOk: () => {
          router.push('/product/my-solutions')
        },
      })
    }
  } finally { submitting.value = false }
}
</script>

<style scoped>
.listing-form { padding: 0 4px; }

/* 禁止点击遮罩层关闭弹窗，仅允许X按钮关闭 */
.no-modal-close :deep(.ant-modal-wrap) { pointer-events: none; }
.no-modal-close :deep(.ant-drawer) { pointer-events: auto; }

/* 产品信息区 */
.info-box {
  background: #f5f7fa;
  border-radius: 6px;
  padding: 12px 20px;
  font-size: 13px;
  color: #606266;
}
.info-item strong { color: #303133; margin-left: 4px; }
.info-sep { display: inline-block; width: 24px; }

/* 文档上传提示 */
.upload-tip {
  font-size: 12px;
  color: #909399;
  margin-top: 4px;
  line-height: 1.4;
}

/* 硬件定价步进器 */
.price-input-wrap {
  display: flex;
  align-items: center;
  gap: 8px;
}
.price-input {
  width: 160px;
}
.price-unit {
  font-size: 13px;
  color: #606266;
}

/* 间距辅助 */
</style>

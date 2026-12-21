<script setup>
import { CloseOutlined, SaveOutlined } from '@antdv-next/icons'

import { ref, watch, computed, nextTick, h } from 'vue'
import { App } from 'antdv-next'
import cooperativeCompanySelect from '@/components/select/cooperativeCompanySelect.vue'
import productSelect from './productSelect.vue'
import appPlatformCascader from '@/components/select/appPlatformCascader.vue'
import DirectShareList from './DirectShareList.vue'
import DistributionShareList from './DistributionShareList.vue'
import { createAutoShare, updateAutoShare, getAutoShareDetail } from '@/api/share/autoShare.js'
import { useAppStore } from '@/stores/app.js'

const { message, modal } = App.useApp()

const props = defineProps({
  /** 编辑时传入行数据（含 id），为 null 则新建 */
  editData: { type: Object, default: null },
  // 平台账号代操作：所选 App 企业（分出方）
  appCompanyId: { type: String, default: '' },
  appCompanyName: { type: String, default: '' },
})

const visible = defineModel({ type: Boolean, default: false })
const emit = defineEmits(['success'])
const appStore = useAppStore()
const isPlatform = computed(() => appStore.isPlatform)

const isEdit = computed(() => !!props.editData?.id)
const drawerTitle = computed(() => isEdit.value ? '编辑自动配置' : '添加自动配置')

// App 企业：编辑时以配置本身为准（避免「全部企业」视图下与所选企业不一致）
const appCompanyIdResolved = computed(() =>
  isEdit.value ? (props.editData?.fromCompanyId || props.appCompanyId) : props.appCompanyId
)
const appCompanyNameResolved = computed(() =>
  isEdit.value ? (props.editData?.fromCompanyName || props.appCompanyName) : props.appCompanyName
)

// ── 表单 ──
const formRef = ref()
const submitting = ref(false)
const detailLoading = ref(false)
const form = ref({
  appPlatforms: [],
  deviceSource: 1,
  cooperationCompanyId: '',
  productId: '',
})

// ── 分润企业列表（v-model 绑定，方便回显） ──
const directShareList = ref([])
const distributionShareList = ref([])

const rules = {
  appPlatforms: [{ required: true, message: '请选择分润应用', trigger: 'change', type: 'array', min: 1 }],
  deviceSource: [{ required: true, message: '请选择设备来源', trigger: 'change' }],
  cooperationCompanyId: [{ required: true, message: '请选择合作企业', trigger: 'change' }],
  productId: [{ required: true, message: '请选择产品', trigger: 'change' }],
}

const deviceSourceOptions = [
  { label: '自有设备', value: 1 },
  { label: '合作设备', value: 2 },
]

const needPartner = computed(() => form.value.deviceSource === 2)

// productSelect 需要的 companyId：自有设备用当前企业，合作设备用合作企业
const productCompanyId = computed(() =>
  needPartner.value ? form.value.cooperationCompanyId : (appCompanyIdResolved.value || appStore.companyId)
)

// ── 选中的产品信息 ──
const selectedProduct = ref(null)

function handleProductChange(value, product) {
  selectedProduct.value = product || null
}

// 设备来源切换时清空合作企业和产品（由 @change 触发，不用 watch）
function handleDeviceSourceChange() {
  form.value.cooperationCompanyId = ''
  form.value.productId = ''
  selectedProduct.value = null
  nextTick(() => formRef.value?.clearValidate(['cooperationCompanyId', 'productId']))
}

// 合作企业切换时清空产品（由 @change 触发，不用 watch）
function handleCooperationCompanyChange() {
  form.value.productId = ''
  selectedProduct.value = null
  nextTick(() => formRef.value?.clearValidate(['productId']))
}

// 重置表单
function resetForm() {
  form.value = {
    appPlatforms: [],
    deviceSource: 1,
    cooperationCompanyId: '',
    productId: '',
  }
  selectedProduct.value = null
  directShareList.value = []
  distributionShareList.value = []
  formRef.value?.clearValidate()
}

// ── 加载详情（编辑回显） ──
async function loadDetail(id) {
  detailLoading.value = true
  try {
    const res = await getAutoShareDetail(id)
    if (res.code === 0 && res.data) {
      const d = res.data
      // app 字段是 JSON 字符串，需要解析
      let parsedApp = []
      try {
        parsedApp = d.app ? JSON.parse(d.app) : []
      } catch { parsedApp = [] }

      form.value = {
        appPlatforms: parsedApp,
        deviceSource: d.deviceSource ?? 1,
        cooperationCompanyId: d.cooperationCompanyId || '',
        productId: d.productId || '',
      }
      selectedProduct.value = {
        productId: d.productId || '',
      }
      console.log(form.value)
      // 回显直接分润列表（接口字段: directShareConfig）
      directShareList.value = (d.directShareConfig || []).map(item => ({
        companyId: item.companyId,
        companyType: item.companyType,
        companyName: item.companyName || item.companyId,
        companyTag: item.companyType === 1 ? '合作企业' : '下级企业',
        shareRate: item.shareRate,
        serviceRates: (item.serviceRates || []).map(r => ({ ...r })),
      }))
      // 回显设备分成（接口字段: deviceShareConfig，单个对象）
      const ds = d.deviceShareConfig
      if (ds?.companyId) {
        distributionShareList.value = [{
          companyId: ds.companyId,
          companyType: ds.companyType,
          companyName: ds.companyName || ds.companyId,
          companyTag: ds.companyType === 1 ? '合作企业' : '下级企业',
          shareRate: ds.shareRate,
          serviceRates: (ds.serviceRates || []).map(r => ({ ...r })),
        }]
      } else {
        distributionShareList.value = []
      }
    }
  } catch (e) {
    console.error('加载详情失败:', e)
    message.error('加载详情失败')
  } finally {
    detailLoading.value = false
  }
}

// ── 提交 ──
async function handleSubmit() {
  await formRef.value.validate()

  // 校验：直接分润企业与分销分润企业不能是同一个企业
  if (distributionShareList.value.length) {
    const distCompanyId = distributionShareList.value[0].companyId
    if (distCompanyId && directShareList.value.some(item => item.companyId === distCompanyId)) {
      message.warning('分销分润企业不能与直接分润企业重复，请修改')
      return
    }
  }

  submitting.value = true
  try {
    const data = {
      app: JSON.stringify(form.value.appPlatforms),
      deviceSource: form.value.deviceSource,
      productId: form.value.productId,
      directShareConfig: directShareList.value.map(item => ({
        companyId: item.companyId,
        companyType: item.companyType,
        shareRate: item.shareRate,
        serviceRates: item.serviceRates || [],
      })),
      // deviceShareConfig 是单个对象，取列表第一项；无则传空对象
      deviceShareConfig: distributionShareList.value.length
        ? {
          companyId: distributionShareList.value[0].companyId,
          companyType: distributionShareList.value[0].companyType,
          shareRate: distributionShareList.value[0].shareRate,
          serviceRates: distributionShareList.value[0].serviceRates || [],
        }
        : { companyId: '', companyType: 0, shareRate: 0 },
    }
    if (needPartner.value) data.cooperationCompanyId = form.value.cooperationCompanyId
    if (isEdit.value) data.id = props.editData.id
    if (appCompanyIdResolved.value) data.fromCompanyId = appCompanyIdResolved.value

    const res = isEdit.value ? await updateAutoShare(data) : await createAutoShare(data)

    if (res.code === 40200) {
      modal.error({
        title: isEdit.value ? '修改失败' : '创建失败',
        content: h('div', {
          style: {
            background: '#fef0f0',
            border: '1px solid #fde2e2',
            borderRadius: '6px',
            padding: '12px 16px',
            color: '#f56c6c',
            fontSize: '13px',
            lineHeight: '1.8',
            wordBreak: 'break-all',
          }
        }, res.msg),
        okText: '我知道了',
        okCancel: false,
      })
      return
    }
    if (res.code === 0) {
      message.success(isEdit.value ? '修改成功' : '创建成功')
      visible.value = false
      emit('success')
    }
  } finally {
    submitting.value = false
  }
}

// 打开时：新建则重置，编辑则加载详情
watch(visible, (val) => {
  if (val) {
    resetForm()
    if (isEdit.value) {
      loadDetail(props.editData.id)
    }
  }
})
</script>

<template>
  <a-drawer v-model:open="visible" :title="drawerTitle" :size="'55%'" destroy-on-hidden>
    <a-spin :spinning="detailLoading">
      <a-form ref="formRef" :model="form" :rules="rules" layout="vertical" class="pr-20">
        <!-- App 企业（平台代企业操作） -->
        <a-form-item v-if="isPlatform" label="App 企业">
          <div class="font-600">{{ appCompanyNameResolved || appCompanyIdResolved || '—' }}</div>
          <div class="text-12 color-#999">{{ appCompanyIdResolved }}</div>
        </a-form-item>

        <!-- 分润应用 -->
        <a-form-item label="分润应用" name="appPlatforms">
          <appPlatformCascader v-model="form.appPlatforms" :company-id="appCompanyIdResolved" multiple
            placeholder="请选择分润应用" class="w-full" />
        </a-form-item>

        <!-- 设备来源 -->
        <a-form-item label="设备来源" name="deviceSource">
          <a-radio-group v-model:value="form.deviceSource" :disabled="isEdit" :options="deviceSourceOptions"
            @change="handleDeviceSourceChange" />
        </a-form-item>
        <!-- 合作企业（仅合作设备时显示） -->
        <a-form-item v-if="needPartner" label="合作企业" name="cooperationCompanyId">
          <cooperativeCompanySelect v-model="form.cooperationCompanyId" :company-id="appCompanyIdResolved"
            placeholder="请选择合作企业" class="w-full" :disabled="isEdit" @change="handleCooperationCompanyChange" />
        </a-form-item>

        <!-- 选择产品 -->
        <a-form-item label="选择产品" name="productId">
          <productSelect v-model="form.productId" :company-id="productCompanyId"
            :disabled="isEdit || (needPartner && !form.cooperationCompanyId)" class="w-full"
            @change="handleProductChange" />
          <div v-show="selectedProduct" class="text-12 color-#999 mt-4">
            产品ID: {{ selectedProduct?.productId }}
          </div>
        </a-form-item>
      </a-form>

      <a-divider />

      <!-- 直接分润企业（directShareConfig） -->
      <DirectShareList v-model="directShareList" :company-id="appCompanyIdResolved" />

      <a-divider />

      <!-- 设备分成企业（deviceShareConfig） -->
      <DistributionShareList v-model="distributionShareList" :company-id="appCompanyIdResolved" />
    </a-spin>

    <template #footer>
      <div class="flex justify-end gap-8">
        <a-button @click="visible = false"><template #icon><CloseOutlined /></template>取消</a-button>
        <a-button type="primary" :loading="submitting" @click="handleSubmit">
          <template #icon><SaveOutlined /></template>{{ isEdit ? '保存修改' : '确认创建' }}
        </a-button>
      </div>
    </template>
  </a-drawer>
</template>

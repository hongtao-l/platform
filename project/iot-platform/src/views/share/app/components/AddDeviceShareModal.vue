<script setup>
/**
 * 添加/编辑分销分润 Modal
 *
 * 在 AddDirectShareModal 基础上顶部新增设备选择区域。
 * 替代原有 AllDeviceShare/SpecifyDeviceShare/RelationDeviceShare 三个组件。
 */
import { ref, watch, computed, reactive } from 'vue'
import { App } from 'antdv-next'
import companyDoubleCascader from '@/components/select/companyDoubleCascader.vue'
import uploadDragOnceFile from '@/components/upload/uploadDragOnceFile.vue'
import { getPackageServiceCategoryList } from '@/api/packages/packageService.js'
import { getDeviceDistributionBatchList, exportAvailableDevice } from '@/api/share/app.js'
import { saveAs } from '@/utils/download'
import { PlusOutlined, DeleteOutlined, DownloadOutlined, CloseOutlined, CheckOutlined } from '@antdv-next/icons'

const { message, modal } = App.useApp()

const props = defineProps({
  editData: { type: Object, default: null },
  /** 当前可分配设备数 */
  availableDeviceCount: { type: Number, default: 0 },
  /** 批次ID（用于下载可分配设备 + 加载分销批次） */
  batchId: { type: [String, Number], default: '' },
  /** 是否显示分销类型选择（创建分润第二步场景） */
  showDistributionType: { type: Boolean, default: false },
  /** 隐藏设备选择区域（自动分润配置场景） */
  hideDeviceSection: { type: Boolean, default: false },
  open: { type: Boolean, default: false },
  /** 父组件请求进行中（防连点：由父组件在 await 期间置位） */
  loading: { type: Boolean, default: false },
  /** 平台代企业操作：指定查询哪家企业的关联企业；为空则用登录账号自身企业 */
  companyId: { type: String, default: '' },
})

const emit = defineEmits(['update:open', 'submit'])

function setOpen(val) {
  emit('update:open', val)
}

// ── 设备方式 ──
const shareDeviceType = ref(1)  // 1=全部设备, 2=指定设备, 3=设备分销

const shareDeviceTypeOptions = [
  { value: 1, label: '全部设备' },
  { value: 2, label: '指定设备' },
  { value: 3, label: '按分销关系' },
]

// ── 分销类型（仅 showDistributionType 可见） ──
const distributionType = ref(1)

const distributionTypeOptions = [
  { value: 1, label: '我的设备分销' },
  { value: 2, label: '代理设备再分销' },
]

// ── 指定设备：文件上传 ──
const deviceFile = ref('')

// ── 设备分销：批次选择 ──
const batchList = ref([])
const batchLoading = ref(false)
const formDistId = ref(null)

async function loadBatchList() {
  if (!props.batchId || batchList.value.length) return
  batchLoading.value = true
  try {
    const params = { batchId: props.batchId }
    if (props.showDistributionType) params.distributionType = distributionType.value
    const res = await getDeviceDistributionBatchList(params)
    if (res.code === 0) batchList.value = (res.data || []).filter(e => e.deviceCount && e.deviceCount > 0)
  } finally { batchLoading.value = false }
}

// ── 企业 + 比例 ──
const formRef = ref(null)
const form = reactive({
  companyId: '',
  companyType: null,
  companyName: '',
  shareRate: null,
})

const serviceRates = ref([])

// ── 分类下拉数据 ──
const categoryList = ref([])
const categoryLoading = ref(false)

async function loadCategories() {
  categoryLoading.value = true
  try {
    const res = await getPackageServiceCategoryList()
    if (res.code === 0) {
      categoryList.value = (res.data?.list || []).map(c => ({
        catId: String(c.id),
        catName: c.name,
      }))
    }
  } catch {
    message.error('加载服务分类失败')
  } finally {
    categoryLoading.value = false
  }
}

const selectedCatIds = computed(() =>
  new Set(serviceRates.value.filter(r => r.catId).map(r => r.catId))
)

const allSelected = computed(() =>
  categoryList.value.length > 0 && selectedCatIds.value.size >= categoryList.value.length
)

const isDirty = computed(() =>
  form.companyId || form.shareRate != null || serviceRates.value.length > 0 || deviceFile.value
)

// ── 下载可分配设备 ──
const downloading = ref(false)
async function handleDownloadDevice() {
  if (!props.batchId) return
  downloading.value = true
  try {
    const res = await exportAvailableDevice(props.batchId)
    saveAs(res)
  } catch {
    message.error('下载失败')
  } finally {
    downloading.value = false
  }
}

// ── 企业选择 ──
function handleCompanyChange(data) {
  form.companyName = data?.name || ''
}

// ── 分类行操作 ──
function addServiceRate() {
  serviceRates.value.push({ catId: '', catName: '', rate: null })
}

function removeServiceRate(index) {
  serviceRates.value.splice(index, 1)
}

function handleCatChange(index, catId) {
  serviceRates.value[index].catId = catId
  const cat = categoryList.value.find(c => c.catId === catId)
  if (cat) {
    serviceRates.value[index].catName = cat.catName
  }
}

// ── 保存 ──
async function handleSave() {
  // 防连点重入守卫：父组件请求未返回前忽略重复点击
  if (props.loading) return

  // 校验设备方式（自动分润场景跳过）
  if (!props.hideDeviceSection) {
    if (shareDeviceType.value === 2 && !deviceFile.value) {
      message.warning('请上传 License 文件'); return
    }
    if (shareDeviceType.value === 3 && !formDistId.value) {
      message.warning('请选择分销批次'); return
    }
  }

  // 校验企业 + 比例
  if (!form.companyId) { message.warning('请选择企业'); return }
  if (form.shareRate == null || form.shareRate === '') { message.warning('请输入默认分润比例'); return }

  const validRates = serviceRates.value
    .filter(r => r.catId)
    .map(r => ({ catId: r.catId, catName: r.catName, rate: r.rate }))

  const data = {
    shareDeviceType: shareDeviceType.value,
    companyId: form.companyId,
    companyType: form.companyType,
    companyName: form.companyName,
    shareRate: Number(form.shareRate),
    serviceRates: validRates,
  }

  // 设备方式特定字段
  if (shareDeviceType.value === 2) {
    data.deviceFile = deviceFile.value
  }
  if (shareDeviceType.value === 3) {
    const batch = batchList.value.find(b => b.distributionId === formDistId.value)
    if (batch) {
      data.distributionId = batch.distributionId
      data.distributionNo = batch.distributionNo
    }
  }

  emit('submit', data)
}

// ── 关闭拦截 ──
function handleOpenChange(val) {
  if (val) {
    setOpen(true)
    return
  }
  if (isDirty.value) {
    // 有未保存配置时弹确认：onOk 确认放弃才关闭；onCancel 阻止关闭
    modal.confirm({
      title: '提示',
      content: '是否放弃配置？',
      okText: '放弃',
      okButtonProps: { danger: true },
      cancelButtonProps: { style: { display: 'none' } },
      onOk: () => {
        setOpen(false)
      },
    })
    return
  }
  setOpen(false)
}

function handleCancel() {
  setOpen(false)
}

// ── 编辑回填 ──
function fillEditData(data) {
  if (data) {
    shareDeviceType.value = data.shareDeviceType ?? 1
    form.companyId = data.companyId || ''
    form.companyType = data.companyType ?? null
    form.companyName = data.companyName || ''
    form.shareRate = data.shareRate ?? null
    serviceRates.value = (data.serviceRates || []).map(r => ({
      catId: r.catId || '',
      catName: r.catName || '',
      rate: r.rate ?? null,
    }))
    deviceFile.value = data.deviceFile || ''
    formDistId.value = data.distributionId ?? null
  } else {
    shareDeviceType.value = 1
    form.companyId = ''
    form.companyType = null
    form.companyName = ''
    form.shareRate = null
    serviceRates.value = []
    deviceFile.value = ''
    formDistId.value = null
  }
}

watch(() => props.editData, (data) => {
  fillEditData(data)
}, { immediate: true })

watch(() => props.open, (val) => {
  if (val) {
    loadCategories()
    if (props.showDistributionType && shareDeviceType.value === 3) loadBatchList()
    fillEditData(props.editData)
  }
})

// 切换设备方式时加载分销批次
watch(shareDeviceType, (val) => {
  if (val === 3) loadBatchList()
})

// 切换分销类型时清空
watch(distributionType, () => {
  batchList.value = []
  formDistId.value = null
})

const rules = {
  shareRate: [
    { required: true, message: '请输入默认分润比例', trigger: 'blur' },
  ],
}

const editMode = computed(() => !!props.editData)
</script>

<template>
  <a-modal
    :open="open"
    :title="editData ? '编辑分销分润' : '添加分销分润'"
    :width="700"
    :mask="{ closable: false }"
    destroy-on-hidden
    :confirm-loading="loading"
    @update:open="handleOpenChange"
  >
    <!-- 设备数提示 -->
    <div v-if="!hideDeviceSection" class="flex items-center gap-12 mb-16 text-14">
      <span class="font-600">当前可分配：{{ availableDeviceCount }} 台设备</span>
      <a-button size="small" :loading="downloading" @click="handleDownloadDevice">
        <template #icon><DownloadOutlined /></template>下载可分配设备
      </a-button>
    </div>

    <a-form ref="formRef" :model="form" :rules="rules" :label-col="{ flex: '110px' }">
      <template v-if="!hideDeviceSection">
      <!-- 选择设备方式 -->
      <a-form-item label="选择设备方式" required>
        <a-radio-group v-model:value="shareDeviceType" :options="shareDeviceTypeOptions" :disabled="editMode" />
      </a-form-item>

      <!-- [仅指定设备] 上传 License 文件 -->
      <a-form-item v-if="shareDeviceType === 2" label="License 文件" required>
        <uploadDragOnceFile
          v-model="deviceFile"
          accept=".xlsx,.xls,.csv"
          label="将文件拖到此处，或点击上传"
          hint="支持 .xlsx / .xls / .csv 格式"
        />
      </a-form-item>

      <!-- [仅设备分销] 选择分销批次 -->
      <a-form-item v-if="shareDeviceType === 3" label="分销批次" required>
        <div class="flex items-center gap-8">
          <a-select
            v-if="showDistributionType"
            v-model:value="distributionType"
            placeholder="分销类型"
            style="width: 140px"
            :disabled="editMode"
            :options="distributionTypeOptions"
          />
          <a-select
            v-model:value="formDistId"
            show-search
            allow-clear
            placeholder="选择分销批次"
            style="width: 280px"
            :loading="batchLoading"
            :disabled="editMode"
            :options="batchList.map(b => ({
              value: b.distributionId,
              label: `${b.distributionNo}（${b.companyName || ''}，${b.deviceCount ?? 0}台）`,
            }))"
            @focus="loadBatchList"
          />
        </div>
      </a-form-item>

      <a-divider />
      </template>

      <!-- 选择企业 -->
      <a-form-item label="选择企业" required>
        <companyDoubleCascader
          v-model="form.companyId"
          v-model:company-type="form.companyType"
          :company-id="companyId"
          placeholder="选择企业类型 / 企业"
          style="width: 100%"
          :disabled="editMode"
          @change="handleCompanyChange"
        />
      </a-form-item>

      <!-- 默认分润比例 -->
      <a-form-item label="默认分润比例" name="shareRate" required>
        <a-input-number
          v-model:value="form.shareRate"
          :precision="2"
          :min="0.01"
          :max="100"
          :controls="false"
          placeholder="请输入"
          style="width: 160px"
        >
          <template #suffix><span class="color-#999">%</span></template>
        </a-input-number>
      </a-form-item>

      <!-- 按服务分类比例（可选） -->
      <div class="mt-16 mb-8">
        <span class="font-600 text-14">按服务分类比例（可选）</span>
      </div>

      <a-spin :spinning="categoryLoading">
        <div class="service-rate-list">
          <div
            v-for="(item, index) in serviceRates"
            :key="index"
            class="flex items-center gap-8 mb-8"
          >
            <a-select
              v-model:value="item.catId"
              placeholder="选择服务分类"
              style="width: 200px"
              :options="categoryList.map(c => ({
                value: c.catId,
                label: c.catName,
                disabled: selectedCatIds.has(c.catId) && item.catId !== c.catId,
              }))"
              @change="(val) => handleCatChange(index, val)"
            />
            <a-input-number
              v-model:value="item.rate"
              :precision="2"
              :min="0.01"
              :max="100"
              :controls="false"
              placeholder="比例（选填）"
              style="width: 140px"
            >
              <template #suffix><span>%</span></template>
            </a-input-number>
            <a-button danger size="small" @click="removeServiceRate(index)">
              <template #icon><DeleteOutlined /></template>删除
            </a-button>
          </div>
        </div>
      </a-spin>

      <a-button
        :disabled="allSelected"
        class="mt-4"
        @click="addServiceRate"
      >
        <template #icon><PlusOutlined /></template>添加服务分类
      </a-button>
    </a-form>

    <template #footer>
      <div class="flex justify-end gap-8">
        <a-button @click="handleCancel">
          <template #icon><CloseOutlined /></template>取消
        </a-button>
        <a-button type="primary" :loading="loading" :disabled="loading" @click="handleSave">
          <template #icon><CheckOutlined /></template>保存
        </a-button>
      </div>
    </template>
  </a-modal>
</template>

<style scoped>
.service-rate-list {
  min-height: 0;
}
</style>

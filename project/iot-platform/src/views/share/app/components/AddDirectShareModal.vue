<script setup>
/**
 * 添加/编辑直接分润企业 Modal
 *
 * 替代原有 DirectShareConfig.vue 和 autoComponent/DirectShareList.vue 中的内联添加表单。
 * 支持默认分润比例 + 按服务分类单独配置比例。
 */
import { ref, watch, computed, reactive } from 'vue'
import { App } from 'antdv-next'
import companyDoubleCascader from '@/components/select/companyDoubleCascader.vue'
import { getPackageServiceCategoryList } from '@/api/packages/packageService.js'
import { PlusOutlined, DeleteOutlined, CloseOutlined, CheckOutlined } from '@antdv-next/icons'

const { message, modal } = App.useApp()

const props = defineProps({
  /** 编辑模式时的回填数据，null 为新建模式 */
  editData: { type: Object, default: null },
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

// ── 表单数据 ──
const formRef = ref(null)
const form = reactive({
  companyId: '',
  companyType: null,   // 1=合作企业, 2=下级企业
  companyName: '',
  shareRate: null,     // 默认分润比例
})

// 服务分类比例动态行
const serviceRates = ref([])  // [{catId, catName, rate}]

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

// 已选分类ID集合（用于下拉置灰）
const selectedCatIds = computed(() =>
  new Set(serviceRates.value.filter(r => r.catId).map(r => r.catId))
)

// 全部分类已添加
const allSelected = computed(() =>
  categoryList.value.length > 0 && selectedCatIds.value.size >= categoryList.value.length
)

// 表单是否已修改（用于关闭拦截）
const isDirty = computed(() =>
  form.companyId || form.shareRate != null || serviceRates.value.length > 0
)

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

  if (!form.companyId) { message.warning('请选择企业'); return }
  if (form.shareRate == null || form.shareRate === '') { message.warning('请输入默认分润比例'); return }

  // 过滤掉未选分类的空行
  const validRates = serviceRates.value
    .filter(r => r.catId)
    .map(r => ({ catId: r.catId, catName: r.catName, rate: r.rate }))

  emit('submit', {
    companyId: form.companyId,
    companyType: form.companyType,
    companyName: form.companyName,
    shareRate: Number(form.shareRate),
    serviceRates: validRates,
  })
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
    form.companyId = data.companyId || ''
    form.companyType = data.companyType ?? null
    form.companyName = data.companyName || ''
    form.shareRate = data.shareRate ?? null
    serviceRates.value = (data.serviceRates || []).map(r => ({
      catId: r.catId || '',
      catName: r.catName || '',
      rate: r.rate ?? null,
    }))
  } else {
    form.companyId = ''
    form.companyType = null
    form.companyName = ''
    form.shareRate = null
    serviceRates.value = []
  }
}

watch(() => props.editData, (data) => {
  fillEditData(data)
}, { immediate: true })

// 打开时加载分类 + 回填
watch(() => props.open, (val) => {
  if (val) {
    loadCategories()
    fillEditData(props.editData)
  }
})

// 表单校验规则
const rules = {
  shareRate: [
    { required: true, message: '请输入默认分润比例', trigger: 'blur' },
  ],
}
</script>

<template>
  <a-modal
    :open="open"
    :title="editData ? '编辑直接分润企业' : '添加直接分润企业'"
    :width="560"
    :mask="{ closable: false }"
    destroy-on-hidden
    @update:open="handleOpenChange"
  >
    <a-form ref="formRef" :model="form" :rules="rules" :label-col="{ flex: '110px' }">
      <!-- 选择企业 -->
      <a-form-item label="选择企业" required>
        <companyDoubleCascader
          v-model="form.companyId"
          v-model:company-type="form.companyType"
          :company-id="companyId"
          placeholder="选择企业类型 / 企业"
          style="width: 100%"
          :disabled="!!editData"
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
          <template #suffix>
            <span class="color-#999">%</span>
          </template>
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

<script setup>
import { ref, computed, watch } from 'vue'
import { App } from 'antdv-next'
import { CloseOutlined, RightOutlined, CheckOutlined } from '@antdv-next/icons'
import {
  createRecommendFunnel,
  updateRecommendFunnel,
  getSceneTemplateList,
  getCopyCategoryList,
  getCopySetList,
} from '@/api/operation/recommend.js'
import SelectPackageDialog from './SelectPackageDialog.vue'
import FunnelSlotPreview from './FunnelSlotPreview.vue'
import { MOCK_SCENE_TEMPLATES } from './sceneTemplateMock.js'
import { COPY_CATEGORIES, MOCK_COPY_SETS } from './copyLibraryMock.js'

const { message } = App.useApp()

const props = defineProps({
  editData: {
    type: Object,
    default: null
  },
  slotCode: {
    type: String,
    default: ''
  },
  appCode: {
    type: String,
    default: ''
  },
  /** 原型模式：套餐选择使用本地模拟数据，保存不发请求 */
  prototypeOnly: {
    type: Boolean,
    default: false
  },
  /** 右侧显示「模版 + 文案套」合成预览（原型演示用，真实页面默认关闭） */
  showPreview: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['success'])

// 使用 defineModel 绑定 v-model
const visible = defineModel({ type: Boolean, default: false })

// 固定4个漏斗位
const FUNNEL_COUNT = 4

// 场景模版 / 文案套候选：正式环境走接口，原型模式用本地 mock
const templateOptions = ref([])
const categoryOptions = ref([])
const copySetOptions = ref([])

/** 文案套特殊值：投放时从该类别下所有启用文案套中随机命中一套 */
const RANDOM_COPY_SET = '__random__'

async function loadOptions() {
  if (props.prototypeOnly) {
    templateOptions.value = MOCK_SCENE_TEMPLATES.filter((t) => t.status === 1).map((t) => ({
      label: t.name,
      value: t.code,
    }))
    categoryOptions.value = COPY_CATEGORIES.map((c) => ({ label: c.name, value: c.id }))
    copySetOptions.value = MOCK_COPY_SETS.map((s) => ({
      label: s.name,
      value: s.id,
      categoryId: s.categoryId,
      status: s.status,
    }))
    return
  }

  try {
    const [tplRes, catRes, setRes] = await Promise.all([
      getSceneTemplateList(props.appCode),
      getCopyCategoryList(),
      getCopySetList(),
    ])
    if (tplRes.code === 0) {
      templateOptions.value = (tplRes.data?.list || [])
        .filter((t) => t.status === 1)
        .map((t) => ({ label: `${t.name}（${t.code}）`, value: t.code }))
    }
    if (catRes.code === 0) {
      categoryOptions.value = (catRes.data?.list || []).map((c) => ({ label: c.name, value: c.id }))
    }
    if (setRes.code === 0) {
      copySetOptions.value = (setRes.data?.list || []).map((s) => ({
        label: s.name,
        value: s.id,
        categoryId: s.categoryId,
        status: s.status,
      }))
    }
  } catch (e) {
    /* ignore */
  }
}

/** 某类别下启用中的文案套 */
function enabledCopySetsOf(categoryId) {
  return copySetOptions.value.filter((s) => s.categoryId === categoryId && s.status === 1)
}

/**
 * 文案套选项：类别下有多套时，首项提供「随机」，
 * 投放时从该类别全部启用文案套中随机命中，避免同一套文案长期重复曝光。
 */
function copyOptionsOf(categoryId) {
  const sets = enabledCopySetsOf(categoryId)
  const options = sets.map((s) => ({ label: s.label, value: s.value }))
  if (sets.length > 1) {
    options.unshift({
      label: `随机（${sets.length} 套中随机命中）`,
      value: RANDOM_COPY_SET
    })
  }
  return options
}

/** 漏斗位 = 套餐 + 场景模版 + 文案套 */
function createEmptySlot() {
  return {
    packageId: '',
    packageName: '',
    sceneTemplateCode: undefined,
    copyCategoryId: undefined,
    copySetId: undefined,
  }
}

// 表单数据
const formRef = ref(null)
const loading = ref(false)
const formData = ref({
  name: '',
  slots: Array.from({ length: FUNNEL_COUNT }, createEmptySlot)
})

// 表单验证规则
const formRules = {
  name: [
    { required: true, message: '请输入漏斗名称', trigger: 'blur' }
  ]
}

// 是否编辑模式
const isEdit = computed(() => !!props.editData)

// 标题
const title = computed(() => isEdit.value ? '编辑漏斗' : '添加漏斗')

// 套餐选择 dialog
const selectDialogVisible = ref(false)
const currentSlotIndex = ref(-1)

// 预览当前作用的漏斗位（仅 showPreview 时使用）
const activeSlot = ref(0)
const previewSlot = computed(() => formData.value.slots[activeSlot.value] || {})

/** 预览位切换：只有开启预览时卡片点击才有含义 */
function handleSlotClick(index) {
  if (!props.showPreview) return
  activeSlot.value = index
}

// 打开套餐选择弹窗
function openSelectDialog(index) {
  currentSlotIndex.value = index
  selectDialogVisible.value = true
}

// 套餐选择确认
function handlePackageConfirm(pkg) {
  const index = currentSlotIndex.value
  if (index >= 0 && index < FUNNEL_COUNT) {
    formData.value.slots[index].packageId = pkg.packageId
    formData.value.slots[index].packageName = pkg.name || pkg.packageName || ''
  }
}

function clearSlot(index) {
  formData.value.slots[index].packageId = ''
  formData.value.slots[index].packageName = ''
}

/** 切换文案类别时清空已选文案套，避免跨类别残留 */
function onCopyCategoryChange(slot) {
  slot.copySetId = undefined
}

// 监听抽屉打开：先拉候选数据，再回显或重置表单
watch(visible, async (newVal) => {
  if (!newVal) return
  await loadOptions()

  if (!props.editData) {
    resetForm()
    return
  }

  const config = props.editData.funnelConfig || props.editData.slots || []
  formData.value = {
    name: props.editData.name || '',
    slots: Array.from({ length: FUNNEL_COUNT }, (_, i) => {
      const copySetId = config[i]?.copySetId || undefined
      // 后端只存 copySetId，类别按文案套反推，保证文案套下拉能正常展开
      const matched = copySetOptions.value.find((s) => s.value === copySetId)
      return {
        packageId: config[i]?.packageId || '',
        packageName: config[i]?.packageName || '',
        sceneTemplateCode: config[i]?.sceneTemplateCode || undefined,
        copyCategoryId: matched?.categoryId || config[i]?.copyCategoryId,
        copySetId,
      }
    }),
  }
})

// 重置表单
function resetForm() {
  formData.value = {
    name: '',
    slots: Array.from({ length: FUNNEL_COUNT }, createEmptySlot)
  }
  formRef.value?.clearValidate()
}

// 关闭抽屉
function handleClose() {
  visible.value = false
  setTimeout(() => {
    resetForm()
  }, 300)
}

// 提交表单
async function handleSubmit() {
  try {
    await formRef.value?.validate()
  } catch (error) {
    return
  }

  loading.value = true
  try {
    const submitData = {
      name: formData.value.name,
      slotCode: props.slotCode,
      appCode: props.appCode,
      funnelConfig: formData.value.slots.map((slot, index) => ({
        position: index + 1,
        packageId: slot.packageId || '',
        sceneTemplateCode: slot.sceneTemplateCode || '',
        // 文案类别需随配置一起下发给后端：选「随机」时下游按该类别挑一套
        copyCategoryId: slot.copyCategoryId || '',
        copySetId: slot.copySetId || ''
      }))
    }

    // 原型模式：不调接口，按同样的数据结构回抛给调用方
    if (props.prototypeOnly) {
      emit('success', {
        id: isEdit.value ? props.editData.id : undefined,
        name: submitData.name,
        funnelConfig: submitData.funnelConfig,
        slots: formData.value.slots.map((slot, index) => ({
          ...slot,
          position: index + 1
        }))
      })
      message.success(isEdit.value ? '编辑成功（原型）' : '添加成功（原型）')
      handleClose()
      return
    }

    let res
    if (isEdit.value) {
      submitData.id = props.editData.id
      res = await updateRecommendFunnel(submitData)
    } else {
      res = await createRecommendFunnel(submitData)
    }

    if (res.code === 0) {
      message.success(isEdit.value ? '编辑成功' : '添加成功')
      emit('success')
      handleClose()
    }
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <a-drawer
    v-model:open="visible"
    :title="title"
    :width="showPreview ? 1000 : 560"
    :mask="{ closable: false }"
    destroy-on-hidden
  >
    <div class="funnel-body" :class="{ 'with-preview': showPreview }">
      <div class="funnel-main">
        <a-form
          ref="formRef"
          :model="formData"
          :rules="formRules"
          layout="vertical"
        >
          <a-form-item label="漏斗名称" name="name" required>
            <a-input
              v-model:value="formData.name"
              placeholder="请输入漏斗名称"
              :maxlength="50"
              show-count
            />
          </a-form-item>

          <div class="funnel-config">
            <div class="funnel-config-title">漏斗配置（固定{{ FUNNEL_COUNT }}个漏斗位）</div>

            <div
              v-for="(slot, index) in formData.slots"
              :key="index"
              class="funnel-slot-card"
              :class="{ 'is-active': showPreview && activeSlot === index }"
              @click="handleSlotClick(index)"
            >
              <div class="funnel-slot-label">漏斗位 #{{ index + 1 }}</div>
              <div class="package-select-trigger" @click="openSelectDialog(index)">
                <span :class="slot.packageName ? 'selected-text' : 'placeholder-text'">
                  {{ slot.packageName || '请选择套餐' }}
                </span>
                <div class="trigger-right">
                  <CloseOutlined
                    v-if="slot.packageId"
                    class="clear-icon"
                    @click.stop="clearSlot(index)"
                  />
                  <RightOutlined class="trigger-arrow" />
                </div>
              </div>

              <div class="slot-row">
                <span class="slot-row-label">弹窗模版</span>
                <a-select
                  v-model:value="slot.sceneTemplateCode"
                  :options="templateOptions"
                  size="small"
                  placeholder="选择场景模版"
                  show-search
                  option-filter-prop="label"
                />
              </div>

              <div class="slot-row">
                <span class="slot-row-label">弹窗文案</span>
                <a-select
                  v-model:value="slot.copyCategoryId"
                  :options="categoryOptions"
                  size="small"
                  placeholder="文案类别"
                  @change="onCopyCategoryChange(slot)"
                />
                <a-select
                  v-model:value="slot.copySetId"
                  :options="copyOptionsOf(slot.copyCategoryId)"
                  size="small"
                  placeholder="选择文案套"
                  :disabled="!slot.copyCategoryId"
                />
              </div>
            </div>
          </div>
        </a-form>
      </div>

      <!-- 合成预览：模版管样式、文案套管文本（仅原型演示开启） -->
      <div v-if="showPreview" class="funnel-preview">
        <FunnelSlotPreview
          :slot-index="activeSlot"
          :scene-template-code="previewSlot.sceneTemplateCode"
          :copy-category-id="previewSlot.copyCategoryId"
          :copy-set-id="previewSlot.copySetId || ''"
        />
      </div>
    </div>

    <template #footer>
      <div class="flex justify-end gap-12">
        <a-button @click="handleClose"><template #icon><CloseOutlined /></template>取消</a-button>
        <a-button type="primary" :loading="loading" @click="handleSubmit"><template #icon><CheckOutlined /></template>确定</a-button>
      </div>
    </template>

    <!-- 套餐选择弹窗 -->
    <SelectPackageDialog
      v-model="selectDialogVisible"
      :prototype-only="prototypeOnly"
      @confirm="handlePackageConfirm"
    />
  </a-drawer>
</template>

<style scoped>
.funnel-body {
  display: flex;
  gap: 20px;
  align-items: flex-start;
}

.funnel-main {
  flex: 1;
  min-width: 0;
}

.funnel-preview {
  flex: 0 0 340px;
  position: sticky;
  top: 0;
}

.with-preview .funnel-slot-card {
  cursor: pointer;
  transition: border-color 0.2s, box-shadow 0.2s;
}

.funnel-slot-card.is-active {
  border-color: #2b2933;
  box-shadow: 0 0 0 2px rgba(43, 41, 51, 0.06);
}

.funnel-config {
  margin-top: 8px;
}

.funnel-config-title {
  font-size: 14px;
  color: #303133;
  font-weight: 600;
  margin-bottom: 16px;
}

.funnel-slot-card {
  padding: 16px;
  border: 1px solid #ebeef5;
  border-radius: 8px;
  margin-bottom: 12px;
}

.funnel-slot-label {
  font-size: 14px;
  color: #303133;
  font-weight: 600;
  margin-bottom: 12px;
}

.package-select-trigger {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  cursor: pointer;
  transition: border-color 0.2s;
}

.package-select-trigger:hover {
  border-color: #409eff;
}

.slot-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 10px;
}

.slot-row-label {
  flex: 0 0 56px;
  font-size: 12.5px;
  color: #606266;
  white-space: nowrap;
}

.slot-row :deep(.ant-select) {
  flex: 1;
  min-width: 0;
}

.trigger-right {
  display: flex;
  align-items: center;
  gap: 4px;
}

.clear-icon {
  font-size: 16px;
  color: #c0c4cc;
  cursor: pointer;
  opacity: 0;
  transition: opacity 0.2s, color 0.2s;
}

.package-select-trigger:hover .clear-icon {
  opacity: 1;
}

.clear-icon:hover {
  color: #f56c6c;
}

.placeholder-text {
  color: #a8abb2;
  font-size: 14px;
}

.selected-text {
  color: #303133;
  font-size: 14px;
}

.trigger-arrow {
  color: #c0c4cc;
  font-size: 14px;
}
</style>

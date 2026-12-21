<script setup>
import { ArrowLeftOutlined, ArrowRightOutlined, CheckOutlined, CloseOutlined } from '@antdv-next/icons'
import { ref, computed, watch, onMounted } from 'vue'
import { App } from 'antdv-next'
import { createMallStrategy, updateMallStrategy } from '@/api/operation/mall.js'
import { getAppListByPermission } from '@/api/app/index.js'
import { getUserSegmentList } from '@/api/operation/userGroup.js'

const props = defineProps({
  editData: {
    type: Object,
    default: null
  }
})

const emit = defineEmits(['success'])

const { message } = App.useApp()

// 使用 defineModel 绑定 v-model
const visible = defineModel({ type: Boolean, default: false })

// 当前步骤
const currentStep = ref(0)

// 表单数据
const formData = ref({
  name: '',
  remark: '',
  releaseArea: [],
  releaseApps: [],
  userSegments: []
})

// 表单验证规则
const formRules = {
  name: [
    { required: true, message: '请输入策略名称', trigger: 'blur' }
  ]
}

// 投放区域选项
const areaOptions = [
  { label: '国内', value: '1' },
  { label: '海外', value: '2' }
]

// 投放APP选项（从接口获取）
const appOptions = ref([])
const appLoading = ref(false)

// 用户分群选项（从接口获取）
const userSegmentOptions = ref([])
const segmentLoading = ref(false)

const formRef = ref(null)
const loading = ref(false)

// 是否编辑模式
const isEdit = computed(() => !!props.editData)

// 是否默认策略（默认策略投放配置不可编辑）
const isDefaultStrategy = computed(() => props.editData?.isDefault === 1)

// 标题
const title = computed(() => isEdit.value ? '编辑策略' : '添加策略')

// 步骤标题
const steps = [
  { title: '基础信息' },
  { title: '投放配置' }
]

// 获取APP列表
async function fetchAppList() {
  appLoading.value = true
  try {
    const res = await getAppListByPermission()
    if (res.code === 0) {
      const list = Array.isArray(res.data) ? res.data : []
      appOptions.value = list.map(item => ({
        label: item.appName,
        value: item.appCode,
        code: item.appCode
      }))
    }
  } catch (error) {
    console.error('获取APP列表失败:', error)
  } finally {
    appLoading.value = false
  }
}

// 获取用户分群列表
async function fetchUserSegmentList() {
  segmentLoading.value = true
  try {
    const res = await getUserSegmentList(1) // type=1 商城用户分群
    if (res.code === 0 && res.data.list) {
      userSegmentOptions.value = res.data.list.map(segment => ({
        label: segment.name,
        value: segment.code,
      }))
    }
  } catch (error) {
    console.error('获取用户分群列表失败:', error)
  } finally {
    segmentLoading.value = false
  }
}

// 监听编辑数据变化
watch(() => props.editData, (newVal) => {
  if (newVal) {
    formData.value = {
      name: newVal.name || '',
      remark: newVal.remark || '',
      releaseArea: newVal.releaseArea ? JSON.parse(newVal.releaseArea) : [],
      releaseApps: newVal.releaseApps ? JSON.parse(newVal.releaseApps) : [],
      userSegments: newVal.userSegments ? JSON.parse(newVal.userSegments) : []
    }
  }
}, { immediate: true })

// 监听抽屉打开，加载数据并回显
watch(visible, async (newVal) => {
  if (newVal) {
    if (props.editData) {
      formData.value = {
        name: props.editData.name || '',
        remark: props.editData.remark || '',
        releaseArea: props.editData.releaseArea ? JSON.parse(props.editData.releaseArea) : [],
        releaseApps: props.editData.releaseApps ? JSON.parse(props.editData.releaseApps) : [],
        userSegments: props.editData.userSegments ? JSON.parse(props.editData.userSegments) : []
      }
    }
    await fetchAppList()
    fetchUserSegmentList()

    // 默认策略：投放APP全部选中
    if (isDefaultStrategy.value && appOptions.value.length > 0) {
      formData.value.releaseApps = appOptions.value.map(item => item.value)
    }
  }
})

// 组件挂载时加载数据
onMounted(() => {
  if (visible.value) {
    fetchAppList()
    fetchUserSegmentList()
  }
})

// 重置表单
function resetForm() {
  currentStep.value = 0
  formData.value = {
    name: '',
    remark: '',
    releaseArea: [],
    releaseApps: [],
    userSegments: []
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

// 上一步
function handlePrevStep() {
  if (currentStep.value > 0) {
    currentStep.value--
  }
}

// 下一步
async function handleNextStep() {
  if (currentStep.value === 0) {
    // 验证第一步表单
    try {
      await formRef.value?.validate()
      currentStep.value++
    } catch (error) {
      console.log('表单验证失败:', error)
    }
  }
}

// 提交表单
async function handleSubmit() {
  // 跳过默认策略的第二步验证
  if (!isDefaultStrategy.value) {
    if (formData.value.releaseArea.length === 0) {
      message.warning('请至少选择一个投放区域')
      return
    }
    if (formData.value.releaseApps.length === 0) {
      message.warning('请至少选择一个投放APP')
      return
    }
    if (formData.value.userSegments.length === 0) {
      message.warning('请至少选择一个投放用户分群')
      return
    }
  }

  loading.value = true
  try {
    const submitData = {
      name: formData.value.name,
      remark: formData.value.remark,
      releaseArea: JSON.stringify(formData.value.releaseArea),
      releaseApps: JSON.stringify(formData.value.releaseApps),
      userSegments: JSON.stringify(formData.value.userSegments)
    }

    let res
    if (isEdit.value) {
      submitData.id = props.editData.id
      res = await updateMallStrategy(submitData)
    } else {
      res = await createMallStrategy(submitData)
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

// 取消
function handleCancel() {
  handleClose()
}
</script>

<template>
  <a-drawer
    v-model:open="visible"
    :title="title"
    :size="600"
    :mask="{ closable: false }"
    destroy-on-hidden
  >
    <!-- 步骤条 -->
    <div class="step-container">
      <a-steps :current="currentStep" :items="steps" />
    </div>

    <!-- 表单内容 -->
    <div class="form-container">
      <a-form
        ref="formRef"
        :model="formData"
        :rules="formRules"
        layout="vertical"
      >
        <!-- 第一步：基础信息 -->
        <div v-show="currentStep === 0" class="step-content">
          <a-form-item label="策略名称" name="name" required>
            <a-input
              v-model:value="formData.name"
              placeholder="请输入策略名称"
              :maxlength="50"
              show-count
            />
          </a-form-item>

          <a-form-item label="备注" name="remark">
            <a-textarea
              v-model:value="formData.remark"
              placeholder="请输入备注信息"
              :rows="6"
              :maxlength="200"
              show-count
            />
          </a-form-item>
        </div>

        <!-- 第二步：投放配置 -->
        <div v-show="currentStep === 1" class="step-content" :class="{ 'is-disabled-section': isDefaultStrategy }">
          <a-alert v-if="isDefaultStrategy" type="info" show-icon class="mb-16" title="默认策略的投放配置不可编辑" />

          <a-form-item label="投放区域" required>
            <a-checkbox-group
              v-model:value="formData.releaseArea"
              :options="areaOptions"
              class="checkbox-group"
              :disabled="isDefaultStrategy"
            />
          </a-form-item>

          <a-form-item label="投放APP" required>
            <div class="checkbox-wrapper" :class="{ 'is-loading': appLoading }">
              <a-spin :spinning="appLoading">
                <a-checkbox-group
                  v-model:value="formData.releaseApps"
                  class="checkbox-group"
                  :disabled="isDefaultStrategy"
                  :options="appOptions"
                >
                  <template #labelRender="{ item }">
                    <div class="checkbox-content">
                      <span class="checkbox-label">{{ item.label }}</span>
                      <span class="checkbox-code">{{ item.code }}</span>
                    </div>
                  </template>
                </a-checkbox-group>
                <a-empty v-if="!appLoading && appOptions.length === 0" description="暂无应用数据" />
              </a-spin>
            </div>
          </a-form-item>

          <a-form-item label="投放用户分群" required>
            <div class="checkbox-wrapper" :class="{ 'is-loading': segmentLoading }">
              <a-spin :spinning="segmentLoading">
                <a-checkbox-group
                  v-model:value="formData.userSegments"
                  class="checkbox-group"
                  :disabled="isDefaultStrategy"
                  :options="userSegmentOptions"
                >
                  <template #labelRender="{ item }">
                    <div class="checkbox-content">
                      <span class="checkbox-label">{{ item.label }}</span>
                      <span class="checkbox-code">{{ item.value }}</span>
                    </div>
                  </template>
                </a-checkbox-group>
                <a-empty v-if="!segmentLoading && userSegmentOptions.length === 0" description="暂无用户分群数据" />
              </a-spin>
            </div>
          </a-form-item>
        </div>
      </a-form>
    </div>

    <!-- 底部按钮 -->
    <template #footer>
      <div class="drawer-footer">
        <a-button v-if="currentStep === 1" @click="handlePrevStep">
          <template #icon><ArrowLeftOutlined /></template>上一步
        </a-button>
        <a-button @click="handleCancel"><template #icon><CloseOutlined /></template>取消</a-button>
        <a-button
          v-if="currentStep === 0"
          type="primary"
          @click="handleNextStep"
        >
          <template #icon><ArrowRightOutlined /></template>下一步
        </a-button>
        <a-button
          v-else
          type="primary"
          :loading="loading"
          @click="handleSubmit"
        >
          <template #icon><CheckOutlined /></template>提交
        </a-button>
      </div>
    </template>
  </a-drawer>
</template>

<style scoped>
.step-container {
  padding: 20px 40px 30px;
  background: #f5f7fa;
  margin: -20px -20px 20px;
}

.form-container {
  padding: 20px;
}

.step-content {
  animation: fadeIn 0.3s;
}

@keyframes fadeIn {
  from {
    opacity: 0;
    transform: translateX(20px);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
}

.checkbox-wrapper {
  width: 100%;
  max-height: 300px;
  overflow-y: auto;
  padding: 4px;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
}

.checkbox-wrapper.is-loading {
  display: flex;
  justify-content: center;
  padding: 24px;
}

.checkbox-group {
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: 100%;
  padding: 8px;
}

.checkbox-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
  margin-left: 8px;
}

.checkbox-label {
  font-size: 14px;
  color: #303133;
}

.checkbox-code {
  font-size: 12px;
  color: #909399;
  font-family: 'Courier New', monospace;
}

.drawer-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding: 16px 20px;
  border-top: 1px solid #e4e7ed;
}

.is-disabled-section {
  opacity: 0.4;
  pointer-events: none;
  user-select: none;
  filter: grayscale(30%);
}
</style>

<script setup>
import { ref, computed, watch } from 'vue'
import { App } from 'antdv-next'
import { CheckOutlined, CloseOutlined, DeleteOutlined, ShoppingOutlined } from '@antdv-next/icons'
import { createFixedPositionStrategy, updateFixedPositionStrategy } from '@/api/operation/fixedPosition.js'
import { getUserSegmentList } from '@/api/operation/userGroup.js'
import PackageSelector from './PackageSelector.vue'
import UploadOnceImage from '@/components/upload/uploadOnceImage.vue'

const { message } = App.useApp()

const props = defineProps({
  currentSlot: {
    type: Object,
    default: null
  },
  editData: {
    type: Object,
    default: null
  }
})

const emit = defineEmits(['success'])

const visible = defineModel({ type: Boolean, default: false })

// 是否编辑模式
const isEdit = computed(() => !!props.editData)

// 标题
const title = computed(() => isEdit.value ? '编辑策略' : '新建策略')

// 表单数据
const formData = ref({
  name: '',
  positionCode: 'home_bottom',
  remark: '',
  mediaType: 1,
  // 文字配置（3行文案，key 1/2/3）
  textLines: { 1: '', 2: '', 3: '' },
  // 图片配置
  imageUrl: '',
  // 视频配置
  videoUrl: '',
  videoCoverUrl: '',
  // 用户分层定价
  segmentKey: '',
  segmentName: '',
  userSegments: [],
  priceText: '',
  ctaText: '',
  // 套餐配置
  packageId: '',
  packageName: '',
  // 展示规则
  protectionDays: 7,
  // 投放配置
  deliveryRegions: []
})

const loading = ref(false)

// 位置编码选项
const positionCodeOptions = [
  { label: '首页底部', value: 'home_bottom' },
  { label: '设备详情', value: 'device_detail' },
  { label: '事件详情', value: 'event_detail' },
]

// 素材类型选项
const mediaTypeOptions = [
  { label: '文字', value: 1 },
  { label: '图片', value: 2 },
  { label: '视频', value: 3 },
]

// 人群分层条件池（动态取自 type=2 推荐位分群）
const segmentConditionOptions = ref([])
const segmentLoading = ref(false)

// 获取用户分群列表（type=2 推荐位分群）
async function fetchUserSegmentList() {
  segmentLoading.value = true
  try {
    const res = await getUserSegmentList(2)
    if (res.code === 0 && res.data?.list) {
      segmentConditionOptions.value = res.data.list.map(segment => ({
        label: `${segment.name} (${segment.code})`,
        value: segment.code,
      }))
    }
  } catch (error) {
    console.error('获取用户分群列表失败:', error)
  } finally {
    segmentLoading.value = false
  }
}

// 投放区域选项
const areaOptions = [
  { label: '国内', value: 1 },
  { label: '海外', value: 2 },
]

// 套餐选择器
const packageSelectorVisible = ref(false)

// 手风琴默认全部展开
const activeNames = ref(['basic', 'media', 'segment', 'package', 'rule', 'delivery'])

// 组装 mediaConfig JSON 字符串
function buildMediaConfig() {
  if (formData.value.mediaType === 1) {
    return JSON.stringify({
      1: formData.value.textLines[1] || '',
      2: formData.value.textLines[2] || '',
      3: formData.value.textLines[3] || '',
    })
  }
  if (formData.value.mediaType === 2) {
    return JSON.stringify({ url: formData.value.imageUrl || '' })
  }
  if (formData.value.mediaType === 3) {
    return JSON.stringify({
      url: formData.value.videoCoverUrl || '',
      videoUrl: formData.value.videoUrl || '',
    })
  }
  return ''
}

// 填充编辑数据
function fillEditData(data) {
  let textLines = { 1: '', 2: '', 3: '' }
  let imageUrl = ''
  let videoUrl = ''
  let videoCoverUrl = ''

  if (data.mediaConfig) {
    try {
      const cfg = typeof data.mediaConfig === 'string' ? JSON.parse(data.mediaConfig) : data.mediaConfig
      if (data.mediaType === 1) {
        textLines = { 1: cfg['1'] || '', 2: cfg['2'] || '', 3: cfg['3'] || '' }
      } else if (data.mediaType === 2) {
        imageUrl = cfg.url || ''
      } else if (data.mediaType === 3) {
        videoUrl = cfg.videoUrl || ''
        videoCoverUrl = cfg.url || ''
      }
    } catch (e) {
      /* ignore */
    }
  }

  formData.value = {
    name: data.name || '',
    positionCode: data.positionCode || 'home_bottom',
    remark: data.remark || '',
    mediaType: data.mediaType || 1,
    textLines,
    imageUrl,
    videoUrl,
    videoCoverUrl,
    segmentKey: data.segmentKey || '',
    segmentName: data.segmentName || '',
    userSegments: data.userSegments || [],
    priceText: data.priceText || '',
    ctaText: data.ctaText || '',
    packageId: data.packageId || '',
    packageName: data.packageName || '',
    protectionDays: data.protectionDays ?? 7,
    deliveryRegions: data.deliveryRegions || []
  }
}

// 打开抽屉时初始化
watch(visible, (val) => {
  if (val) {
    if (props.editData) {
      fillEditData(props.editData)
    } else {
      formData.value = {
        name: '',
        positionCode: 'home_bottom',
        remark: '',
        mediaType: 1,
        textLines: { 1: '', 2: '', 3: '' },
        imageUrl: '',
        videoUrl: '',
        videoCoverUrl: '',
        segmentKey: '',
        segmentName: '',
        userSegments: [],
        priceText: '',
        ctaText: '',
        packageId: '',
        packageName: '',
        protectionDays: 7,
        deliveryRegions: []
      }
    }
    activeNames.value = ['basic', 'media', 'segment', 'package', 'rule', 'delivery']
    fetchUserSegmentList()
  }
})

// 关闭抽屉
function handleClose() {
  visible.value = false
}

// 取消
function handleCancel() {
  handleClose()
}

// 打开套餐选择器
function handleOpenPackageSelector() {
  packageSelectorVisible.value = true
}

// 套餐选择确认
function handlePackageConfirm(pkg) {
  formData.value.packageId = pkg.packageId
  formData.value.packageName = pkg.name || pkg.packageName || ''
}

// 删除已选套餐
function handleRemovePackage() {
  formData.value.packageId = ''
  formData.value.packageName = ''
}

// 提交表单
async function handleSubmit() {
  // E1：策略名称空
  if (!formData.value.name || !formData.value.name.trim()) {
    message.warning('请输入策略名称')
    return
  }
  // E2：分层条件空
  if (formData.value.userSegments.length === 0) {
    message.warning('请至少选 1 个人群分层条件')
    return
  }
  // E3：投放区域空
  if (formData.value.deliveryRegions.length === 0) {
    message.warning('请选择投放区域')
    return
  }

  loading.value = true
  try {
    const submitData = {
      appId: props.currentSlot?.appCode,
      slotCode: props.currentSlot?.slotCode,
      name: formData.value.name,
      positionCode: formData.value.positionCode,
      mediaType: formData.value.mediaType,
      mediaConfig: buildMediaConfig(),
      segmentKey: formData.value.segmentKey,
      segmentName: formData.value.segmentName,
      userSegments: formData.value.userSegments,
      priceText: formData.value.priceText,
      ctaText: formData.value.ctaText,
      protectionDays: formData.value.protectionDays,
      packageId: formData.value.packageId,
      deliveryRegions: formData.value.deliveryRegions,
      remark: formData.value.remark,
    }

    let res
    if (isEdit.value) {
      submitData.id = props.editData.id
      res = await updateFixedPositionStrategy(submitData)
    } else {
      res = await createFixedPositionStrategy(submitData)
    }

    if (res.code === 0) {
      message.success(isEdit.value ? '编辑成功' : '添加成功')
      emit('success')
      handleClose()
    }
  } catch (error) {
    message.error('保存失败，请检查网络后重试')
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <a-drawer
    v-model:open="visible"
    :title="title"
    :size="640"
    :mask-closable="false"
    destroy-on-hidden
  >
    <div class="form-container">
      <a-form label-align="left" layout="vertical">
        <a-collapse v-model:active-key="activeNames" :bordered="false" expand-icon-placement="end">
          <!-- 1. 基础信息 -->
          <a-collapse-panel key="basic" header="基础信息">
            <a-form-item label="策略名称" required>
              <a-input
                v-model:value="formData.name"
                placeholder="请输入策略名称"
                :maxlength="50"
                show-count
              />
            </a-form-item>

            <a-form-item label="位置编码" required>
              <a-select
                v-model:value="formData.positionCode"
                placeholder="请选择位置编码"
                :options="positionCodeOptions"
              />
            </a-form-item>

            <a-form-item label="备注">
              <a-textarea
                v-model:value="formData.remark"
                placeholder="请输入备注信息"
                :rows="2"
                :maxlength="200"
                show-count
              />
            </a-form-item>
          </a-collapse-panel>

          <!-- 2. 素材类型 -->
          <a-collapse-panel key="media" header="素材类型">
            <a-form-item label="素材类型" required>
              <a-radio-group v-model:value="formData.mediaType" :options="mediaTypeOptions" />
            </a-form-item>

            <!-- 文字配置 -->
            <template v-if="formData.mediaType === 1">
              <a-form-item
                v-for="n in [1, 2, 3]"
                :key="n"
                :label="`文案${n}`"
              >
                <a-input
                  v-model:value="formData.textLines[n]"
                  placeholder="请输入文案"
                  :maxlength="50"
                  show-count
                />
              </a-form-item>
            </template>

            <!-- 图片配置 -->
            <template v-else-if="formData.mediaType === 2">
              <a-form-item label="图片">
                <UploadOnceImage
                  v-model="formData.imageUrl"
                  upload-url="/common/uploadCos"
                />
              </a-form-item>
            </template>

            <!-- 视频配置 -->
            <template v-else-if="formData.mediaType === 3">
              <a-form-item label="视频封面">
                <UploadOnceImage
                  v-model="formData.videoCoverUrl"
                  upload-url="/common/uploadCos"
                />
              </a-form-item>
              <a-form-item label="视频 URL">
                <a-input
                  v-model:value="formData.videoUrl"
                  placeholder="请输入视频外链地址"
                />
              </a-form-item>
            </template>
          </a-collapse-panel>

          <!-- 3. 用户分层定价 -->
          <a-collapse-panel key="segment" header="用户分层定价">
            <a-form-item label="分层编码">
              <a-input
                v-model:value="formData.segmentKey"
                placeholder="如 u1"
                :maxlength="10"
              />
            </a-form-item>

            <a-form-item label="分层名称">
              <a-input
                v-model:value="formData.segmentName"
                placeholder="如 低活跃未付费"
                :maxlength="20"
              />
            </a-form-item>

            <a-form-item label="人群分层条件" required>
              <a-select
                v-model:value="formData.userSegments"
                mode="multiple"
                placeholder="请至少选 1 个人群分层条件"
                :options="segmentConditionOptions"
                :loading="segmentLoading"
              />
            </a-form-item>

            <a-form-item label="价格文案" required>
              <a-input
                v-model:value="formData.priceText"
                placeholder="如 ¥148/年·日均¥0.40"
                :maxlength="60"
                show-count
              />
            </a-form-item>

            <a-form-item label="CTA 按钮文案" required>
              <a-input
                v-model:value="formData.ctaText"
                placeholder="如 立即开通"
                :maxlength="20"
                show-count
              />
            </a-form-item>
          </a-collapse-panel>

          <!-- 4. 套餐配置 -->
          <a-collapse-panel key="package" header="套餐配置">
            <a-form-item label="套餐">
              <div v-if="formData.packageId" class="package-selected">
                <span class="package-selected-name">{{ formData.packageName || formData.packageId }}</span>
                <a-button type="link" class="ml-12" @click="handleOpenPackageSelector"><template #icon><ShoppingOutlined /></template>更换</a-button>
                <a-button type="link" danger class="ml-12" @click="handleRemovePackage"><template #icon><DeleteOutlined /></template>删除</a-button>
              </div>
              <a-button v-else @click="handleOpenPackageSelector"><template #icon><ShoppingOutlined /></template>选择套餐</a-button>
            </a-form-item>
          </a-collapse-panel>

          <!-- 5. 展示规则 -->
          <a-collapse-panel key="rule" header="展示规则">
            <a-form-item label="到期保护期（天）">
              <a-input-number
                v-model:value="formData.protectionDays"
                :min="0"
                :max="90"
                :precision="0"
                style="width: 100%"
              />
            </a-form-item>
          </a-collapse-panel>

          <!-- 6. 投放配置 -->
          <a-collapse-panel key="delivery" header="投放配置">
            <a-form-item label="投放区域" required>
              <a-checkbox-group v-model:value="formData.deliveryRegions" :options="areaOptions" />
            </a-form-item>
          </a-collapse-panel>
        </a-collapse>
      </a-form>
    </div>

    <template #footer>
      <div class="drawer-footer">
        <a-button @click="handleCancel"><template #icon><CloseOutlined /></template>取消</a-button>
        <a-button type="primary" :loading="loading" @click="handleSubmit"><template #icon><CheckOutlined /></template>确定</a-button>
      </div>
    </template>

    <!-- 套餐选择子抽屉 -->
    <PackageSelector v-model="packageSelectorVisible" @confirm="handlePackageConfirm" />
  </a-drawer>
</template>

<style scoped>
.form-container {
  padding: 0 4px;
}

.drawer-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding: 16px 0;
}

.package-selected {
  display: flex;
  align-items: center;
}

.package-selected-name {
  font-size: 14px;
  color: #303133;
}

:deep(.ant-collapse-header) {
  font-weight: 600;
  font-size: 15px;
  padding: 12px 0;
}
</style>

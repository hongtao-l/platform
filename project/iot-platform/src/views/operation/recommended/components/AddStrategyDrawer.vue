<script setup>
import { ArrowLeftOutlined, ArrowRightOutlined, CheckOutlined, CloseOutlined, FunnelPlotOutlined } from '@antdv-next/icons'
import { ref, computed, watch } from 'vue'
import { App } from 'antdv-next'
import {
  createRecommendStrategy,
  updateRecommendStrategy,
  getStrategyFunnelList,
  getRecommendTemplateList
} from '@/api/operation/recommend.js'
import { getUserSegmentList } from '@/api/operation/userGroup.js'
import { useAppStore } from '@/stores/app.js'
import TemplateCardPanel from './TemplateCardPanel.vue'
import TemplateManageDialog from './TemplateManageDialog.vue'
import {
  MOCK_STRATEGY_FUNNELS,
  MOCK_RECOMMEND_TEMPLATES,
  MOCK_USER_SEGMENTS
} from './strategyMock.js'

const { message } = App.useApp()

const props = defineProps({
  currentSlot: {
    type: Object,
    default: null
  },
  editData: {
    type: Object,
    default: null
  },
  /** 原型模式：漏斗 / 模板 / 用户分群使用本地模拟数据，提交不发请求 */
  prototypeOnly: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['success', 'switchTab'])

const visible = defineModel({ type: Boolean, default: false })

// 当前步骤
const currentStep = ref(0)

// 表单数据
const formData = ref({
  name: '',
  remark: '',
  funnelRules: [],
  popupInterval: null,
  cooldownDays: null,
  deliveryRegion: []
})

// 表单验证规则
const formRules = {
  name: [
    { required: true, message: '请输入策略名称', trigger: 'blur' }
  ],
  popupInterval: [
    { required: true, message: '请输入弹窗间隔', trigger: 'blur' }
  ]
}

// 漏斗列表（来自推荐位）
const funnelList = ref([])
const funnelLoading = ref(false)

// 用户分群选项
const userSegmentOptions = ref([])
const segmentLoading = ref(false)

// 投放区域选项
const areaOptions = [
  { label: '国内', value: 1 },
  { label: '海外', value: 2 }
]

const formRef = ref(null)
const loading = ref(false)

// 用户权限
const userStore = useAppStore()
const isPlatform = computed(() => userStore.isPlatform)

// 模板相关
const templateList = ref([])
const templateDialogVisible = ref(false)

// 手风琴展开的层 key: `${ruleIndex}-${layerIndex}`
const expandedLayer = ref(null)

// 漏斗套餐详情缓存
const funnelDetailCache = ref({})

// 是否默认策略
const isDefaultStrategy = computed(() => !!props.editData?.isDefault)

// 是否编辑模式
const isEdit = computed(() => !!props.editData)

// 标题
const title = computed(() => isEdit.value ? '编辑推荐位策略' : '添加推荐位策略')

// 步骤标题
const steps = [
  { title: '基础信息', icon: '1' },
  { title: '漏斗配置', icon: '2' },
  { title: '投放配置', icon: '3' }
]

// 步骤条 items
const stepItems = computed(() => steps.map(s => ({ title: s.title })))

// 获取漏斗列表
async function fetchFunnelList() {
  if (!props.currentSlot?.slotCode) return

  if (props.prototypeOnly) {
    funnelList.value = MOCK_STRATEGY_FUNNELS
    // 新增时默认补一条优先级规则
    if (!isEdit.value && formData.value.funnelRules.length === 0) {
      formData.value.funnelRules = [createEmptyRule(1)]
    }
    return
  }

  funnelLoading.value = true
  try {
    const res = await getStrategyFunnelList(props.currentSlot.slotCode)
    if (res.code === 0) {
      funnelList.value = res.data || []
      // 新增时默认补一条优先级规则
      if (!isEdit.value && formData.value.funnelRules.length === 0) {
        formData.value.funnelRules = [createEmptyRule(1)]
      }
    }
  } catch (error) {
    console.error('获取漏斗列表失败:', error)
  } finally {
    funnelLoading.value = false
  }
}

// 默认策略使用的占位分群编码（不指向真实分群，仅保持规则结构一致）
const DEFAULT_SEGMENT_CODE = '0'
const DEFAULT_SEGMENT_OPTIONS = [{ label: '默认分群', value: DEFAULT_SEGMENT_CODE }]

// 分群下拉选项：默认策略固定为「默认分群」且不可变更
const segmentOptions = computed(() => (
  isDefaultStrategy.value ? DEFAULT_SEGMENT_OPTIONS : userSegmentOptions.value
))

// 创建一条空的优先级规则
function createEmptyRule(priority) {
  return {
    priority,
    segmentCode: undefined,
    funnelId: null,
    templateIds: []
  }
}

// 添加一条优先级规则
function addFunnelRule() {
  formData.value.funnelRules.push(createEmptyRule(formData.value.funnelRules.length + 1))
}

// 删除指定优先级规则并重排优先级
function removeFunnelRule(ruleIndex) {
  formData.value.funnelRules.splice(ruleIndex, 1)
  formData.value.funnelRules.forEach((rule, index) => {
    rule.priority = index + 1
  })
  expandedLayer.value = null
}

// 校验优先级规则是否填写完整（分群 + 漏斗组合不可重复）
function validateFunnelRules() {
  const rules = formData.value.funnelRules
  if (rules.length === 0) {
    message.warning('请至少配置一条分群优先级')
    return false
  }
  for (let i = 0; i < rules.length; i++) {
    if (!rules[i].segmentCode) {
      message.warning(`请选择优先级${i + 1}的推荐位分群`)
      return false
    }
    if (!rules[i].funnelId) {
      message.warning(`请选择优先级${i + 1}的漏斗`)
      return false
    }
  }
  // 同一策略内「分群 + 漏斗」组合不可重复（允许同一分群配置不同漏斗）
  const seen = new Map()
  for (let i = 0; i < rules.length; i++) {
    const key = `${rules[i].segmentCode}:${rules[i].funnelId}`
    if (seen.has(key)) {
      message.warning(`优先级${i + 1}与优先级${seen.get(key) + 1}的分群和漏斗组合重复，请更换漏斗`)
      return false
    }
    seen.set(key, i)
  }
  return true
}

// 漏斗选择变化：缓存套餐详情 + 初始化 templateIds
function onFunnelSelect(ruleIndex, funnelId) {
  const rule = formData.value.funnelRules[ruleIndex]
  if (!rule) return

  if (!funnelId) {
    rule.templateIds = []
    rule.funnelId = null
    return
  }
  rule.funnelId = funnelId

  const funnel = funnelList.value.find(f => f.id === funnelId)
  if (funnel) {
    const layers = funnel.funnelConfig || []
    funnelDetailCache.value[funnelId] = layers
    // 切换漏斗后模板需重新选择
    rule.templateIds = new Array(layers.length).fill('')
  }
}

// 获取指定优先级的漏斗层列表
function getFunnelLayers(ruleIndex) {
  const funnelId = getSelectedFunnelId(ruleIndex)
  return funnelDetailCache.value[funnelId] || []
}

// 分 → 元（空值、0 或非法值返回空串）
function fmtYuan(v) {
  const n = Number(v)
  if (!Number.isFinite(n) || n <= 0) return ''
  return (n / 100).toFixed(2)
}

// 区域定价（海外）：是否已配置（与后端 isZeroRegionalPriceConfig 口径一致）
function hasRegionalPricing(cfg) {
  return !!cfg && (Number(cfg.defaultPriceUsd) > 0 || (cfg.overrides || []).length > 0)
}

// 区域定价（海外）摘要：默认价 + 覆盖国数量；未配置返回空串
function regionalSummary(cfg) {
  if (!hasRegionalPricing(cfg)) return ''
  const parts = []
  const dv = Number(cfg.defaultPriceUsd)
  parts.push(dv > 0 ? `默认 $${(dv / 100).toFixed(2)}` : '无默认价')
  parts.push(`${(cfg.overrides || []).length} 国覆盖`)
  return parts.join(' · ')
}

// 套餐底价（平台成本）：¥ / $，只读
function platformCostText(pkg) {
  const parts = []
  const cny = fmtYuan(pkg.platformCostCny)
  if (cny) parts.push(`¥${cny}`)
  const usd = fmtYuan(pkg.platformCostUsd)
  if (usd) parts.push(`$${usd}`)
  return parts.join(' / ')
}

// 是否存在可展示的价格信息
function hasPriceInfo(pkg) {
  return !!regionalSummary(pkg.regionalPricingSub) || !!regionalSummary(pkg.regionalPricingNonSub) || !!platformCostText(pkg)
}

// 手风琴：切换模板面板
function toggleLayerPanel(ruleIndex, layerIndex) {
  const key = `${ruleIndex}-${layerIndex}`
  expandedLayer.value = expandedLayer.value === key ? null : key
}

// 选中模板
function selectTemplate(ruleIndex, layerIndex, templateCode) {
  const rule = formData.value.funnelRules[ruleIndex]
  if (!rule) return
  if (!rule.templateIds) rule.templateIds = []
  while (rule.templateIds.length <= layerIndex) rule.templateIds.push('')
  rule.templateIds[layerIndex] = templateCode
}

// 获取某层已选模板名
function getLayerTemplateName(ruleIndex, layerIndex) {
  const rule = formData.value.funnelRules[ruleIndex]
  const code = rule?.templateIds?.[layerIndex]
  if (!code) return ''
  const tpl = templateList.value.find(t => t.code === code)
  return tpl?.name || code
}

// 获取某层已选模版号
function getLayerTemplateCode(ruleIndex, layerIndex) {
  const rule = formData.value.funnelRules[ruleIndex]
  return rule?.templateIds?.[layerIndex] || ''
}

// 加载模板列表
async function fetchTemplateList() {
  if (props.prototypeOnly) {
    templateList.value = MOCK_RECOMMEND_TEMPLATES
    return
  }
  try {
    const res = await getRecommendTemplateList()
    if (res.code === 0) templateList.value = res.data || []
  } catch (e) { /* ignore */ }
}

// 获取漏斗选项列表（供下拉选择）
const funnelOptions = computed(() => {
  return funnelList.value.map(f => ({
    label: f.name,
    value: f.id
  }))
})

// 获取用户分群列表
async function fetchUserSegmentList() {
  if (props.prototypeOnly) {
    userSegmentOptions.value = MOCK_USER_SEGMENTS.map((segment) => ({
      label: segment.name,
      value: segment.code
    }))
    return
  }
  segmentLoading.value = true
  try {
    const res = await getUserSegmentList(2) // type=2 推荐位用户分群
    if (res.code === 0 && res.data?.list) {
      userSegmentOptions.value = res.data.list.map(segment => ({
        label: segment.name,
        value: segment.code,
        userCount: segment.userCount,
        description: segment.description
      }))
    }
  } catch (error) {
    console.error('获取用户分群列表失败:', error)
  } finally {
    segmentLoading.value = false
  }
}

// 监听编辑数据变化（只做数据填充，不做初始化）
watch(() => props.editData, (newVal) => {
  if (newVal && visible.value) {
    fillEditData(newVal)
  }
})

function fillEditData(data) {
  const rules = (data.funnelRules || [])
    .map((r, index) => ({
      priority: r.priority || index + 1,
      segmentCode: r.segmentCode,
      funnelId: r.funnelId,
      templateIds: r.templateIds || []
    }))
    .sort((a, b) => a.priority - b.priority)
    .map((r, index) => ({ ...r, priority: index + 1 }))

  if (data.isDefault) {
    // 默认策略固定为单条优先级 + 占位分群，仅保留已配置的漏斗与模板
    const first = rules[0]
    formData.value = {
      name: data.name || '',
      remark: data.remark || '',
      funnelRules: [{
        priority: 1,
        segmentCode: DEFAULT_SEGMENT_CODE,
        funnelId: first?.funnelId || null,
        templateIds: first?.templateIds || []
      }],
      popupInterval: data.popupInterval || null,
      cooldownDays: data.cooldownDays ?? null,
      deliveryRegion: data.deliveryRegion === 3 ? [1, 2] : (data.deliveryRegion ? [data.deliveryRegion] : [])
    }
    return
  }

  // 历史数据可能没有规则，补一条空的优先级
  if (rules.length === 0) {
    rules.push(createEmptyRule(1))
  }

  formData.value = {
    name: data.name || '',
    remark: data.remark || '',
    funnelRules: rules,
    popupInterval: data.popupInterval || null,
    cooldownDays: data.cooldownDays ?? null,
    deliveryRegion: data.deliveryRegion === 3 ? [1, 2] : (data.deliveryRegion ? [data.deliveryRegion] : [])
  }
}

// 监听抽屉打开
watch(visible, async (newVal) => {
  if (newVal) {
    // 编辑模式先填数据，再异步加载漏斗（防止 funnelList 覆盖 funnelRules）
    if (props.editData) {
      fillEditData(props.editData)
    }
    await fetchFunnelList()
    fetchUserSegmentList()
    fetchTemplateList()
    // 编辑模式下，漏斗加载完成后补充初始化 funnelDetailCache
    if (props.editData) {
      formData.value.funnelRules.forEach(rule => {
        if (rule.funnelId) {
          const funnel = funnelList.value.find(f => f.id === rule.funnelId)
          if (funnel) {
            funnelDetailCache.value[rule.funnelId] = funnel.funnelConfig || []
          }
        }
      })
    }
  }
})

// 管理模板弹窗关闭后刷新模板列表
watch(templateDialogVisible, (val) => {
  if (!val) fetchTemplateList()
})

// 重置表单
function resetForm() {
  currentStep.value = 0
  formData.value = {
    name: '',
    remark: '',
    funnelRules: [],
    popupInterval: null,
    cooldownDays: null,
    deliveryRegion: []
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
    try {
      await formRef.value?.validateFields(['name'])
      currentStep.value++
    } catch (error) {
      console.log('表单验证失败:', error)
    }
  } else if (currentStep.value === 1) {
    if (!validateFunnelRules()) return
    try {
      await formRef.value?.validateFields(['popupInterval'])
      currentStep.value++
    } catch (error) {
      console.log('漏斗配置验证失败:', error)
    }
  }
}

// 提交表单
async function handleSubmit() {
  if (formData.value.deliveryRegion.length === 0) {
    message.warning('请至少选择一个投放区域')
    return
  }
  if (!validateFunnelRules()) return
  if (formData.value.cooldownDays !== null && formData.value.cooldownDays < 1) {
    message.warning('冷却期最小为1天')
    return
  }

  loading.value = true
  try {
    const submitData = {
      appCode: props.currentSlot?.appCode,
      slotCode: props.currentSlot?.slotCode,
      name: formData.value.name,
      remark: formData.value.remark,
      funnelRules: formData.value.funnelRules.map((r, index) => ({
        priority: index + 1,
        segmentCode: r.segmentCode,
        funnelId: r.funnelId,
        templateIds: r.templateIds || []
      })),
      popupInterval: formData.value.popupInterval ? Number(formData.value.popupInterval) : 0,
      cooldownDays: formData.value.cooldownDays || null,
      deliveryRegion: formData.value.deliveryRegion.length === 2 ? 3 : formData.value.deliveryRegion[0]
    }

    // 原型模式：不调接口，按同样结构回抛给列表
    if (props.prototypeOnly) {
      emit('success', {
        ...submitData,
        id: isEdit.value ? props.editData.id : undefined
      })
      message.success(isEdit.value ? '编辑成功（原型）' : '添加成功（原型）')
      handleClose()
      return
    }

    let res
    if (isEdit.value) {
      submitData.id = props.editData.id
      res = await updateRecommendStrategy(submitData)
    } else {
      res = await createRecommendStrategy(submitData)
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

// 跳转到推荐位套餐漏斗
function handleGoFunnel() {
  handleClose()
  emit('switchTab', 'slot')
}

// 获取指定优先级的已选漏斗ID
function getSelectedFunnelId(ruleIndex) {
  const rule = formData.value.funnelRules[ruleIndex]
  return rule?.funnelId || null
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
      <a-steps :current="currentStep" :items="stepItems" size="small" />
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

        <!-- 第二步：漏斗配置 -->
        <div v-show="currentStep === 1" class="step-content">
          <p class="funnel-tip flex items-baseline">
            如需变更漏斗，请至
            <a-button type="link" class="p-0 ml-4" @click="handleGoFunnel"><template #icon><FunnelPlotOutlined /></template>【推荐位套餐漏斗】</a-button>
            中配置
          </p>

          <a-spin :spinning="funnelLoading" class="funnel-rules-wrap">
            <div class="funnel-rules">
              <div
                v-for="(rule, ruleIndex) in formData.funnelRules"
                :key="ruleIndex"
                class="funnel-rule-card"
              >
                <div class="funnel-rule-header">
                  <span class="priority-badge">优先级 {{ ruleIndex + 1 }}</span>
                  <a-button
                    v-if="!isDefaultStrategy && formData.funnelRules.length > 1"
                    type="link"
                    danger
                    size="small"
                    class="p-0"
                    @click="removeFunnelRule(ruleIndex)"
                  ><template #icon><CloseOutlined /></template>删除</a-button>
                </div>

                <div class="funnel-select-label">推荐位分群</div>
                <a-select
                  v-model:value="rule.segmentCode"
                  placeholder="请选择推荐位分群"
                  :allow-clear="!isDefaultStrategy"
                  :disabled="isDefaultStrategy"
                  style="width: 100%"
                  :loading="segmentLoading"
                  :options="segmentOptions"
                />

                <div class="funnel-select-label mt-12">选择漏斗</div>
                <a-select
                  :value="getSelectedFunnelId(ruleIndex)"
                  placeholder="请选择漏斗"
                  allow-clear
                  style="width: 100%"
                  :options="funnelOptions"
                  @change="(val) => onFunnelSelect(ruleIndex, val)"
                />

                <!-- 套餐详情 -->
                <div v-if="getSelectedFunnelId(ruleIndex)" class="package-detail">
                  <div
                    v-for="(pkg, layerIndex) in getFunnelLayers(ruleIndex)"
                    :key="layerIndex"
                    class="package-layer"
                  >
                    <div class="package-row">
                      #{{ layerIndex + 1 }}
                      {{ pkg.packageId }} · {{ pkg.packageName }}
                    </div>
                    <div v-if="hasPriceInfo(pkg)" class="package-price-row">
                      <span v-if="regionalSummary(pkg.regionalPricingSub)" class="package-price">订阅海外售价：{{ regionalSummary(pkg.regionalPricingSub) }}</span>
                      <span v-if="regionalSummary(pkg.regionalPricingNonSub)" class="package-price">非订阅海外售价：{{ regionalSummary(pkg.regionalPricingNonSub) }}</span>
                      <span v-if="platformCostText(pkg)" class="package-price">套餐底价：{{ platformCostText(pkg) }}</span>
                    </div>
                    <div class="template-select-row" @click="toggleLayerPanel(ruleIndex, layerIndex)">
                      <span class="template-arrow">
                        {{ expandedLayer === `${ruleIndex}-${layerIndex}` ? '▾' : '▸' }}
                      </span>
                      {{ getLayerTemplateName(ruleIndex, layerIndex) || '选择模板' }}
                    </div>
                    <TemplateCardPanel
                      v-if="expandedLayer === `${ruleIndex}-${layerIndex}`"
                      :templates="templateList"
                      :selected-code="getLayerTemplateCode(ruleIndex, layerIndex)"
                      :show-manage-button="isPlatform && !prototypeOnly"
                      @select="(code) => selectTemplate(ruleIndex, layerIndex, code)"
                      @manage="templateDialogVisible = true"
                    />
                  </div>
                </div>
              </div>
            </div>

            <a-button
              v-if="!isDefaultStrategy"
              type="dashed"
              block
              class="add-rule-btn"
              @click="addFunnelRule"
            >+ 添加优先级</a-button>
          </a-spin>

          <a-form-item label="弹窗间隔（H）" name="popupInterval" required class="mt-20">
            <a-input-number
              v-model:value="formData.popupInterval"
              :min="0"
              :precision="0"
              placeholder="如：2"
              class="w-full"
            />
            <span class="inline-hint">每 N 小时弹出 1 次</span>
          </a-form-item>

          <a-form-item label="冷却期（天）">
            <a-input-number
              v-model:value="formData.cooldownDays"
              :min="1"
              :precision="0"
              placeholder="如：3"
            />
            <span class="inline-hint">每轮漏斗展示完毕后静默 N 天</span>
          </a-form-item>
        </div>

        <!-- 第三步：投放配置 -->
        <div v-show="currentStep === 2" class="step-content">
          <a-form-item label="投放区域" required>
            <div class="checkbox-wrapper">
              <a-checkbox-group v-model:value="formData.deliveryRegion" class="checkbox-group" :disabled="isDefaultStrategy"
                :options="areaOptions" />
            </div>
          </a-form-item>
        </div>
      </a-form>
    </div>

    <!-- 底部按钮 -->
    <template #footer>
      <div class="drawer-footer">
        <a-button v-if="currentStep > 0" @click="handlePrevStep"><template #icon><ArrowLeftOutlined /></template>上一步</a-button>
        <div class="footer-right">
          <a-button @click="handleCancel"><template #icon><CloseOutlined /></template>取消</a-button>
          <a-button
            v-if="currentStep < 2"
            type="primary"
            @click="handleNextStep"
          ><template #icon><ArrowRightOutlined /></template>下一步</a-button>
          <a-button
            v-else
            type="primary"
            :loading="loading"
            @click="handleSubmit"
          ><template #icon><CheckOutlined /></template>提交</a-button>
        </div>
      </div>
    </template>
  </a-drawer>

  <!-- 管理模板弹窗 -->
  <TemplateManageDialog v-if="!prototypeOnly" v-model="templateDialogVisible" />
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

.funnel-tip {
  font-size: 14px;
  margin-bottom: 20px;
}

.funnel-rules-wrap {
  display: block;
  margin-bottom: 16px;
}

.funnel-rules {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.funnel-rule-card {
  padding: 16px;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  border-left: 3px solid #409eff;
}

.funnel-rule-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}

.priority-badge {
  display: inline-block;
  padding: 0 8px;
  font-size: 13px;
  font-weight: 600;
  line-height: 22px;
  color: #409eff;
  background: #ecf5ff;
  border: 1px solid #b3d8ff;
  border-radius: 4px;
}

.funnel-select-label {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 8px;
}

.funnel-select-label.mt-12 {
  margin-top: 12px;
}

.add-rule-btn {
  margin-top: 12px;
}

.checkbox-wrapper {
  width: 100%;
  padding: 4px;
}

.checkbox-group {
  display: flex;
  flex-direction: column;
  gap: 12px;
  width: 100%;
  padding: 8px;
}

.drawer-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  border-top: 1px solid #e4e7ed;
}

.footer-right {
  display: flex;
  gap: 12px;
  margin-left: auto;
}

/* 套餐详情 */
.package-detail {
  background: #f5f7fa;
  border-radius: 6px;
  padding: 12px;
  margin-top: 12px;
}

.package-layer {
  padding: 8px 0;
  border-bottom: 1px solid #f0f0f0;
}

.package-layer:last-child {
  border-bottom: none;
}

.package-row {
  font-size: 13px;
  color: #909399;
}

.package-price {
  float: right;
  font-weight: 600;
  color: #303133;
}

.package-price-row {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 12px;
  margin-top: 4px;
  padding-left: 12px;
  font-size: 12px;
}

.package-price-row .package-price {
  float: none;
  font-weight: 500;
  color: #409eff;
}

.template-select-row {
  margin-top: 6px;
  padding-left: 12px;
  font-size: 13px;
  color: #909399;
  cursor: pointer;
  user-select: none;
}

.template-select-row:hover {
  color: #409eff;
}

.template-arrow {
  margin-right: 4px;
}

.inline-hint {
  margin-left: 12px;
  font-size: 13px;
  color: #909399;
}

</style>

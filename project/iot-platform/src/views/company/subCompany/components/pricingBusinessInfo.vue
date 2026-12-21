<template>
  <a-spin :spinning="loading">
    <div v-for="scene in scenes" :key="scene.key" class="pricing-scene">
      <div class="pricing-scene__header">
        <div>
          <span class="pricing-scene__title">{{ scene.title }}</span>
          <span class="pricing-scene__tip">{{ scene.tip }}</span>
        </div>
        <a-button v-if="!disabled" type="link" @click="openEdit(scene)">
          <template #icon><EditOutlined /></template>编辑
        </a-button>
      </div>

      <div class="pricing-card">
        <div v-for="region in regionRows(scene)" :key="region.key" class="pricing-card__row">
          <span class="pricing-card__label">{{ region.label }}（{{ region.currency }}）</span>
          <span class="pricing-status" :class="region.rule?.isDeductBasePrice ? 'is-on' : 'is-off'">
            {{ region.rule?.isDeductBasePrice ? `扣除 ${fmtPercent(region.rule?.basePriceRate)}` : '不扣除' }}
          </span>
          <template v-if="scene.key !== 'gift'">
            <span class="pricing-divider" />
            <span class="pricing-status" :class="region.rule?.isCommission ? 'is-on' : 'is-off'">
              {{ region.rule?.isCommission ? `抽佣 ${fmtPercent(region.rule?.commissionRate)}` : '不抽佣' }}
            </span>
            <span v-if="region.rule?.isCommission" class="pricing-card__hint">
              抽佣时扣底价：{{ region.rule?.isDeductBasePriceWhenCommission ? '扣除' : '不扣除' }}
            </span>
          </template>
        </div>

        <div v-if="scene.key !== 'gift' && scene.fee" class="pricing-card__row">
          <span class="pricing-card__label">手续费</span>
          <span class="pricing-status" :class="scene.fee.isDeductPaymentFee ? 'is-on' : 'is-off'">
            {{ scene.fee.isDeductPaymentFee ? '扣除' : '不扣除' }}
          </span>
          <span class="pricing-card__hint">
            不区分国内/海外 · {{ (scene.fee.paymentChannelFees || []).length }} 个支付方式已配置
          </span>
        </div>

        <div class="pricing-card__footer" v-if="scene.updatedAt">
          最近更新 {{ fmtUnix(scene.updatedAt) }}&ensp;操作人：{{ scene.operatorName || '—' }}
        </div>
      </div>

      <div class="pricing-services">
        <div class="pricing-services__header">
          <span class="pricing-services__title">自定义服务</span>
          <a-button v-if="!disabled" type="link" @click="openService(scene)">
            <template #icon><PlusOutlined /></template>添加服务类型
          </a-button>
        </div>
        <a-empty v-if="!(scene.services || []).length" description="未单独配置服务类型，全部服务类型按本场景默认策略生效" />
        <a-table v-else :data-source="scene.services" :columns="serviceColumns" :pagination="false" size="small" bordered>
          <template #bodyCell="{ column, record }">
            <template v-if="column.key === 'service'">
              <div>{{ record.serviceName || record.serviceId }}</div>
              <div class="pricing-service-id">{{ record.serviceId }}</div>
            </template>
            <template v-else-if="column.key === 'category'">
              {{ record.categoryName || '—' }}
            </template>
            <template v-else-if="column.key === 'domestic'">
              {{ fmtRule(record.domestic) }}
            </template>
            <template v-else-if="column.key === 'overseas'">
              {{ fmtRule(record.overseas) }}
            </template>
            <template v-else-if="column.key === 'action'">
              <a-button v-if="!disabled" type="link" size="small" @click="openService(scene, record)">编辑</a-button>
              <a-button v-if="!disabled" type="link" size="small" danger @click="removeService(scene, record)">删除</a-button>
            </template>
          </template>
        </a-table>
      </div>
    </div>

    <a-drawer v-model:open="editVisible" :title="editTitle" :width="960" destroy-on-close>
      <a-form layout="vertical">
        <div class="pricing-edit-columns">
          <div v-for="region in editRegions" :key="region.key" class="pricing-edit-region" :class="`pricing-edit-region--${region.key}`">
            <div class="pricing-edit-region__header">
              <span class="pricing-edit-region__badge">{{ region.label }}</span>
              <span class="pricing-edit-region__currency">{{ region.currency }}</span>
            </div>
            <div class="pricing-edit-region__body">
            <template v-if="isPlatformScene">
              <a-form-item label="是否抽佣">
                <a-switch v-model:checked="region.form.isCommission" :checked-value="1" :un-checked-value="0" />
              </a-form-item>
              <template v-if="region.form.isCommission">
                <a-form-item label="抽佣比例（%）">
                  <a-input-number v-model:value="region.form.commissionRate" :min="0.01" :max="100" :precision="2" style="width: 100%" />
                </a-form-item>
                <a-form-item label="抽佣时扣除套餐底价">
                  <a-switch v-model:checked="region.form.isDeductBasePriceWhenCommission" :checked-value="1" :un-checked-value="0" />
                </a-form-item>
                <a-form-item label="是否扣除套餐底价">
                  <a-switch v-model:checked="region.form.isDeductBasePrice" :checked-value="1" :un-checked-value="0" />
                </a-form-item>
                <a-form-item v-if="region.form.isDeductBasePrice" label="扣除折扣比例（%）">
                  <a-input-number v-model:value="region.form.basePriceRate" :min="0" :max="100" :precision="2" style="width: 100%" />
                </a-form-item>
                <a-form-item label="备注">
                  <a-textarea v-model:value="region.form.remark" :maxlength="200" show-count :rows="2" />
                </a-form-item>
              </template>
            </template>
            <template v-else>
              <a-form-item label="是否扣除套餐底价">
                <a-switch v-model:checked="region.form.isDeductBasePrice" :checked-value="1" :un-checked-value="0" />
              </a-form-item>
              <a-form-item v-if="region.form.isDeductBasePrice" label="扣除折扣比例（%）">
                <a-input-number v-model:value="region.form.basePriceRate" :min="0" :max="100" :precision="2" style="width: 100%" />
              </a-form-item>
              <template v-if="editSceneKey !== 'gift'">
                <a-form-item label="是否抽佣">
                  <a-switch v-model:checked="region.form.isCommission" :checked-value="1" :un-checked-value="0" />
                </a-form-item>
                <a-form-item v-if="region.form.isCommission" label="抽佣比例（%）">
                  <a-input-number v-model:value="region.form.commissionRate" :min="0.01" :max="100" :precision="2" style="width: 100%" />
                </a-form-item>
                <a-form-item v-if="region.form.isCommission" label="抽佣时扣除套餐底价">
                  <a-switch v-model:checked="region.form.isDeductBasePriceWhenCommission" :checked-value="1" :un-checked-value="0" />
                </a-form-item>
              </template>
              <a-form-item label="备注">
                <a-textarea v-model:value="region.form.remark" :maxlength="200" show-count :rows="2" />
              </a-form-item>
            </template>
            </div>
          </div>
        </div>

        <template v-if="editSceneKey !== 'gift' && (!isPlatformScene || platformFeeVisible)">
          <a-divider>手续费（不区分国内 / 海外）</a-divider>
          <a-form-item label="是否扣除手续费">
            <a-switch v-model:checked="editFee.isDeductPaymentFee" :checked-value="1" :un-checked-value="0" />
          </a-form-item>
          <a-form-item v-if="editFee.isDeductPaymentFee" label="支付方式手续费">
            <a-button @click="feeVisible = true">设置费率（已配置 {{ (editFee.paymentChannelFees || []).length }} 个）</a-button>
          </a-form-item>
        </template>
      </a-form>
      <template #footer>
        <a-button @click="editVisible = false">取消</a-button>
        <a-button type="primary" :loading="saving" @click="saveEdit">保存</a-button>
      </template>
    </a-drawer>

    <a-modal v-model:open="serviceVisible" :title="serviceTitle" :width="620" :confirm-loading="serviceSaving" @ok="saveService">
      <a-form layout="vertical">
        <a-form-item label="服务类型" required>
          <a-tree-select
            v-if="!editingService"
            v-model:value="serviceForm.serviceId"
            :tree-data="serviceTreeOptions"
            show-search
            allow-clear
            tree-node-filter-prop="title"
            tree-default-expand-all
            placeholder="请选择服务类型（按服务分类展示）"
            style="width: 100%"
          />
          <div v-else>{{ serviceForm.serviceName || serviceForm.serviceId }}（{{ serviceForm.serviceId }}）</div>
        </a-form-item>
        <div class="pricing-edit-columns">
          <div v-for="region in serviceRegions" :key="region.key" class="pricing-edit-region" :class="`pricing-edit-region--${region.key}`">
            <div class="pricing-edit-region__header">
              <span class="pricing-edit-region__badge">{{ region.label }}</span>
              <span class="pricing-edit-region__currency">{{ region.currency }}</span>
            </div>
            <div class="pricing-edit-region__body">
              <a-form-item label="是否扣除套餐底价">
                <a-switch v-model:checked="region.form.isDeductBasePrice" :checked-value="1" :un-checked-value="0" />
              </a-form-item>
              <a-form-item v-if="region.form.isDeductBasePrice" label="扣除折扣比例（%）">
                <a-input-number v-model:value="region.form.basePriceRate" :min="0" :max="100" :precision="2" style="width: 100%" />
              </a-form-item>
            </div>
          </div>
        </div>
      </a-form>
    </a-modal>

    <PaymentFeeDialog v-model="feeVisible" :fees="editFee.paymentChannelFees || []" @confirm="handleFeeConfirm" />
  </a-spin>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { App } from 'antdv-next'
import { EditOutlined, PlusOutlined } from '@antdv-next/icons'
import {
  getCompanyBusinessConfig,
  saveBusinessSceneDefault,
  saveBusinessServiceRule,
  deleteBusinessServiceRule,
} from '@/api/company/businessConfig.js'
import { getPackageServices } from '@/api/packages/packageService.js'
import PaymentFeeDialog from './PaymentFeeDialog.vue'

const { message, modal } = App.useApp()
const props = defineProps({ companyData: Object, disabled: Boolean })

const loading = ref(false)
const config = ref({})
const services = ref([])

const scenes = computed(() => {
  const defs = [
    { key: 'gift', scene: 1, title: '企业赠送套餐 — 扣除底价配置', tip: '无 App 级配置，按赠送目标所属区域与服务类型生效' },
    { key: 'selfPay', scene: 2, title: 'App企业自收款 — 商务配置', tip: '底价在订单产生时从企业《消费账户》实时扣除' },
    { key: 'platform', scene: 3, title: 'App平台代收款 — 商务配置', tip: '底价不实时扣除，抽佣出账时按「抽佣时扣除套餐底价」参与计算' },
  ]
  return defs.map(d => ({ ...d, ...(config.value[d.key] || {}) }))
})

const serviceColumns = [
  { title: '服务分类', key: 'category', width: 160 },
  { title: '服务类型', key: 'service', width: 220 },
  { title: '国内（CNY）', key: 'domestic', width: 180 },
  { title: '海外（USD）', key: 'overseas', width: 180 },
  { title: '操作', key: 'action', width: 160, align: 'center' },
]

const editVisible = ref(false)
const editSceneKey = ref('gift')
const editScene = ref(null)
const editRegions = ref([])
const editFee = ref({ isDeductPaymentFee: 0, paymentChannelFees: [] })
const saving = ref(false)
const feeVisible = ref(false)

const serviceVisible = ref(false)
const serviceSaving = ref(false)
const editingService = ref(false)
const serviceForm = ref({ serviceId: '', serviceName: '', domestic: {}, overseas: {} })
const serviceRegions = ref([])
const serviceScene = ref(null)

const editTitle = computed(() => `编辑商务配置 - ${editScene.value?.title || ''}`)
const isPlatformScene = computed(() => editSceneKey.value === 'platform')
const platformFeeVisible = computed(() => editRegions.value.some(r => r.form.isCommission))
const serviceTitle = computed(() => editingService.value ? `编辑服务类型策略 - ${serviceForm.value.serviceName || serviceForm.value.serviceId}` : '添加服务类型策略')
const serviceTreeOptions = computed(() => {
  const added = new Set((serviceScene.value?.services || []).map(s => s.serviceId))
  const categoryMap = new Map()
  services.value.forEach((s) => {
    if (!s.serviceId || added.has(s.serviceId)) return
    const categoryId = s.categoryId || 0
    const categoryKey = `category-${categoryId}`
    if (!categoryMap.has(categoryKey)) {
      categoryMap.set(categoryKey, {
        value: categoryKey,
        title: s.categoryName || '未分类',
        selectable: false,
        children: [],
      })
    }
    categoryMap.get(categoryKey).children.push({
      value: s.serviceId,
      title: `${s.serviceName}（${s.serviceId}）`,
    })
  })
  return Array.from(categoryMap.values())
})

function fmtPercent(v) {
  return Number(v || 0).toFixed(2) + '%'
}
function fmtUnix(ts) {
  if (!ts) return ''
  return new Date(ts * 1000).toLocaleString('zh-CN', { hour12: false })
}
function fmtRule(rule) {
  if (!rule || !rule.isDeductBasePrice) return '不扣除'
  return `扣除 ${fmtPercent(rule.basePriceRate)}`
}
function regionRows(scene) {
  return [
    { key: 'domestic', label: '国内', currency: 'CNY', rule: scene.domestic },
    { key: 'overseas', label: '海外', currency: 'USD', rule: scene.overseas },
  ]
}
function emptyRule(rule) {
  return {
    isDeductBasePrice: rule?.isDeductBasePrice ?? 1,
    basePriceRate: rule?.basePriceRate ?? 100,
    isCommission: rule?.isCommission ?? 0,
    commissionRate: rule?.commissionRate ?? 0,
    isDeductBasePriceWhenCommission: rule?.isDeductBasePriceWhenCommission ?? 1,
    remark: rule?.remark ?? '',
  }
}

async function load() {
  const companyId = props.companyData?.companyId
  if (!companyId) return
  loading.value = true
  try {
    const [configRes, serviceRes] = await Promise.all([
      getCompanyBusinessConfig({ companyId }),
      getPackageServices(),
    ])
    if (configRes.code === 0) config.value = configRes.data || {}
    if (serviceRes.code === 0) services.value = serviceRes.data?.list || []
  } finally {
    loading.value = false
  }
}

watch(() => props.companyData?.companyId, (id) => { if (id) load() }, { immediate: true })

function openEdit(scene) {
  editScene.value = scene
  editSceneKey.value = scene.key
  editRegions.value = [
    { key: 'domestic', label: '国内', currency: 'CNY', form: emptyRule(scene.domestic) },
    { key: 'overseas', label: '海外', currency: 'USD', form: emptyRule(scene.overseas) },
  ]
  editFee.value = {
    isDeductPaymentFee: scene.fee?.isDeductPaymentFee ?? 0,
    paymentChannelFees: scene.fee?.paymentChannelFees || [],
  }
  editVisible.value = true
}

async function saveEdit() {
  saving.value = true
  try {
    const res = await saveBusinessSceneDefault({
      companyId: props.companyData.companyId,
      scene: editScene.value.scene,
      domestic: editRegions.value[0].form,
      overseas: editRegions.value[1].form,
      ...(editSceneKey.value !== 'gift' ? {
        isDeductPaymentFee: editFee.value.isDeductPaymentFee,
        paymentChannelFees: editFee.value.paymentChannelFees,
      } : {}),
    })
    if (res.code === 0) {
      message.success('商务配置已更新')
      editVisible.value = false
      load()
    } else {
      message.error(res.msg || '保存失败')
    }
  } finally {
    saving.value = false
  }
}

function handleFeeConfirm(fees) {
  editFee.value.paymentChannelFees = fees
  feeVisible.value = false
}

function openService(scene, record) {
  serviceScene.value = scene
  editingService.value = !!record
  if (record) {
    serviceForm.value = {
      serviceId: record.serviceId,
      serviceName: record.serviceName,
      domestic: emptyRule(record.domestic),
      overseas: emptyRule(record.overseas),
    }
  } else {
    serviceForm.value = { serviceId: '', serviceName: '', domestic: emptyRule(null), overseas: emptyRule(null) }
  }
  serviceRegions.value = [
    { key: 'domestic', label: '国内', currency: 'CNY', form: serviceForm.value.domestic },
    { key: 'overseas', label: '海外', currency: 'USD', form: serviceForm.value.overseas },
  ]
  serviceVisible.value = true
}

async function saveService() {
  if (!serviceForm.value.serviceId) {
    message.warning('请选择服务类型')
    return
  }
  serviceSaving.value = true
  try {
    const res = await saveBusinessServiceRule({
      companyId: props.companyData.companyId,
      scene: serviceScene.value.scene,
      serviceId: serviceForm.value.serviceId,
      domestic: serviceForm.value.domestic,
      overseas: serviceForm.value.overseas,
    })
    if (res.code === 0) {
      message.success(editingService.value ? '服务类型策略已更新' : '服务类型策略已添加')
      serviceVisible.value = false
      load()
    } else {
      message.error(res.msg || '保存失败')
    }
  } finally {
    serviceSaving.value = false
  }
}

function removeService(scene, record) {
  modal.confirm({
    title: '确认删除',
    content: '删除后该服务类型按本场景默认策略生效',
    onOk: async () => {
      const res = await deleteBusinessServiceRule({
        companyId: props.companyData.companyId,
        scene: scene.scene,
        serviceId: record.serviceId,
      })
      if (res.code === 0) {
        message.success('已删除，该服务类型按本场景默认策略生效')
        load()
      } else {
        message.error(res.msg || '删除失败')
      }
    },
  })
}
</script>

<style scoped>
.pricing-scene { padding: 20px 0; border-bottom: 1px solid #ebeef5; }
.pricing-scene:last-child { border-bottom: none; }
.pricing-scene__header { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; margin-bottom: 12px; }
.pricing-scene__title { font-size: 15px; font-weight: 600; color: #303133; }
.pricing-scene__tip { margin-left: 12px; color: #909399; font-size: 12px; }
.pricing-card { padding: 16px; border: 1px solid #ebeef5; border-radius: 8px; background: #fafafa; }
.pricing-card__row { display: flex; align-items: center; gap: 10px; margin-bottom: 10px; flex-wrap: wrap; }
.pricing-card__label { width: 150px; color: #606266; }
.pricing-card__hint { color: #909399; font-size: 12px; }
.pricing-card__footer { color: #909399; font-size: 12px; }
.pricing-status { font-weight: 600; }
.pricing-status.is-on { color: #2db87a; }
.pricing-status.is-off { color: #b0b3bb; }
.pricing-divider { width: 1px; height: 16px; background: #dcdfe6; }
.pricing-services { margin-top: 12px; }
.pricing-services__header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }
.pricing-services__title { font-weight: 600; color: #303133; }
.pricing-service-id { color: #909399; font-size: 12px; }
.pricing-edit-columns { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
.pricing-edit-region { border: 1px solid #e4e7ed; border-radius: 10px; overflow: hidden; background: #fff; }
.pricing-edit-region__header { display: flex; align-items: center; justify-content: space-between; padding: 12px 16px; border-bottom: 1px solid #e4e7ed; }
.pricing-edit-region__badge { font-size: 15px; font-weight: 600; }
.pricing-edit-region__currency { font-size: 12px; color: #909399; }
.pricing-edit-region__body { padding: 16px; }
.pricing-edit-region--domestic { border-color: #b3d8ff; }
.pricing-edit-region--domestic .pricing-edit-region__header { background: #ecf5ff; color: #1d6fca; }
.pricing-edit-region--overseas { border-color: #b7ebd1; }
.pricing-edit-region--overseas .pricing-edit-region__header { background: #edf9f2; color: #1f8a5b; }
@media (max-width: 760px) {
  .pricing-edit-columns { grid-template-columns: 1fr; }
}
</style>

<template>
    <div class="rule-panel">
        <div class="rule-panel-header">
            <span class="rule-panel-title">商务规则</span>
            <a-button v-if="!readonly" type="primary" size="small" @click="onAdd"><template #icon><PlusOutlined /></template>添加规则</a-button>
        </div>
        <a-spin :spinning="loading" class="rule-list">
            <div v-for="item in ruleList" :key="item.id" class="rule-item" :class="{ active: modelValue === item.id }"
                @click="selectRule(item)">
                <FileTextOutlined class="mr-6 rule-item-icon" />
                <span class="rule-item-name">{{ item.ruleName }}</span>
                <a-tag v-if="item.isDefault == 1" color="warning" class="ml-4 flex-shrink-0">默认</a-tag>
                <div v-if="!readonly" class="rule-item-actions">
                    <EditOutlined class="action-btn" @click.stop="onEditName(item)" />
                    <a-tooltip
                        :title="item.isDefault == 1 ? '默认规则不能删除' : item.companyCount > 0 ? '该规则下已关联企业，请先移除企业' : '无关联企业，可以删除'"
                        placement="top">
                        <DeleteOutlined class="action-btn danger"
                            :class="{ disabled: item.isDefault == 1 || item.companyCount > 0 }"
                            @click.stop="(item.isDefault != 1 && item.companyCount <= 0) && onDelete(item)" />
                    </a-tooltip>
                </div>
            </div>
        </a-spin>

        <!-- 新建规则 Drawer -->
        <a-drawer v-model:open="drawerShow" title="新建商务规则" :size="640" destroy-on-hidden>
            <a-form ref="drawerFormRef" :model="drawerForm" :rules="drawerRules" layout="vertical">
                <a-form-item label="规则名称" name="ruleName">
                    <a-input v-model:value="drawerForm.ruleName" placeholder="请输入规则名称" :maxlength="100" />
                </a-form-item>

                <!-- 扣除套餐服务底价 -->
                <a-form-item label="扣除套餐服务底价">
                    <a-switch v-model:checked="drawerForm.isDeductPackageBase" :checked-value="1" :un-checked-value="0" />
                </a-form-item>
                <a-form-item v-if="drawerForm.isDeductPackageBase" label="设置底价折扣">
                    <a-switch v-model:checked="drawerForm.isPackageBaseDiscount" :checked-value="1"
                        :un-checked-value="0" />
                    <template v-if="drawerForm.isPackageBaseDiscount">
                        <a-input-number v-model:value="drawerForm.packageBaseDiscountRate" :min="0.01" :max="100"
                            :precision="2" class="ml-12" style="width: 120px" />
                        <span class="ml-4 text-gray-500">%</span>
                    </template>
                </a-form-item>

                <!-- 支付通道费率 -->
                <a-divider title-placement="start">
                    <span class="text-13 font-600 text-gray-600">支付通道费率</span>
                </a-divider>
                <a-table :data-source="drawerForm.fees" :columns="feeColumns" bordered size="small" :pagination="false"
                    :scroll="{ y: 300 }">
                    <template #bodyCell="{ column, record }">
                        <template v-if="column.key === 'feeRate'">
                            <a-input-number v-model:value="record.feeRate" :min="0" :max="100" :precision="2" size="small"
                                style="width: 100px" />
                            <span class="ml-4 text-gray-500">%</span>
                        </template>
                        <template v-else-if="column.key === 'fixedFeeCny'">
                            <a-input-number :value="record.fixedFeeCny / 100"
                                @update:value="val => record.fixedFeeCny = Math.round((val || 0) * 100)"
                                :min="0" :precision="2" size="small" style="width: 100px" placeholder="0.00" />
                            <span class="ml-4 text-gray-500">元</span>
                        </template>
                        <template v-else-if="column.key === 'fixedFeeUsd'">
                            <a-input-number :value="record.fixedFeeUsd / 100"
                                @update:value="val => record.fixedFeeUsd = Math.round((val || 0) * 100)"
                                :min="0" :precision="2" size="small" style="width: 100px" placeholder="0.00" />
                            <span class="ml-4 text-gray-500">美元</span>
                        </template>
                    </template>
                </a-table>
            </a-form>
            <template #footer>
                <a-space size="small">
                    <a-button @click="drawerShow = false"><template #icon><CloseOutlined /></template>取消</a-button>
                    <a-button type="primary" :loading="drawerSubmitting" @click="onDrawerSubmit"><template #icon><SaveOutlined /></template>保存</a-button>
                </a-space>
            </template>
        </a-drawer>

        <!-- 编辑名称 Dialog -->
        <a-modal v-model:open="nameDialogShow" title="编辑规则名称" :width="400" :closable="false" destroy-on-hidden>
            <a-form ref="nameFormRef" :model="nameForm" :rules="nameRules">
                <a-form-item label="规则名称" name="ruleName">
                    <a-input v-model:value="nameForm.ruleName" placeholder="请输入规则名称" :maxlength="100" />
                </a-form-item>
            </a-form>
            <template #footer>
                <a-space size="small">
                    <a-button @click="nameDialogShow = false"><template #icon><CloseOutlined /></template>取消</a-button>
                    <a-button type="primary" :loading="nameSubmitting" @click="onNameSubmit"><template #icon><CheckOutlined /></template>确定</a-button>
                </a-space>
            </template>
        </a-modal>
    </div>
</template>

<script setup>
import { ref, reactive, onMounted, watch } from 'vue'
import { App } from 'antdv-next'
import { FileTextOutlined, EditOutlined, DeleteOutlined, CheckOutlined, CloseOutlined, PlusOutlined, SaveOutlined } from '@antdv-next/icons'
import {
    getBusinessRuleList,
    addBusinessRule,
    updateBusinessRuleName,
    deleteBusinessRule,
} from '@/api/share/businessRule.js'

const { message, modal } = App.useApp()

const props = defineProps({
    modelValue: { default: null },
    // 平台管理账号所选企业；企业账号为空
    companyId: { type: String, default: '' },
    // 平台管理账号只读查看
    readonly: { type: Boolean, default: false },
})
const emit = defineEmits(['update:modelValue', 'change'])

const loading = ref(false)
const ruleList = ref([])

// Drawer
const drawerShow = ref(false)
const drawerFormRef = ref()
const drawerSubmitting = ref(false)
const drawerForm = reactive({
    ruleName: '',
    isDeductPackageBase: 1,
    isPackageBaseDiscount: 1,
    packageBaseDiscountRate: 100,
    fees: [],
})
const drawerRules = {
    ruleName: [{ required: true, message: '请输入规则名称', trigger: 'blur' }],
}

// 支付通道费率表格列（bodyCell 由模板 #bodyCell slot 渲染）
const feeColumns = [
    { key: 'channelName', title: '支付通道', dataIndex: 'channelName', width: 180 },
    { key: 'feeRate', title: '手续费比例', width: 140 },
    { key: 'fixedFeeCny', title: '额外扣除CNY', width: 150, align: 'center' },
    { key: 'fixedFeeUsd', title: '额外扣除USD', width: 150, align: 'center' },
]

// Name edit dialog
const nameDialogShow = ref(false)
const nameFormRef = ref()
const nameSubmitting = ref(false)
const nameEditData = ref(null)
const nameForm = reactive({
    ruleName: '',
})
const nameRules = {
    ruleName: [{ required: true, message: '请输入规则名称', trigger: 'blur' }],
}

async function loadRules(keepActive = false) {
    loading.value = true
    try {
        const res = await getBusinessRuleList(props.companyId ? { companyId: props.companyId } : {})
        if (res.code === 0) {
            ruleList.value = res.data?.list || []
            if (!keepActive || !props.modelValue) {
                const defaultRule = ruleList.value.find(r => r.isDefault == 1)
                const preselect = defaultRule || ruleList.value[0]
                if (preselect) {
                    emit('update:modelValue', preselect.id)
                    emit('change', preselect.id, preselect)
                }
            }
        }
    } finally {
        loading.value = false
    }
}

function selectRule(item) {
    emit('update:modelValue', item.id)
    emit('change', item.id, item)
}

function onAdd() {
    drawerForm.ruleName = ''
    // 回显默认规则的配置
    const defaultRule = ruleList.value.find(r => r.isDefault == 1)
    if (defaultRule) {
        drawerForm.isDeductPackageBase = defaultRule.isDeductPackageBase
        drawerForm.isPackageBaseDiscount = defaultRule.isPackageBaseDiscount
        drawerForm.packageBaseDiscountRate = defaultRule.packageBaseDiscountRate
        try {
            drawerForm.fees = JSON.parse(defaultRule.paymentChannelFees || '[]') || []
            // Deep copy for editing, ensure new fields have defaults
            drawerForm.fees = drawerForm.fees.map(f => ({ fixedFeeCny: 0, fixedFeeUsd: 0, ...f }))
        } catch {
            drawerForm.fees = []
        }
    } else {
        drawerForm.isDeductPackageBase = 1
        drawerForm.isPackageBaseDiscount = 1
        drawerForm.packageBaseDiscountRate = 100
        drawerForm.fees = []
    }
    drawerShow.value = true
}

async function onDrawerSubmit() {
    const valid = await drawerFormRef.value.validate().catch(() => false)
    if (!valid) return
    drawerSubmitting.value = true
    try {
        const res = await addBusinessRule({
            // 平台管理账号：规则建在所选企业下
            companyId: props.companyId || undefined,
            ruleName: drawerForm.ruleName,
            isDeductPackageBase: drawerForm.isDeductPackageBase,
            isPackageBaseDiscount: drawerForm.isPackageBaseDiscount,
            packageBaseDiscountRate: drawerForm.packageBaseDiscountRate,
            fees: drawerForm.fees,
        })
        if (res.code === 0) {
            message.success('规则已创建')
            drawerShow.value = false
            await loadRules(true)
            // 选中新创建的规则
            if (res.data?.id) {
                emit('update:modelValue', res.data.id)
                emit('change', res.data.id)
            }
        }
    } finally {
        drawerSubmitting.value = false
    }
}

function onEditName(item) {
    nameEditData.value = item
    nameForm.ruleName = item.ruleName
    nameDialogShow.value = true
}

async function onNameSubmit() {
    const valid = await nameFormRef.value.validate().catch(() => false)
    if (!valid) return
    nameSubmitting.value = true
    try {
        const res = await updateBusinessRuleName({
            id: nameEditData.value.id,
            companyId: props.companyId || undefined,
            ruleName: nameForm.ruleName,
        })
        if (res.code === 0) {
            message.success('名称已更新')
            nameDialogShow.value = false
            await loadRules(true)
        }
    } finally {
        nameSubmitting.value = false
    }
}

function onDelete(item) {
    modal.confirm({
        title: '删除确认',
        content: `确定删除规则「${item.ruleName}」？`,
        okText: '确定',
        cancelText: '取消',
        onOk: async () => {
            const wasActive = props.modelValue === item.id
            const res = await deleteBusinessRule(item.id, props.companyId)
            if (res.code === 0) {
                message.success('删除成功')
                await loadRules(true)
                if (wasActive) {
                    const fallback = ruleList.value.find(r => r.isDefault == 1) || ruleList.value[0]
                    if (fallback) {
                        emit('update:modelValue', fallback.id)
                        emit('change', fallback.id, fallback)
                    }
                }
            }
        },
    })
}

onMounted(() => loadRules())

// 平台切换企业后重新加载该企业的规则
watch(() => props.companyId, () => {
    emit('update:modelValue', null)
    emit('change', null)
    loadRules()
})
</script>

<style scoped>
.rule-panel {
    width: 240px;
    flex-shrink: 0;
    border-right: 1px solid #e4e7ed;
    padding-right: 12px;
    margin-right: 16px;
}

.rule-panel-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-bottom: 12px;
    border-bottom: 1px solid #f0f0f0;
    margin-bottom: 8px;
}

.rule-panel-title {
    font-size: 15px;
    font-weight: 600;
    color: #303133;
}

.rule-item {
    display: flex;
    align-items: center;
    padding: 8px 10px;
    border-radius: 4px;
    cursor: pointer;
    transition: background 0.15s;
}

.rule-item:hover {
    background: #f5f7fa;
}

.rule-item.active {
    background: #ecf5ff;
    color: #409eff;
}

.rule-item-icon {
    color: inherit;
    flex-shrink: 0;
}

.rule-item-name {
    flex: 1;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: 14px;
}

.rule-item-actions {
    display: none;
    align-items: center;
    gap: 4px;
    flex-shrink: 0;
    margin-left: 6px;
}

.rule-item:hover .rule-item-actions {
    display: flex;
}

.action-btn {
    cursor: pointer;
    font-size: 14px;
    color: #409eff;
    padding: 2px;
}

.action-btn.danger {
    color: #f56c6c;
}

.action-btn.disabled {
    color: #c0c4cc;
    cursor: not-allowed;
}
</style>

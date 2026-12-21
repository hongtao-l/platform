<template>
    <a-drawer v-model:open="visible" title="购买产品授权" :size="600" :mask="{ closable: false }" destroy-on-hidden
        class="buy-auth-drawer">
        <a-spin :spinning="pageLoading">
            <div class="buy-auth-content">
                <!-- 账户信息卡片 -->
                <div class="account-card">
                    <div class="account-header">
                        <InfoCircleOutlined :style="{ fontSize: '18px', color: '#409EFF' }" />
                        <span class="account-header-text">账户信息</span>
                    </div>
                    <div class="account-grid">
                        <div class="account-grid-item">
                            <div class="account-label">
                                <FileTextOutlined :style="{ fontSize: '14px' }" /> 账户余额
                            </div>
                            <div class="account-amount">¥ {{ formatMoney(accountInfo.balance) }}</div>
                        </div>
                        <div class="account-grid-item">
                            <div class="account-label">
                                <BookOutlined :style="{ fontSize: '14px' }" /> 信用额度
                            </div>
                            <div class="account-amount">¥ {{ formatMoney(accountInfo.creditLimit) }}</div>
                        </div>
                        <div class="account-grid-item">
                            <div class="account-label">
                                <CheckCircleOutlined :style="{ fontSize: '14px' }" /> 可消费金额
                            </div>
                            <div class="account-amount available">¥ {{ formatMoney(availableAmount) }}</div>
                        </div>
                        <div class="account-grid-item">
                            <div class="account-label">
                                <TagsOutlined :style="{ fontSize: '14px' }" /> License折扣
                            </div>
                            <div class="account-amount discount">{{ appStore.companyInfo?.licenseDiscount ?? 100 }}%</div>
                        </div>
                    </div>
                </div>

                <!-- 分割线 -->
                <a-divider />

                <!-- 表单区域 -->
                <a-form :model="form" layout="vertical" class="buy-form" :rules="rules" ref="formRef">
                    <div class="form-row">
                        <a-form-item label="产品名称" class="form-col">
                            <a-input :value="form.productName" disabled />
                        </a-form-item>
                        <a-form-item label="产品ID" class="form-col">
                            <a-input :value="form.productId" disabled />
                        </a-form-item>
                    </div>
                    <div class="form-row">
                        <a-form-item label="授权单价 (元/个)" class="form-col">
                            <a-input :value="form.licensePrice.toFixed(2)" disabled />
                        </a-form-item>
                        <a-form-item label="采购数量" name="count" class="form-col">
                            <a-input-number v-model:value="form.count" :min="1" :step="1" style="width: 100%" />
                        </a-form-item>
                    </div>
                </a-form>

                <!-- 预计总价 -->
                <div class="total-section" :class="{ 'total-section--warning': isExceedBalance }">
                    <div class="total-left">
                        <span class="total-label">预计总价</span>
                        <span class="total-sub">共 {{ form.count }} 个授权</span>
                    </div>
                    <div class="total-right">
                        <span class="total-price">¥ {{ totalAmount }}</span>
                        <span v-if="isExceedBalance" class="total-warning-tip">
                            <ExclamationCircleOutlined :style="{ fontSize: '13px' }" />
                            余额不足，请减少采购数量或充值
                        </span>
                    </div>
                </div>

                <!-- 说明 -->
                <div class="buy-tip">
                    <ExclamationCircleOutlined :style="{ fontSize: '13px' }" />
                    说明：购买成功后，系统将自动从您的账户余额中扣除相应金额。若余额不足，则会消耗信用配额。
                </div>
            </div>
        </a-spin>

        <template #footer>
            <div class="drawer-footer">
                <a-button @click="visible = false" size="large"><template #icon><CloseOutlined /></template>取消</a-button>
                <a-button type="primary" :loading="submitting" @click="handleSubmit" size="large"><template #icon><CheckOutlined /></template>确认购买</a-button>
            </div>
        </template>
    </a-drawer>
</template>

<script setup>
import { ref, watch, computed } from 'vue'
import { App } from 'antdv-next'
import { FileTextOutlined, BookOutlined, CheckCircleOutlined, InfoCircleOutlined, ExclamationCircleOutlined, TagsOutlined, CheckOutlined, CloseOutlined } from '@antdv-next/icons'
import { productPurchaseLicense } from '@/api/productManage/product'
import { accountBalanceDetail } from '@/api/fund/account'
import { useAppStore } from '@/stores/app.js'

const { message } = App.useApp()

const visible = defineModel('show', { type: Boolean, default: false })
const props = defineProps({
    product: { type: Object, default: null }
})
const emit = defineEmits(['success'])

const appStore = useAppStore()
const pageLoading = ref(false)
const submitting = ref(false)
const formRef = ref()

const accountInfo = ref({ balance: 0, creditLimit: 0 })
const availableAmount = computed(() => accountInfo.value.balance + accountInfo.value.creditLimit)

const form = ref({
    productName: '',
    productId: '',
    licensePrice: 0,
    count: 1,
})

const rules = {
    count: [{ required: true, message: '请输入采购数量', trigger: 'change' }]
}

const discount = computed(() => (appStore.companyInfo?.licenseDiscount ?? 100) / 100)

const totalAmount = computed(() => {
    const total = form.value.count * form.value.licensePrice * discount.value
    return (Math.round(total * 100) / 100).toFixed(2)
})

const isExceedBalance = computed(() => {
    return parseFloat(totalAmount.value) > availableAmount.value
})

function formatMoney(val) {
    return Number(val).toLocaleString('zh-CN', { minimumFractionDigits: 1, maximumFractionDigits: 2 })
}

async function fetchAccountInfo() {
    try {
        const res = await accountBalanceDetail()
        if (res.code === 0) {
            accountInfo.value = {
                balance: res.data.balance / 100,
                creditLimit: res.data.creditLimit / 100,
            }
        }
    } catch (e) {
        console.error('获取账户信息失败:', e)
    }
}

watch(visible, async (val) => {
    if (val && props.product) {
        pageLoading.value = true
        const row = props.product
        const priceFen = row.licensePrice || 0
        const priceYuan = priceFen / 100
        form.value = {
            productName: row.productName,
            productId: row.productId,
            licensePrice: priceYuan,
            count: 1,
        }
        await fetchAccountInfo()
        pageLoading.value = false
    }
})

const handleSubmit = async () => {
    try {
        await formRef.value.validate()
    } catch { return }

    try {
        submitting.value = true
        const submitData = {
            productId: form.value.productId,
            availableLicenseCount: form.value.count,
        }

        const res = await productPurchaseLicense(submitData)

        if (res.data.code == 0) {
            message.success(`成功购买 ${form.value.count} 个授权，共计 ¥ ${totalAmount.value}`)
            visible.value = false
            emit('success')
            return
        }
        if (res.code === 40100 || res.data?.code === 40100) {
            message.error('可消费金额不足，请充值后再试')
        }
    } catch (error) {
        console.error('购买授权失败:', error)
    } finally {
        submitting.value = false
    }
}
</script>

<style lang="scss" scoped>
.buy-auth-content {
    display: flex;
    flex-direction: column;
}

/* 账户信息卡片 */
.account-card {
    background: linear-gradient(135deg, #ECF5FF 0%, #F0F9EB 100%);
    border: 1px solid #D9ECFF;
    border-radius: 12px;
    padding: 20px;
}

.account-header {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-bottom: 16px;
}

.account-header-text {
    font-size: 15px;
    font-weight: 600;
    color: #303133;
}

.account-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
}

.account-grid-item {
    background: rgba(255, 255, 255, 0.8);
    border-radius: 8px;
    padding: 12px 16px;
    backdrop-filter: blur(4px);

    &.highlight {
        grid-column: 1 / -1;
        background: rgba(255, 255, 255, 0.9);
    }
}

.account-label {
    display: flex;
    align-items: center;
    gap: 4px;
    font-size: 12px;
    color: #909399;
    margin-bottom: 6px;
}

.account-amount {
    font-size: 18px;
    font-weight: 700;
    color: #303133;
    font-variant-numeric: tabular-nums;

    &.available {
        color: #67C23A;
        font-size: 20px;
    }

    &.discount {
        color: #E6A23C;
    }
}

/* 表单 */
.buy-form {
    .form-row {
        display: flex;
        gap: 16px;
    }
    .form-col {
        flex: 1;
    }
}

/* 总价区域 */
.total-section {
    display: flex;
    align-items: center;
    justify-content: space-between;
    background: #F5F7FA;
    border-radius: 12px;
    padding: 24px;
    margin-top: 8px;
    border: 1px solid #EBEEF5;
    transition: all 0.3s ease;

    &--warning {
        background: #FEF0F0;
        border-color: #F56C6C;
    }
}

.total-left {
    display: flex;
    flex-direction: column;
    gap: 4px;
}

.total-right {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 6px;
}

.total-label {
    font-size: 16px;
    font-weight: 600;
    color: #303133;
}

.total-sub {
    font-size: 12px;
    color: #909399;
}

.total-price {
    font-size: 28px;
    font-weight: 700;
    color: #F56C6C;
    font-variant-numeric: tabular-nums;
}

.total-warning-tip {
    display: flex;
    align-items: center;
    gap: 4px;
    font-size: 12px;
    color: #F56C6C;
    font-weight: 500;
}

/* 说明 */
.buy-tip {
    display: flex;
    align-items: flex-start;
    gap: 4px;
    font-size: 12px;
    color: #909399;
    margin-top: 16px;
    line-height: 1.8;
    padding: 12px;
    background: #FAFAFA;
    border-radius: 8px;
}

/* 底部按钮 */
.drawer-footer {
    display: flex;
    justify-content: flex-end;
    gap: 12px;
}
</style>

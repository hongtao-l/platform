<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { App } from 'antdv-next'
import { InfoCircleFilled, CreditCardOutlined, EditOutlined } from '@antdv-next/icons'
import {
    accountProfitList,
    accountWithdraw,
} from '@/api/fund/index.js'
import {
    getWithdrawExchangeRate,
} from '@/api/finance/index.js'
import { fen2yuan } from '@/utils/index.js'
import IncomeBillTable from './components/IncomeBillTable.vue'
import EditWithdrawAccountDialog from './components/EditWithdrawAccountDialog.vue'

const { message } = App.useApp()

const router = useRouter()

// ── 收益账户 ──
const accountLoading = ref(false)
const profitAccount = ref({})
const exchangeRate = ref('')

async function loadProfitAccount() {
    accountLoading.value = true
    try {
        const [profitRes, rateRes] = await Promise.all([
            accountProfitList(),
            getWithdrawExchangeRate(),
        ])
        if (profitRes.code === 0) {
            const list = profitRes.data || []
            profitAccount.value = list.find(item => item.Currency === 'CNY') || {}
        }
        if (rateRes.code === 0) exchangeRate.value = rateRes.data?.exchangeRate ?? ''
    } finally { accountLoading.value = false }
}

// ── 提现账户 ──
const withdrawAccount = ref({})
const withdrawLoading = ref(false)
const editAccountVisible = ref(false)

async function loadWithdrawAccount() {
    withdrawLoading.value = true
    try {
        const res = await accountWithdraw()
        if (res.code === 0) withdrawAccount.value = res.data || {}
    } finally { withdrawLoading.value = false }
}

loadProfitAccount()
loadWithdrawAccount()
</script>

<template>
    <hmContainer>
        <a-card class="mb-16" variant="borderless">
            <div class="flex gap-24">
                <a-spin :spinning="accountLoading" :classes="{ root: 'flex-1' }">
                    <div class="text-14 color-#909399 mb-8">人民币余额</div>
                    <div class="text-32 font-700 color-#303133 mb-8">¥ {{ fen2yuan(profitAccount.AvailableAmount) }}</div>
                    <div class="text-12 color-#909399 mb-4">
                        来源：平台代收款订单结算
                        <a-tooltip placement="top">
                            <template #title>
                                <div style="max-width: 260px; line-height: 1.6;">
                                    平台代收款的已确认抽佣账单，扣除底价、手续费、抽佣后的结算金额，其中美元部分按出账结算汇率折算为人民币
                                </div>
                            </template>
                            <InfoCircleFilled class="ml-2 cursor-pointer" style="color: #909399" />
                        </a-tooltip>
                    </div>
                    <div class="text-12 color-#909399">最新结算汇率：1 USD = {{ exchangeRate || '-' }} CNY</div>
                </a-spin>
                <div class="flex items-center justify-center" style="width: 200px;">
                    <a-button type="primary" @click="router.push('/cost/withdrawalIncome')">
                        <template #icon><InfoCircleFilled /></template>申请提现
                    </a-button>
                </div>
                <a-spin :spinning="withdrawLoading" :classes="{ root: 'flex-1' }">
                    <div class="withdraw-card">
                        <div class="flex items-center justify-between mb-12">
                            <div class="flex items-center gap-6">
                                <CreditCardOutlined style="color: #e6a23c; font-size: 16px" />
                                <span class="font-600">提现账户</span>
                            </div>
                            <a-button v-hasPermi="'cost:income:edit'" type="link" size="small" @click="editAccountVisible = true">
                                <template #icon><EditOutlined /></template>修改
                            </a-button>
                        </div>
                        <div class="flex gap-24">
                            <div class="flex-1">
                                <div class="text-12 color-#909399 mb-4">账户名</div>
                                <div class="text-14">{{ withdrawAccount.accountTitle || '-' }}</div>
                                <div class="text-12 color-#909399 mb-4 mt-8">开户行号</div>
                                <div class="text-14">{{ withdrawAccount.bankCode || '-' }}</div>
                            </div>
                            <div class="flex-1">
                                <div class="text-12 color-#909399 mb-4">开户银行</div>
                                <div class="text-14">{{ withdrawAccount.bankTitle || '-' }}</div>
                                <div class="text-12 color-#909399 mb-4 mt-8">银行账号</div>
                                <div class="text-14">{{ withdrawAccount.bankAccount || '-' }}</div>
                            </div>
                        </div>
                    </div>
                </a-spin>
            </div>
        </a-card>

        <a-card variant="borderless">
            <div class="flex items-center gap-6 mb-16">
                <InfoCircleFilled style="color: #909399" />
                <span class="font-600 text-16">收益账单</span>
            </div>
            <IncomeBillTable />
        </a-card>

        <EditWithdrawAccountDialog v-model="editAccountVisible" :account="withdrawAccount" @success="loadWithdrawAccount" />
    </hmContainer>
</template>

<style scoped>
.withdraw-card {
    background: #fafafa;
    border: 1px solid #ebeef5;
    border-radius: 8px;
    padding: 16px 20px;
}
</style>

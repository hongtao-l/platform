<script setup>
import { ref, onMounted } from 'vue'
import { App } from 'antdv-next'
import { EditOutlined, CloseOutlined, CheckOutlined } from '@antdv-next/icons'
import BilledTable from './components/BilledTable.vue'
import UnbilledTable from './components/UnbilledTable.vue'
import { getCommissionBillDay, updateCommissionBillDay } from '@/api/finance/index.js'

const { message } = App.useApp()

const activeTab = ref('billed')
const billedCount = ref(null)
const unbilledCount = ref(null)

// 出账日配置
const billingDay = ref(null)
const billingDayDialogVisible = ref(false)
const billingDayForm = ref(1)
const billingDayLoading = ref(false)

async function loadBillingDay() {
  try {
    const res = await getCommissionBillDay()
    if (res.code === 0 && res.data) {
      billingDay.value = res.data.date
    }
  } catch { /* silently fail */ }
}

function openBillingDayDialog() {
  billingDayForm.value = billingDay.value ?? 1
  billingDayDialogVisible.value = true
}

async function saveBillingDay() {
  billingDayLoading.value = true
  try {
    const res = await updateCommissionBillDay({ date: billingDayForm.value })
    if (res.code === 0) {
      message.success('出账日设置成功')
      billingDayDialogVisible.value = false
      loadBillingDay()
    }
  } finally {
    billingDayLoading.value = false
  }
}

onMounted(() => {
  loadBillingDay()
})

const tabItems = [
  { key: 'billed', label: `系统已出账${billedCount.value !== null ? ` (${billedCount.value})` : ''}` },
  { key: 'unbilled', label: `系统未出账${unbilledCount.value !== null ? ` (${unbilledCount.value})` : ''}` },
]

const dayOptions = Array.from({ length: 28 }, (_, i) => ({ label: `每月 ${i + 1} 号`, value: i + 1 }))
</script>

<template>
    <hmContainer>
        <!-- 出账日配置 -->
        <div class="billing-bar mb-16">
            <span class="billing-bar__label">抽佣出账日</span>
            <span class="billing-bar__value" v-if="billingDay">
                每月 <strong class="billing-bar__num">{{ billingDay }}</strong> 号
            </span>
            <span class="billing-bar__value billing-bar__value--empty" v-else>暂无配置</span>
            <span class="billing-bar__desc">系统在次月该日自动生成上月账单</span>
            <a-button v-hasPermi="'finance:commission:order:edit'" type="primary" @click="openBillingDayDialog">
                <template #icon><EditOutlined /></template>
                修改
            </a-button>
        </div>

        <a-card variant="borderless">
            <a-tabs v-model:active-key="activeTab" :items="tabItems">
                <template #contentRender="{ item }">
                    <KeepAlive>
                        <BilledTable v-if="item.key === 'billed'" @total="n => billedCount = n" />
                    </KeepAlive>
                    <KeepAlive>
                        <UnbilledTable v-if="item.key === 'unbilled'" @total="n => unbilledCount = n" />
                    </KeepAlive>
                </template>
            </a-tabs>
        </a-card>

        <!-- 出账日修改弹窗 -->
        <a-modal v-model:open="billingDayDialogVisible" title="修改抽佣出账日" :width="420">
            <div class="billing-dialog__hint">系统将在次月该日自动生成上月抽佣账单，修改后立即生效。</div>
            <a-form layout="vertical" class="mt-16">
                <a-form-item label="选择出账日">
                    <a-select v-model:value="billingDayForm" placeholder="请选择出账日" style="width: 100%" size="large"
                        :options="dayOptions" />
                </a-form-item>
            </a-form>
            <template #footer>
                <a-button @click="billingDayDialogVisible = false"><template #icon><CloseOutlined /></template>取消</a-button>
                <a-button type="primary" :loading="billingDayLoading" @click="saveBillingDay"><template #icon><CheckOutlined /></template>保存</a-button>
            </template>
        </a-modal>
    </hmContainer>
</template>

<style scoped>
/* ===== Billing Bar ===== */
.billing-bar {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 20px;
  background: #fff;
  border-radius: 8px;
  border: 1px solid #e4e7ed;
}
.billing-bar__label {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
  white-space: nowrap;
}
.billing-bar__value {
  font-size: 14px;
  color: #606266;
}
.billing-bar__num {
  font-size: 22px;
  font-weight: 700;
  color: #409eff;
  margin: 0 2px;
  vertical-align: -2px;
}
.billing-bar__value--empty {
  color: #c0c4cc;
}
.billing-bar__desc {
  font-size: 12px;
  color: #b0b3bb;
  flex: 1;
}
.billing-bar .ant-btn {
  margin-left: auto;
  flex-shrink: 0;
}

/* ===== Dialog ===== */
.billing-dialog__hint {
  font-size: 13px;
  color: #909399;
  padding: 12px 16px;
  background: #f7f8fa;
  border-radius: 6px;
  line-height: 1.6;
}
.font-bold { font-weight: bold; }
</style>

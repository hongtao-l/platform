<template>
  <a-modal v-model:open="visible" title="发起充值" :width="680" :mask="{ closable: false }" destroy-on-hidden>
    <a-alert type="warning" :closable="false" show-icon class="mb-16"
      title="若存在信用配额，充值会优先自动补足信用配额，再进行账户余额的充值。" />

    <!-- 账户信息 -->
    <div class="account-info mb-16">
      <div class="info-item">
        <span class="label">账户余额</span>
        <span class="value">￥ {{ fen2yuan(balanceDetail.balance) }}</span>
      </div>
      <div class="info-item ml-32">
        <span class="label">信用欠费</span>
        <span class="value color-red">￥ {{ fen2yuan(balanceDetail.creditQuotaDebt) }}</span>
      </div>
    </div>

    <!-- 充值币种 & 金额 -->
    <div class="flex gap-16 mb-16">
      <div class="flex-1">
        <div class="field-label">充值币种</div>
        <a-select v-model:value="form.currency" disabled class="w-full"
          :options="[{ label: '人民币 (CNY)', value: 'CNY' }]" />
      </div>
      <div class="flex-1">
        <div class="field-label">
          <span class="color-red">*</span> 充值金额
        </div>
        <a-form ref="formRef" :model="form" :rules="rules">
          <a-form-item name="amount" class="mb-0">
            <a-input-number v-model:value="form.amount"
              :precision="2"
              :min="0.01"
              :controls="false"
              class="w-full"
              placeholder="请输入充值金额"
            />
          </a-form-item>
        </a-form>
      </div>
    </div>

    <!-- 充值方式 -->
    <div class="field-label">充值方式</div>
    <a-radio-group v-model:value="rechargeType" class="mb-16" option-type="button"
      :options="[
        { label: '在线充值', value: 'online' },
        { label: '对公转账', value: 'transfer' },
      ]" />

    <!-- 在线充值 - 支付宝 -->
    <div v-if="rechargeType === 'online'">
      <div class="flex items-center mb-12">
        <span class="mr-8">支付方式：</span>
        <a-tag color="processing">
          <img src="../../../../assets/images/icons/alipay.png" alt="" class="w-16 h-16 mr-4 inline-block align-middle" />
          支付宝支付
        </a-tag>
      </div>
      <div class="pay-placeholder">
        <div class="text-center p-24 color-#999">
          <div>点击「去支付」将跳转支付宝收银台完成付款</div>
          <div class="mt-4 text-12">支付完成后请返回本页面，系统会自动确认支付结果</div>
        </div>
      </div>
    </div>

    <!-- 对公转账 -->
    <div v-if="rechargeType === 'transfer'">
      <a-steps orientation="vertical" :current="3" :items="transferSteps" class="transfer-steps" />

      <!-- 步骤内容 -->
      <div class="transfer-info mt-12">
        <p>请汇款到平台指定账户：</p>
        <p>
          <span class="transfer-label">开户名：</span>
          <span class="font-bold">{{ accountInfo.accountTitle }}</span>
          <a-button type="link" size="small" class="p-0 ml-4" @click="copy(accountInfo.accountTitle)">
            <template #icon><CopyOutlined /></template>
          </a-button>
        </p>
        <p>
          <span class="transfer-label">开户行：</span>
          <span>{{ accountInfo.bankTitle }}</span>
        </p>
        <p>
          <span class="transfer-label">账　号：</span>
          <span class="color-primary">{{ accountInfo.bankAccount }}</span>
          <a-button type="link" size="small" class="p-0 ml-4" @click="copy(accountInfo.bankAccount)">
            <template #icon><CopyOutlined /></template>
          </a-button>
        </p>
      </div>

      <div class="mt-16">
        <span class="step-title">提交汇款凭证</span>
        <div class="mt-8">
          <uploadOnceImage v-model="form.remittanceVoucher" size="120" />
        </div>
      </div>

      <div class="mt-16">
        <span class="step-title">平台确认汇款</span>
        <div class="color-#999 mt-4">汇款后请尽快与我们联系，我们及时为您处理。客服：18936003545</div>
      </div>
    </div>

    <template #footer>
      <a-button @click="handleClose">
        <template #icon><CloseOutlined /></template>取消
      </a-button>
      <a-button type="primary" :loading="submitting" @click="handleSubmit">
        <template #icon><CheckOutlined /></template>{{ rechargeType === "online" ? "去支付" : "提交审核" }}
      </a-button>
    </template>
  </a-modal>
</template>

<script setup>
import { ref, watch, onBeforeUnmount } from "vue";
import { App } from "antdv-next";
import { CloseOutlined, CheckOutlined, CopyOutlined } from "@antdv-next/icons";
import uploadOnceImage from "@/components/upload/uploadOnceImage.vue";
import { fen2yuan } from "@/utils/index.js";
import {
  accountBalanceDetail,
  rechargeOnlinePay,
  corporateTransfer,
  onlinePayAccountOptions,
  getOnlinePayOrderDetail,
} from "@/api/fund/index.js";
import { corporateTransfer as getCorporateTransferInfo } from "@/api/finance/index.js";
import { useClipboard } from '@vueuse/core'

const { message } = App.useApp()

const visible = defineModel({ type: Boolean, default: false });
const emit = defineEmits(["success"]);

const formRef = ref(null);
const rechargeType = ref("transfer");
const submitting = ref(false);
const balanceDetail = ref({ balance: 0, creditQuotaDebt: 0 });
const accountInfo = ref({ accountTitle: "", bankTitle: "", bankCode: "", bankAccount: "" });

// 在线支付结果轮询
const pollingTimer = ref(null);
let pollingCount = 0;

const form = ref({
  currency: "CNY",
  amount: null,
  accountId: null,
  remittanceVoucher: "",
});

const rules = {
  amount: [
    { required: true, message: "请输入充值金额", trigger: "blur" },
    { type: "number", min: 0.01, message: "充值金额必须大于0", trigger: "blur" },
  ],
};

const { copy: clipboardCopy } = useClipboard()
function copy(text) {
  clipboardCopy(text)
  message.success("复制成功");
}

const transferSteps = [
  { title: '线下汇款' },
  { title: '提交汇款凭证' },
  { title: '平台确认汇款' },
]

watch(visible, (val) => {
  if (val) {
    resetForm();
    fetchBalanceDetail();
    fetchAccountInfo();
    fetchPayAccounts();
  } else {
    stopPolling();
  }
});

async function fetchBalanceDetail() {
  const res = await accountBalanceDetail();
  if (res.code == 0) balanceDetail.value = res.data;
}

async function fetchPayAccounts() {
  const res = await onlinePayAccountOptions();
  if (res.code == 0) {
    // 在线收款账户支持多渠道，企业端固定使用默认的支付宝收款账户
    const alipayAccounts = (res.data || []).filter((item) => item.payChannel === 1);
    const defaultAccount =
      alipayAccounts.find((item) => item.isDefault === 1) || alipayAccounts[0];
    form.value.accountId = defaultAccount ? defaultAccount.id : null;
  }
}

async function fetchAccountInfo() {
  try {
    const res = await getCorporateTransferInfo();
    if (res.code == 0) accountInfo.value = res.data;
  } catch (e) {
    console.error("获取对公账户信息失败", e);
  }
}

function handleSubmit() {
  if (!formRef.value) return
  formRef.value.validate().then(() => {
    submitting.value = true;
    return (async () => {
      if (rechargeType.value === "online") {
        await submitOnlinePay();
      } else {
        if (!form.value.remittanceVoucher) {
          message.warning("请上传汇款凭证");
          return;
        }
        const res = await corporateTransfer({
          amount: Math.round(form.value.amount * 100),
          currency: form.value.currency,
          platformAccountId: 1,
          remittanceVoucher: JSON.stringify([form.value.remittanceVoucher]),
        });
        if (res.code == 0) {
          message.success("提交成功，请等待审核");
          emit("success");
          handleClose();
        }
      }
    })().finally(() => { submitting.value = false })
  }).catch(() => {
    // 校验失败
  })
}

function resetForm() {
  form.value = { currency: "CNY", amount: null, accountId: null, remittanceVoucher: "" };
  rechargeType.value = "transfer";
}

// 在线充值：创建订单 -> 跳转支付宝收银台 -> 轮询支付结果
async function submitOnlinePay() {
  if (!form.value.accountId) {
    message.warning("平台暂未配置默认的支付宝收款账户，请联系管理员");
    return;
  }
  // 先打开小尺寸子窗口，避免异步请求返回后被浏览器拦截
  const width = 1000;
  const height = 760;
  const left = Math.max(0, (window.screen.width - width) / 2);
  const top = Math.max(0, (window.screen.height - height) / 2);
  const payWindow = window.open(
    "",
    "alipayPayment",
    `width=${width},height=${height},left=${left},top=${top},resizable=yes,scrollbars=yes`
  );
  const res = await rechargeOnlinePay({
    currency: form.value.currency,
    amount: Math.round(form.value.amount * 100),
    accountId: form.value.accountId,
  });
  if (res.code != 0) {
    payWindow && payWindow.close();
    return;
  }
  const { serialNumber, redirectUrl } = res.data;
  if (payWindow) {
    payWindow.location.href = redirectUrl;
    payWindow.focus();
  } else {
    window.location.href = redirectUrl;
  }
  message.info("已打开支付宝收银台，支付完成后请返回本页面");
  startPolling(serialNumber);
}

function startPolling(serialNumber) {
  stopPolling();
  pollingCount = 0;
  pollingTimer.value = setInterval(async () => {
    pollingCount += 1;
    // 最多轮询 10 分钟（与支付宝订单 20 分钟超时对齐）
    if (pollingCount > 120) {
      stopPolling();
      message.warning("支付结果确认超时，请稍后在充值记录中查看");
      return;
    }
    const res = await getOnlinePayOrderDetail({ serialNumber });
    if (res.code != 0) return;
    const orderStatus = res.data?.orderStatus;
    if (orderStatus === 10) {
      stopPolling();
      message.success("支付成功，待平台审核通过后到账");
      emit("success");
      handleClose();
    } else if (orderStatus === 1 || orderStatus === 2) {
      stopPolling();
      message.warning(orderStatus === 1 ? "订单已关闭（超时未支付）" : "订单已退款");
    }
  }, 5000);
}

function stopPolling() {
  if (pollingTimer.value) {
    clearInterval(pollingTimer.value);
    pollingTimer.value = null;
  }
}

onBeforeUnmount(stopPolling);

function handleClose() {
  visible.value = false;
}
</script>

<style scoped lang="scss">
.account-info {
  display: flex;
  align-items: baseline;
  background: #f9f9f9;
  border-radius: 8px;
  padding: 16px 20px;
}
.info-item {
  .label {
    color: #999;
    font-size: 13px;
    display: block;
    margin-bottom: 4px;
  }
  .value {
    font-size: 20px;
    font-weight: bold;
    color: #212121;
  }
}
.field-label {
  font-size: 14px;
  color: #333;
  margin-bottom: 8px;
}

.transfer-info {
  background: #f8fafd;
  border: 1px solid #e0e6ed;
  border-radius: 6px;
  padding: 12px 16px;
  margin-top: 8px;
  p {
    margin: 4px 0;
    font-size: 14px;
    color: #333;
    display: flex;
    align-items: center;
  }
}
.transfer-label {
  color: #888;
  min-width: 70px;
  display: inline-block;
}
.step-title {
  font-weight: bold;
  color: #333;
}
.pay-placeholder {
  border: 1px dashed #ddd;
  border-radius: 8px;
  background: #fafafa;
}
.color-primary {
  color: #1677ff;
}
.color-red {
  color: #f56c6c;
}
</style>

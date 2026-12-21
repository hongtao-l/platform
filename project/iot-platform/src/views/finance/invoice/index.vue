<template>
  <hmContainer>
    <a-card variant="borderless">
      <a-alert type="info" :closable="false" show-icon class="mb-16">
        <template #title>
          <div> 1、用于维护平台面向企业的发票信息及票务相关审核流处理。</div>
          <div> 2、平台发票信息及接收方式，<span class="color-red"> 非财务干系人请勿随意/高频修改</span>，以免影响企业开票流程。</div>
          <div> 3、开票审核请务必确认发票信息及金额准确性。</div>
        </template>
      </a-alert>
      <a-card variant="borderless">
        <div class="flex">
          <div class="flex flex-1 flex-col card-content">
            <h3 class="mb-16">发票信息</h3>
            <div><span>发票抬头：</span>{{invoiceInfo.title || '--'}}</div>
            <div><span>纳税人识别号：</span>{{invoiceInfo.code || '--'}}</div>
            <div><span>开户银行名称：</span>{{invoiceInfo.bankTitle || '--'}}</div>
            <div><span>开户银行账号：</span>{{invoiceInfo.bankAccount || '--'}}</div>
            <div><span>注册场所地址：</span>{{invoiceInfo.address || '--'}}</div>
            <div><span>注册固定电话：</span>{{invoiceInfo.phone || '--'}}</div>
          </div>
          <a-divider type="vertical" class="card-line" />
          <div class="flex flex-1 flex-col card-content relative">
            <h3 class="mb-16">接收方式</h3>
            <div><span>收件人：</span>{{receiveInfo.username || '--'}}</div>
            <div><span>联系方式：</span>{{receiveInfo.phone || '--'}}</div>
            <div><span>收件地址：</span>{{receiveInfo.address || '--'}}</div>
            <a-button type="link" @click="goManage" class="absolute top-0 right-0">
              <template #icon><SettingOutlined /></template>去管理
              <ArrowRightOutlined />
            </a-button>
          </div>
        </div>
      </a-card>
    </a-card>
    <a-card variant="borderless" class="mt-16">
      <a-tabs v-model:active-key="tab" :items="tabItems">
        <template #contentRender="{ item }">
          <auditing v-if="item.key === '1'" />
          <billReceipt v-else-if="item.key === '2'" />
        </template>
      </a-tabs>
    </a-card>
  </hmContainer>
</template>

<script setup>
import { ref, onMounted } from "vue";
import hmContainer from '@/layouts/hmContainer.vue';
import { ArrowRightOutlined, SettingOutlined } from '@antdv-next/icons';
import auditing from './auditing/index.vue';
import billReceipt from './billReceipt/index.vue';
import { useRoute, useRouter } from 'vue-router';
import { getDefaultFapiaoHeader, getDefaultDeliveryAddress } from "@/api/fund"
const router = useRouter();
const route = useRoute();
const tab = ref(route.query.tab || '1');
const tabItems = [
  { key: '1', label: '开票审核' },
  { key: '2', label: '收票管理' },
];
const goManage = () => {
  router.push('/finance/invoice/header');
};
const invoiceInfo = ref({});
const receiveInfo = ref({});
onMounted(() => {
  getInvoiceInfo();
  getReceiveInfo();
})
//获取发票信息
const getInvoiceInfo = async () => {
  const res = await getDefaultFapiaoHeader({});
  invoiceInfo.value = res.data;
}
//获取接收方式
const getReceiveInfo = async () => {
  const res = await getDefaultDeliveryAddress({});
  receiveInfo.value = res.data;
}

</script>

<style scoped lang="scss">
.card-content {
  &>div {
    margin-bottom: 12px;
    display: flex;
    align-items: baseline;

    &>span {
      width: 100px;
      text-align: right;
      color: #999;
    }
  }

}

.card-line {
  height: 160px;
  margin-top: auto;
  margin-bottom: auto;
  margin-left: 24px;
  margin-right: 24px;
}
</style>

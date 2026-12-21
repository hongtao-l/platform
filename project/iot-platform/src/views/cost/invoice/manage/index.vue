<template>
  <hmContainer hide-title>
    <a-card variant="borderless" class="mb-16">
      <editHeader title="管理发票信息与接收方式" />
      <a-tabs v-model:active-key="activeTab" :items="tabItems">
        <template #contentRender="{ item }">
          <a-alert v-if="item.key === 'invoice'" type="info" show-icon :closable="false">
            <template #description>
              <div class="mb-4">
                1、<span class="color-#f07f30"
                  >发票抬头需与企业认证主体名称一致</span
                >
                ，请勿随意/频繁修改。频繁修改或影响您的出票时间。
              </div>
              <div class="flex items-baseline">
                2、
                若您确实需要变更发票抬头，可根据变更情况联系鹤梦云平台管理员进行
                <a-button type="link" class="p-0"><template #icon><EditOutlined /></template>认证主体变更</a-button>。
              </div>
            </template>
          </a-alert>
        </template>
      </a-tabs>
    </a-card>
    <a-card variant="borderless" v-if="activeTab === 'invoice'">
      <template #title>
        <div class="flex items-center">
          <h3 class="mb-0">发票抬头</h3>
          <a-button v-hasPermi="'cost:invoice:manage:edit'"
            type="link"
            class="ml-auto"
            @click="handleEdit"
          >
            <template #icon><EditOutlined /></template>
            修改发票抬头
          </a-button>
        </div>
      </template>
      <div class="invoice-descriptions">
        <div class="description-row">
          <div class="description-item">
            <span class="label">开具类型：</span>
            <span class="value">企业</span>
          </div>
          <div class="description-item">
            <span class="label">发票抬头：</span>
            <span class="value">{{ fapiao.title || "--" }}</span>
          </div>
          <div class="description-item">
            <span class="label">发票类型：</span>
            <span class="value">{{ formateType(fapiao.proofType) }}</span>
          </div>
        </div>
        <div class="description-row">
          <div class="description-item">
            <span class="label">纳税人识别号：</span>
            <span class="value">{{ fapiao.code || "--" }}</span>
          </div>
          <div class="description-item">
            <span class="label">开户银行名称：</span>
            <span class="value">{{ fapiao.bankTitle || "--" }}</span>
          </div>
          <div class="description-item">
            <span class="label">开户银行账号：</span>
            <span class="value">{{ fapiao.bankAccount || "--" }}</span>
          </div>
        </div>
        <div class="description-row">
          <div class="description-item">
            <span class="label">注册场所地址：</span>
            <span class="value">{{ fapiao.address || "--" }}</span>
          </div>
          <div class="description-item">
            <span class="label">注册固定电话：</span>
            <span class="value">{{ fapiao.phone || "--" }}</span>
          </div>
          <div class="description-item"></div>
        </div>
      </div>
    </a-card>
    <template v-if="activeTab === 'address'">
      <addressVue />
      <email />
    </template>
    <editForm
      v-model:show="showEdit"
      :fapiao="fapiao"
      @success="getFapiaoHeaderInfo"
    />
  </hmContainer>
</template>
<script setup>
import editHeader from "@/components/editHeader/index.vue";
import hmContainer from "@/layouts/hmContainer.vue";
import { EditOutlined } from "@antdv-next/icons";
import { ref } from "vue";
import {
  getDefaultFapiaoHeader,
} from "@/api/fund/index.js";
import editForm from "./edit.vue";
import addressVue from "./address.vue";
import email from "./email.vue";
const activeTab = ref("invoice");
const tabItems = [
  { key: "invoice", label: "发票抬头" },
  { key: "address", label: "接收方式" },
];
const showEdit = ref(false);
const fapiao = ref({
  address: "",
  bankAccount: "",
  bankTitle: "",
  code: "",
  phone: "",
  title: "",
  proofType: 0,
  id: 0,
});
//获取默认发票抬头
const getFapiaoHeaderInfo = () => {
  getDefaultFapiaoHeader().then((res) => {
    if (res.code == 0) {
      fapiao.value = res.data;
    }
  });
};
getFapiaoHeaderInfo();
function handleEdit() {
  showEdit.value = true;
}
function formateType(proofType) {
  if (proofType === 1) {
    return "增值税专用发票";
  } else if (proofType === 2) {
    return "增值税普通发票";
  }
  return "--";
}

</script>
<style scoped lang="scss">
.invoice-descriptions {
  .description-row {
    display: flex;
    margin-bottom: 16px;
    
    &:last-child {
      margin-bottom: 0;
    }
  }
  
  .description-item {
    flex: 1;
    display: flex;
    font-size: 14px;
    line-height: 1.5;
    
    .label {
      color: #606266;
      margin-right: 8px;
      white-space: nowrap;
      text-align: right;
      display: inline-block;
      width: 100px;
    }
    
    .value {
      color: #303133;
      word-break: break-all;
    }
  }
}
</style>

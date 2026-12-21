<template>
  <hmContainer>
    <div class="ad-whitelist-page">
      <a-alert type="info" :closable="false" show-icon class="mb-16"
        title="可按照产品级（产品ID）、用户级（UID）、设备级（License）添加去广告白名单。添加完成后，已添加产品下的所有设备、指定用户、指定 License 均将在 App 端不展示广告。" />
      <a-tabs v-model:active-key="activeTab" :items="tabItems" @change="onTabChange">
        <template #contentRender="{ item }">
          <template v-if="item.key === 'product'">
            <ProductWhitelist />
          </template>
          <template v-else-if="item.key === 'user'">
            <UserWhitelist />
          </template>
          <template v-else-if="item.key === 'device'">
            <DeviceWhitelist />
          </template>
        </template>
      </a-tabs>
    </div>
  </hmContainer>
</template>

<script setup>
import { ref } from "vue"
import hmContainer from "@/layouts/hmContainer.vue"
import ProductWhitelist from "./components/ProductWhitelist.vue"
import UserWhitelist from "./components/UserWhitelist.vue"
import DeviceWhitelist from "./components/DeviceWhitelist.vue"

const activeTab = ref("product")
const tabItems = [
  { key: "product", label: "产品级" },
  { key: "user", label: "用户级" },
  { key: "device", label: "设备级" },
]

function onTabChange() {}
</script>

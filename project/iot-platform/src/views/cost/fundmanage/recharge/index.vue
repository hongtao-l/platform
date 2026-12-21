<template>
  <div class="recharge-return">
    <a-result status="success" title="支付流程已结束"
      sub-title="窗口将自动关闭；如未关闭，请点击下方按钮，支付结果会在充值窗口自动确认">
      <template #extra>
        <a-button type="primary" @click="handleClose">关闭窗口</a-button>
      </template>
    </a-result>
  </div>
</template>

<script setup>
import { onMounted } from "vue";

function handleClose() {
  window.close();
}

onMounted(() => {
  // 该页面由支付弹窗通过 window.open 打开，可直接关闭；
  // 若用户是直接访问（非脚本打开），浏览器会忽略 close，展示兜底关闭按钮
  window.close();
});
</script>

<style scoped lang="scss">
.recharge-return {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #fff;
}
</style>

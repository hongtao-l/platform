<template>
  <div class="page-header mb-6">
    <div class="page-header__left">
      <a-button type="text" class="page-header__back" @click="closePage">
        <ArrowLeftOutlined />
      </a-button>
      <span class="page-header__title font-600 mr-3">{{ title }}</span>
      <slot v-if="!title" name="title"></slot>
    </div>
    <div class="page-header__extra">
      <slot name="extra"></slot>
    </div>
  </div>
</template>

<script setup>
import { useRouter } from 'vue-router';
import { ArrowLeftOutlined } from '@antdv-next/icons';
const router = useRouter();
// backFallback：无可回退历史（如通过 window.open 在新标签页直接打开）时的兜底跳转路径
const { title = "", backFallback = "" } = defineProps(["title", "backFallback"]);
const emit = defineEmits(["close"]);

function closePage() {
  // history.state.back 为 null 表示当前是本次会话的第一条路由记录，
  // 此时 router.back() 无记录可退、点击无反应，改为跳转到兜底路径
  if (window.history.state?.back != null) {
    router.back()
  } else if (backFallback) {
    router.replace(backFallback)
  }
  emit('close')
}
</script>

<style scoped>
.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 0;
}
.page-header__left {
  display: flex;
  align-items: center;
  font-size: 16px;
}
.page-header__back {
  margin-right: 12px;
  font-size: 16px;
}
.page-header__title {
  font-weight: 600;
}
.page-header__extra {
  display: flex;
  align-items: center;
}
</style>

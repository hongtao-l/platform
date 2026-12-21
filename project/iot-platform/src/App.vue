<script setup>
import { watch } from 'vue'
import { useAppStore, ensureHttps } from '@/stores/app'
import zhCN from 'antdv-next/locale/zh_CN'
import dayjs from 'dayjs'
import 'dayjs/locale/zh-cn'
dayjs.locale('zh-cn')

const appStore = useAppStore()

// antdv 全局主题配置：inline form 换行后无垂直间距，通过 Form 主题变量统一补齐
const themeConfig = {
  components: {
    Form: {
      inlineItemMarginBottom: 16,
    },
  },
}

// 动态设置浏览器标题（品牌禁用时回退默认）
watch([() => appStore.brand.browserTitle, () => appStore.brand.isEnabled], ([title, isEnabled]) => {
  document.title = (isEnabled && title) || '鹤梦云生态平台'
}, { immediate: true })

// 动态设置 favicon（品牌禁用时回退默认，自动升级 HTTP→HTTPS）
watch([() => appStore.brand.faviconUrl, () => appStore.brand.isEnabled], ([url, isEnabled]) => {
  let link = document.querySelector("link[rel='icon']")
  if (!link) {
    link = document.createElement('link')
    link.rel = 'icon'
    document.head.appendChild(link)
  }
  link.href = ensureHttps((isEnabled && url) || '/favicon.ico')
}, { immediate: true })

</script>

<template>
  <a-config-provider :theme="themeConfig" :locale="zhCN">
    <a-app>
      <RouterView />
    </a-app>
  </a-config-provider>
</template>

<style>
/* 广告管理抽屉遮罩：参考上架生态方案，轻量遮罩 */
.ad-light-modal .ant-drawer-mask {
  background-color: rgba(0, 0, 0, 0.2);
}
</style>

<script setup>
import { computed } from 'vue'
import { useClipboard } from '@vueuse/core'
import { App } from 'antdv-next'
import { CopyOutlined } from '@antdv-next/icons'

const { message } = App.useApp()

const props = defineProps({
  brandCode: { type: String, required: true },
  isEnabled: { type: Boolean, default: false }
})

const { copy } = useClipboard()

const brandLink = computed(() => {
  if (!props.brandCode) return ''
  return `${location.origin}/login?brand=${props.brandCode}`
})

async function onCopy() {
  if (!props.isEnabled || !props.brandCode) return
  try {
    await copy(brandLink.value)
    message.success('链接已复制到剪贴板')
  } catch {
    message.error('复制失败，请手动复制')
  }
}
</script>

<template>
  <div class="brand-link-card">
    <div class="link-header">
      <h3>品牌专属链接</h3>
      <p>将此链接分发给下级企业用户，他们登录时将看到您的专属品牌</p>
    </div>

    <div class="link-row">
      <!-- antdv-next 的 Input 使用 `value` prop（v-model:value），不是 `model-value`；
           写成 model-value 会被忽略 → 输入框空白，但复制仍能取到 computed 链接。 -->
      <a-input :value="brandLink" readonly class="link-input" />
      <a-button type="primary" @click="onCopy" :disabled="!isEnabled || !brandCode" size="large">
        <template #icon><CopyOutlined /></template>
        复制链接
      </a-button>
    </div>

    <div v-if="!isEnabled" class="link-warning">
      ⚠ 品牌未启用，链接暂不生效
    </div>
  </div>
</template>

<style scoped>
.brand-link-card {
  background: #fff;
  border: 1px solid #e5e7eb;
  border-radius: 12px;
  padding: 24px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.06);
}

.link-header {
  margin-bottom: 20px;

  h3 {
    font-size: 16px;
    font-weight: 600;
    margin: 0 0 6px 0;
    color: #1f2937;
  }

  p {
    font-size: 13px;
    color: #909399;
    margin: 0;
  }
}

.link-row {
  display: flex;
  gap: 12px;
  align-items: center;
}

.link-input {
  flex: 1;
}

.link-warning {
  margin-top: 12px;
  font-size: 13px;
  color: #e6a23c;
  display: flex;
  align-items: center;
  gap: 6px;
}
</style>

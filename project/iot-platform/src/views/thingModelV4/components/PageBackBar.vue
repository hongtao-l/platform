<template>
  <div class="v2-page-back-bar">
    <a-button class="back-btn" @click="handleBack">
      <template #icon>
        <ArrowLeftOutlined />
      </template>
      {{ backText }}
    </a-button>
    <span class="divider" />
    <span class="title">{{ title }}</span>
    <span v-if="subtitle" class="subtitle">{{ subtitle }}</span>
    <div class="flex-1" />
    <slot name="extra" />
  </div>
</template>

<script setup>
import { ArrowLeftOutlined } from '@antdv-next/icons'
import { useRouter } from 'vue-router'

const props = defineProps({
  title: { type: String, default: '' },
  subtitle: { type: String, default: '' },
  backText: { type: String, default: '返回' },
  backTo: { type: String, default: '' }
})
const emit = defineEmits(['back'])
const router = useRouter()

function handleBack() {
  emit('back')
  if (props.backTo) router.push(props.backTo)
}
</script>

<style scoped>
.v2-page-back-bar {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 12px;
}
.back-btn {
  height: 30px;
  border-radius: 6px;
  font-size: 12px;
}
.divider {
  width: 1px;
  height: 16px;
  background: #e2e8f0;
}
.title {
  font-size: 15px;
  font-weight: 700;
  color: #0f172a;
}
.subtitle {
  font-size: 12px;
  color: #64748b;
}
</style>

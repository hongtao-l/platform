<script setup>
const visible = defineModel({ type: Boolean, default: false })
defineProps({
  imageUrl: { type: String, default: '' },
})
</script>

<template>
  <a-modal v-model:open="visible" title="模板预览" :width="700" :mask="{ closable: true }" destroy-on-hidden>
    <div class="preview-wrapper">
      <img :src="imageUrl" alt="模板预览" class="preview-image" />
    </div>
  </a-modal>
</template>

<style scoped>
.preview-wrapper {
  display: flex;
  justify-content: center;
  padding: 12px;
}

.preview-image {
  max-width: 100%;
  border-radius: 8px;
}
</style>

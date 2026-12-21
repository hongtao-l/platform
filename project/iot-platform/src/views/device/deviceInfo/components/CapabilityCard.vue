<template>
  <a-card variant="borderless" class="cap-card">
    <template #title>
      <div class="card-header">
        <span class="card-title">{{ name }}</span>
        <slot name="tag">
          <template v-if="showTag">
            <a-tag v-if="item?.SupportFlag !== '1'" color="default">不支持</a-tag>
            <a-tag v-else :color="item?.OpenFlag === '1' ? 'success' : 'warning'">
              {{ item?.OpenFlag === '1' ? '已开启' : '未开启' }}
            </a-tag>
          </template>
        </slot>
      </div>
    </template>
    <slot />
  </a-card>
</template>

<script setup>
defineProps({
  name: { type: String, default: '' },
  item: { type: Object, default: null },
  showTag: { type: Boolean, default: true },
})
</script>

<style scoped>
.cap-card {
  height: 100%;
  background: #fff;
  border-radius: 10px;
  border: 1px solid #e8eaed;
  transition: all 0.25s cubic-bezier(.4,0,.2,1);
}
.cap-card:hover {
  transform: translateY(-3px);
  box-shadow: 0 6px 20px rgba(0,0,0,.06), 0 2px 8px rgba(0,0,0,.04);
  border-color: #d0d5dd;
}
.cap-card :deep(.ant-card-head) {
  padding: 10px 14px;
  background: #fafbfc;
  border-bottom: 1px solid #f0f1f3;
  border-radius: 10px 10px 0 0;
}
.cap-card :deep(.ant-card-body) {
  padding: 12px 14px;
  background: #fff;
  border-radius: 0 0 10px 10px;
  font-size: 13px;
  line-height: 1.5;
}
.card-header { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.card-title { font-size: 13px; font-weight: 600; color: #1a1a2e; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
</style>

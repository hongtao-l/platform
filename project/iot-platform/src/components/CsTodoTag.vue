<script setup>
defineProps({
  note: { type: String, default: '功能开发中' },
})
</script>

<template>
  <a-tooltip :title="note">
    <span class="cs-todo-tag">TODO</span>
  </a-tooltip>
</template>

<style scoped>
.cs-todo-tag {
  display: inline-flex;
  align-items: center;
  height: 16px;
  padding: 0 5px;
  margin-left: 6px;
  border: 1px solid #ffd591;
  border-radius: 4px;
  background: #fff7e6;
  color: #d46b08;
  font-size: 10px;
  font-weight: 700;
  line-height: 1;
  white-space: nowrap;
  vertical-align: middle;
  cursor: help;
}
</style>

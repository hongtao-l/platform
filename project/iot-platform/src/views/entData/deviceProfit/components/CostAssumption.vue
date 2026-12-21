<script setup>
import { ref } from 'vue'
import { App } from 'antdv-next'

const props = defineProps({
  dayPrice: { type: Number, default: 6.5 },
  rate: { type: Number, default: 7.3 },
  compact: { type: Boolean, default: false },
})

const emit = defineEmits(['update:dayPrice', 'update:rate'])
const { message } = App.useApp()

const editing = ref('')
const draft = ref(0)

function fmt(v) {
  return (Number(v) || 0).toFixed(2)
}

function start(type) {
  editing.value = type
  draft.value = type === 'day' ? props.dayPrice : props.rate
}

function cancel() {
  editing.value = ''
}

function save(type) {
  const n = Number(draft.value)
  if (!Number.isFinite(n) || n < 0) {
    message.warning('请输入不小于 0 的金额，最多两位小数')
    return
  }
  const value = Math.round(n * 100) / 100
  if (type === 'day') {
    emit('update:dayPrice', value)
  } else {
    emit('update:rate', value)
  }
  editing.value = ''
}
</script>

<template>
  <div :class="['cost-assumption', compact ? 'is-compact' : '']">
    <div class="cost-item">
      <template v-if="editing === 'day'">
        <a-input-number v-model:value="draft" :min="0" :precision="2" :step="0.01" size="small" class="cost-input" />
        <a-button type="link" size="small" class="cost-action" @click="save('day')">保存</a-button>
        <a-button type="link" size="small" class="cost-action" @click="cancel">取消</a-button>
      </template>
      <template v-else>
        <span class="cost-text">1天按<span class="cost-num">¥{{ fmt(dayPrice) }}</span>元折算</span>
        <a-button type="link" size="small" class="cost-action" @click="start('day')">修改</a-button>
      </template>
    </div>
    <div class="cost-item">
      <template v-if="editing === 'rate'">
        <a-input-number v-model:value="draft" :min="0" :precision="2" :step="0.01" size="small" class="cost-input" />
        <a-button type="link" size="small" class="cost-action" @click="save('rate')">保存</a-button>
        <a-button type="link" size="small" class="cost-action" @click="cancel">取消</a-button>
      </template>
      <template v-else>
        <span class="cost-text">$1.00按<span class="cost-num">¥{{ fmt(rate) }}</span>元折算</span>
        <a-button type="link" size="small" class="cost-action" @click="start('rate')">修改</a-button>
      </template>
    </div>
  </div>
</template>

<style scoped>
.cost-assumption {
  display: inline-flex;
  align-items: center;
  padding: 3px 6px;
  background: #f6f8fb;
  border: 1px solid #eef0f5;
  border-radius: 8px;
}
.cost-item {
  position: relative;
  display: flex;
  align-items: center;
  gap: 2px;
  padding: 0 8px;
  white-space: nowrap;
}
.cost-item + .cost-item::before {
  content: '';
  position: absolute;
  left: 0;
  top: 2px;
  bottom: 2px;
  width: 1px;
  background: #e6e9ef;
}
.cost-text {
  font-size: 12px;
  color: #6b7280;
}
.cost-num {
  margin: 0 2px;
  font-size: 12px;
  font-weight: 600;
  color: #1f2329;
  font-variant-numeric: tabular-nums;
}
.cost-action {
  height: 20px;
  padding: 0 2px;
  font-size: 12px;
}
.cost-input {
  width: 100px;
}

.cost-assumption.is-compact {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
  padding: 6px 8px;
}
.is-compact .cost-item {
  padding: 0;
}
.is-compact .cost-item + .cost-item::before {
  display: none;
}
</style>

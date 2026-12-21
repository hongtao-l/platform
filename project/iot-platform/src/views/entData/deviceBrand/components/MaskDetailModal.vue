<script setup>
import { ref, watch } from 'vue'
import { getMaskDetail } from '@/api/entData/deviceBrand.js'

const props = defineProps({
  open: { type: Boolean, default: false },
  companyId: { type: String, default: '' },
})
const emit = defineEmits(['update:open'])

const loading = ref(false)
const data = ref(null)
const expandedKeys = ref([])

// 收集全部节点 key（一级 + 二级）
// 交互细节 #14：**关闭再打开时树默认重新全展开** —— 故每次加载后重设 expandedKeys，
// 而不是用 default-expand-all（后者只在挂载时生效、重开不会重新展开）。
function collectKeys(nodes, out) {
  for (const n of nodes || []) {
    out.push(n.key)
    if (n.children?.length) collectKeys(n.children, out)
  }
  return out
}

async function load() {
  if (!props.companyId) return
  loading.value = true
  try {
    const res = await getMaskDetail({ companyId: props.companyId })
    if (res.code === 0) {
      data.value = res.data || null
      expandedKeys.value = collectKeys(data.value?.tree || [], [])
    }
  } catch { /* 拦截器已提示 */ } finally {
    loading.value = false
  }
}

function onOpen() {
  data.value = null
  expandedKeys.value = []
  load()
}
watch(() => props.open, (v) => {
  if (v) onOpen()
})

function close() {
  emit('update:open', false)
}
</script>

<template>
  <a-modal :open="open" title="屏蔽 App 明细" :width="600" :footer="null"
    @update:open="(v) => emit('update:open', v)">
    <div class="detail-head">
      指定企业：{{ data?.companyName || companyId }}（{{ companyId }}）<span class="gap">｜</span>屏蔽 App：{{
        data?.maskedAppCount || 0 }} 个
    </div>

    <a-spin :spinning="loading">
      <div class="tree-box">
        <a-empty v-if="!(data?.tree || []).length" description="暂无数据" />
        <!-- 只读：不可勾选、不可选中；树用 :tree-data 数组（禁子组件写法） -->
        <a-tree v-else v-model:expanded-keys="expandedKeys" :tree-data="data.tree" show-line
          :selectable="false" :checkable="false" />
      </div>
    </a-spin>

    <div class="detail-footer">
      <a-button @click="close">关闭</a-button>
    </div>
  </a-modal>
</template>

<style scoped>
.detail-head {
  font-size: 13px;
  color: #606266;
  margin-bottom: 10px;
}
.gap {
  color: #d9d9d9;
  margin: 0 6px;
}
.tree-box {
  max-height: 400px;
  overflow-y: auto;
  border: 1px solid #f0f0f0;
  border-radius: 6px;
  padding: 8px;
}
.detail-footer {
  display: flex;
  justify-content: flex-end;
  margin-top: 16px;
}
</style>

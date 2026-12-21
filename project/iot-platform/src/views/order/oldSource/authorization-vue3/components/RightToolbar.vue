<template>
  <div class="top-right-btn" :style="style">
    <a-space :size="8">
      <a-tooltip
        :title="showSearch ? '隐藏搜索' : '显示搜索'"
        v-if="search"
      >
        <a-button size="small" shape="circle" @click="toggleSearch()">
          <template #icon><SearchOutlined /></template>
        </a-button>
      </a-tooltip>
      <a-tooltip
        title="显隐列"
        v-if="columns"
      >
        <a-button size="small" shape="circle" @click="showColumn()">
          <template #icon><MenuOutlined /></template>
        </a-button>
      </a-tooltip>
    </a-space>

    <a-modal
      :title="title"
      v-model:open="open"
      :width="700"
      :mask="{ closable: false }"
    >
      <div class="transfer-wrap">
        <a-transfer
          v-model:target-keys="value"
          :data-source="transferData"
          :titles="['显示', '隐藏']"
          :render="(item) => item.title"
          :styles="{ section: { width: '260px' }, list: { height: '360px' } }"
          @change="dataChange"
        />
      </div>
    </a-modal>
  </div>
</template>

<script setup>
/**
 * RightToolbar 组件 - antd 版本
 * 右侧工具栏，支持搜索切换和列显示/隐藏配置
 */
import { ref, computed, watch } from 'vue';
import { SearchOutlined, MenuOutlined } from '@antdv-next/icons';

// 定义组件名称
defineOptions({
  name: 'RightToolbar'
});

// 定义 props
const props = defineProps({
  // 是否显示搜索
  showSearch: {
    type: Boolean,
    default: false,
  },
  // 显隐列数据
  columns: {
    type: Array,
    default: () => []
  },
  // 是否显示搜索按钮
  search: {
    type: Boolean,
    default: false,
  },
  // 右侧间距
  gutter: {
    type: Number,
    default: 10,
  },
});

// 定义 emits
const emit = defineEmits(['update:showSearch', 'queryTable']);

// 响应式数据
const value = ref([]);
const title = ref('显示/隐藏');
const open = ref(false);

// a-transfer dataSource 规范字段：key/title（默认渲染取 title）
const transferData = computed(() =>
  (props.columns || []).map((item) => ({ key: item.key, title: item.label }))
);

// 计算属性：样式
const style = computed(() => {
  const ret = {};
  if (props.gutter) {
    ret.marginRight = `${props.gutter / 2}px`;
  }
  return ret;
});

// 监听 columns 变化
watch(
  () => props.columns,
  (n) => {
    if (n && n.length > 0) {
      const list = [];
      n.forEach(item => {
        if (item.visible === false) {
          list.push(item.key);
        }
      });
      value.value = list;
    }
  },
  { deep: true, immediate: true }
);

// 搜索切换
const toggleSearch = () => {
  emit('update:showSearch', !props.showSearch);
};

// 刷新
const refresh = () => {
  emit('queryTable');
};

// 右侧列表元素变化
const dataChange = (data) => {
  if (props.columns && props.columns.length > 0) {
    props.columns.forEach(item => {
      item.visible = !data.includes(item.key);
    });
  }
};

// 打开显隐列dialog
const showColumn = () => {
  open.value = true;
};

// 暴露方法供父组件调用
defineExpose({
  toggleSearch,
  refresh,
  showColumn
});
</script>

<style scoped>
.transfer-wrap {
  display: flex;
  justify-content: center;
}
</style>

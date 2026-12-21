<template>
  <div :class="{ 'hidden': hidden }" class="pagination-container">
    <a-pagination
      :current="currentPage"
      :page-size="pageSize"
      :total="total"
      show-size-changer
      show-quick-jumper
      :show-total="(t) => `共 ${t} 条`"
      :page-size-options="pageSizes.map((n) => `${n}`)"
      @change="handleCurrentChange"
      @show-size-change="handleSizeChange"
      v-bind="$attrs"
    />
  </div>
</template>

<script setup>
/**
 * Pagination 组件 - antd 版本
 * 分页组件，支持自动滚动
 */
import { computed } from 'vue';
import { scrollTo } from '../utils/scroll-to';

// 定义组件名称
defineOptions({
  name: 'Pagination'
});

// 定义 props
const props = defineProps({
  // 总条目数
  total: {
    required: true,
    type: Number
  },
  // 当前页码
  page: {
    type: Number,
    default: 1
  },
  // 每页显示条目个数
  limit: {
    type: Number,
    default: 20
  },
  // 每页显示个数选择器的选项设置
  pageSizes: {
    type: Array,
    default() {
      return [10, 20, 30, 50];
    }
  },
  // 组件布局，子组件名用逗号分隔（antd 不支持，保留 prop 兼容）
  layout: {
    type: String,
    default: 'total, sizes, prev, pager, next, jumper'
  },
  // 是否隐藏
  hidden: {
    type: Boolean,
    default: false
  }
});

// 定义 emits
const emit = defineEmits(['update:page', 'update:limit', 'pagination']);

// 计算属性：当前页码
const currentPage = computed({
  get() {
    return props.page;
  },
  set(val) {
    emit('update:page', val);
  }
});

// 计算属性：每页显示条目个数
const pageSize = computed({
  get() {
    return props.limit;
  },
  set(val) {
    emit('update:limit', val);
  }
});

// 每页条数改变
const handleSizeChange = (current, size) => {
  emit('update:limit', size);
  if (currentPage.value * size > props.total) {
    currentPage.value = 1;
    emit('update:page', 1);
  }
  emit('pagination', { page: currentPage.value, limit: size });
  scrollTo(0, 800);
};

// 当前页改变
const handleCurrentChange = (page, pageSize) => {
  currentPage.value = page;
  emit('update:page', page);
  emit('pagination', { page, limit: pageSize });
  scrollTo(0, 800);
};
</script>

<style scoped>
.pagination-container {
  background: #fff;
  padding: 32px 16px;
  display: flex;
  justify-content: flex-end;
}

.pagination-container.hidden {
  display: none;
}
</style>

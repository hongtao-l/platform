<script setup>
/**
 * 分销分润入口按钮
 *
 * 取代原有的 AllDeviceShare.vue / SpecifyDeviceShare.vue / RelationDeviceShare.vue 三个组件。
 * 统一为一个按钮 + AddDeviceShareModal。
 */
import { ref } from 'vue'
import { PlusOutlined } from '@antdv-next/icons'
import AddDeviceShareModal from '@/views/share/app/components/AddDeviceShareModal.vue'

const props = defineProps({
  batchId: { type: [String, Number], default: '' },
  batchIds: { type: Array, default: () => [] },
  /** 当前可分配设备数（0 时禁用按钮） */
  availableDeviceCount: { type: Number, default: 0 },
  /** 是否禁用（设备数=0） */
  disabled: { type: Boolean, default: false },
  /** 父组件请求进行中（防连点：由父组件在 await 期间置位） */
  loading: { type: Boolean, default: false },
  /** 是否显示"按分销关系"选项（创建分润第二步场景） */
  showDistributionType: { type: Boolean, default: false },
  /** 平台代企业操作：指定查询哪家企业的关联企业 */
  companyId: { type: String, default: '' },
})

const emit = defineEmits(['submit'])

const modalVisible = ref(false)

function handleSubmit(data) {
  // 防连点重入守卫
  if (props.loading) return
  emit('submit', data)
  modalVisible.value = false
}
</script>

<template>
  <div>
    <a-button
      type="primary"
      :disabled="disabled || loading"
      :loading="loading"
      @click="modalVisible = true"
    >
      <template #icon><PlusOutlined /></template>添加分销分润
    </a-button>
    <span v-if="disabled" class="ml-8 color-#f56c6c text-12">
      当前无可分配设备
    </span>

    <AddDeviceShareModal
      v-model:open="modalVisible"
      :available-device-count="availableDeviceCount"
      :batch-id="batchId"
      :show-distribution-type="showDistributionType"
      :company-id="companyId"
      :loading="loading"
      @submit="handleSubmit"
    />
  </div>
</template>

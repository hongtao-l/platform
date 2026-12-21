<template>
  <a-drawer v-model:open="drawerVisible" :title="isEdit ? '编辑广告位' : '新建广告位'" :size="500" destroy-on-hidden :mask="{ closable: false }">
    <a-form ref="formRef" :model="form" :label-col="{ flex: '100px' }" class="ad-slot-form">
      <a-form-item label="广告位名称" required>
        <a-input v-model:value="form.slotName" placeholder="请输入广告位名称" :maxlength="30" />
      </a-form-item>
      <a-form-item v-if="!isEdit" label="广告位ID" required>
        <a-input v-model:value="form.slotId" placeholder="全局唯一标识" />
      </a-form-item>
      <a-form-item v-else label="广告位ID">
        <span class="readonly-text">{{ form.slotId }}</span>
      </a-form-item>
      <a-form-item label="广告类型" required>
        <a-select v-model:value="form.slotType" style="width: 100%" :options="slotTypeOptions" />
      </a-form-item>
    </a-form>
    <template #footer>
      <a-space>
        <a-button @click="drawerVisible = false">取消</a-button>
        <a-button type="primary" :loading="submitLoading" @click="handleSubmit">保存</a-button>
      </a-space>
    </template>
  </a-drawer>
</template>

<script setup>
import { ref, reactive, computed } from "vue"
import { App } from "antdv-next"
import { createAdSlot, updateAdSlot } from "@/api/ad/slot.js"

const emit = defineEmits(["success"])

const { message } = App.useApp()

const slotTypeMap = { 1: "开屏", 2: "冷启插屏", 3: "Banner", 4: "原生", 5: "激励视频", 6: "热启插屏" }
const slotTypeOptions = computed(() =>
  Object.keys(slotTypeMap).map(k => ({ label: slotTypeMap[k], value: Number(k) }))
)

const drawerVisible = ref(false)
const submitLoading = ref(false)
const editId = ref(null)
const isEdit = computed(() => !!editId.value)
const form = reactive({ slotName: "", slotId: "", slotType: 1 })

function open(row) {
  editId.value = row?.id || null
  form.slotName = row?.slotName || ""
  form.slotId = row?.slotId || ""
  form.slotType = row?.slotType || 1
  drawerVisible.value = true
}

async function handleSubmit() {
  if (!form.slotName) { message.warning("请输入广告位名称"); return }
  if (!isEdit.value && !form.slotId) { message.warning("请输入广告位ID"); return }
  if (!form.slotType) { message.warning("请选择广告类型"); return }

  submitLoading.value = true
  try {
    let res
    if (isEdit.value) {
      res = await updateAdSlot({ id: editId.value, slotName: form.slotName, slotType: form.slotType })
    } else {
      res = await createAdSlot({ slotName: form.slotName, slotId: form.slotId, slotType: form.slotType })
    }
    if (res.code !== 0 && res.code !== 200) return
    message.success(isEdit.value ? "更新成功" : "创建成功")
    drawerVisible.value = false
    emit("success")
  } catch (e) { /* 拦截器已弹错误 */ } finally { submitLoading.value = false }
}

defineExpose({ open })
</script>

<style scoped>
.readonly-text { color: #909399; font-size: 14px; }
</style>

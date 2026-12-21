<template>
  <a-drawer v-model:open="drawerVisible" :title="isEdit ? '编辑广告源' : '新建广告源'" :size="520" destroy-on-hidden :mask="{ closable: false }">
    <a-form ref="formRef" :model="form" :label-col="{ flex: '100px' }" class="ad-source-form">
      <a-form-item label="广告标题" required>
        <a-input v-model:value="form.adTitle" placeholder="请输入广告标题" :maxlength="30" />
      </a-form-item>
      <a-form-item label="广告平台" required>
        <a-select v-model:value="form.adPlatform" style="width: 100%" :options="platformOptions" />
      </a-form-item>
      <a-form-item label="广告源ID" required>
        <a-input v-model:value="form.sourceId" placeholder="请输入广告源ID" />
      </a-form-item>
      <a-form-item label="关联App" required>
        <div class="app-scope-wrap">
          <AppCascadeSelect ref="cascadeRef" :options="appGroupOptions" :model-value="form.appGroups" :platform-type="platformType" @update:model-value="form.appGroups = $event" @update:platform-type="onPlatformTypeChange" />
          <a-alert type="info" show-icon class="mt-8" :closable="false"
            title="该广告源仅在勾选的App上生效；保存后固定，新增App不自动加入" />
        </div>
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
import { createAdSource, updateAdSource, getAdSourceAppGroupOptions } from "@/api/ad/source.js"
import AppCascadeSelect from "@/views/ad/strategy/global/components/AppCascadeSelect.vue"

const emit = defineEmits(["success"])

const { message } = App.useApp()

const drawerVisible = ref(false)
const submitLoading = ref(false)
const editId = ref(null)
const slotId = ref(null)
const isEdit = computed(() => !!editId.value)
const form = reactive({ adTitle: "", adPlatform: "fengchuan", sourceId: "", appGroups: [] })

const platformOptions = [
  { label: "fengchuan", value: "fengchuan" },
  { label: "AdMob", value: "AdMob" },
  { label: "applovin", value: "applovin" },
  { label: "taku", value: "taku" },
  { label: "Topon", value: "Topon" },
]

const appGroupOptions = ref([])
const cascadeRef = ref(null)
const platformType = ref(null)

async function onPlatformTypeChange(val) {
  platformType.value = val
  // 切换平台类型后清空已选 App（不同平台类型的 appid 不可混选）
  form.appGroups = []
  await loadAppOptions()
}

async function loadAppOptions() {
  try {
    const params = {}
    if (platformType.value) params.platformType = platformType.value
    const res = await getAdSourceAppGroupOptions(params)
    appGroupOptions.value = res?.data || []
  } catch {
    appGroupOptions.value = []
  }
}

async function open(slot, row) {
  slotId.value = slot?.id || null
  editId.value = row?.id || null
  form.adTitle = row?.adTitle || ""
  form.adPlatform = row?.adPlatform || "fengchuan"
  form.sourceId = row?.sourceId || ""
  form.appGroups = row?.appGroups || []
  platformType.value = null

  // 加载应用选择器（先加载全部，用于编辑时从已选 app 反推平台类型）
  await loadAppOptions()

  if (row?.id) {
    // 编辑：从已选 appIds 反推平台类型并回填，否则 AppCascadeSelect 因 platformType 为空不渲染树
    const firstAppId = (form.appGroups[0]?.appIds || [])[0]
    if (firstAppId) {
      const opt = (appGroupOptions.value || []).find(o => o.platforms?.some(p => p.appId === firstAppId))
      const plat = opt?.platforms?.find(p => p.appId === firstAppId)
      platformType.value = plat?.platformType ?? null
      if (platformType.value) await loadAppOptions()
    }
  } else {
    // 新建时默认全选全部应用
    form.appGroups = (appGroupOptions.value || []).map(o => ({
      appCode: o.appCode,
      appName: o.appName,
      appIds: (o.platforms || []).map(p => p.appId),
    }))
  }

  drawerVisible.value = true
}

async function handleSubmit() {
  if (!form.adTitle) { message.warning("请输入广告标题"); return }
  if (!form.adPlatform) { message.warning("请选择广告平台"); return }
  if (!form.sourceId) { message.warning("请输入广告源ID"); return }
  if (!form.appGroups || form.appGroups.length === 0) { message.warning("请至少选择一个App"); return }

  submitLoading.value = true
  try {
    let res
    if (isEdit.value) {
      res = await updateAdSource({ id: editId.value, adTitle: form.adTitle, adPlatform: form.adPlatform, sourceId: form.sourceId, appGroups: form.appGroups })
    } else {
      res = await createAdSource({ slotId: slotId.value, adTitle: form.adTitle, adPlatform: form.adPlatform, sourceId: form.sourceId, appGroups: form.appGroups })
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
.app-scope-wrap { width: 100%; }
.mt-8 { margin-top: 8px; }
</style>

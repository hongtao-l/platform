<script setup>
import { ref, computed, watch } from 'vue'
import { App } from 'antdv-next'
import companySelect from '@/components/select/companySelect.vue'
import { listMaskCandidateApps, saveMaskConfig } from '@/api/entData/deviceBrand.js'

const props = defineProps({
  open: { type: Boolean, default: false },
  // 编辑态传入列表行：{ companyId, companyName }；新增态为 null
  record: { type: Object, default: null },
})
const emit = defineEmits(['update:open', 'saved'])

const { message } = App.useApp()

const companyId = ref(undefined)
const companyName = ref('')
const checkedIds = ref([]) // 选中的 appid（= 要屏蔽的 App-系统-区域）
const candidates = ref([])
const loading = ref(false)
const saving = ref(false)

const isEdit = computed(() => !!props.record)
const title = computed(() => (isEdit.value ? '编辑屏蔽配置' : '添加屏蔽配置'))

// a-select 多选统一用 :options（项目规范禁子组件写法）
// 文案：`App名称-系统-区域（AppID）· 企业名称`；
// 「已屏蔽但无数据/元数据失效」的补全项没有归属企业 → 只展示其占位名，避免出现 `（ID）· -` 的重复尾巴
const appOptions = computed(() =>
  candidates.value.map((c) => ({
    value: c.appId,
    label: c.companyId
      ? `${c.versionName}（${c.appId}）· ${c.companyName || c.companyId}`
      : c.versionName,
  })),
)

async function loadCandidates() {
  if (!companyId.value) {
    candidates.value = []
    return
  }
  loading.value = true
  try {
    const res = await listMaskCandidateApps({ companyId: companyId.value })
    if (res.code === 0) candidates.value = res.data?.list || []
  } catch { /* 拦截器已提示 */ } finally {
    loading.value = false
  }
}

// 切换指定企业：候选随企业变化，故**清空已选**并重拉
function handleCompanyChange(company) {
  companyName.value = company?.name || ''
  checkedIds.value = []
  loadCandidates()
}

async function onOpen() {
  companyId.value = props.record?.companyId || undefined
  companyName.value = props.record?.companyName || ''
  checkedIds.value = []
  candidates.value = []

  if (companyId.value) {
    await loadCandidates()
    // 编辑态回填：候选里 masked=true 的即当前已屏蔽的（候选基于未过滤数据，故一定会返回）
    checkedIds.value = candidates.value.filter((c) => c.masked).map((c) => c.appId)
  }
}
watch(() => props.open, (v) => {
  if (v) onOpen()
})

async function handleOk() {
  if (!companyId.value) {
    message.warning('请选择指定企业')
    return
  }
  if (!checkedIds.value.length) {
    message.warning('请选择要屏蔽的 App-系统-区域')
    return
  }

  saving.value = true
  try {
    // isEdit 决定后端语义：编辑态 = **整体覆盖**（可借此取消个别 App）；
    // 新增态 = 与已有配置**合并去重**
    const res = await saveMaskConfig({ companyId: companyId.value, appIds: checkedIds.value, isEdit: isEdit.value })
    if (res.code === 0) {
      if (res.data?.merged) {
        message.info(`「${companyName.value || props.record?.companyName || ''}」已存在屏蔽配置，已合并本次选择的 App`)
      } else {
        message.success(isEdit.value ? '屏蔽配置已更新' : '屏蔽配置已添加')
      }
      emit('saved')
      emit('update:open', false)
    }
  } catch { /* 拦截器已提示 */ } finally {
    saving.value = false
  }
}

function close() {
  emit('update:open', false)
}
</script>

<template>
  <a-modal :open="open" :title="title" :width="640" :footer="null"
    @update:open="(v) => emit('update:open', v)">
    <div class="mask-form">
      <div class="form-item">
        <div class="form-label"><span class="required">*</span>指定企业</div>
        <companySelect v-model="companyId" placeholder="请选择指定企业（一级企业）"
          :style="{ width: '100%' }" @change="handleCompanyChange" />
      </div>

      <div class="form-item">
        <div class="form-label"><span class="required">*</span>屏蔽 App</div>
        <div class="field-hint">屏蔽粒度为 App-系统-区域；同一 App 的不同系统-区域需分别选择</div>
        <a-spin :spinning="loading">
          <a-select v-model:value="checkedIds" mode="multiple" :options="appOptions" allow-clear show-search
            :option-filter-prop="'label'" :disabled="!companyId"
            :placeholder="companyId ? '请选择要屏蔽的 App-系统-区域' : '请先选择指定企业'"
            :style="{ width: '100%' }" />
        </a-spin>
      </div>

      <a-alert type="warning" show-icon
        message="屏蔽后，该企业在《设备品牌统计》中对应 App-系统-区域的绑定数据不再计入统计（不影响其他企业）。" />
    </div>

    <div class="form-footer">
      <a-button class="mr-8" @click="close">取消</a-button>
      <a-button type="primary" :loading="saving" :disabled="!companyId || !checkedIds.length" @click="handleOk">
        保存
      </a-button>
    </div>
  </a-modal>
</template>

<style scoped>
.mask-form {
  max-height: 52vh;
  overflow-y: auto;
  padding-right: 4px;
}
.form-item {
  margin-bottom: 16px;
}
.form-label {
  font-size: 13px;
  color: #303133;
  margin-bottom: 6px;
}
.required {
  color: #ff4d4f;
  margin-right: 4px;
}
.field-hint {
  font-size: 12px;
  color: #909399;
  margin-bottom: 6px;
}
.form-footer {
  display: flex;
  justify-content: flex-end;
  margin-top: 16px;
}
.mr-8 {
  margin-right: 8px;
}
</style>

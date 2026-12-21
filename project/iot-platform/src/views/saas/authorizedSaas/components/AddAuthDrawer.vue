<script setup>
import { ref, reactive, watch, computed } from 'vue'
import { App } from 'antdv-next'
import { SearchOutlined, CheckOutlined, CloseOutlined } from '@antdv-next/icons'
import { applyAuthorization } from '@/api/saas/authorizedSaas.js'
import { getSaasBrief } from '@/api/saas/selfSaas.js'
import { useAppStore } from '@/stores/app.js'
import ProductSelect from '@/components/select/productSelect.vue'
import CooperativeCompanySelect from '@/components/select/cooperativeCompanySelect.vue'
import CompanySelect from '@/components/select/companySelect.vue'

const { message } = App.useApp()

const appStore = useAppStore()
const isPlatform = computed(() => appStore.isPlatform)

const open = defineModel('open', { type: Boolean, default: false })

const emit = defineEmits(['success'])

const submitting = ref(false)
const formRef = ref(null)

const form = reactive({
  productId: '',
  productCompanyId: '',  // 平台角色：产品所属企业
  saasCompanyId: '',     // SaaS所属企业（合作企业）
  saasId: ''
})

// SaaS 查询结果
const saasQueryLoading = ref(false)
const saasInfo = ref(null)
const saasQueryError = ref('')

// 产品企业与 SaaS 企业冲突校验
const sameCompanyConflict = computed(() => {
  return isPlatform.value && saasInfo.value && form.productCompanyId && saasInfo.value.companyId === form.productCompanyId
})

function resetForm() {
  form.productId = ''
  form.productCompanyId = ''
  form.saasCompanyId = ''
  form.saasId = ''
  saasInfo.value = null
  saasQueryError.value = ''
  formRef.value?.clearValidate()
}

watch(() => open.value, (val) => {
  if (val) resetForm()
})

// 平台角色切换产品企业时，清空产品并重置 SaaS 校验
watch(() => form.productCompanyId, () => {
  form.productId = ''
  saasInfo.value = null
  saasQueryError.value = ''
})

async function querySaas() {
  saasInfo.value = null
  saasQueryError.value = ''
  if (!form.saasId.trim()) {
    message.warning('请先输入SaaS ID')
    return
  }
  saasQueryLoading.value = true
  try {
    const res = await getSaasBrief({ saasId: form.saasId.trim() })
    if (res.code === 0 && res.data) {
      // 校验 SaaS 所属企业与选择的合作企业是否一致
      if (form.saasCompanyId && res.data.companyId !== form.saasCompanyId) {
        saasQueryError.value = `该SaaS属于「${res.data.companyName}」，与所选合作企业不一致`
        saasInfo.value = null
        return
      }
      // 平台角色校验：SaaS企业不能与产品企业相同
      if (isPlatform.value && form.productCompanyId && res.data.companyId === form.productCompanyId) {
        saasQueryError.value = `该SaaS属于「${res.data.companyName}」，不能与产品企业相同`
        saasInfo.value = null
        return
      }
      // 自动回填合作企业
      if (!form.saasCompanyId && res.data.companyId) {
        form.saasCompanyId = res.data.companyId
      }
      saasInfo.value = res.data
    } else {
      saasQueryError.value = res.message || 'SaaS不存在或未生效'
    }
  } catch {
    saasQueryError.value = '查询SaaS失败'
  } finally {
    saasQueryLoading.value = false
  }
}

async function handleSubmit() {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return
  if (!saasInfo.value) {
    message.warning('请先查询并确认SaaS ID')
    return
  }
  if (isPlatform.value && !form.productCompanyId) {
    message.warning('请选择产品所属企业')
    return
  }
  if (sameCompanyConflict.value) {
    message.warning('产品企业与SaaS企业不能相同')
    return
  }

  submitting.value = true
  try {
    const params = {
      productId: form.productId,
      saasId: form.saasId
    }
    if (isPlatform.value) {
      params.companyId = form.productCompanyId
    }
    const res = await applyAuthorization(params)
    if (res.code === 0) {
      message.success(isPlatform.value ? '授权已通过' : '授权申请已提交，等待 SaaS 方审核')
      emit('success')
      open.value = false
    }
  } catch {
    message.error('网络错误')
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <a-drawer v-model:open="open" title="添加授权" :size="520" :mask="{ closable: false }">
    <a-form ref="formRef" :model="form" :label-col="{ flex: '100px' }">
      <!-- 平台角色：选择产品企业 -->
      <a-form-item v-if="isPlatform" label="产品企业" name="productCompanyId" required>
        <CompanySelect
          v-model:value="form.productCompanyId"
          :disabled-id-list="form.saasCompanyId ? [form.saasCompanyId] : []"
          placeholder="请选择产品所属企业"
          @change="form.productId = ''"
        />
      </a-form-item>

      <a-form-item label="产品" name="productId" required>
        <ProductSelect
          v-model:value="form.productId"
          :company-id="isPlatform ? form.productCompanyId : ''"
          :disabled="isPlatform && !form.productCompanyId"
        />
      </a-form-item>

      <a-form-item label="合作企业" name="saasCompanyId" required>
        <CompanySelect
          v-if="isPlatform"
          v-model:value="form.saasCompanyId"
          :disabled-id-list="form.productCompanyId ? [form.productCompanyId] : []"
          placeholder="请选择SaaS所属企业"
        />
        <CooperativeCompanySelect
          v-else
          v-model="form.saasCompanyId"
          placeholder="请选择SaaS所属企业"
        />
      </a-form-item>

      <a-form-item label="SaaS ID" name="saasId" required>
        <div class="saas-query-row">
          <a-input
            v-model:value="form.saasId"
            placeholder="请输入目标 SaaS ID"
            class="saas-input"
            @press-enter="querySaas"
          />
          <a-button type="primary" :loading="saasQueryLoading" @click="querySaas">
            <template #icon><SearchOutlined /></template>
            查询
          </a-button>
        </div>
        <div v-if="saasInfo" class="saas-result success">
          <a-tag color="success">{{ saasInfo.appName }}</a-tag>
          <span class="saas-company">{{ saasInfo.companyName }}</span>
        </div>
        <div v-else-if="saasQueryError" class="saas-result error">
          {{ saasQueryError }}
        </div>
      </a-form-item>
    </a-form>

    <a-alert
      type="info"
      show-icon
      :closable="false"
      :title="isPlatform ? '平台添加授权将直接通过，无需 SaaS 方确认' : '提交后 SaaS 方将审核该授权申请，通过后即可使用该产品'"
    />

    <template #footer>
      <a-button @click="open = false"><template #icon><CloseOutlined /></template>取消</a-button>
      <a-button type="primary" :loading="submitting" :disabled="!saasInfo || sameCompanyConflict" @click="handleSubmit">
        <template #icon><CheckOutlined /></template>确认授权
      </a-button>
    </template>
  </a-drawer>
</template>

<style scoped>
.saas-query-row {
  display: flex;
  gap: 8px;
  width: 100%;
}
.saas-input {
  flex: 1;
}
.saas-result {
  margin-top: 8px;
  font-size: 13px;
  display: flex;
  align-items: center;
  gap: 8px;
}
.saas-result.success {
  color: #67c23a;
}
.saas-result.error {
  color: #f56c6c;
}
.saas-company {
  color: #909399;
  font-size: 12px;
}
</style>

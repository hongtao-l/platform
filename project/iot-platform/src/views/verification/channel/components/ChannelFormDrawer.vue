<template>
  <a-drawer
    v-model:open="visible"
    :size="600"
    :mask-closable="false"
    :closable="false"
    :keyboard="false"
    destroy-on-hidden
  >
    <template #title>
      <span class="text-16 font-600">{{ isEdit ? '编辑通道' : '新增通道' }}</span>
    </template>
    <template #extra>
      <a-button type="text" size="small" @click="handleCancel">
        <template #icon><CloseOutlined /></template>
      </a-button>
    </template>

    <a-form ref="formRef" :model="form" :rules="rules" layout="vertical" class="channel-form">
      <span class="section-label">基础信息</span>

      <!-- 所属企业（平台管理员在「企业通道」Tab 下新增时需要） -->
      <a-form-item v-if="!isEdit && scope === 'platform' && isEnterpriseScope" label="所属企业" name="companyId">
        <a-select
          v-model:value="form.companyId"
          placeholder="请选择所属企业"
          :options="companyOptions"
          style="width: 100%"
        />
      </a-form-item>

      <a-form-item label="通道类型" name="type">
        <a-select
          v-model:value="form.type"
          placeholder="请选择通道类型"
          :options="typeOptions"
          :disabled="isEdit"
          style="width: 100%"
          @change="handleTypeChange"
        />
        <div class="field-hint">编辑时不可修改通道类型</div>
      </a-form-item>

      <a-form-item label="供应商" name="provider">
        <a-select
          v-model:value="form.provider"
          :placeholder="form.type ? '请选择供应商' : '请先选择通道类型'"
          :options="providerOptions"
          :disabled="!form.type"
          style="width: 100%"
          @change="handleProviderChange"
        />
      </a-form-item>

      <a-form-item label="通道名称" name="name">
        <a-input
          v-model:value="form.name"
          placeholder="请输入通道名称，如：平台短信-阿里云"
          :maxlength="50"
          show-count
          allow-clear
        />
      </a-form-item>

      <a-form-item label="区域标签" name="region">
        <a-segmented v-model:value="form.region" :options="regionOptions" />
        <div class="field-hint">用于发送{{ regionScopeText }}用户验证码，请按供应商支持区域选择，避免配错</div>
      </a-form-item>

      <a-form-item label="供应商模板编号" name="templateId">
        <a-input
          v-model:value="form.templateId"
          placeholder="供应商侧已审核通过的模板 ID / 模板名称"
          :maxlength="80"
          allow-clear
        />
        <div class="field-hint">供应商侧已审核通过的模板 ID / 模板名称</div>
      </a-form-item>

      <span class="section-label">
        <LockOutlined class="mr-4" />凭证配置
      </span>
      <template v-if="credentialFields.length">
        <a-form-item
          v-for="field in credentialFields"
          :key="`cred-${field.key}`"
          :label="field.label"
        >
          <a-input-password
            v-if="field.secret"
            v-model:value="form.credentials[field.key]"
            :placeholder="isEdit ? '不修改请留空' : field.placeholder"
            allow-clear
          />
          <a-input
            v-else
            v-model:value="form.credentials[field.key]"
            :placeholder="isEdit ? '不修改请留空' : field.placeholder"
            allow-clear
          />
        </a-form-item>
      </template>
      <div v-else class="section-empty">选择供应商后展示对应凭证字段</div>
      <div class="field-hint mb-16">凭证将加密存储，仅用于发送验证码；编辑时不回显明文，不修改请留空</div>

      <span class="section-label">其他</span>
      <a-form-item label="状态">
        <div class="flex items-center gap-8">
          <a-switch :checked="form.status === 1" @change="(v) => (form.status = v ? 1 : 0)" />
          <span class="text-13">{{ form.status === 1 ? '启用' : '停用' }}</span>
        </div>
      </a-form-item>

      <a-form-item label="备注" name="remark">
        <a-textarea
          v-model:value="form.remark"
          placeholder="备注信息（选填）"
          :rows="3"
          :maxlength="200"
          show-count
        />
      </a-form-item>
    </a-form>

    <template #footer>
      <div class="flex justify-end gap-8">
        <a-button @click="handleCancel">取消</a-button>
        <a-button type="primary" :loading="saving" @click="handleSave">保存</a-button>
      </div>
    </template>
  </a-drawer>
</template>

<script setup>
import { ref, reactive, computed, watch, nextTick } from 'vue'
import { App } from 'antdv-next'
import { CloseOutlined, LockOutlined } from '@antdv-next/icons'
import { createChannel, updateChannel } from '@/api/verification.js'
import {
  CHANNEL_TYPES, REGIONS, PROVIDER_CONFIG,
  getProviderList, getProviderConfig,
} from '../../constants.js'

const props = defineProps({
  editData: { type: Object, default: null },
  scope: { type: String, default: 'platform' }, // platform | enterprise
  isEnterpriseScope: { type: Boolean, default: false },
})
const emit = defineEmits(['success'])
const visible = defineModel({ type: Boolean, default: false })
const { message, modal } = App.useApp()

const formRef = ref(null)
const saving = ref(false)

const companyOptions = [
    { label: '示例智能科技有限公司', value: '1001' },
    { label: '另一家企业有限公司', value: '2002' },
]

const isEdit = computed(() => !!props.editData?.id)
const typeOptions = CHANNEL_TYPES.map(t => ({ label: t.label, value: t.value }))
const regionOptions = REGIONS.map(r => ({ label: r.label, value: r.value }))
const regionScopeText = computed(() => ({ domestic: '国内', overseas: '海外', global: '全球' }[form.region] || '国内/海外'))

const form = reactive({
    companyId: undefined,
    type: undefined,
    provider: undefined,
    name: '',
    region: undefined,
    templateId: '',
    credentials: {},
    status: 0,
    remark: '',
})

const providerOptions = computed(() =>
    getProviderList(form.type).map(p => ({ label: p.label, value: p.value }))
)
const credentialFields = computed(() => {
    if (!form.type || !form.provider) return []
    return getProviderConfig(form.type, form.provider)?.credentialFields || []
})

const rules = {
    type: [{ required: true, message: '请选择通道类型', trigger: 'change' }],
    provider: [{ required: true, message: '请选择供应商', trigger: 'change' }],
    name: [{ required: true, message: '请输入通道名称', trigger: 'blur' }],
    region: [{ required: true, message: '请选择区域标签', trigger: 'change' }],
    templateId: [{ required: true, message: '请输入供应商模板编号', trigger: 'blur' }],
    companyId: [{ required: true, message: '请选择所属企业', trigger: 'change' }],
}

const resetForm = () => {
    Object.assign(form, {
        companyId: undefined,
        type: 'email',
        provider: undefined,
        name: '',
        region: undefined,
        templateId: '',
        credentials: {},
        status: 0,
        remark: '',
    })
}

const fillForm = (row) => {
    Object.assign(form, {
        companyId: row.companyId && row.companyId !== '0' ? String(row.companyId) : undefined,
        type: row.type,
        provider: row.provider,
        name: row.name || '',
        region: row.region,
        templateId: row.templateId || '',
        credentials: {},
        status: Number(row.status) === 1 ? 1 : 0,
        remark: row.remark || '',
    })
}

const initSnapshot = ref('')

const snapshot = () => JSON.stringify({
    ...form,
    credentials: Object.fromEntries(Object.entries(form.credentials).map(([k, v]) => [k, v ? '***' : ''])),
})
const isDirty = () => snapshot() !== initSnapshot.value

watch(visible, (val) => {
    if (!val) return
    if (props.editData) fillForm(props.editData)
    else resetForm()
    nextTick(() => {
        formRef.value?.clearValidate?.()
        initSnapshot.value = snapshot()
    })
})

const handleTypeChange = () => {
    form.provider = undefined
    form.credentials = {}
}

const handleProviderChange = () => {
    form.credentials = {}
}

const handleCancel = () => {
    if (!isDirty()) {
        visible.value = false
        return
    }
    modal.confirm({
        title: '放弃编辑？',
        content: '当前有未保存的修改，关闭后将丢失。',
        okText: '放弃',
        cancelText: '继续编辑',
        onOk: () => { visible.value = false },
    })
}

const handleSave = async () => {
    try {
        await formRef.value?.validate()
    } catch {
        return
    }
    // 手动补充校验：凭证新增必填
    if (!isEdit.value) {
        const missingCred = credentialFields.value.find(f => !form.credentials[f.key])
        if (missingCred) {
            message.error(`请输入${missingCred.label}`)
            return
        }
    }
    const payload = {
        scope: props.scope === 'enterprise' ? 'enterprise' : 'platform',
        companyId: form.companyId || (props.scope === 'enterprise' ? undefined : '0'),
        type: form.type,
        provider: form.provider,
        name: form.name.trim(),
        region: form.region,
        templateId: form.templateId.trim(),
        credentials: { ...form.credentials },
        status: form.status,
        remark: form.remark,
    }
    saving.value = true
    try {
        const res = isEdit.value
            ? await updateChannel({ ...payload, id: props.editData.id })
            : await createChannel(payload)
        if (res.code === 0) {
            message.success('保存成功')
            visible.value = false
            emit('success')
        }
    } catch (e) {
        message.error('保存失败，请重试')
    } finally {
        saving.value = false
    }
}
</script>

<style scoped lang="scss">
.channel-form {
    padding-bottom: 8px;
}

.section-label {
    display: block;
    font-size: 12px;
    font-weight: 600;
    color: #8c8c8c;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    margin: 16px 0 12px;

    &:first-child { margin-top: 0; }
}

.section-empty {
    font-size: 12px;
    color: #bfbfbf;
    padding: 8px 0 16px;
}

.field-hint {
    font-size: 12px;
    color: #999;
    line-height: 1.6;
    margin-top: 4px;
}
</style>

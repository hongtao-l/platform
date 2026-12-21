<script setup>
import { ref, watch, onMounted } from 'vue'
import { App } from 'antdv-next'
import { CopyOutlined, EyeOutlined, ReloadOutlined, SaveOutlined } from '@antdv-next/icons'
import { saveIpWhitelist } from '@/api/saas/selfSaas.js'
import { useClipboard } from '@vueuse/core'

const props = defineProps({
  data: { type: Object, required: true },
  disabled: { type: Boolean, default: false }
})

const emit = defineEmits(['viewSk', 'resetSk', 'saveIp'])

const { message } = App.useApp()
const { copy } = useClipboard()

const ipList = ref([])
const ipInput = ref('')
const saving = ref(false)

watch(() => props.data?.ipWhiteList, (list) => {
  ipList.value = [...(list || [])]
}, { immediate: true })

onMounted(() => {
  if (props.data?.ipWhiteList) {
    ipList.value = [...props.data.ipWhiteList]
  }
})

function addIp() {
  const val = ipInput.value.trim()
  if (!val) return
  const ipRegex = /^(?:(?:\d{1,3}\.){3}\d{1,3}|(?:\d{1,3}\.){3}\d{1,3}\/\d{1,2}|(?:[0-9a-fA-F]{1,4}:){1,7}[0-9a-fA-F]{1,4}(?:\/\d{1,3})?|::1)$/
  if (!ipRegex.test(val)) { message.warning('请输入正确的IP地址或CIDR格式'); return }
  if (ipList.value.includes(val)) { message.warning('IP地址已存在'); return }
  if (ipList.value.length >= 20) { message.warning('IP白名单最多20条'); return }
  ipList.value.push(val)
  ipInput.value = ''
}

function removeIp(idx) { ipList.value.splice(idx, 1) }

async function handleSave() {
  saving.value = true
  try {
    const res = await saveIpWhitelist({ ipList: ipList.value })
    if (res.code === 0) {
      message.success('IP白名单保存成功')
      emit('saveIp')
    } else {
      message.error(res.message || '保存失败')
    }
  } catch {
    message.error('网络错误')
  } finally {
    saving.value = false
  }
}

function copyText(text) {
  if (!text) return
  copy(text)
  message.success('已复制')
}
</script>

<template>
  <a-card hoverable class="aksk-card">
    <template #title>
      <div class="card-header">
        <span class="card-title">AK/SK &amp; IP 白名单</span>
      </div>
    </template>

    <!-- AK / SK 区域 -->
    <div class="ak-sk-section">
      <div class="key-row">
        <span class="key-label">AK</span>
        <span class="monospace key-value">{{ data.ak || '—' }}</span>
        <a-button v-if="data.ak" type="link" size="small" @click="copyText(data.ak)">
          <template #icon><CopyOutlined /></template>
        </a-button>
      </div>
      <div class="key-row">
        <span class="key-label">SK</span>
        <span class="monospace key-value">{{ data.skMask || '—' }}</span>
        <a-button :disabled="disabled" type="link" size="small" @click="$emit('viewSk')">
          <template #icon><EyeOutlined /></template>查看
        </a-button>
        <a-button :disabled="disabled" type="link" danger size="small" @click="$emit('resetSk')">
          <template #icon><ReloadOutlined /></template>重置
        </a-button>
      </div>
    </div>

    <a-divider title-placement="start">IP 白名单</a-divider>

    <div class="ip-section">
      <div class="ip-tag-input" :class="{ 'ip-disabled': disabled }">
        <a-tag
          v-for="(ip, idx) in ipList"
          :key="idx"
          closable
          class="ip-tag"
          @close="removeIp(idx)"
        >
          {{ ip }}
        </a-tag>
        <a-input
          v-if="ipList.length < 20"
          v-model:value="ipInput"
          class="ip-input"
          placeholder="输入 IP 后回车添加"
          :disabled="disabled"
          @press-enter="addIp"
          @blur="addIp"
        />
        <span v-if="ipList.length === 0" class="ip-placeholder">留空时所有 IP 均可访问</span>
      </div>

      <div class="ip-footer">
        <span class="ip-count">{{ ipList.length }} / 20</span>
        <a-button type="primary" size="small" :disabled="disabled" :loading="saving" @click="handleSave">
          <template #icon><SaveOutlined /></template>保存
        </a-button>
      </div>
    </div>
  </a-card>
</template>

<style scoped>
.aksk-card {
  height: 100%;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.card-title {
  font-size: 15px;
  font-weight: 600;
  color: #303133;
}

/* AK/SK 行 */
.ak-sk-section {
  padding: 4px 0;
}

.key-row {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 14px;
}

.key-row:last-child {
  margin-bottom: 0;
}

.key-label {
  font-weight: 700;
  width: 26px;
  color: #303133;
  font-size: 13px;
}

.key-value {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.monospace {
  font-family: 'Courier New', Consolas, monospace;
  font-size: 12px;
  background: #f0f2f5;
  padding: 3px 8px;
  border-radius: 4px;
}

/* IP 白名单 */
.ip-tag-input {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  padding: 10px 12px;
  border: 1px solid #dcdfe6;
  border-radius: 6px;
  min-height: 46px;
  background: #fafafa;
  transition: border-color 0.2s;
}

.ip-tag-input:hover {
  border-color: #c0c4cc;
}

.ip-tag-input.ip-disabled {
  background: #f5f7fa;
  cursor: not-allowed;
}

.ip-tag {
  font-family: 'Courier New', monospace;
  font-size: 12px;
}

.ip-input {
  width: 200px;
  background: transparent;
}

.ip-input :deep(.ant-input) {
  background: transparent;
  border: none;
  box-shadow: none;
  padding: 0 4px;
}

.ip-placeholder {
  color: #c0c4cc;
  font-size: 12px;
  pointer-events: none;
}

.ip-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 10px;
}

.ip-count {
  color: #909399;
  font-size: 12px;
}
</style>

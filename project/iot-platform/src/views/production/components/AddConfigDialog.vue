<template>
  <a-modal
    v-model:open="visible"
    title="添加生产配置"
    :width="600"
    :mask="{ closable: false }"
    destroy-on-hidden
    :styles="{ body: { paddingTop: '10px', paddingBottom: '0' } }"
  >
    <a-form :model="form" :rules="rules" ref="formRef" layout="vertical" class="add-config-form">
      <!-- 上传固件 -->
      <a-form-item label="上传固件：" name="file" required>
        <a-button @click="openFirmwareDialog">
          <template #icon><UploadOutlined /></template>
          上传文件
        </a-button>
        <span class="upload-tip">最大支持100M</span>
        <span v-if="!form.file" class="upload-status error">请上传固件！</span>
        <span v-else class="upload-status success">上传完成</span>
      </a-form-item>

      <!-- 固件版本号 -->
      <a-form-item label="固件版本号：" name="version" required>
        <a-input v-model:value="form.version" placeholder="请输入" />
        <div v-if="!form.version && form.file" class="input-error">上传固件，版本号请务必填写！</div>
      </a-form-item>

      <!-- 配置模版 -->
      <a-form-item label="固件配置模版：">
        <a-button @click="openConfigDialog">
          <template #icon><UploadOutlined /></template>
          上传文件
        </a-button>
        <span class="upload-tip">支持扩展名：.txt/.json</span>
      </a-form-item>

      <!-- 备注信息 -->
      <a-form-item label="备注信息：">
        <a-textarea v-model:value="form.remark" :rows="3" placeholder="请输入" />
      </a-form-item>
    </a-form>

    <template #footer>
      <div class="dialog-footer">
        <a-button @click="visible = false"><template #icon><CloseOutlined /></template>取消</a-button>
        <a-button type="primary" class="ml-12" @click="onSave"><template #icon><SaveOutlined /></template>保存</a-button>
      </div>
    </template>
  </a-modal>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useFileDialog } from '@vueuse/core'
import { UploadOutlined, CloseOutlined, SaveOutlined } from '@antdv-next/icons'
const visible = ref(false)
const formRef = ref()
const form = reactive({
  file: '',
  version: '',
  configFile: '',
  remark: ''
})
const rules = {
  file: [{ required: true, message: '请上传固件', trigger: 'change' }],
  version: [{ required: true, message: '请输入固件版本号', trigger: 'blur' }]
}

// 上传固件（仅选取文件，不自动上传）
const { open: openFirmwareDialog, onChange: onFirmwareChange } = useFileDialog({
  multiple: false,
})
onFirmwareChange((files) => {
  if (files && files.length > 0) {
    form.file = files[0]
  }
})

// 上传配置模版（仅选取文件，不自动上传）
const { open: openConfigDialog, onChange: onConfigChange } = useFileDialog({
  accept: '.txt,.json',
  multiple: false,
})
onConfigChange((files) => {
  if (files && files.length > 0) {
    form.configFile = files[0]
  }
})

async function onSave() {
  try {
    await formRef.value.validate()
    // 保存逻辑
    visible.value = false
  } catch {
    // 校验不通过
  }
}
function open() {
  visible.value = true
}
function close() {
  visible.value = false
}
defineExpose({
  open,
  close
})
</script>

<style scoped>
.add-config-form {
  margin-top: 8px;
}
.form-label {
  font-size: 14px;
  color: #222;
  font-weight: 500;
  margin-bottom: 8px;
  line-height: 1.2;
  display: block;
}
.form-required {
  color: #f56c6c;
  margin-right: 2px;
}
.upload-tip {
  display: block;
  color: #999;
  font-size: 12px;
  margin-top: 2px;
  margin-left: 2px;
}
.upload-status {
  margin-left: 10px;
  font-size: 13px;
}
.upload-status.error {
  color: #f56c6c;
}
.upload-status.success {
  color: #67c23a;
}
.input-error {
  color: #f56c6c;
  font-size: 13px;
  margin-top: 2px;
}
.dialog-footer {
  text-align: right;
  padding: 8px 0 4px 0;
}
</style>

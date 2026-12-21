<template>
  <a-modal v-model:open="visible" :title="getTitle" :width="1000" :mask="{ closable: false }"
    destroy-on-hidden class="firmware-config-dialog-root">
    <!-- V4 物模型 JSON 只读展示 -->
    <pre v-if="rawMode" class="raw-json">{{ rawText }}</pre>
    <!-- 表单区 -->
    <a-form v-else-if="fileData.itemList.length > 0" :label-col="{ style: { width: '200px' } }" layout="inline" class="form-area"
      style="height: 600px; overflow-y: auto">
      <a-form-item v-for="item in fileData.itemList" :key="item.id" style="display: inline-block">
        <template #label>
          <div class="flex items-center justify-between w-100%">
            <div>{{ item.keyName }}</div>
            <div v-if="item.maxValue">
              ({{ item.minValue }}-{{ item.maxValue }})
            </div>
          </div>
        </template>
        <a-select placeholder="请选择" v-model:value="item.value" v-if="item.valueType == '0'" style="width: 150px"
          :disabled="disabled" :options="(item.valueArray || []).map(s => ({ label: s.valueName, value: s.value }))" />
        <a-input-number v-model:value="item.value" placeholder="请输入" v-else-if="item.valueType == '1'" style="width: 150px"
          :disabled="disabled" />
        <a-input v-model:value="item.value" placeholder="请输入" v-else-if="item.valueType == '2'" style="width: 150px"
          :disabled="disabled" />
      </a-form-item>
    </a-form>
    <!-- 底部按钮区 -->
    <template #footer>
      <div class="footer-btns">
        <a-button @click="close"><template #icon><CloseOutlined /></template>关闭</a-button>
        <template v-if="rawMode">
          <a-button type="primary" @click="handleExport"><template #icon><DownloadOutlined /></template>导出</a-button>
        </template>
        <template v-else>
          <a-button v-if="!disabled" type="primary" @click="handleSaveExport"
            :disabled="fileData.itemList.length === 0"><template #icon><SaveOutlined /></template>保存并导出</a-button>
          <a-button v-if="disabled" type="primary" @click="handleExport"
            :disabled="fileData.itemList.length === 0"><template #icon><DownloadOutlined /></template>导出</a-button>
          <a-button v-if="!disabled" type="primary" @click="handleSave"
            :disabled="fileData.itemList.length === 0"><template #icon><SaveOutlined /></template>保存</a-button>
        </template>
      </div>
    </template>
  </a-modal>
</template>

<script setup>
import { CloseOutlined, DownloadOutlined, SaveOutlined } from '@antdv-next/icons'

import { ref, watch, computed, nextTick } from "vue";
import { saveAs } from "@/utils/download";
import { App } from 'antdv-next';

const { message } = App.useApp();

const visible = defineModel({ type: Boolean, default: false });
const config = defineModel("config", { type: [String, Object], default: "" });
const emit = defineEmits(["error", "save"]);
const props = defineProps({
  disabled: { type: Boolean, default: false },
  fileName: { type: String, default: "" },
});

const fileData = ref({
  providerName: "",
  provider: "",
  itemList: [],
});
// V4 物模型 JSON 只读模式
const rawMode = ref(false);
const rawText = ref("");

const getTitle = computed(() => {
  let text = props.disabled || rawMode.value ? "查看固件配置" : "固件配置";
  if (fileData.value.providerName) {
    text += ` - ${fileData.value.providerName}`;
  }
  return text;
});

// 打开时 clone 一份 config 到 fileData
watch(visible, (val) => {
  rawMode.value = false;
  rawText.value = "";
  if (val) {
    const raw = config.value;
    if (!raw) {
      fileData.value = { providerName: "", provider: "", itemList: [] };
      return;
    }
    try {
      let parsed = typeof raw === "string" ? JSON.parse(raw) : JSON.parse(JSON.stringify(raw));
      // 处理多次 JSON.stringify 的情况，循环解析直到得到对象
      while (typeof parsed === "string") {
        parsed = JSON.parse(parsed);
      }
      // 非旧版 itemList 结构（如 V4 物模型）按只读 JSON 展示
      if (!parsed || typeof parsed !== "object" || !("itemList" in parsed)) {
        rawMode.value = true;
        rawText.value = JSON.stringify(parsed, null, 2);
        fileData.value = { providerName: "", provider: "", itemList: [] };
        return;
      }
      fileData.value = parsed;
    } catch (error) {
      console.error("解析配置JSON失败:", error);
      fileData.value = { providerName: "", provider: "", itemList: [] };
    }
  }
});

// 保存：将编辑后的 clone 数据同步回 v-model:config
function handleSave() {
  const savedData = JSON.parse(JSON.stringify(fileData.value));
  config.value = savedData;
  emit("save", savedData);
  // 延迟关闭，确保 emit 事件被父组件处理
  nextTick(() => close());
}

function handleSaveExport() {
  const savedData = JSON.parse(JSON.stringify(fileData.value));
  config.value = savedData;
  emit("save", savedData);
  exportFile();
  nextTick(() => close());
}

function handleExport() {
  exportFile();
}

function exportFile() {
  const dataStr = rawMode.value ? rawText.value : JSON.stringify(fileData.value, null, 2);
  const blob = new Blob([dataStr], { type: "application/json" });
  saveAs(blob, props.fileName);
}

function close() {
  visible.value = false;
}

function open() {
  visible.value = true;
}

defineExpose({ open, close });
</script>

<style scoped lang="scss">
.form-area {
  margin-top: 12px;
}
.raw-json {
  max-height: 600px;
  overflow: auto;
  margin: 12px 0 0;
  padding: 12px;
  background: #0f172a;
  color: #e2e8f0;
  border-radius: 8px;
  font-size: 12px;
  line-height: 1.6;
  font-family: monospace;
  white-space: pre-wrap;
  word-break: break-all;
}
.footer-btns {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 12px;
}
</style>

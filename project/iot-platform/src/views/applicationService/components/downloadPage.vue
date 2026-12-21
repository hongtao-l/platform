<template>
  <a-drawer v-model:open="visible" :title="`下载配置 - ${appName}`" :size="650" destroy-on-hidden @close="handleClose">
    <a-alert type="warning" show-icon class="mb-24">
      <template #title>
        用户访问下载页时，系统根据手机品牌自动跳转对应渠道。未匹配品牌将跳转默认下载地址。
      </template>
    </a-alert>

    <a-spin :spinning="formLoading">
      <!-- 默认下载地址 -->
      <h4 class="section-title">默认下载地址</h4>

      <div class="field-group">
        <div class="field-label">国内Android（应用宝）</div>
        <a-input v-model:value="form.domesticAndroidUrl" placeholder="https://a.app.qq.com/o/simple.jsp?pkgname=xxx" />
      </div>
      <div class="field-group">
        <div class="field-label">国内安卓安装包地址</div>
        <uploadOnceFile v-model="form.domesticAndroidApkUrl" accept=".apk,.aab" label="上传APK" :direct-cos="true" />
      </div>
      <div class="field-group">
        <div class="field-label">海外Android（Google商店）</div>
        <a-input v-model:value="form.overseasAndroidUrl" placeholder="https://play.google.com/store/apps/details?id=xxx" />
      </div>
      <div class="field-group">
        <div class="field-label">海外安卓安装包地址</div>
        <uploadOnceFile v-model="form.overseasAndroidApkUrl" accept=".apk,.aab" label="上传APK" :direct-cos="true" />
      </div>
      <div class="field-group">
        <div class="field-label">Apple</div>
        <a-input v-model:value="form.iosUrl" placeholder="https://apps.apple.com/app/idxxxxxxx" />
      </div>

      <a-divider />

      <!-- 视频指引 -->
      <h4 class="section-title inline-flex items-center gap-8">
        视频指引
        <a-button size="small" @click="previewVideoPosition"><template #icon><EyeOutlined /></template>位置预览</a-button>
      </h4>
      <div class="flex gap-16">
        <div class="field-group flex-1">
          <div class="field-label">国内链接</div>
          <a-input v-model:value="form.domesticVideoUrl" placeholder="请输入国内视频链接" />
        </div>
        <div class="field-group flex-1">
          <div class="field-label">海外链接</div>
          <a-input v-model:value="form.overseasVideoUrl" placeholder="请输入海外视频链接" />
        </div>
      </div>

      <a-divider />

      <!-- 下载详情页图片 -->
      <h4 class="section-title">下载详情页图片</h4>
      <div class="field-group">
        <div class="field-label">国内详情图</div>
        <div class="flex items-end gap-12">
          <uploadImage v-model="form.downloadDetailImage" :limit="9" size="100" />
          <a-button @click="previewDetailImage"><template #icon><EyeOutlined /></template>详情预览</a-button>
        </div>
        <div class="field-tip">用于下载页底部展示，建议宽度750px，最少上传2张，最多9张；第一张图片宽高比建议接近1:1</div>
      </div>
      <div class="field-group">
        <div class="field-label">海外详情图</div>
        <div class="flex items-end gap-12">
          <uploadImage v-model="form.overseasDownloadDetailImage" :limit="9" size="100" />
          <a-button @click="previewDetailImage"><template #icon><EyeOutlined /></template>详情预览</a-button>
        </div>
        <div class="field-tip">用于下载页底部展示，建议宽度750px，最少上传2张，最多9张；第一张图片宽高比建议接近1:1</div>
      </div>

      <a-divider />

      <!-- Android 渠道 -->
      <a-tabs v-model:active-key="androidTab" :items="tabItems">
        <template #contentRender="{ item }">
          <template v-if="item.key === 'china'">
            <div class="field-group">
              <div class="field-label">小米</div>
              <a-input v-model:value="form.domesticXiaoMiUrl" placeholder="小米应用商店下载链接（选填）" />
            </div>
            <div class="field-group">
              <div class="field-label">vivo</div>
              <a-input v-model:value="form.domesticVivoUrl" placeholder="vivo应用商店下载链接（选填）" />
            </div>
            <div class="field-group">
              <div class="field-label">oppo</div>
              <a-input v-model:value="form.domesticOppoUrl" placeholder="oppo应用商店下载链接（选填）" />
            </div>
            <div class="field-group">
              <div class="field-label">三星</div>
              <a-input v-model:value="form.domesticSamsungUrl" placeholder="三星应用商店下载链接（选填）" />
            </div>
          </template>
          <template v-else-if="item.key === 'oversea'">
            <a-empty description="暂无海外Android渠道配置" :styles="{ image: { height: '80px' } }" />
          </template>
        </template>
      </a-tabs>
    </a-spin>

    <template #footer>
      <a-button @click="handleClose"><template #icon><CloseOutlined /></template>取消</a-button>
      <a-button type="primary" :loading="submitting" @click="handleSave"><template #icon><CheckOutlined /></template>保存</a-button>
    </template>
  </a-drawer>

  <!-- 详情图片预览 -->
  <a-image v-if="showPreview" :width="0" :src="previewUrl" style="display:none"
    :preview="{ visible: showPreview, onVisibleChange: (v) => (showPreview = v) }" />
</template>

<script setup>
import detailPreviewImage from "../images/detailPreview.png"
import videoPreviewImage from "../images/videoPreview.png"
import { ref, watch } from "vue";
import { App } from "antdv-next";
import uploadImage from "@/components/upload/uploadImage.vue";
import uploadOnceFile from "@/components/upload/uploadOnceFile.vue";
import { getAppDetailByAppId, saveAppDownloadConfig } from "@/api/app/index.js";
import {CheckOutlined, CloseOutlined, EyeOutlined } from '@antdv-next/icons'
const { message, modal } = App.useApp();

const props = defineProps({
  appName: { type: String, default: "" },
  appCode: { type: String, default: "" },
});

const visible = defineModel({ type: Boolean, default: false });
const emit = defineEmits(["save"]);

const androidTab = ref("china");
const tabItems = [
  { key: 'china', label: '国内Android' },
  { key: 'oversea', label: '海外Android' },
];
const submitting = ref(false);
const showPreview = ref(false);
const previewUrl = ref('');
const formLoading = ref(false);

const defaultForm = () => ({
  domesticAndroidUrl: "",
  domesticAndroidApkUrl: "",
  overseasAndroidUrl: "",
  overseasAndroidApkUrl: "",
  iosUrl: "",
  domesticVideoUrl: "",
  overseasVideoUrl: "",
  downloadDetailImage: [],
  overseasDownloadDetailImage: [],
  domesticXiaoMiUrl: "",
  domesticVivoUrl: "",
  domesticOppoUrl: "",
  domesticSamsungUrl: "",
});

const form = ref(defaultForm());

watch(visible, async (val) => {
  if (val && props.appCode) {
    androidTab.value = "china";
    formLoading.value = true;
    try {
      const res = await getAppDetailByAppId(props.appCode);
      if (res.code === 0 && res.data?.downloadConfig) {
        const cfg = res.data.downloadConfig;
        form.value = { ...defaultForm(), ...cfg };
      } else {
        form.value = defaultForm();
      }
    } catch {
      form.value = defaultForm();
    } finally {
      formLoading.value = false;
    }
  }
});

function previewDetailImage() {
  previewUrl.value = detailPreviewImage;
  showPreview.value = true;
}

function previewVideoPosition() {
  previewUrl.value = videoPreviewImage;
  showPreview.value = true;
}

function getImageSize(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => reject(new Error("图片加载失败"));
    img.src = url;
  });
}

async function confirmRatioWarning(sizeText) {
  return new Promise((resolve) => {
    modal.confirm({
      title: "图片比例提醒",
      content: `国内详情图第一张宽高比偏离1:1较大（当前尺寸 ${sizeText}px），建议使用接近正方形的图片。是否仍要保存？`,
      okText: "仍然保存",
      cancelText: "取消",
      onOk: () => resolve(true),
      onCancel: () => resolve(false),
    })
  })
}

async function handleSave() {
  submitting.value = true;
  try {
    if (form.value.downloadDetailImage && form.value.downloadDetailImage.length < 2) {
      message.warning("国内下载详情页图片最少上传2张");
      submitting.value = false;
      return;
    }

    if (form.value.overseasDownloadDetailImage && form.value.overseasDownloadDetailImage.length > 0 && form.value.overseasDownloadDetailImage.length < 2) {
      message.warning("海外下载详情页图片最少上传2张");
      submitting.value = false;
      return;
    }

    // 国内详情图第一张比例校验
    if (form.value.downloadDetailImage?.length) {
      try {
        const { width, height } = await getImageSize(form.value.downloadDetailImage[0]);
        const ratio = Math.max(width, height) / Math.min(width, height);
        if (ratio > 1.2) {
          const confirmed = await confirmRatioWarning(`${width}×${height}`);
          if (!confirmed) {
            submitting.value = false;
            return;
          }
        }
      } catch {
        message.warning("国内详情图第一张图片加载失败，请检查图片地址");
        submitting.value = false;
        return;
      }
    }

    // 海外详情图第一张比例校验
    if (form.value.overseasDownloadDetailImage?.length) {
      try {
        const { width, height } = await getImageSize(form.value.overseasDownloadDetailImage[0]);
        const ratio = Math.max(width, height) / Math.min(width, height);
        if (ratio > 1.2) {
          const confirmed = await confirmRatioWarning(`${width}×${height}`);
          if (!confirmed) {
            submitting.value = false;
            return;
          }
        }
      } catch {
        message.warning("海外详情图第一张图片加载失败，请检查图片地址");
        submitting.value = false;
        return;
      }
    }

    const res = await saveAppDownloadConfig({
      appCode: props.appCode,
      downloadConfig: { ...form.value },
    });
    if (res.code === 0) {
      message.success("保存成功");
      emit("save");
      handleClose();
    }
  } finally {
    submitting.value = false;
  }
}

function handleClose() {
  visible.value = false;
}
</script>

<style scoped>
.section-title {
  font-size: 15px;
  font-weight: bold;
  color: #303133;
  margin-bottom: 16px;
}
.field-group {
  margin-bottom: 16px;
}
.field-label {
  font-size: 14px;
  color: #606266;
  margin-bottom: 6px;
}
.field-tip {
  font-size: 12px;
  color: #909399;
  margin-top: 6px;
}
</style>

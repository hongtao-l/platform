<script setup>
import { useRouter } from 'vue-router'
import { SaveOutlined, CloseOutlined } from '@antdv-next/icons'
import uploadOnceImage from '@/components/upload/uploadOnceImage.vue'

const router = useRouter()

const props = defineProps({
  form: { type: Object, required: true },
  saving: { type: Boolean, default: false }
})

const emit = defineEmits(['save'])

function onCancel() {
  router.back()
}
</script>

<template>
  <a-form :label-col="{ flex: '140px' }" :label-align="'right'">
    <!-- ========== 通用设置 ========== -->
    <a-divider title-placement="start">通用设置</a-divider>

    <a-form-item label="浏览器标签标题">
      <a-input
        v-model:value="form.browserTitle"
        :maxlength="30"
        placeholder="如：某某智能物联平台"
        show-count
      />
    </a-form-item>

    <a-form-item label="浏览器图标(favicon)">
      <div>
        <uploadOnceImage
          v-model="form.faviconUrl"
          upload-url="/common/uploadCos"
        />
        <div class="upload-tip">建议 32×32 像素，支持 PNG/ICO</div>
      </div>
    </a-form-item>

    <a-form-item label="启用品牌">
      <div>
        <a-switch v-model:checked="form.isEnabled" />
        <span class="switch-tip">关闭后下级企业将看到平台默认品牌</span>
      </div>
    </a-form-item>

    <!-- ========== 登录页设置 ========== -->
    <a-divider title-placement="start">登录页设置</a-divider>

    <a-form-item label="登录页 Logo">
      <div>
        <uploadOnceImage
          v-model="form.loginLogoUrl"
          upload-url="/common/uploadCos"
        />
        <div class="upload-tip">建议透明底 PNG，高度不超过 48px</div>
      </div>
    </a-form-item>

    <a-form-item label="登录页品牌名称">
      <a-input
        v-model:value="form.loginBrandName"
        :maxlength="20"
        placeholder="如：某某智能"
        show-count
      />
    </a-form-item>

    <a-form-item label="Banner 背景图">
      <div>
        <uploadOnceImage
          v-model="form.bannerUrl"
          upload-url="/common/uploadCos"
        />
        <div class="upload-tip">上传后将替代登录页左侧功能卡片区，建议 800×600</div>
      </div>
    </a-form-item>

    <a-form-item label="Hero 大标题第一行">
      <a-input
        v-model:value="form.heroTitle"
        :maxlength="30"
        placeholder="如：为行业领导者打造的"
        show-count
      />
    </a-form-item>

    <a-form-item label="Hero 高亮行">
      <a-input
        v-model:value="form.heroHighlight"
        :maxlength="20"
        placeholder="如：一站式物联网生态系统"
        show-count
      />
    </a-form-item>

    <a-form-item label="Hero 副标题">
      <a-input
        v-model:value="form.heroSubtitle"
        :maxlength="50"
        placeholder="如：赋能制造商、解决方案提供商和分销商"
        show-count
      />
    </a-form-item>

    <!-- ========== 主界面设置 ========== -->
    <a-divider title-placement="start">主界面设置</a-divider>

    <a-form-item label="Header Logo">
      <div>
        <uploadOnceImage
          v-model="form.headerLogoUrl"
          upload-url="/common/uploadCos"
        />
        <div class="upload-tip">建议 48×48 像素</div>
      </div>
    </a-form-item>

    <a-form-item label="Header 标题">
      <a-input
        v-model:value="form.headerTitle"
        :maxlength="20"
        placeholder="如：某某智能"
        show-count
      />
    </a-form-item>

    <!-- ========== 底部操作 ========== -->
    <a-form-item>
      <a-space size="small">
        <a-button @click="onCancel"><template #icon><CloseOutlined /></template>取消</a-button>
        <a-button type="primary" :loading="saving" @click="$emit('save')">
          <template #icon><SaveOutlined /></template>保存
        </a-button>
      </a-space>
    </a-form-item>
  </a-form>
</template>

<style scoped>
.switch-tip {
  display: block;
  margin-top: 6px;
  font-size: 13px;
  color: #999;
}

.upload-tip {
  font-size: 12px;
  color: #999;
  margin-top: 4px;
}
</style>

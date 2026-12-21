<script setup>
import { computed } from 'vue'

const props = defineProps({
  content: { type: Object, default: () => ({}) },
  colors: { type: Object, default: () => ({}) },
  images: { type: Array, default: () => [] },
  /** 按钮角标图 URL（空串 = 不展示；来自场景模版基础配置的上传图） */
  badgeImage: { type: String, default: '' },
  /** 弹窗背景图 URL（空串 = 使用 colors.backgroundColor 纯色；图片优先） */
  backgroundImage: { type: String, default: '' },
})

const c = computed(() => ({
  title: props.content?.title || '',
  mainTitle: props.content?.mainTitle || '',
  subTitle: props.content?.subTitle || '',
  buttonText: props.content?.buttonText || '',
}))

const col = computed(() => ({
  mainColor: props.colors?.mainColor || '#2b2933',
  accentColor: props.colors?.accentColor || '#ff7a1a',
  backgroundColor: props.colors?.backgroundColor || '#ffffff',
  subTitleColor: props.colors?.subTitleColor || '#6b6875',
  buttonBgColor: props.colors?.buttonBgColor || '#1677ff',
  buttonTextColor: props.colors?.buttonTextColor || '#ffffff',
}))

/**
 * 宣传图为 UI 切好的整图（图上文字已包含在图片内），客户端只按顺序铺图，不叠加任何文字。
 * 未配置时渲染 2 个占位槽，配置 1 张时单图铺满。
 */
const imgSlots = computed(() => {
  const list = (props.images || []).filter(Boolean).slice(0, 3)
  return list.length ? list : [null, null]
})

/**
 * 主按钮为「价格 + 角标」同一个胶囊，配色由场景模版的 buttonBgColor / buttonTextColor 驱动；
 * 模版未配置时回退客户端品牌样式（品牌蓝 + 白字）。
 */
</script>

<template>
  <div class="phone">
    <div class="phone-screen">
      <div class="status-bar">
        <span>9:41</span>
        <span class="status-icons">
          <i class="ico-signal"></i><i class="ico-wifi"></i><i class="ico-battery"></i>
        </span>
      </div>

      <div class="app-bg">
        <div class="skeleton">
          <div class="sk-item"></div>
          <div class="sk-item"></div>
          <div class="sk-line"></div>
          <div class="sk-line short"></div>
        </div>
      </div>

      <div class="mask">
        <div class="dialog" :style="{ backgroundColor: col.backgroundColor }">
          <!-- 背景图：整图铺满（cover）+ 圆角裁切，底层始终铺背景色，加载失败不露白 -->
          <div
            v-if="backgroundImage"
            class="dlg-bg"
            :style="{ backgroundImage: `url('${backgroundImage}')` }"
          ></div>
          <div class="dlg-head">
            <span
              v-if="c.title"
              class="dlg-tag"
              :style="{ background: col.accentColor }"
            >{{ c.title }}</span>
            <span v-else class="dlg-tag placeholder">顶部标签</span>
            <span class="dlg-close">✕</span>
          </div>

          <div class="dlg-main" :style="{ color: col.mainColor }">
            {{ c.mainTitle || '主标题' }}
          </div>
          <div class="dlg-sub" :style="{ color: col.subTitleColor }">
            {{ c.subTitle || '副标题' }}
          </div>

          <div class="dlg-images">
            <div v-for="(url, i) in imgSlots" :key="i" class="img-slot">
              <img v-if="url" :src="url" alt="" />
              <div v-else class="img-placeholder">
                <span>宣传图 {{ i + 1 }}</span>
                <em>未上传</em>
              </div>
            </div>
          </div>

          <div class="dlg-price">
            <span class="price-main">¥15/月</span>
            <span class="price-tip">价格区 · 客户端按套餐计算</span>
          </div>

          <div class="dlg-btnrow">
            <div
              class="btn-main"
              :style="{ background: col.buttonBgColor, color: col.buttonTextColor }"
            >
              <span class="btn-price">¥0.25/天</span>
              <span class="btn-dot">·</span>
              <span class="btn-corner-text">{{ c.buttonText || '限时补贴价' }}</span>
              <!-- 运营角标：浮在胶囊右上角，内容为运营上传的图片 -->
              <img v-if="badgeImage" :src="badgeImage" class="btn-badge" alt="" />
            </div>
          </div>
          <div class="btn-note">价格由客户端计算，角标文案来自模版</div>

          <div class="dlg-agree">
            <span class="checkbox"></span>
            <span>我已阅读并同意《云服务协议》</span>
          </div>
        </div>
      </div>
    </div>
    <div class="phone-caption">预览为效果示意，价格 / 协议 / 关闭按钮由客户端渲染</div>
  </div>
</template>

<style scoped>
.phone {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
}

.phone-screen {
  position: relative;
  width: 300px;
  height: 560px;
  border-radius: 28px;
  background: #f2f2f5;
  border: 8px solid #1b1a21;
  overflow: hidden;
  box-shadow: 0 10px 30px rgba(24, 22, 32, 0.16);
}

.status-bar {
  position: absolute;
  inset: 0 0 auto 0;
  z-index: 3;
  height: 34px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 16px;
  font-size: 11px;
  font-weight: 600;
  color: #1f1d26;
}

.status-icons {
  display: inline-flex;
  gap: 4px;
}

.status-icons i {
  display: inline-block;
  width: 10px;
  height: 8px;
  border-radius: 2px;
  background: #c9c6d2;
}

.app-bg {
  position: absolute;
  inset: 0;
  padding: 48px 14px 14px;
  background: #f4f4f7;
}

.skeleton {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.sk-item {
  height: 58px;
  border-radius: 10px;
  background: #e9e8ee;
}

.sk-line {
  height: 9px;
  border-radius: 99px;
  background: #e9e8ee;
}

.sk-line.short {
  width: 56%;
}

.mask {
  position: absolute;
  inset: 0;
  z-index: 4;
  background: rgba(16, 14, 22, 0.42);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 34px 12px;
}

.dialog {
  position: relative;
  width: 100%;
  border-radius: 16px;
  padding: 13px 14px 14px;
  overflow: hidden;
  box-shadow: 0 14px 32px rgba(18, 16, 26, 0.18);
}

/* 背景图：铺满弹窗内容区，圆角跟随弹窗裁切 */
.dlg-bg {
  position: absolute;
  inset: 0;
  z-index: 0;
  background-size: cover;
  background-position: center;
  background-repeat: no-repeat;
  pointer-events: none;
}

/* 背景图之上的内容统一抬一层，保证可读性 */
.dialog > :not(.dlg-bg) {
  position: relative;
  z-index: 1;
}

.dlg-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 22px;
}

.dlg-tag {
  display: inline-flex;
  align-items: center;
  height: 20px;
  padding: 0 9px;
  border-radius: 99px;
  font-size: 10px;
  font-weight: 600;
  color: #fff;
  max-width: 180px;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.dlg-tag.placeholder {
  background: #eceaf0 !important;
  color: #9b98a5;
  font-weight: 400;
}

.dlg-close {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  background: #eef0f4;
  color: #9aa0ab;
  font-size: 10px;
  display: grid;
  place-items: center;
}

.dlg-main {
  margin-top: 8px;
  font-size: 18px;
  font-weight: 700;
  line-height: 1.32;
  letter-spacing: -0.2px;
  word-break: break-word;
}

.dlg-sub {
  margin-top: 4px;
  font-size: 11.5px;
  line-height: 1.4;
  word-break: break-word;
}

.dlg-images {
  display: flex;
  gap: 8px;
  margin-top: 11px;
}

.img-slot {
  flex: 1;
  min-width: 0;
  height: 128px;
  border-radius: 10px;
  overflow: hidden;
  background: #f7f6fa;
}

.img-slot img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.img-placeholder {
  width: 100%;
  height: 100%;
  border: 1px dashed #d9d6e0;
  border-radius: 10px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 3px;
  color: #a3a0ab;
  font-size: 10.5px;
  background: repeating-linear-gradient(135deg, #fafafc, #fafafc 6px, #f3f2f7 6px, #f3f2f7 12px);
}

.img-placeholder em {
  font-size: 9px;
  font-style: normal;
  color: #bcb9c6;
}

.dlg-price {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 11px;
}

.price-main {
  font-size: 11px;
  font-weight: 600;
  color: #f07a16;
}

.price-tip {
  font-size: 9px;
  color: #b3b0bc;
  border: 1px dashed #dcd9e3;
  border-radius: 4px;
  padding: 0 4px;
}

.dlg-btnrow {
  display: flex;
  justify-content: center;
  margin-top: 7px;
}

/* 价格与角标是同一个胶囊按钮，中间用「·」连接 */
.btn-main {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  height: 38px;
  padding: 0 20px;
  border-radius: 19px;
  color: #fff;
  font-size: 13px;
  font-weight: 600;
  white-space: nowrap;
  max-width: 100%;
}

/* 运营角标：运营上传的小图（透明底最佳），浮在胶囊右上角 */
.btn-badge {
  position: absolute;
  top: -9px;
  right: -9px;
  width: 20px;
  height: 20px;
  object-fit: contain;
  filter: drop-shadow(0 1px 2px rgba(20, 16, 30, 0.3));
  pointer-events: none;
}

.btn-dot {
  font-weight: 400;
  opacity: 0.8;
}

.btn-corner-text {
  overflow: hidden;
  text-overflow: ellipsis;
}

.btn-note {
  margin-top: 5px;
  font-size: 9px;
  color: #b3b0bc;
  text-align: center;
}

.dlg-agree {
  display: flex;
  align-items: center;
  gap: 5px;
  margin-top: 10px;
  font-size: 9px;
  color: #a3a0ab;
}

.checkbox {
  width: 10px;
  height: 10px;
  border: 1px solid #c9c6d2;
  border-radius: 2px;
  flex: none;
}

.phone-caption {
  font-size: 11px;
  color: #9b98a5;
  text-align: center;
  line-height: 1.5;
}
</style>

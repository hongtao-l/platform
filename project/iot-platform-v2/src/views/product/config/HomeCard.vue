<template>
  <div class="hc-wrap">
    <!-- 左：模板选择 -->
    <section class="hc-left">
      <div class="hc-head">
        <h3 class="hc-title">卡片样式</h3>
        <span class="hc-hint">决定 APP 首页设备列表里该产品的卡片长什么样</span>
      </div>

      <div class="tpl-list">
        <button
          v-for="t in TEMPLATES"
          :key="t.value"
          class="tpl-card"
          :class="{ active: model.template === t.value }"
          @click="model.template = t.value"
        >
          <span class="tpl-thumb" :class="`thumb-${t.value}`">
            <i /><i /><i />
          </span>
          <span class="tpl-meta">
            <b>{{ t.label }}</b>
            <em>{{ t.desc }}</em>
          </span>
          <span class="tpl-check">✓</span>
        </button>
      </div>
    </section>

    <!-- 右：手机预览 -->
    <section class="hc-right">
      <div class="preview-head">首页卡片预览</div>

      <div class="phone">
        <div class="phone-screen">
          <div class="ph-status">
            <span>9:41</span>
            <span class="ph-icons">▮▮ ▮</span>
          </div>
          <div class="ph-title">我的设备</div>
          <div class="ph-sub">3 台设备 · 2 台在线</div>

          <div class="ph-list" :class="{ 'two-col': model.template === 'standard' }">
            <div v-for="d in DEVICES" :key="d.id" class="card" :class="`card-${model.template}`">
              <template v-if="model.template === 'standard'">
                <div class="thumb"><img src="/camera-feed.jpg" alt="" /></div>
                <div class="meta">
                  <div class="name">{{ d.name }}</div>
                  <div class="state" :class="{ off: !d.online }">{{ d.online ? '在线' : '离线' }}</div>
                </div>
              </template>

              <template v-else-if="model.template === 'large'">
                <img class="cover" src="/camera-feed.jpg" alt="" />
                <div class="cover-mask">
                  <span class="name">{{ d.name }}</span>
                  <span class="state" :class="{ off: !d.online }">{{ d.online ? '在线' : '离线' }}</span>
                </div>
              </template>

              <template v-else-if="model.template === 'minimal'">
                <span class="dot" :class="{ off: !d.online }" />
                <div class="meta">
                  <div class="name">{{ d.name }}</div>
                  <div class="desc">{{ d.desc }}</div>
                </div>
                <span class="arrow">›</span>
              </template>

              <template v-else>
                <img class="cover" src="/camera-feed.jpg" alt="" />
                <div class="data-row">
                  <span class="name">{{ d.name }}</span>
                  <span class="metrics">
                    <b>{{ d.metric }}</b>
                    <em>{{ d.unit }}</em>
                  </span>
                </div>
              </template>
            </div>
          </div>
        </div>
      </div>

      <div class="preview-hint">预览数据为示例，实际展示以用户在 APP 中绑定的设备为准</div>
    </section>
  </div>
</template>

<script setup>
const props = defineProps({
  model: { type: Object, required: true }
})
const model = props.model

const TEMPLATES = [
  { value: 'standard', label: '标准卡', desc: '左缩略图 + 右名称状态，支持双列' },
  { value: 'large', label: '大图卡', desc: '整图铺满 + 底部渐变压字' },
  { value: 'minimal', label: '极简卡', desc: '状态点 + 名称 + 关键指标' },
  { value: 'data', label: '数据卡', desc: '图上叠加实时指标' }
]

const DEVICES = [
  { id: 1, name: '客厅机', online: true, desc: '1080P · 在线', metric: '82', unit: '%' },
  { id: 2, name: '门口机', online: true, desc: '2K · 在线', metric: '65', unit: '%' },
  { id: 3, name: '卧室机', online: false, desc: '离线', metric: '--', unit: '' }
]
</script>

<style lang="scss" scoped>
.hc-wrap {
  display: flex;
  gap: 16px;
  align-items: flex-start;
}

/* ---------- 左侧模板 ---------- */
.hc-left {
  flex: 1;
  min-width: 0;
  background: #fff;
  border: 1px solid var(--border-lighter, #e4e7ed);
  border-radius: 8px;
  padding: 16px 20px 20px;
}

.hc-head {
  display: flex;
  align-items: baseline;
  gap: 10px;
  margin-bottom: 14px;
}

.hc-title {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
}

.hc-hint {
  font-size: 12px;
  color: var(--text-placeholder);
}

.tpl-list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.tpl-card {
  position: relative;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  text-align: left;
  background: #fff;
  border: 1px solid var(--border-lighter, #e4e7ed);
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.15s;

  &:hover {
    border-color: var(--sky-400, #38bdf8);
  }

  &.active {
    border-color: var(--sky-500, #0ea5e9);
    background: #f5fbff;
    box-shadow: 0 0 0 2px rgb(14 165 233 / 0.12);
  }
}

.tpl-check {
  position: absolute;
  top: 8px;
  right: 8px;
  width: 16px;
  height: 16px;
  display: none;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: var(--sky-500, #0ea5e9);
  color: #fff;
  font-size: 10px;
}

.tpl-card.active .tpl-check {
  display: inline-flex;
}

/* 缩略示意图 */
.tpl-thumb {
  width: 52px;
  height: 52px;
  flex-shrink: 0;
  border-radius: 6px;
  background: #eef2f7;
  display: flex;
  gap: 3px;
  padding: 6px;
  overflow: hidden;

  i {
    background: #cbd5e1;
    border-radius: 2px;
  }
}

.thumb-standard {
  flex-wrap: wrap;
  align-content: flex-start;

  i {
    width: calc(50% - 2px);
    height: calc(42% - 2px);
  }
}

.thumb-large i:nth-child(1) {
  flex: 1;
  height: 100%;
}

.thumb-large i:nth-child(n + 2) {
  display: none;
}

.thumb-minimal {
  flex-direction: column;
  gap: 4px;

  i {
    width: 100%;
    height: 6px;
    border-radius: 3px;
  }

  i:nth-child(1) {
    width: 60%;
  }
}

.thumb-data {
  position: relative;

  i:nth-child(1) {
    flex: 1;
    height: 100%;
  }

  i:nth-child(n + 2) {
    display: none;
  }
}

.tpl-meta {
  min-width: 0;

  b {
    display: block;
    font-size: 13px;
    font-weight: 600;
    color: var(--text-primary);
  }

  em {
    display: block;
    margin-top: 2px;
    font-style: normal;
    font-size: 11px;
    line-height: 1.5;
    color: var(--text-placeholder);
  }
}

/* ---------- 右侧预览 ---------- */
.hc-right {
  width: 320px;
  flex-shrink: 0;
  background: #fff;
  border: 1px solid var(--border-lighter, #e4e7ed);
  border-radius: 8px;
  padding: 16px;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.preview-head {
  align-self: flex-start;
  font-size: 13px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 12px;
}

.phone {
  width: 268px;
  height: 500px;
  border-radius: 26px;
  background: #0f172a;
  padding: 8px;
  box-shadow: 0 12px 30px -12px rgb(15 23 42 / 0.45);
}

.phone-screen {
  width: 100%;
  height: 100%;
  border-radius: 20px;
  background: #f5f7fa;
  padding: 12px;
  overflow-y: auto;
}

.ph-status {
  display: flex;
  justify-content: space-between;
  font-size: 10px;
  color: #334155;
  margin-bottom: 10px;
}

.ph-icons {
  letter-spacing: 1px;
  font-size: 8px;
}

.ph-title {
  font-size: 17px;
  font-weight: 700;
  color: #0f172a;
}

.ph-sub {
  font-size: 11px;
  color: #94a3b8;
  margin: 2px 0 12px;
}

.ph-list {
  display: flex;
  flex-direction: column;
  gap: 10px;

  &.two-col {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }
}

.card {
  background: #fff;
  border-radius: 10px;
  overflow: hidden;
  box-shadow: 0 1px 3px rgb(15 23 42 / 0.08);
}

/* 标准卡 */
.card-standard {
  display: flex;
  gap: 8px;
  padding: 8px;

  .thumb {
    width: 42px;
    height: 42px;
    border-radius: 6px;
    overflow: hidden;
    flex-shrink: 0;
    background: #e2e8f0;

    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
  }
}

.card-standard .meta {
  min-width: 0;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

/* 大图卡 */
.card-large {
  position: relative;
  height: 96px;

  .cover {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }

  .cover-mask {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    padding: 16px 10px 8px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    background: linear-gradient(to top, rgba(15, 23, 42, 0.75), transparent);

    .name {
      color: #fff;
    }

    .state {
      color: #dcfce7;
    }
  }
}

/* 极简卡 */
.card-minimal {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px;

  .arrow {
    margin-left: auto;
    color: #cbd5e1;
    font-size: 16px;
    line-height: 1;
  }
}

.dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #10b981;
  flex-shrink: 0;

  &.off {
    background: #cbd5e1;
  }
}

/* 数据卡 */
.card-data {
  position: relative;
  height: 92px;

  .cover {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }

  .data-row {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    padding: 12px 10px 8px;
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    background: linear-gradient(to top, rgba(15, 23, 42, 0.78), transparent);

    .name {
      color: #fff;
    }
  }

  .metrics {
    color: #fff;

    b {
      font-size: 15px;
      font-family: ui-monospace, monospace;
    }

    em {
      font-style: normal;
      font-size: 10px;
      margin-left: 1px;
      opacity: 0.8;
    }
  }
}

/* 通用文字 */
.card .name {
  font-size: 12px;
  font-weight: 600;
  color: #0f172a;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.card .desc,
.card .state {
  font-size: 10px;
  color: #64748b;
  margin-top: 2px;
}

.card .state.off,
.card .dot.off ~ .meta .desc {
  color: #94a3b8;
}

.preview-hint {
  margin-top: 12px;
  font-size: 11px;
  color: var(--text-placeholder);
  text-align: center;
  line-height: 1.6;
}
</style>

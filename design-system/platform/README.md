# 生态平台设计基线（antdv-next）

> 所有生态平台侧的 UI 设计分析 / UI 设计生成必须以本基线为准，**不新造样式、不换组件库**。
> 基线来源：`project/iot-platform`（生态平台线上真实前端），组件唯一规范：`project/iot-platform/docs/antdv-next-components-guide.md`。

## 1. 技术栈与运行

| 项 | 内容 |
|---|---|
| 框架 | Vue 3.5 (`<script setup>`) + Vite |
| 组件库 | **antdv-next 1.5.2**（不是 antdv / ant-design-vue，也不是 Element Plus） |
| 样式 | UnoCSS（`presetAntd`，间距用工具类如 `flex items-center gap-8 mb-12`） |
| 数据/状态 | alova + Pinia |
| 本地运行 | `pnpm dev`（http://localhost:5173，`VITE_USE_MOCK=true` 默认走 mock） |
| 登录身份 | 任意账号密码；账号以 `ent` 开头 → 企业管理员，其余 → 平台超管 |

## 2. 硬红线（每个文件必查）

- ❌ 禁止 Element Plus 残留：`el-*`、`ElMessage`、`ElMessageBox`、`v-loading`、`element-plus`
- ❌ 禁止 antdv 旧 API：`a-table-column`、`a-select-option`、`a-descriptions-item`、`a-tab-pane`、`:mask-closable`、`active-value/inactive-value`、`remote-method`、`validateField`、`v-model:visible` 等（详见组件规范 §1.2）
- ✅ 表格：`:columns` 数组 + `#bodyCell`；选择器：`:options`；描述列表：`:items`；Tabs：`:items`；表格分页用内置 `:pagination`
- ✅ 弹窗：`a-modal` 统一 `v-model:open`；抽屉：`a-drawer` 用 `:size`（不用 `width`）
- ✅ 卡片：`:styles="{ body: {...} }"`，不用 `body-style`
- ✅ 消息/确认框：`const { message, modal } = App.useApp()`（两个都要解构，setup 内调用）；确认操作用 `modal.confirm({ onOk })` 回调
- ✅ 图标必须从 `@antdv-next/icons` 按需 import（`XxxOutlined`）
- ✅ 弹窗打开初始化：`watch(visible, val => { if (val) onOpen() })`（禁 `@after-open-change` / `@update:open` 初始化）
- ✅ 按钮：`a-button` 必须带 icon（`<template #icon><PlusOutlined /></template>`）；`type` 合法值 `primary | dashed | link | text | default`；危险按钮 `:danger="bool"` 必须带冒号

## 3. 设计 token 与页面骨架

| 元素 | 规范 |
|---|---|
| 主色 | 以 antdv-next 主题 token 为准（线上主色 `#2b7af3`） |
| 页面容器 | `HmContainer`（`@/layouts/hmContainer.vue`），**页面标题由 HmContainer 按菜单名自动渲染**，内容卡片内不重复大标题 |
| 内容卡片 | `a-card`（`bordered`），内部间距用 UnoCSS 工具类 |
| 表格 | `a-table bordered`、`row-key`、操作列 `fixed: 'right'`、`scroll: { x }` 横向滚动，分页内置 |
| 抽屉 | `a-drawer :size="600"`（新增/编辑表单），`#extra` 放关闭按钮 |
| 弹窗 | `a-modal`（`:width` 480/520/600），footer 取消/确定（带 icon、`:loading` 防重） |
| 消息/提示 | `message.success/error/...`；空态 `a-empty`（带引导按钮）；加载 `a-table :loading` / `a-spin`；错误 `a-result status="error"` + 重试 |
| 标签 | `a-tag` 用预设色（`blue/purple/cyan/green/gold/orange/red/default` 等）；**禁止** `color="primary"`/`color="info"`（静默黑灰） |
| 表单 | `a-form` + `layout="vertical"`；字段说明放控件下方 12px 灰字；表单业务说明放底部 |
| 二次确认 | 行内删除 `a-popconfirm`；启停/关闭有未保存变更 `modal.confirm` |
| 响应式 | 桌面优先，内容区最小约 1280px；表格 `scroll.x` 横向滚动 |

### 列表页标准骨架

```vue
<HmContainer>
  <a-card>
    <!-- 筛选区：a-select / a-input + 查询(SearchOutlined) / 重置(ReloadOutlined) + 新增(PlusOutlined) -->
    <a-table :data-source="list" :columns="columns" :loading="loading" bordered
      row-key="id" :scroll="{ x: 1200 }" :pagination="tablePagination">
      <template #bodyCell="{ column, record }">
        <template v-if="column.key === 'name'">{{ record.name }}</template>
        <template v-else-if="column.key === 'action'">
          <a-button type="link" size="small" class="p-0" @click="handleEdit(record)">
            <template #icon><EditOutlined /></template>编辑
          </a-button>
        </template>
      </template>
    </a-table>
  </a-card>
</HmContainer>
```

### 抽屉/弹窗表单标准骨架

```vue
<a-modal v-model:open="visible" title="添加" :width="520" :mask="{ closable: false }" destroy-on-hidden>
  <a-form ref="formRef" :model="form" :rules="rules" layout="vertical">
    <a-form-item label="名称" name="name" required>
      <a-input v-model:value="form.name" />
    </a-form-item>
  </a-form>
  <template #footer>
    <a-button @click="visible = false"><template #icon><CloseOutlined /></template>取消</a-button>
    <a-button type="primary" :loading="loading" @click="handleSubmit">
      <template #icon><CheckOutlined /></template>确定
    </a-button>
  </template>
</a-modal>
```

## 4. Mock 规范

- 位置：`project/iot-platform/src/mock/handlers/{模块}.js`，并在 `src/mock/index.js` 挂载
- 结构参考 `src/mock/handlers/verification.js`：`import { ok, fail, toPage, nowSec } from '../response.js'`、`getMockIdentity`（平台/企业身份）
- 内存数据：增删改当前会话生效，刷新页面重置
- 数据需覆盖：正常数据、空数据、边界值、权限差异（平台端/企业端）

## 5. 改动原则

1. **增量优先**：已有页面新增功能 → 在原页面加 Tab / 区块 / 字段；不新建平行页面/平行样式
2. **复用优先**：先搜项目已有组件/样式（`src/components`、`src/views/{模块}/components`）再动手
3. **改动范围最小**：不修改与需求无关的文件，不回滚工作区已有改动
4. **必跑检查**：
   - `pnpm build` 无编译错误
   - 组件规范 §12 检查命令（element-plus 残留 / 废弃 API / 可疑写法 / 图标混用，应零匹配）
   - UI 自检 SOP：对齐、间距、控件尺寸、样式一致性、描述位置
5. 交付报告：改动文件清单 + mock 数据说明 + 构建结果

## 6. 参考现有页面

| 典型页面 | 位置 |
|---|---|
| 验证码通道（列表 + 抽屉 + 弹窗 + 平台/企业视角） | `src/views/verification/channel/` |
| 应用配置（既有页面新增 Tab） | `src/views/applicationService/config/VerificationConfigTab.vue` |
| A/B Test 实验列表 + 数据看板 | `src/views/abtest/` |
| Agent 工厂（工作流列表 + 画布） | `src/views/agent/workflow/` |

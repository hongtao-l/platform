# 前端开发注意事项

> 本目录已替换为生态平台线上真实前端（来源：`cnb/main` 分支 `front/`），技术栈 Vue 3.5 + **antdv-next** + UnoCSS + alova + Pinia。
> 组件写法参考 `docs/antdv-next-components-guide.md` 及 `src/views/applicationService/*` 等线上页面。

## 本地运行（无后端）

- 开发：`pnpm dev`（或 `corepack pnpm run dev`），默认 http://localhost:5173
- Mock 开关：`.env.development` 中 `VITE_USE_MOCK="true"`（默认开启）；设为 `false` 则走 vite proxy 连真实后端
- Mock 说明见根目录 `MOCK.md`
- 登录：任意账号密码均可进入；账号以 `ent` 开头 → 企业管理员视角，其余 → 平台超级管理员视角

## 验证码平台统一管理（大需求 · 已落地）

| 页面 | 路由 | 源码 |
|------|------|------|
| 验证码通道（平台/企业视角；平台端右上「默认规则」按钮打开按通道类型配置的默认规则抽屉） | `/verification/channel` | `src/views/verification/channel/`（抽屉：`components/DefaultRuleDrawer.vue`） |
| 应用配置「验证码配置」Tab | `/applicationService/config?appCode=xxx` | `src/views/applicationService/config/VerificationConfigTab.vue` |

- 发送记录页面暂不开放：菜单/路由已移除，`src/views/verification/log/` 代码与 mock 保留，后续需要时取消 `src/router/modules/verification.js` 中注释并补菜单入口
- 应用级结构：区块 A 通道启用与优先级（先开关启用通道类型再选通道，已选通道支持拖拽/上下移排序）；区块 B 发件人信息（仅已启用通道类型可配：邮件发件人 / 短信签名 / WhatsApp 发送号码）；区块 C 场景配置（模板文案：中文、English 必填、其他语言折叠选填、保底英文；验证码规则在场景抽屉内按已启用通道类型自定义，未自定义继承平台默认，规则生效维度为「场景 × 通道类型」）
- 默认规则按钮位于通道管理页「新增通道」左侧（平台端），抽屉内按通道类型分别配置；通道列表展示「剩余额度」列（不支持的供应商显示 —），原监控抽屉已移除
- API：`src/api/verification.js`；常量/供应商/规则范围：`src/views/verification/constants.js`；Mock：`src/mock/handlers/verification.js`
- 文档：`docs/prd_full/验证码平台统一管理/`（01 需求分析 / 02 UI 设计）

## 本地独有功能（从旧 Element Plus 原型迁移，已改造为 antdv-next 风格）

| 功能 | 路由 | 源码 |
|------|------|------|
| A/B Test 实验列表 + 数据看板 | `/abtest`、`/abtest/:id` | `src/views/abtest/` |
| Agent 工厂（工作流列表 + 画布编辑器） | `/agent/workflow`、`/agent/workflow/:id` | `src/views/agent/workflow/` |

其余页面均以线上 `front/` 实现为准（本地原型与线上交集部分已丢弃本地版本）。

## UI 规范（沿用线上）

- 组件库是 **antdv-next**（`a-table` / `a-modal` / `a-drawer` / `a-form` / `a-select` 等），不是 Element Plus
- 弹窗用 `a-modal`（`v-model:open`），抽屉用 `a-drawer`（`:size`，不用 `width`）
- 卡片样式用 `:styles="{ body: {...} }"`，不用 `body-style`
- 消息/确认框通过 `App.useApp()` 取 `message` / `modal`，不要直接 import 静态方法
- 图标统一从 `@antdv-next/icons` 导入（`XxxOutlined`）
- 间距/布局优先使用 UnoCSS 工具类（`flex items-center gap-8 mb-12` 等）与 `HmContainer` 容器

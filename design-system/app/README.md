# APP 设计基线（Figma OEM模板 · Fanco）

> 所有 APP 侧的 UI 设计分析 / UI 设计生成必须以本基线为准。
> Figma 源文件：https://www.figma.com/design/Gh1MxnDsj2FOHomPrrOYqq/OEM模板?node-id=153-2028

## 1. 文件构成

| 文件 | 用途 |
|---|---|
| `tokens.css` | 设计 token（颜色 / 字阶 / 圆角 / 间距 / 控件尺寸 / 画板规格）；**换品牌只改这里** |
| `components.css` | 通用组件样式（`ds-` 前缀），含直播 / 回看 / 横屏专用样式 |
| `components.html` | 组件库总览（浏览器打开可查看所有组件形态） |
| `template.html` | H5 交互设计稿模板（手机壳 + 状态机 + 标注 + 试走流程，同交付形式） |

> 交付 H5 设计稿时：**把 tokens/app 使用的组件样式内联进单文件 HTML**，不引用外部文件，保证双击可打开。

## 2. 设计 token（来自 Figma「基础组件」页 153:2029）

### 2.1 色彩

| Token | 值 | 用途 |
|---|---|---|
| `--ds-brand-primary` | `#F2612E` | 品牌主色（按钮、选中、强调） |
| `--ds-brand-bright` | `#FF7A3D` | 品牌亮色（渐变、高亮） |
| `--ds-brand-deep` | `#D9481F` | 品牌深色（按压态） |
| `--ds-brand-soft` | `#FFE6DA` | 品牌浅底（选中底、图标底） |
| `--ds-bg-page` | `#FFF7F1` | 页面底色 |
| `--ds-surface` | `#FFFFFF` | 卡片/输入框/弹层底 |
| `--ds-ink-1` | `#2B1B15` | 主文字 |
| `--ds-ink-2` | `#6B4F43` | 次文字 |
| `--ds-ink-3` | `#A98C7E` | 辅助/占位文字 |
| `--ds-line` | `#F2DFD3` | 描边/分割线 |
| `--ds-dark-bg` | `#1B120E` | 深色背景（直播/回放/横屏） |
| `--ds-dark-surface` | `#251812` | 深色卡片/事件条 |
| `--ds-danger` / `--ds-success` / `--ds-warning` | `#D84F47` / `#22A06B` / `#E08A00` | 语义色（在 Fanco 体系上补充） |

### 2.2 字体与字阶

- 中文/UI 字体：**Noto Sans SC**；字标/时间等数字：**Outfit Bold**
- 大标题 26 / Bold / 34
- 页面标题 18 / Bold / 26
- 小标题 16 / Medium / 22
- 正文 15 / Regular / 22
- 辅助 13 / Regular / 18
- 微字 11 / Medium / 16

### 2.3 控件与画板

- 输入控件最小高 `46px`、圆角 `8px`、描边 `--ds-line`；主按钮高 `46 / 圆角 25 / 16px`
- 触控区最小 `44×44`
- 开关 `48×28`（Figma demo_switch）
- H5 设计稿画板：手机壳 `393` 宽 + 设备画板 `375 × 834`
- 图标：**Phosphor Fill 2.1** 风格（实心填充、圆角饱满、无描边）；插画：unDraw 改色（源文件名登记在 Figma 基础组件页）

### 2.4 品牌名称约定

- 我们做的是**基座通用功能设计**，APP 端设计稿、组件库示例、需求文档中 APP 显示名称统一用 **`Fanco`**
- **禁止**使用具体 OEM/客户品牌名（如 `OKsee` 等）作为设计稿里的 APP 名称/标题/示例文案

## 3. 组件库清单（`components.css`）

### 3.1 通用

| 组件 | 类名 | 说明 |
|---|---|---|
| 设备画板 | `.ds-phone-shell` / `.ds-device` / `.ds-status` / `.ds-screen` / `.ds-scroll` | 393 外壳 + 375×834 设备 |
| 顶部导航 | `.ds-nav` / `.ds-nav-title` / `.ds-nav-back` / `.ds-nav-action` | 高 49，返回 44×44 |
| 按钮 | `.ds-btn-primary`（主）/ `.ds-btn-secondary`（描边）/ `.ds-btn-ghost` / `.ds-btn-text` / `.ds-btn-danger` / `.ds-btn-sm` / `.ds-btn-block` / `.ds-btn-icon` | 主按钮 46/25/16px |
| 表单 | `.ds-form` / `.ds-field` / `.ds-label` / `.ds-input` / `.ds-textarea` / `.ds-search` / `.ds-picker` | 高 46、圆角 8 |
| 手机号/密码/验证码 | `.ds-phone-field` / `.ds-dial` / `.ds-password-row` / `.ds-eye` / `.ds-otp-row` / `.ds-otp-input` / `.ds-otp-resend` | 区号选择、显隐密码、6 位验证码 + 倒计时 |
| 开关/勾选 | `.ds-switch`（48×28）/ `.ds-consent` | `aria-checked` 控制态 |
| Tabs/分段/标签 | `.ds-tabs` / `.ds-tab` / `.ds-segmented` / `.ds-segment` / `.ds-tag`（brand/muted/success/danger/warning）/ `.ds-badge` | |
| 列表/卡片 | `.ds-cell-group` / `.ds-cell` / `.ds-list` / `.ds-card` / `.ds-device-card` / `.ds-sort-bar` / `.ds-sort-chip` | 设备卡片、排序栏 |
| 状态 | `.ds-state` / `.ds-state-art` / `.ds-spinner` / `.ds-skeleton` | 空 / 加载 / 错误 / 骨架屏 |
| 弹层 | `.ds-overlay` / `.ds-sheet` / `.ds-dialog` / `.ds-action-sheet` / `.ds-toast` / `.ds-readback` / `.ds-annot` | 底部弹层 / 居中弹窗 / Toast / 标注 |
| 文字/工具类 | `.ds-h1`~`.ds-micro` / `.ds-muted` / `.ds-link` / `.ds-truncate` / `.ds-row` / `.ds-between` 等 | |

### 3.2 直播（实时视频）

| 组件 | 类名 | 对应 Figma |
|---|---|---|
| 播放器容器 | `.ds-live` / `.ds-live-stage` | 实时视频 |
| 顶部栏 | `.ds-live-top` / `.ds-live-title` / `.ds-live-btn` | 返回、标题、更多 |
| 底部工具条 | `.ds-live-bottom` / `.ds-live-tool` | 截图/录像/对讲/清晰度/云台… |
| 状态 chip | `.ds-live-chip` | 清晰度、夜视、预置位选中 |
| PTZ 云台盘 | `.ds-ptz` / `.ds-ptz-btn` / `.ds-ptz-center` | 方向键 + 中间按钮 |
| 预置位 | `.ds-preset-row` / `.ds-preset` | 预置位-未添加/已添加 |
| 双屏（16:9） | `.ds-dual-screen` / `.ds-dual-pane` | 双屏-16:9 |
| 清晰度弹层 | `.ds-quality-list` / `.ds-quality-option` | 清晰度 |
| 夜视 / 录像 / 保存相册 | `.ds-live-chip` / `.ds-live-tool` | 夜视模式 / 录像 / 保存至相册 |

### 3.3 回放

| 组件 | 类名 | 对应 Figma |
|---|---|---|
| 回放容器 | `.ds-playback` | 回放（深色） |
| 日期条 | `.ds-date-strip` / `.ds-date-chip` | 回放日期切换 |
| 时间轴 | `.ds-timeline-wrap` / `.ds-timeline` / `.ds-timeline-track` / `.ds-timeline-seg.is-basic` / `.ds-timeline-seg.is-event` / `.ds-timeline-thumb` / `.ds-timeline-ticks` | 回放时间轴（基础录像=灰 / 事件=品牌橙） |
| 播放控制 | `.ds-playback-controls` / `.ds-playback-time` | 播放、时间显示 |
| 事件列表 | `.ds-event-list` / `.ds-event-item` / `.ds-event-thumb` / `.ds-event-title` / `.ds-event-time` | 回放-事件区 A/B/C |
| 下载卡片 | `.ds-download-list` / `.ds-download-card`（`.is-light`）/ `.ds-download-btn` | 回放下载：完整/紧凑/按事件纵向卡片/横向卡片 |

### 3.4 横屏（834 × 375）

| 组件 | 类名 | 对应 Figma |
|---|---|---|
| 横屏画板 | `.ds-landscape`（834×375）/ `.ds-landscape-stage` | 实时视频-横屏 / 回放-横屏 / 消息-横屏 |
| 横屏顶部栏 | `.ds-landscape-top` | 返回、标题 |
| 横屏底栏 | `.ds-landscape-bottom` / `.ds-landscape-timeline` | 播放控制 / 时间轴 |
| 横屏云台 | `.ds-landscape .ds-ptz` | 横屏云台盘 |
| 横屏回放侧栏 | `.ds-landscape-side` | 回放横屏-事件 |
| 多路流 | `.ds-multi-grid.cols-2` / `.cols-3` / `.ds-multi-pane` / `.ds-multi-label` | 回放横屏 2 路流 / 3 路流（收起·展开） |

## 4. 行业必备页面域（Figma 模块清单）

`基础组件` · `登录注册`（启动页/隐私协议/温馨提示/登录/注册/密码错误）· `设备管理`（首页无设备/有设备/网络异常/离线帮助）· `添加设备`（配网/二维码/热点/成功失败）· `实时视频`（含横屏/清晰度/夜视/预置位/双屏）· `回放`（含横屏/多路流/下载/事件区）· `设备设置`（设备概览/名称/wifi/网络/时间/分享/成员权限/画面/通知/侦测/显示云台/时光相册…）· `消息`（列表/详情/横屏）· `全能AI`（AI 搜索/日报）· `个人中心` · `香薰机`

> 设计新需求前先查 Figma 对应模块是否已有页面，**能复用就复用，能在原页面上加就在原页面上加**。

## 5. H5 交互设计稿交付规范

- 单文件 HTML（内联 tokens + 组件样式 + 逻辑），路径：`docs/prd_full/APP/{需求名}/{需求名}.html`（直接放在需求文件夹下，不建 `design/` 子目录）
- 结构同 `template.html`：
  - 393 手机壳 + 375×834 设备画板、`#screen` 屏幕区、`#overlay` 弹层区
  - JS 状态机（`state` + `render()` + `go(view)`）驱动页面切换
  - 标注系统（右侧标注面板 + `data-annotation` 编号，可开关）
  - 试走流程（示例入口，可快速填充演示数据）+ 重新开始
  - 演示值说明（如验证码 `123456`）
- 状态必须闭环覆盖：正常 / 空 / 加载 / 错误 / 边界 / 权限 / 禁用；异常有提示与回流
- 复用 `components.css` 的类名与视觉，**不临时发明新样式**；新组件先补齐组件库再使用
- APP 名称/标题统一写 **Fanco**（基座通用功能设计），不使用 OKsee 等具体 OEM 品牌名
- 新增需求基于已有设计稿增量修改时，在原设计稿页面基础上加，不另起一套平行样式

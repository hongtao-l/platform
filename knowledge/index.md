# 知识库索引

> 任何需求分析 / UI 设计分析开始前，先读本文件，再按索引去读**真实代码与文档**。
> 文档是索引，代码是事实来源；引用路径前必须核实存在。

---

## 1. 权威代码库

### 1.1 APP 端

| 项 | 内容 |
|---|---|
| 远端仓库 | https://cnb.cool/grushome/app/project/VMS_Flutter_WikdEye/-/tree/oem/oksee/oksee2.5.0 |
| **基线分支** | **`oem/oksee/oksee2.5.0`** |
| 本地路径 | `d:/VMS_Flutter_WikdEye` |
| 技术栈 | Flutter |

**分析前准备（只读，不改 APP 仓库代码）**：

```bash
cd d:/VMS_Flutter_WikdEye
git fetch origin oem/oksee/oksee2.5.0
git checkout oem/oksee/oksee2.5.0 && git pull --ff-only
```

> 本地另有 `d:/VMS_Flutter_WikdEye_oksee_v2.3.0`（旧版本 v2.3.0）、`d:/VMS_Flutter_WikdEye_0904` 等副本，仅作历史参考，**不作基线**。

**代码地图**：

| 内容 | 位置 |
|---|---|
| 业务模块（页面/路由/状态） | `lib/modules/{auth, home, live, playback, message, me, add_equipment, device_settings, device_share, cloud_storage, album, feeder, low_power, order, ...}` |
| 入口/路由/主题 | `lib/router/`、`lib/theme/`、`lib/app.dart`、`lib/main.dart` |
| 核心能力/网络/设备/播放器 | `lib/core/`、`lib/bootstrap/`、公共 SDK 在相邻 `flutter-v2` |
| 多语言文案 | `lib/l10n/`、`lib/localization/` |
| 产品知识库（需求基线） | `文档/产品/APP业务/`（启动模块、登录注册、首页、添加设备、消息、我的） |
| 产品知识库（设备业务） | `文档/产品/设备业务/{设备类型}/`（设备卡片 / 控制面板 / 设备设置） |
| AI 协作规则 | `AGENTS.md`、`.ai/rules/`、`.ai/skills/产品设计/` |

### 1.2 生态平台端

| 项 | 内容 |
|---|---|
| 远端仓库 | https://cnb.cool/grushome/ecoservice/EcoSystemPlatform |
| **前端基线（唯一 UI 基线）** | `project/iot-platform`（线上真实前端，Vue 3.5 + **antdv-next** + UnoCSS + alova + Pinia） |
| 完整源码 | `d:/Tool/EcoSystemPlatform`（后端 `ecosystem-platform/`、前端 `front/`、产品文档 `herness/`） |
| 不参与 | `project/iot-platform-v2`（Stitch 重构稿，Element Plus）、旧 Element Plus 原型 |

**前端基线关键文件**：

| 内容 | 位置 |
|---|---|
| UI 规范 | `project/iot-platform/CLAUDE.md` |
| 组件唯一规范 | `project/iot-platform/docs/antdv-next-components-guide.md` |
| 页面 | `project/iot-platform/src/views/{模块}/` |
| 路由/菜单 | `project/iot-platform/src/router/` |
| API | `project/iot-platform/src/api/` |
| Mock | `project/iot-platform/src/mock/handlers/{模块}.js` |
| 本地运行 | `pnpm dev`（默认 `VITE_USE_MOCK=true`，无后端可跑） |

**产品文档/流程参考**：`d:/Tool/EcoSystemPlatform/herness/01-产品设计/`（各业务模块需求文档、需求文档模板）。

---

## 2. 检索方法（模块 → 代码）

| 端 | 方法 |
|---|---|
| 生态平台 | 用需求关键词 grep：页面标题/菜单名 → `src/views/`；路由 → `src/router/modules/`；接口 → `src/api/`；mock 数据 → `src/mock/handlers/` |
| APP | 用需求关键词 grep：页面标题/业务词（中文 & 英文 key）→ `lib/modules/`；文案 → `lib/l10n/`；路由 → `lib/router/` |

**已确认的模块索引（随分析增量回写）**：

| 需求域 | 生态平台位置 | APP 位置 |
|---|---|---|
| 验证码/登录注册 | `src/views/verification/`、`src/views/applicationService/config/VerificationConfigTab.vue` | `lib/modules/auth/`、`文档/产品/APP业务/登录注册/` |
| 物模型/产品管理 | `src/views/thingModelV4/`、`src/views/productManageV4/`、`src/views/productManage/` | —（设备业务：`文档/产品/设备业务/`） |
| 应用服务/应用配置 | `src/views/applicationService/` | — |
| 运营投放/推荐位 | `src/views/ad/`、`src/views/operation/` | — |
| 实时视频 | — | `lib/modules/live/` |
| 回放 | — | `lib/modules/playback/` |
| 首页/设备列表 | — | `lib/modules/home/`（排序规则：`home_service.dart` `_sortHomeDevices`；列表状态：`home_provider.dart`；视图：`home_view.dart` / `widgets/home_header.dart` / `widgets/home_device_card.dart`）、`lib/modules/main_tab/` |
| 帮助与反馈/客服 | `src/views/customer/`（客服系统：`csKnowledge` 为 AI 客服知识库，非 FAQ 管理；暂无帮助中心/FAQ 管理） | `lib/modules/me/help_feedback_view.dart`、`lib/modules/me/pages/help_feedback_page.dart`、`lib/modules/me/me_page_controller.dart`、`lib/modules/me/me_view_state.dart`、`lib/modules/me/me_provider.dart`、`lib/modules/me/me_skin.dart` |
| 消息 | — | `lib/modules/message/` |
| 我的/个人中心 | — | `lib/modules/me/` |
| 时光相册/云存 | — | `lib/modules/album/`、`lib/modules/cloud_storage/` |
| 多目画面标签/画面名称配置 | `src/views/productManage/product/appConfig/defaultConfig.vue`（默认配置）、`src/views/productManage/product/develop/step/capabilityConfig/lens.vue`（镜头配置） | `lib/modules/live/`（`live_strings.dart` 标签命名、`live_video_provider.dart` 标签铺设）、`lib/modules/playback/`（回放多画面与标签同配置） |

> 每完成一次需求分析，把新确认的「需求域 → 两端代码位置」映射补到上表。

---

## 3. 需求文档索引

| 类型 | 位置 |
|---|---|
| 新格式 · APP | `docs/prd_full/APP/{需求名}/`（01ReqAnalysis / 02UIDesign / 03PRD / `{需求名}.html`，H5 设计稿直接放需求文件夹下） |
| 新格式 · 生态平台 | `docs/prd_full/生态平台/{需求名}/`（01ReqAnalysis / 02UIDesign / 03PRD） |
| 历史旧格式（格式参考，已收拢） | `docs/prd_full/历史文档/{需求名}/` |
| 需求准入标准 | `docs/standards/需求准入标准.md` |

---

## 4. 行业调研库

- 位置：`knowledge/industry/`
- 规范与模板：`knowledge/industry/README.md`
- 使用顺序：**先查已有沉淀 → 不足时外部调研 → 调研结论回写**

---

## 5. 设计基线 / 组件库

| 端 | 位置 | 说明 |
|---|---|---|
| APP | `design-system/app/` | Figma OEM模板 Fanco tokens + 通用/直播/回看/横屏组件库 + H5 交互设计稿模板 |
| 生态平台 | `design-system/platform/` | antdv-next 组件与页面规范（沿用 iot-platform 线上实现） |

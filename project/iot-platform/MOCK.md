# 本地 Mock 说明（无需后端运行真实前端）

## 开启/关闭

- `.env.development`：`VITE_USE_MOCK="true"` 开启（拦截 `window.fetch` 返回本地假数据）
- 关闭：改为 `"false"`，此时请求走 `vite.config.js` 的 proxy 连接真实后端

## 登录身份

登录页任意账号密码均可登录（`/user/login`、`/auth/login` 均已 mock）：

| 账号前缀 | 身份 | 可见菜单 |
|----------|------|----------|
| 其他（如 `admin`） | 平台超级管理员（companyId=0, accountLevel=1） | 平台管理菜单（manage + public） |
| `ent` / `enterprise` 开头 | 企业管理员（companyId=1001） | 企业菜单（user + public） |

`src/directive/hasPermi.js` 在 Mock 模式下默认放开全部按钮权限。

## 文件结构

```
src/mock/
├── index.js                     # 入口：拦截 window.fetch、按 method+path 分发
├── response.js                  # MockResponse + ok/fail/toPage/flexibleData
├── menu.js                      # 由本地路由定义反向生成菜单树（/menu/list、/menu/tree）
├── fallback.js                  # 通用兜底：未造数接口统一返回 flexibleData（万能空数据）
└── handlers/
    ├── core.js                  # 登录/用户/菜单/企业/品牌/公告/看板/地区/老平台
    └── applicationService.js    # 重点模块：应用管理、系统平台、应用配置-推荐位、商户号
```

## 通用兜底机制

未单独造数的接口由 `src/mock/fallback.js` 返回 `flexibleData([])`：

- 同时是普通对象且带分页字段：`res.data.list` / `records` / `rows` / `page.totalCount`
- 同时带数组方法：`res.data.map(...)` / `filter` / `forEach` / `length` / `includes`
- 注意：alova 会对返回数据做 deepClone，数组上的自定义属性会丢失，因此兜底数据必须是普通对象
- 未命中接口会记录到 `window.__MOCK_MISSES__`（浏览器控制台可查），便于按需补充造数

## 重点模块造数现状

- **应用管理**：应用列表（分页/搜索/新建/编辑/删除）、系统平台（展开行/添加/提交审核/删除）、应用配置（推荐位 CRUD）、商户号（列表/增删改）均为内存数据，操作当前会话生效
- **验证码平台统一管理**（`src/mock/handlers/verification.js`）：平台/企业通道 CRUD、启停、测试发送（接收地址含 `fail` 时模拟失败）、剩余额度展示，应用验证码配置（按通道类型启用并单选一个通道 + 应用级发件人信息 + 场景多语言模板），均为内存数据；规则配置暂不支持；发送记录相关接口保留但页面暂未挂载
- **产品管理**（`src/mock/handlers/productManage.js`）：预置 3 家企业、V1/V4 类目树与 24 个产品（覆盖自研/方案派生/引用产品、开发中/待审核/已发布/发布失败等状态，V1/V4 各含方案产品与整机产品）。支持：
  - 整机开发 / 方案开发：列表筛选分页、创建（含「基于方案」回填）、编辑、复制、发布、删除、返回研发、购买授权（返回 `data.code=0`）、手工/自动赠送授权
  - 产品审核：审核通过（写授权单价）/ 驳回（写驳回原因）、赠送授权记录、管理产品详情（基本信息改价/改备注/审核、物模型配置、算法服务、平台服务、App 配置、固件历史）
  - 产品开发：开发配置按 `configType` 1~7 存取（设备/镜头/麦克风/屏显/喇叭/算法/云端抓图，含默认配置与可选标准/自定义能力）、算法与事件列表、自定义事件新增
  - V4 产品（/product-v4/*）：V4 详情、物模型能力配置、产品配置、App 配置（按类目标识符命中 IpcCamera 动态组件）、平台服务配置、复制、删除
  - App 功能配置：安装指引、App 使用范围（复用应用管理 mock 的应用列表）、默认配置
  - 配网单元：列表/详情/新增/编辑/删除、配网步骤、关联产品增删
  - 生态方案库 / 我的方案 / 生态方案审核：方案列表与详情、提交上架、选用方案（生成派生整机产品并写入使用统计）、编辑/下架/重新提交、审核通过/驳回
  - 物模型（V4：能力库（新）/ 物模型类目 / 类目配置详情）：能力模块与能力项 CRUD、类目树 CRUD、类目关联能力/参数/App 配置/产品配置/平台服务
  - 物模型（旧版 /iot：IOT类目 / 能力库）：类目树 CRUD、类目关联能力、模块与能力项 CRUD
  - 依赖：企业下拉、类目树、上传（`/common/uploadCos` 返回占位地址）、消费账户余额、套餐列表、固件历史
  - 单测：`src/mock/__tests__/productManage.test.js` 覆盖以上主要链路
- 新增重点模块时：在 `src/mock/handlers/` 新建 handler 文件并加入 `src/mock/index.js` 的 `ALL_HANDLERS`

## 本地独有功能

A/B Test（`src/views/abtest/`）与 Agent 工厂（`src/views/agent/workflow/`）为本地原型迁移功能，使用各自目录下 `data.js` 的前端内存数据，不走 mock 层。

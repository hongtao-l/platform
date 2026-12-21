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
- **验证码平台统一管理**（`src/mock/handlers/verification.js`）：平台/企业通道 CRUD、启停、测试发送（接收地址含 `fail` 时模拟失败）、通道监控、默认规则（按通道类型 email/sms/whatsapp 分别配置）、应用验证码配置（通道优先级 + 场景模板/规则，规则继承对应首选通道类型的默认值），均为内存数据；发送记录相关接口保留但页面暂未挂载
- 新增重点模块时：在 `src/mock/handlers/` 新建 handler 文件并加入 `src/mock/index.js` 的 `ALL_HANDLERS`

## 本地独有功能

A/B Test（`src/views/abtest/`）与 Agent 工厂（`src/views/agent/workflow/`）为本地原型迁移功能，使用各自目录下 `data.js` 的前端内存数据，不走 mock 层。

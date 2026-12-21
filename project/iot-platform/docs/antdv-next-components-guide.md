# antdv-next 常用组件使用说明（唯一规范）

> **适用范围**：`front/src/views` 下所有 vue 文件 + `front/src/components` 公共组件。
> **组件 API 唯一依据**：`antdv` MCP 服务器（`antdv_info` / `antdv_doc` / `antdv_demo`，禁止按自己的知识库联想 antd-react / element-plus 经验）。
> **本文档为唯一规范入口**：整合了原迁移总则、写法速查、审计清单、迁移进度四份文档，后续所有前端编码、审查、审计均以此为准。
> **更新日期**：2026-11-16

---

## 0. 版本声明（必读）

本项目框架是 **antdv-next**（`antdv-next@1.5.2`，Vue 3，antd 4.x React 版复刻），**不是** antdv / ant-design-vue（1.x/2.x/3.x，antd 2.x/3.x API 语法），**也不是** Element Plus。

| 维度 | antdv-next（本项目） | antdv（ant-design-vue） |
|------|---------------------|------------------------|
| Vue 版本 | Vue 3 | Vue 2 / Vue 3（版本不一） |
| API 风格 | antd 4.x（React 版同步） | antd 2.x/3.x 早期风格 |
| 表格 | `:columns` 数组 + `#bodyCell` | `a-table-column` 子组件为主 |
| 选择器 | `:options` 数组 | `a-select-option` 子组件为主 |
| 描述列表 | `:items` 数组 + `#contentRender` | `a-descriptions-item` 子组件 |
| 弹窗 | `v-model:open` | 早期为 `v-model:visible` |

**强制要求**：
1. **禁止自行联想通用写法**——antdv 的 API 不能套用到 antdv-next，反之亦然。一切以 `antdv` MCP 服务器查询为准。
2. **禁止"el- 直接替换 a-"**——element-plus 与 antdv-next 不是一对一替换，每个组件先查 `antdv` MCP 确认 prop/事件/slot 再动手。
3. 前端已完成 element-plus → antdv-next 全量迁移（2026-08-28），**不再允许出现任何兼容层/残留代码**。

---

## 1. 全局红线（每个文件必查）

### 1.1 禁止 element-plus 残留
- `el-` 组件标签、`ElMessage` / `ElMessageBox` / `ElNotification`、`v-loading`、`element-plus` import、`.el-*` CSS 类名（迁移说明注释除外）。

### 1.2 禁止废弃 API（antd 官方标记 deprecated，遇到即改，不是"可选优化"）
| 废弃用法 | 正确写法 | 涉及组件 |
|---|---|---|
| `:mask-closable="false"` | `:mask="{ closable: false }"` | `a-modal`（drawer 用 `maskClosable`，见 §4.2） |
| `:bordered="false"` / `bordered` | `variant="borderless"` | `a-card` |
| `#message` slot | `title` prop 或 `#title` slot | `a-alert` |
| `<a-tag size="small">` | 删除 `size`（字号用 class） | `a-tag`（`a-button size="small"` 合法，勿误删） |
| `:image-style="..."` | `:styles="{ image: {...} }"` | `a-empty` |
| 表格列 `minWidth` | `width` | `a-table` 列配置 |
| `h('a-tag')` 字符串标签 | `h(Tag)`（从 antdv-next 导入组件对象） | JS 渲染函数 |
| `a-table-column` / `a-select-option` / `a-descriptions-item` | `:columns` + `#bodyCell` / `:options` / `:items` | 表格 / 选择器 / 描述列表 |
| `type="textarea"` | `a-textarea` | Input |
| `controls-position` | 删除（antdv-next 只有 `controls`） | `a-input-number` |
| `remote-method` | `show-search` + `:filter-option="false"` + `@search` | `a-select` |
| `active-value` / `inactive-value` | `checked-value` / `un-checked-value` | `a-switch` |
| `content-position` | `title-placement` | `a-divider` |
| `span-method` | `column.onCell` | `a-table` 合并单元格 |
| `a-tab-pane` 子组件 | `:items` 数组（`Tabs.TabPane` deprecated, changed to `items`） | `a-tabs` |
| `#empty` slot | `#emptyText` | `a-table` 空状态 |
| `a-table` 上 `v-model:current` / `v-model:pageSize` | 内置 `:pagination` | `a-table` 分页 |
| `validateField`（单数） | `validateFields(['field'])` | Form 实例 |
| `:label-col="{ style: { width } }"` | `{ flex: '100px' }` 或 `{ span: 6 }` | `a-form` |
| `label-position="top"` | `layout="vertical"` | `a-form` |
| `type="warning"`（按钮） | `color="gold" variant="solid"` | `a-button` |

### 1.3 一次性迁移，禁止兼容写法
- 组件统一 `v-model:open`；**不留** `visible`+`open` 双 prop、**不混** `v-model:visible`、**不混** `ElMessage`。
- 子组件对外 `defineModel("show")` 契约保持不变（只改 antd 标签上的 v-model）。

### 1.4 图标（`@antdv-next/icons`）
- 图标**必须 import**：`import { PlusOutlined, SearchOutlined } from '@antdv-next/icons'`——antdv-next 未全局注册，按需自动导入只处理模板 `<a-*>`；漏 import → 运行时 ReferenceError 连锁 `emitsOptions` 错。
- JS 渲染 `h('a-tag')` 字符串不行，要 `import { Tag } from 'antdv-next'`。
- 禁止 `@ant-design/icons-vue`、禁止裸字符串图标名、禁止 `@element-plus/icons-vue`。

### 1.5 弹窗打开初始化
- 统一 `watch(visible, val => { if (val) onOpen() })`。
- **禁 `@after-open-change` 做初始化**（只做动画回调，依赖动画完成时机不可靠）。
- **禁 `@update:open` 做初始化**（打开方向永不触发 `update:open(true)`，只能拿到关闭）。

### 1.6 消息 / 确认框
- `const { message, modal } = App.useApp()`（**两个都要解构**，只解构 message → 点确认报 `modal is not defined`）。
- 必须在组件 setup 内调用（App.vue 已挂 `<a-app>`）。
- `modal.confirm` **必须用 `onOk` 回调**执行确认后操作：**取消/遮罩/ESC 也 resolve，不 reject**，`await` 返回值或 try/catch 判断都会误执行。
- 纯提示用 `modal.error/warning/success/info`（无需 await/onOk）。
- 模块外（utils/enmu.js 等非组件文件）用 `import { message, Modal } from 'antdv-next'` 静态方法。

### 1.7 输入框前后空格（全局默认，页面零改动）
- 所有输入框 **失焦或回车时自动清理首尾空格**，并回写 `v-model`；实现为 `front/src/utils/inputTrim.js`（`main.js` 启动时 `installInputTrim()`，document 捕获阶段事件委托）。
- 覆盖 `a-input` / `a-textarea` / `a-input-password` / `a-input-search` 及 JS 渲染的 input；`file/color/checkbox/radio/range/date` 等非文本控件与 `disabled`/`readonly` 跳过。
- **页面禁止**再手写 `value.trim()` 作为前后空格兜底（业务语义清洗除外）；确需保留首尾空格时给元素或祖先加 `data-no-trim`，并在注释说明原因。
- 只去首尾不去中间，输入过程中不实时 trim；`textarea` 的回车是换行，不触发清理。

---

## 2. 按钮与图标

### 2.1 a-button 规范（项目约定：**所有按钮必须带 icon**）
```html
<!-- 主操作：语义 icon + 文本 -->
<a-button type="primary" @click="handleAdd"><template #icon><PlusOutlined /></template>添加活动</a-button>
<!-- 查询/重置 -->
<a-button type="primary" @click="handleSearch"><template #icon><SearchOutlined /></template>查询</a-button>
<a-button @click="handleReset"><template #icon><ReloadOutlined /></template>重置</a-button>
<!-- 行内操作 -->
<a-button type="link" size="small" class="p-0" @click="openDialog(record)"><template #icon><EditOutlined /></template>编辑</a-button>
<a-button type="link" size="small" class="p-0" danger @click="handleDelete(record)"><template #icon><DeleteOutlined /></template>删除</a-button>
<!-- 弹窗 footer：取消/确定 -->
<a-button @click="visible = false"><template #icon><CloseOutlined /></template>取消</a-button>
<a-button type="primary" :loading="loading" @click="handleSubmit"><template #icon><CheckOutlined /></template>确定</a-button>
```
- `type` 合法值：`primary | dashed | link | text | default`（**无 warning/success/error**）。
- 彩色实心按钮：`color="xxx" variant="solid"`（单独 `color` 是描边，看起来"没生效"；`type="warning"` 不生效）。
- `color` 预设：`blue/purple/cyan/green/magenta/pink/red/orange/yellow/volcano/geekblue/lime/gold`。
- 危险按钮 `:danger="布尔表达式"`（**漏冒号写 `danger="表达式"` 字面字符串恒真，全部变红**，见坑 7）。
- icon 放左侧：`<template #icon><XxxOutlined /></template>`（不是子元素写在前面）；`:loading` 布尔绑定带冒号。

### 2.2 常用图标速查
| 场景 | 图标 |
|---|---|
| 新增 | `PlusOutlined` |
| 编辑 | `EditOutlined` |
| 删除/移除 | `DeleteOutlined` |
| 查询/搜索 | `SearchOutlined` |
| 重置/刷新 | `ReloadOutlined` |
| 查看详情/预览 | `EyeOutlined` |
| 下载/导出 | `DownloadOutlined` / `ExportOutlined` |
| 提交/确定 | `CheckOutlined` / `SaveOutlined` |
| 取消/关闭 | `CloseOutlined` |
| 返回 | `ArrowLeftOutlined` |
| 复制 | `CopyOutlined` |
| 配置 | `SettingOutlined` |
| 发布 | `SendOutlined` |

### 2.3 a-tag
```html
<a-tag color="blue">系统出账</a-tag>        <!-- 预设色/status：success/processing/error/default/warning -->
<a-tag color="default">否</a-tag>          <!-- "否/无"灰态 -->
<a-tag :styles="{ root: { color: '#4A5568', borderColor: '#4A5568' } }">已结束</a-tag>  <!-- 自定义灰/描边 -->
```
- **无 `size` 属性**（写了无效透传）。
- `color` 只能写预设色或合法 CSS 色值：`primary`/`info` 会被 FastColor 解析成全 0 → **静默渲染成黑灰**，不报错。`color="primary"` → `blue`；`type="info" effect="plain"` → `color="default"`。
- `:styles="{ root: map[key] }"` 必须保证 `map[key]` 存在（用 v-else-if 兜底），否则内部读 `root.xxx` 报错。

### 2.4 a-space 合并
- **场景 1 — 操作列按钮组**：`a-space :size="8"` 合并多个 link 按钮 + popconfirm 删除，避免紧贴。
- **场景 2 — 搜索区紧凑拼合**：`a-space-compact`（input/select + 查询按钮无缝拼接，去圆角重叠）。
- 通用规则：`a-space` 管"按钮/元素间距"（`size` 控制），`a-space-compact` 管"无缝拼接"。

---

## 3. a-table（重点）

### 3.1 结构写法
```html
<a-table :data-source="list" :columns="columns" :loading="loading" bordered
  row-key="id" :scroll="{ x: 1200 }" :pagination="tablePagination">
  <template #bodyCell="{ column, record, index }">
    <template v-if="column.key === 'name'">{{ record.name }}</template>
    <template v-else-if="column.key === 'action'">
      <a-space :size="8">
        <a-button type="link" size="small" class="p-0" @click="openDialog(record)"><template #icon><EditOutlined /></template>编辑</a-button>
        <a-popconfirm title="确定删除？" @confirm="handleDelete(record)">
          <a-button type="link" size="small" class="p-0" danger><template #icon><DeleteOutlined /></template>删除</a-button>
        </a-popconfirm>
      </a-space>
    </template>
  </template>
</a-table>
```
- 用 `:columns` 数组 + `#bodyCell`，**无 `a-table-column` 子组件**。
- `#bodyCell` 解构必须用 **`record`**（写 `row` 取 undefined 静默空白）；`{ column, record, index }`。
- `#bodyCell` 的 `v-if/v-else-if` 链连续，首分支 `v-if`。
- **纯数据列必须写 `dataIndex`**（只写 `key` 无 dataIndex → 单元格读 `record[undefined]` 静默空白不回显）。凡无 `#bodyCell` 自定义渲染的列，必须 `dataIndex` + `key` 都给。
- 序号列：Column 配置**无 `type` 字段**，`#bodyCell` 渲染 `index + 1`；分页场景 `(pagination.current - 1) * pagination.pageSize + index + 1`；**序号列不要 dataIndex**。
- 操作列点击用 `a-button type="link"`，**不用原生 `<a>`**（无 href 点击不触发）。

### 3.2 列配置
- 列宽统一 **`width`**（`minWidth` 在 skill 中存在但仅 `tableLayout="auto"` 生效；有 fixed/ellipsis/固定表头时自动变 fixed 布局，minWidth 塌缩——项目统一 fixed 布局故禁 minWidth）。
- 有 `fixed: 'left'/'right'` 列**必须**配 `:scroll="{ x: 数字 }"`（否则固定列错位）。
- 操作列多按钮给足宽（180-220px）防换行。
- JS 渲染列用 **`render: (value, record, index) => ...`**（Column API **没有** `contentRender`/`content` 字段，那是 `a-descriptions :items` 的——误用整列空白）。
- JS 渲染禁止 `h('a-tag')`/`h('a-button')` 字符串标签 → `import { Tag, Button } from 'antdv-next'` 后 `h(Tag, ...)`。
- **`h(Comp, props, children)` 的 children 必须函数式**（`() => '文本'`；Button 用 `icon: h(Icon)` prop）——防 "Non-function value encountered for default slot" 警告。
- 合并单元格用 `column.onCell`（**禁 `:span-method`**，antdv-next 无此 prop 合并静默失效）。
- 空状态 slot 用 **`#emptyText`**（`#empty` 是 el-table 的，antdv-next 完全不渲染）。

### 3.3 行选择（rowSelection）
- 受控模式：`selectedRowKeys` 存的**必须是 row-key 对应的值**（row-key 用函数时 keys 要同型转换）。
- `onChange` **原样存 keys**，提交时由 key 反查业务字段（不要映射成其他字段回写，否则勾选弹回）。
- **必须用 `computed(() => ({ selectedRowKeys: xxx.value, onChange }))` 包整个对象**（模板对象字面量内 ref 不解包 → 预选/清空不回显）。
- 行单选用内置 `:row-selection="{ type: 'radio' }"`，**禁手写 `<a-radio :checked>` 模拟**（点击不触发选中）。
- `row-key` 用业务唯一键，不用 index。
- columns 里【不要】再写 select 列，row-selection 自动插入第一列。

```js
const selectedKeys = ref([])
const rowSelection = computed(() => ({
  type: 'checkbox',
  selectedRowKeys: selectedKeys.value,
  onChange: (keys) => { selectedKeys.value = keys },
}))
// 提交时由 row-key 反查业务字段
const selectedLicenses = list.value.filter(i => selectedKeys.value.includes(i.id)).map(i => i.license)
```

### 3.4 分页（内置 `:pagination`，无独立分页组件）
```js
// a-table 内置分页（后端分页：dataSource 为当前页数据，total 来自接口）
const tablePagination = computed(() => ({
  current: page.value,
  pageSize: pageSize.value,
  total: total.value,
  showSizeChanger: true,
  pageSizeOptions: ['10', '20', '50', '100'],
  showTotal: (t) => `共 ${t} 条`,
  onChange: (cur, size) => { page.value = cur; pageSize.value = size; getList() },
}))
```
```html
<a-table :data-source="list" :columns="columns" ... :pagination="tablePagination">
```
- 配置字段 **camelCase**：`current / pageSize / total / showSizeChanger / pageSizeOptions（字符串数组）/ showTotal / onChange`。
- **a-table 不传 `pagination` 时默认启用内置分页**（`current: 1, pageSize: 10`），后端分页必须显式传受控配置，否则双分页。
- 有排序 `@change="handleTableChange"` 的表格，分页对象**不要带 onChange**，在 `handleTableChange(pagination, filters, sorter)` 中同步分页（排序变化才重置 page=1）：
  ```js
  function handleTableChange(pagination, filters, sorter) {
    page.value = pagination?.current || page.value
    pageSize.value = pagination?.pageSize || pageSize.value
    if (sorter?.field) { sortField.value = sorter.field; sortOrder.value = sorter.order === 'ascend' ? 'asc' : 'desc'; page.value = 1 }
    getList()
  }
  ```
- 双表格页面每表独立分页配置（`tablePagination`/`detailPagination`）。
- `v-model:current`/`v-model:pageSize` 不是 table 的合法 prop，删掉。

### 3.5 展开行 / 其他
- 展开行 `v-model:expandedRowKeys`（禁写死 `:expandable="{ expandedRowKeys: [] }"` 点击即收起）。
- `:loading` prop 用 loading 状态；`bordered` 属性（不是 `border`）。

---

## 4. a-modal / a-drawer

### 4.1 标准骨架
```html
<a-modal v-model:open="visible" title="添加" :width="520" :mask="{ closable: false }" destroy-on-hidden>
  <a-form ref="formRef" :model="form" :rules="rules" layout="vertical">…</a-form>
</a-modal>
```
```js
// 打开重置：watch(visible)（勿用 @after-open-change）
watch(visible, (val) => { if (val) { resetForm(); fetchOptions() } })
```
- `v-model:open` + `destroy-on-hidden`（**不是** destroy-on-close）。
- 遮罩不可点：`a-modal` 用 `:mask="{ closable: false }"`。
- `:width`（modal）/ `:size`（drawer）**传数字**：modal width 支持 `string | number` 但统一数字 px；drawer `size` 只支持 `'default' | 'large' | number`（**无 `'45%'` 字符串**）。`'520px'` 字符串触发 @v-c/drawer 的 "Invalid value type of width or height" 警告。
- 关闭通知父组件：`@after-close="emit('closed')"`（afterClose 可靠）。
- drawer footer 用 `#footer` slot，按钮 `flex justify-end gap-8` 靠右。

### 4.2 drawer 的 mask 与 modal 不同
- drawer 的 `:mask` 是 `boolean | { blur: boolean }`（**无 `closable` 字段**），点遮罩关闭由 `maskClosable`（默认 true）控制。
- **不要把 modal 的 `:mask="{ closable: false }"` 套到 drawer 上**。drawer 禁遮罩关闭：`:mask-closable="false"` 或 `:mask="false"`（按需）。

### 4.3 双契约不要混改
- `v-model:open` 是 **antd 组件自身**的 prop 契约（`a-drawer`/`a-modal` 标签上使用）。
- 子组件对外 `defineModel("show")` + 调用方 `v-model:show` 是**业务接口契约**，**保持不变**。
- **⚠️ defineModel 命名坑**：子组件写 `defineModel({ default: false })`（未命名）对应 `modelValue`；父组件用 `v-model:show="x"` 绑定不到，弹窗永远打不开 → 必须 `defineModel('show', { default: false })` 与父组件 v-model 名匹配。
- 关闭拦截：`el-dialog :before-close` 无对应物，需 `:open` + `@update:open` 手动控制（参考 AddDirectShareModal.vue）。

---

## 5. a-form

### 5.1 标准骨架
```html
<a-form ref="formRef" :model="form" :rules="rules" layout="vertical">
  <a-form-item label="名称" name="name" required>
    <a-input v-model:value="form.name" />
  </a-form-item>
  <a-form-item label="类型" name="type" required>
    <a-select v-model:value="form.type" :options="typeOptions" style="width:100%" />
  </a-form-item>
</a-form>
```
```js
// 提交校验
async function handleSubmit() {
  try { await formRef.value?.validate() } catch { return }
  // 提交…
}
```

### 5.2 关键规则
- `a-form-item` 用 **`name`**（`prop` 是 element-plus 写法，antd 校验不生效）。
- **`name` 与 model 实际路径一致**：嵌套字段用数组路径 `:name="['help','title']"`；**禁平铺别名**（值填了必填也永远失败）。数组路径支持数字下标：`:name="['users', index, 'name']"`。
- form-item 的 `:rules` 必须是**数组** `[{ required, message, trigger }]`；form 级 `:rules` 是 `Record<string, Rule[]>`。
- validator 回调**返回 Promise**（`async` + `Promise.reject/resolve`；项目统一 Promise 风格，不写 callback 参数）。
- `trigger: 'change' | 'blur' | 'focus'`。
- 校验触发：`formRef.value.validate()`（全校验）/ `validateFields([...])`（指定字段）返回 Promise，`try/catch` 拦截。
- **Form 实例没有 `validateField`（单数）**：写错被 try/catch 吞掉 → "点下一步没反应"。用 `validateFields(['field'])`。
- 表单重置：`resetFields()`；清除校验：`clearValidate()`。
- `:label-col` 用 `{ flex: '100px' }` 或 `{ span: 6 }`（**禁 `{ style: { width } }`**）。
- `label-position="top"` → `layout="vertical"`；inline 表单 → `layout="inline"`。
- **form-item 内部子节点数恒定**：条件展示用 `v-show`（`v-if` 增删节点导致组件重建重复请求）；form-item 自身 `v-if` 安全。
- 条件必填不写 rules：提交时 `message.warning` 拦截。

### 5.3 分步表单校验（a-steps + v-show）
```html
<a-steps :current="step" :items="stepItems" size="small" />
<a-form ref="formRef" :model="form" :rules="rules" layout="vertical">
  <div v-show="step === 0">…</div>   <!-- 用 v-show，勿用 v-if -->
  <div v-show="step === 1">…</div>
</a-form>
```
```js
async function handleNextStep() {
  if (step.value === 0) {
    try { await formRef.value?.validateFields(['name', 'timeRange']); step.value++ }
    catch { /* 校验失败停留 */ }
  }
}
```

---

## 6. a-select / a-radio-group / a-checkbox-group / a-cascader

### 6.1 a-select
```html
<a-select v-model:value="form.type" :options="typeOptions" allow-clear show-search style="width:100%" />
```
- **无 `a-select-option`**：用 `:options` 数组 `{ label, value }`。
- **value 不能是对象**（antd 用 `===` 比较，对象无法选中/回显）→ 存标量 id，computed `find` 回查整对象。
- 无 `remote-method`：远程搜索用 `show-search` + `:filter-option="false"` + `@search="fetchFn"`。
- `clearable filterable` → `allow-clear show-search`。
- `option-type="button"` 只属于 **a-radio-group**（误用在 a-select 上报 Warning "optionType is only support in RadioGroup"）。
- 初始值用 `undefined` 不用 `null`（antdv select 对 null 处理有坑）。
- 多字段搜索：`:option-filter-prop="['name', 'id']"` 原生 OR 匹配（替代 fzf 依赖）。
- **⚠️ 宽度/布局不能用 scoped class**：`a-select` / `a-input` 的组件根节点是 **Fragment（多根）**，Vue 不会把父组件的
  scoped 样式 `data-v-xxx` 属性打到它们的 DOM 根上 → `.my-select { width: 100px }` 这类 scoped 规则**完全失效**
  （实测：企业名称过长时 select 按内容撑宽、直接把弹窗顶破）。正确写法三选一：
  ```html
  <!-- ① 内联 style（推荐，项目既有写法，如 views/operation/vasConvert/index.vue:45） -->
  <a-select :options="typeOptions" :style="{ width: '100px', flex: '0 0 100px' }" />
  <!-- ② 尺寸挂在自己的 div 上，antd 控件用内联 100% 填满 -->
  <div class="ctl"><a-select :options="opts" :style="{ width: '100%', minWidth: 0 }" /></div>
  <!-- ③ 必须命中 antd 内部元素时用 :deep()（父级选择器必须是自己的元素） -->
  <style scoped>.ctl :deep(.ant-select-content) { text-overflow: ellipsis; }</style>
  ```
  同源问题：`a-empty` / `a-table` / `a-pagination` 等组件根同样拿不到 scope id，尺寸/间距一律别只靠 scoped class。
  （`a-button` 这类单根组件不受影响；已实测验证：SSR 渲染对比 `data-v-*` 属性是否落在组件根元素上。）

### 6.2 a-radio-group / a-checkbox-group
```html
<a-radio-group v-model:value="form.direction" :options="directionOptions" />
<a-radio-group v-model:value="form.scope" :options="scopeOptions" option-type="button" />
<a-checkbox-group v-model:value="config.DisabledFeatures" :options="lowBatteryOptions" />
```
- `:options` 数组最稳；按钮样式 radio 用 `option-type="button"`（**禁 `a-radio-button` 子组件**，官方标注 No recommended；`a-radio :value` 单独写合法）。
- **checkbox 子项无 `value` prop**：手写 `<a-checkbox value="ptz">` group 收集到的是 `true`（`checkedValue` 默认），无法区分 → **必须 `:options`**。

### 6.3 a-cascader
```html
<a-cascader v-model:value="form.path" :options="options" :field-names="{ label, value, children }" change-on-select />
```
- `:props` → `:field-names`；`checkStrictly` 无对应物 → `change-on-select`（任意层级可选）。
- **`multiple` 时 value 是完整路径数组**（多嵌套一层），提交取 `.map(path => path[path.length - 1])` 归一扁平数组。

---

## 7. 日期选择器（a-date-picker / a-range-picker）

```html
<!-- 单日期：v-model 直接是 'YYYY-MM-DD' 字符串 -->
<a-date-picker v-model:value="form.date" value-format="YYYY-MM-DD" format="YYYY-MM-DD" />
<!-- 范围：v-model 直接是 ['YYYY-MM-DD', 'YYYY-MM-DD'] 字符串数组 -->
<a-range-picker v-model:value="queryForm.date" value-format="YYYY-MM-DD" format="YYYY-MM-DD" />
```
- `value-format` 决定 **v-model 绑定的值类型**；`format` 决定 **输入框显示格式**。两者通常相同。
- 不设 `value-format` 时 v-model 值为 dayjs 对象，提交前转换。

### ⚠️ 时间戳场景（编辑回显）
- **禁 `value-format="x"`/`"X"` 用于「编辑回显」**：数字时间戳直接塞 v-model → 崩 `date.isValid is not a function`，连锁 `emitsOptions` 错。
- 正确：v-model 绑 dayjs 对象，回显 `[d.startTime, d.endTime].map(ts => ts ? dayjs(ts) : null)`，提交 `dayjs(x).valueOf()`（毫秒）或 `.unix()`（秒）。
- **例外（合法）**：纯查询表单（初始 null、重置置 null、不回显数字）可用 `value-format="X"` 直接拿秒时间戳提交。

---

### ⚠️ 面板里「月份名」是英文 → dayjs 必须单实例（2026-09-29 已修）

**症状**：DatePicker / RangePicker 的**面板里月份是 `Jan/Feb/…`（英文）**，其它文案（占位符、确定/取消、年份）都是中文；`picker="month"` 时 12 个格全是英文，最显眼。

**根因（不是页面写法问题，改页面 `:locale` 也无效）**：pnpm 布局下同时装了两份 dayjs —— 应用侧 `dayjs@1.11.21`（`main.js`/`App.vue` 用）与 `antdv-next` 内联的 `dayjs@1.11.23`（`@v-c/picker` 用），**两份实例的 locale 注册表互不相通**。
面板月份名的取值链是「`locale.lang.shortMonths` → 回落到该组件那份 dayjs 的 `monthsShort()`」，而 `@v-c/picker` 的 zh_CN locale **没有 `shortMonths`** ⇒ 落到 antdv-next 那份（没有注册过 `zh-cn`）⇒ 回落英文。app 级 `ConfigProvider :locale="zhCN"` 只管其它文案，管不到这条兜底链。

**修法（`vite.config.js`，已落地）**：把 dayjs 别名到同一物理路径，dev 与 build 才真正共用一个实例。仅 `resolve.dedupe: ['dayjs']` **对预打包产物不生效**（实测 `antdv-next.js` 仍内联 1.11.23）。
```js
resolve: {
  alias: { dayjs: fileURLToPath(new URL('./node_modules/dayjs', import.meta.url)) },
  dedupe: ['dayjs'],
},
optimizeDeps: { include: ['dayjs', 'dayjs/locale/zh-cn', 'dayjs/plugin/advancedFormat', 'dayjs/plugin/utc'] },
```
**验证方法**（无需登录）：`npx vite optimize --force` 后，`node_modules/.vite/deps/antdv-next.js` 应出现 `import { t as require_dayjs_min } from "./dayjs.js"`（共享 chunk = 1.11.21）；残留的 `dayjs@1.11.23` 字样只在 `//#region` 路径注释里，不是代码。
**更彻底的替代**（可选）：`package.json` 加 `pnpm.overrides: { "dayjs": "1.11.21" }` 后 `pnpm install`，从依赖树层面只留一份（需改 lockfile）。

---

## 8. a-descriptions / a-timeline / a-steps / a-tabs

### 8.1 a-descriptions
```js
const summaryItems = computed(() => [
  { key: 'name', label: '名称', content: props.data?.name || '—' },
  { key: 'status', label: '状态' },   // 复杂内容放 contentRender
])
```
```html
<a-descriptions :items="summaryItems" :column="2" bordered size="small">
  <template #contentRender="{ item }">
    <template v-if="item.key === 'status'">…</template>
    <template v-else>{{ item.content }}</template>
  </template>
</a-descriptions>
```
- 统一用 `:items` 数组（`a-descriptions-item` 子组件在 skill SFC demo 中合法，但**项目统一数组**）。
- 纯文本项 `content` 字段；复杂渲染用 `#contentRender` 按 `item.key` 分支（要有 v-else 回退）。
- **每行 span 总和必须等于 `:column`**（否则控制台警告 + 布局错乱；末行可用 `span: 4` 整行占满）。
- `content` 是转义渲染（`&nbsp;` 当字面量显示，用普通空格）。

### 8.2 a-timeline
- 用 `:items` 数组 + `#contentRender`；圆点颜色用 `color`。
- 展示字段直接挂到 item 上（**不要模板内 `find` 回查**）。

### 8.3 a-steps
- `a-steps :current :items`（StepItem：`title/content/status/subTitle`）。
- 分步表单：`v-show` 切换步骤（禁 v-if），`validateFields([...])` 按步校验（见 §5.3）。

### 8.4 a-tabs
```html
<a-tabs v-model:active-key="activeKey" destroy-on-hidden type="card" @change="handleChange" />
```
- `v-model:active-key`（禁 `v-model`）；切换事件 `@change`（禁 `@tab-change`，那是 Card 的）。
- **`a-tabs` 无子组件**：标签页用 `:items` 数组（TabItemType：`key/label/content/icon/disabled/closable/destroyOnHidden`）——**`a-tab-pane` 已废弃**（`Tabs.TabPane` deprecated, changed to `items`）。
- **配 Vue 组件内容**：`:items` 的 `content` 字段直接放组件（VueNode，**非函数**）；`content: () => h(Comp)` 函数式不符合类型预期。纯字符串内容才用 `:items` 的 content 字符串。
- 项目统一 `:items` 数组 + `#contentRender` slot 按 `item.key` 分支渲染（v-if/v-else-if 链）。
- `tabPlacement` 取值 `top | end | bottom | start`（**无 `left`/`right`**）。

---

## 9. 其他常用组件

| 组件 | 正确用法 / 关键点 |
|---|---|
| `a-card` | `variant="borderless"` 替代 bordered（废弃）；`hoverable` 替代 shadow="hover"；`body-style` → `:styles="{ body: {...} }"`；**禁 `<a-card :loading>` 承载需要 ref 的渲染内容**（Skeleton 替换 body → ref undefined），用 `<a-spin :spinning>` 包裹 |
| `a-input` | `type="textarea"` → **`a-textarea`**（skill 标注废弃）；`show-word-limit` → `show-count`；前缀/后缀是 `#prefix`/`#suffix` slot（无 `#prepend`/`#append`；`addonBefore`/`addonAfter` 是 prop，标 "use Space.Compact instead"） |
| `a-input-number` | 无 `controls-position`（只有 `controls` boolean 或 `{ upIcon, downIcon }`）；无 `disabled-scientific` |
| `a-switch` | 用 `v-model:checked`；`checked-value`/`un-checked-value`（禁 active-value/inactive-value）；**行内开关调接口**：`:checked` 单向 + `@change` 请求 + 失败回滚重拉（不要 v-model 直绑 row） |
| `a-tooltip` | 内容用 `title`（禁 `content` attr） |
| `a-popconfirm` | `:title` + `@confirm`；**无 `#reference` slot**，直接包裹子元素 |
| `a-empty` | 无 `image-style`，用 `:styles="{ image: {...} }"`；`:image="Empty.PRESENTED_IMAGE_SIMPLE"` 可缩小 |
| `a-divider` | `orientation` 只支持 `horizontal | vertical`（线方向）；**标题位置用 `title-placement="start"`**（禁 `orientation="left"`）；垂直分隔线用 `type="vertical"` |
| `a-transfer` | `:data-source` + `v-model:target-keys` + `#render` **直接接收 item 对象不解构**（`#render="{ item }"` 取到 undefined 报错）；面板类名 `ant-transfer-section`（**不是** `ant-transfer-list`），默认 listWidth 180 会缩成一团 → `:styles="{ section: { width, minHeight } }"` 控尺寸 |
| `a-tree-select` | `:tree-data`（value/title/children）+ `show-search` + `tree-node-filter-prop="title"`（默认按 value 过滤，必须显式 title）+ `tree-default-expand-all` |
| `a-skeleton` | `:paragraph="{ rows: 4 }"` + `active`（禁 `:rows`） |
| `a-spin` | `:spinning` 包裹容器（替代 v-loading） |
| `a-alert` | 无默认 slot，提示文本用 **`title` prop**（禁 `#message` slot）；含按钮/VueNode 用 `#title` slot；`type` 取值 `success | info | warning | error`（**无 `primary`**）；带图标 `show-icon` |
| `a-image` | `:preview` slot / `preview-group`（替代 el-image-viewer） |
| `a-upload` | `v-model:file-list`、`:action`、`:headers`、`:accept`；项目共享上传组件 `@/components/upload/*` |
| `a-segmented` | 分段控制器，直接使用 |
| `a-result` | `status="error"` 等（替代 el-result icon） |
| `a-breadcrumb` / 页头 | 项目统一纯文本 div 面包屑（无 a-breadcrumb 先例） |

### 拖拽排序（a-table 无内置）
- 用 HTML5 原生 draggable（`dragstart`/`dragover`(preventDefault)/`dragenter`/`drop`/`dragend`）。
- 体验优化（必做）：被拖行高亮 + 悬停行插入指示（`row-class-name` 动态 class + `:deep(.drag-source-row td)` / `:deep(.drag-over-row td)` 样式）；先本地换位预览、再请求后端、失败回滚。
- 参考：`operation/activity/packageConfig.vue`。

---

## 10. 高频坑 TOP 汇总

1. **`modal.confirm` 取消不 reject**：只写 `await modal.confirm(...)` 取消也会继续执行 → 用 `onOk` 回调。
2. **`#bodyCell` 解构必须 `record`**，写 `row` 静默空白不报错。
3. **`a-form-item prop` → `name`**，且 name 路径必须匹配 model（平铺别名 = 必填永远失败）。
4. **Form 实例没有 `validateField`（单数）**，写错被 try/catch 吞掉 → "点下一步没反应"。
5. **表格列宽**：有 fixed/ellipsis 时 `minWidth` 失效，用 `width`；总宽超容器必须 `:scroll.x`。
6. **range-picker 编辑回显**：数字时间戳直接塞 v-model 崩 `date.isValid` → 回显 `dayjs(ts)`、提交 `valueOf()`。
7. **`danger="表达式"` 漏冒号**：字面字符串恒真，所有按钮变红 → `:danger`。
8. **`App.useApp()` 漏解构 modal**：运行时点删除才报 `modal is not defined`（诊断不报）。
9. **图标/组件漏 import**：模板用了没导入 → 运行时 ReferenceError 连锁 `emitsOptions` 错。
10. **`a-transfer #render` 解构**：`#render="{ item }"` 取到 undefined，直接用 `#render="record"`。
11. **表格行单选/多选**：不要手写 `<a-radio :checked>` / 手动高亮模拟 → 用内置 `:row-selection`。
12. **`option-type` 只属于 `a-radio-group`**：误写到 `a-select` 上控制台报 `optionType is only support in RadioGroup`。
13. **a-table 纯数据列必须写 `dataIndex`**：只写 `key` 单元格读 `record[undefined]` 静默空白；a-table 上不要写 `v-model:current`/`v-model:pageSize`。
14. **a-tabs 配 Vue 组件**：`:items` 的 `content` 是 VueNode 非函数（`content: () => h(Comp)` 不符合类型预期）；drawer 的 `:mask` 是 `boolean | { blur }`（无 `closable` 字段）。
15. **`defineModel()` 未命名 = `modelValue`**：父组件 `v-model:show` 绑定不到，弹窗永远打不开 → `defineModel('show', ...)`。
16. **a-select value 不能是对象**（`===` 比较无法选中/回显）；初始值用 `undefined` 不用 `null`。
17. **rowSelection 必须 computed 包整个对象**：模板对象字面量内 ref 不解包 → 预选/清空不回显。
18. **a-cascader `multiple` value 是完整路径数组**：提交 `.map(path => path[path.length - 1])`。
19. **a-tag `color` 写 `primary`/`info` 静默黑灰**：用 `blue`/`default` 等预设色或合法色值。
20. **`h(Comp, props, children)` children 必须函数式**：防 "Non-function value encountered for default slot"。

---

## 11. 常用代码骨架

### 列表页
```html
<a-table :data-source="list" :columns="columns" :loading="loading" bordered
  row-key="id" :scroll="{ x: 1200 }" :pagination="tablePagination">
  <template #bodyCell="{ column, record }">
    <template v-if="column.key === 'name'">{{ record.name }}</template>
    <template v-else-if="column.key === 'action'">
      <a-button type="link" size="small" class="p-0" @click="handleEdit(record)"><template #icon><EditOutlined /></template>编辑</a-button>
    </template>
  </template>
</a-table>
```

### 弹窗表单
```html
<a-modal v-model:open="visible" title="添加" :width="520" :mask="{ closable: false }" destroy-on-hidden>
  <a-form ref="formRef" :model="form" :rules="rules" layout="vertical">
    <a-form-item label="名称" name="name" required>
      <a-input v-model:value="form.name" />
    </a-form-item>
  </a-form>
  <template #footer>
    <a-button @click="visible = false"><template #icon><CloseOutlined /></template>取消</a-button>
    <a-button type="primary" :loading="loading" @click="handleSubmit"><template #icon><CheckOutlined /></template>确定</a-button>
  </template>
</a-modal>
```

---

## 12. 检查命令（编码/审查后必跑）

```bash
# 1. element-plus 残留（应零匹配，CSS 类名 .el- 除外）
grep -rn "el-alert\|el-button\|el-card\|el-dialog\|el-drawer\|el-form\|el-input\|el-select\|el-table\|el-tag\|el-tabs\|el-tooltip\|el-upload\|el-icon\|ElMessage\|ElMessageBox\|element-plus\|v-loading" src/views/<模块> src/components

# 2. 废弃 API（应零匹配）
grep -rn "minWidth\|:bordered=\"false\"\|:mask-closable\|#message\|image-style\|controls-position\|remote-method\|span-method\|a-table-column\|a-select-option\|a-descriptions-item\|validateField\b\|v-model:visible\|active-value\|inactive-value\|content-position\|#empty\b\|a-tab-pane\|type=\"textarea\""

# 3. 可疑写法（人工核对）
grep -rn "color=\"primary\"\|color=\"info\"\|danger=\"\|a-tag size\|after-open-change\|@update:open\|value-format=\"x\"\|h('a-"

# 4. 图标混用（应零匹配）
grep -rn "@ant-design/icons-vue\|@element-plus"
```

- `GetDiagnostics` 0 错误。
- 组件写法逐一对照本文档各节 + `antdv` MCP 服务器查询。

---

## 13. 迁移状态（背景摘要）

- 前端 `src/views` + `src/components` 已**全部**完成 element-plus → antdv-next 迁移（2026-08-28 清零）。
- 验证方式：上述检查命令 4 组 grep 全项目零匹配（element-plus 残留仅剩注释内说明文字）。
- 公共组件已切换 `components-antd` 版；`main.js` 移除 `app.use(ElementPlus)`；`package.json` 移除 `element-plus`、`@element-plus/icons-vue`。
- 构建验证：`pnpm run build:prod` 通过。

---

## 14. 迁移 Checklist（新页面 / 新组件自查）

- [ ] 总则：一次性迁移，不写兼容层（不搞 `visible`+`open` 双 prop、不留 `v-model:visible`、不混 `ElMessage`）
- [ ] `a-table`：`:columns` + `#bodyCell(record)` + `:scroll.x` + 内置分页；纯数据列有 `dataIndex`；序号列 bodyCell 渲染 `index+1`
- [ ] 弹窗 `v-model:open` + `destroy-on-hidden` + `:mask="{closable:false}"`（不用废弃 `:mask-closable`）
- [ ] 输入框不再手写 `trim()` 兜底（全局已默认清理首尾空格，见 §1.7）；确需保留空格处有 `data-no-trim` + 注释
- [ ] 打开初始化 `watch(visible, val => { if (val) onOpen() })`
- [ ] `a-form-item` 用 `name`（非 `prop`），路径与 model 一致；validator 返回 Promise
- [ ] 日期绑字符串用 `value-format="YYYY-MM-DD"`；时间戳场景绑 dayjs 提交 `valueOf()`/`.unix()`
- [ ] `App.useApp()` 解构 `{ message, modal }`；确认操作用 `modal.confirm({ onOk })`
- [ ] 按钮全部带 icon（`<template #icon>`），图标从 `@antdv-next/icons` import；`:danger`/`:loading` 等布尔属性带冒号
- [ ] 操作列按钮组用 `a-space :size="8"` 合并；搜索框+按钮用 `a-space-compact` 拼接
- [ ] `a-select`/`a-radio-group`/`a-checkbox-group`/`a-cascader` 用 `:options`
- [ ] `a-tabs` 用 `:items`（无 `a-tab-pane`）；`a-descriptions` 用 `:items`（span 总和 = column）
- [ ] 废弃 API 清零（§1.2 表格逐行核对）
- [ ] `GetDiagnostics` 0 错误 + §12 检查命令 grep 零匹配

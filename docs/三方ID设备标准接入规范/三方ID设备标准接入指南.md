# 三方 ID 设备标准接入指南

> **面向对象：设备厂商 / 方案商的固件开发人员**
> 适用范围：三方 ID 设备通过 **蓝牙（BLE）**、**4G（MQTT）** 或 **WiFi（规划中）** 接入平台
> **本文只讲设备侧要做什么。** APP 解析、平台管理后台的操作不在本文范围。
> 文档版本：v2.0（2026-12-05）

---

## 目录

| 部分 | 内容 |
|---|---|
| [第 0 部分 通用](#第-0-部分-通用) | 方式选型、身份模型、物模型、平台登记 |
| [第 1 部分 蓝牙（BLE）](#第-1-部分-蓝牙ble) | 广播格式、GATT 协议、验收 |
| [第 2 部分 4G（MQTT）](#第-2-部分-4gmqtt) | 连接、注册、Topic、报文、验收 |
| [第 3 部分 WiFi](#第-3-部分-wifi规划中) | 规划中 |
| [附录](#附录) | 名词解释、对接前确认清单 |

> 读法：先看 0.2 确定走哪条路线，再只读对应那一部分（1 或 2）。两部分自包含。

---

# 第 0 部分 通用

## 0.1 文档说明

### 0.1.1 版本记录

每次修订在表格 **最上面** 新增一行。

| 版本 | 日期 | 更新内容 |
|---|---|---|
| v2.0 | 2026-12-05 | 重构为「通用 + 蓝牙 + 4G」三段式；按固件视角精炼，移除 APP / 平台操作类内容；BLE 广播改为 `0xFF` + `0x16` 两段布局，删除 `0xF0`；2.0 之前的 MQTT license 模型已废弃。 |
| v1.2 | 2026-12-05 | BLE 广播布局重写：`0xF0`+`0x16`+`0xFF` 三段改为两段；新增长度预算公式。 |
| v1.1 | 2026-12-04 | 纠正 MQTT 身份模型：4G 同属三方 ID，不再使用 license + 密码注册。 |
| v1.0 | 2026-12-04 | 初版。 |

## 0.2 三种接入方式对照

三方 ID 设备接入，本质是 **两个正交维度** 的组合：**身份从哪来** × **数据怎么走**。

| 维度 | 蓝牙（BLE） | 4G | WiFi |
|---|---|---|---|
| 身份来源 | `(productId, uniqueId)` | **同左** | **同左** |
| 身份交给平台的方式 | 广播包携带 | MQTT CONNECT 携带 | 同 4G |
| 数据传输路径 | APP ↔ 设备直连（GATT） | 设备 ↔ 平台 Broker | 同 4G |
| 能力交互载体 | 本地 JSON 命令（`cmd`） | 物模型消息（`method`） | 同 4G |
| 对应章节 | 第 1 部分 | 第 2 部分 | 第 3 部分 |

```mermaid
flowchart TD
    A["三方 ID 设备接入"] --> B{"设备如何与平台通信？"}
    B -->|"APP 近场直连"| C["BLE<br/>第 1 部分"]
    B -->|"设备自己联网"| D{"使用什么网络"}
    D -->|4G 蜂窝| E["4G MQTT<br/>第 2 部分"]
    D -->|WiFi 路由| F["WiFi<br/>第 3 部分（规划中）"]
```

## 0.3 身份模型

三方 ID 设备 **不烧录 license**，只持有两个值：

| 项 | 生成方 | 写入方式 |
|---|---|---|
| `productId` | 平台分配 | 烧录固件 |
| `uniqueId` | **厂商生成** | 写入固件并 **写保护** |

平台内部用这两个值反查出 license 和 did，设备全程不知道 license 的存在：

```text
(productId, uniqueId)   ← 设备持有
      ↓ 平台反查
license                 ← 平台内部生成
      ↓ 平台生成
did                     ← 平台正式设备 ID
```

### 0.3.1 硬约束

| 项 | 要求 |
|---|---|
| `uniqueId` 字符集 | `[A-Za-z0-9_-]`，仅 ASCII |
| `uniqueId` 唯一性 | `(productId, uniqueId)` 组合全局唯一，一台设备一个 |
| `uniqueId` 不可改 | 写入后写保护，恢复出厂也不清除 |
| `productId` | 平台分配，不得自行编造 |
| 大小写 | 敏感，必须与平台登记值逐字节一致 |

> **字符集为什么必须是 ASCII**：4G 设备要把它放进 MQTT 的 Client ID、Username 和 Topic。`/`、`+`、`#`、空格会破坏 Topic 层级。蓝牙侧本来可以放任意字节，但为了双模一致，统一按这条执行。

### 0.3.2 长度约束

| 场景 | 上限 |
|---|---|
| 仅蓝牙 | 由广播空间决定，见 1.3.3 |
| 含 4G / WiFi | 无 MQTT 侧长度硬限，但仍受蓝牙侧约束 |
| 推荐 | ≤ 18 字节 |

## 0.4 物模型与能力项

物模型由平台定稿后下发，**厂商按配置实现，不自行定义**。

| 项 | 说明 |
|---|---|
| 能力项 ID | PascalCase，全局唯一，如 `SprayMode`、`FactoryReset`；一经定稿不得改名 |
| 属性 | 分 **读写** 与 **只读** 两类 |
| 只读属性 | 设备计算后上报，**不得出现在任何写请求中** |
| 服务 | 平台下发调用，设备执行并回真实结果码 |
| 事件 | 设备主动上报，事件 ID 与参数由平台分配 |

> 开始写固件前必须拿到定稿的能力项清单。字段名改了固件就得返工。

## 0.5 平台登记

**量产前必须完成**：平台「外部授权码」页导入本批 `uniqueId`。

| 项 | 要求 |
|---|---|
| 文件 | xlsx / csv，首列列名固定 `uniqueId`，UTF-8 |
| 内容 | 一行一个，不空行、不合并单元格 |
| 单次数量 | ≤ 5000 条，超出分批 |
| 校验 | 本企业内唯一；与广播 / CONNECT 中的值逐字节比对，大小写敏感 |

未完成导入的后果：

| 方式 | 表现 |
|---|---|
| BLE | APP 添加时提示「设备未注册」 |
| 4G | MQTT 认证被拒，设备无法上线 |

## 0.6 多模一致性

同一款产品若同时有蓝牙版和 4G/WiFi 版，**必须** 满足：

1. 两条通道上报完全相同的 `(productId, uniqueId)`；
2. 能力项 ID、默认值、取值范围、读写属性完全一致；
3. 若两侧字段名不同，必须登记映射关系后才能上线；
4. 行为语义一致，例如「休眠」在两种连接下表现相同。

---

# 第 1 部分 蓝牙（BLE）

## 1.1 适用场景

设备通过蓝牙与 APP 近场直连，平台只负责标识登记，不中转控制指令。

**前置条件**：

| 条件 | 说明 |
|---|---|
| 已获得 `productId` | 向平台申请，烧录固件 |
| 已定义 `uniqueId` | 写入设备并写保护 |
| 固件支持 BLE 广播 | 能按 1.3 发出 `0xFF` + `0x16` 两段 |
| 固件实现交互协议 | 能按 1.5～1.8 收发 JSON 命令 |
| 已定稿物模型 | 属性 / 服务 / 事件按平台配置实现 |
| uniqueId 已导入 | 量产前完成 |

**厂商交付物**：

| 环节 | 交付物 |
|---|---|
| 产品对接 | productId 烧录进固件 |
| 设备标识 | uniqueId 规则说明 + 写入方式 |
| 广播 | 广播自测报告 |
| 交互协议 | 协议实现说明 + 联调抓包 |
| 登记 | 唯一标识导入成功记录 |

## 1.2 接入流程

```mermaid
flowchart TD
    A["1. 申请产品<br/>获得 productId"] --> B["2. 定义 uniqueId<br/>写入设备并写保护"]
    B --> C["3. 烧录 productId<br/>固定 authType=0x10"]
    C --> D["4. 按 1.3 实现两段广播"]
    D --> E["5. 按 1.5~1.8 实现 JSON 协议"]
    E --> F["6. 平台导入 uniqueId"]
    F --> G["7. APP 扫描添加<br/>联调验收"]
```

> 顺序不能颠倒：第 6 步未完成就量产，设备在 APP 中会被判「设备未注册」。

## 1.3 广播包格式

### 1.3.1 为什么不用自定义 AD type

iOS 的 CoreBluetooth **不提供原始广播字节**，只暴露固定的几个字段。未分配的 AD type（例如 `0xF0`）在 Android 上能读到，在 iOS 上被直接丢弃。

| AD type | 内容 | Android | iOS |
|---|---|:---:|:---:|
| `0xFF` | Manufacturer Data | ✅ | ✅ |
| `0x16` | Service Data（须带 UUID） | ✅ | ✅ |
| `0x09` | 设备名称 | ✅ | ✅ |
| `0xF0` | 未分配类型 | ✅ | ❌ |

因此广播只用 `0xFF` 与 `0x16`，**不得使用 `0xF0`**。

### 1.3.2 两段布局

```text
ADV_IND
  Flags    02 01 06
  0xFF     len | FF | 48 4D | productId

SCAN_RSP
  0x16     len | 16 | 24 18 | authType | uniqueId
  0x09     len | 09 | 蓝牙名称
```

| 段 | 承载内容 | 所在包 |
|---|---|---|
| `0xFF` | Company ID `0x4D48` + `productId` | ADV_IND |
| `0x16` | Service UUID `0x1824` + `authType` + `uniqueId` | SCAN_RSP |
| `0x09` | 蓝牙名称 | SCAN_RSP |

### 1.3.3 长度预算

ADV_IND 与 SCAN_RSP **各自最多 31 字节，不能跨包**：

```text
ADV_IND    Flags(3) + 0xFF 段(4 + n) ≤ 31
           n = productId 字节数

SCAN_RSP   (L + 2) + (5 + m) ≤ 31
           L = 名称字符数
           m = uniqueId 字节数
           （5 = len 1 + type 1 + UUID 2 + authType 1）
```

固件只需守两条：

```text
① 名称字符数 + uniqueId 字节数 ≤ 24
② productId 字节数 ≤ 27
```

> 名称每多 1 个字符，uniqueId 就少 1 字节可用。

### 1.3.4 完整示例

`productId = PVkIAz47RC7Z4RGw`（16 字节），`uniqueId = QEBHMY261205ZZZZ`（16 字节），名称 `xm_123`（6 字符）：

```text
ADV_IND
  02 01 06
  13 FF 48 4D 50 56 6B 49 41 7A 34 37 52 43 37 5A 34 52 47 77

SCAN_RSP
  14 16 24 18 10 51 45 42 48 4D 59 32 36 31 32 30 35 5A 5A 5A 5A
  08 09 78 6D 5F 31 32 33
```

`0xFF` 拆解：

| 字节 | 含义 |
|---|---|
| `13` | len = 19（type 1 + Company ID 2 + productId 16） |
| `FF` | Manufacturer Data |
| `48 4D` | Company ID `0x4D48`（ASCII `HM`） |
| `50 … 77` | productId，16 字节 |

`0x16` 拆解：

| 字节 | 含义 |
|---|---|
| `14` | len = 20（type 1 + UUID 2 + authType 1 + uniqueId 16） |
| `16` | Service Data |
| `24 18` | Service UUID `0x1824`，**小端** |
| `10` | authType |
| `51 … 5A` | uniqueId，16 字节 |

占用核算：

| 包 | 内容 | 合计 |
|---|---|---|
| ADV_IND | Flags 3 + `0xFF` 20 | **23 / 31** |
| SCAN_RSP | `0x16` 21 + 名称 8 | **29 / 31** |

### 1.3.5 各字段规则

**Company ID（`0xFF` 段前 2 字节）**

| 项目 | 要求 |
|---|---|
| 值 | 固定 `0x4D48` |
| 空中字节 | 小端，写 `48 4D` |
| 性质 | AD 结构自带字段，**不算数据内容** |

**productId（`0xFF` 段 payload）**

| 项目 | 要求 |
|---|---|
| 位置 | Company ID 之后的 **全部字节**，不设长度字段 |
| 编码 | ASCII，字母 + 数字 |
| 来源 | 平台分配，不得自行编造 |
| **禁止** | **不得在 payload 里重复写 `HM`**。Company ID 已在结构头，再写一遍会让读取方多出两个字节，productId 直接错位 |

**Service UUID（`0x16` 段）**

| 项目 | 要求 |
|---|---|
| 值 | 固定 `0x1824`，全产品一致 |
| 空中字节 | 小端，写 `24 18`；写成 `18 24` 会被解析成 `0x2418` |
| **禁止** | 不得用 MAC 或任何与单台设备相关的值填充。此前固件取 MAC 前两字节填这里，导致每台设备 UUID 不同，必须改掉 |

**authType（`0x16` 段第 1 字节）**

| 项目 | 要求 |
|---|---|
| 值 | 固定 `0x10`，当前唯一支持值 |
| 生成方式 | 固件固定写入 |

**uniqueId（`0x16` 段剩余字节）**

| 项目 | 要求 |
|---|---|
| 位置 | authType 之后的 **全部字节**，不设长度字段 |
| 长度 | 1 ≤ m ≤ 18（受「名称字符数 + m ≤ 24」约束） |
| 编码 | ASCII，字符集 `[A-Za-z0-9_-]` |
| 一致性 | 必须与平台导入的值逐字节一致 |

### 1.3.6 必守的四条

1. `authType` 固定 `0x10`，位于 `0x16` 段 value 的**第一个字节**；
2. `uniqueId` 紧随其后，占该段**剩余全部字节**；
3. `0xFF` 段 payload **只放 productId**，不得重复写 `HM`；
4. ADV_IND 与 SCAN_RSP 各自 ≤ 31 字节，满足「名称字符数 + uniqueId 字节数 ≤ 24」。

## 1.4 蓝牙名称

| 项目 | 要求 |
|---|---|
| 长度 | ≤ 6 字符 |
| 字符集 | ASCII，推荐 `[A-Za-z0-9_]` |
| 示例 | `xm_123` |
| 作用 | 用户辨识用；**不参与设备识别，不作为授权依据** |

> 名称会挤占 SCAN_RSP 空间，直接压缩 uniqueId 可用长度。

## 1.5 GATT 通道与帧格式

### 1.5.1 通道与参数

| 项 | 要求 |
|---|---|
| 写入通道 | 特征值 `FFE5`（write without response） |
| 通知通道 | 特征值 `FFE6` |
| MTU | 247，不低于此值 |
| 单帧上限 | **244 字节**（含帧尾） |
| 字符编码 | UTF-8 |

### 1.5.2 帧格式

每条消息是一行 JSON，**必须以 `\n`（0x0A）结尾**；缺帧尾设备不响应。

```text
请求：{"cmd":"<命令名>","req_id":N,"data":{…}}
回复：{"cmd":"<命令名>","req_id":N,"code":0,"data":{…}}
```

| 字段 | 说明 |
|---|---|
| `cmd` | 命令名，snake_case，如 `get_config`、`set_spray_mode` |
| `req_id` | APP 分配，会话内自 1 递增；**回复必须回带相同值** |
| `code` | 结果码，`0` 为成功 |
| `data` | 业务数据；属性名用 PascalCase，与物模型字段名一致 |

### 1.5.3 响应规则

1. 必须回带请求的 `cmd` 与 `req_id`；
2. **必须逐字段回显** 请求 `data` 中的每个字段，键名与值完全一致；缺字段或值不同都会判为「回复与请求不一致」；
3. 允许附加只读字段；
4. 只读字段不得出现在任何请求的 `data` 中。

## 1.6 命令命名与分组

| 类型 | 命名 | 说明 |
|---|---|---|
| 读 | `get_<分组>` | `data` 为空对象 `{}`，回复携带该分组全部属性 |
| 写 | `set_<属性>` | `data` 携带要改的字段，回复回显同样字段 |
| 复位 | `reset_config` | 无参数，配置恢复默认值，**不重启链路** |

**分组原则**：保证 **单条回复 ≤ 244 字节**。属性多的产品拆成多条读命令。

> 例：12 个属性拼一帧 318 字节，超限，需拆成 `get_config`（基础组）与 `get_spray_config`（喷雾组）。

## 1.7 交互约束

| 项 | 约定 |
|---|---|
| 并发 | 同一时刻只允许 **一条在途命令** |
| 超时 | 设备须在 **5 秒**内回复，超时视为无响应 |
| 帧尾 | 每条消息必须以 `\n` 结尾 |
| 对象类型 | `object` 属性按**整段替换**，不接受字段级增量修改 |
| 状态上报 | 是否支持主动上报由产品定义；不支持时状态仅在连接期间可读 |
| 休眠 | 若有休眠态，**休眠不得断开蓝牙**，命令照常收发 |
| 重连 | 必须实现断连自动重连 |

## 1.8 错误码

| `code` | 含义 |
|---|---|
| `0` | 成功 |
| `1` | 帧格式错误（JSON 解析失败，或缺 `cmd` / `req_id` / `data`） |
| `2` | 命令不支持 |
| `3` | 参数不合法（越界、类型不符、字段组合与模式不匹配） |
| `4` | 参数缺失 |
| 其他 | 保留 |

- `code != 0` 时 **不得携带 `data`**；
- 错误码语义一经定稿不得变更。

## 1.9 添加后的设备行为

| 规则 | 说明 |
|---|---|
| 持续广播 | 添加后必须继续广播正确 `uniqueId`，APP 靠它匹配附近设备 |
| 一设备一身份 | 不可复用、不可批量相同 |
| 独占绑定 | 同一时刻只能被一个账号绑定；被占用时应能被识别为「已被绑定」 |
| 解绑后可重加 | 解绑后设备仍需正常广播 |
| 连接后 | 按 1.5～1.8 完成属性读取、命令下发与结果回传 |

## 1.10 验收清单

**广播**

- [ ] `0xFF` 段 = Company ID `0x4D48`（空中 `48 4D`）+ productId；
- [ ] payload 中**未重复写入 `HM`**；
- [ ] `0x16` 段 = UUID `0x1824`（空中 `24 18`）+ `authType=0x10` + `uniqueId`；
- [ ] 已删除 `0xF0` 段；
- [ ] UUID 为固定常量，未使用 MAC 填充；
- [ ] 名称 ≤ 6 字符，且「名称字符数 + uniqueId 字节数 ≤ 24」；
- [ ] ADV_IND 与 SCAN_RSP 各自 ≤ 31 字节。

**身份**

- [ ] `uniqueId` 已写入并写保护，与平台导入值逐字节一致；
- [ ] `productId` 为平台分配值。

**协议**

- [ ] GATT 通道 `FFE5` / `FFE6`，MTU ≥ 247；
- [ ] 每条消息以 `\n` 结尾；
- [ ] 回复逐字段回显，`cmd` / `req_id` 正确回带；
- [ ] 单帧 ≤ 244 字节，超长属性已拆分组；
- [ ] 5 秒超时符合约定；同一时刻只有一条在途命令；
- [ ] `code != 0` 时不带 `data`。

**链路**

- [ ] 休眠态不断链、命令照常收发（若有休眠）；
- [ ] 断连自动重连可用。

## 1.11 常见问题

| 现象 | 优先排查 |
|---|---|
| APP 提示「设备未注册」 | uniqueId 是否已导入；广播值与导入值是否逐字节一致 |
| APP 提示「已被其他账号绑定」 | 设备已被绑定，需原账号解绑 |
| 扫描不到设备 | Company ID 是否为 `0x4D48`；UUID 空中是否 `24 18`；是否仍在用 `0xF0`；是否超 31 字节 |
| iOS 读不到 uniqueId | `0x16` 段是否带 UUID；UUID 是否写反成 `18 24`；uniqueId 是否被误放进 `0xF0` |
| 读到的 productId 多两个字节 | 固件在 `0xFF` payload 里重复写了 `HM` |
| 设备连上但零回复 | 帧尾 `\n` 是否缺失；`cmd` 是否拼错 |
| 判为「回复与请求不一致」 | 是否逐字段回显；键名大小写是否一致 |
| 长属性读取失败 | 回复是否超过 244 字节，需拆分读命令 |
| 断连后无法重连 | 是否实现了自动重连；广播是否仍在持续 |

---

# 第 2 部分 4G（MQTT）

## 2.1 适用场景

设备自带联网能力，通过 MQTT 与平台交互。身份同属三方 ID：**不烧录 license**，只烧录 `productId` 并写入 `uniqueId`。

```text
MQTT CONNECT（Client ID / Username 携带 productId + uniqueId）
  → 平台反查 license，校验设备已登记
  → 订阅注册应答 → 发布注册请求
  → 收到 did / companyID / productID
  → 拼正式 Topic → 业务收发
```

**必须用 `productId` 限定 Client ID**：`uniqueId` 只保证同一产品内唯一，跨产品可能撞号。

**前置条件**：

| 条件 | 说明 |
|---|---|
| 已获得 `productId` | 烧录固件 |
| 已写入 `uniqueId` | 写保护 |
| uniqueId 已导入 | 量产前完成，否则认证被拒 |
| 已定稿物模型 | 属性 / 服务 / 事件按平台配置实现 |

## 2.2 接入清单

固件至少要完成 10 件事：

1. 确认本批设备的 `uniqueId` 已在平台导入；
2. 连接 Broker：测试环境 `tcp://mqtt-test.smartcloudcon.com:1883`；
3. MQTT CONNECT 填：Client ID = `{productId}:{uniqueId}`，Username = `dev:{productId}:{uniqueId}`，MQTT 3.1.1，Keep Alive 60，Clean Session false，不设 LWT；
4. CONNACK 成功后先订阅 `down/{productId}/{uniqueId}/sys/register/reply`；
5. 发布注册请求到 `up/{productId}/{uniqueId}/sys/register`；
6. 从应答取并保存 `did`、`companyID`、`productID`；
7. `companyID` → `{cid}`，`productID` → `{aid}`；
8. 追加订阅设备级 biz、设备级广播、产品级广播、企业级广播；
9. 属性上报/应答发 `up/{cid}/{aid}/{did}/biz`，事件发 `up/{cid}/{aid}/{did}/event`；
10. 主循环持续处理收包、Keep Alive、QoS1 重传、断线重连、重复消息去重。

> 完成第 3 步只表示认证成功；收到注册应答并完成第 8 步后才能正常收发业务。

## 2.3 连接参数

| 参数 | 值 | 说明 |
|---|---|---|
| Broker（测试） | `tcp://mqtt-test.smartcloudcon.com:1883` | 必须用域名，不要写死 IP |
| Broker（生产） | `ssl://<平台域名>:8883` | 见 2.4 |
| `productId` | 平台分配 | 参与拼 Client ID / Username |
| `uniqueId` | 厂商写入 | 字符集 `[A-Za-z0-9_-]` |
| Client ID | `{productId}:{uniqueId}` | 全局唯一，**不能只写 uniqueId** |
| Username | `dev:{productId}:{uniqueId}` | 必须与 Client ID 完全对应 |
| Password | 空，或产品级密钥 | 见 2.3.2 |
| MQTT 版本 | 3.1.1 | 可用 5.0，推荐 3.1.1 |
| Keep Alive | 60 秒 | 允许 30～300 |
| Clean Session | false | MQTT 5 对应 Clean Start=false |
| LWT | 不设置 | CONNECT 时还没有 did |
| QoS | 0 或 1 | **禁止 QoS2** |

### 2.3.1 拼装示例

```text
productId = PROD001
uniqueId  = ABCDEFGHIJKLMN

Broker       = tcp://mqtt-test.smartcloudcon.com:1883
Client ID    = PROD001:ABCDEFGHIJKLMN
Username     = dev:PROD001:ABCDEFGHIJKLMN
Password     = （空 / 产品级密钥）
MQTT Version = 3.1.1
Keep Alive   = 60
CleanSession = false
LWT          = none
```

常见错误：

```text
Client ID = ABCDEFGHIJKLMN              # 错：漏 productId，跨产品撞号
Username  = dev:ABCDEFGHIJKLMN          # 错：必须与 Client ID 完全对应
Client ID = dev:PROD001:ABC...          # 错：Client ID 不能带 dev:
uniqueId  = ABC/DEF                     # 错：含 / 会破坏 Topic 层级
Broker 使用固定 IP                      # 错：丧失调度，生产 TLS 校验也会失败
```

### 2.3.2 认证强度（待平台确认）

`uniqueId` 在 BLE 广播中是明文公开的，仅凭 `(productId, uniqueId)` 理论上可被冒用。三种方案：

| 方案 | 固件成本 | 说明 |
|---|---|---|
| **A. 不设密码**（当前默认） | 无 | Password 留空；适用于低风险消费设备 |
| **B. 产品级密钥 `productKey`** | 产测多烧一个产品级常量 | **推荐**；不增加每台工序 |
| **C. 设备级密钥 `deviceSecret`** | 每台一个 | 等同换名的 license，与三方 ID 初衷冲突 |

> 本文默认按 A 书写。平台确认采用 B 或 C 后，Password 按对应方案填写。

## 2.4 生产环境 TLS

```text
Broker Host      = 平台提供的生产域名（不要写死 IP）
Broker Port      = 8883
TLS              = enabled，最低 TLS 1.2
CA Certificate   = 平台指定的根 / 中间 CA
SNI              = Broker Host
Verify Peer      = true
Verify Hostname  = true
```

三点必须注意：

1. **禁止** 用「信任所有证书」绕过握手失败；
2. 握手前设备时间必须基本正确（RTC / NTP / 蜂窝授时），否则证书被判未生效或已过期；注册应答的 `serverTime` 在握手之后才拿到，**不能替代** 设备时钟；
3. 设备要能更新 CA（固件升级更新证书包，或预置新旧两张），以应对平台换证。

> TLS 失败时 CONNECT 还没发出，应按 TLS 问题排查，不是查凭据。

## 2.5 连接与注册

### 2.5.1 调用顺序

```text
网络就绪
  → DNS 解析 Broker 域名
  → 建立 TCP；生产环境完成 TLS 握手与证书校验
  → 初始化 MQTT Client
  → 设置 Client ID / Username / Password / Keep Alive / Clean Session
  → 发送 CONNECT
  → 收到 CONNACK code=0
  → 订阅 down/{productId}/{uniqueId}/sys/register/reply
  → 收到 SUBACK
  → 发布注册请求到 up/{productId}/{uniqueId}/sys/register
  → 轮询等待注册应答
  → 保存 companyID / productID / did
  → 拼正式 Topic 并订阅
  → 进入业务循环
```

**顺序不能颠倒**：必须先订阅注册应答再发布注册请求，否则应答快时可能丢失。

### 2.5.2 三层成功判据

| 层级 | 成功标志 | 还不能说明什么 |
|---|---|---|
| TCP / TLS | Socket 已连接，握手成功 | 用户名密码是否正确 |
| MQTT | 收到 `CONNACK code=0` | 是否已取得 did |
| 平台业务 | 收到注册应答并完成正式订阅 | 才能收发物模型与业务消息 |

### 2.5.3 注册超时与重试

1. 发布后等待 5～10 秒；
2. 超时保持连接并重发；
3. 退避 1、2、4、8、16、30 秒；
4. 每次重连成功都重新注册；
5. 注册是幂等操作；
6. 注册成功后不要再发 `online` / `offline` / 自定义心跳。

## 2.6 Topic 规范

### 2.6.1 结构

```text
up/{productId}/{uniqueId}/sys/register   注册阶段：还没有 did
up/{cid}/{aid}/sys/bootstrap             产品级系统服务
up/{cid}/{aid}/{did}/biz                 设备级业务
down/...                                 平台下行，规则相同
```

| 变量 | 含义 | 来源 |
|---|---|---|
| `{productId}` | 产品级标识 | 平台分配 |
| `{uniqueId}` | 设备唯一标识 | 厂商写入 |
| `{cid}` | 企业/租户 ID | 注册应答 `companyID` |
| `{aid}` | 产品/应用 ID | 注册应答 `productID` |
| `{did}` | 平台正式设备 ID | 注册应答 `did` |

所有值原样使用，不得改大小写、加前后缀。发布 Topic 不得含 `+` 或 `#`。

> **一个设备的全部业务只走一个 `biz` Topic**，业务类型由 Payload 的 `method` 区分，`biz` 后不要拼能力标识符。

### 2.6.2 上行 Topic

| Topic | QoS | 用途 |
|---|:---:|---|
| `up/{productId}/{uniqueId}/sys/register` | 1 | 注册 |
| `up/{cid}/{aid}/sys/bootstrap` | 1 | 查询接入地址 |
| `up/{cid}/{aid}/sys/timesync` | 0 | 请求服务器时间 |
| `up/{cid}/{aid}/{did}/biz` | 0/1 | 属性上报、查询配置、下发应答 |
| `up/{cid}/{aid}/{did}/event` | 1 | 事件上报 |
| `up/{cid}/{aid}/{did}/broadcast/ack` | 1 | 广播回执 |

### 2.6.3 下行 Topic

| Topic | QoS | 用途 |
|---|:---:|---|
| `down/{productId}/{uniqueId}/sys/register/reply` | 1 | 注册应答 |
| `down/{cid}/{aid}/sys/bootstrap/reply` | 1 | 接入地址应答 |
| `down/{cid}/{aid}/sys/timesync/reply` | 0 | 时间同步应答 |
| `down/{cid}/{aid}/{did}/biz` | 1 | 设置属性、调用服务、平台通知 |
| `down/{cid}/{aid}/{did}/broadcast/notice` | 1 | 设备级广播 |
| `down/{cid}/{aid}/broadcast` | 1 | 产品级广播 |
| `down/{cid}/broadcast` | 1 | 企业级广播 |

### 2.6.4 订阅清单

CONNECT 后只订阅：

```text
down/{productId}/{uniqueId}/sys/register/reply
```

注册成功后订阅：

```text
down/{cid}/{aid}/sys/bootstrap/reply
down/{cid}/{aid}/sys/timesync/reply
down/{cid}/{aid}/{did}/biz
down/{cid}/{aid}/{did}/broadcast/notice
down/{cid}/{aid}/broadcast
down/{cid}/broadcast
```

**禁止订阅**：`down/#`、`down/{cid}/{aid}/#`、`up/#`、`$share/...`

## 2.7 报文规范

### 2.7.1 公共字段

Payload 直接是 JSON 对象，**没有外层信封**。

| 字段 | 类型 | 说明 |
|---|---|---|
| `method` | string | 消息类型，全小写，区分大小写 |
| `seq_id` | int | 请求序号，**整数**；应答原样回带 |
| `did` | string | 设备 ID；注册请求本身不带 |
| `timestamp` | int64 | UTC 毫秒时间戳 |
| `code` | int | 仅应答中出现，`0` 成功 |

应答配对规则：`method` 与请求相同，`seq_id` 与请求相同，额外带 `code`。

| 场景 | 方向 | `method` | 能力 ID 字段 |
|---|---|---|---|
| 属性上报 | 上行 biz | `report_property_current_list` | `property_id_list[].property_id` |
| 平台设置属性 | 下行 biz | `set_property_capability` | `property_id` |
| 平台查询属性 | 下行 biz | `get_property_capability` | `property_id` |
| 平台调用服务 | 下行 biz | `execute_service` | `service_id` |
| 平台通知 | 下行 biz | `notice_reset` 等 | — |
| 事件上报 | 上行 event | `device_event_report` | `event_id` |

### 2.7.2 注册

**请求** —— `up/{productId}/{uniqueId}/sys/register`，QoS1

```json
{
  "method": "register",
  "seq_id": 1,
  "init_flag": 0,
  "productId": "PROD001",
  "uniqueId": "ABCDEFGHIJKLMN",
  "api_version": "",
  "sdk_version": "",
  "country_code": "CN",
  "mac_addr": ""
}
```

| 字段 | 必填 | 说明 |
|---|:---:|---|
| `method` | 是 | 固定 `register` |
| `seq_id` | 是 | 非 0 整数 |
| `init_flag` | 是 | `0`=正常上线；`1`=恢复出厂后初次注册 |
| `productId` | 是 | 与 CONNECT 中一致 |
| `uniqueId` | 是 | 与 CONNECT 中一致 |
| `api_version` / `sdk_version` | 否 | 暂无填 `""` |
| `country_code` | 否 | 如 `CN` |
| `mac_addr` | 否 | 可填 `""` |

> `license`、`did`、`ctei`、`passwd` **设备不要填**：平台已通过 `productId + uniqueId` 反查出 license 和 did。

**应答** —— `down/{productId}/{uniqueId}/sys/register/reply`

```json
{
  "did": "deviceid",
  "companyID": "company001",
  "productID": "PROD001",
  "serverTime": 1792403756049,
  "keepAlive": 60
}
```

| 字段 | 处理 |
|---|---|
| `did` | 保存为正式设备 ID |
| `companyID` | 存为 `{cid}` |
| `productID` | 存为 `{aid}` |
| `serverTime` | 可作首次粗校时 |
| `keepAlive` | 建议保活秒数 |

> 三个值都有效才能拼正式 Topic。

### 2.7.3 属性上报

`up/{cid}/{aid}/{did}/biz`

```json
{
  "method": "report_property_current_list",
  "seq_id": 10001,
  "did": "deviceid",
  "timestamp": 1792403756049,
  "property_id_list": [
    { "property_id": "SprayMode", "property_param": { "value": 0 } },
    { "property_id": "GearLevel", "property_param": { "value": 2 } }
  ]
}
```

`property_param` 形状：

| 能力类型 | 写法 |
|---|---|
| 标量（boolean / enum / int） | `{"value": <值>}` |
| 结构（struct） | 字段对象，如 `{"StartTime":28800,"EndTime":72000}` |
| 数组（array） | `{"value": [...]}` |

> ⚠️ **待平台确认**：标量与数组能力项的 `property_param` 键名以平台下发的物模型为准。本文默认 `{"value": …}`。

平台应答：`{"method":"report_property_current_list","seq_id":10001,"did":"deviceid","code":0}`

### 2.7.4 平台设置属性

`down/{cid}/{aid}/{did}/biz`，只带要改的字段

```json
{
  "method": "set_property_capability",
  "seq_id": 20001,
  "did": "deviceid",
  "timestamp": 1792403756049,
  "property_id": "SprayMode",
  "property_param": { "value": 1 }
}
```

执行后向上行 `biz` 应答：

```json
{ "method": "set_property_capability", "seq_id": 20001, "did": "deviceid", "code": 0 }
```

然后 **必须** 重新读取实际生效值，用新 `seq_id` 上报 `report_property_current_list`：

```text
下发 → 校验 → 写入 → 应答 code → 回读实际值 → 上报 → 平台确认
```

规则：

1. 上报的是读回的**实际值**，不能复制下发值；
2. 失败应答真实非 0 `code`，不得伪报成功；
3. 不要自创 `biz/reply` 之类 Topic，应答和上报都发上行 `biz`。

### 2.7.5 平台调用服务

```json
{
  "method": "execute_service",
  "seq_id": 20002,
  "did": "deviceid",
  "timestamp": 1792403756049,
  "service_id": "FactoryReset",
  "service_param": {}
}
```

处理步骤：

1. `method == execute_service` 进入服务分发；
2. 按 `seq_id` 去重，避免 QoS1 重投导致重复执行；
3. 按 `service_id` 找处理函数；
4. 校验 `service_param` 字段、类型、范围、枚举；
5. 执行并应答 `{"method":"execute_service","seq_id":20002,"did":"deviceid","code":0}`；
6. 若改变了属性状态，重新上报实际值。

### 2.7.6 事件上报

`up/{cid}/{aid}/{did}/event`

```json
{
  "method": "device_event_report",
  "seq_id": 10006,
  "did": "deviceid",
  "timestamp": 1792403756049,
  "event_id": "100001",
  "param": { "参数名1": "参数值1", "参数名2": 2 }
}
```

| 字段 | 说明 |
|---|---|
| `timestamp` | 事件**发生时**的时间戳 |
| `event_id` | 平台分配的事件 ID，不得自行虚构 |
| `param` | 事件参数，没有就不传 |

### 2.7.7 广播

| 范围 | Topic |
|---|---|
| 设备级 | `down/{cid}/{aid}/{did}/broadcast/notice` |
| 产品级 | `down/{cid}/{aid}/broadcast` |
| 企业级 | `down/{cid}/broadcast` |

```json
{
  "ver": 1,
  "method": "broadcast.notice",
  "id": "9006",
  "ts": 1792403756049,
  "code": 0,
  "msg": "",
  "data": { "title": "维护通知", "content": "设备将在低峰期升级" }
}
```

回执 `up/{cid}/{aid}/{did}/broadcast/ack`：

```json
{ "SEQID": "9006" }
```

- 回执必须原样回带广播 `id`；重复回执安全；
- 广播建议 ≤ 4 KB；
- 广播是通知类能力，离线可能永久错过，**不得用于必须送达的配置或关键控制**。

### 2.7.8 Bootstrap 与时间同步

**Bootstrap 请求** `up/{cid}/{aid}/sys/bootstrap`：`{"seq_id": 2}`
**应答** `down/{cid}/{aid}/sys/bootstrap/reply`：

```json
{ "seq_id": 2, "node": "107", "brokerUrls": ["mqtt.example.com:8883"], "reason": "" }
```

**时间同步请求** `up/{cid}/{aid}/sys/timesync`：`{}`
**应答** `down/{cid}/{aid}/sys/timesync/reply`：`{"serverTimeMs": 1792403756049}`

> `serverTimeMs` 为 Unix 毫秒，C 代码用 `int64_t` 保存。

### 2.7.9 查询配置（可选）

| 方法 | 查什么 |
|---|---|
| `get_property_current_list` | 设备最近一次上报的实际生效值 |
| `get_property_expect_list` | 平台下发过的目标值 |

```json
{
  "method": "get_property_current_list",
  "seq_id": 30001,
  "did": "deviceid",
  "property_id_list": ["SprayMode", "GearLevel"]
}
```

解析要点：

1. 先比对 `seq_id`，不一致直接丢弃；
2. `property_param: {}` 表示没有值，不是错误；
3. 查询只读，不改变设备状态；
4. **不得** 用查询结果替代 `report_property_current_list` 上报。

### 2.7.10 Payload 通用约束

1. UTF-8 编码；
2. 必须是合法 JSON 对象，除 timesync 外不得发空载荷；
3. 没有外层信封，Payload 直接就是消息体；
4. Topic、字段名、`method`、能力 ID **区分大小写**；
5. `seq_id` 是整数；
6. `property_param` / `service_param` / `param` 都是 JSON 对象，不要序列化成字符串；
7. 上行 Payload 最大 32 KB，不做应用层分片；
8. 广播建议 ≤ 4 KB；
9. Retain 通常为 false；
10. 密钥不得写进业务 Payload 或日志；
11. 必填字段缺失或越界时 **不得** 执行控制动作；
12. 有副作用的 biz 命令必须按 `seq_id` 幂等；广播按 `id` 去重。

## 2.8 QoS、保活与重连

### 2.8.1 QoS

| QoS | 语义 | 适用 |
|---|---|---|
| 0 | 最多一次，可能丢失 | 可周期补报的数据 |
| 1 | 至少一次，可能重复 | 注册、配置、事件、重要业务 |
| 2 | 平台不使用 | **设备禁止配置** |

> 使用 QoS1 必须处理重复 PUBLISH，有副作用的指令按 `seq_id` 去重。

### 2.8.2 保活

Keep Alive 60 秒，由客户端库自动收发 PINGREQ / PINGRESP。**不要** 自建 `sys.heartbeat`。主循环必须持续运行。

### 2.8.3 Clean Session

- MQTT 3.1.1：`Clean Session = false`；
- MQTT 5：`Clean Start = false`，`Session Expiry Interval = 86400`。

即使持久会话，重连后仍应重新注册并确认订阅。

### 2.8.4 断线重连

```text
检测断线 → 关闭旧 Socket/TLS → 退避 → 重新 DNS 解析
→ TCP/TLS 重连 → CONNECT → 订阅 register/reply → 重新注册
→ 确认 cid/aid/did → 恢复正式订阅 → 恢复业务发送
```

退避 1、2、4、8、16、30、60 秒并加随机抖动。**同一 `(productId, uniqueId)` 只允许一条连接**。

## 2.9 产测与登记

| 环节 | 厂商要做的事 |
|---|---|
| 产品准备 | 烧录 `productId` |
| 设备标识 | 生成 `uniqueId` 写入设备并写保护 |
| 批次登记 | 本批 uniqueId 提交平台导入 |
| 校验 | 抽查若干台，抓包确认 CONNECT 中的 productId / uniqueId 与清单一致 |
| 出厂 | 保留批次号与 uniqueId 记录，便于追溯 |

硬性要求：

- `uniqueId` 不得复用、不得批量相同；
- 同一 `(productId, uniqueId)` 只能对应一台物理设备；
- 出厂后 `uniqueId` 不可改写。

## 2.10 验收清单

**连接前**

- [ ] 使用域名，未写死 IP；
- [ ] `productId` 为平台分配值；
- [ ] `uniqueId` 已写入并写保护，字符集仅 `[A-Za-z0-9_-]`；
- [ ] Client ID = `{productId}:{uniqueId}`，**不是**只写 uniqueId；
- [ ] Username = `dev:{productId}:{uniqueId}`；
- [ ] 该 uniqueId 已在平台导入成功；
- [ ] Keep Alive 60、Clean Session false、未设 LWT；
- [ ] 生产环境已启用 TLS、SNI、CA 与域名校验。

**注册**

- [ ] 收到 `CONNACK code=0`；
- [ ] 先订阅 `register/reply` 再发布注册请求；
- [ ] 注册请求携带的 productId / uniqueId 与 CONNECT 一致；
- [ ] 收到并保存 `did/companyID/productID`；
- [ ] 超时会退避重试。

**订阅**

- [ ] 已订阅设备级 biz、设备级广播、产品级广播、企业级广播；
- [ ] 未订阅 `down/#`、`down/{cid}/{aid}/#`、`$share/...`。

**业务**

- [ ] 属性上报用 `report_property_current_list`，能力 ID 填 `property_id`；
- [ ] `property_param` 是 JSON 对象；
- [ ] `seq_id` 为整数且每次递增；
- [ ] 下行按 `method` 分发，再按 `property_id` / `service_id` 定位处理函数；
- [ ] 校验参数字段类型、范围、枚举；
- [ ] 按 `seq_id` 去重，副作用命令不重复执行；
- [ ] 应答带回相同 `method` 与 `seq_id`，填真实 `code`；
- [ ] 配置或服务生效后重新上报实际值。

**重连**

- [ ] 退避 + 随机抖动；
- [ ] 重新 DNS 解析、CONNECT、注册、恢复订阅；
- [ ] 不会因同一 `(productId, uniqueId)` 双连而互相顶掉。

## 2.11 常见问题

| 现象 | 优先检查 |
|---|---|
| TCP 连不上 | 域名解析、端口、防火墙、路由、是否误用内网地址 |
| TLS 握手失败 | TLS 版本、CA、SNI、证书域名、设备时间、证书有效期 |
| CONNACK 4/5 | Client ID / Username 是否等于 `{productId}:{uniqueId}`；uniqueId 是否已导入 |
| CONNACK 成功但发布失败 | Topic 是否在 ACL 范围；cid/aid/did 是否正确 |
| 注册一直无应答 | 是否先订阅 reply；Topic 是否用 productId/uniqueId；Payload 是否合法 JSON |
| 注册有应答但收不到业务 | 是否保存 did/cid/aid；是否完成正式订阅 |
| biz 上行静默失败 | `method` 是否拼错；`seq_id` 是否写成字符串；是否残留旧的外层信封 |
| 收到下行但解析不到能力 | 是否按 `method` + `property_id` / `service_id` 分发；大小写是否一致 |
| 配置下发后平台状态不变 | 是否应用后重新上报 `report_property_current_list` |
| 重连后不再收消息 | 是否重新注册并恢复订阅 |
| 同一命令执行两次 | QoS1 重投，未按 `seq_id` 幂等 |
| 连接反复被断开 | 是否有另一台设备用了相同的 `(productId, uniqueId)` |

---

# 第 3 部分 WiFi（规划中）

> ⚠️ **占位章节，立项前请勿据此开发。**

## 3.1 与 4G 的关系

WiFi 与 4G **共用同一套身份模型与应用层协议**，唯一差异是 **网络接入（配网）**。

| 层次 | 是否复用第 2 部分 |
|---|---|
| 身份与注册 | ✅ 完全复用 |
| 连接与 TLS | ✅ 完全复用 |
| Topic 规范 | ✅ 完全复用 |
| 报文与 method | ✅ 完全复用 |
| QoS / 重连 | ✅ 完全复用 |
| 网络接入 | ❌ **唯一差异** |

## 3.2 待定项

配网方式尚未确定，候选：

| 方案 | 用户操作 | 优点 | 缺点 |
|---|---|---|---|
| SoftAP 配网 | 连设备热点后在 APP 内填 WiFi 账号密码 | 兼容性好、成功率高 | 步骤多 |
| BLE 辅助配网 | APP 经蓝牙传凭据 | 体验流畅，可与 BLE 能力复用 | 需双栈固件 |
| 一键配网 | 手机广播凭据，设备嗅探 | 无感 | 成功率受路由/机型影响 |

**待补充**：

- [ ] 选定配网方案，说明 2.4G / 5G 支持情况
- [ ] 配网状态机：待配网 → 配网中 → 已入网 → 已注册 → 在线
- [ ] 超时与失败重试策略、原因码
- [ ] 换网 / 解绑 / 恢复出厂后的重新配网流程
- [ ] Broker 地址是否与 4G 相同
- [ ] 是否上报 RSSI / SSID（涉及能力项与隐私）

---

# 附录

## 附录 A 名词解释

| 术语 | 说明 |
|---|---|
| **AD 结构** | BLE 广播中的数据段，格式 `len \| type \| value` |
| **Manufacturer Data** | AD type `0xFF`，承载 Company ID + 厂商自定义数据 |
| **Service Data** | AD type `0x16`，value 以 16-bit UUID 开头 |
| **Company ID** | Manufacturer Data 结构头里的 2 字节厂商编号，本方案固定 `0x4D48` |
| **authType** | 接入流程标志，三方 ID 固定 `0x10` |
| **uniqueId** | 厂商生成的设备唯一标识 |
| **productId** | 平台分配的产品级标识 |
| **license** | 平台内部生成的授权码，**设备不持有** |
| **GATT** | BLE 的通用属性协议，定义特征值读写与通知 |
| **MTU** | 最大传输单元，决定 BLE 单帧上限 |
| **MQTT** | 轻量级发布/订阅消息协议 |
| **Broker** | MQTT 服务器，负责连接、认证、订阅、转发 |
| **Topic** | MQTT 消息地址，`up` 上行 / `down` 下行 |
| **Payload** | MQTT 消息内容，UTF-8 JSON，无外层信封 |
| **QoS** | 服务质量：0 最多一次 / 1 至少一次 / 2 禁止 |
| **Clean Session** | 断开后是否保留会话，false 为持久会话 |
| **seq_id** | 整数请求序号，用于请求应答配对与去重 |
| **能力项** | 物模型中的属性 / 服务 / 事件 |
| **物模型** | 平台对设备属性、服务、事件的结构化定义 |
| **幂等** | 同一请求执行多次结果一致 |

## 附录 B 对接前需与平台确认

1. 产品的 `productId`；
2. 能力项清单：ID、类型、范围、枚举、单位、默认值、读写权限；
3. 只读属性清单；
4. 事件 ID、参数、触发条件；
5. BLE：Service UUID 是否沿用 `0x1824`；名称长度上限；
6. MQTT：测试与生产域名、端口、CA；是否启用产品级密钥（2.3.2）；
7. MQTT：标量/数组能力项 `property_param` 的键名约定（2.7.3 待确认项）；
8. 多模产品的字段一致性与映射关系。

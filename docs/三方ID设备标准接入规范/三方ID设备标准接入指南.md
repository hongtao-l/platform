# 三方 ID 设备标准接入指南

> 面向对象：设备厂商 / 方案商（固件与硬件侧）
> 适用范围：三方 ID 设备通过 **蓝牙（BLE）**、**4G（MQTT）** 或 **WiFi（规划）** 接入本平台
> 文档定位：**单一入口**。按通信方式分章，新增通信方式只需追加一章，通用规则不必重写
> 文档版本：v1.0（2026-12-04）

---

## 目录

| 章节 | 内容 | 适用方式 |
|---|---|---|
| [第 1 章](#第-1-章-文档说明) | 文档说明、三种接入方式对照与选型 | 全部 |
| [第 2 章](#第-2-章-通用接入流程) | 通用五阶段接入流程 | 全部 |
| [第 3 章](#第-3-章-蓝牙ble接入) | 蓝牙（BLE）接入 | BLE |
| [第 4 章](#第-4-章-4gmqtt接入) | 4G（MQTT）接入 | 4G |
| [第 5 章](#第-5-章-wifi接入规划中) | WiFi 接入（规划中，占位） | WiFi |
| [第 6 章](#第-6-章-物模型与能力映射) | 物模型与能力映射（跨方式） | 全部 |
| [第 7 章](#第-7-章-平台侧准备与登记) | 平台侧准备与登记 | 全部 |
| [第 8 章](#第-8-章-联调验收) | 联调验收 | 全部 |
| [第 9 章](#第-9-章-常见问题) | 常见问题汇总 | 全部 |
| [附录](#附录) | 字节级细则、报文对照、名词解释 | 全部 |

> **怎么读这份文档**：先看第 1 章确定走哪条路线，再看第 2 章理解通用阶段，然后只读你那一章（第 3 / 4 / 5 章）。第 6～9 章和附录所有方式共用。

---

# 第 1 章 文档说明

## 1.1 三种接入方式对照

三方 ID 设备接入本平台，本质上是 **两个正交维度** 的组合：**身份从哪来** × **数据怎么走**。理解这两点，后面的差异就都清楚了。

| 维度 | 蓝牙（BLE） | 4G | WiFi（规划） |
|---|---|---|---|
| **身份来源** | `(productId, uniqueId)`，厂商生成 | `(productId, uniqueId)`，厂商生成 | 同 4G |
| **身份模型** | 三方 ID：平台反查 license | 三方 ID：平台反查 license | 同 4G |
| **平台登记动作** | 平台「外部授权码」导入 uniqueId | **同一套**导入动作 | 同 4G |
| **设备发现** | BLE 广播扫描 | 无扫描；CONNECT 后注册下发 `did` | 配网后同 4G |
| **数据传输路径** | APP ↔ 设备 **直连**（GATT） | 设备 ↔ 平台 MQTT Broker | 同 4G |
| **能力交互载体** | 本地 JSON 命令（`cmd`） | 物模型消息（`method`） | 同 4G |
| **平台参与度** | 低：只登记标识，不中转控制 | 高：所有消息经平台 | 高 |
| **离线可用性** | 连接即可用，不依赖外网 | 依赖网络与平台 | 依赖路由与平台 |
| **对应章节** | 第 3 章 | 第 4 章 | 第 5 章 |

### 1.1.1 三方 ID 身份模型（本文唯一模型）

本文所有设备都是 **三方 ID 设备**：身份由厂商自带，平台不预置授权凭据，**也不在设备上烧录 license**。

平台内部维护一条映射链：

```text
(productId, uniqueId)   ← 设备持有，BLE 随广播 / 4G 随 MQTT CONNECT 上报
        ↓ 平台反查
license                 ← 平台在导入 uniqueId 时生成，设备全程不知道
        ↓ 平台生成
did                     ← 设备在平台的正式身份，注册应答后设备才知道
```

| 环节 | 谁负责 | 设备是否持有 |
|---|---|---|
| `productId` | 平台分配，烧录固件 | 是 |
| `uniqueId` | 厂商生成，写入固件 | 是 |
| `license` | 平台内部生成 | **否** |
| `did` | 平台生成（幂等复用） | 注册应答后持有 |

因此三种通信方式的区别 **只在"设备用哪种方式把 (productId, uniqueId) 交上来"**：

| 方式 | 上交途径 |
|---|---|
| BLE | 广播包中携带，APP 扫描后上报平台 |
| 4G | MQTT CONNECT 的 Client ID / Username 中携带 |
| WiFi | 同 4G |

> **关于常规流程**：生产时烧录 license、设备侧持有 license 的流程属于「常规流程」，仅用于存量老设备。本文档 **不涉及** 该流程，三方 ID 设备一律不烧录 license。

## 1.2 选型决策

```mermaid
flowchart TD
    A["三方 ID 设备接入"] --> B{"设备如何与平台通信？"}
    B -->|"APP 近场直连<br/>平台只登记标识"| C["BLE 接入<br/>见第 3 章"]
    B -->|"设备自己联网<br/>经平台转发"| D{"使用什么网络"}
    D -->|4G 蜂窝| E["4G MQTT 接入<br/>见第 4 章"]
    D -->|WiFi 路由| F["WiFi MQTT 接入<br/>见第 5 章（规划中）"]
```

**如果要同时支持两种**（例如同一款香薰机既有蓝牙版又有 4G 版）：两张章都读，并且 **必须** 先读第 6 章的一致性要求。

## 1.3 版本记录

每次修订本文都要在表格 **最上面** 新增一行，写清「改了什么、为什么改、影响谁」；正文同步修改，但不要删除历史行。

| 版本 | 日期 | 更新内容 |
|---|---|---|
| v1.1 | 2026-12-04 | **纠正 MQTT 身份模型**：4G / WiFi 同属三方 ID，不再使用 license + 密码注册，改为设备以 `(productId, uniqueId)` 在 MQTT CONNECT 中出示身份，平台反查 license → did。同步修改第 1 / 2 / 4 / 6 / 7 章与附录 B、C、D；新增 4.3.3 认证强度待确认项、uniqueId 字符集约束。 |
| v1.0 | 2026-12-04 | 新建。合并原《三方 ID 蓝牙设备标准接入指南》与《MQTT 对接规范》，按通信方式重构为单一入口文档；新增第 5 章 WiFi 占位、第 6 章物模型与能力映射。 |

## 1.4 术语速查

完整名词解释见 [附录 C](#附录-c名词解释)。本文反复出现的几个：

| 术语 | 含义 |
|---|---|
| `productId` | 平台分配的产品级标识，三种方式都由设备持有 |
| `uniqueId` | 厂商自生成的设备唯一标识，三种方式都由设备持有 |
| `license` | 平台内部生成的授权码，由 `(productId, uniqueId)` 反查得到；**设备不持有** |
| `did` / `cid` / `aid` | 注册后获得的设备 / 企业 / 产品标识，MQTT Topic 的组成部分 |
| 能力项 | 物模型里一个属性 / 服务 / 事件，有稳定的英文 ID |

---

# 第 2 章 通用接入流程

无论走哪种通信方式，接入都分为五个阶段。**阶段一必须先做**，它决定了后面所有工作的字段名。

## 2.1 五阶段总览

```mermaid
flowchart LR
    A["① 产品与物模型定稿"] --> B["② 设备身份分配"]
    B --> C["③ 平台登记"]
    C --> D["④ 发现与绑定"]
    D --> E["⑤ 能力交互与联调"]
```

| 阶段 | 产出 | 责任方 | 详见 |
|---|---|---|---|
| ① 产品与物模型定稿 | productId、能力项 ID、事件 ID | 平台 + 厂商 | 2.2 |
| ② 设备身份分配 | productId + uniqueId 规则与写入方式 | 厂商 / 平台 | 2.3 |
| ③ 平台登记 | 导入记录 或 产测烧录记录 | 平台 / 厂商 | 2.4 |
| ④ 发现与绑定 | 设备出现在 APP 列表 | APP | 2.5 |
| ⑤ 能力交互与联调 | 联调报告 + 接口人 | 双方 | 2.6 |

## 2.2 阶段一：产品与物模型定稿

**这一步不能跳。** 物模型定稿前就开始写固件，字段名几乎一定返工。

厂商需要拿到并确认：

| 项目 | 说明 |
|---|---|
| `productId` | 平台按产品分配，**不是**产品型号、SKU 或厂商内部编码 |
| 能力项 ID | 属性 / 服务 / 事件的稳定英文标识，如 `SprayMode`、`FactoryReset` |
| 每项能力的字段定义 | 类型、取值范围、枚举值、单位、默认值、读写权限 |
| 只读项清单 | 只读能力项不得出现在任何请求中 |
| 事件 ID 与参数 | 事件触发的条件与携带的参数 |

> 能力项命名统一 PascalCase，全局唯一。具体规则见 6.1。

## 2.3 阶段二：设备身份分配

三方 ID 设备 **没有"分配 license"这一步**。设备只持有两个值：

| 项 | 生成方 | 写入方式 | 约束 |
|---|---|---|---|
| `productId` | **平台**分配 | 烧录进固件 | 全局唯一，不得自行编造 |
| `uniqueId` | **厂商**生成 | 写入设备并 **写保护** | `(productId, uniqueId)` 组合全局唯一 |

**共同要求**：

- 身份值一经写入 **不可篡改**；
- 不得复用、不得批量相同；
- 大小写敏感，与平台记录逐字节一致；
- 设备复位后身份不变（恢复出厂也不清除）；
- **同一设备若同时支持 BLE 与 4G/WiFi，两个通道必须上报完全相同的 `(productId, uniqueId)`**。

> ⚠️ **MQTT 场景对 uniqueId 字符集的额外要求**：BLE 广播里 uniqueId 是裸字节，什么都能放；但 4G/WiFi 要把它放进 MQTT 的 Client ID、Username 和 Topic 中。因此 **凡是要走 MQTT 的产品，uniqueId 必须满足**：仅使用 `[A-Za-z0-9_-]`，不得包含 `/`、`+`、`#`、空格或非 ASCII 字符。规则细节见 6.3。

## 2.4 阶段三：平台登记

**三种方式共用同一个动作**：平台「外部授权码」页批量导入 uniqueId 文件，**量产前必须完成**。

平台在导入时自动完成两件事：生成 `license`，建立 `(productId, uniqueId) ↔ license` 映射。

| 方式 | 未完成导入的后果 |
|---|---|
| BLE | APP 添加时提示 **「设备未注册」** |
| 4G / WiFi | MQTT 认证阶段被拒，设备无法上线 |

操作细节见 3.7。

## 2.5 阶段四：发现与绑定

| 方式 | 发现途径 | 说明 |
|---|---|---|
| BLE | 广播扫描 | APP 读广播中的 `authType` 判定是否为本方案设备 |
| 4G / WiFi | CONNECT 认证 + 注册 | 无需扫描；平台把 `(productId, uniqueId)` 反查为 `did` |

**共同规则**：

| 规则 | 说明 |
|---|---|
| 一设备一身份 | 不可复用 |
| 同一时刻只能被一个账号绑定 | 被占用时应能被其他账号识别为「已被绑定」 |
| 解绑后可重新绑定 | 解绑后设备仍需能正常被发现 |

## 2.6 阶段五：能力交互与联调

- 能力项以 **平台下发的物模型为准**，厂商按配置实现，不自行定义；
- 交互内容见对应章节：BLE 见第 3 章，4G 见第 4 章；
- 联调前厂商须完成自测，并按 [第 8 章](#第-8-章-联调验收) 提交验收项；
- 联调完成后双方各留一名接口人。

## 2.7 厂商交付物清单

| 环节 | 交付物 |
|---|---|
| 产品对接 | productId 烧录进固件（全部方式） |
| 设备标识 | uniqueId 规则说明 + 写入方式（全部方式） |
| 通信实现 | 广播自测报告（BLE）/ 连接注册抓包（4G） |
| 协议实现 | 协议实现说明 + 联调抓包 |
| 登记 | 导入成功记录（全部方式） |
| 联调 | 联调记录 + 接口人 |

---

# 第 3 章 蓝牙（BLE）接入

> 适用于：无需预置授权信息、仅通过蓝牙与 APP 直连的设备。

## 3.1 适用场景与身份模型

设备在蓝牙广播中携带三个字段：

```text
authType = 0x10  +  uniqueId  +  productId
```

APP 扫描到设备后按这三个字段识别并完成授权。厂商侧的工作是：**申请 productId、定义并写入 uniqueId、按格式广播**。添加完成后，APP 与设备通过第 3.6 节的 **统一 JSON 交互协议** 通信。

### 3.1.1 前置条件

| 条件 | 说明 |
|---|---|
| 已获得 `productId` | 向平台申请产品，平台分配 |
| 已定义 `uniqueId` | 厂商自行定义（MAC / 芯片 ID / 厂商 SN 均可） |
| 固件支持 BLE 广播 | 能按 3.2 格式发出三段广播 |
| 固件实现交互协议 | 能按 3.6 的 JSON 协议收发命令 |
| 已定稿物模型 | 属性 / 服务 / 事件按产品配置实现 |
| 可导入标识文件 | 具备平台账号与设备导入权限 |

### 3.1.2 厂商侧工作清单

| 环节 | 负责内容 | 交付物 |
|---|---|---|
| 产品对接 | 使用平台分配的 productId，不自行编造 | productId 烧录进固件 |
| 设备标识 | 生成 uniqueId、写入设备并写保护 | uniqueId 规则说明 + 写入方式 |
| 广播 | 按 3.2 实现三段广播 | 广播自测报告 |
| 交互协议 | 按 3.6 实现 JSON 收发、错误码与约束 | 协议实现说明 + 联调抓包 |
| 标识导入 | 在平台「外部授权码」导入 uniqueId | 导入成功记录 |
| 联调 | 配合完成扫描、添加、控制的验收 | 联调记录 + 接口人 |

### 3.1.3 接入流程

```mermaid
flowchart TD
    A["1. 申请产品<br/>获得 productId"] --> B["2. 定义 uniqueId<br/>写入设备并写保护"]
    B --> C["3. 烧录 productId<br/>广播固定 authType=0x10"]
    C --> D["4. 按 TLV 实现三段广播"]
    D --> E["5. 实现 JSON 交互协议"]
    E --> F["6. 平台导入 uniqueId 文件"]
    F --> G["7. 导入成功，设备完成登记"]
    G --> H["8. APP 扫描添加<br/>联调验收"]
```

> **关键顺序**：设备量产前必须完成第 6 步并确认导入成功，否则 APP 添加时会提示「设备未注册」。

## 3.2 广播包格式

### 3.2.1 TLV 结构

广播包由多个并列数据段组成，每段采用 TLV：

```text
len（1 字节） | type（1 字节） | value（len - 1 字节）
```

| 字段 | 说明 |
|---|---|
| `len` | 后续 `type` + `value` 的总字节数，**不含 len 自身** |
| `type` | 数据段类型 |
| `value` | 数据内容，长度为 `len - 1` |

计算关系：

```text
len = 1（type）+ value 字节数
单段总长度 = 1（len）+ len
```

### 3.2.2 必须包含的三段

| type | 字段 | 要求 |
|---|---|---|
| `0xF0` | `authType` | 固定 1 字节，值必须为 `0x10` |
| `0x16` | `uniqueId` | 长度可变，字节数必须与 `len - 1` 一致 |
| `0xFF` | 平台标识 + `productId` | 前 2 字节固定为 `48 4D`（ASCII `HM`），其余全部为 productId |

### 3.2.3 完整示例

```text
02 F0 10
0F 16 41 42 43 44 45 46 47 48 49 4A 4B 4C 4D 4E
0A FF 48 4D 50 52 4F 44 30 30 31
```

逐段拆解：

| 段 | len | type | value | 含义 |
|---|---|---|---|---|
| 1 | `0x02` | `0xF0` | `10` | authType = `0x10` |
| 2 | `0x0F` | `0x16` | `41 …4E`（14 字节） | uniqueId = ASCII `ABCDEFGHIJKLMN`，14 字节 |
| 3 | `0x0A` | `0xFF` | `48 4D` + `50 …31` | `HM` + productId `PROD001`（7 字节） |

长度计算：

| 字段 | value 字节数 | len 计算 |
|---|---|---|
| authType | 1 | `1 + 1 = 2 = 0x02` |
| uniqueId（示例） | 14 | `1 + 14 = 15 = 0x0F` |
| HM + productId | `2 + 7 = 9` | `1 + 9 = 10 = 0x0A` |

> uniqueId 的实际长度可以变化，`len` 按实际字节数计算，**不能写死**。

### 3.2.4 各字段生成规则

**authType（type = `0xF0`）**

| 项目 | 要求 |
|---|---|
| 值 | 固定 `0x10`，为当前唯一支持值 |
| value 长度 | 固定 1 字节 |
| len | 固定 `0x02` |
| 生成方式 | 固件固定写入，无需额外烧录 |
| APP 行为 | 读到 `0xF0` 且值为 `0x10` 时进入三方 ID 流程 |

**uniqueId（type = `0x16`）**

| 项目 | 要求 |
|---|---|
| 格式 | 长度可变的字节数组，不限制编码 |
| 来源 | MAC 地址 / 芯片 ID / 厂商 SN 均可 |
| 唯一性 | 企业范围内唯一，一台设备一个 |
| 写入 | 写入设备并做写保护，不可篡改 |
| 一致性 | 必须与平台导入的文件、广播中的值 **完全一致**（含大小写与字节） |
| len | `1 + uniqueId 字节数` |

**平台标识 + productId（type = `0xFF`）**

| 项目 | 要求 |
|---|---|
| 值结构 | 前 2 字节固定 `48 4D`（ASCII `HM`），其余字节全部为 productId |
| productId 来源 | 平台统一分配，全局唯一，长度可变 |
| value 长度 | `2 + productId 字节数` |
| len | `1 + 2 + productId 字节数` |
| 注意 | 不得在 `HM` 与 productId 之间增加任何前缀或分隔符 |

**必须满足的四条**：

1. `authType` 固定为 `0x10`，缺失或值不符时 APP **不会** 按本方案识别该设备；
2. `uniqueId` 的 `len` 按实际字节数计算；
3. `0xFF` 的 value 必须以 `HM` 开头，其后直接跟 productId；
4. 广播包总长度必须符合 BLE 广播 / 扫描响应的长度限制。

## 3.3 广播匹配规则

### 3.3.1 Android

可直接从系统 API 拿到完整 MAC 地址，用 MAC 与广播中的 `uniqueId` 比对即可。

### 3.3.2 iOS 补充要求

iOS 的 CoreBluetooth **拿不到设备 MAC**（`CBPeripheral.identifier` 是系统生成的 UUID），因此：

- 若产品的 `uniqueId` 取自 MAC，厂商必须在广播中额外携带可反推的辅助字段（如 Service Data、名称后缀），让 APP 能在 iOS 上匹配到具体设备；
- 辅助字段的取值规则由 **产品级协议** 定义，不由本指南约定；
- 未通过辅助字段校验时，不得直接判定「设备未授权」，应先做一次兜底比对再决定。

> 广播身份辅助字段的具体规则，见对应产品的协议文档（如有）。

### 3.3.3 蓝牙名称（建议）

```text
{品类英文名}_{uniqueId 末 4 位}
```

示例：`Aroma_4D4E`

名称仅用于用户辨识，**不作为授权依据**。

## 3.4 GATT 通道与参数

| 项 | 要求 |
|---|---|
| 写入通道 | 特征值 `FFE5`（write without response） |
| 通知通道 | 特征值 `FFE6` |
| MTU | 247（不低于此值；单帧上限 = MTU − 3） |
| 单帧上限 | **244 字节**（含帧尾） |
| 字符编码 | UTF-8 |

> 一帧超过 244 字节时，必须拆分为多条命令（见 3.6.4）。

## 3.5 帧格式

每条消息是一行 JSON 文本，**必须以 `\n`（0x0A）结尾**；缺少帧尾设备不响应。

```text
请求：{"cmd":"<命令名>","req_id":N,"data":{…}}
回复：{"cmd":"<命令名>","req_id":N,"code":0,"data":{…}}
```

| 字段 | 说明 |
|---|---|
| `cmd` | 命令名，小写下划线风格，如 `get_config`、`set_spray_mode` |
| `req_id` | 由 APP 分配，会话内自 1 递增；设备回复必须回带相同的值 |
| `code` | 结果码，`0` 表示成功，其余见 3.9 |
| `data` | 业务数据；`code != 0` 时不带该字段 |

**命名约定**：

- `cmd` 用 snake_case；
- `data` 内的属性名统一 **PascalCase**，与物模型字段名保持一致。

### 3.5.1 响应规则

1. **必须回带** 请求的 `cmd` 与 `req_id`；
2. **必须逐字段回显** 请求 `data` 中的每个字段，键名与值完全一致——缺字段或值不同，都会被判为「回复与请求不一致」；
3. **允许附加只读字段**（例如设备计算出来的当前参数值）；
4. 只读字段不得出现在任何请求的 `data` 中。

## 3.6 命令命名与分组

| 类型 | 命名 | 说明 |
|---|---|---|
| 读 | `get_<分组>` | `data` 为空对象 `{}`，回复携带该分组的全部属性 |
| 写 | `set_<属性>` | `data` 携带要修改的字段，回复回显同样字段 |
| 复位 | `reset_config` | 无参数，把配置恢复默认值，不重启链路 |

**分组原则**：按功能分组，保证 **单条回复不超过 244 字节**。属性较多的产品应拆成多条读命令，不要硬塞一帧。

> 举例：某产品 12 个属性拼一帧是 318 字节，超出上限，因此拆成 `get_config`（基础组）与 `get_spray_config`（喷雾组）两条读命令。

## 3.7 uniqueId 导入（平台操作）

uniqueId 不走线下清单提交，直接在平台页面批量导入，导入成功即完成设备登记。

### 3.7.1 操作路径

**平台 → 设备 → 外部授权码 → 导入**

导入弹窗内二项均为必填：

| 字段 | 说明 |
|---|---|
| 生产产品 | 这批设备对应的产品，可按产品名称或产品 ID 搜索；决定该批设备的物模型与 productId |
| uniqueId 文件 | 上传 xlsx / csv 文件 |

### 3.7.2 文件要求

| 项目 | 要求 |
|---|---|
| 格式 | xlsx / csv |
| 首列列名 | 固定为 `uniqueId` |
| 编码 | UTF-8 |
| 单次数量 | 最多 5000 条，超出请分批导入 |
| 内容 | 一行一个 uniqueId，不要空行、合并单元格 |
| 模板 | 弹窗内可直接下载导入模板 |

```csv
uniqueId
ABCDEFGHIJKLMN
CCDDEEFFAABB
```

### 3.7.3 校验与结果

| 项 | 说明 |
|---|---|
| 唯一性范围 | 本企业内唯一：文件内重复、本企业历史已存在，均视为重复 |
| 大小写敏感 | 与广播值逐字节比对，大小写不同视为两台不同设备 |
| 导入结果 | 成功后列表展示该批 uniqueId，含生成时间与所属企业 |
| 重复或格式错误 | 对应行不会被登记，按页面提示修正后重新导入 |

> 导入完成后，建议用页面「查询」按 uniqueId 抽查几条，确认与设备广播值一致。

### 3.7.4 导入时机

- **必须在设备量产前完成**，否则 APP 添加时提示「设备未注册」；
- 同一批设备重复导入不会影响已登记的设备。

## 3.8 设备添加与通信

### 3.8.1 添加流程（APP 侧表现）

1. APP 扫描附近蓝牙设备；
2. 读取广播中的 `authType`；
3. `authType == 0x10` → 识别为三方 ID 设备，读取 `uniqueId + productId`；
4. 校验通过 → 设备添加成功并出现在设备列表。

厂商需要保证：**广播正确 + uniqueId 已登记**。

### 3.8.2 添加后的通信

- APP 用设备列表中的 `uniqueId` 与附近设备广播比对，匹配后建立连接；
- 因此设备在添加后 **必须持续广播正确的 `uniqueId`**；
- 连接建立后按 3.4～3.6 完成属性读取、命令下发与结果回传；
- **必须实现断连自动重连**。

### 3.8.3 交互约束

| 项 | 约定 |
|---|---|
| 并发 | 同一时刻只允许 **一条在途命令**，收到回复后再发下一条 |
| 超时 | 设备须在 **5 秒** 内回复，超时由 APP 判定为无响应 |
| 帧尾 | 每条消息必须以 `\n` 结尾 |
| 对象类型 | `object` 类型属性按 **整段替换** 语义处理，不接受字段级增量修改 |
| 状态上报 | 是否支持主动上报由产品定义；不支持时，状态仅在连接期间通过读命令获取 |
| 休眠 | 若产品有休眠态，休眠不得断开蓝牙，命令照常收发 |

## 3.9 错误码

| `code` | 含义 |
|---|---|
| `0` | 成功 |
| `1` | 帧格式错误（JSON 解析失败，或缺 `cmd` / `req_id` / `data`） |
| `2` | 命令不支持 |
| `3` | 参数不合法（取值越界、类型不符、字段组合与模式不匹配） |
| `4` | 参数缺失（该模式必需字段未携带） |
| 其他 | 保留 |

- `code != 0` 时 **不得携带 `data`**；
- 错误码含义一经定稿，不得在后续固件中改变语义，避免 APP 误判。

## 3.10 报文示例

以下示例仅用于说明格式，**具体命令集合由产品物模型决定**。

```text
→ {"cmd":"get_config","req_id":1,"data":{}}
← {"cmd":"get_config","req_id":1,"code":0,"data":{"WakeSwitch":1,"SprayMode":0}}

→ {"cmd":"set_spray_mode","req_id":6,"data":{"SprayMode":0,"GearLevel":2}}
← {"cmd":"set_spray_mode","req_id":6,"code":0,"data":{"SprayMode":0,"GearLevel":2}}

→ {"cmd":"set_timer_schedule","req_id":8,"data":{"TimerSchedule":{"StartTime":28800,"EndTime":72000}}}
← {"cmd":"set_timer_schedule","req_id":8,"code":0,"data":{"TimerSchedule":{"StartTime":28800,"EndTime":72000}}}

→ {"cmd":"set_spray_mode","req_id":9,"data":{"SprayMode":0,"GearLevel":9}}
← {"cmd":"set_spray_mode","req_id":9,"code":3}
```

对象类型与跨天时段的写法：

- `TimerSchedule` 是 **对象**，不是 JSON 字符串；
- 秒数从当天 0 点起算（`28800` = 08:00）；
- 跨天时 `EndTime` 从 `86400` 往上加：`22:00 → 次日 06:00` 写作 `{"StartTime":79200,"EndTime":108000}`；
- 全天不限制写作 `{"StartTime":0,"EndTime":86399}`。

> 实际发送时每帧末尾带 `\n`（上例为排版省略）；每帧字节数按 UTF-8 实测算，确保 ≤ 244。

## 3.11 BLE 验收清单

- [ ] 广播包含 `authType` / `uniqueId` / `HM+productId` 三段，取值符合 3.2；
- [ ] `len` 按实际字节数计算，未写死；
- [ ] `uniqueId` 已写入并写保护，广播值与导入文件逐字节一致；
- [ ] `productId` 为平台分配值，未自行编造；
- [ ] GATT 通道为 `FFE5` / `FFE6`，MTU ≥ 247；
- [ ] 每条消息以 `\n` 结尾；
- [ ] 回复逐字段回显请求，`cmd` / `req_id` 回带正确；
- [ ] 单帧 ≤ 244 字节，超长属性已拆分组；
- [ ] 5 秒超时行为符合约定；同一时刻只有一条在途命令；
- [ ] `code != 0` 时不带 `data`；
- [ ] 休眠态不断链、命令照常收发（若产品有休眠）；
- [ ] 断连自动重连可用。

## 3.12 BLE 常见问题

| 现象 | 优先排查 |
|---|---|
| 添加提示「设备未注册」 | uniqueId 是否已导入成功；广播值与导入文件是否逐字节一致 |
| 添加提示「已被其他账号绑定」 | 设备已被绑定，需原账号解绑后重试 |
| 扫描不到设备 | `authType` 是否为 `0x10`；三段是否齐全；广播长度是否超限 |
| 设备连上但零回复 | 帧尾 `\n` 是否缺失；`cmd` 是否拼错 |
| 判为「回复与请求不一致」 | 是否逐字段回显；键名大小写是否一致 |
| 长属性读取失败 | 回复是否超过 244 字节，需拆分读命令 |
| iOS 无法匹配设备 | 辅助字段（Service Data / 名称后缀）是否按产品协议携带 |

---

# 第 4 章 4G（MQTT）接入

> 适用于：设备自带联网能力（插卡 4G），通过 MQTT 与平台交互。

## 4.1 适用场景与身份模型

4G 设备同样是 **三方 ID 设备**：不烧录 license，只烧录 `productId` 并写入 `uniqueId`。设备联网后：

```text
MQTT CONNECT（Client ID / Username 携带 productId + uniqueId）
  → 平台反查 license，校验该设备已在「外部授权码」登记
  → 订阅注册应答
  → 发布注册请求
  → 收到 did / companyID / productID
  → 拼出正式业务 Topic
  → 进入业务收发
```

与 BLE 的唯一区别是 **身份交上来的途径**：BLE 走广播，4G 走 MQTT CONNECT 的 Client ID / Username。

| 项 | 4G 三方 ID 设备 |
|---|---|
| 设备持有 | `productId`（烧录）+ `uniqueId`（写入） |
| 设备 **不** 持有 | `license`、设备密钥 |
| 平台反查链 | `(productId, uniqueId)` → license → did |
| 强制前置 | 该设备已在平台「外部授权码」导入 |

**必须用 `productId` 限定 Client ID**：`uniqueId` 只保证"同一产品内唯一"，两个不同产品完全可能撞号。只有 `(productId, uniqueId)` 组合才是全局唯一的，所以 Client ID 不能只写 `uniqueId`。

> 本文中的 `productId`、`uniqueId`、`license`、`cid`、`aid`、`did` 均为占位符。真实值由平台与厂商各自持有，**禁止提交到代码仓库或输出到普通业务日志**。

## 4.2 最短接入清单

接入人员至少要完成下面 11 件事：

1. 从平台取得 `productId`，并把本批设备的 `uniqueId` 在「外部授权码」导入完成；
2. 测试环境连接 Broker：`tcp://mqtt-test.smartcloudcon.com:1883`；
3. MQTT CONNECT 填写：
   - Client ID = `{productId}:{uniqueId}`；
   - Username = `dev:{productId}:{uniqueId}`；
   - Password = 空（当前方案）或产品级密钥（若平台启用，见 4.3.3）；
   - MQTT 版本 = 3.1.1；
   - Keep Alive = 60 秒；
   - Clean Session = false；
   - 不设置 LWT；
4. MQTT CONNACK 成功后，先订阅 `down/{productId}/{uniqueId}/sys/register/reply`；
5. 发布注册请求到 `up/{productId}/{uniqueId}/sys/register`，Payload 携带 `productId` + `uniqueId`；
6. 从注册应答中取得并保存 `did`、`companyID`、`productID`；
7. 将 `companyID` 作为 `{cid}`，`productID` 作为 `{aid}`；
8. 追加订阅设备级 biz、设备级广播，以及产品、企业两级广播 Topic；
9. 属性上报、服务/配置应答发到 `up/{cid}/{aid}/{did}/biz`，事件发到 `up/{cid}/{aid}/{did}/event`；
10. 客户端主循环持续处理收包、Keep Alive、QoS1 重传、断线重连和重复消息去重；
11. 把 `did` 持久化到设备存储，重连后直接复用；但 **注册请求每次重连都要重发**，用于校验登记状态是否仍然有效。

> 完成第 3 步只表示 MQTT 认证成功；收到注册应答并完成第 8 步后，设备才具备完整的业务收发能力。

## 4.3 连接参数

### 4.3.1 必填参数表

| 参数 | 测试环境填写方式 | 来源 | 必填 | 说明 |
|---|---|---|:---:|---|
| Broker URL | `tcp://mqtt-test.smartcloudcon.com:1883` | 平台提供 | 是 | 测试环境为明文 TCP；必须使用域名，不要写死解析后的 IP |
| `productId` | `<productId>` | 平台分配，烧录固件 | 是 | 产品级标识，参与拼 Client ID / Username 与注册报文 |
| `uniqueId` | `<uniqueId>` | 厂商生成，写入固件 | 是 | 字符集仅限 `[A-Za-z0-9_-]`，**不得含** `/ + #` 或空格 |
| Client ID | `{productId}:{uniqueId}` | 由上面两项拼装 | 是 | 全局唯一；**不能只写 uniqueId** |
| Username | `dev:{productId}:{uniqueId}` | 由上面两项拼装 | 是 | `dev:` 后必须与 Client ID 完全一致 |
| Password | 空，或产品级密钥 | 见 4.3.3 | 条件 | 当前方案不设密码；若平台启用鉴权则填产品级密钥 |
| MQTT 版本 | 3.1.1 | 固定建议值 | 是 | MQTT 5.0 也可支持，但设备接入建议优先 3.1.1 |
| Keep Alive | `60` 秒 | 固定建议值 | 是 | 允许范围 30～300 秒 |
| Clean Session | `false` / `0` | 固定值 | 是 | 持久会话；MQTT 5 对应 Clean Start=false，并设置会话过期时间 |
| LWT | 不设置 | 固定要求 | 否 | CONNECT 时还没有 did，不使用遗嘱 Topic |
| QoS | 0 或 1 | 按 Topic 表 | 是 | 禁止使用 QoS2 |
| `cid` | 注册应答的 `companyID` | 服务器返回 | 注册后必需 | 企业/租户标识，原样保存 |
| `aid` | 注册应答的 `productID` | 服务器返回 | 注册后必需 | 产品/应用标识，原样保存 |
| `did` | 注册应答的 `did` | 服务器返回 | 注册后必需 | 平台正式设备 ID，原样保存 |

### 4.3.2 参数拼装示例

假设设备持有的身份为：

```text
productId = PROD001
uniqueId  = ABCDEFGHIJKLMN
```

则测试环境 CONNECT 参数为：

```text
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
Client ID = ABCDEFGHIJKLMN              # 错：漏了 productId，不同产品间会撞号
Username  = dev:ABCDEFGHIJKLMN          # 错：必须与 Client ID 完全对应
Client ID = dev:PROD001:ABCDEFGHIJKLMN  # 错：Client ID 不能带 dev:
uniqueId  = ABC/DEF                     # 错：含 / 会破坏 Topic 层级
Client ID 与 Username 使用不同的 productId 或 uniqueId  # 错：会被认证拒绝
Broker 使用固定 IP                      # 错：失去 DNS 调度，生产 TLS 也无法校验证书域名
```

### 4.3.3 ⚠️ 关于认证强度（待平台确认）

`uniqueId` 在 BLE 广播里是 **明文公开** 的，任何人靠近设备都能扫到。如果 MQTT 只用 `(productId, uniqueId)` 做认证，那么拿到一台设备标识的人就能在 MQTT 侧冒用它的身份。

三种处理方式：

| 方案 | 设备端额外成本 | 安全性 | 说明 |
|---|---|---|---|
| **A. 不设密码**（当前默认） | 无 | 低：扫到广播即可冒用 | 与"设备不持有任何凭据"最一致；适用于低风险消费设备 |
| **B. 产品级密钥 `productKey`** | 产测多烧一个产品级常量 | 中：需逆向固件才能拿到 | 不增加每台设备工序，**推荐** |
| **C. 设备级密钥 `deviceSecret`** | 每台一个，需导入并绑定 | 高 | 实质上等同于换名的 license，与三方 ID 初衷冲突 |

> 本文档默认按 **A** 书写（Password 留空）。平台侧确认采用 B 或 C 后，请同步修改本表、4.3.1 的 Password 行，以及第 7 章产测流程。

## 4.4 生产环境 TLS

生产环境使用 `ssl://<平台提供的设备接入域名>:8883`。服务器证书由平台负责，客户端只需在自己的 MQTT/TLS 库里打开以下配置（使用成熟的库时不需要自己实现加密）：

```text
Broker Host      = 平台提供的生产域名（不要写死 IP）
Broker Port      = 8883
TLS              = enabled，最低 TLS 1.2
CA Certificate   = 平台指定的根 CA / 中间 CA
SNI              = Broker Host
Verify Peer      = true   （校验证书链和有效期）
Verify Hostname  = true   （证书 SAN 必须匹配 Broker Host）
```

另外三点必须注意：

1. **禁止** 用「信任所有证书」或关闭校验来绕过握手失败；
2. TLS 握手前设备时间必须基本正确（RTC / NTP / 蜂窝网络授时），否则证书会被判为未生效或已过期；注册应答里的 `serverTime` 在握手之后才能拿到，**不能替代** 设备时钟；
3. 设备要能更新 CA（固件升级更新证书包，或预置新旧两张 CA），以应对平台换证。

> TLS 握手失败时 MQTT CONNECT 还没发出，应按 **TLS 问题** 排查，而不是查用户名密码。

## 4.5 连接 → 订阅 → 注册 → 取身份

### 4.5.1 调用顺序

```text
设备网络就绪
  → DNS 解析 Broker 域名
  → 建立 TCP 连接；生产环境还要完成 TLS 握手和证书校验
  → 创建/初始化 MQTT Client
  → 设置 Client ID（productId:uniqueId）、Username、Password、Keep Alive、Clean Session
  → 发送 MQTT CONNECT
  → 收到 CONNACK code=0（平台已按 productId+uniqueId 反查通过）
  → 订阅 down/{productId}/{uniqueId}/sys/register/reply
  → 收到 SUBACK 成功
  → 发布注册请求到 up/{productId}/{uniqueId}/sys/register
  → 持续轮询网络并等待注册应答
  → 解析并保存 companyID、productID、did
  → 拼出正式业务 Topic
  → 订阅正式下行 Topic
  → 进入业务收发循环
  → 处理 PUBLISH、PUBACK、PINGREQ/PINGRESP、断线和重连
```

**顺序不能颠倒**：必须先订阅注册应答，再发布注册请求。否则服务器应答很快时，客户端可能还没订阅成功而丢失应答。

### 4.5.2 三层成功判据

| 层级 | 成功标志 | 还不能说明什么 |
|---|---|---|
| TCP / TLS 层 | Socket 已连接；生产环境 TLS 握手成功 | 不能说明用户名和密码正确 |
| MQTT 层 | 收到 `CONNACK code=0` | 不能说明设备已经取得 did |
| 平台业务层 | 收到注册应答，并完成正式 Topic 订阅 | 才能正常收发物模型和业务消息 |

### 4.5.3 注册超时与重试

1. 发布注册请求后等待 5～10 秒；
2. 超时后保持 MQTT 连接并重新发布注册请求；
3. 使用 1、2、4、8、16、30 秒等退避间隔；
4. 每次 TCP / MQTT 重连成功后都重新执行一次注册；
5. 注册是 **幂等** 操作；
6. 注册成功后不需要发布 `online`、`offline` 或应用层心跳 Topic。

### 4.5.4 完整时序

```text
设备                MQTT Broker                 平台服务
 |                       |                          |
 |-- DNS/TCP/TLS ------->|                          |
 |-- MQTT CONNECT ------>|                          |
 |<-- CONNACK code=0 ----|                          |
 |-- SUB register/reply ->|                         |
 |<-- SUBACK ------------|                          |
 |-- PUB register ------>|---- 注册请求 ---------->|
 |                       |<--- 注册应答 ------------|
 |<-- PUBLISH reply -----|                          |
 |-- 保存 cid/aid/did     |                          |
 |-- SUB 正式 Topic ----->|                         |
 |<-- SUBACK ------------|                          |
 |-- PUB biz/event ------>|---- 业务数据 ---------->|
 |<-- PUBLISH 下行 -------|<--- 配置/服务 -----------|
 |-- 应用配置并读回实际值  |                          |
 |-- PUB biz 回报实际值 -->|---- 配置确认 ---------->|
```

重要顺序：

1. CONNECT 成功后先订阅注册应答；
2. 再发布注册请求；
3. 收到 `companyID/productID/did` 后再拼正式 Topic；
4. 正式订阅成功后才进入业务循环；
5. 平台下发配置后，设备必须应用配置并 **再次上报实际生效值**，平台收到回报后才确认或修改平台侧配置状态。

## 4.6 Topic 规范

### 4.6.1 Topic 怎么拼

结构是 `方向 / 归属 / 类型`：

```text
up/{productId}/{uniqueId}/sys/register   注册阶段：还没有 did，用设备自带的两种身份定位
up/{cid}/{aid}/sys/bootstrap             产品级系统服务：只需要企业 + 产品
up/{cid}/{aid}/{did}/biz                 设备级业务：企业 + 产品 + 设备
down/...                                 平台下行，归属规则相同
```

- `up` = 设备 → 平台，`down` = 平台 → 设备；
- 注册前只有 `{productId}` 和 `{uniqueId}`；注册成功后所有 Topic 改用 `{cid}/{aid}/{did}`；
- **一个设备的全部业务只走一个 `biz` Topic**，具体业务由 Payload 里的 `method` 区分，`biz` 后面不要再拼能力标识符。

| 变量 | 含义 | 获取方式 | 示例 |
|---|---|---|---|
| `{productId}` | 产品级标识 | 平台分配，烧录固件 | `PROD001` |
| `{uniqueId}` | 设备唯一标识 | 厂商生成，写入固件 | `ABCDEFGHIJKLMN` |
| `{cid}` | 企业/租户 ID | 注册应答 `companyID` | `company001` |
| `{aid}` | 产品/应用 ID | 注册应答 `productID` | `PROD001` |
| `{did}` | 平台正式设备 ID | 注册应答 `did` | `deviceid` |

> 所有值必须原样使用，不得改变大小写、增加前后缀或用空字符串代替。发布 Topic 不得包含 `+` 或 `#`。

### 4.6.2 设备上行 Topic

| Topic | QoS | 用途 | 报文 |
|---|:---:|---|:---:|
| `up/{productId}/{uniqueId}/sys/register` | 1 | 注册，换取 did/cid/aid | 4.7.2 |
| `up/{cid}/{aid}/sys/bootstrap` | 1 | 查询归属节点和接入地址 | 附录 B.1 |
| `up/{cid}/{aid}/sys/timesync` | 0 | 请求服务器时间 | 附录 B.1 |
| `up/{cid}/{aid}/{did}/biz` | 0/1 | 属性上报、查询配置、对平台下发的应答 | 4.7.3～4.7.5 |
| `up/{cid}/{aid}/{did}/event` | 1 | 事件上报 | 4.7.6 |
| `up/{cid}/{aid}/{did}/broadcast/ack` | 1 | 广播回执 | 4.7.7 |

### 4.6.3 设备下行 Topic

| Topic | QoS | 用途 | 报文 |
|---|:---:|---|:---:|
| `down/{productId}/{uniqueId}/sys/register/reply` | 1 | 注册应答 | 4.7.2 |
| `down/{cid}/{aid}/sys/bootstrap/reply` | 1 | 接入地址应答 | 附录 B.1 |
| `down/{cid}/{aid}/sys/timesync/reply` | 0 | 时间同步应答 | 附录 B.1 |
| `down/{cid}/{aid}/{did}/biz` | 1 | 设置属性、调用服务、平台通知 | 4.7.4～4.7.5 |
| `down/{cid}/{aid}/{did}/broadcast/notice` | 1 | 设备级广播 | 4.7.7 |
| `down/{cid}/{aid}/broadcast` | 1 | 产品级广播 | 4.7.7 |
| `down/{cid}/broadcast` | 1 | 企业级广播 | 4.7.7 |

### 4.6.4 订阅清单

刚完成 MQTT CONNECT 时只订阅：

```text
down/{productId}/{uniqueId}/sys/register/reply
```

收到注册应答后订阅：

```text
down/{cid}/{aid}/sys/bootstrap/reply
down/{cid}/{aid}/sys/timesync/reply
down/{cid}/{aid}/{did}/biz
down/{cid}/{aid}/{did}/broadcast/notice
down/{cid}/{aid}/broadcast
down/{cid}/broadcast
```

**禁止订阅**：

```text
down/#
down/{cid}/{aid}/#
up/#
$share/...
```

## 4.7 报文规范

### 4.7.1 通用消息体

Payload 直接是一个 JSON 对象，注册、biz、event 的 Payload 统一使用下面的公共字段：

| 字段 | 类型 | 说明 |
|---|---|---|
| `method` | string | 消息类型，例如 `register`、`report_property_current_list`；全小写，区分大小写 |
| `seq_id` | int | 请求序号，**整数**。设备发起的请求每次递增；应答必须原样回带请求的 `seq_id` |
| `did` | string | 注册应答中的 `did`；注册请求本身不带 |
| `timestamp` | int64 | UTC 毫秒时间戳，C 代码用 `int64_t` 保存 |
| `code` | int | 只出现在应答中，`0` 表示成功，非 0 表示失败 |

**请求与应答的配对规则**：应答的 `method` 与请求相同，`seq_id` 与请求相同，并增加 `code`。

物模型数据统一放在对象字段中，**不再序列化成字符串**：

| 场景 | 方向 | `method` | 能力 ID 字段 | 参数字段 |
|---|---|---|---|---|
| 属性上报 | 上行 biz | `report_property_current_list` | `property_id_list[].property_id` | `property_id_list[].property_param` |
| 平台设置属性 | 下行 biz | `set_property_capability` | `property_id` | `property_param` |
| 平台查询属性 | 下行 biz | `get_property_capability` | `property_id` | 应答中的 `property_param` |
| 平台调用服务 | 下行 biz | `execute_service` | `service_id` | `service_param` |
| 平台通知 | 下行 biz | `notice_reset`、`notice_reboot` 等 | — | 见各通知定义 |
| 事件上报 | 上行 event | `device_event_report` | `event_id` | `param` |

### 4.7.2 注册

**请求** —— Topic：`up/{productId}/{uniqueId}/sys/register`，QoS1。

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

| 字段 | 类型 | 必填 | 说明 |
|---|---|:---:|---|
| `method` | string | 是 | 固定 `register` |
| `seq_id` | int | 是 | 非 0 的请求序号 |
| `init_flag` | int | 是 | `0`=正常上线；`1`=恢复出厂后的初次注册。设备能确定自己被复位过时填 `1`，不确定就填 `0` |
| `productId` | string | 是 | 与 CONNECT 中的 productId 一致 |
| `uniqueId` | string | 是 | 与 CONNECT 中的 uniqueId 一致 |
| `api_version` | string | 否 | 平台 API 版本；暂无填 `""` |
| `sdk_version` | string | 否 | SDK 版本；暂无填 `""` |
| `country_code` | string | 否 | 国家码，如 `CN` |
| `mac_addr` | string | 否 | 设备 MAC，作辅助唯一码，可填 `""` |

> `license`、`did`、`ctei`、`passwd` **设备不要填**：平台已通过 MQTT CONNECT 的 `productId + uniqueId` 反查出 license，再由 license 得出 did，由服务端回填更可信，也避免设备侧伪造。

**应答** —— Topic：`down/{productId}/{uniqueId}/sys/register/reply`

```json
{
  "did": "deviceid",
  "companyID": "company001",
  "productID": "PROD001",
  "serverTime": 1792403756049,
  "keepAlive": 60
}
```

| 字段 | 类型 | 设备处理 |
|---|---|---|
| `did` | string | 保存为正式设备 ID |
| `companyID` | string | 保存为 `{cid}` |
| `productID` | string | 保存为 `{aid}` |
| `serverTime` | int64 | 服务器毫秒时间，可用于首次粗校时 |
| `keepAlive` | int | 建议 Keep Alive 秒数 |

> 只有 `did`、`companyID`、`productID` 都有效，才能拼接正式 Topic。

### 4.7.3 属性上报

Topic：`up/{cid}/{aid}/{did}/biz`

设备本地属性变化后上报 **实际生效值**，可以只报有变化的属性，也可以一次报多个。

```json
{
  "method": "report_property_current_list",
  "seq_id": 10001,
  "did": "deviceid",
  "timestamp": 1792403756049,
  "property_id_list": [
    { "property_id": "SprayMode",   "property_param": { "value": 0 } },
    { "property_id": "GearLevel",   "property_param": { "value": 2 } },
    { "property_id": "ScreenSwitch","property_param": { "value": 1 } }
  ]
}
```

平台应答（下行 biz）：

```json
{
  "method": "report_property_current_list",
  "seq_id": 10001,
  "did": "deviceid",
  "code": 0
}
```

**`property_param` 的形状**：

| 能力项类型 | `property_param` 写法 | 示例 |
|---|---|---|
| 标量（boolean / enum / int） | `{"value": <值>}` | `{"value": 2}` |
| 结构（struct / object） | 直接给出字段对象 | `{"StartTime":28800,"EndTime":72000}` |
| 数组（array） | `{"value": [<元素>…]}` | `{"value":[1,2,3]}` |

> ⚠️ **待平台侧确认**：标量与数组能力项的 `property_param` 外层键名，需以平台当前下发的物模型定义为准。若平台约定直接使用裸值或按能力 ID 作键，按平台约定执行；本指南默认采用 `{"value": …}`，接入前请与平台确认一次。

### 4.7.4 平台设置属性

平台通过 `down/{cid}/{aid}/{did}/biz` 下发，**只带需要修改的字段**：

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

设备处理完成后向上行 `biz` 应答，`seq_id` 原样回带：

```json
{
  "method": "set_property_capability",
  "seq_id": 20001,
  "did": "deviceid",
  "code": 0
}
```

然后 **必须** 重新读取实际生效值，用 `report_property_current_list`（新的 `seq_id`）上报，平台以这次上报作为配置已生效的依据：

```text
平台下发 set_property_capability
  → 设备校验 property_id 和 property_param
  → 设备写入配置
  → 设备应答 code
  → 设备重新读取实际值
  → 设备上报 report_property_current_list
  → 平台确认/更新该设备的配置状态
```

规则：

1. 上报的是设备读回的 **实际值**，不能复制平台下发值；
2. 执行失败时应答真实的非 0 `code`，**不能伪报成功**；
3. 不要自创 `biz/reply` 之类的 Topic，应答和上报都发到上行 `biz`。

### 4.7.5 平台调用服务

平台通过 `down/{cid}/{aid}/{did}/biz` 下发：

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

设备应答：

```json
{
  "method": "execute_service",
  "seq_id": 20002,
  "did": "deviceid",
  "code": 0
}
```

解析步骤：

1. 读取 `method`，等于 `execute_service` 时进入服务分发；
2. 用 `seq_id` 检查是否已处理过，避免 QoS1 重复投递造成重复执行；
3. 按 `service_id` 找到处理函数；
4. 校验 `service_param` 的字段、类型、范围、枚举；
5. 执行控制并应答；
6. 若服务改变了属性状态，重新上报实际属性值。

> 服务是否有入参、入参字段是什么，以平台下发的物模型为准。

### 4.7.6 事件上报

Topic：`up/{cid}/{aid}/{did}/event`

```json
{
  "method": "device_event_report",
  "seq_id": 10006,
  "did": "deviceid",
  "timestamp": 1792403756049,
  "event_id": "100001",
  "param": {
    "参数名1": "参数值1",
    "参数名2": 2
  }
}
```

| 字段 | 类型 | 说明 |
|---|---|---|
| `timestamp` | int64 | 事件 **发生时** 的时间戳 |
| `event_id` | string | 平台分配的事件 ID |
| `param` | object | 事件附属参数；没有就不传 |

> 示例中的 `100001` 只演示格式，实际事件 ID 与参数由平台分配，**设备不能自行虚构**。

### 4.7.7 广播

| 范围 | Topic | 说明 |
|---|---|---|
| 设备级 | `down/{cid}/{aid}/{did}/broadcast/notice` | 只发给指定设备 |
| 产品级 | `down/{cid}/{aid}/broadcast` | 发给该产品当前在线设备 |
| 企业级 | `down/{cid}/broadcast` | 发给该企业当前在线设备 |

广播 Payload：

```json
{
  "ver": 1,
  "method": "broadcast.notice",
  "id": "9006",
  "ts": 1792403756049,
  "code": 0,
  "msg": "",
  "data": {
    "title": "维护通知",
    "content": "设备将在低峰期升级"
  }
}
```

广播回执 Topic：`up/{cid}/{aid}/{did}/broadcast/ack`

```json
{
  "SEQID": "9006"
}
```

- 回执必须原样回带广播 `id`；`0`、`null` 或缺失会被拒绝，重复回执是安全的；
- 广播建议控制在 4 KB 以内；
- 广播是通知类能力，设备离线时可能 **永久错过**，不得用于必须送达的配置或关键控制命令。

### 4.7.8 查询当前配置与期望配置（可选）

设备可主动查询平台侧设备影子中保存的配置，用于上报前自检、掉线后补状态、排查「平台值与设备值不一致」。

| 方法 | 查什么 |
|---|---|
| `get_property_current_list` | **当前配置**：设备最近一次上报的实际生效值 |
| `get_property_expect_list` | **期望配置**：平台下发给设备的目标值 |

```json
{
  "method": "get_property_current_list",
  "seq_id": 30001,
  "did": "deviceid",
  "timestamp": 1792403756049,
  "property_id_list": ["SprayMode", "GearLevel"]
}
```

应答由平台发到下行 `biz`：

```json
{
  "code": 0,
  "did": "deviceid",
  "method": "get_property_current_list",
  "seq_id": 30001,
  "property_id_list": [
    { "property_id": "SprayMode", "property_param": { "value": 0 } },
    { "property_id": "GearLevel", "property_param": { "value": 2 } }
  ]
}
```

解析要点：

1. 先比较应答里的 `seq_id` 与请求是否一致，不一致直接丢弃；
2. `property_param: {}` 表示 **没有值**（从未下发 / 从未上报），不是错误；
3. 查询 **只读**，不修改平台侧配置，也不改变设备本地状态；
4. 查询结果只用于本地判断，**不要** 用它替代 `report_property_current_list` 上报。

## 4.8 QoS、会话、保活与重连

### 4.8.1 QoS

- QoS0：最多一次，可能丢失，适合可周期补报的数据；
- QoS1：至少一次，可能重复，适合注册、配置、事件和重要业务；
- QoS2：平台不使用，**设备禁止配置**。

> 使用 QoS1 时必须处理重复 PUBLISH，有副作用的 biz 指令必须按 `seq_id` 去重。

### 4.8.2 Keep Alive

建议 60 秒。客户端库应自动发送 MQTT `PINGREQ` 并等待 `PINGRESP`。**不要** 另外发布 `sys.heartbeat` 自定义心跳 Topic。客户端主循环必须持续运行。

### 4.8.3 Clean Session

- MQTT 3.1.1：`Clean Session = false`；
- MQTT 5：`Clean Start = false`，`Session Expiry Interval = 86400`。

即使使用持久会话，设备重连后仍应重新注册并确认正式订阅状态。

### 4.8.4 断线重连

```text
检测断线
  → 关闭旧 Socket/TLS
  → 延时退避
  → DNS 重新解析域名
  → TCP/TLS 重连
  → MQTT CONNECT
  → 订阅 register/reply
  → 重新注册
  → 取得/确认 cid、aid、did
  → 恢复正式订阅
  → 恢复业务发送
```

建议退避 1、2、4、8、16、30、60 秒，并加入随机抖动。**同一 `(productId, uniqueId)` 只允许一条连接**，测试程序和设备不能同时使用同一组身份。

## 4.9 Payload 通用约束

1. 编码使用 UTF-8；
2. Payload 必须是合法 JSON 对象，除 timesync 外不要发送空载荷；
3. Payload 没有外层信封，直接就是消息体；
4. Topic、字段名、`method`、能力 ID 均 **区分大小写**；
5. `seq_id` 是整数，应答原样回带请求的 `seq_id`；
6. `property_param`、`service_param`、`param` 都是 JSON 对象，不要序列化成字符串；
7. 上行普通 Payload 最大 32 KB，不做应用层分片；
8. 广播建议最大 4 KB；
9. Retain 通常为 false；
10. 密码不得写进业务 Payload 或日志；
11. 必填字段缺失、类型错误或越界时 **不得** 直接执行控制动作；
12. 有副作用的 biz 命令必须按 `seq_id` 实现幂等；广播按广播 `id` 去重。

## 4.10 产测与设备登记（三方 ID）

三方 ID 流程 **没有 license 发放环节**，产测只需要保证"平台认识这个 uniqueId"。

| 环节 | 厂商侧 | 平台侧 |
|---|---|---|
| 产品准备 | 烧录 `productId` | 创建产品，分配 productId |
| 设备标识 | 生成 `uniqueId` 并写入设备，做写保护 | — |
| 批次登记 | 向平台提交本批 uniqueId 清单 | 「外部授权码」导入，自动生成 license 并建立映射 |
| 校验 | 抽查若干台，抓包确认 MQTT CONNECT 中的 productId/uniqueId 与清单一致 | 抽查 uniqueId 可被反查到 |
| 出厂 | 保留批次号与 uniqueId 记录，便于追溯 | — |

**硬性要求**：

- `uniqueId` 不得复用、不得批量相同；
- 同一 `(productId, uniqueId)` 只能对应一台物理设备；
- 出厂后 `uniqueId` 不可被改写（写保护）；
- 产测清单与平台导入批次必须能对上，否则设备上线会被拒。

## 4.11 4G 验收清单

**连接前**

- [ ] 使用域名，没有写死解析 IP；
- [ ] `productId` 为平台分配值，已烧录固件；
- [ ] `uniqueId` 已写入并写保护，字符集仅含 `[A-Za-z0-9_-]`；
- [ ] Client ID 等于 `{productId}:{uniqueId}`，**不是** 只写 uniqueId；
- [ ] Username 等于 `dev:{productId}:{uniqueId}`，与 Client ID 完全对应；
- [ ] Password 按 4.3.3 确定的方案填写（当前为空）；
- [ ] 该设备的 uniqueId 已在「外部授权码」导入成功；
- [ ] Keep Alive 为 60；
- [ ] Clean Session 为 false；
- [ ] 未设置 LWT；
- [ ] 生产环境已启用 TLS、SNI、CA 和域名校验。

**注册阶段**

- [ ] 收到 `CONNACK code=0`；
- [ ] 先订阅 `down/{productId}/{uniqueId}/sys/register/reply`，再发布注册请求；
- [ ] 注册请求 `method="register"`，`seq_id`、`init_flag` 是整数；
- [ ] 注册请求携带的 `productId` / `uniqueId` 与 CONNECT 中完全一致；
- [ ] 收到并保存 `did/companyID/productID`；
- [ ] 注册超时会退避重试。

**正式订阅**

- [ ] 已订阅设备级 biz、设备级广播、产品级广播和企业级广播；
- [ ] 没有订阅 `down/#`、`down/{cid}/{aid}/#` 或 `$share/...`。

**物模型上行**

- [ ] 属性上报使用 `report_property_current_list`，能力 ID 填在 `property_id`；
- [ ] `property_param` 是 JSON 对象；
- [ ] `seq_id` 是整数，每次新上报递增；
- [ ] `did` 及 Topic 中的 cid、aid、did 与注册应答一致。

**物模型下行**

- [ ] 业务下行从 `down/{cid}/{aid}/{did}/biz` 接收；
- [ ] 按 `method` 分发，再按 `property_id` / `service_id` 找到处理函数；
- [ ] 校验参数字段类型、范围和枚举值；
- [ ] 按 `seq_id` 去重，有副作用的命令不会重复执行；
- [ ] 应答带回相同的 `method` 和 `seq_id`，并填写真实 `code`；
- [ ] 配置或服务生效后重新上报实际属性值。

**重连**

- [ ] 使用退避和随机抖动；
- [ ] 重新 DNS 解析；
- [ ] 重新 CONNECT、注册并恢复正式订阅；
- [ ] 不会因两台设备共用同一 `(productId, uniqueId)` 而互相顶掉。

## 4.12 4G 常见问题

| 现象 | 优先检查 |
|---|---|
| TCP 连不上 | 域名解析、端口、防火墙、路由、是否错误使用内网地址 |
| TLS 握手失败 | TLS 版本、CA、SNI、证书域名、系统时间、证书有效期 |
| CONNACK 4/5 | Client ID / Username 是否等于 `{productId}:{uniqueId}`；该 uniqueId 是否已导入 |
| CONNACK 成功但发布失败 | Topic 是否在 ACL 范围，cid/aid/did 是否正确 |
| 注册一直无应答 | 是否先订阅 reply；Topic 是否使用 productId/uniqueId；Payload 是否为合法 JSON |
| 注册有应答但业务收不到 | 是否保存 companyID/productID/did；是否完成正式订阅 |
| biz 上行静默失败 | 是否还在用旧的 `METHOD/SEQID/BODY` 外层信封；`method` 是否拼错；`seq_id` 是否写成字符串 |
| 收到下行但解析不到能力 | 是否按 `method` + `property_id`/`service_id` 分发；大小写是否一致 |
| 配置下发后平台状态不变 | 设备是否应用后重新上报 `report_property_current_list` |
| 重连后不再收消息 | 是否重新注册并恢复正式订阅 |
| 同一命令执行两次 | QoS1 重投，未按 `seq_id` 做幂等 |
| 连接反复被断开 | 是否有另一台设备用了相同的 `(productId, uniqueId)` |

---

# 第 5 章 WiFi 接入（规划中）

> ⚠️ **本章为占位骨架，内容待确定。** 在 WiFi 产品立项前，请勿据此开发。

## 5.1 与 4G 的关系

WiFi 与 4G **共用同一套身份模型与应用层协议**，唯一差异在 **网络接入（配网）** 环节。

| 层次 | 4G | WiFi | 是否复用 |
|---|---|---|---|
| 身份与注册 | productId + uniqueId | 同 | ✅ 完全复用 |
| 连接与 TLS | 第 4.3 / 4.4 节 | 同 | ✅ 完全复用 |
| Topic 规范 | 第 4.6 节 | 同 | ✅ 完全复用 |
| 报文与 method | 第 4.7 节 | 同 | ✅ 完全复用 |
| QoS / 重连 | 第 4.8 节 | 同 | ✅ 完全复用 |
| **网络接入** | 插卡即用 | **需配网** | ❌ 唯一差异 |

## 5.2 应用层复用边界

WiFi 设备的 **第 4.3 节起的全部内容原样适用**，本章只描述配网环节。写作本文档时，请把第 4 章的「4G」读作「WiFi」。

## 5.3 配网（TODO）

> **待定项**：配网方式尚未确定，候选方案如下，立项时择一：

| 方案 | 用户操作 | 优点 | 缺点 |
|---|---|---|---|
| SoftAP 配网 | 连设备热点后在 APP 内填 WiFi 账号密码 | 兼容性好、成功率稳定 | 用户需手动切网，步骤多 |
| BLE 辅助配网 | APP 经蓝牙把 WiFi 凭据传给设备 | 体验流畅，可与 BLE 能力复用 | 需 BLE 硬件，双栈固件 |
| 一键配网（SmartConfig） | 手机广播凭据，设备侧嗅探 | 无感 | 成功率受路由/机型影响 |

**待补充内容**：

- [ ] 选定配网方案并说明版本差异（仅 2.4G / 支持 5G）
- [ ] 配网状态机：待配网 → 配网中 → 已入网 → 已注册 → 在线
- [ ] 配网超时与失败重试策略、最大重试次数
- [ ] 配网失败的原因码与用户提示文案
- [ ] 换网 / 解绑 / 恢复出厂后的重新配网流程
- [ ] 配网期间的其他能力（如指示灯、提示音）是否可用

## 5.4 WiFi 差异清单（TODO）

| 项目 | 差异点 | 状态 |
|---|---|---|
| Broker 接入地址 | 是否与 4G 相同 | 待定 |
| 网络状态属性 | 是否需要上报 RSSI / SSID（涉及能力项与隐私） | 待定 |
| 断网重连 | WiFi 切换/重新认证与 4G 掉线的重连策略是否一致 | 待定 |
| 配网失败处理 | 是否允许用户从 APP 直接触发重新配网 | 待定 |
| 固件 OTA | 走平台 OTA 通道还是本地网络 | 待定 |

## 5.5 WiFi 验收清单（TODO）

- [ ] 待 5.3 / 5.4 定稿后补充

---

# 第 6 章 物模型与能力映射

> 本章解决一个必须提前对齐的问题：**同一款产品的蓝牙版与 4G/WiFi 版，字段必须能对上。**

## 6.1 能力 ID 命名规则

| 规则 | 说明 |
|---|---|
| 风格 | PascalCase，如 `SprayMode`、`FactoryReset` |
| 唯一性 | 全局唯一，不得与同类产品冲突 |
| 稳定性 | 一经定稿不得修改，改名等同于破坏兼容 |
| 区分 | 能力 ID 是稳定标识，**不同于** 可修改的中文显示名称 |
| 类型前缀 | 建议属性用语义名，服务用 `XxxService`/动词开头，事件用 `EvtXxx` |

## 6.2 BLE ↔ 物模型 ↔ MQTT 三列映射（以香薰机为例）

| 能力项（物模型） | 类型 | BLE 字段 | MQTT `method` | 一致性 |
|---|---|---|---|---|
| `SprayWakeSwitch` | prop boolean | `WakeSwitch` | `set_property_capability` / `report_property_current_list` | ⚠️ 命名不一致 |
| `NozzleSelect` | prop enum | `NozzleSelect` | 同上 | ✅ |
| `ScreenSwitch` | prop boolean | `ScreenSwitch` | 同上 | ✅ |
| `LeftSprayTimerSchedule` | prop struct | `TimerSchedule` | 同上 | ⚠️ BLE 仅一套 |
| `RightSprayTimerSchedule` | prop struct | — | 同上 | ⚠️ BLE 缺失 |
| `SprayMode` | prop enum | `SprayMode` | 同上 | ✅ |
| `GearLevel` | prop enum | `GearLevel` | 同上 | ✅ |
| `GearSprayDuration` | prop int（只读） | `GearSprayDuration` | 仅 `report_property_current_list` | ✅ |
| `GearSprayInterval` | prop int（只读） | `GearSprayInterval` | 仅 `report_property_current_list` | ✅ |
| `LeftSprayDuration` | prop int | 同名 | 同上 | ✅ |
| `LeftSprayInterval` | prop int | 同名 | 同上 | ✅ |
| `RightSprayDuration` | prop int | 同名 | 同上 | ✅ |
| `RightSprayInterval` | prop int | 同名 | 同上 | ✅ |
| `FactoryReset` | svc | `reset_config` | `execute_service` | ⚠️ 语义差异，见 6.4 |

**映射表的用途**：

- APP 一份 UI，两种连接方式各写一层适配，字段名在适配层做映射；
- 厂商实现固件时按本表核对，避免"蓝牙叫 A、4G 叫 B"。

## 6.3 同一产品多模并行的一致性要求

同一款产品如果既有蓝牙版又有 4G/WiFi 版，**必须** 满足：

1. **能力项 ID 唯一** —— 不能蓝牙一套字段、4G 一套字段各自登记；
2. **默认值一致** —— 两个版本的出厂默认值必须相同，否则同一用户在两个版本间迁移会看到参数跳变；
3. **取值范围一致** —— 枚举值、最小/最大值、步长必须相同；
4. **只读/读写属性一致** —— 不能一边可写一边只读；
5. **字段名允许不同，但必须在 6.2 映射表登记** —— 未登记的不允许上线；
6. **行为语义一致** —— 例如"休眠"在两种连接方式下必须表现相同（是否断链、是否影响定时）；
7. **设备身份一致** —— 同一台设备若同时支持 BLE 与 4G/WiFi，两条通道必须上报完全相同的 `(productId, uniqueId)`；为满足 MQTT 的 Topic 与 Client ID 约束，`uniqueId` 一律按 `[A-Za-z0-9_-]` 生成（见 2.3），**不要**在蓝牙版用 MAC、4G 版用另一套编码。

> **当前已知待解决项**：BLE 协议中 `WakeSwitch` 与物模型 `SprayWakeSwitch` 命名不一致；BLE 仅有一套 `TimerSchedule`，物模型已拆为左右两套。蓝牙固件需升级对齐，或在映射表中显式登记为一对多关系。

## 6.4 只读项 / 服务 / 事件在各方式的差异

| 类型 | BLE 处理 | MQTT 处理 | 注意 |
|---|---|---|---|
| 只读属性 | 只出现在 `get_*` 的回复中，**不得出现在请求** | 只能由设备上报，平台不下发 | 两边都不得作为写入目标 |
| 读写属性 | `set_<属性>` 命令 | `set_property_capability` | 写入后必须回读实际值 |
| 服务 | `reset_config` 这类无参命令 | `execute_service` + `service_param` | 语义可能不同，需逐项确认 |
| 事件 | 是否支持主动上报由产品定义 | `device_event_report` 发到 `event` Topic | BLE 若不支持，事件能力形同虚设，需在物模型里说明 |
| 主动上报 | 多数产品 **不做**，仅连接期间可读 | 属性变化即上报 | 两端状态一致性策略不同，APP 需分别处理 |

> **`FactoryReset` 的语义差异**：BLE 侧 `reset_config` 只恢复配置、**不重启**；MQTT 侧 `execute_service` 调用 `FactoryReset` 通常是"恢复出厂并重启"。同一产品双模时，必须统一为一种语义，或明确说明两种方式的差异。

---

# 第 7 章 平台侧准备与登记

## 7.1 productId 申请

| 项目 | 要求 |
|---|---|
| 申请方 | 厂商提供产品信息，平台创建产品并分配 productId |
| 唯一性 | 全局唯一，不得自行编造 |
| 烧录 | BLE：烧录进固件并随广播发出；4G：注册后由平台下发 |
| 注意 | productId **不是** 产品型号、SKU 或厂商内部编码 |

## 7.2 uniqueId 导入（BLE）

见 [3.7](#37-uniqueid-导入平台操作)。要点复述：

- 路径：平台 → 设备 → 外部授权码 → 导入；
- 文件：xlsx / csv，首列列名 `uniqueId`，UTF-8，≤ 5000 条/次；
- 校验：企业内唯一、大小写敏感、逐字节比对；
- **量产前必须导入完成**。

## 7.3 产测与 uniqueId 登记（4G / WiFi）

与 BLE 共用同一套导入流程（见 [3.7](#37-uniqueid-导入平台操作)），产测要求见 [4.10](#410-产测与设备登记三方-id)。

## 7.4 设备档案与产测

| 环节 | 平台侧 | 厂商侧 |
|---|---|---|
| 建档 | 产品、物模型、能力项 ID | 提供字段说明 |
| 产测 | 提供导入接口与批次登记 | 烧录 productId、写入 uniqueId 并记录 |
| 出厂 | — | 保留烧录记录与批次号，便于追溯 |

---

# 第 8 章 联调验收

## 8.1 通用验收项

- [ ] 物模型已定稿，能力项 ID 与平台配置一致；
- [ ] 设备身份已写入且不可篡改；
- [ ] 平台登记完成（导入记录 / 烧录记录）；
- [ ] 设备可被发现并完成绑定；
- [ ] 已解绑可再次绑定；
- [ ] 同一账号重复添加、跨账号添加的行为符合预期；
- [ ] 交付物齐全（见 2.7），双方接口人已确认。

## 8.2 分方式验收索引

| 方式 | 清单 |
|---|---|
| BLE | [3.11](#311-ble-验收清单) |
| 4G | [4.11](#411-4g-验收清单) |
| WiFi | [5.5](#55-wifi-验收清单todo)（待补） |

---

# 第 9 章 常见问题

按方式分组，细节见各章：

| 现象 | 可能属于 | 跳到 |
|---|---|---|
| 添加提示「设备未注册」 | BLE | 3.12 |
| 扫描不到蓝牙设备 | BLE | 3.12 |
| BLE 设备连上但零回复 | BLE | 3.12 |
| BLE 回复被判「与请求不一致」 | BLE | 3.12 |
| TCP / TLS 连不上 | 4G | 4.12 |
| CONNACK 4/5 | 4G | 4.12 |
| 注册无应答 / 有应答但收不到业务 | 4G | 4.12 |
| 配置下发后平台状态不变 | 4G | 4.12 |
| 同一命令执行两次 | 4G | 4.12 |
| 蓝牙版与 4G 版同一参数不一致 | 跨方式 | 第 6 章 |
| 配网失败 | WiFi | 5.3（待补） |

---

# 附录

## 附录 A：BLE 广播包字节级说明

### A.1 总体结构

```text
len（1 字节） | type（1 字节） | value（长度由 len 决定）

len = 1（type）+ value 字节数
单段总长度 = 1（len）+ len
```

一个广播包可包含多个数据段，APP 依次解析。

### A.2 三段逐字段说明

**authType（type = `0xF0`）**

| 项目 | 说明 |
|---|---|
| 作用 | 告诉 APP 设备采用哪种接入流程 |
| 值 | `0x10` 表示三方 ID 流程，为当前唯一支持值 |
| value 长度 | 固定 1 字节 |
| len | 固定 `0x02` |
| 生成方式 | 固件固定写入，无需额外烧录 |
| APP 使用方式 | 读到 `0xF0` 且值为 `0x10` 时进入三方 ID 流程 |

**uniqueId（type = `0x16`）**

| 项目 | 说明 |
|---|---|
| 作用 | 设备唯一标识，用于反查授权登记记录 |
| 格式 | 长度可变的字节数组 |
| value 内容 | 直接存放 uniqueId，不含额外前缀 |
| 长度要求 | 实际字节数 = `len - 1` |
| len | `1 + uniqueId 字节数` |
| 来源 | 厂商自选：MAC / 芯片 ID / 厂商 SN |
| 唯一性 | 厂商保障企业范围内唯一 |
| 生成方式 | 固件读取或生成，写入广播，按实际字节数设置 len |
| APP 使用方式 | 按 `len - 1` 读取，上报平台，平台据此反查登记记录 |

示例（ASCII `ABCDEFGHIJKLMN`，14 字节 → len `0x0F`）：

```text
0F 16 41 42 43 44 45 46 47 48 49 4A 4B 4C 4D 4E
```

**平台标识 + productId（type = `0xFF`）**

| 项目 | 说明 |
|---|---|
| 作用 | 标明设备属于平台，并提供产品级标识 |
| 格式 | 前 2 字节固定 `48 4D`（ASCII `HM`），其余全为 productId |
| productId | 平台统一分配，全局唯一，长度可变 |
| value 长度 | `2 + productId 字节数` |
| len | `1 + 2 + productId 字节数` |
| 生成方式 | productId 由平台分配，厂商烧录固件 |
| APP 使用方式 | 检查是否以 `HM` 开头；提取其余字节作为 productId，与 uniqueId 一起上报 |

示例（productId `PROD001`，7 字节 → len `0x0A`）：

```text
0A FF 48 4D 50 52 4F 44 30 30 31

48 4D                → HM，2 字节
50 52 4F 44 30 30 31 → productId：PROD001，7 字节
```

> value 仅包含 `HM` 和 productId，不增加其他前缀。

### A.3 字节序注意事项（16-bit UUID）

BLE 协议规定 16-bit UUID 在广播中按 **小端序** 存放。若固件把常量按大端写入，标准客户端（iOS / nRF Connect）解析出来会是翻转值。例如期望 `0x1824`，空中应写 `24 18`；写成 `18 24` 会被解析为 `0x2418`。

- 遇到"解析出的 UUID 与期望值互为高低字节颠倒"，**优先修正固件字节序**；
- APP 侧做兼容只能救某一版固件，新设备仍会出错。

## 附录 B：MQTT 补充报文与参考代码

### B.1 Bootstrap / 时间同步

**Bootstrap 请求** —— `up/{cid}/{aid}/sys/bootstrap`

```json
{ "seq_id": 2 }
```

**Bootstrap 应答** —— `down/{cid}/{aid}/sys/bootstrap/reply`

```json
{
  "seq_id": 2,
  "node": "107",
  "brokerUrls": ["mqtt.example.com:8883"],
  "reason": ""
}
```

| 字段 | 说明 |
|---|---|
| `seq_id` | 回显请求序号 |
| `node` | 设备归属节点标识 |
| `brokerUrls` | 平台建议的接入地址列表 |
| `reason` | 非空时表示地址可能为兜底值，应记录日志并允许配置覆盖 |

> 测试联调阶段直接使用 `mqtt-test.smartcloudcon.com:1883`，不要把不可达的内网兜底地址固化到设备中。

**时间同步请求** —— `up/{cid}/{aid}/sys/timesync`，Payload 为空对象 `{}`

**应答** —— `down/{cid}/{aid}/sys/timesync/reply`

```json
{ "serverTimeMs": 1792403756049 }
```

`serverTimeMs` 是 Unix 毫秒时间戳，C 代码应使用 `int64_t` 保存。

### B.2 method 全量对照

| `method` | 方向 | Topic | 用途 |
|---|---|---|---|
| `register` | 上行 | `up/{productId}/{uniqueId}/sys/register` | 注册 |
| — | 下行 | `down/{productId}/{uniqueId}/sys/register/reply` | 注册应答 |
| `report_property_current_list` | 上行 | `up/.../biz` | 属性上报 |
| `get_property_current_list` | 上行 | `up/.../biz` | 查当前配置 |
| `get_property_expect_list` | 上行 | `up/.../biz` | 查期望配置 |
| `set_property_capability` | 下行 | `down/.../biz` | 平台设置属性 |
| `get_property_capability` | 下行 | `down/.../biz` | 平台查询属性 |
| `execute_service` | 下行 | `down/.../biz` | 平台调用服务 |
| `notice_reset` / `notice_reboot` / `notice_bind_status` / `notice_lock_status` | 下行 | `down/.../biz` | 生命周期通知 |
| `device_event_report` | 上行 | `up/.../event` | 事件上报 |
| `broadcast.notice` | 下行 | `down/.../broadcast*` | 广播通知 |

> 完整的 `method` 列表与字段定义以平台下发的协议设计文档为准。

### B.3 客户端调用顺序（伪代码）

```c
/* 仅示意顺序，接口名按所选 MQTT 库替换 */

open_transport(BROKER_HOST, PORT);           /* TCP，生产环境在此做 TLS 握手 */
mqtt_init(&client, rx_buf, sizeof(rx_buf), tx_buf, sizeof(tx_buf), &callbacks);

params.client_id   = productId ":" uniqueId; /* 必须带 productId，不能只写 uniqueId */
params.username    = "dev:" productId ":" uniqueId;
params.password    = "";                     /* 当前方案；若启用产品级密钥则填 product_key */
params.keep_alive  = 60;
params.clean_session = 0;                    /* 持久会话 */
params.will_topic  = NULL;                   /* 不使用 LWT */

mqtt_connect(&client, &params, 8000);        /* 等待 CONNACK code=0 */

mqtt_subscribe(&client, "down/" productId "/" uniqueId "/sys/register/reply", 1, 3000);
mqtt_publish(&client, "up/" productId "/" uniqueId "/sys/register",
             register_json, strlen(register_json), 1, 0);

/* 循环 poll；收到注册应答后保存 did/companyID/productID，
   拼出正式 Topic 并订阅，然后进入业务循环 */
for (;;) {
    if (mqtt_poll(&client, 200) < 0) break;
}
```

### B.4 参考接口作用

| 接口 | 作用 | 关键参数 |
|---|---|---|
| DNS 解析 | 把 Broker 域名解析为 IP | 不要长期写死解析结果 |
| `socket()` / `connect()` | 创建并建立 TCP 连接 | 连接成功 ≠ MQTT 认证成功 |
| TLS 握手 | 在 TCP 上建立加密通道 | 传域名作为 SNI，校验证书链、域名、有效期 |
| 客户端初始化 | 初始化缓冲区、传输函数、回调 | 生命周期必须覆盖整个连接 |
| 连接 | 发送 CONNECT，等待 CONNACK | Client ID / Username / Password / KeepAlive / CleanSession |
| 订阅 | 发送 SUBSCRIBE，等待 SUBACK | Topic Filter、期望 QoS、超时 |
| 发布 | 向 Topic 发布 Payload | Topic、地址、长度、QoS、Retain |
| 轮询 | 驱动收包、回调、Keep Alive、QoS1 重传 | **必须周期调用**，长期不调用会断线 |
| 断开 | 主动发送 DISCONNECT | 正常退出时调用，同时关闭 Socket/TLS |

## 附录 C：名词解释

| 术语 | 说明 |
|---|---|
| **BLE** | 低功耗蓝牙。本文中设备与 APP 近场直连的传输方式 |
| **GATT** | BLE 的通用属性协议，定义特征值（Characteristic）读写与通知 |
| **MTU** | 最大传输单元。BLE 中单次可传的最大字节数，决定单帧上限 |
| **TLV** | Type-Length-Value，一种通用的二进制数据封装格式 |
| **authType** | BLE 广播中用于标识接入流程的字段，三方 ID 流程固定 `0x10` |
| **uniqueId** | 厂商自生成的设备唯一标识 |
| **productId** | 平台分配的产品级标识 |
| **license** | 平台内部生成的授权码，由 `(productId, uniqueId)` 反查得到；设备不持有 |
| **did / cid / aid** | 注册后获得的设备 / 企业 / 产品 ID |
| **MQTT** | 轻量级发布/订阅消息协议 |
| **Broker** | MQTT 服务器，负责连接、认证、订阅和转发 |
| **Client ID** | MQTT 连接唯一标识，三方 ID 设备要求等于 `{productId}:{uniqueId}` |
| **Topic** | MQTT 消息地址，`up` 上行 / `down` 下行 |
| **Topic Filter** | 订阅匹配表达式，`#` 匹配多层，`+` 匹配一层 |
| **Payload** | MQTT 消息内容，本文为 UTF-8 JSON 对象，无外层信封 |
| **QoS** | 服务质量：0 最多一次 / 1 至少一次 / 2 本平台禁止 |
| **Keep Alive** | MQTT 保活周期，通过 PINGREQ/PINGRESP 判断连接有效性 |
| **Clean Session** | 断开后是否保留会话，false 为持久会话 |
| **ACL** | 访问控制列表，限制设备只能收发自己的 Topic |
| **LWT / Will** | 遗嘱消息，本平台要求不设置 |
| **Retain** | 保留消息标志，普通业务消息不得随意设置 |
| **SNI** | TLS 握手中的服务器名称指示 |
| **CA** | 证书签发机构，设备通过预置 CA 校验服务器证书链 |
| **seq_id** | 整数请求序号，用于请求应答配对与下行去重 |
| **method** | MQTT 报文的消息类型 |
| **能力项** | 物模型中的属性 / 服务 / 事件，有稳定英文 ID |
| **物模型** | 平台对设备属性、服务和事件的结构化定义 |
| **幂等** | 同一请求执行一次或多次结果一致 |

---

## 附录 D：对接前需与平台确认的内容

1. 测试和生产 MQTT 域名、端口、TLS CA；
2. 三方 ID 设备的 productId 与 uniqueId 清单，以及本批是否需要产品级密钥（见 4.3.3）；
3. 产品能力 ID 与物模型版本；
4. 每项能力的字段名、类型、范围、枚举值、单位和必填规则；
5. 每项下行能力的 `method`、请求字段、应答字段和执行权限；
6. 事件 ID、事件参数和触发条件；
7. 配置下发后设备回报的字段范围和平台确认规则；
8. 物模型版本更新和向后兼容策略；
9. **标量 / 数组能力项 `property_param` 的键名约定**（见 4.7.3 待确认项）；
10. BLE 与 MQTT 双模产品的字段映射表（见 6.2）确认签字。

以上确认后，厂商按对应章节实现即可完成接入。

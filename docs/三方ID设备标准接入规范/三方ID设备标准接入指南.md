# 三方 ID 设备标准接入指南

> **读者：设备厂商 / 方案商的固件开发人员**
> **用法：按章节照做。本文只规定设备侧要实现的格式与数值，不解释设计原因。**
> 版本：v2.4（2026-12-07）

---

## 目录

| 部分 | 内容 |
|---|---|
| [第 0 部分 通用](#第-0-部分-通用) | 身份、物模型、登记 |
| [第 1 部分 蓝牙（BLE）](#第-1-部分-蓝牙ble) | 广播、GATT 协议、验收 |
| [第 2 部分 4G（MQTT）](#第-2-部分-4gmqtt) | 连接、注册、Topic、报文、验收 |
| [附录](#附录) | 待平台确认项 |

---

# 第 0 部分 通用

## 0.1 设备身份

设备只持有两个值：

| 值 | 谁生成 | 粒度 | 写入方式 |
|---|---|---|---|
| `productId` | 平台分配 | **一个产品一个，该产品所有设备共用同一个** | 烧录进固件 |
| `uniqueId` | 厂商生成 | 每台设备一个，互不相同 | 写入设备并 **写保护** |

### 0.1.1 约束

| 项 | 要求 |
|---|---|
| `productId` | 平台分配值，不得自行编造；同一产品全部设备使用同一个值 |
| `uniqueId` 字符集 | `[A-Za-z0-9_-]`，仅 ASCII |
| `uniqueId` 唯一性 | `(productId, uniqueId)` 组合全局唯一 |
| `uniqueId` 写保护 | 写入后不可改写，恢复出厂也不清除 |
| `uniqueId` 长度 | ≤ 18 字节 |
| 大小写 | 敏感，必须与平台登记值逐字节一致 |

## 0.2 物模型

能力项清单由平台定稿后提供，固件按清单实现，不自行定义。

| 项 | 要求 |
|---|---|
| 能力项 ID | PascalCase，如 `SprayMode`、`FactoryReset`，按清单原样使用 |
| 只读属性 | 设备上报；不得作为任何写请求的目标 |
| 读写属性 | 接受写入，写入后回读实际值上报 |
| 服务 | 接收调用，执行后回真实结果码 |
| 事件 | 主动上报，`event_id` 与参数按平台分配值填写 |

## 0.3 平台登记

量产前，把本批设备的 `uniqueId` 交平台导入。

| 项 | 要求 |
|---|---|
| 文件 | xlsx / csv，首列列名固定 `uniqueId`，UTF-8 |
| 内容 | 一行一个，不空行、不合并单元格 |
| 单次数量 | ≤ 5000 条，超出分批 |
| 取值 | 与设备实际写入值逐字节一致，大小写敏感 |

## 0.4 多模一致性

同一款产品同时有蓝牙版和 4G 版时：

1. 两条通道使用相同的 `productId` 与 `uniqueId`；
2. 能力项 ID、默认值、取值范围、读写属性一致；
3. 两侧字段名不同的，必须先登记映射关系。

---

# 第 1 部分 蓝牙（BLE）

## 1.1 前置条件

| 项 | 要求 |
|---|---|
| `productId` | 平台分配，烧录固件，同产品共用 |
| `uniqueId` | 写入设备并写保护，每台不同 |
| 广播 | 按 1.2 实现 |
| 交互协议 | 按 1.4～1.7 实现 |
| 物模型 | 按平台清单实现 |

## 1.2 广播包

### 1.2.1 结构

广播分两包，每包各段均为 `len | type | value`。**只允许使用 `0xFF`、`0x16`、`0x09` 三种 AD type。**

```text
ADV_IND
  Flags    02 01 06
  0xFF     len | FF | 48 4D | productId

SCAN_RSP
  0x16     len | 16 | 48 4D | authType | uniqueId
  0x09     len | 09 | 蓝牙名称
```

| 段 | 内容 | 所在包 |
|---|---|---|
| `0xFF` | Company ID `0x4D48`（空中 `48 4D`）+ `productId` | ADV_IND |
| `0x16` | Service UUID `0x4D48`（空中 `48 4D`）+ `authType` + `uniqueId` | SCAN_RSP |
| `0x09` | 蓝牙名称 | SCAN_RSP |

### 1.2.2 长度

ADV_IND 与 SCAN_RSP 各自 ≤ 31 字节，不能跨包。

```text
ADV_IND    Flags(3) + 0xFF 段(4 + n) ≤ 31
           n = productId 字节数

SCAN_RSP   (L + 2) + (5 + m) ≤ 31
           L = 名称字符数
           m = uniqueId 字节数
           （5 = len 1 + type 1 + UUID 2 + authType 1）
```

固件需满足：

```text
① L + m ≤ 24
② n ≤ 27
```

### 1.2.3 示例

`productId = PVkIAz47RC7Z4RGw`（16 字节），`uniqueId = QEBHMY261205ZZZZ`（16 字节），名称 `xm_123`（6 字符）：

```text
ADV_IND
  02 01 06
  13 FF 48 4D 50 56 6B 49 41 7A 34 37 52 43 37 5A 34 52 47 77

SCAN_RSP
  14 16 48 4D 10 51 45 42 48 4D 59 32 36 31 32 30 35 5A 5A 5A 5A
  08 09 78 6D 5F 31 32 33
```

`0xFF`：

| 字节 | 内容 |
|---|---|
| `13` | len = 19（type 1 + Company ID 2 + productId 16） |
| `FF` | Manufacturer Data |
| `48 4D` | Company ID `0x4D48` |
| `50 … 77` | productId，16 字节 |

`0x16`：

| 字节 | 内容 |
|---|---|
| `14` | len = 20（type 1 + UUID 2 + authType 1 + uniqueId 16） |
| `16` | Service Data |
| `48 4D` | UUID `0x4D48`，小端 |
| `10` | authType |
| `51 … 5A` | uniqueId，16 字节 |

> 示例 uniqueId `QEBHMY261205ZZZZ` 的第 4、5 字节恰好也是 `48 4D`，与 UUID 相同，属巧合。

占用：ADV_IND 23 / 31，SCAN_RSP 29 / 31。

### 1.2.4 字段规则

**Company ID**（`0xFF` 段前 2 字节）

| 项 | 值 |
|---|---|
| 值 | 固定 `0x4D48` |
| 空中字节 | 小端，写 `48 4D` |

**productId**（`0xFF` 段 payload）

| 项 | 值 |
|---|---|
| 位置 | Company ID 之后的全部字节，不设长度字段 |
| 编码 | ASCII |
| 取值 | 平台分配值，同产品所有设备相同 |
| 禁止 | 不得在 payload 中重复写 `HM` |

**Service UUID**（`0x16` 段）

| 项 | 值 |
|---|---|
| 用途 | Service Data 格式要求的服务标识，供 APP 定位本平台数据；**非业务字段，不参与任何业务判断** |
| 值 | 固定 `0x4D48`（与 `0xFF` 段的 Company ID 同值） |
| 空中字节 | 小端，写 `48 4D` |
| 禁止 | 不得使用 MAC 或任何设备相关的值填充 |

**authType**（`0x16` 段 value 第 1 字节）

| 项 | 值 |
|---|---|
| 值 | 固定 `0x10` |

**uniqueId**（`0x16` 段 value 第 2 字节起）

| 项 | 值 |
|---|---|
| 位置 | authType 之后的全部字节，不设长度字段 |
| 编码 | ASCII，字符集 `[A-Za-z0-9_-]` |
| 长度 | 1 ≤ m ≤ 18 |
| 取值 | 与平台导入值逐字节一致 |

## 1.3 蓝牙名称

| 项 | 值 |
|---|---|
| 长度 | ≤ 6 字符 |
| 字符集 | ASCII，推荐 `[A-Za-z0-9_]` |
| 示例 | `xm_123` |

## 1.4 GATT 通道与帧格式

### 1.4.1 通道

| 项 | 值 |
|---|---|
| 写入 | 特征值 `FFE5`（write without response） |
| 通知 | 特征值 `FFE6` |
| MTU | 247 |
| 单帧上限 | 244 字节（含帧尾） |
| 编码 | UTF-8 |

### 1.4.2 帧格式

每条消息为一行 JSON，**以 `\n`（0x0A）结尾**。

```text
请求：{"cmd":"<命令名>","req_id":N,"data":{…}}
回复：{"cmd":"<命令名>","req_id":N,"code":0,"data":{…}}
```

| 字段 | 要求 |
|---|---|
| `cmd` | snake_case，如 `get_config`、`set_spray_mode` |
| `req_id` | 回复必须回带请求中的值 |
| `code` | 成功为 `0` |
| `data` | 属性名 PascalCase，与物模型字段名一致 |

### 1.4.3 回复规则

1. 回带请求的 `cmd` 与 `req_id`；
2. **逐字段回显**请求 `data` 中的每个字段，键名与值一致；
3. 允许附加只读字段；
4. 只读字段不得出现在请求 `data` 中。

## 1.5 命令

| 类型 | 命名 | 规则 |
|---|---|---|
| 读 | `get_<分组>` | `data` 为 `{}`，回复携带该分组全部属性 |
| 写 | `set_<属性>` | `data` 携带要改的字段，回复回显同样字段 |
| 复位 | `reset_config` | `data` 为 `{}`；配置恢复默认值；不重启链路 |

分组要求：每条回复 ≤ 244 字节。属性多时拆成多条读命令。

## 1.6 交互约束

| 项 | 要求 |
|---|---|
| 并发 | 同一时刻只允许一条在途命令 |
| 回复时限 | 5 秒内 |
| 帧尾 | 每条消息以 `\n` 结尾 |
| 对象类型 | `object` 属性按整段替换，不接受字段级修改 |
| 主动上报 | 按物模型定义实现；未定义则不上报 |
| 休眠 | 休眠时不断开蓝牙，命令照常收发 |
| 重连 | 断连后自动重连 |

## 1.7 错误码

| `code` | 含义 |
|---|---|
| `0` | 成功 |
| `1` | 帧格式错误 |
| `2` | 命令不支持 |
| `3` | 参数不合法 |
| `4` | 参数缺失 |
| 其他 | 保留 |

`code != 0` 时不带 `data`。

## 1.8 添加后的设备要求

| 项 | 要求 |
|---|---|
| 广播 | 添加后持续广播正确的 `uniqueId` |
| 身份 | 一台设备一个 `uniqueId`，不复用 |
| 绑定 | 同一时刻只被一个账号绑定 |
| 解绑 | 解绑后继续正常广播 |

---

# 第 2 部分 4G（MQTT）

## 2.1 前置条件

| 项 | 要求 |
|---|---|
| `productId` | 平台分配，烧录固件，同产品共用 |
| `uniqueId` | 写入设备并写保护，每台不同 |
| 平台登记 | 本批 uniqueId 已导入 |
| 物模型 | 按平台清单实现 |

## 2.2 连接参数

| 参数 | 值 |
|---|---|
| Broker（测试） | `tcp://mqtt-test.smartcloudcon.com:1883` |
| Broker（生产） | `ssl://<平台域名>:8883` |
| Client ID | `{productId}:{uniqueId}` |
| Username | `dev:{productId}:{uniqueId}` |
| Password | 留空（三方 ID 设备不使用 Password） |
| MQTT 版本 | 3.1.1 |
| Keep Alive | 60 秒 |
| Clean Session | false |
| LWT | 不设置 |
| QoS | 0 或 1，禁止 QoS2 |

### 2.2.1 示例

```text
productId = PROD001
uniqueId  = ABCDEFGHIJKLMN

Client ID = PROD001:ABCDEFGHIJKLMN
Username  = dev:PROD001:ABCDEFGHIJKLMN
Password  = （留空）
```

## 2.3 生产环境 TLS

```text
Broker Host      = 平台提供的生产域名
Broker Port      = 8883
TLS              = enabled，最低 TLS 1.2
CA Certificate   = 平台指定的根 / 中间 CA
SNI              = Broker Host
Verify Peer      = true
Verify Hostname  = true
```

实现要求：

1. 不得关闭证书校验；
2. TLS 握手前设备时间必须正确（RTC / NTP / 蜂窝授时）；
3. 固件须支持更新 CA 证书包。

## 2.4 连接与注册

### 2.4.1 顺序

```text
1. DNS 解析 Broker 域名
2. 建立 TCP，生产环境完成 TLS 握手
3. 发送 MQTT CONNECT
4. 收到 CONNACK code=0
5. 订阅 down/{productId}/{uniqueId}/sys/register/reply
6. 发布注册请求到 up/{productId}/{uniqueId}/sys/register
7. 收到注册应答，保存 did / companyID / productID
8. 订阅正式下行 Topic
9. 进入业务循环
```

第 5 步必须先于第 6 步。

### 2.4.2 注册重试

| 项 | 要求 |
|---|---|
| 等待 | 发布后 5～10 秒 |
| 超时 | 保持连接并重发 |
| 退避 | 1、2、4、8、16、30 秒 |
| 重连后 | 重新注册 |

注册为幂等操作。注册成功后不再发布 `online` / `offline` / 自定义心跳。

## 2.5 Topic

| 变量 | 来源 |
|---|---|
| `{productId}` | 平台分配 |
| `{uniqueId}` | 厂商写入 |
| `{cid}` | 注册应答 `companyID` |
| `{aid}` | 注册应答 `productID` |
| `{did}` | 注册应答 `did` |

取值原样使用，不改大小写、不加前后缀。发布 Topic 不得含 `+` 或 `#`。

### 2.5.1 上行

| Topic | QoS | 用途 |
|---|:---:|---|
| `up/{productId}/{uniqueId}/sys/register` | 1 | 注册 |
| `up/{cid}/{aid}/sys/bootstrap` | 1 | 查询接入地址 |
| `up/{cid}/{aid}/sys/timesync` | 0 | 请求服务器时间 |
| `up/{cid}/{aid}/{did}/biz` | 0/1 | 属性上报、查询、下发应答 |
| `up/{cid}/{aid}/{did}/event` | 1 | 事件上报 |
| `up/{cid}/{aid}/{did}/broadcast/ack` | 1 | 广播回执 |

### 2.5.2 下行

| Topic | QoS | 用途 |
|---|:---:|---|
| `down/{productId}/{uniqueId}/sys/register/reply` | 1 | 注册应答 |
| `down/{cid}/{aid}/sys/bootstrap/reply` | 1 | 接入地址应答 |
| `down/{cid}/{aid}/sys/timesync/reply` | 0 | 时间同步应答 |
| `down/{cid}/{aid}/{did}/biz` | 1 | 设置属性、调用服务、通知 |
| `down/{cid}/{aid}/{did}/broadcast/notice` | 1 | 设备级广播 |
| `down/{cid}/{aid}/broadcast` | 1 | 产品级广播 |
| `down/{cid}/broadcast` | 1 | 企业级广播 |

### 2.5.3 订阅清单

CONNECT 后订阅：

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

不得订阅：`down/#`、`down/{cid}/{aid}/#`、`up/#`、`$share/...`

## 2.6 报文

### 2.6.1 公共字段

Payload 为 JSON 对象，无外层信封。

| 字段 | 类型 | 要求 |
|---|---|---|
| `method` | string | 全小写，区分大小写 |
| `seq_id` | int | 整数；应答原样回带 |
| `did` | string | 注册应答中的 `did`；注册请求不带 |
| `timestamp` | int64 | UTC 毫秒 |
| `code` | int | 仅应答中，`0` 为成功 |

| 场景 | 方向 | `method` | 能力 ID 字段 |
|---|---|---|---|
| 属性上报 | 上行 biz | `report_property_current_list` | `property_id_list[].property_id` |
| 平台设置属性 | 下行 biz | `set_property_capability` | `property_id` |
| 平台查询属性 | 下行 biz | `get_property_capability` | `property_id` |
| 平台调用服务 | 下行 biz | `execute_service` | `service_id` |
| 平台通知 | 下行 biz | `notice_reset` 等 | — |
| 事件上报 | 上行 event | `device_event_report` | `event_id` |

### 2.6.2 注册

请求 `up/{productId}/{uniqueId}/sys/register`，QoS1：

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

| 字段 | 必填 | 值 |
|---|:---:|---|
| `method` | 是 | `register` |
| `seq_id` | 是 | 非 0 整数 |
| `init_flag` | 是 | `0` 正常上线；`1` 恢复出厂后初次注册 |
| `productId` | 是 | 与 CONNECT 一致 |
| `uniqueId` | 是 | 与 CONNECT 一致 |
| `api_version` / `sdk_version` | 否 | `""` |
| `country_code` | 否 | 如 `CN` |
| `mac_addr` | 否 | `""` 或设备 MAC |

不得填写 `license`、`did`、`ctei`、`passwd`。

应答 `down/{productId}/{uniqueId}/sys/register/reply`：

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
| `did` | 保存为设备 ID |
| `companyID` | 存为 `{cid}` |
| `productID` | 存为 `{aid}` |
| `serverTime` | 可用于粗校时 |
| `keepAlive` | 建议保活秒数 |

### 2.6.3 属性上报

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

`property_param` 格式：

| 能力类型 | 值 |
|---|---|
| 布尔 / 枚举 / 数值 | `{"value": <值>}` |
| 结构 | 字段对象，如 `{"StartTime":28800,"EndTime":72000}` |
| 数组 | `{"value": [...]}` |

平台应答：`{"method":"report_property_current_list","seq_id":10001,"did":"deviceid","code":0}`

> 标量与数组的 `property_param` 键名以平台下发的物模型为准，见附录 A。

### 2.6.4 平台设置属性

`down/{cid}/{aid}/{did}/biz`：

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

处理顺序：

```text
1. 校验 property_id 与 property_param
2. 写入配置
3. 向上行 biz 应答 code
4. 回读实际生效值
5. 用新 seq_id 上报 report_property_current_list
```

应答格式：

```json
{ "method": "set_property_capability", "seq_id": 20001, "did": "deviceid", "code": 0 }
```

上报值为回读的实际值。应答和上报均发到上行 `biz`，不自建 `biz/reply`。

### 2.6.5 平台调用服务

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

处理顺序：

```text
1. 按 seq_id 去重
2. 按 service_id 分发
3. 校验 service_param 字段、类型、范围、枚举
4. 执行
5. 应答 {"method","seq_id","did","code":0}
6. 属性有变化则重新上报
```

### 2.6.6 事件上报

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

| 字段 | 值 |
|---|---|
| `timestamp` | 事件发生时间 |
| `event_id` | 平台分配值 |
| `param` | 事件参数；无参数则不传 |

### 2.6.7 广播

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

回执原样回带广播 `id`。广播 ≤ 4 KB。

### 2.6.8 Bootstrap 与时间同步

请求 `up/{cid}/{aid}/sys/bootstrap`：`{"seq_id": 2}`
应答 `down/{cid}/{aid}/sys/bootstrap/reply`：

```json
{ "seq_id": 2, "node": "107", "brokerUrls": ["mqtt.example.com:8883"], "reason": "" }
```

请求 `up/{cid}/{aid}/sys/timesync`：`{}`
应答 `down/{cid}/{aid}/sys/timesync/reply`：`{"serverTimeMs": 1792403756049}`

`serverTimeMs` 为 Unix 毫秒，用 `int64_t` 保存。

### 2.6.9 查询配置（可选）

| `method` | 返回 |
|---|---|
| `get_property_current_list` | 设备最近一次上报的实际值 |
| `get_property_expect_list` | 平台下发过的目标值 |

```json
{
  "method": "get_property_current_list",
  "seq_id": 30001,
  "did": "deviceid",
  "property_id_list": ["SprayMode", "GearLevel"]
}
```

规则：`seq_id` 不一致则丢弃；`property_param: {}` 表示无值；查询结果不替代上报。

### 2.6.10 Payload 约束

1. UTF-8 编码；
2. 合法 JSON 对象，除 timesync 外不发空载荷；
3. 无外层信封；
4. Topic、字段名、`method`、能力 ID 区分大小写；
5. `seq_id` 为整数；
6. `property_param` / `service_param` / `param` 为 JSON 对象，不序列化成字符串；
7. 上行 Payload ≤ 32 KB；
8. 广播 ≤ 4 KB；
9. Retain 为 false；
10. 密钥不写入 Payload 与日志；
11. 有副作用的 biz 命令按 `seq_id` 幂等；广播按 `id` 去重。

## 2.7 会话与重连

| 项 | 要求 |
|---|---|
| Keep Alive | 60 秒，由客户端库收发 PINGREQ / PINGRESP |
| 自定义心跳 | 不使用 |
| Clean Session | 3.1.1 = false；MQTT 5 = Clean Start false + Session Expiry 86400 |
| 主循环 | 持续运行 |
| 重连退避 | 1、2、4、8、16、30、60 秒，加随机抖动 |
| 重连后 | 重新 DNS 解析、CONNECT、注册、恢复订阅 |

同一 `(productId, uniqueId)` 只允许一条连接。

## 2.8 产测

| 环节 | 内容 |
|---|---|
| 产品准备 | 烧录 `productId`（同产品一致） |
| 设备标识 | 生成 `uniqueId`，写入并写保护 |
| 批次登记 | 本批 uniqueId 交平台导入 |
| 校验 | 抽查设备，确认 CONNECT 中的 productId / uniqueId 与清单一致 |
| 出厂 | 保留批次号与 uniqueId 记录 |

---

# 附录

## 附录 A 待确认项

### A.1 仍需确认

| # | 项 | 文档当前取值 | 影响 |
|---|---|---|---|
| 1 | 标量与数组能力项的 `property_param` 键名 | `{"value": …}` | 4G 设备上报与解析；不定则厂商各写各的 |

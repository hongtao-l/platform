# MQTT 设备接入规范

> 文档版本：v1.2  
> 更新日期：2026-10-29  
> 适用对象：使用自有 MQTT 客户端接入平台的设备开发人员、嵌入式开发人员和联调人员  
> 接入目标：按本文填写连接参数、完成注册、订阅规定 Topic，并按规定格式收发设备能力数据。

> 本文中的 `license`、`password`、`cid`、`aid`、`did` 均为占位符。真实凭据由平台分配，禁止提交到代码仓库或输出到普通业务日志。

> v1.2 变更：MQTT Payload 不再使用 `METHOD/SEQID/BODY` 外层信封，Payload 直接就是定义的消息体（`method`、`seq_id`、`did`、`timestamp` 等字段）。

---

## 版本更新记录

每次修订本文都要在表格**最上面**新增一行，写清「改了什么、为什么改、影响谁」；正文其它章节同步修改，但不要删除历史行。

| 版本 | 日期 | 更新内容 |
|---|---|---|
| v1.2 | 2026-10-29 | **上行 Payload 去信封**：MQTT Payload 不再使用 `METHOD/SEQID/BODY` 外层信封，Payload 直接就是协议定义的消息体（`method`、`seq_id`、`did`、`timestamp` 等）。<br>**新增** 5.6 查询当前配置和期望配置（`get_property_current_list` / `get_property_expect_list`）。<br>**合并** 注册请求与注册应答为同一节（5.2，含 5.2.1 / 5.2.2）。<br>**重写** 2.3 生产环境 TLS，补充握手原理、CA/SNI/时间校验和失败排查表。 |
| v1.1 | 2026-10-20 | **注册 Topic 变更**：注册改为只带 `license` 的 `up/{license}/sys/register`，`did`/`companyID`/`productID` 由注册应答下发（替代旧版 `up/{cid}/{aid}/sys/register`）。<br>**新增** 注册应答 `down/{license}/sys/register/reply`。<br>**明确** 设备上行的 6 条 Topic 与下行的 7 条 Topic，以及 ACK/广播回执的字段要求。 |

## 1. 最短接入清单

接入人员至少要完成下面 10 件事：

1. 从平台取得 `license` 和设备明文密钥；
2. 测试环境连接 Broker：`tcp://mqtt-test.smartcloudcon.com:1883`；
3. MQTT CONNECT 填写：
   - Client ID = `license`；
   - Username = `dev:{license}`；
   - Password = 设备明文密钥；
   - MQTT 版本 = 3.1.1；
   - Keep Alive = 60 秒；
   - Clean Session = false；
   - 不设置 LWT；
4. MQTT CONNACK 成功后，先订阅 `down/{license}/sys/register/reply`；
5. 发布注册请求到 `up/{license}/sys/register`；
6. 从注册应答中取得并保存 `did`、`companyID`、`productID`；
7. 将 `companyID` 作为 `{cid}`，将 `productID` 作为 `{aid}`；
8. 追加订阅设备级 biz、设备级广播，以及产品、企业两级广播 Topic；
9. 属性上报、服务/配置应答发到 `up/{cid}/{aid}/{did}/biz`，事件发到 `up/{cid}/{aid}/{did}/event`；
10. 客户端主循环持续处理收包、Keep Alive、QoS1 重传、断线重连和重复消息去重。

完成第 3 步只表示 MQTT 认证成功；收到注册应答并完成第 8 步后，设备才具备完整的业务收发能力。

---

## 2. 接入参数填写规范

### 2.1 必填参数表

| 参数          | 测试环境填写方式                         | 来源            |   是否必填 | 说明                                                         |
| ------------- | ---------------------------------------- | --------------- | ---------: | ------------------------------------------------------------ |
| Broker URL    | `tcp://mqtt-test.smartcloudcon.com:1883` | 平台提供        |         是 | 测试环境为明文 TCP；必须使用域名，不要写死域名解析后的 IP    |
| `license`     | `<device-license>`                       | 平台/产测系统   |         是 | 设备的初始接入身份                                           |
| Client ID     | `<device-license>`                       | 由 license 生成 |         是 | 必须是 license 裸值，不能加 `dev:`                           |
| Username      | `dev:<device-license>`                   | 由 license 生成 |         是 | `dev:` 后面的 license 必须与 Client ID 完全一致              |
| Password      | `<device-password>`                      | 平台/产测系统   |         是 | 明文设备密钥，不是签名 JSON，也不是哈希值                    |
| MQTT 版本     | 3.1.1                                    | 固定建议值      |         是 | MQTT 5.0 也可支持，但设备接入建议优先使用 3.1.1              |
| Keep Alive    | `60` 秒                                  | 固定建议值      |         是 | 允许范围 30～300 秒                                          |
| Clean Session | `false` / `0`                            | 固定值          |         是 | 使用持久会话；MQTT 5 对应 Clean Start=false，并设置会话过期时间 |
| LWT           | 不设置                                   | 固定要求        |         否 | CONNECT 时还没有 did，不使用遗嘱 Topic                       |
| QoS           | 0 或 1                                   | 按 Topic 表     |         是 | 禁止使用 QoS2                                                |
| `cid`         | 注册应答的 `companyID`                   | 服务器返回      | 注册后必需 | 企业/租户标识，必须原样保存                                  |
| `aid`         | 注册应答的 `productID`                   | 服务器返回      | 注册后必需 | 产品/应用标识，必须原样保存                                  |
| `did`         | 注册应答的 `did`                         | 服务器返回      | 注册后必需 | 平台正式设备 ID，必须原样保存                                |

### 2.2 参数拼装示例

假设平台分配：

```text
license  = EXAMPLE_001
password = <device-password>
```

则测试环境 CONNECT 参数为：

```text
Broker       = tcp://mqtt-test.smartcloudcon.com:1883
Client ID    = EXAMPLE_001
Username     = dev:EXAMPLE_001
Password     = <device-password>
MQTT Version = 3.1.1
Keep Alive   = 60
CleanSession = false
LWT          = none
```

常见错误：

```text
Client ID = dev:EXAMPLE_001       # 错：Client ID 不能带 dev:
Username  = EXAMPLE_001           # 错：Username 必须带 dev:
Client ID 与 Username 使用不同 license  # 错：会被认证或 ACL 拒绝
Broker 使用固定 IP                     # 错：失去 DNS 调度，生产 TLS 也无法正确校验证书域名
```

### 2.3 生产环境 TLS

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

另外注意三点：

1. **禁止**用“信任所有证书”或关闭校验来绕过握手失败；
2. TLS 握手前设备时间必须基本正确（RTC / NTP / 蜂窝网络授时），否则证书会被判为未生效或已过期；注册应答里的 `serverTime` 在握手之后才能拿到，不能替代；
3. 设备要能更新 CA（固件升级更新证书包，或预置新旧两张 CA），以应对平台换证。

TLS 握手失败时 MQTT CONNECT 还没发出，应按 TLS 问题排查，而不是查用户名密码。

---

## 3. 通用 MQTT 客户端实现顺序

客户可以使用任意支持 MQTT 3.1.1、QoS0/1 和持久会话的客户端库。库的接口名称可以不同，但必须完成本章所列的动作。

### 3.1 完整调用顺序

```text
设备网络就绪
  → DNS 解析 Broker 域名
  → 建立 TCP 连接；生产环境还要完成 TLS 握手和证书校验
  → 创建/初始化 MQTT Client
  → 设置 Client ID、Username、Password、Keep Alive、Clean Session
  → 发送 MQTT CONNECT
  → 收到 CONNACK code=0
  → 订阅 down/{license}/sys/register/reply
  → 收到 SUBACK 成功
  → 发布注册请求到 up/{license}/sys/register
  → 持续轮询网络并等待注册应答
  → 解析并保存 companyID、productID、did
  → 拼出正式业务 Topic
  → 订阅正式下行 Topic
  → 进入业务收发循环
  → 处理 PUBLISH、PUBACK、PINGREQ/PINGRESP、断线和重连
```

顺序不能颠倒：必须先订阅注册应答，再发布注册请求，否则服务器应答很快时，客户端可能还没订阅成功而丢失应答。

### 3.2 C 参考代码

下面的示例参考 `tools/mqtt_cli/mqtt_cli.c`。示例中的 `Mqtt_Client*` 是参考客户端库接口，客户使用其他 MQTT 库时替换为等价接口即可。

```c
#include <stdio.h>
#include <string.h>
#include "mqtt_client.h"

static ST_MQTT_CLIENT g_client;
static unsigned char g_rx_buf[40 * 1024];
static unsigned char g_tx_buf[40 * 1024];

static int open_broker_transport(const char *host, unsigned short port,
                                 ST_MQTT_TRANSPORT *transport);
static void close_broker_transport(ST_MQTT_TRANSPORT *transport);

static void on_publish(ST_MQTT_CLIENT *client,
                       const ST_MQTT_PUBLISH *publish)
{
    /* 根据 Topic 区分注册应答、biz 下行或广播，再按 Payload 的 method 分发。 */
}

static int subscribe_business_topics(const char *cid,
                                     const char *aid,
                                     const char *did)
{
    char topic[256];

    snprintf(topic, sizeof(topic),
             "down/%s/%s/sys/bootstrap/reply", cid, aid);
    if (Mqtt_ClientSubscribe(&g_client, topic, 1, 3000) != MQTT_OK)
        return -1;

    snprintf(topic, sizeof(topic),
             "down/%s/%s/sys/timesync/reply", cid, aid);
    if (Mqtt_ClientSubscribe(&g_client, topic, 0, 3000) != MQTT_OK)
        return -1;

    snprintf(topic, sizeof(topic),
             "down/%s/%s/%s/biz", cid, aid, did);
    if (Mqtt_ClientSubscribe(&g_client, topic, 1, 3000) != MQTT_OK)
        return -1;

    snprintf(topic, sizeof(topic),
             "down/%s/%s/%s/broadcast/notice", cid, aid, did);
    if (Mqtt_ClientSubscribe(&g_client, topic, 1, 3000) != MQTT_OK)
        return -1;

    snprintf(topic, sizeof(topic),
             "down/%s/%s/broadcast", cid, aid);
    if (Mqtt_ClientSubscribe(&g_client, topic, 1, 3000) != MQTT_OK)
        return -1;

    snprintf(topic, sizeof(topic), "down/%s/broadcast", cid);
    return Mqtt_ClientSubscribe(&g_client, topic, 1, 3000);
}

int mqtt_platform_run(const char *license, const char *password)
{
    ST_MQTT_TRANSPORT transport = {0};
    ST_MQTT_CALLBACKS callbacks = {0};
    ST_MQTT_CONNECT_PARAMS params = {0};
    char username[160];
    char topic[256];
    const char *register_json =
        "{\"method\":\"register\",\"seq_id\":1,\"init_flag\":0,"
        "\"api_version\":\"\",\"sdk_version\":\"\","
        "\"country_code\":\"CN\",\"mac_addr\":\"\"}";

    if (open_broker_transport("mqtt-test.smartcloudcon.com", 1883,
                              &transport) != 0)
        return -1;

    callbacks.pfnOnPublish = on_publish;
    Mqtt_ClientInit(&g_client, &transport,
                    g_rx_buf, sizeof(g_rx_buf),
                    g_tx_buf, sizeof(g_tx_buf), &callbacks);

    snprintf(username, sizeof(username), "dev:%s", license);
    params.pcClientId     = license;
    params.pcUserName     = username;
    params.pcPassword     = password;
    params.uiKeepAliveSec = 60;
    params.iCleanSession  = 0;
    params.pcWillTopic    = NULL;
    params.pcWillMsg      = NULL;
    params.iWillQos       = 0;

    if (Mqtt_ClientConnect(&g_client, &params, 8000) != MQTT_OK)
        goto failed;

    snprintf(topic, sizeof(topic),
             "down/%s/sys/register/reply", license);
    if (Mqtt_ClientSubscribe(&g_client, topic, 1, 3000) != MQTT_OK)
        goto failed;

    snprintf(topic, sizeof(topic), "up/%s/sys/register", license);
    if (Mqtt_ClientPublish(&g_client, topic,
            (const unsigned char *)register_json,
            (int)strlen(register_json), 1, 0) != MQTT_OK)
        goto failed;

    for (;;) {
        if (Mqtt_ClientPoll(&g_client, 200) < 0)
            break;
        /* 注册应答到达后调用 subscribe_business_topics(cid, aid, did)。 */
    }

failed:
    Mqtt_ClientDisconnect(&g_client, 1);
    close_broker_transport(&transport);
    return -1;
}
```

### 3.3 参考接口作用和参数说明

| 接口 | 作用 | 关键参数含义 |
|---|---|---|
| `getaddrinfo(host, port, ...)` | 把 Broker 域名解析为可连接的 IP 地址 | `host` 是平台域名；`port` 是 `1883` 或 `8883`；不要把解析结果长期写死 |
| `socket()` | 创建 TCP Socket | 地址族、Socket 类型和协议通常来自 `getaddrinfo()` 结果 |
| `connect()` | 建立 TCP 连接 | 连接成功只表示 TCP 可用，不表示 MQTT 认证成功 |
| TLS connect/handshake | 在 TCP 上建立加密通道 | 生产环境传域名作为 SNI，并校验证书链、域名和有效期 |
| `Mqtt_ClientInit()` | 初始化 MQTT 客户端、收发缓冲区、传输函数和回调 | 各对象的生命周期必须覆盖整个连接 |
| `Mqtt_ClientConnect()` | 发送 CONNECT，等待 CONNACK | 传入 Client ID、Username、Password、Keep Alive、Clean Session 和超时 |
| `Mqtt_ClientSubscribe()` | 发送 SUBSCRIBE，等待 SUBACK | Topic Filter、期望 QoS、等待超时 |
| `Mqtt_ClientPublish()` | 向指定 Topic 发布 Payload | Topic、Payload 地址、字节长度、QoS、Retain |
| `Mqtt_ClientPoll()` | 驱动收包、回调、Keep Alive 和 QoS1 重传 | 必须周期调用，长期不调用会断线 |
| `Mqtt_ClientDisconnect()` | 主动发送 DISCONNECT | 正常退出时调用；同时关闭底层 Socket/TLS |

`ST_MQTT_CONNECT_PARAMS` 参数说明：

| 参数 | 填写值 | 含义 |
|---|---|---|
| `pcClientId` | `license` | MQTT 连接唯一标识 |
| `pcUserName` | `dev:{license}` | 登录用户名，必须和 Client ID 使用同一个 license |
| `pcPassword` | 设备明文密钥 | 认证密码 |
| `uiKeepAliveSec` | `60` | 保活周期，单位秒 |
| `iCleanSession` | `0` | 0 表示持久会话，本平台要求 0 |
| `pcWillTopic` | `NULL` | 不使用 LWT |
| `pcWillMsg` | `NULL` | 不使用 LWT |
| `iWillQos` | `0` | 未启用 LWT 时无实际作用 |

### 3.4 三层成功判据

| 层级 | 成功标志 | 还不能说明什么 |
|---|---|---|
| TCP/TLS 层 | Socket 已连接；生产环境 TLS 握手成功 | 不能说明用户名和密码正确 |
| MQTT 层 | 收到 `CONNACK code=0` | 不能说明设备已经取得 did |
| 平台业务层 | 收到注册应答，并完成正式 Topic 订阅 | 才能正常收发物模型和业务消息 |

### 3.5 注册超时和重试

1. 发布注册请求后等待 5～10 秒；
2. 超时后保持 MQTT 连接并重新发布注册请求；
3. 使用 1、2、4、8、16、30 秒等退避间隔；
4. 每次 TCP/MQTT 重连成功后都重新执行一次注册；
5. 注册是幂等操作；
6. 注册成功后不需要发布 `online`、`offline` 或应用层心跳 Topic。

### 3.6 客户端连接和平台注册完整时序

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
5. 平台下发配置后，设备必须应用配置并再次上报实际生效值；平台收到设备回报后，才确认或修改平台侧配置状态。

---

## 4. Topic 规范

### 4.1 Topic 怎么拼

Topic 的结构是 `方向 / 归属 / 类型`：

```text
up/{license}/sys/register            注册阶段：还没有 did，只能用 license 定位设备
up/{cid}/{aid}/sys/bootstrap         产品级系统服务：只需要企业 + 产品
up/{cid}/{aid}/{did}/biz             设备级业务：企业 + 产品 + 设备
down/...                             平台下行，归属部分规则相同
```

- `up` = 设备 → 平台，`down` = 平台 → 设备；
- 注册前只有 `{license}`；注册成功后，所有 Topic 改用注册应答返回的 `{cid}/{aid}/{did}`；
- **一个设备的全部业务只走一个 `biz` Topic**，具体是哪种业务由 Payload 里的 `method` 区分，`biz` 后面不要再拼能力标识符。

变量说明：

| 变量 | 含义 | 获取方式 | 示例 |
|---|---|---|---|
| `{license}` | 初始设备身份 | 平台/产测分配 | `EXAMPLE_001` |
| `{cid}` | 企业/租户 ID | 注册应答 `companyID` | `company001` |
| `{aid}` | 产品/应用 ID | 注册应答 `productID` | `meter001` |
| `{did}` | 平台正式设备 ID | 注册应答 `did` | `deviceid` |

所有值必须原样使用，不得改变大小写、增加前后缀或用空字符串代替。发布 Topic 不得包含 `+` 或 `#`。

### 4.2 设备上行 Topic

| Topic | QoS | 用途 | 报文 |
|---|:---:|---|:---:|
| `up/{license}/sys/register` | 1 | 注册，换取 did/cid/aid | 5.2 |
| `up/{cid}/{aid}/sys/bootstrap` | 1 | 查询归属节点和接入地址 | 5.3 |
| `up/{cid}/{aid}/sys/timesync` | 0 | 请求服务器时间 | 5.4 |
| `up/{cid}/{aid}/{did}/biz` | 0/1 | 属性上报、查询配置、对平台下发的应答 | 5.5～5.8 |
| `up/{cid}/{aid}/{did}/event` | 1 | 事件上报 | 5.10 |
| `up/{cid}/{aid}/{did}/broadcast/ack` | 1 | 广播回执 | 5.11 |

### 4.3 设备下行 Topic

| Topic | QoS | 用途 | 报文 |
|---|:---:|---|:---:|
| `down/{license}/sys/register/reply` | 1 | 注册应答 | 5.2.2 |
| `down/{cid}/{aid}/sys/bootstrap/reply` | 1 | 接入地址应答 | 5.3 |
| `down/{cid}/{aid}/sys/timesync/reply` | 0 | 时间同步应答 | 5.4 |
| `down/{cid}/{aid}/{did}/biz` | 1 | 设置属性、调用服务、平台通知 | 5.7～5.9 |
| `down/{cid}/{aid}/{did}/broadcast/notice` | 1 | 设备级广播 | 5.11 |
| `down/{cid}/{aid}/broadcast` | 1 | 产品级广播 | 5.11 |
| `down/{cid}/broadcast` | 1 | 企业级广播 | 5.11 |

### 4.4 订阅清单

刚完成 MQTT CONNECT 时只订阅：

```text
down/{license}/sys/register/reply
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

禁止订阅：

```text
down/#
down/{cid}/{aid}/#
up/#
$share/...
```

---

## 5. 报文规范

### 5.1 通用消息体

Payload 直接是一个 JSON 对象，注册、biz、event 的 Payload 统一使用下面的公共字段：

| 字段 | 类型 | 说明 |
|---|---|---|
| `method` | string | 消息类型，例如 `register`、`report_property_current_list`、`execute_service`；全小写，区分大小写 |
| `seq_id` | int | 请求序号，**整数**。设备发起的请求每次递增；应答必须原样回带请求的 `seq_id` |
| `did` | string | 注册应答中的 `did`；注册请求本身不带 |
| `timestamp` | int64 | UTC 毫秒时间戳，C 代码用 `int64_t` 保存 |
| `code` | int | 只出现在应答中，`0` 表示成功，非 0 表示失败 |

请求和应答的配对规则：应答的 `method` 与请求相同，`seq_id` 与请求相同，并增加 `code`。

物模型里的数据统一放在对象字段中，不再序列化成字符串：

| 场景 | 方向 | `method` | 能力 ID 字段 | 参数字段 |
|---|---|---|---|---|
| 属性上报 | 上行 biz | `report_property_current_list` | `property_id_list[].property_id` | `property_id_list[].property_param` |
| 平台设置属性 | 下行 biz | `set_property_capability` | `property_id` | `property_param` |
| 平台查询属性 | 下行 biz | `get_property_capability` | `property_id` | 应答中的 `property_param` |
| 平台调用服务 | 下行 biz | `execute_service` | `service_id` | `service_param` |
| 平台通知 | 下行 biz | `notice_reset`、`notice_reboot` 等 | — | 见各通知定义 |
| 事件上报 | 上行 event | `device_event_report` | `event_id` | `param` |

完整的 `method` 列表和字段定义以《设备与平台协议设计》为准。

### 5.2 注册

#### 5.2.1 请求

Topic：`up/{license}/sys/register`，QoS1。

```json
{
  "method": "register",
  "seq_id": 1,
  "init_flag": 0,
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
| `init_flag` | int | 是 | `0`=正常上线；`1`=恢复出厂后的初次注册。设备能确定自己被复位过时填 `1`，不确定就填 `0`，由设备主动上报 `local_reset_report` 复位 |
| `api_version` | string | 否 | 平台 API 版本；暂无填 `""` |
| `sdk_version` | string | 否 | SDK 版本；暂无填 `""` |
| `country_code` | string | 否 | 国家码，如 `CN` |
| `mac_addr` | string | 否 | 设备 MAC，作辅助唯一码，可填 `""` |

`ctei`、`passwd` **设备不要填**：平台已通过 MQTT 连接身份（license + 密码）确认设备，由服务端回填更可信，也避免设备侧伪造。

#### 5.2.2 应答

Topic：`down/{license}/sys/register/reply`

```json
{
  "did": "deviceid",
  "companyID": "company001",
  "productID": "meter001",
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

只有 `did`、`companyID`、`productID` 都有效，才能拼接正式 Topic。

### 5.3 Bootstrap

请求 Topic：`up/{cid}/{aid}/sys/bootstrap`

```json
{
  "seq_id": 2
}
```

应答 Topic：`down/{cid}/{aid}/sys/bootstrap/reply`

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

测试联调阶段直接使用 `mqtt-test.smartcloudcon.com:1883`，不要把不可达的内网兜底地址固化到设备中。

### 5.4 时间同步

请求 Topic：`up/{cid}/{aid}/sys/timesync`，Payload 为空对象：

```json
{}
```

应答 Topic：`down/{cid}/{aid}/sys/timesync/reply`

```json
{
  "serverTimeMs": 1792403756049
}
```

`serverTimeMs` 是 Unix 毫秒时间戳，C 代码应使用 `int64_t` 保存。

### 5.5 属性上报

Topic：`up/{cid}/{aid}/{did}/biz`

设备本地属性变化后上报实际生效值，可以只报有变化的属性，也可以一次报多个。以智能电表为例，同时上报电参量能力 `MeterElectricalProperty` 和基础能力 `MeterBasicProperty`：

```json
{
  "method": "report_property_current_list",
  "seq_id": 10001,
  "did": "deviceid",
  "timestamp": 1792403756049,
  "property_id_list": [
    {
      "property_id": "MeterElectricalProperty",
      "property_param": {
        "voltage_a": 229.81,
        "voltage_b": 230.14,
        "voltage_c": 229.96,
        "current_a": 5.1264,
        "current_b": 5.0831,
        "current_c": 5.1042,
        "p_total": 3.4216
      }
    },
    {
      "property_id": "MeterBasicProperty",
      "property_param": {
        "relay_status": 0,
        "signal_strength": -67.25,
        "internal_temp": 36.42
      }
    }
  ]
}
```

`MeterElectricalProperty` 字段：

| 字段 | 类型 | 单位 | 步长 | 含义 |
|---|---|---|---|---|
| `voltage_a` / `voltage_b` / `voltage_c` | double | V | 0.01 | A/B/C 相电压 |
| `current_a` / `current_b` / `current_c` | double | A | 0.0001 | A/B/C 相电流 |
| `p_total` | double | kW | 0.0001 | 总有功功率 |

`MeterBasicProperty` 字段：

| 字段 | 类型 | 取值/范围 | 含义 |
|---|---|---|---|
| `relay_status` | int | 0=合闸；1=拉闸 | 继电器实际状态 |
| `signal_strength` | double | -999～999，步长 0.01 | 信号强度 |
| `internal_temp` | double | -100～200 ℃，步长 0.01 | 表内温度，可选 |

示例数值只用于展示字段和精度，正式上报必须填写设备实际读数。物模型中的 `online_status` 由平台生成，`meter_type` 来自平台档案，设备不要上报。

平台应答（下行 biz）：

```json
{
  "method": "report_property_current_list",
  "seq_id": 10001,
  "did": "deviceid",
  "code": 0
}
```

### 5.6 查询当前配置和期望配置

设备可主动查询平台侧设备影子里保存的配置，用于上报前自检、掉线后补状态、排查“平台值与设备值不一致”等问题。

| 方法 | 查什么 | 对应协议章节 |
|---|---|---|
| `get_property_current_list` | **当前配置**：设备最近一次上报的实际生效值 | 4.12 |
| `get_property_expect_list` | **期望配置**：平台下发给设备的目标值 | 4.11 |

查询请求发到上行 `up/{cid}/{aid}/{did}/biz`，QoS1：

```json
{
  "method": "get_property_current_list",
  "seq_id": 30001,
  "did": "deviceid",
  "timestamp": 1792403756049,
  "property_id_list": [
    "MeterBasicProperty"
  ]
}
```

| 字段 | 类型 | 必填 | 说明 |
|---|---|:---:|---|
| `method` | string | 是 | `get_property_current_list` 或 `get_property_expect_list` |
| `seq_id` | int | 是 | 非 0 的请求序号，应答里原样回带 |
| `did` | string | 是 | 设备 ID |
| `timestamp` | int64 | 否 | 请求时间（UTC 毫秒） |
| `property_id_list` | array&lt;string&gt; | 是 | 要查的能力项 ID 列表，可一次查多个 |

应答由平台发到下行 `down/{cid}/{aid}/{did}/biz`：

```json
{
  "code": 0,
  "did": "deviceid",
  "method": "get_property_current_list",
  "seq_id": 30001,
  "property_id_list": [
    {
      "property_id": "MeterBasicProperty",
      "property_param": {
        "relay_status": 1,
        "signal_strength": 88.88,
        "meter_type": 1,
        "internal_temp": 77.7
      }
    }
  ]
}
```

| 字段 | 类型 | 说明 |
|---|---|---|
| `code` | int | `0`=成功；非 0 表示平台侧查询失败 |
| `did` | string | 设备 ID |
| `method` | string | 与请求一致，用来区分是哪类查询的应答 |
| `seq_id` | int | 与请求的 `seq_id` 相同，用于请求应答配对 |
| `property_id_list[].property_id` | string | 能力项 ID |
| `property_id_list[].property_param` | object | 该能力项的配置内容；**空对象 `{}` 表示没有值** |

解析要点：

1. 先比较应答里的 `seq_id` 与请求是否一致，不一致直接丢弃（可能是历史应答或其它请求的应答）；
2. `get_property_expect_list` 返回 `property_param: {}` 表示**该能力项从未被下发过期望值**，不是错误；
3. `get_property_current_list` 返回 `property_param: {}` 表示**设备从未上报过该能力项**，也不是错误；
4. 查询**只读**，不会修改平台侧配置，也不会改变设备本地状态；
5. 设备查询结果只用于本地判断（例如“期望值与实际值是否一致”），不要用它替代 `report_property_current_list` 上报。

> 说明：设备侧目前可用的查询方法只有上表两种（另有 4.13 的 `get_property_mix_list` 返回“期望+当前”合并结果）；`device_get_property_list` 等模块级查询在 MQTT 设备通道上不可用（返回 4005）。
### 5.7 平台设置属性

平台通过 `down/{cid}/{aid}/{did}/biz` 下发，只带需要修改的字段：

```json
{
  "method": "set_property_capability",
  "seq_id": 20001,
  "did": "deviceid",
  "timestamp": 1792403756049,
  "property_id": "MeterBasicProperty",
  "property_param": {
    "relay_status": 1
  }
}
```

设备处理完成后，向 `up/{cid}/{aid}/{did}/biz` 应答，`seq_id` 原样回带：

```json
{
  "method": "set_property_capability",
  "seq_id": 20001,
  "did": "deviceid",
  "code": 0
}
```

然后**必须**重新读取实际生效值，用 `report_property_current_list`（新的 `seq_id`）上报，平台以这次上报作为配置已生效的依据：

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

1. 上报的是设备读回的**实际值**，不能复制平台下发值；
2. 执行失败时应答真实的非 0 `code`，不能伪报成功；
3. 不要自创 `biz/reply` 之类的 Topic，应答和上报都发到上行 `biz`。

### 5.8 平台调用服务

以拉闸服务 `MeterBreakerOpenService` 为例，平台通过 `down/{cid}/{aid}/{did}/biz` 下发：

```json
{
  "method": "execute_service",
  "seq_id": 20002,
  "did": "deviceid",
  "timestamp": 1792403756049,
  "service_id": "MeterBreakerOpenService",
  "service_param": {
    "switch_phase": 0,
    "mode": 0
  }
}
```

| 字段 | 类型 | 取值 | 设备处理 |
|---|---|---|---|
| `switch_phase` | int | 0=总；1=A 相；2=B 相；3=C 相 | 校验相别是否受设备硬件支持 |
| `mode` | int | 0=立即；1=允许式 | 校验执行模式；默认值为 0 |

解析步骤：

1. 读取 `method`，等于 `execute_service` 时进入服务分发；
2. 用 `seq_id` 检查是否已处理过，避免 QoS1 重复投递造成重复拉闸；
3. 按 `service_id` 找到 `MeterBreakerOpenService` 处理函数；
4. 校验 `service_param.switch_phase`、`service_param.mode`；
5. 执行控制，向上行 `biz` 应答：

```json
{
  "method": "execute_service",
  "seq_id": 20002,
  "did": "deviceid",
  "code": 0
}
```

6. 重新读取继电器状态，用 `report_property_current_list` 上报 `MeterBasicProperty.relay_status`（同 5.5）。最终状态以这次上报为准。

### 5.9 平台通知

平台的生命周期通知也通过 `down/{cid}/{aid}/{did}/biz` 下发，例如通知设备重置：

```json
{
  "method": "notice_reset",
  "seq_id": 20003,
  "did": "deviceid",
  "timestamp": 1792403756049
}
```

设备应答：

```json
{
  "method": "notice_reset",
  "seq_id": 20003,
  "code": 0
}
```

其他通知（`notice_reboot`、`notice_bind_status`、`notice_lock_status` 等）格式相同，看需求需要，各自的附加字段询问SDK方。

### 5.10 事件上报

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
| `timestamp` | int64 | 事件**发生时**的时间戳 |
| `event_id` | string | 平台分配的六位事件 ID |
| `param` | object | 事件附属参数；没有就不传 |

示例中的 `100001` 只演示格式，智能电表过温事件 `EvtOverTempEvent` 的实际事件 ID 和参数需由平台最终分配，设备不能自行虚构。有参数时写成对象（参数名以平台事件定义为准）：

```json
"param": {
  "参数名": "参数值",
  "参数名2": 2
}
```

### 5.11 广播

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
- 广播是通知类能力，设备离线时可能永久错过，不得用于必须送达的配置或关键控制命令。

---

## 6. QoS、会话、保活和重连

### 6.1 QoS

- QoS0：最多一次，可能丢失，适合可周期补报的数据；
- QoS1：至少一次，可能重复，适合注册、配置、事件和重要业务；
- QoS2：平台不使用，设备禁止配置。

使用 QoS1 时必须处理重复 PUBLISH，有副作用的 biz 指令必须按 `seq_id` 去重。

### 6.2 Keep Alive

Keep Alive 建议 60 秒。客户端库应自动发送 MQTT `PINGREQ` 并等待 `PINGRESP`。不要另外发布 `sys.heartbeat` 自定义心跳 Topic。客户端主循环必须持续运行。

### 6.3 Clean Session

MQTT 3.1.1：`Clean Session = false`。

MQTT 5：`Clean Start = false`，`Session Expiry Interval = 86400`。

即使使用持久会话，设备重连后仍应重新注册并确认正式订阅状态。

### 6.4 断线重连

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

建议退避 1、2、4、8、16、30、60 秒，并加入随机抖动。同一 license 只允许一条连接，测试程序和设备不能同时使用同一组凭据。

---

## 7. Payload 通用约束

1. 编码使用 UTF-8；
2. Payload 必须是合法 JSON 对象，除 timesync 外不要发送空载荷；
3. Payload 没有外层信封，直接就是消息体；
4. Topic、字段名、`method`、能力 ID 均区分大小写；
5. `seq_id` 是整数，应答原样回带请求的 `seq_id`；
6. `property_param`、`service_param`、`param` 都是 JSON 对象，不要序列化成字符串；
7. 上行普通 Payload 最大 32 KB，不做应用层分片；
8. 广播建议最大 4 KB；
9. Retain 通常为 false；
10. 密码不得写进业务 Payload 或日志；
11. 必填字段缺失、类型错误或越界时不得直接执行控制动作；
12. 有副作用的 biz 命令必须按 `seq_id` 实现幂等；广播按广播 `id` 去重。

---

## 8. 联调验收清单

### 8.1 连接前

- [ ] 使用域名，没有写死解析 IP；
- [ ] Client ID 等于 license 裸值；
- [ ] Username 等于 `dev:{license}`；
- [ ] Password 是明文设备密钥；
- [ ] Keep Alive 为 60；
- [ ] Clean Session 为 false；
- [ ] 未设置 LWT；
- [ ] 生产环境已启用 TLS、SNI、CA 和域名校验。

### 8.2 注册阶段

- [ ] 收到 `CONNACK code=0`；
- [ ] 先订阅注册应答，再发布注册请求；
- [ ] 注册请求 `method="register"`，`seq_id`、`init_flag` 是整数；
- [ ] 收到并保存 `did/companyID/productID`；
- [ ] 注册超时会退避重试。

### 8.3 正式订阅

- [ ] 已订阅设备级 biz、设备级广播、产品级广播和企业级广播；
- [ ] 没有订阅 `down/#`、`down/{cid}/{aid}/#` 或 `$share/...`。

### 8.4 物模型上行

- [ ] 属性上报使用 `report_property_current_list`，能力 ID 填在 `property_id`；
- [ ] `property_param` 是 JSON 对象；
- [ ] `seq_id` 是整数，每次新上报递增；
- [ ] `did` 及 Topic 中的 cid、aid、did 与注册应答一致。

### 8.5 物模型下行

设备业务下行从 `down/{cid}/{aid}/{did}/biz` 接收；

按 `method` 分发，再按 `property_id` / `service_id` 找到处理函数；

校验参数字段类型、范围和枚举值；

按 `seq_id` 去重，有副作用的命令不会重复执行；

应答带回相同的 `method` 和 `seq_id`，并填写真实 `code`；

配置或服务生效后重新上报实际属性值。

### 8.6 重连

使用退避和随机抖动；

重新 DNS 解析；

重新 CONNECT、注册并恢复正式订阅；

不会因两个客户端共用 license 而互相顶掉。

---

## 9. 常见问题排查

| 现象 | 优先检查 |
|---|---|
| TCP 连不上 | 域名解析、端口、防火墙、路由、是否错误使用内网地址 |
| TLS 握手失败 | TLS 版本、CA、SNI、证书域名、系统时间、证书有效期 |
| CONNACK 4/5 | Client ID、Username、Password、license 是否一致 |
| CONNACK 成功但发布失败 | Topic 是否在 ACL 范围，cid/aid/did 是否正确 |
| 注册一直无应答 | 是否先订阅 reply；Topic 是否使用 license；Payload 是否为合法 JSON |
| 注册有应答但业务收不到 | 是否保存 companyID/productID/did；是否完成正式订阅 |
| biz 上行静默失败 | 是否还在使用旧的 `METHOD/SEQID/BODY` 外层信封；`method` 是否拼错；`seq_id` 是否写成字符串 |
| 收到下行但解析不到能力 | 是否按 `method` + `property_id`/`service_id` 分发；大小写是否一致 |
| 配置下发后平台状态不变 | 设备是否应用后重新上报 `report_property_current_list` |
| 重连后不再收消息 | 是否重新注册并恢复正式订阅 |
| 同一命令执行两次 | QoS1 重投，未按 `seq_id` 做幂等 |
| 连接反复被断开 | 是否有另一个客户端共用同一 license |

---

## 10. 名词解释

### 10.1 MQTT

轻量级发布/订阅消息协议。设备发布消息到 Broker 的 Topic，由 Broker 转发给订阅者。

### 10.2 Broker / EMQX

Broker 是 MQTT 服务器，负责连接、认证、订阅和转发。EMQX 是本平台使用的 Broker 实现。

### 10.3 Client ID

MQTT 连接唯一标识。本平台要求等于 license 裸值，同一 license 同时只允许一条连接。

### 10.4 license

平台分配的初始设备身份，用于登录和注册；它不等于注册后正式业务 Topic 中的 did。

### 10.5 cid / aid / did

- cid：企业或租户 ID，对应 `companyID`；
- aid：产品或应用 ID，对应 `productID`；
- did：平台正式设备 ID，对应 `did`。

### 10.6 Topic

MQTT 消息地址。`up` 表示设备上行，`down` 表示平台下行。

### 10.7 Topic Filter、`#` 和 `+`

订阅匹配表达式。`#` 匹配后续任意层级，`+` 匹配一个层级。发布 Topic 不能包含通配符。

### 10.8 Payload

MQTT 消息内容。本文 Payload 使用 UTF-8 JSON 对象，直接就是消息体，没有外层信封。

### 10.9 QoS

QoS0 最多一次，可能丢失；QoS1 至少一次，可能重复；QoS2 本平台禁止使用。

### 10.10 Keep Alive

MQTT 保活周期，通过 PINGREQ/PINGRESP 判断连接是否有效。

### 10.11 Clean Session

MQTT 3.1.1 中决定断开后是否保留会话。false 表示持久会话。

### 10.12 ACL

访问控制列表，限制设备只能发布和订阅属于自己的 Topic。

### 10.13 seq_id / 广播 id

`seq_id` 是整数请求序号，用于请求与应答配对和下行去重；广播 Payload 的 `id` 是广播消息编号，回执时原样带回。

### 10.14 method

消息类型，例如 `register`、`report_property_current_list`、`execute_service`、`device_event_report`。广播报文的 `method` 为 `broadcast.notice` 等。

### 10.15 能力 ID

物模型中属性、服务、事件的稳定英文 ID，例如 `MeterElectricalProperty`、`MeterBreakerOpenService`，分别填在 `property_id`、`service_id`、`event_id` 中。它不同于可修改的中文显示名称。

### 10.16 物模型

平台对设备属性、服务和事件的结构化定义。

### 10.17 SNI

TLS 握手中的服务器名称指示，用于让共享 IP 的服务器选择正确证书。

### 10.18 CA

证书签发机构。设备通过预置信任的 CA 校验服务器证书链。

### 10.19 Retain

MQTT 保留消息标志。普通设备业务消息不得随意设置，避免重连后把旧控制命令当成新命令执行。

### 10.20 幂等

同一请求执行一次或多次，最终结果一致。QoS1 可能重复投递，有副作用的 biz 动作必须按 `seq_id` 去重。

---

## 11. 对接前由平台提供或双方确认的内容

1. 测试和生产 MQTT 域名、端口、TLS CA；
2. 每台设备的 license 和明文设备密钥；
3. 产品能力 ID，例如 `MeterElectricalProperty`、`MeterBreakerOpenService`；
4. 每项能力的字段名、类型、范围、枚举值、单位和必填规则；
5. 每项下行能力的 `method`、请求字段、应答字段和执行权限；
6. 事件 ID、事件参数和触发条件；
7. 配置下发后设备回报的字段范围和平台确认规则；
8. 物模型版本更新和向后兼容策略。

以上内容确认后，客户把参数填入自有 MQTT 客户端，并按本文连接、注册、订阅和报文格式实现，即可完成平台接入。

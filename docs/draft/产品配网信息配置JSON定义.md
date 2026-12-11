# 产品配网信息配置 — 返回 JSON 定义

## 使用场景

设备添加时，APP 先看设备支持哪些通讯方式，再按当前通讯方式给出可用的配网方式和一套共用的配网引导步骤。

> 与《产品基础配置JSON定义》中 `network` 块的关系：配网相关字段已细化为「按通讯方式分别配置」，**以本文为准**，基础配置里的 `network` 已同步为本文结构。

---

## 一、示例

```json
{
  "network": {
    "types": ["wifi", "ble"],
    "support_dual_band": true,
    "provisioning": {
      "wifi": {
        "methods": ["ap", "smartlink", "qr_app"],
        "default_method": "ap"
      },
      "ble": {
        "methods": ["ble", "qr_app"],
        "default_method": "ble"
      }
    }
  },

  "provisioning_steps": [
    {
      "order": 1,
      "title": { "zh-CN": "请先给设备通电", "en": "Power on the device" },
      "media": {
        "type": "image",
        "url": "https://cdn.example.com/provision/step1.png"
      },
      "content": {
        "zh-CN": "将设备接通电源，指示灯闪烁表示已进入配网状态。",
        "en": "Power on the device. A blinking indicator means it is ready for pairing."
      }
    },
    {
      "order": 2,
      "title": { "zh-CN": "连接设备热点", "en": "Connect to the device hotspot" },
      "media": {
        "type": "gif",
        "url": "https://cdn.example.com/provision/step2.gif"
      },
      "content": {
        "zh-CN": "打开手机 Wi-Fi，连接以设备型号开头的热点，然后返回 APP。",
        "en": "Open Wi-Fi settings, connect to the hotspot starting with the model name, then return to the app."
      }
    },
    {
      "order": 3,
      "title": { "zh-CN": "选择 2.4G Wi-Fi", "en": "Select a 2.4 GHz Wi-Fi" },
      "media": {
        "type": "video",
        "url": "https://cdn.example.com/provision/step3.mp4"
      },
      "content": {
        "zh-CN": "在 APP 中选择要连接的 2.4G Wi-Fi 并输入密码，等待配网完成。"
      }
    }
  ]
}
```

---

## 二、字段说明

| 字段 | 类型 | 说明 |
|---|---|---|
| `updated_at` | string | 最后更新时间，ISO 8601 |
| `network.types` | string[] | 通讯方式，多选，见 3.1；**数组顺序即 APP 配网入口的展示顺序**，第一项为推荐 |
| `network.support_dual_band` | bool | 是否支持 5GHz 双频路由器；仅当 `types` 含 `wifi` 时有效 |
| `network.provisioning` | object | key 为通讯方式 code，value 为该方式下的配网配置；key 必须是 `types` 的子集 |
| `network.provisioning.{type}.methods` | string[] | 该通讯方式下可选的配网方式，见 3.2 |
| `network.provisioning.{type}.default_method` | string | 默认配网方式，取值必须在同级的 `methods` 内 |
| `provisioning_steps` | array | 配网引导步骤，**全局一套，所有通讯方式共用** |
| `provisioning_steps[].order` | int | 步骤序号，从 1 开始，升序展示 |
| `provisioning_steps[].title` | object | 步骤标题，多语言对象，见第四节 |
| `provisioning_steps[].media.type` | enum | `image` 图片 / `gif` 动图 / `video` 视频 |
| `provisioning_steps[].media.url` | string | 媒体地址，需公网可直接访问 |
| `provisioning_steps[].content` | object | 步骤文案，多语言对象，单语言 ≤ 500 字 |

> `provisioning` 用对象而不是数组，是为了让 APP 能按 `provisioning[type]` 直接取到当前通讯方式的配置，不用遍历；顺序由 `types` 决定。

---

## 三、枚举取值

### 3.1 通讯方式 `network.types`

| code | 后台显示名 | 说明 |
|---|---|---|
| `wired` | 有线 | 网线直连 |
| `wifi` | WIFI | 唯一支持多种配网方式的类型 |
| `cellular` | 移动网络 | 4G/5G，靠扫码绑定 |
| `ble` | 蓝牙 | 蓝牙直连 |

### 3.2 配网方式 `provisioning.{type}.methods`

| code | 后台显示名 |
|---|---|
| `ap` | AP 热点 |
| `sound` | 声音配网 |
| `smartlink` | SmartLink |
| `qr_camera` | 摄像头扫码 |
| `lan` | 局域网发现 |
| `qr_app` | 扫描机身二维码 |
| `ble` | 蓝牙 |

**每种通讯方式的可选范围**（平台侧已按此收敛，APP 侧以实际下发的 `methods` 为准）：

| 通讯方式 | 可选配网方式 |
|---|---|
| `wifi` | 全部 7 种 |
| `ble` | `ble`、`qr_app` |
| `wired` | `qr_app`、`qr_camera` |
| `cellular` | `qr_app`、`qr_camera` |

### 3.3 媒体类型 `media.type`

| code | 说明 |
|---|---|
| `image` | 静态图片（png / jpg） |
| `gif` | 动图，建议不超过 10 帧 |
| `video` | 视频（mp4），建议不超过 15 秒 |

---

## 四、多语言

`title` 与 `content` 都是以语言代码为 key 的对象，**中文固定用 `zh-CN`，作为默认与兜底**：

```json
"title": {
  "zh-CN": "请先给设备通电",
  "en": "Power on the device",
  "zh-Hant": "請先給設備通電",
  "ja": "デバイスの電源を入れてください"
}
```

| 代码 | 语言 | 代码 | 语言 |
|---|---|---|---|
| `zh-CN` | 简体中文（默认） | `ko` | 한국어 |
| `en` | English | `de` | Deutsch |
| `zh-Hant` | 繁體中文 | `it` | Italiano |
| `fr` | Français | `ru` | Русский |
| `ja` | 日本語 | `pt` | Português |
| `es` | Español | `vi` | Tiếng Việt |
| `th` | ไทย | `tr` | Türkçe |
| `fa` | فارسی | `id` | Indonesia |

APP 取值顺序：**当前语言 → `en` → `zh-CN` → 对象里第一个非空值**，全空则用内置兜底文案。

---

## 五、约定

1. **平台只下发 code**，显示名由 APP 内维护（便于多语言）。
2. `provisioning` 的 key 必须属于 `types`；APP 遍历 `types`，逐个查 `provisioning[type]`，查不到就跳过该通讯方式，不报错。
3. `default_method` 不在 `methods` 内时，APP 取 `methods[0]`；`methods` 为空则该通讯方式不可用。
4. **配网步骤全局一套**，不按通讯方式区分，切换通讯方式不换步骤。
5. `provisioning_steps` 至少 1 条；APP 按 `order` 升序展示，最后一步的按钮文案由 APP 从「下一步」改为「完成」。
6. `support_dual_band` 只在 `types` 含 `wifi` 时有意义，其余情况 APP 忽略。
7. `media.url` 缺失或加载失败时显示占位图，**不阻塞进入下一步**。
8. 未识别的通讯方式 / 配网方式直接忽略，不影响其余流程，不得白屏。
9. 新增枚举值需 APP 同步支持后再下发。

---

## 六、走统一配置接口时的挂载方式

若使用《产品配置统一接口JSON定义》，本文对应一类配置：

| 项 | 值 |
|---|---|
| `type` | `network` |
| `config_id` 前缀 | `CFG-NET-` |
| `data` | 本文「一、示例」的整个对象 |

---

*文档版本: v1.0 | 创建日期: 2026-12-04*

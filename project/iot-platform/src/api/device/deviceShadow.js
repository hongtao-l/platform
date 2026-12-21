/**
 * 设备详情 — 设备配置 / 设备套餐 API
 *
 * 后端 5 个独立端点，前端并行调用各自 loading：
 *   GET /device/config/:license    → 4 区块能力值 + 在线状态 + DID + 名称映射
 *   GET /device/packages/:license  → 套餐列表 + 4G 流量
 *   GET /device/network/:license   → 网络主动探测（独立 loading）
 *   GET /device/sdCard/:license    → SD 卡主动探测（独立 loading）
 *   GET /device/rawConfig/:license → 原始配置 JSON（弹窗用）
 */

import { request } from '@/utils/request.js'

/** 设备配置：4 区块能力值 + 在线状态 + 名称映射 */
export function getDeviceConfig(license) {
  return request.Get(`/device/config/${license}`, { meta: {} })
}

/** 网络主动探测 */
export function getDeviceNetwork(license) {
  return request.Get(`/device/network/${license}`, { meta: {} })
}

/** SD 卡主动探测 */
export function getDeviceSdCard(license) {
  return request.Get(`/device/sdCard/${license}`, { meta: {} })
}

/** 原始配置 JSON（"查看配置"弹窗） */
export function getDeviceRawConfig(license) {
  return request.Get(`/device/rawConfig/${license}`, { meta: {} })
}

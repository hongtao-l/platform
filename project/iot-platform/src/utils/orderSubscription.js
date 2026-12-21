/**
 * 增值服务订单详情：订阅类型取值
 *
 * 背景：`orders` 上有两个不同维度的订阅标记——
 *   ① 订单维度 `is_subscribe`（详情接口顶层 `isSubscription`）
 *   ② 套餐维度 `packages.is_subscription`（详情接口 `packageInfo.isSubscription`）
 * 后端组装详情时按订单来源分叉（`vasOrderDetailHelper.go`）：
 *   - `source = 1`（平台内部）：本地套餐表可查，`packageInfo` 为真实套餐数据；
 *   - `source = 2`（外部系统）：`packageInfo` 是仅含 `packageId` 的**空壳**，
 *     `packageInfo.isSubscription` 恒为 0 → 详情弹窗「订阅类型」显示 `-`。
 * 故 `source = 2` 时改用订单维度 `isSubscription` 展示。
 *
 * @param {object} detail 详情接口响应体（`/order/vas/detail/:orderId` 或 `/order/vas/customerDetail/:orderId`）
 * @returns {string} '订阅制' | '非订阅' | '-'
 */
export function resolveSubscriptionType(detail) {
  const d = detail || {}

  // source=2（外部系统订单）：本地无套餐数据，订阅类型取订单维度 isSubscription。
  // 口径：1 订阅、非 1 为非订阅（不用 '-'，因该列由订单消费入口恒定写入）。
  if (d.source === 2) {
    return d.isSubscription === 1 ? '订阅制' : '非订阅'
  }

  // source=1（平台内部）及字段缺失（旧后端/旧缓存）等情况：
  // 保持原有逻辑，取套餐维度 packageInfo.isSubscription。
  const p = d.packageInfo ? d.packageInfo.isSubscription : undefined
  return p === 1 ? '订阅制' : p === 2 ? '非订阅' : '-'
}

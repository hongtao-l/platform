/**
 * 设备级流量列表（账单明细抽屉 → 下半部分「查询」Tab）的格式化口径
 *
 * 口径来源：后端《设备流量账单明细查询与导出口径改造-技术方案》§5.1 / §6.4。
 *
 * ⚠️ 文件名与内容都随「查询」Tab 的形态演进收窄过（2026-09-22）：
 *   - 原名 `deviceDetailColumns.js`，职责是「8 列设备明细表的列定义 + 格式化口径」；
 *   - `DEVICE_DETAIL_COLUMNS`（8 列明细表）与内层明细抽屉、`fmtDeviceUnitPrice` /
 *     `fmtDeviceCurrency` / `fmtDeviceAmount` 已随「统一列表 + 去掉『查看明细』入口」一并删除；
 *   - 现在只服务**设备级列表**的 5 列，故更名为 `deviceListFormatters.js`。
 *
 * ⚠️ 本模块与 `detailColumns.js` 一样**不得 import `@/utils/index.js`**（会连带引入
 * router / stores / cookies，Node 环境不可加载），`fmtAmountCny` / `fmtCountry` 均走
 * `detailColumns.js` 的既有实现。
 *
 * 国家 / 金额两列的口径与「按国家拆分明细」**完全同源**，因此这里**导入并 re-export**
 * `detailColumns.js` 的实现，不复制代码：金额是「分 → 元」、国家名走三级降级链 ——
 * 两处各写一份实现，早晚会有一处漂移。
 *
 * 本模块只新增一条设备级特有口径：**流量固定 6 位小数**。
 */

import { fmtAmountCny, fmtCountry } from './detailColumns.js'

// 金额与国家名原样 re-export，调用方统一从本模块取，避免同一张表的口径来自两个文件。
export { fmtAmountCny, fmtCountry }

/**
 * 流量消耗(G)：**固定 6 位小数** + 空格 + `G`（如 `0.000132 G`）。
 *
 * ⚠️ 与「按国家拆分明细」表的 3 位小数（`fmtTrafficGb`）**刻意不同**：设备级聚合行流量很小
 * （一台设备一天可能只有几十 KB），3 位小数会把大量行显示成 `0.000 G`，用户会以为
 * 该设备没有流量。6 位与后端导出「产品明细」Sheet 的 `gb.StringFixed(6)` 对齐（后端方案 §5.1）。
 * 空值按 0 处理，绝不显示 NaN。
 */
export function fmtDeviceTrafficGb(trafficGb) {
    return `${(Number(trafficGb) || 0).toFixed(6)} G`
}

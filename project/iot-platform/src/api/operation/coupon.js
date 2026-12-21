import { request } from '@/utils/request.js'

/**
 * 卡券模块接口封装（16 个接口，全部 POST）
 * 契约来源：ecosystem-platform/api/coupon.api
 * 页面设计：herness/02-技术设计/web端/页面设计/卡券-页面设计.md §4.2
 *
 * 约定：
 * - 列表接口出参为 { list, page }，总数读 res.data.page.totalCount
 * - 导出接口出参为 { fileUrl }，前端 window.open 下载
 * - 全部接口平台运营鉴权（后端 GetIsPlatformAdminByContext 兜底）
 */
const BASE = '/coupon'

// ==================== 卡券 ====================

/**
 * 卡券列表
 * @param {object} data - name / couponId / code / couponType / status / startTime / endTime / page / pageSize
 */
export function getCouponList(data) {
    return request.Post(`${BASE}/list`, data, { meta: {} })
}

/**
 * 卡券详情（含券规格字段与最新计数，供券码明细 Drawer 的基础信息使用）
 * @param {object} data - { couponId }
 */
export function getCouponDetail(data) {
    return request.Post(`${BASE}/detail`, data, { meta: {} })
}

/**
 * 新建卡券
 * 无出参，成功判定只看 res.code === 0
 * @param {object} data - CreateCouponReq
 */
export function createCoupon(data) {
    return request.Post(`${BASE}/create`, data, { meta: {} })
}

/**
 * 编辑卡券
 * 无出参，成功判定只看 res.code === 0
 * 兑换券清空套餐时后端返回 41014（兑换券必须绑定套餐）
 * @param {object} data - { couponId, ...CreateCouponReq }
 */
export function updateCoupon(data) {
    return request.Post(`${BASE}/update`, data, { meta: {} })
}

/**
 * 更新卡券名称多语言（v2.29；不受状态/是否已制券限制，随时可改）
 * @param {object} data - { couponId, languageName: JSON 字符串 }
 */
export function updateCouponLanguage(data) {
    return request.Post(`${BASE}/language`, data, { meta: {} })
}

/**
 * 制券（生成未发放券码池）
 * @param {object} data - { couponId, count }
 * @returns {Promise<{data: {mintedCount: number, totalMinted: number}}>} mintedCount 为实际生成数，券码碰撞时可能小于请求数
 */
export function mintCoupon(data) {
    return request.Post(`${BASE}/mint`, data, { meta: {} })
}

/**
 * 发放卡券（targets 与 importFile 二选一）
 * @param {object} data - { couponId, targetType, targets?, importFile? }
 * @returns {Promise<{data: {issuedCount, skipCount, skipTargets}}>}
 */
export function issueCoupon(data) {
    return request.Post(`${BASE}/issue`, data, { meta: {} })
}

/**
 * 作废卡券（级联作废其下未发放、未核销券码）
 * @param {object} data - { couponId }
 * @returns {Promise<{data: {voidedCodeCount}}>}
 */
export function voidCoupon(data) {
    return request.Post(`${BASE}/void`, data, { meta: {} })
}

/**
 * 可发放卡券列表（后端已筛好「可用 + 未过期 + 有余量」，前端不自行过滤）
 * @param {object} data - { keyword }
 * @returns {Promise<{data: {list: Array<{couponId, name, remainIssueCount}>}}>}
 */
export function getIssueableCouponList(data) {
    return request.Post(`${BASE}/issueable/list`, data, { meta: {} })
}

/**
 * 按（卡券 + 适用域节点）统计发放余额：域节点总卡券 / 可发放
 * 口径：总 = 该域已制券数；可发放 = 已制券 − 已发放（含「发放中」）
 * @param {object} data - { couponId, regionId }
 * @returns {Promise<{data: {totalCount, issuedCount, issuableCount}}>}
 */
export function getCouponRegionStat(data) {
    return request.Post(`${BASE}/region/stat`, data, { meta: {} })
}

// ==================== 券码 ====================

/**
 * 券码明细列表
 * @param {object} data - { couponId, page, pageSize }
 */
export function getCouponCodeList(data) {
    return request.Post(`${BASE}/code/list`, data, { meta: {} })
}

/**
 * 作废券码（单条与批量同一接口，IDs 长度为 1 即单条）
 * couponId 必传：后端模型层用它收口防越权，漏传会作废不到
 * @param {object} data - { couponId, ids: number[] }
 * @returns {Promise<{data: {voidedCount, skippedCount}}>}
 */
export function voidCouponCode(data) {
    return request.Post(`${BASE}/code/void`, data, { meta: {} })
}

/**
 * 导出某卡券下全部券码（含未发放，不随 Drawer 分页变化）
 * @param {object} data - { couponId }（不带 page / pageSize）
 * @param {number} timeout - 按数据量估算的超时时间
 */
export function exportCouponCode(data, timeout) {
    return request.Post(`${BASE}/code/export`, data, { meta: {}, timeout })
}

// ==================== 记录 ====================

/**
 * 发放记录列表
 * @param {object} data - code / couponName / couponId / target / targetType / status / startTime / endTime / page / pageSize
 */
export function getCouponIssueRecordList(data) {
    return request.Post(`${BASE}/issue/record/list`, data, { meta: {} })
}

/**
 * 核销记录列表
 * @param {object} data - code / couponName / couponId / couponType / packageName / packageId / startTime / endTime / page / pageSize
 */
export function getCouponRecordList(data) {
    return request.Post(`${BASE}/record/list`, data, { meta: {} })
}

// ==================== 导出 ====================

/**
 * 导出卡券列表（入参与列表共用，去掉 page / pageSize）
 * @param {object} data
 * @param {number} timeout
 */
export function exportCouponList(data, timeout) {
    return request.Post(`${BASE}/export`, data, { meta: {}, timeout })
}

/**
 * 导出发放记录
 * @param {object} data
 * @param {number} timeout
 */
export function exportCouponIssueRecord(data, timeout) {
    return request.Post(`${BASE}/issue/record/export`, data, { meta: {}, timeout })
}

/**
 * 导出核销记录
 * @param {object} data
 * @param {number} timeout
 */
export function exportCouponRecord(data, timeout) {
    return request.Post(`${BASE}/record/export`, data, { meta: {}, timeout })
}

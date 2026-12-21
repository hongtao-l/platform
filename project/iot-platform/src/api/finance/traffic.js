import { request } from "@/utils/request.js";

/* ========== 收费配置（平台专属） ========== */

/** 收费配置列表（name 模糊，分页） */
export function getTrafficChargeConfigList(params) {
    return request.Get("/finance/traffic/config/list", {
        params,
        meta: {},
    });
}

/** 收费配置详情 */
export function getTrafficChargeConfigDetail(id) {
    return request.Get(`/finance/traffic/config/${id}`, {
        meta: {},
    });
}

/** 新建收费配置 */
export function addTrafficChargeConfig(data) {
    return request.Post("/finance/traffic/config", data, {
        meta: {},
    });
}

/** 编辑收费配置（countryPrice 整体替换） */
export function updateTrafficChargeConfig(data) {
    return request.Put("/finance/traffic/config", data, {
        meta: {},
    });
}

/** 删除收费配置（存在关联企业时后端拒绝） */
export function deleteTrafficChargeConfig(id) {
    return request.Delete(`/finance/traffic/config/${id}`, {}, {
        meta: {},
    });
}

/* ========== 关联企业（平台专属） ========== */

/** 配置下已关联企业列表 */
export function getTrafficConfigCompanyList(params) {
    return request.Get("/finance/traffic/config/company/list", {
        params,
        meta: {},
    });
}

/** 可添加企业候选已改为调用 company 模块：getRelatedCompanies()（取 data.subCompanies）。
 *  本模块不再提供候选接口（后端 /finance/traffic/config/company/available 已删除）。 */

/** 添加关联企业（一企业只能属一个配置：所选企业已在**其他**配置时后端报错拒绝、整批不写入；
 *  已在**本**配置的幂等跳过。响应 data = { added, skipped }） */
export function addTrafficConfigCompany(data) {
    return request.Post("/finance/traffic/config/company", data, {
        meta: {},
    });
}

/** 移除关联企业（关联表为复合主键，无自增 ID，故用查询参数定位） */
export function deleteTrafficConfigCompany(params) {
    return request.Delete("/finance/traffic/config/company", {}, {
        params,
        meta: {},
    });
}

/* ========== 企业所属收费配置（平台 + 企业） ========== */

/** 查询企业当前关联的收费配置（只读；企业视角忽略 companyId） */
export function getCompanyTrafficConfigInfo(params) {
    return request.Get("/finance/traffic/config/company/info", {
        params,
        meta: {},
    });
}

/* ========== 设备流量账单（平台 + 企业） ========== */

/** 账单列表 */
export function getTrafficBillList(params) {
    return request.Get("/finance/traffic/bill/list", {
        params,
        meta: {},
    });
}

/** 账单详情（含按国家拆分的明细） */
export function getTrafficBillDetail(id) {
    return request.Get(`/finance/traffic/bill/${id}`, {
        meta: {},
    });
}

/** 导出账单列表（CSV，blob） */
export function exportTrafficBillList(params) {
    return request.Get("/finance/traffic/bill/list/export", {
        params,
        meta: { requestType: "blob" },
    });
}

/** 重新出账（仅平台管理用户）：按最新 ClickHouse 数据与当前收费配置重算该账单并按差额调差。
 *  响应 data = { billId, serialNumber, billDate, flowDate, oldTotalAmount, newTotalAmount,
 *               adjustAmount, adjustDirection, settleStatus, failReason }
 *  adjustDirection：0 无调差、1 补扣（新增支出流水）、2 退还（新增收入流水） */
export function rebillTrafficBill(data) {
    return request.Post("/finance/traffic/bill/rebill", data, {
        meta: {},
    });
}

/** 导出账单明细（CSV，blob） */
export function exportTrafficBillDetail(params) {
    return request.Get("/finance/traffic/bill/detail/export", {
        params,
        meta: { requestType: "blob" },
    });
}

/** 账单内设备级流量明细查询（按 产品ID / License / DID 精准匹配；结果统一列表展示、无导出） */
export function getTrafficBillDeviceDetail(params) {
    return request.Get("/finance/traffic/bill/device/detail", {
        params,
        meta: {},
    });
}

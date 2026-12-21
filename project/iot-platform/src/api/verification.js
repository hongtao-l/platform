import { request } from "@/utils/request.js";
import { useAppStore } from "@/stores/app.js";

// ============================================================
// 验证码平台统一管理 API
// 平台级通道 / 企业级通道 / 默认规则 / 应用验证码配置 / 发送记录
// ============================================================

// ---------- 通道管理 ----------
/** 通道列表（GET 分页） params: scope(platform/enterprise), page, pageSize, type, region, status, keyword, companyName */
export function getChannelList(params) {
    return request.Get("/verification/channel/list", {
        params,
        meta: {},
    });
}

/** 新增通道 */
export function createChannel(data) {
    const app = useAppStore();
    return request.Post("/verification/channel/create", {
        ...data,
        companyId: app.isPlatform ? (data.companyId || "0") : app.companyId,
    }, { meta: {} });
}

/** 编辑通道 */
export function updateChannel(data) {
    return request.Post("/verification/channel/update", data, { meta: {} });
}

/** 启用/停用通道 */
export function toggleChannelStatus(id, status) {
    return request.Post("/verification/channel/toggleStatus", { id, status }, { meta: {} });
}

/** 删除通道 */
export function deleteChannel(id) {
    return request.Post("/verification/channel/delete", { id }, { meta: {} });
}

/** 测试发送（真实消耗额度） */
export function testSendChannel(data) {
    return request.Post("/verification/channel/testSend", data, { meta: {} });
}

/** 通道被引用应用列表 */
export function getChannelReferencedApps(id) {
    return request.Get("/verification/channel/referencedApps", {
        params: { id },
        meta: {},
    });
}

// ---------- 平台默认规则 ----------
/** 获取默认规则 */
export function getDefaultRule() {
    return request.Get("/verification/rule/default", { meta: {} });
}

/** 保存默认规则 */
export function saveDefaultRule(data) {
    return request.Post("/verification/rule/default/save", data, { meta: {} });
}

// ---------- 应用级验证码配置 ----------
/** 应用可选通道（平台通道 + 本企业通道） */
export function getAppAvailableChannels(appCode) {
    return request.Get("/verification/app/availableChannels", {
        params: { appCode },
        meta: {},
    });
}

/** 应用验证码配置详情 */
export function getAppVerificationConfig(appCode) {
    return request.Get("/verification/app/config", {
        params: { appCode },
        meta: {},
    });
}

/** 保存应用通道启用（类型启用 + 通道及优先级） */
export function saveAppChannelPriority(data) {
    return request.Post("/verification/app/config/save", data, { meta: {} });
}

/** 保存应用级发件人信息（按通道类型：邮件发件人 / 短信签名 / WhatsApp 发送号码） */
export function saveAppSender(data) {
    return request.Post("/verification/app/sender/save", data, { meta: {} });
}

/** 保存单个场景配置（模板文案 + 按通道类型的规则覆盖） */
export function saveAppScenario(data) {
    return request.Post("/verification/app/scenario/save", data, { meta: {} });
}

/** 获取平台默认规则（场景规则继承展示用，即 getDefaultRule 别名） */
export function getFallbackRule() {
    return getDefaultRule();
}

// ---------- 发送记录 ----------
/** 发送记录列表（POST 分页） */
export function getVerificationLogList(data) {
    return request.Post("/verification/log/list", data, { meta: {} });
}

/** 发送记录详情 */
export function getVerificationLogDetail(id) {
    return request.Get("/verification/log/detail", {
        params: { id },
        meta: {},
    });
}

/** 发送记录统计 */
export function getVerificationLogStats(params) {
    return request.Get("/verification/log/stats", {
        params,
        meta: {},
    });
}

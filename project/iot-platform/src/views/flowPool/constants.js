import dayjs from "dayjs";

/** 流量卡状态（card_status） */
export const CARD_STATUS = {
    0: { label: "未识别(无效)", color: "error" },
    1: { label: "可激活", color: "default" },
    2: { label: "测试激活", color: "processing" },
    3: { label: "测试去激活", color: "default" },
    4: { label: "在用", color: "success" },
    5: { label: "停机", color: "warning" },
    6: { label: "运营商管理状态", color: "default" },
};

export const CARD_STATUS_OPTIONS = Object.entries(CARD_STATUS).map(([value, item]) => ({
    label: item.label,
    value: Number(value),
}));

/** 识别状态（identify_status）：导入后等待 LC001 识别时展示「待识别」 */
export const IDENTIFY_STATUS = {
    0: { label: "-", color: "default" },
    1: { label: "待识别", color: "warning" },
    2: { label: "识别中", color: "processing" },
    3: { label: "识别成功", color: "success" },
    4: { label: "未识别(无效)", color: "error" },
};

/** 网络状态 / 断网类型（net_block_type） */
export const NET_BLOCK_TYPE = {
    0: "未断网",
    1: "达量断网",
    2: "自主断网",
    3: "客户级机卡绑定断网",
    4: "机卡绑定断网",
    5: "区域限制断网",
    6: "首话单机卡绑定断网",
};

export const NET_BLOCK_TYPE_OPTIONS = Object.entries(NET_BLOCK_TYPE).map(([value, label]) => ({
    label,
    value: Number(value),
}));

/** 订单状态 */
export const ORDER_STATUS = {
    0: { label: "待支付", color: "default" },
    1: { label: "已支付", color: "green" },
    2: { label: "已退款", color: "red" },
    3: { label: "部分退款", color: "orange" },
};

export const ORDER_STATUS_OPTIONS = Object.entries(ORDER_STATUS).map(([value, item]) => ({
    label: item.label,
    value: Number(value),
}));

/** 套餐状态 */
export const PACKAGE_STATUS = {
    1: { label: "已上架", color: "green" },
    2: { label: "已下架", color: "default" },
};

export const PACKAGE_STATUS_OPTIONS = Object.entries(PACKAGE_STATUS).map(([value, item]) => ({
    label: item.label,
    value: Number(value),
}));

/** 套餐类型 */
export const PACKAGE_TYPE = {
    1: "定量套餐",
    2: "包年包月",
};

export const PACKAGE_TYPE_OPTIONS = Object.entries(PACKAGE_TYPE).map(([value, label]) => ({
    label,
    value: Number(value),
}));

/** 有效期单位 */
export const VALIDITY_UNIT = {
    1: "天",
    2: "月",
    3: "年",
};

export const VALIDITY_UNIT_OPTIONS = Object.entries(VALIDITY_UNIT).map(([value, label]) => ({
    label,
    value: Number(value),
}));

/** 定量套餐可选有效期单位：天/月/年 */
export const QUOTA_VALIDITY_UNIT_OPTIONS = VALIDITY_UNIT_OPTIONS;
/** 包年包月可选有效期单位：月/年 */
export const SUB_VALIDITY_UNIT_OPTIONS = VALIDITY_UNIT_OPTIONS.filter((item) => item.value !== 1);

/** 支付方式：1=企业收款，2=平台代收款 */
export const PAYMENT_METHOD = {
    1: "企业收款",
    2: "平台代收款",
};

/** 支付渠道（与商户号模块枚举保持一致） */
export const PAYMENT_CHANNEL = {
    1: "支付宝",
    2: "微信",
    3: "PayPal",
    4: "Google Pay",
    5: "Apple Pay",
    8: "Payssion",
    9: "ZARINPAL",
    10: "空中云汇",
    11: "支付宝H5",
    12: "Stripe",
    13: "富友支付",
    21: "微信小程序",
    22: "微信H5",
};

export const SYSTEM_PLATFORM_TYPE = {
    1: "iOS",
    2: "Android",
    3: "微信小程序",
    4: "Windows",
    5: "macOS",
    6: "Linux",
    7: "Web/H5",
    8: "Android（鸿蒙）",
};

export const REGION = {
    1: "国内",
    2: "海外",
    3: "全球通用",
};

/** 归一化限速档位（Kbps）；具体平台由适配层映射到厂商编码 */
export const SPEED_OPTIONS = [
    { label: "64Kbps", value: 64 },
    { label: "256Kbps", value: 256 },
    { label: "1Mbps", value: 1024 },
];

export function getSpeedLabel(value) {
    const matched = SPEED_OPTIONS.find((item) => item.value === Number(value));
    return matched ? matched.label : "-";
}

export function getCardStatusMeta(record = {}) {
    if (record.cardStatus === 0) {
        if ([1, 2].includes(record.identifyStatus)) return IDENTIFY_STATUS[1];
        if (record.identifyStatus === 4) return IDENTIFY_STATUS[4];
    }
    return CARD_STATUS[record.cardStatus] || IDENTIFY_STATUS[0];
}

export function getNetBlockLabel(record = {}) {
    if (record.netBlockType === null || record.netBlockType === undefined || record.netBlockType === "") {
        return "-";
    }
    return NET_BLOCK_TYPE[record.netBlockType] || record.netBlockName || "-";
}

/** MB → GB，保留 2 位；-1（无限）→「-」 */
export function formatMb(mb) {
    if (mb === null || mb === undefined || mb === "") return "-";
    const value = Number(mb);
    if (!Number.isFinite(value) || value < 0) return "-";
    return `${(value / 1024).toFixed(2)} GB`;
}

/** 分 → 元，保留 2 位 */
export function formatMoney(fen) {
    if (fen === null || fen === undefined || fen === "") return "-";
    const value = Number(fen);
    if (!Number.isFinite(value)) return "-";
    return (value / 100).toFixed(2);
}

/** 金额 + 币种符号 */
export function formatAmount(amount, currency) {
    const symbol = String(currency || "").toUpperCase() === "USD" ? "$" : "¥";
    return `${symbol}${formatMoney(amount)}`;
}

/** 秒 / 毫秒时间戳统一格式化（本地时区） */
export function formatTime(ts) {
    if (!ts) return "-";
    const value = Number(ts);
    if (!Number.isFinite(value) || value <= 0) return "-";
    const ms = value < 1e12 ? value * 1000 : value;
    return dayjs(ms).format("YYYY-MM-DD HH:mm:ss");
}

/** 秒 / 毫秒时间戳统一格式化（UTC） */
export function formatTimeUTC(ts) {
    if (!ts) return "-";
    const value = Number(ts);
    if (!Number.isFinite(value) || value <= 0) return "-";
    const ms = value < 1e12 ? value * 1000 : value;
    return dayjs(ms).utc().format("YYYY-MM-DD HH:mm:ss");
}

/** 秒 / 毫秒时间戳统一格式化（浏览器本地时区），用于 UTC 主值下的辅助展示 */
export function formatTimeLocal(ts) {
    return formatTime(ts);
}

/** 初始流量额度：无限流量 / 额度 + 周期 */
export function formatInitialQuota(record = {}) {
    if (record.initialQuotaType === 1 || Number(record.initialQuotaMb) < 0) return "无限流量";
    const cycle = record.quotaCycle === 2 ? "一次定义" : "每月重置";
    return `${formatMb(record.initialQuotaMb)}（${cycle}）`;
}

/** 限速配置：不配置 →「-」；配置 →「阈值 / 档位」 */
export function formatLimitConfig(record = {}) {
    if (!record.limitEnabled) return "-";
    return `${formatMb(record.limitThresholdMb)} / ${getSpeedLabel(record.limitSpeedKbps)}`;
}

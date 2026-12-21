import { request } from "@/utils/request.js";

/** 流量池分页列表（平台可按企业筛选，企业强制本企业） */
export function getPoolList(data) {
    return request.Post("/flowPool/pool/list", data, {
        meta: {},
    });
}

/** 新增/编辑流量池（id > 0 为编辑） */
export function savePool(data) {
    return request.Post("/flowPool/pool/save", data, {
        meta: {},
    });
}

/** 删除流量池（已被卡商使用时后端返回 41145） */
export function deletePool(id) {
    return request.Delete(`/flowPool/pool/${id}`, {}, {
        meta: {},
    });
}

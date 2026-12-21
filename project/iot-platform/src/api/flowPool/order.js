import { request } from "@/utils/request.js";

/** 流量订单分页列表 */
export function getOrderList(data) {
    return request.Post("/flowPool/order/list", data, {
        meta: {},
    });
}

/** 订单详情 + 退款单 */
export function getOrderDetail(id) {
    return request.Get(`/flowPool/order/${id}`, {
        meta: {},
    });
}

/** 导出订单列表（CSV） */
export function exportOrders(params) {
    return request.Get("/flowPool/order/export", {
        params,
        meta: { requestType: "blob" },
    });
}

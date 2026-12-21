import { request } from "@/utils/request.js";


/**
 * @description 获取概览统计数据
 */
export function getOrderTrendAPI(params) {
    return request.Get("/produce/overview/order",{
        meta: {
            
        }
    });
}



/**
 * @description 获取概览产量统计数据
 */
export function getYieldAPI(params) {
    return request.Get("/produce/overview/yield", {
        params,
        meta: {
            
        }
    });
}

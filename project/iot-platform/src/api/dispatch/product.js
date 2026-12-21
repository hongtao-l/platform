import { request } from "@/utils/request.js";

/**
 * @description 获取产品调度列表
 */
export function getProductDispatchList(data) {
  return request.Post("/dispatch/listProductDispatch",data, {
    meta: {  },
  });
}

/**
 * @description 发起产品调度
 */
export function createProductDispatch(data) {
  return request.Post("/dispatch/createProductDispatch", data, {
    meta: {  },
  });
}

/**
 * @description 获取产品当前调度信息（调度前信息）
 */
export function getProductCurrentSubDomain(params) {
  return request.Get("/dispatch/getProductCurrentSubDomain", {
    params,
    meta: {  },
  });
}

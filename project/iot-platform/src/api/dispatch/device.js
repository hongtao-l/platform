import { request } from "@/utils/request.js";

/** 获取设备调度列表 */
export function getDeviceDispatchList(data) {
  return request.Post("/dispatch/listLicenseDispatch", data,{
    meta: {  },
  });
}

/** 发起设备调度 */
export function createDeviceDispatch(data) {
  return request.Post("/dispatch/createLicenseDispatch", data, {
    meta: {  },
  });
}

/** 获取设备调度明细 */
export function getDeviceDispatchDetail(data) {
  return request.Post("/dispatch/listLicenseDispatchDetail",data, {
    meta: {  },
  });
}

/** 获取设备调度任务详情（顶部信息） */
export function getLicenseDispatchInfo(id) {
  return request.Get("/dispatch/getLicenseDispatchDetail", {
    params: { id },
    meta: {  },
  });
}

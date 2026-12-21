import { request } from "@/utils/request.js";

/** 获取服务区域列表 */
export function getServiceRegionList(params) {
  return request.Get("/dispatch/getCloudSubDomains", {
    params,
    meta: {  },
  });
}

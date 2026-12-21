import { getEndTimeStamp } from "@/utils/index.js";
import { request } from "@/utils/request.js";

export function getMyDeviceStatistics(params) {
  return request.Get("/device/statistics", {
    params,
    meta: {
      
    },
  });
}

export function getMyDeviceList(params) {
  return request.Get("/device/list", {
    params: {
      ...params,
      firstBindEndTime: getEndTimeStamp(params.firstBindEndTime),
      recentBindEndTime: getEndTimeStamp(params.recentBindEndTime),
      belongType: params.belongType,
    },
    meta: {
      
    },
  });
}

export function exportMyDeviceList(params) {
  return request.Get("/device/export", {
    params,
    meta: {
      requestType: "blob",
      
    },
  });
}

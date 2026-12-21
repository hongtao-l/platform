import { request } from "@/utils/request.js";

/**
 * @description 产测统计列表（产测账号 × 自然日）
 */
export function getProduceTestStatisticsList(params) {
  return request.Get("/produce/testStatistics/list", {
    params,
    meta: {}
  });
}

/**
 * @description 产测统计 License 明细
 */
export function getProduceTestStatisticsDetail(params) {
  return request.Get("/produce/testStatistics/detail", {
    params,
    meta: {}
  });
}

/**
 * @description 导出产测统计列表
 */
export function exportProduceTestStatisticsList(params) {
  return request.Get("/produce/testStatistics/list/export", {
    params,
    meta: {}
  });
}

/**
 * @description 导出产测统计 License 明细
 */
export function exportProduceTestStatisticsDetail(params) {
  return request.Get("/produce/testStatistics/detail/export", {
    params,
    meta: {}
  });
}

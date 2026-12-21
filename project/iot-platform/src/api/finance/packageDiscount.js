import { request } from "@/utils/request.js";

/** 获取企业套餐折扣列表 */
export function getCompanyPackageDiscountList(data) {
  return request.Get("/finance/companyPackageDiscount/list", {
    params: data,
    meta: {  },
  });
}

/** 添加企业套餐折扣 */
export function addCompanyPackageDiscount(data) {
  return request.Post("/finance/companyPackageDiscount", data, {
    meta: {  },
  });
}

/** 修改企业套餐折扣 */
export function updateCompanyPackageDiscount(data) {
  return request.Put("/finance/companyPackageDiscount", data, {
    meta: {  },
  });
}

/** 删除企业套餐折扣 */
export function deleteCompanyPackageDiscount(id) {
  return request.Delete(`/finance/companyPackageDiscount/${id}`, {
    meta: {  },
  });
}

/** 获取企业套餐折扣的套餐列表 */
export function getPackageDiscountList(data) {
  return request.Get("/finance/companyPackageDiscount/packageList", {
    params: data,
    meta: {  },
  });
}

/** 批量修改企业套餐折扣 */
export function batchUpdateCompanyPackageDiscount(data) {
  return request.Put("/finance/companyPackageDiscount/batch", data, {
    meta: {  },
  });
}

/** 修改单个企业套餐折扣 */
export function updateSingleCompanyPackageDiscount(data) {
  return request.Put("/finance/companyPackageDiscount/single", data, {
    meta: {  },
  });
}

/** 获取企业套餐折扣详情 */
export function getCompanyPackageDiscountDetail(id) {
  return request.Get(`/finance/companyPackageDiscount/${id}`, {
    meta: {  },
  });
}

/** 获取企业套餐折扣配置企业列表 */
export function getPackageDiscountConfigCompanyList(data) {
  return request.Get("/finance/companyPackageDiscount/configCompanyList", {
    params: data,
    meta: {  },
  });
}

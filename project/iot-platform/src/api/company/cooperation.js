import { request } from '@/utils/request.js'
import { getEndTimeStamp } from '@/utils/index.js'
import { useAppStore } from '@/stores/app.js'

/** 获取合作企业列表 */
export function getCooperationCompanyList(params) {
  const app = useAppStore()
  return request.Post('/company/listPartners', {
    ...params,
    companyId: app.companyId
  }, {
    meta: {  },
  })
}

/** 获取下级企业和合作企业数据
 * @param {string} [companyId] 指定企业；为空则用登录企业
 * @param {boolean} [all] 平台账号：返回全平台一级(合作)/二级(下级)企业
 */
export function getRelatedCompanies(companyId, all = false) {
  const app = useAppStore()
  const params = {
    companyId: companyId ? companyId : app.companyId
  }
  if (all) params.all = true
  return request.Get('/company/getRelatedCompanies', {
    params,
    meta: {  },
  })
}


/** 添加合作企业 */
export function addCooperationCompany(data) {
  return request.Post('/company/addPartner', data, {
    meta: {  },
  })
}

/** 获取上级企业和合作企业（用于代理分销搜索上级分销） */
export function getParentAndPartnerCompanies(companyId) {
  const app = useAppStore()
  return request.Get('/company/getParentAndPartnerCompanies', {
    params: {
      companyId: companyId || app.companyId,
    },
    meta: {  },
  })
}

import { request } from '@/utils/request'

// ============ 品牌配置 API ============

/** 获取当前企业的品牌配置（已登录，含继承逻辑） */
export function getBrand() {
  return request.Get('/company/brand/get', {
    meta: {}
  })
}

/** 保存/更新品牌配置（一级企业） */
export function saveBrand(data) {
  return request.Post('/company/brand/save', data, {
    meta: {}
  })
}

/** 公开接口：根据 brand 参数获取品牌（登录页，无需认证） */
export function getPublicBrand(brandCode) {
  return request.Get('/public/brand', {
    params: { brand: brandCode },
    meta: {}
  })
}

// 品牌图片上传复用已有公共接口 /common/uploadCos
// 前端使用 <uploadOnceImage upload-url="/common/uploadCos" />

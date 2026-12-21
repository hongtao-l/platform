import { useAppStore } from "@/stores/app.js";
import { getEndTimeStamp } from "@/utils/index.js";
import { request } from "@/utils/request.js";

/**
 * @description 获取产品列表(分页)
 * @param {Object} data 请求参数
 */
export function getProductList(data) {
    const app = useAppStore();
    return request.Post("/product/list", {
        companyId: app.companyId,
        ...data,
        endTime: getEndTimeStamp(data.endTime),
        productSourceType: data.productSourceType,
        refCompanyId: data.refCompanyId,
    }, {
        meta: {
            
        },

    });
}
/**
 * @description 获取授权产品列表(分页)
 * @param {Object} data 请求参数
 */
export function getAuthProductList(data) {
    const app = useAppStore();
    return request.Post("/product/listTransferProducts", {
        companyId: app.companyId,
        ...data
    }, {
        meta: {
            
        },

    });
}


/**
 * @description 创建产品
 * @param {Object} data 请求参数
 */
export function addProduct(data) {
    return request.Post("/product/add", {
        ...data
    }, {
        meta: {
            
        },

    });
}
/**
 * @description 更新产品
 * @param {Object} data 请求参数
 */
export function updateProduct(data) {
    return request.Post("/product/update", {
        ...data
    }, {
        meta: {

        },

    });
}

/**
 * @description 更新产品授权单价
 * @param {Object} data 请求参数
 */
export function updateProductLicensePrice(data) {
    return request.Post("/product/updateLicensePrice", {
        ...data
    }, {
        meta: {

        },

    });
}




/**
 * @description 产品详情
 * @param {number | string} productId 产品id
 */
export function getProductDetail(productId) {
    console.log(productId, '谁')
    return request.Get("/product/get", {
        meta: {
            
        },
        params: {
            productId
        }
    });
}
/**
 * @description 查询所有可继承的产品列表
 * @param {string | number} categoryId 类目id
 * @param {string|number} companyId 从产品中取出企业id
 */
export function getExtendsProductList(categoryId, companyId) {
    const app = useAppStore()
    return request.Get("/product/inheritableProductList", {
        meta: {
            
        },
        params: {
            companyId,
            categoryId
        }
    });
}








/**
 * @description 查看产品可添加的 标准能力列表
 * @param {Object} params - 请求参数
 * @param {number|string} params.productId - 产品ID
 * @param {number|string} params.categoryId - 产品类目ID
 */
export function getStandardList(params = {}) {
    const app = useAppStore()
    return request.Get("/product/listStandardCapability", {
        meta: {
            
        },
        params: {
            ...params
        }
    });
}

/**
 * @description 自定义能力列表
 * @param {Object} params - 请求参数
 * @param {number|string} params.productId - 产品ID
 * @param {number|string} params.categoryId - 产品类目ID
 */
export function getCustomList(params = {}) {
    const app = useAppStore()
    return request.Get("/product/listCustomCapability", {
        meta: {
            
        },
        params: {
            companyId: app.companyId,
            ...params
        }
    });
}





/**
 * @description 用于开发产品的时候,第步查询标准能力列表 和自定义能力列表
 * @param {Object} params - 请求参数
 * @param {number|string} params.productId - 产品ID
 * @param {number|string} params.categoryId - 产品类目ID
 */
export function getAdvancedList(params = {}) {
    const app = useAppStore()
    return request.Get("/product/listAdvancedCapability", {
        meta: {
            
        },
        params: {
            ...params
        }
    });
}



/**
 * @description 用于 开发产品的时候 标准能力/自定义能力的下拉框
 * @param {string|nmubre} categoryId 分类Id
 * @param {string|number} companyId 企业Id
 */
export function getCombinationList(categoryId, companyId) {
    const app = useAppStore()
    return request.Get("/iot/combination/list", {
        meta: {
            
        },
        params: {
            companyId: companyId,
            categoryId,
        }
    });
}



/**
 * @description 用于产品开发最后一步提交
 * @param {Object} data 提交结果
 */
export function saveProductDevelop(data) {
    return request.Post("/product/dev", data, {
        meta: {
            
        }
    });
}


/**
 * @description 产品开发查询固件
 * @param {Object} data 提交结果
 */
export function getProductFirmwareList(data) {
    return request.Post("/firmware/list", { ...data, page: 1, pageSize: 10 }, {
        meta: {
            
        }
    });
}






/**
 * @description 用于 发布产品
 * @param {Object} data 提交结果
 */
export function productReleaseAPI(productId) {
    return request.Post("/product/release", { productId }, {
        meta: {
            notMessage: true, // 跳过全局错误弹窗，由 releaseProduct 统一处理（如"尚无已定版固件"需引导去管理固件）
        }
    });
}

/**
 * @description 开发完成
 * @param {String} productId 产品ID
 */
export function productDevCompleteAPI(productId) {
    return request.Post("/product/devComplete", { productId }, {
        meta: {

        },
    });
}

/**
 * 方案产品返回研发
 * @param {String} productId 产品ID
 */
export function productBackToDevelopmentAPI(productId) {
    return request.Post("/product/backToDevelopment", { productId }, {
        meta: {

        },
    });
}


/**
 * @description 用于删除产品
 * @param {Object} data 提交结果
 */
export function productDeleteAPI(productId) {
    return request.Delete("/product/delete", {}, {
        params: { productId },
        meta: {
            
        }
    });
}



/**
 * @description 用于复制产品
 * @param {Object} data 提交结果
 */
export function productCopyAPI(data) {
    return request.Post("/product/copy", data, {
        meta: {
            
        }
    });
}







/**
 * @description 获取产品列表不分页
 * @param {companyId} companyId 企业ID
 */
export function getProductListAPI(companyId) {
    const app = useAppStore();
    return request.Get("/product/getProductList", {
        params: {
            companyId: companyId ? companyId : app.companyId,
        },
        meta: {
            
        },
    });
}

/**
 * @description 获取引用产品来源企业列表
 */
export function getRefProductCompaniesAPI() {
  return request.Get("/product/refProductCompanies", {
    meta: {},
  });
}

/**
 * @description 获取授权产品列表不分页
 * @param {Object} data 请求参数
 */
export function getAuthProductListAPI(data) {
    const app = useAppStore();
    return request.Get("/product/getTransferProductsList", {
        params: {
            companyId: app.companyId,
        },
        meta: {
            
        },
    });
}
/**
 * @description 获取产品详情的统计信息
 * @param {String} productId 请求参数
 */
export function getProductCapabilityStatistics(productId) {
    return request.Get("/product/getProductCapabilityStatistics", {
        params: {
            productId: productId,
        },
        meta: {
            
        },
    });
}




/**
 * @description 查看待审核产品
 * @param {String} productId 请求参数
 */
export function getListProductAudits(data) {
    return request.Post("/product/listProductAudits", {
        ...data,
        endTime: getEndTimeStamp(data.endTime)
    }, {
        meta: {
            
        },
    });
}




/**
 * @description 查看待审核产品
 * @param {String} productId 请求参数
 */
export function getProductAudits(data) {
    return request.Post("/product/audit", data, {
        meta: {
            
        },
    });
}






/**
 * @description 保存产品开发某一项
 * @param {String} productId 请求参数
 */
export function saveProductDevelopConfigAPI(data) {
    return request.Post("/product/dev", data, {
        meta: {
            
        },
    });
}




/**
 * @description 获取产品开发某一项
 * @param {string|number} productId - 产品ID
 * @param {number} configType - 配置类型
 * @param {string|number} [companyId] - 企业ID（可选，默认取当前登录企业）
 * @param {Object} [options] - 额外请求配置（如 { cacheFor: 0 } 绕过 alova 对 GET 的 1 秒内存缓存）
 */
export function getProductDevelopConfigAPI(productId, configType, companyId, options = {}) {
    const app = useAppStore();
    return request.Get("/product/capabilities", {
        meta: {
            
        },
        ...options,
        params: {
            productId,
            companyId: companyId ? companyId : app.companyId,
            configType
        }
    });
}

/**
 * 获取产品可选算法能力（按算法查 algorithm_capability 关系表）
 * @param {Object} params
 * @param {number} params.AIIoTType - 算法类型ID
 * @param {string} params.productId - 产品ID
 * @param {number} [params.configType=6] - 配置类型
 * @param {string} [params.companyId] - 企业ID
 */
export function getProductAlgorithmCapabilitiesAPI(params) {
    return request.Get("/product/algorithm/capabilities", { params })
}






/**
 * @description 获取产品APP配置信息
 * @param {String} productId 请求参数
 */
export function getAppConfigInfo(productId) {
    return request.Get("/product/getAppPushConfig", {
        meta: {
            
        },
        params: {
            productId
        }
    });
}





/**
 * @description 获取产品APp配置信息
 * @param {String} productId 请求参数
 */
export function getProductAllAbility(data) {
    return request.Post("/product/listAllProductCapabilities", data, {
        meta: {
            
        },
    });
}




/**
 * @description 获取产品APp配置信息
 * @param {String} productId 请求参数
 */
export function saveProductAllAbility(data) {
    return request.Post("/product/saveProductAppSettingPath", data, {
        meta: {
            
        },

    });
}




/**
 * @description 获取产品APp配置信息
 * @param {String} productId 请求参数
 */
export function saveProductAppPushConfig(data) {
    return request.Post("/product/saveAppPushConfig", data, {
        meta: {
            
        },

    });
}



/**
 * @description 购买授权
 * @param {Object} data 产品ID
 */
export function productPurchaseLicense(data) {
    return request.Post("/product/purchaseLicense", data, {
        meta: {
            
        },
    });
}


/**
 * @description 查询算法自定义事件列表
 * @param {String} companyId 企业ID
 */
export function getAlgorithmCustEventList(companyId) {
    return request.Get("/iot/algorithm/getCustomEventList", {
        params: {
            companyId
        },
        meta: {
            
        },
    });
}
/**
 * @description 新增算法自定义事件
 * @param {Object} data 新增的信息
 */
export function addAlgorithmCustEvent(data) {
    return request.Post("/iot/algorithm/addCustomEvent", data, {
        meta: {
            
        },
    });
}
/**
 * @description 删除算法自定义事件
 * @param {Number} id 自定义算法的主键
 */
export function deleteAlgorithmCustEvent(id) {
    return request.Delete("/iot/combination/deleteCustomEvent", { id }, {
        meta: {
            
        },
    });
}
/**
 * @description 删除算法自定义事件
 * @param {Object} data 新增的信息
 */
export function updateAlgorithmCustEvent(data) {
    return request.Post("/iot/algorithm/updateCustomEvent", { data }, {
        meta: {
            
        },
    });
}




/**
 * @description 获取 App 配置
 * @param {string|number} productId
 */
export function getAppConfigAPI(productId) {
    return request.Get("/product/getAppConfig", {
        params: { productId },
        meta: {
            
        },
    });
}

/**
 * @description 保存 App 配置
 * @param {Object} data - 必须包含 productId
 */
export function saveAppConfigAPI(data) {
    return request.Post("/product/saveAppConfig", data, {
        meta: {
            
        },
    });
}



/* 算法相关接口配置  */
/**
 * @description 获取算法配置
 */
export function getAlgorithmList() {
    return request.Get("/iot/algorithm/getAlgorithmList", {
        meta: {
            
        },
    });
}
/* 算法相关接口配置  */
/**
 * @description 获取算法配置
 */
export function getAlgorithmPage(data) {
    return request.Post("/iot/algorithm/listAlgorithm", data, {
        meta: {
            
        },
    });
}


/**
 * @description 获取平台算法配置
 */
export function getAlgorithmEventList(AIIoTType) {
    return request.Get("/iot/algorithm/getAlgorithmEventList", {
        params: {
            AIIoTType
        },
        meta: {
            
        },
    });
}

/**
 * @description 获取自定义算法自定义配置
 */
export function getCustomEventList(companyId) {
    const app = useAppStore();
    return request.Get("/iot/algorithm/getCustomEventList", {
        params: {
            companyId: companyId ? companyId : app.companyId
        },
        meta: {
            
        },
    });
}


// 赠送授权记录列表
export function getGiftLicenseList(data) {
    return request.Post("/product/listLicenseGrants", data, {
        meta: {
            
        }
    });
}

// 赠送授权
export function giftLicense(data) {
    return request.Post("/product/grantLicense", data, {
        meta: {
            
        }
    });
}


// 获取自动赠送授权配置
export function getAutoGrantConfig() {
    return request.Get("/product/getGrantLicenseConfig", {
        meta: {
            
        }
    });
}

// 保存自动赠送授权配置
export function saveAutoGrantConfig(data) {
    return request.Post("/product/updateGrantLicenseConfig", data, {
        meta: {
            
        }
    });
}


/**
 * 获取产品设备使用区域配置
 */
export function getDeviceUseRegion(productId) {
    return request.Get("/product/deviceUseRegion", {
        params: { productId },
        meta: {  },
    });
}

/**
 * 设置产品设备使用区域配置
 */
export function setDeviceUseRegion(data) {
    return request.Post("/product/saveProductLimitArea", data, {
        meta: {  },
    });
}



/**
 * @description 获取产品下拉（支持产品种类/所属方案筛选）
 */
export function getProductOptions(params = {}) {
    const app = useAppStore();
    const companyId = params.companyId || app.companyId;
    // 后端 GetProductsReq.CompanyId 为必填；平台管理员未选择产品归属企业时不发起请求
    if (!companyId) {
        return Promise.resolve({ code: 0, data: [] });
    }
    return request.Get("/product/getProductList", {
        params: { ...params, companyId },
        meta: {},
    });
}

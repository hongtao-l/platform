
import { request } from "@/utils/request.js";

// 查询国家/地区列表
export function getRegionList(companyId) {
    return request.Get("/common/regionNode", {
        params: { companyId: (companyId === null || companyId === undefined || companyId === 0) ? "" : companyId },
        meta: {
            
        }
    });
}

/**
 * @description获取系统配置列表
 * @param {String} type 生产工单测试项-produce_order_test_item
 * */ 

export function downloadFile(fileUrl) {
    return request.Get("/common/download", {
        params: { fileUrl },
        meta: {
            
            requestType:"blob"
        }
    });
}



/**
 * @description 获取系统配置列表
 * @param {String} type 生产工单测试项-produce_order_test_item
 * */ 

export function getSystemConfigList(type) {
    return request.Get("/common/systemBusinessConfig/list", {
        params: { type },
        meta: {
            
        }
    });
}




/**
 * @description 查询企业
 * @param {String} companyId 企业ID
 * */ 

export function getCompanyInfo(companyId) {
    return request.Get("/company/detail", {
        params: { companyId },
        meta: {
          
        }
    });
}

// 
export function getRegionAreaList() {
    return request.Get("/common/country/list", {
        meta: {
            
        }
    });
}

// 获取分组地区树（联合国 M49：大区 → 次区域 → 国家，仅用于 OTA 区域三级联动）
export function getAreaGroupTree() {
    return request.Get("/common/country/areaGroupTree", {
        meta: {

        }
    });
}


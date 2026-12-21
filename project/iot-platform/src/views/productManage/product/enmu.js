import { getProductDetail, productDeleteAPI, productReleaseAPI, getProductDevelopConfigAPI } from "@/api/productManage/product.js"
import { message, Modal } from "antdv-next"
import { h } from 'vue'
import router from '@/router/index.js'

/* 产品状态 */
export const productStatus = {
    1: "开发中",
    3: "发布中",
    4: "已发布",
    5: "发布失败",
}


export const productTypes = {
    1: "4G常电",
    2: "4G低功耗",
    3: "WIFI常电",
    4: "WIFI低功耗",
}

/* 生态状态 */
export const ecoStatus = {
    1: "未加入",
    2: "加入中",
    3: "加入成功",
    4: "加入失败",
}




/**
 * @description 统一的发布产品（产品列表 / 产品开发页共用）
 * 1. 弹窗确认发布
 * 2. 调用发布接口（notMessage:true 关闭全局错误提示，由本函数统一处理）
 * 3. 后端返回"产品尚无已定版固件"时，弹出引导弹窗：管理固件(跳转 /firmware/version)/暂不处理
 * @param {string} id 产品ID
 * @param {Object} [options]
 * @param {Function} [options.onSuccess] 发布成功回调（产品开发页用于延时跳转对应产品列表）
 * */
export function releaseProduct(id, options = {}) {
    // 确认发布
    Modal.confirm({
        title: '发布产品',
        content: '确保产线基础测试通过，如出图、PTZ控制、喇叭等功能，可发布提交到平台审核，平台会以牵心Pro 公版App作为测试应用，验证设备功能完整性。可联系平台，协助你对设备再次测试。',
        okText: '确定',
        cancelText: '取消',
        async onOk() {
            try {
                const result = await productReleaseAPI(id)
                if (result.code === 0) {
                    message.success('提交成功')
                    options.onSuccess?.()
                    return
                }
                // 尚无已定版固件：引导去管理固件
                if (result.msg && result.msg.includes('已定版固件')) {
                    Modal.confirm({
                        title: '发布产品',
                        content: '产品尚无已定版固件，暂不支持发布产品！',
                        okText: '管理固件',
                        cancelText: '暂不处理',
                        async onOk() {
                            router.push(`/firmware/version?productId=${id}`)
                        },
                    })
                    return
                }
                message.warning(result.msg || result.message || '发布失败')
            } catch (error) {
                console.error(error)
                message.error('发布失败，请稍后重试')
            }
        },
    })
}


// 删除固件
export const handleDelete = (row) => new Promise((resolve) => {
    Modal.confirm({
        title: `确定要删除【${row.productName}】产品吗？`,
        content: h('div', { class: "flex flex-col" }, [
            h('span', null, '产品删除后，将无法恢复，数据也将被清空！'),
            h('span', { style: 'color: red' }, '我已确认上述风险，并承担删除后所有风险'),
        ]),
        okText: '确定',
        cancelText: '取消',
        okButtonProps: { danger: true },
        async onOk() {
            const result = await productDeleteAPI(row.productId);
            if (result.code === 0) {
                message.success("删除成功")
                resolve(true)
            } else {
                message.warning(result.msg)
                throw new Error(result.code)
            }
        },
        onCancel: () => resolve(false),
    })
})






export async function getNetTypeText(productId) {
    try {
        console.log("获取联网", productId)
        // 1. 获取产品详情
        const detailResult = await getProductDetail(productId);
        if (detailResult.code !== 0 || !detailResult.data) {
            return "-";
        }

        const product = detailResult.data;
        const categoryId = product.categoryId;

        // 2. 获取设备配置
        const configType = 1;
        const configResult = await getProductDevelopConfigAPI(
            productId,
            configType
        );

        if (configResult.code !== 0 || !configResult.data) {
            return "-";
        }

        // 3. 解析配置 JSON
        if (configResult.data.configJson && configResult.data.configJson.length > 10) {
            try {
                const parsed = JSON.parse(configResult.data.configJson);
                if (parsed.DeviceInfo) {
                    const supportNetAccessMode = parsed.DeviceInfo.SupportNetAccessMode || [];
                    const dualFrequencyAbility = parsed.DeviceInfo.DualFrequencyAbility || 0;

                    if (supportNetAccessMode.length === 0) {
                        return "-";
                    }

                    // 4. 映射联网方式
                    const accessModeMap = {
                        1: "有线",
                        2: "WIFI",
                        8: "移动网络"
                    };

                    const modeTexts = supportNetAccessMode
                        .map(mode => accessModeMap[mode])
                        .filter(Boolean);

                    // 如果是WIFI且支持5GHz，添加标识
                    if (supportNetAccessMode.includes(2) && dualFrequencyAbility === 1) {
                        const wifiIndex = modeTexts.indexOf("WIFI");
                        if (wifiIndex !== -1) {
                            modeTexts[wifiIndex] = "WIFI（支持5GHz）";
                        }
                    }

                    return modeTexts.length > 0 ? modeTexts.join("、") : "-";
                }
            } catch (e) {
                console.error('解析配置失败:', e);
            }
        }

        return "-";
    } catch (error) {
        console.error('获取联网方式失败:', error);
        return "-";
    }
}




const AlgorithmEnmu = {
    2000: {
        name: "运动侦测",
        description: "平台预制的运动侦测"
    },
    2001: {
        name: "人形侦测",
        description: "平台预制的人形侦测"
    },
    2002: {
        name: "PIR红外检测",
        description: "平台预制的PIR红外检测"
    },
    2003: {
        name: "周界算法",
        description: "平台预制的周界算法"
    },
    2007: {
        name: "车辆检测",
        description: "平台的车辆检测"
    },
    2008: {
        name: "宠物检测",
        description: "平台预制的宠物检测"
    },




}



const EventEnmu = {
    300027: {
        name: "移动侦测",
        description: "自定义事件的描述"
    },
    300026: {
        name: "人形侦测",
        description: "自定义事件的描述"
    },
    300033: {
        name: "区域闯入提醒",
        description: "自定义事件的描述"
    },
    300011: {
        name: "区域离开提醒",
        description: "自定义事件的描述"
    },
}



export function getEventNameById(code) {
    return EventEnmu[code] || "未知事件"
}

export function getAlgorithmById(code) {
    return AlgorithmEnmu[code] || "未知算法"
} 
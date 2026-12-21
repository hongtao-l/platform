import { syncLocalCatch, useAppStore } from '@/stores/app.js';
import { createAlova } from 'alova';
import VueHook from "alova/vue"
import { createServerTokenAuthentication } from "alova/client"
import adapterFetch from 'alova/fetch';
import { message, Modal } from 'antdv-next';
import { useRoute, useRouter } from 'vue-router';
import router from '@/router/index.js';
import { loginOut } from './index.js';
import { serializeQueryParams } from './queryParams.js';
import { useDebounceFn } from "@vueuse/core"

// const { onAuthRequired, onResponseRefreshToken } = createServerTokenAuthentication({
//     login: async (response, method) => {
//         try {
//             console.log(response, 'response')
//             const res = await response.clone().json()
//             const appStore = useAppStore();
//             if (res && res.code === 0) {
//                 appStore.token = res.data.token;
//                 await syncLocalCatch(true);
//                 console.log("登录成功")
//                 router.push("/")
//             }
//         } catch (error) {
//             console.log(error, '捕获到的登录错误')
//         }

//     },
//     assignToken: method => {

//     },
//     refreshTokenOnSuccess: {
//         async isExpired(response, method) {

//         },
//         async handler(response, method) {

//             throw new Error("登录信息失效,请重新登录")
//         }
//     }

// });
const showMessage = useDebounceFn((msg) => {
    message.error(msg)
}, 300)
const serverList = {
    Go: import.meta.env.VITE_APP_BASE_API,
    oldPlatform: import.meta.env.VITE_OLD_PLATFORM_API,
    oldManagePlatform: import.meta.env.VITE_OLD_MANAGE_PLATFORM_API,
}
export const debugServerList = {
}
export const request = createAlova({
    requestAdapter: adapterFetch(),
    statesHook: VueHook,

    cacheFor: { // 一秒内发起的get请求 如果参数域名都相同将自动合并
        GET: {
            mode: 'memory',
            expire: 1000
        }
    },
    timeout: 60000,
    baseURL: serverList.Go,
    beforeRequest: method => {
        const appStore = useAppStore();
        if (!method.meta) method.meta = { requestType: "json" };
        if (!method.meta.requestType) method.meta.requestType = "json";
        const params = method.config.params
        if (params) {
            Object.keys(params).forEach(key => {
                if (params[key] === null || params[key] === '') {
                    params[key] = undefined;
                }
            });
        }
        // 数组型参数需展开为重复 key（tradeSubType=2602&tradeSubType=2601），
        // alova 默认会逗号拼接成单值，go-zero 表单绑定会报 strconv.ParseUint invalid syntax
        method.config.params = serializeQueryParams(params);
        if (method.meta?.server) {
            if (serverList[method.meta?.server]) {
                method.baseURL = serverList[method.meta?.server]
            }
            if (debugServerList[method.meta?.server] && import.meta.env.MODE === "development") {
                method.baseURL = debugServerList[method.meta?.server]
            }
        }

        if (import.meta.env.MODE == "development" && method.config.headers.Authorization) {
            // 开发环境 不进行token的赋值
            return
        }
        if (appStore.requestToken && !method.config.headers.Authorization) method.config.headers.Authorization = appStore.requestToken;
    },
    responded: {
        async onSuccess(response, method) {
            const type = method.meta?.requestType;
            const notMessage = method.meta?.notMessage;
            if (response.status === 401) {
                bindLoginOut();
                throw new Error("登录信息失效，请稍后重试")

            }
            if (response.status !== 200) {
                showMessage("服务器错误,请稍后再试")
                throw new Error("服务器错误,请稍后再试")
            }
            if (type === "json") handleAcompanyNoMoney(response);


            //...原响应成功拦截器
            if (type in response && typeof response[type] === "function") {
                let result = await response[type]();
                const successCode = [200, 0];
                try {
                    // ⚠️ 必须用 includes 而非严格相等：后端 JSON 响应的 Content-Type 是
                    // `application/json; charset=utf-8`（go-zero httpx.JsonContentType），
                    // 严格 `=== "application/json"` 永不命中 ⇒ 导出接口报错时返回的 JSON 会被
                    // 当成二进制文件返回给调用方，页面会把它存成 .csv/.xlsx 并提示「导出成功」。
                    if (result instanceof Blob && result.type.toLowerCase().includes("application/json")) {
                        result = JSON.parse(await result.text())
                    }
                } catch (error) {
                    console.error("二进制文件解析为JSON失败", error)
                }

                if (result.toString() === "[object Object]" && !successCode.includes(result.code) && result.code !== 40101 && !notMessage) {
                    showMessage(result.msg || `请求数据失败,错误码:${result.code}`)
                }

                return result
            } else {
                return response;
            }
        },
        async onError(error, method) {
            let message = "请求失败,请稍后重试"
            if (error && error.message) {
                if (error.message.indexOf("Failed to fetch") !== -1) {
                    message = "请求服务器失败, 请稍后重试"
                }
                if (error.message.indexOf("timeout") !== -1) {
                    message = "请求服务器资源超时, 请稍后重试"
                }
            }
            console.log(message, 'message')
            if (message) {
                showMessage(message)
                throw new Error(message)
            }
        }
    }
});


const bindLoginOut = useDebounceFn(async () => {
    await loginOut()
}, 1000)




let companyNoMoneyDialogShowing = false;
async function handleAcompanyNoMoney(response) {
    const result = await response.clone().json();
    if (result.code === 40101) {
        const currentPath = router?.currentRoute?.value?.path;
        if (currentPath === '/cost/consumption/account') return;

        if (companyNoMoneyDialogShowing) return;
        companyNoMoneyDialogShowing = true;
        try {
            await Modal.confirm({
                title: '企业欠费通知',
                content: result.msg,
                okText: '前往充值',
                cancelButtonProps: { style: { display: 'none' } },
                closable: false,
                keyboard: false,
                mask: { closable: false },
                onOk: () => {
                    router.push({
                        path: '/cost/consumption/account'
                    })
                },
            });
        } finally {
            companyNoMoneyDialogShowing = false;
        }
    }
}
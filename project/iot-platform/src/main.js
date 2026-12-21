import "./assets/main.css"
import '@unocss/reset/normalize.css'
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import piniaPluginPersistedstate from 'pinia-plugin-persistedstate'
import App from './App.vue'
import router from './router'
import { syncLocalCatch } from './stores/app.js'
import 'virtual:uno.css'
import HmContainer from '@/layouts/hmContainer.vue'
import EditHeader from '@/components/editHeader/index.vue'
import registerDirective from './directive/index.js'
import { initVersionCheck } from './composables/useVersionCheck.js'
import { installInputTrim } from './utils/inputTrim.js'
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc";
import advancedFormat from  "dayjs/plugin/advancedFormat"
dayjs.extend(advancedFormat)
dayjs.extend(utc);
import { installMock } from '@/mock/index.js'
// Mock 开关：.env.development 中 VITE_USE_MOCK="true" 时拦截 fetch 返回本地假数据
installMock();
const app = createApp(App)
async function initApp() {
    // 版本号轮询比对（启动 + 每 30 分钟 + 回前台 + 路由切换，fetch no-store 与本地不一致则静默刷新）
    initVersionCheck();
    // 输入框前后空格默认清理（规范见 herness/00-SOP.md §二 第 10 条）
    installInputTrim();
    const pinia = createPinia()
    pinia.use(piniaPluginPersistedstate)
    app.use(pinia);
    app.component("hmContainer", HmContainer);
    app.component("editHeader", EditHeader);

    console.log("构建")
    try {
        await syncLocalCatch();
    } finally {
        app.use(router)
        registerDirective(app);
        app.mount('#root')
    }

}
initApp()


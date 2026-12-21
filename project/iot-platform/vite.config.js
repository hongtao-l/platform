import { fileURLToPath, URL } from 'node:url'
import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueJsx from '@vitejs/plugin-vue-jsx'
import AutoImport from 'unplugin-auto-import/vite'
import Components from 'unplugin-vue-components/vite'
import UnoCSS from 'unocss/vite'
// import { ElementPlusResolver } from 'unplugin-vue-components/resolvers'
import { AntdvNextResolver } from '@antdv-next/auto-import-resolver'

// 生成时间戳
const timestamp = new Date().getTime();

// 版本感知插件：每次构建在 dist 生成 version.json（含构建时间戳，天然递增）。
// 前端定期 fetch 比对版本号，不一致则静默刷新，避免 CI/CD 后旧页面请求旧资源 404 卡死。
function generateVersionJsonPlugin() {
  return {
    name: 'generate-version-json',
    apply: 'build',
    // generateBundle + emitFile 为 Rollup 标准 API（closeBundle 在部分构建器下不触发）
    generateBundle() {
      const version = {
        buildTime: timestamp,
        time: new Date(timestamp).toISOString(),
      }
      this.emitFile({
        type: 'asset',
        fileName: 'version.json',
        source: JSON.stringify(version, null, 2),
      })
      console.log(`[version-check] 已生成 version.json: buildTime=${timestamp}`)
    },
  }
}
// console.log(config, '我是配置', process.env)
// console.log(process.versions)
// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const config = loadEnv(mode, './');
  const outDir = config["VITE_BUILD_DIST_NAME"] || 'dist';
  return {
    base: '/',
    plugins: [
      vue(),
      vueJsx(),
      AutoImport({ // 自动导入Vue vueRouter相关API 和element-ui的API
        imports: [
          "vue",
          "vue-router",
        ],
      }),

      Components({ // antdv-next 按需自动导入（a- 前缀组件）
        dirs: [], // 不自动扫描 src/components（避免与手动 import 的 components/ 冲突）
        resolvers: [AntdvNextResolver()],
      }),

      UnoCSS(),

      generateVersionJsonPlugin(),

    ],
    server: {
      host: true,
      proxy: {
        "/oldPlatform": {
          target: "https://testims.smartcloudcon.com",
          rewrite: (path) =>  path.replace(/^\/oldPlatform/, '/prod-api')
        },
        "/local": {
          // 仅限于本地启动，本地启动的时候可以切换访问的接口
          target: "http://localhost:30233", // 本地
          // target: "https://new-ecosystem-platform-v2.smartcloudcon.com", // 测试环境
          changeOrigin: true,
          rewrite: (path) =>path.replace(/^\/local/, '/ecoplatformapi')
        }
      }
    },
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
        // ⚠️ 强制全项目使用同一份 dayjs（否则 DatePicker 面板月份名显示英文）。
        // pnpm 布局下同时存在 dayjs@1.11.21（应用侧）与 dayjs@1.11.23（antdv-next 内联给
        // @v-c/picker 用）——**两份实例的 locale 注册表互不相通**：App.vue 的
        // `dayjs.locale('zh-cn')` 只注册在应用侧那份；而面板「月份名」的取值链是
        // `locale.shortMonths → 回落到该组件那份 dayjs 的 monthsShort()`，而 @v-c/picker 的
        // zh_CN locale 里没有 shortMonths ⇒ 落到 antdv-next 那份（无 zh-cn）⇒ 输出 Jan/Feb。
        // 注意：仅 `resolve.dedupe` 对**预打包产物**不生效（实测 antdv-next.js 仍内联 1.11.23），
        // 必须用 alias 指向同一物理路径，dev 与 build 才会真正共用一个实例。
        dayjs: fileURLToPath(new URL('./node_modules/dayjs', import.meta.url)),
      },
      dedupe: ['dayjs'],
    },
    optimizeDeps: {
      // 把 dayjs 及其 locale/plugin 一并预打包，避免再分出副本。
      include: [
        'dayjs',
        'dayjs/locale/zh-cn',
        'dayjs/plugin/advancedFormat',
        'dayjs/plugin/utc',
      ],
    },
    build: {
      outDir,
      // rollupOptions: {
      //   output: {
      //     // 为 JS 文件添加时间戳
      //     entryFileNames: `assets/[name].${timestamp}.js`,
      //     chunkFileNames: `assets/[name].${timestamp}.js`,
      //     assetFileNames: (assetInfo) => {
      //       console.log(assetInfo,"??")
      //       return `assets/[name].${timestamp}.[ext]`
      //     }
      //   }
      // },
      // // 确保每次构建都生成新的时间戳
      // assetsInlineLimit: 4096,
      // // 清除输出目录
      // emptyOutDir: true
    }
  }
})

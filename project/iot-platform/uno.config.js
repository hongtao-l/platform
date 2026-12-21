import presetRemToPx from '@unocss/preset-rem-to-px'
import { defineConfig, presetMini, presetIcons } from 'unocss'
import antdIcon from "@iconify-json/ant-design";
import { presetAntd } from '@antdv-next/unocss'
const safelist = Object.keys(antdIcon.icons.icons).map(e => `i-${antdIcon.icons.prefix}-${e}`);
export default defineConfig({
  safelist,
  presets: [
    presetMini(),
    presetRemToPx({
      baseFontSize: 4
    }),
    presetIcons({
      warn: true,
      collections: {
        "ant-design": () => import('@iconify-json/ant-design/icons.json').then(i => i.default),
      },
    }),
    presetAntd({
      prefix: 'a',                  // class 前缀，默认 'a'
      allowPrefixedUtilities: true, // 保留 a-* 工具类，默认 true
      allowUnprefixed: true,        // 保留 bg-primary 这类旧裸类，默认 true
      antPrefix: 'ant',             // CSS 变量前缀，默认 'ant'
      tokenPrefix: 'ant',           // namespace 安全前缀，默认 'ant'，置空可关闭
    }),
  ]
})
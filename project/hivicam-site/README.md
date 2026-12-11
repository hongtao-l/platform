# 汇视爱 / Hivicam 官网

单页式官网，用于 APP 备案与对外展示。纯静态，无构建依赖。

## 目录

```
hivicam-site/
├── index.html              首页（中英双语，可切换）
├── assets/
│   ├── logo.svg            品牌 Logo
│   ├── style.css           首页样式
│   ├── legal.css           协议页样式
│   ├── app.js              双语切换 + 文案字典
│   └── scenes/             场景插画（home / shop / outdoor）
├── legal/
│   ├── privacy.html        隐私政策（中文）
│   ├── privacy-en.html     Privacy Policy（英文）
│   ├── terms.html          用户协议（中文）
│   └── terms-en.html       Terms of Service（英文）
└── tools/
    └── md2html.mjs         从 docs/agreements/hivicam 重新生成协议页
```

## 本地预览

```bash
cd project/hivicam-site
node tools/serve.mjs          # 默认 8080 端口
node tools/serve.mjs 9000     # 指定端口
```

零依赖，不需要 npm install。打开 http://localhost:8080 即可。

完整测试清单见 `TEST.md`。

## 替换 Logo

当前 `assets/logo.svg` 是按品牌图形重绘的版本（H + 屋子）。拿到官方矢量或高清 PNG 后直接替换该文件即可，导航、页脚、协议页与浏览器标签图标会同步更新。

## 替换场景图

首页「应用场景」三张卡片优先读取 JPG，缺失时回落到同名 SVG 插画：

```
assets/scenes/home.jpg     家庭
assets/scenes/shop.jpg     商铺
assets/scenes/outdoor.jpg  户外
```

尺寸 16:10（建议 1600×1000）。生成提示词见 `assets/scenes/PROMPTS.md`。

## 语言判定规则

首次访问时按以下优先级决定显示语言：

1. URL 参数 `?lang=zh` / `?lang=en`
2. 用户上次手动切换的选择（存于 localStorage）
3. 浏览器 / 系统语言：`zh-*` → 中文，`en-*` → 英文
4. 以上都不匹配时的兜底：**英文**（改 `assets/app.js` 里的 `FALLBACK_LANG` 可切成中文）

自动判定不会写入 localStorage，所以访客换了系统语言再访问会跟着变；只有手动点过右上角切换才会记住。

## 改文案

所有文案集中在 `assets/app.js` 的 `I18N` 对象里，`zh` 和 `en` 两份，改完刷新即可。

页面上的 `data-i18n="xxx"` 与字典里的键一一对应。

## 重新生成协议页

协议正文维护在 `docs/agreements/hivicam/`，改完后执行：

```bash
node tools/md2html.mjs
```

会重新生成 `legal/` 下的四个页面。

## 部署注意事项

| 项 | 说明 |
|---|---|
| HTTPS | 必须。Apple / Google 都不接受 http 的隐私政策链接 |
| 隐私政策 URL | `https://<域名>/legal/privacy.html` |
| 支持 URL | `https://<域名>/#support`，页面内有真实邮箱 |
| 备案 | 站点需在国内接入商完成 ICP 备案，页脚已放「粤ICP备18044354号」 |
| 静态托管 | 阿里云 OSS + CDN、腾讯云 COS、Vercel 均可；国内备案域名建议用国内云 |

## 当前口径

- 主体：深圳市汇云通讯科技有限公司 / Shenzhen Hui Yun Communication Technology Co., Ltd.
- 联系邮箱：support@smartcloudcon.com
- 页面**不展示**任何设备数、用户数等统计数字
- 不放置应用商店下载链接（仅用于备案，不做上架推广）

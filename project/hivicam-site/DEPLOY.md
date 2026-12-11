# 部署说明（给运维）

纯静态站点，无构建步骤、无后端依赖、无 Node 环境要求。

## 交付物

| 文件 | 说明 |
|---|---|
| `hivicam-site.zip` | 推荐。Windows / Linux 均可解压 |
| `hivicam-site.tar.gz` | Linux 环境下用 |

两个包内容完全一致，任选其一。

## 包内结构

```
index.html              首页（必须位于站点根目录）
assets/
  style.css             首页样式
  legal.css             协议页样式
  app.js                中英双语切换
  logo.svg              品牌标识
  scenes/*.jpg|svg      场景配图
legal/
  privacy.html          隐私政策（中文）
  privacy-en.html       Privacy Policy（英文）
  terms.html            用户协议（中文）
  terms-en.html         Terms of Service（英文）
```

## 部署方式

### 方式一：Nginx / Apache

解压到站点根目录，确保 `index.html` 位于根目录：

```bash
mkdir -p /var/www/hivicam
unzip hivicam-site.zip -d /var/www/hivicam
```

Nginx 最小配置：

```nginx
server {
    listen 443 ssl http2;
    server_name <备案域名>;

    root /var/www/hivicam;
    index index.html;

    charset utf-8;

    location / {
        try_files $uri $uri/ =404;
    }
}
```

> `index.html` 里的资源引用都是相对路径（`assets/...`、`legal/...`），**不要改变目录层级**，否则样式和图会 404。

### 方式二：对象存储 + CDN（阿里云 OSS / 腾讯云 COS）

1. 创建 Bucket
2. 将压缩包解压后**目录内的全部内容**（不是压缩包外层文件夹）上传到 Bucket 根目录
3. 开启静态网站托管，默认首页设为 `index.html`
4. 绑定已备案域名并开启 HTTPS

## 硬性要求

| 项 | 要求 |
|---|---|
| 协议 | **必须 HTTPS**，备案与后续审核都会校验 |
| 编码 | UTF-8（文件本身即 UTF-8，无需额外设置） |
| MIME | `.svg` 需为 `image/svg+xml`。现代 Nginx / OSS 默认正确，老版本需手动补 |
| 根目录 | `index.html` 必须在站点根，不能在子目录 |

## 上传后的验收清单

依次访问，全部应正常：

- [ ] `https://域名/` — 首页，深色首屏 + 三张场景图
- [ ] 点击右上角「EN」— 整页切换英文，**不白屏**
- [ ] `https://域名/legal/privacy.html` — 隐私政策
- [ ] `https://域名/legal/privacy-en.html`
- [ ] 页脚可见「粤ICP备18044354号」
- [ ] 手机打开首页，布局正常（无横向滚动）

## 常见问题

| 现象 | 原因 |
|---|---|
| 页面无样式 | `assets/` 未与 `index.html` 同级，或解压多套了一层目录 |
| 图片 404 | 同上，检查 `assets/scenes/` 是否存在 |
| 切英文白屏 | 通常是 CSS 未加载完成；确认 `style.css` 返回 200 |
| 备案被驳回 | ICP 号未在页面展示，或域名未完成备案 |

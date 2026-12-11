# 测试指引

## 0. 先起服务

```bash
cd project/hivicam-site
node tools/serve.mjs
```

打开 http://localhost:8080

> **不要直接双击 index.html**。用 `file://` 打开时浏览器会限制 localStorage，语言记忆和部分路径表现不准确。

---

## 1. 语言自动适配（重点）

自动判定只在**访客没有手动选过语言**时生效。所以：

> ⚠️ 一旦点过右上角的「EN / 中文」，选择会写进 localStorage，此后自动判定不再生效。
> 测试前必须先**清掉这个值**，否则会以为功能没生效。

### 清除方法（三选一）

| 方法 | 操作 |
|---|---|
| 无痕窗口 | `Ctrl + Shift + N`，最干净，关掉即清 |
| DevTools | F12 → Application → Local Storage → 删除 `hivicam-lang` |
| 换 URL 参数 | 直接加 `?lang=` 可绕过，见下 |

### 用例

| # | 操作 | 预期 |
|---|---|---|
| 1 | 无痕窗口打开 `http://localhost:8080/` | 按浏览器语言显示；中文系统 → 中文 |
| 2 | `http://localhost:8080/?lang=en` | 强制英文 |
| 3 | `http://localhost:8080/?lang=zh` | 强制中文 |
| 4 | 点「EN」→ 刷新 | 仍为英文（已记住） |
| 5 | 再点「中文」→ 刷新 | 仍为中文 |
| 6 | 清 localStorage → 刷新 | 回到按浏览器语言判定 |

### 想验证"跟随系统语言"

浏览器语言默认跟随操作系统。两种临时改法：

**Chrome / Edge**
设置 → 语言 → 把 English 移到列表顶部 → 重启浏览器 → 再访问

**Chrome DevTools 快速模拟（推荐）**
F12 → ⋮ → More tools → Sensors → 找不到语言项时改用无痕窗口

> 最简单可靠的验证方式：直接用 `?lang=en` / `?lang=zh`，判定链路的前两环（URL、手动选择）能覆盖 90% 的场景。

---

## 2. 页面与视觉

| # | 检查点 | 预期 |
|---|---|---|
| 1 | 首屏 | 深色背景，标题、副标题、两个按钮居中 |
| 2 | 三张场景图 | 家庭 / 商铺 / 户外，图片完整无拉伸变形 |
| 3 | 六个功能卡片 | 图标 + 标题 + 描述，悬浮有轻微上浮 |
| 4 | 页脚 | Logo、汇视爱、公司中英文全称、**粤ICP备18044354号** |
| 5 | Logo | 图形清晰，不是一块纯蓝色方块 |
| 6 | 切英文 | 页脚不再显示 ICP 号；品牌名变 Hivicam |

## 3. 响应式

F12 → 设备模式，依次看：

| 宽度 | 预期 |
|---|---|
| 375px（iPhone） | 卡片单列，按钮占满宽，无横向滚动 |
| 768px（平板） | 卡片两列 |
| 1440px（桌面） | 卡片三列 |

**关键**：任何宽度下都不能出现横向滚动条。

## 4. 链接与路径

| URL | 预期 |
|---|---|
| `/` | 首页 200 |
| `/legal/privacy.html` | 隐私政策可读 |
| `/legal/privacy-en.html` | 英文版可读 |
| `/legal/terms.html` | 用户协议可读 |
| `/不存在的路径` | 404 且可返回首页 |

> 页脚已经不展示协议链接，但文件必须能通过 URL 访问——APP 备案填表要用。

## 5. 上线后复测

| # | 检查点 |
|---|---|
| 1 | `https://域名/` 能打开，证书正常 |
| 2 | 手机 4G 网络打开速度正常 |
| 3 | 页脚备案号可见 |
| 4 | `https://域名/legal/privacy.html` 可访问（备案要填） |
| 5 | 切换中英文再刷新，选择被记住 |

---

## 快速自查命令

```bash
# 本地资源是否齐全（应输出「全部有效」）
node -e "const fs=require('fs'),p=require('path');const s=fs.readFileSync('index.html','utf8');let b=[];for(const m of s.matchAll(/src=\"([^\"#][^\"]*)\"|href=\"([^\"#][^\"]*)\"/g)){const u=m[1]||m[2];if(/^(https?:|mailto:)/.test(u))continue;if(!fs.existsSync(p.resolve(u)))b.push(u)}console.log(b.length?'缺失: '+b.join(', '):'全部有效')"

# 文案键是否都有翻译（应输出「缺失: 无」）
node -e "const fs=require('fs');const h=fs.readFileSync('index.html','utf8'),j=fs.readFileSync('assets/app.js','utf8');const k=[...new Set([...h.matchAll(/data-i18n=\"([^\"]+)\"/g)].map(m=>m[1]))];const m=k.filter(x=>!j.includes(\"'\"+x+\"'\"));console.log('缺失:',m.length?m.join(', '):'无')"
```

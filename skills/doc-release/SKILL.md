# 文档发布 — 同步大需求文档到外部仓库

> 大需求工作流收尾步骤（[5]），仅在**用户确认需求没有问题了并要求提交/同步文档**后执行。

## 1. 触发与提交范围

- **禁止自动执行**：4 阶段产出完成 ≠ 已完成；等待用户明确验收确认 + 提交指令。
- 用户**未指定**需求 → 默认提交**当前最新已完成的那个大需求**。
- 用户**指定**需求名（如「提交画面名称配置的文档」）→ 只提交该需求文档，不动其它需求。
- 只提交**命中端**的文档：APP 命中同步 APP；生态平台命中同步生态平台。
- **连需求文件夹一起提交**：目标仓库以 `{需求名}/` 文件夹为单位存放，整个文件夹 `git add` 提交。

## 2. 目标仓库 / 分支 / 路径

| 端 | 仓库地址 | 分支 | 本地路径 | 源目录（本仓库） | 目标目录（外部仓库） |
|---|---|---|---|---|---|
| APP | https://cnb.cool/grushome/app/project/VMS_Flutter_WikdEye | `master` | `d:/VMS_Flutter_WikdEye` | `docs/prd_full/APP/{需求名}/` | `产品设计/{需求名}/` |
| 生态平台 | https://cnb.cool/grushome/ecoservice/EcoSystemPlatform | `product-llt`（**以 `main` 最新为基线**） | `d:/Tool/EcoSystemPlatform` | `docs/prd_full/生态平台/{需求名}/` | `herness/01-产品设计/{业务模块}/{需求名}/` |

**生态平台业务模块目录**（按需求归属选择，勿一律放产品管理；用户指定优先）：
- 产品级配置 / 产品开发类 → `产品管理/`（如：画面名称配置）
- 帮助与反馈 FAQ 类 → `客服系统/`（如：帮助与反馈FAQ与问题快速查找）
- 其它按 `herness/01-产品设计/` 下现有模块目录（应用服务、设备业务、运营业务等）对应放置

- APP 源目录包含：`{需求名}01ReqAnalysis.md`、`{需求名}02UIDesign.md`、`{需求名}03PRD.md`、`{需求名}.html`（H5 设计稿）。
- 生态平台源目录包含：`{需求名}01ReqAnalysis.md`、`{需求名}02UIDesign.md`、`{需求名}03PRD.md`。

## 3. 执行步骤（防冲突：先拉最新覆盖本地 → 再放文件提交）

对每个命中端分别执行：

1. **检查本地仓库状态**：`git status --short`。
   - 若存在与本需求同步无关的本地改动，不要直接覆盖；改用临时克隆目录或工作树（或先与用户确认），避免丢失本地内容。
2. **拉取远端最新并覆盖本地工作区**：
   - APP：`git fetch origin master`，然后 `git checkout -f -B master origin/master`（用远端 `master` 最新覆盖本地 `master`）。
   - 生态平台：`git fetch origin main`，然后 `git checkout -f -B product-llt origin/main`（**用 `main` 最新覆盖本地 `product-llt`**，不要用 `product-llt` 旧远端内容）。
3. **复制需求文件夹**：将本仓库 `docs/prd_full/{端}/{需求名}/` 整个文件夹复制到目标目录下，得到 `{目标目录}/{需求名}/...`；目标已存在同名文件夹时以本仓库最新内容覆盖。
4. **核对并暂存**：`git add "{目标目录}/{需求名}"` → `git status --short` 确认只有该需求文件夹的改动。
5. **提交并推送**：
   - `git commit -m "docs: 同步{需求名}产品设计文档"`
   - APP：`git push origin master`
   - 生态平台：因 `product-llt` 按 `main` 重建、与远端旧 `product-llt` 历史分叉，`git push --force-with-lease origin product-llt`（仅覆盖工作分支 `product-llt`，不动 `main`）
6. **汇报**：说明每个仓库同步了哪个分支、目标路径、commit 号；未命中端不执行。

## 4. 注意

- 目标仓库中不得夹带工程代码/构建配置；只同步产品设计文档（01/02/03 + H5 设计稿）。
- 若推送遇到远端有新提交（non-fast-forward）：重新 fetch 后按上述顺序重新覆盖本地、重新复制文件、再提交，禁止 force push。
- 覆盖本地（`reset --hard` / `checkout -f`）仅在本同步流程内、用户明确同意的流程下执行；其它场景遵守「禁止未经确认的破坏性 git 操作」规范。

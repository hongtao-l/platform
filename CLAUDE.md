# Kiro Project — 全局开发规范

> 本文件每次会话自动加载，优先级高于 memory。

## 关键词触发

### 「大需求」— 完整工作流（APP × 生态平台）

当用户消息包含关键词 **「大需求」** 时，**必须**先读取工作流定义文件，严格按 4 阶段顺序执行，**每阶段完成后等待用户确认才能进入下一阶段**：

> 工作流定义：`workflow.md`
> 各角色详细技能文件：`skills/{角色名}/SKILL.md`
> 知识库索引：`knowledge/index.md`（APP 知识库分支 `oem/oksee/oksee2.5.0`；生态平台 `project/iot-platform` + `d:/Tool/EcoSystemPlatform`）
> 设计基线/组件库：`design-system/app/`、`design-system/platform/`

阶段顺序（不可跳过或合并）：
1. 需求AI分析师 → 读取 `skills/requirement-analyst/SKILL.md` → 等确认
2. UI/UE AI设计师 → 读取 `skills/ui-designer/SKILL.md` → 等确认
3. UI设计生成AI工程师 → 读取 `skills/ui-developer/SKILL.md` → 等确认
4. PRD生成AI工程师 → 读取 `skills/prd-generator/SKILL.md` → 完成

产出分两棵目录树（只有命中的端才产出）：
- APP：`docs/prd_full/APP/{需求名}/`（01ReqAnalysis / 02UIDesign / 03PRD / `{需求名}.html`）
- 生态平台：`docs/prd_full/生态平台/{需求名}/`（01ReqAnalysis / 02UIDesign / 03PRD）
- H5 交互设计稿直接放在对应需求文件夹下（不建 `design/` 子目录）

**文档语言红线**：
- 01ReqAnalysis / 02UIDesign / 03PRD 只写**上层业务与设计语言**（业务规则、页面、交互、状态、文案、闭环）
- **禁止**写入技术/代码内容：代码文件路径、类名/函数名/字段名、接口地址、数据库表、框架/组件类名、CSS 变量/类名、存储技术、框架特有控件等
- 代码/知识库只用于内部分析现状（理解现有能力与限制），结论转化为业务语言描述

**设计命名约定**：
- 我们做的是**基座通用功能设计**，APP 端设计稿/文档中的 APP 名称统一写 **Fanco**，不使用 OKsee 等具体 OEM 品牌名

**禁止行为**：
- 禁止一次性输出多个阶段的产物
- 禁止未经确认就进入下一阶段
- 禁止跳过任何阶段
- 禁止不读知识库/现有代码就直接下结论
- 禁止在业务文档中夹带技术/代码细节

### 「自动模式」

当用户消息包含 **「自动模式」** 时，按 `workflow.md` 全流程自动执行（4 阶段连续跑完，不逐阶段等确认），最后统一验收；遇到待确认问题按合理默认决策，并统一记入文档「待确认问题 / 假设」章节。
（可与「大需求：<需求名> 自动模式」一起使用）

### 大需求收尾 · 文档同步到外部仓库（用户确认后执行）

大需求 4 阶段完成后**不算结束**：必须等用户确认需求没有问题了并要求提交后，才按 `workflow.md`「文档同步到外部仓库」/ `skills/doc-release/SKILL.md` 执行：
- APP：`VMS_Flutter_WikdEye` 仓库 `master` 分支 `产品设计/{需求名}/` 文件夹（先拉取 master 最新覆盖本地 → 放入文件夹 → 提交推送）
- 生态平台：`EcoSystemPlatform` 仓库 `product-llt` 分支 `herness/01-产品设计/{业务模块}/{需求名}/` 文件夹（业务模块按需求归属选择，如产品管理 / 客服系统等，勿一律放产品管理；先拉取 `main` 最新覆盖本地 `product-llt` → 放入文件夹 → 提交 → `--force-with-lease` 推送 `product-llt`）
- 未指定需求时默认提交当前最新已完成的大需求；指定时只提交该需求；连文件夹一起提交；未命中端不同步；禁止自动提交。

### 小需求（无「大需求」关键词）

直接改代码，不走文档流程。

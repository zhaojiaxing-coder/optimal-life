# optimal-life · AGENTS.md

`optimal-life`（高品质生活）是一个本机桌面私人阅读杂志与个人内容采编系统。
本文件只保留 Agent 无法仅靠读代码推断的项目约定、精确命令、硬边界与实战避坑点；完整背景与设计细节按需查阅 [README.md](README.md)、[DEVELOPMENT.md](DEVELOPMENT.md)、[产品方向](docs/product.md)、[采编信源](docs/content-sourcing-research.md) 与 [架构演进](docs/architecture-refactor-plan.md)。

## 1. 技术栈锚点

- **运行时与包管理**：Node.js `>=22.23.4`（原生 `node:sqlite`，不引入 ORM）、`pnpm >=9.0.0`。
- **框架与语言**：Astro `7.5`（三套独立产物）、TypeScript `5.9`（`strict`、`noUncheckedIndexedAccess`、`noImplicitOverride`、`verbatimModuleSyntax`）、Zod `4`（`src/lib/schemas.ts`）、Playwright + Axe。

## 2. 常用命令与验证阶梯

### 代码验证（优先按快到全执行）

```bash
pnpm run verify:fast      # 日常快速闭环：边界检查 + Astro 同步 + 内容校验 + 单元快测 + 类型检查
pnpm run verify:changed   # 验证当前工作区改动，提交前可加 --dry-run 核对选中的测试
pnpm run verify           # 全量验证：三站构建 + Playwright E2E（覆盖视口回流与 Axe 无障碍）
```

高频单项检查：
- `pnpm run check:boundaries` · 校验跨层依赖边界（见第 3 节）
- `pnpm run typecheck` · `astro sync && astro check && tsc --noEmit`
- `pnpm run validate:content` · 校验静态样刊结构、署名、本地图片与关联作品
- `pnpm run test:unit` / `test:storage` / `test:daily` / `test:sources` / `test:sharing`

### 三站运行与私人阅读库运维

```bash
pnpm dev                                  # 静态样刊演示（http://127.0.0.1:4321）
pnpm run private                          # 构建并启动私人阅读站（http://127.0.0.1:4323）
pnpm run start:private                    # 仅启动已构建的 build/private/
pnpm library import <仓外目录>             # 导入成稿/期次/图片到私人库
pnpm library verify                       # 校验库结构、外键、FTS5 索引与媒体摘要
pnpm library reindex                      # 索引缺失时重建 FTS5
pnpm run sources                          # 采集新线索（加 --topic <方向> 或 --refresh）
pnpm run rank                             # AI 初审排序（--rules-only / --offline）
pnpm daily preview && pnpm daily list     # 预览当日拟选稿件与候选状态
pnpm shared build && pnpm shared preview  # 本机生成与预览公开精选（http://127.0.0.1:4324）
```

## 3. 三站分层架构与硬边界

- **目录职责**：
  - `src/`：共享前端组件、样式、Zod 契约与静态演示样刊（`src/content/`）。
  - `server/`：纯 Node 领域层（`storage/`、`sources/`、`editorial/`、`shared/`）。
  - `private/`：本机 Loopback SSR 私人阅读站，保持薄路由。
  - `shared/`：静态精选站。
  - `scripts/`：纯 CLI 运维入口与测试编排。
  - **仓外私人根目录**（默认 `~/Library/Application Support/Optimal Life`，可用 `OPTIMAL_LIFE_HOME` 覆盖）：存放 `reading.sqlite`、`study.sqlite`、`objects/`、`editorial/`、`ai.env`。
- **路径别名**：`tsconfig.json` 已配置 `@/*`（`src/*`）、`@server/*`（`server/*`）、`@private/*`（`private/*`）、`@scripts/*`（`scripts/*`）。跨层引用统一用别名，禁止新增多级 `../../`。
- **自动化隔离红线**（由 `scripts/check-boundaries.ts` 强制拦截）：
  - `src/` 禁止引入 `node:sqlite`、`server/` 或 `scripts/`。
  - `private/`、`shared/`、`server/` 禁止反向引入 `scripts/`。
  - `shared/` 引用 `server/` 只用 `import type` 或 `export type`，避免静态站加载服务端模块。
  - `private/static/` 浏览器脚本（以及任何前端客户端脚本）禁止在运行时引入后端或脚本代码。

## 4. 前期打磨期数据与旧版本策略

- 项目当前处于**前期打磨阶段**，仓外私人阅读库（默认 `~/Library/Application Support/Optimal Life`）中的前期实验数据、旧版本稿件（如 `v1.0`）、已废弃样刊/草稿与测试期次**不重要**。
- 重写、改版或清理内容时，**无需保留旧版对照，也无需备份**，直接删干净、覆盖或重建即可；不要为了兼容早期测试数据增加额外分支、兼容层或历史回看负担。
- 若未来进入正式长期积累阶段，由本人明确通知后再恢复版本冻结与备份要求。

## 5. 内容写作、导语（`deck`）与私人入库契约

- **导语（`deck`）标准**：文章标题下方楷体 `deck`（及首页、文章库卡片摘要）承担「核心洞见 / 金句 + 清晰概述」的作用（约 **40–90 字**）。必须独立可读、直白准确，不看正文也能抓住核心判断与收获；禁止打哑谜、故作含蓄、虚构故事预告或练习题腔。
- **正文深度与编译方式**：基于优质英文原文或开放教材成稿时，优先采用**忠实于原作深度的中文精编译/长文**，完整承接原作者的核心论点、概念框架、研究者与实验案例、原汁原味的金句、论证张力与失效边界；不要从长文中只抠一个概念另编几百字的虚构小寓言。
- **四项实审与出处区分**（详见 `docs/product.md`）：① 导语交代具体日常问题；② 对照原文讲清证据条件与结论边界；③ 交代现实替代选择与各自代价；④ 落到离屏可观察或可试行的线索。保留原作者、原题与可点击 `http(s)` 出处，明确区分原文内容、编辑旁注（使用 `<details class="sidenote" data-sidenote-id="...">` + `.sidenote-speaker` / `.sidenote-title` / `.sidenote-body`）与场景推演。
- **私人库入库与门限**：
  - 面向个人阅读的新稿统一写入仓外临时目录并通过 `pnpm library import <目录>` 入库，**不要改动 `src/content/` 固定样刊**，未经要求不覆盖 `editorial/editions/<期号>.json`。
  - 主文（`dailySlot: leadWork`）有效可见字数须在 **2,800–8,000 字**（副栏 `>= 2,000` 字）。`server/storage/daily.ts` 的 `effectiveVisibleChars()` 会剔除标题、标点与重复行并计入中文字符及英文单词字母，入库前务必用 `workFrontmatterSchema.parse` + `assessReading(effectiveVisibleChars(body), isLead)` 实测并写入精确 `readingMinutes`。
  - 本地图片须放在导入包的 `images/` 目录，且文件真实宽高必须与声明完全一致；`sources` 必须填完整核实日期（`verifiedAt`）和访问说明（`accessNote`）。
- **AI 初审与推理架构**：已移除本地 Python / Qwen 模型推理，改用「纯 TS 规则层（`ts-rules-v1`）+ 外部 OpenAI 兼容 API」；凭据仅存仓外 `ai.env`（权限 `600`），仅向外部发送公开候选元数据与抽样段落。

## 6. 高频避坑点与协作护栏

### 多轮实战避坑点

- **改代码 vs. 导文章的生效方式不同**：仅用 `pnpm library import` 导入新稿，运行中的 `:4323` 私人站刷新即见；若改动了 `private/`、`src/` 或 `server/` 代码，必须重新 `pnpm run build:private` 并重启 `start:private`（它运行的是 `build/private/` 编译产物，不会热加载源码）。
- **文章库不可见排查**：`/library/` 会隐藏首期样刊与 `editorial/editions/` 换下的旧稿，且只展示 `status: ready`、`publishedAt <= 当日` 并通过 `assessWork` 字数深度检查的作品。
- **样式与接口单点收口**：主题色常量统一在 `src/lib/theme-colors.ts` 与 `src/styles/tokens.css`；前后端请求/响应契约统一在 `src/lib/api-contracts.ts`，修改时须保留 `204 / 400 / 403 / 404 / 409 / 503` 与修订号并发防覆盖语义。
- **双远端仓库**：仓内同时配 `origin`（GitHub）与 `gitee`（Gitee），提交消息语言按实际推送远端决定。

### 边界清单（Always / Ask First / Never）

- **Always**：改动代码后按影响面运行 `verify:fast`、`verify:changed` 或 `verify`；导入稿件后运行 `pnpm library verify`；交付前跑 `git status` 确认未混入仓外或临时文件。
- **Ask First**：新增第三方依赖、变更 SQLite 表结构或迁移逻辑、覆写已发 `editorial/editions/` 编排、修改 `src/content/` 固定样刊、向远端执行 `git push`。
- **Never**：将 `ai.env`、仓外私人阅读/书房数据或 `.workbuddy/` 提交进 Git；向外部 API 发送私人阅读记录或偏好；为前期测试数据保留兼容代码；伪造 `readingMinutes` 绕过内容深度检查。

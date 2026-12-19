# 架构调整评估与演进方案（历史记录）

> 下文保留迁移前的分析与路径。当前入口请查阅[项目导航](../README.md)和[杂志模块指南](../apps/magazine/README.md)。

> 评估基线：`optimal-life`（`10abac1` + 2026-12-17 收口修复后工作区）
> 文档定位：面向高速迭代期的低风险结构演进蓝图，只整理目录边界与类型契约，不改变产品定位与三端隔离契约。

---

## 一、总体判断

当前项目的技术栈与运行时形态**整体合理，不需要推倒重来**：

1. **部署与数据边界契合场景**：本机 Loopback SSR（`127.0.0.1`）+ 仓外双 SQLite（`reading.sqlite` / `study.sqlite`）+ 三套独立 Astro 产物（静态演示站 `src/`、私人阅读站 `private/`、静态精选站 `shared/`），与个人桌面阅读工具的体量高度匹配。
2. **核心约束已闭环**：`src/lib/schemas.ts` 的 Zod Schema 贯穿内容校验、导入、存储、页面与 API；`tsconfig.json` 已开启 `strict`、`noUncheckedIndexedAccess`、`noImplicitOverride` 与 `verbatimModuleSyntax`；`scripts/verify.ts` 已实现 DAG 并行与增量验证（全量约 25s、快速循环约 6s）。
3. **结论**：**不建议**拆分 pnpm workspace / monorepo、不引入 ORM、不推翻现有的三套 Astro 独立构建配置；应聚焦于解决目前真实拖慢协作与模块定位的 **5 类结构债**。

### 复核结论与验收依据

建议分期实施。下文现状对应文首基线，耗时为历史参考。优先消除页面对 CLI 的依赖、统一请求类型，并让快速验证覆盖数据层。保留现有测试入口，减少目录迁移的影响。

- **隔离**。精选站的 `StoredWork` 只用于类型，构建时读取投影文件。检查样刊、精选静态输出和 `build/private/client/`，私人站的 SSR 服务端产物允许包含数据库代码。
- **失败路径**。沿用既有测试，覆盖跨标签旧修订号冲突（409）、保存失败后重试（503）、非法请求（400）、跨源拒绝（403）及目标缺失（404）。保留收藏、进度和分享成功时的 204，以及反馈成功时的修订号。
- **验证**。快速验证运行数据层断言和类型检查。全量验证运行三站构建及浏览器交互。另按单文件检查增量选择，避免配置文件触发全量而掩盖遗漏。用相对路径、别名和反向依赖的失败样例检验边界检查。
- **回退**。一并回退同阶段的路径映射、文件迁移、引用和验证配置，保留基线中已有的工作区与暂存区改动。仅还原 tsconfig 会使已迁移的导入失效。

---

## 二、现状架构与 5 大实测痛点

### 痛点 1：纯 Node 后端、静态前端、CLI 脚本三者边界混放

- `src/storage/*`（`database.ts`、`import.ts`、`read.ts`、`daily.ts`、`sharing.ts`、`archive.ts`）使用 `node:sqlite`、`node:fs` 等纯 Node 能力，却放在静态演示站的 `src/` 目录下，与浏览器组件 `src/components/*` 和页面 `src/pages/*` 并列。
- `scripts/` 既承担 CLI 入口（`scripts/daily.ts`、`scripts/library.ts`、`scripts/shared/index.ts`），又存放着被私人站页面直接 import 的核心领域逻辑：
  - `private/pages/shelf.ts` 直接导入 `scripts/sources/{reader,preferences,ranking,catalog}.ts`
  - `private/pages/works/[slug].astro` 直接导入 `scripts/sources/{preferences,feedback-view}.ts` 和 `scripts/editorial/review.ts`

### 痛点 2：跨 Astro Root 深层相对路径泛滥（40+ 处）

- 因仓库存在三个 Astro root（`.`、`./private`、`./shared`）且未配置 `tsconfig` `paths` alias，跨目录引用普遍表现为 `../../src/...` 或 `../../../scripts/...`：
  - `private/pages/works/[slug].astro` 同时出现 `../../edition`、`../../../src/components/ReadingView.astro`、`../../../scripts/sources/preferences`；
  - `shared/pages/works/[slug].astro` 出现 `../../content`、`../../../src/storage/read`。
- 移动任意文件都需要批量改写多级 `../`。

### 痛点 3：`library*` 家族 6 个文件命名语义重叠

目前仓库中存在 6 个名称高度相似但职责完全不同的文件：

| 现路径 | 实际职责 |
| :--- | :--- |
| `private/library.ts` | 只读/读写 SQLite 事务连接封装（`read()`、`study()`） |
| `private/library-index.ts` | 成稿列表查询（`listLibraryWorks`）、来源目录与书架索引读取（`loadSourceDirectory`、`readShelfIndex`） |
| `private/pages/library.astro` | `/library/` 文章库与专题原文目录页面 |
| `private/library.css` | `search`、`study`、`issues`、`Notice` 等页面共用的 `.library` 容器与表单样式 |
| `private/library-page.css` | 专供 `/library/` 页面的卡片网格、筛选栏与折叠组样式 |
| `scripts/library.ts` | 阅读库运维 CLI（`seed`、`import`、`verify`、`backup`、`restore` 等） |

### 痛点 4：前后端 API 契约未共享

- `/record` 的请求 Schema 内联在 `private/pages/record.ts`，而 `private/StudyTools.astro` 的前端 `<script>` 以裸对象拼装 `fetch('/record')`。
- `/share` 的请求 Schema 放在 `src/storage/sharing.ts`，`private/ShareTools.astro` 前端只依赖静态类型 `ReturnType<typeof describe>`，提交载荷与 409 错误处理靠字符串约定。
- `/shelf` 的请求 Schema 内联在 `private/pages/shelf.ts`，`private/static/feedback.js` 独立手写结构与响应字段。

### 痛点 5：测试双轨且部分纯逻辑仍压在 Playwright E2E 上

- `scripts/test-*.ts`（7 个原生 `node:assert` 脚本）与 `tests/*.spec.ts`（Playwright）分处两个目录。
- `tests/private-edition.spec.ts`、`tests/private-revision.spec.ts`、`tests/private-library.spec.ts` 在启停 Chromium 之前先各自内联测试 `resolveEdition()`、`resolveRevisedLead()`、`listLibraryWorks()`、`loadSourceDirectory()` 的纯 TS 逻辑，导致修改这些纯逻辑时必须等构建和 E2E 流程。

### 现状依赖拓扑（含倒挂箭头）

```mermaid
flowchart LR
  P["private/ (SSR 路由与页面)"] --> S_UI["src/components & layouts"]
  P --> S_ST["src/storage/* (Node SQLite)"]
  P --> SC_SRC["scripts/sources/* (混放的领域逻辑)"]
  P --> SC_ED["scripts/editorial/* (混放的领域逻辑)"]
  SH["shared/ (静态精选站)"] --> S_UI
  SH -.->|仅类型| S_ST
  DEMO["src/pages/* (静态演示站)"] --> S_UI
  DEMO --> S_LIB["src/lib/*"]
```

---

## 三、目标分层与目录蓝图

遵循**「领域层收口到 `server/`，共享契约与 UI 留在 `src/`，三个 Astro 入口保持薄路由，`scripts/` 回归纯 CLI」**的原则：

```text
optimal-life/
├── src/                        # 共享前端层 + 静态演示站（禁止引用 node:sqlite / fs 领域代码）
│   ├── components/             # 跨站复用的无状态 Astro 组件
│   ├── layouts/
│   ├── styles/
│   ├── lib/                    # 纯同构工具与共享契约（schemas.ts, content.ts, api-contracts.ts）
│   ├── content/                # 样刊静态内容集合
│   └── pages/                  # 静态演示站路由
├── server/                     # 纯 Node 领域与存储层（原 src/storage + scripts 内的业务逻辑）
│   ├── storage/                # database.ts, import.ts, read.ts, daily.ts, sharing.ts, archive.ts
│   ├── sources/                # catalog.ts, channels.ts, discovery.ts, ranking.ts, preferences.ts, reader.ts, ...
│   ├── editorial/              # review.ts
│   └── shared/                 # build.ts（精选站点静态生成逻辑）
├── private/                    # 本机私人 SSR 站（仅负责请求解析、调用 server/ 与渲染 src/components）
│   ├── db.ts                   # 原 private/library.ts
│   ├── catalog-query.ts        # 原 private/library-index.ts
│   ├── edition.ts
│   ├── revision.ts
│   ├── pages-common.css        # 原 private/library.css
│   ├── library-page.css
│   └── pages/
├── shared/                     # 静态公开精选站（只从 server/shared 或编译期投影数据渲染）
├── scripts/                    # 纯 CLI / 运维 / 验证入口（薄封装调用 server/，禁止被页面反向 import）
│   ├── daily.ts
│   ├── library.ts
│   ├── sources/                # index.ts 与 rank 命令入口
│   ├── shared/index.ts
│   └── verify.ts
└── tests/
    ├── unit/                   # 新增 Node 快测，原 scripts/test-*.ts 可保留
    ├── helpers/                # 共享 E2E 夹具（private-env.ts）
    └── *.spec.ts               # Playwright 浏览器验收
```

### 目标单向依赖规则

```mermaid
flowchart TD
  DEMO["src/pages/* (静态演示站)"] --> UI["src/components, layouts, styles"]
  DEMO --> LIB["src/lib/* (同构契约/Schemas)"]
  PRIV["private/* (私人 SSR)"] --> UI
  PRIV --> LIB
  PRIV --> SRV["server/* (Node 领域与 SQLite)"]
  SHARED["shared/* (精选静态站)"] --> UI
  SHARED --> LIB
  SHARED --> SRV
  CLI["scripts/* (薄 CLI 与运维)"] --> SRV
  CLI --> LIB
  SRV --> LIB
```

> **架构红线**：
> 1. `src/components/*`、`src/layouts/*`、`src/lib/*` **禁止**直接依赖 `server/*` 或 `node:sqlite`。
> 2. `private/*` 与 `shared/*` **禁止**反向依赖 `scripts/*`。
> 3. `src/pages/*`（静态演示站）**禁止**依赖 `server/*`。

---

## 四、分期实施路线（低风险渐进迁移）

### Phase 0：Path Alias 与语义重命名（预计 0.5 天，零行为变化）

**目标**：消除 `../../../` 相对路径与 `library*` 命名歧义，为后续搬迁铺路。

1. 在 `tsconfig.json` 配置 `paths`，将 `server/**/*` 纳入类型检查。
   - `@/*` → `src/*`
   - `@server/*` → `server/*`（随 Phase 1 启用，存储模块使用 `@server/storage/*`）
   - `@private/*` → `private/*`
   - `@scripts/*` → `scripts/*`
   - 以 `tsconfig.json` 为准，用 Astro 类型检查、三套构建、Playwright 和 tsx 实测路径解析。
2. 重命名 `private/` 下语义重叠文件：
   - `private/library.ts` → `private/db.ts`
   - `private/library-index.ts` → `private/catalog-query.ts`
   - `private/library.css` → `private/pages-common.css`
3. 同步更新 `scripts/verify.ts` 中的文件映射路径。
4. **验收与回滚**。执行 `pnpm run verify` 全量通过，回退范围见复核结论。

### Phase 1：剥离 `server/` 领域层与统一 API 契约（预计 1 天）

**目标**：彻底切断 `src/` 与 `node:sqlite` 的混放，消除 `private/` 对 `scripts/` 的反向依赖，消除前后端 API 手工校验漂移。

1. **搬迁后端领域代码到 `server/`**：
   - `src/storage/*` → `server/storage/*`
   - `scripts/sources/{catalog,channels,discovery,feedback-view,preferences,prioritize,ranking,reader,screen,service,sync}.ts` 及新增 `llm-client.ts` → `server/sources/`
   - `prioritize.ts` 现为 `pnpm run rank` 的可执行入口。保留薄 CLI 解析参数，迁入领域层的代码由显式调用触发。
   - `scripts/editorial/review.ts` → `server/editorial/review.ts`
   - `scripts/shared/build.ts` → `server/shared/build.ts`
   - `scripts/` 中保留薄 CLI 入口（`daily.ts`、`library.ts`、`sources/index.ts`、`shared/index.ts`、`start-private.ts`、`serve-dist.ts`、`validate-content.ts`、`verify.ts`）。
2. **统一 API 契约（`src/lib/api-contracts.ts`）**：
   - 将 `/record`（`RecordUpdateSchema`）、`/share`（`ShareDecisionSchema`）、`/shelf`（`ShelfVoteSchema` + 响应 `{ revision: number }`）的 Zod Schema 与 TypeScript DTO 类型集中在 `src/lib/api-contracts.ts`。
   - 服务端路由（`record.ts`、`share.ts`、`shelf.ts`）与客户端脚本（`StudyTools.astro`、`ShareTools.astro`、`private/static/feedback.js`）共享同一类型契约。保留静态脚本 `/feedback.js` 的加载方式，用类型检查实际覆盖其请求对象和响应读取。
   - **安全补充**：在 `private/pages/works/[slug].astro` 或相关测试中确认 `server/` 不被客户端 bundle 误引入（`astro build` 产物 `dist/` 不含任何 `server/` 代码）。
3. **同步更新 `scripts/verify.ts`**：将 `src/storage/*`、`scripts/sources/*`、`scripts/editorial/*` 规则指向 `server/*`。
4. **验收与回滚**。执行 `pnpm run verify` 和 `pnpm run test:sharing`，通过[精选端到端测试](../apps/magazine/tests/sharing.spec.ts)验证精选生成与撤回。`pnpm shared build` 会激活版本，单独运行时仅使用临时 `OPTIMAL_LIFE_HOME`。

### Phase 2：测试分层下沉与规则脚本化（按需演进，0.5 天）

**目标**：让 `verify:fast`（6 秒闭环）覆盖全部纯业务逻辑，E2E 专注真实浏览器交互与排版。

1. 将 `private-edition.spec.ts`、`private-revision.spec.ts`、`private-library.spec.ts` 中对 `resolveEdition()`、`resolveRevisedLead()`、`listLibraryWorks()`、`loadSourceDirectory()` 的数据层断言拆出到 `tests/unit/`（使用临时 SQLite 和文件夹具，以 `node:test` 或 `tsx` 直接执行），从 Playwright 测试中剥离重复的数据层断言，保留浏览器渲染与交互断言。
2. 视团队习惯，逐步将 `scripts/test-*.ts` 归并到 `tests/unit/`（保留 `package.json` 中的 `test:storage`、`test:sharing`、`test:sources`、`test:daily`、`test:schema` 脚本名作为别名，保证 [DEVELOPMENT.md](DEVELOPMENT.md) 文档契约不破坏）。
3. **新增自动化边界检查**。覆盖 `src/`、`private/`、`shared/` 和 `server/`。禁止这些目录依赖 `scripts/`，同时禁止 `src/` 引入 `server/` 或 `node:sqlite`。检查本身的耗时目标为 0.1 秒以内。

---

## 五、明确不做的事项（及重评条件）

| 暂不做项 | 当前原因 | 重评触发条件 |
| :--- | :--- | :--- |
| **拆分为 pnpm workspace / 多 package monorepo** | 单仓库单应用，`astro check` + `tsc` + `verify` 全量仅 25s，拆包只会增加跨包 build、版本发版与 config 维护成本 | 出现第二个独立仓库消费者，或独立部署后端微服务时 |
| **引入 ORM（Drizzle / Prisma）** | `node:sqlite` 原生同步 API + FTS5 触发器 + `PRAGMA user_version` 迁移已经非常精简且无异步事务陷阱，基线中两库在 database.ts 定义了 11 张普通表和 1 张 FTS5 虚拟表 | 迁移到 Postgres / 多节点并发写，或表数量超过 20 张且存在复杂动态查询拼接时 |
| **改为长驻 SQLite 单例连接池** | 本机单用户读取耗时可忽略，且短连接是文件级备份/还原与 `tests/private.spec.ts` 重命名数据库故障模拟契约的前提 | 出现并发高频写入或请求延迟剖析证明打开连接成为真实瓶颈时 |
| **本机导入图片生成多档 `srcset`** | 本机 `127.0.0.1` 渲染无带宽瓶颈，媒体路由已具备 `immutable` + `ETag`/`304`，改动会波及对象存储格式与共享核准清单 | 公开精选站部署到公网 CDN 且移动端流量或 LCP 实测成为瓶颈时 |

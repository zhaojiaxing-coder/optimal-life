# 桌面私人杂志 · 启动与验收说明

以下命令都在项目根目录执行。私人站从仓外读取内容，静态样刊只包含固定测试材料。

## 环境要求

- Node.js `>= 22.23.4`（本机验证版本：`v26.7.0`）
- pnpm `>= 9.0.0`（本机验证版本：`9.15.9`）
- 桌面 Chromium 或本机已安装的 Google Chrome（macOS 检测到 `/Applications/Google Chrome.app` 时 Playwright 会自动使用 `channel: 'chrome'`；其他环境可先运行 `pnpm exec playwright install chromium`）

## 私人阅读版

```bash
pnpm install --frozen-lockfile
pnpm library seed
pnpm run private
```

打开 [127.0.0.1:4323](http://127.0.0.1:4323/)。首次运行 `seed` 会建立两份 SQLite 数据库并导入固定样刊。已有数据时，相同版本和期次重复导入不改变记录。需要从第 1 期自行编排时，使用全新的目录并以 `pnpm library init` 代替 `seed`。已构建后可直接运行 `pnpm run start:private`。服务仅供本机使用，不要将私人服务或备份发布到公网。

macOS 默认目录为 `~/Library/Application Support/Optimal Life`，其他平台默认 `~/.local/share/Optimal Life`。可在同一终端用 `export OPTIMAL_LIFE_HOME="$HOME/Optimal-Life-Data"` 切换到另一个仓外目录，再运行初始化、导入和服务。目录变化后重启服务。目录缺失时不会回退到演示内容。数据库与对象目录各有用途。

| 路径 | 用途 |
| --- | --- |
| `reading.sqlite` | 原始 Markdown、校验后的元数据、正文 HTML、版本、期次、媒体引用和可重建的 FTS5 索引 |
| `objects/ab/cd/<sha256>` | 图片原件按字节摘要去重，原路径只用于对应版本的映射 |
| `study.sqlite` | 收藏和最近阅读位置，点击书房中的续读链接回到当时版本与段落 |
| `editorial/` | 独立的候选材料与编审记录，不自动进入阅读库、检索或书房。仅有效换刊编排随阅读库快照备份 |

### 采编与私人发刊

已初始化私人库后，阅读和采编可以分开执行。下列命令使用同一个 `OPTIMAL_LIFE_HOME`。发刊阶段不联网、不读取书房。单独执行 `pnpm daily` 默认预览。

```bash
pnpm daily preview    # 查看拟选作品和当前主文储备
pnpm daily publish    # 正式写入今天的私人期次，正在运行的私人站刷新即可
pnpm run read:today   # 也可一条命令构建私人站、尝试发刊、启动服务
```

发刊按本机日历日进行。只选当前版本为 `ready`、日期已到、指定了 `dailySlot` 且从未入选过任何期次的作品。正文按每分钟 400 有效字估算，目标平均约 10 分钟。主文需 2800–8000 字，副栏最低 2000 字。先按实际字数检查，再向上取整显示分钟。每栏优先取入库最早的合格长稿，整期至多用一篇不足 2800 字的稿件补空缺副栏。审核、自动选刊、私人换刊、首页主文修订和文章库共用检查。手动导入仍可存档，进入上述推荐入口时同样核对。已发期次按固定版本回看。摄影与外链按编辑标注的完整阅读时间核对。图片、索引或主文深度不足时换稿，缺副栏就略过。无合格主文不写期次，保留最近一期。首次缺稿会显示准备中和已有可读稿。若整个索引丢失，先运行 `pnpm library reindex`。一键启动遇到发刊错误时在终端给出原因，继续启动私人站读取已有期次。单独执行 `pnpm daily publish` 发生错误时返回非零退出码。

同日再次执行返回已发编排。修订稿不会重占新一期。错过的日期不补发。剩余主文少于三篇会提示补稿。没有安装定时任务，也不会在发刊时自动联网补稿。正式发刊会冻结期号和版本，首次尝试请先在独立目录用 `pnpm library seed` 建立试读库。

#### 由候选准备文字稿

1. 用 `pnpm sources` 联网采集，已有缓存时可直接运行 `pnpm daily list`。从列表复制候选摘要，下文以 `ID` 表示。仅有链接、最近检查失败或缺少许可依据的候选不能进入本流程。
2. 执行 `pnpm daily draft ID`。命令保留原文快照，打印仓外草稿路径。重复执行不会覆盖草稿。使用编辑器填写 JSON，`body` 是独立创作的中文 Markdown，换行用 `\n`。填写真实署名、标题、导语、问题、slug、版本和栏目。主文的 `intro` 用作卷首语，留空则用问题。栏目可以是 `leadWork`、`knowledgeWork`、`discoveryWork` 或 `artWork`。
3. 在 `claim` 写下稿件中需要复核的原句，在 `locator` 填能定位原意的一段连续原文，用 `note` 记录判断与限制。`unresolved` 保留未决项。仅普通稿可标 `risk: ordinary`。重要研究判断以及金融、股票、基金、风险管理、法律和健康主题另行核实，保留待审。现有入口只支持一条主要论点、一份来源和纯文字原创稿。多来源、图片和复杂稿件在完成独立审阅后走下方手动导入。
4. 执行 `pnpm daily review ID`，逐项对照稿件和原文上下文。程序检查字段、出处、原文定位、稿中原句与摘要；所有栏目使用同一份清洗结果统计正文，跳过标题、图注、重复行段、标点与空白。有配图、表格或视频的网页，采集时先提取正文内的媒体引用。草稿列出引用，纯文字签发会提示改走图文导入。请逐项核实出处和授权，在相关段落用 `figure.editorial-figure` 放置本地图片与图注。配套视频可使用 `<a class="editorial-video" href="https://www.youtube.com/watch?v=视频编号">原片名称</a>`，私人网页在读者点击后才请求播放器。旧缓存需重新采集才能发现媒体。**长度只作防短浅兜底，不声称语义可靠或内容已过关。** 无论人工审阅还是 AI 实审，都应依据 `docs/product.md` 逐项核实以下四点后再签发：
   - **导语准确交代具体问题**：`deck` 与 `intro` 应说清文章究竟回应什么日常问题或观察对象，不以空洞口号或预先替读者下结论替代问题本身。
   - **证据与边界**：对照原文上下文，说清材料或研究究竟比较了什么、实验/观察条件是什么、结论只覆盖到哪里，推测保留推测语气，不把有条件结论写成绝对规律。
   - **替代选择**：交代现实中有哪些可行的备选方案、各自需要付出的代价与适用条件，给读者自己权衡的余地。
   - **日常迁移推演**：联系读者离开网站后的具体日常处境，落到可观察、可核实或可试行的判断线索上，避免停留在抽象概念或以空泛提问收尾。
   该命令不会调用模型或自动签发核验结果；未达主文深度下限或实审未通过时，按提示补写扩充后重新 `review`，达到副栏要求后也可改设为副栏。
5. 确认通过后，用 `pnpm daily approve ID HASH owner` 入库，`HASH` 替换为上一步打印的完整核对摘要。由 AI 实际审阅时用 `machine` 代替 `owner`，二者分别记录。稿件或原文发生变化须重新核对。已入库版本禁止覆盖，修订要增加版本号。同一来源不重复生成另一篇作品。

`editorial/sources/` 保存采集结果，`observations/`、`drafts/`、`reviews/` 是其同级目录。审阅记录表示核对决定，实际入库以阅读库事务成功为准。失败后可以重试相同命令。发布日期已到的就绪作品可直接检索、收藏与续读，无需先发一期。未发作品无期号。采集内容、核对备注、未通过的草稿不进入阅读索引。请按需单独备份采编目录。

#### 私人阅读层换刊编排与回滚

已发期次在 `reading.sqlite` 中保持冻结；若需在不修改数据库与阅读进度的前提下为某一期换用新篇目，可在仓外目录放置可选的私人编排文件：`$OPTIMAL_LIFE_HOME/editorial/editions/<期号>.json`（仅接受常规文件，拒绝符号链接或路径逃逸，生效的换刊稿按作品排除在后续选稿之外，不影响静态演示站与共享精选）。

- **格式与校验**：结构与期次 JSON（`issueDataSchema`）一致，须与原期拥有相同的 `issueNumber`、`issueCode`、`plannedDate`、`issuedAt` 且 `status` 为 `issued`；`leadWork` 及可选副栏（`knowledgeWork`、`discoveryWork`、`artWork`）均须显式锁定已入库 `slug` 与 `version`，所有篇目互异、状态为 `ready` 且发布日期已到。文件缺失或任一项校验不通过时自动回退显示原刊。
- **浏览与回看**：生效后，私人首页、往期列表、单期页及文章页同刊导航/上下篇自动切换为新编排，且旧主文修订不会覆盖新版。访问 `/issues/<期号>/?original=1` 可随时回看冻结原刊并切回新版；原稿既有的 `?issue=<期号>` 链接与书房续读进度仍指向原稿与原版本。
- **回滚**：删除或移走 `$OPTIMAL_LIFE_HOME/editorial/editions/<期号>.json` 后刷新页面即可立即恢复原刊，无需操作数据库或重启服务。

### 共享精选

只有一个正式内容库。旧阅读库首次写入时自动升级到结构版本 2，原作品默认私人可见。只读旧库也可执行 `pnpm library init` 完成升级。书房仍单独保存在本机。

1. 在私人站打开文章，展开「共享设置」，核对版本号，选择「加入共享精选」。待确认稿不会进入精选。
2. 确认本版的正文、署名、出处、修订说明可以公开。逐张确认图片原件、许可和署名后，点击「确认共享」。正文插图需要包含替代文字、带许可说明和 HTTPS 来源链接的图注。正文内仅支持外部 HTTP(S) 链接、页内锚点和本篇登记的图片，私人站内链接须移除后换版。许可是否满足实际用途由本人判断。
3. 在项目目录运行下列命令。只在本机生成和预览，不上传文件。

```bash
pnpm shared list
pnpm shared build
pnpm shared preview
```

打开 [127.0.0.1:4324](http://127.0.0.1:4324/)。新版本默认私人，原共享版本保留到新版本另行核准且生成成功。生成失败保留先前有效版本。撤回当前共享版本会停用整批本机预览并清理对应构建目录，重新执行 `pnpm shared build` 后可看其他精选。已经部署到外站的文件、外部缓存和下载件需要另行处理。

`published` 表示已在本机生成。只可使用命令打印的 `shared/release-*/site/` 静态目录作为以后部署的输入。目录仅含核准作品页面、所用图片、静态资源和独立的 `search.json`。私人期次、关联推荐、其他修订记录和书房均不进入精选。恢复旧快照及导入迁出包后需要重新确认共享。运行 `pnpm test:sharing` 可单独验证版本切换、缺图、撤回和过期确认。

### 导入日刊

准备一个仓外目录，例如 `~/NextIssue/`。将已核实的稿件放入 `works/*.md`，已发期次放入 `issues/*.json`，图片放入 `images/`。参考[样稿](../apps/magazine/sites/demo/content/works)和[期次](../apps/magazine/sites/demo/content/issues/issue-01.json)。图片引用从 `/images/` 开始，封面、图版、正文 Markdown 图片及 HTML 的 img 均需有本地原件。文件名允许中英文、数字、下划线、连字符和点。导入只接受可信且已编辑的本机稿件，正文经过 HTML 过滤。

```bash
pnpm library import "$HOME/NextIssue"
pnpm library verify
```

手动导入的已审稿件也可在 YAML 头部指定 `dailySlot: leadWork` 等栏目，主文可另填 `dailyIntro`。不指定栏目则不参加按日编排。可只入库 ready 稿件，或只导入引用已有稿件的 issued 期次。每批同一 slug 只提供一个版本。首次出现的版本成为当前版，重复的旧版不会回退当前指针。修订或换图要增加版本号。最高已发期号显示在今日页，期号与计划日分别唯一。往期和续读锁定具体版本。文章库、检索、收藏与默认正文在已到发布日期的就绪稿中取最后导入的版本。预排新版不会提前替换当前可读版。检索索引覆盖历史版本，查询只返回当前可读版。旧库若缺少历史索引，运行 `pnpm library reindex` 重建。无主文、冲突、缺图或无效关联会阻止整批提交。失败可能留下尚未引用的媒体，服务不会提供这些对象。

### 校验、备份、恢复与迁出

```bash
pnpm library verify
pnpm library reindex
pnpm library backup "$HOME/Optimal-Life-Backup"
# 将下行的 SNAPSHOT 换成上一步打印的快照目录名
pnpm library restore "$HOME/Optimal-Life-Backup/snapshots/SNAPSHOT" "$HOME/Optimal-Life-Restored"
OPTIMAL_LIFE_HOME="$HOME/Optimal-Life-Restored" pnpm library verify
pnpm library export "$HOME/Optimal-Life-Export"
pnpm library export-study "$HOME/Optimal-Life-Study"
```

- `verify` 核对库结构、外键、索引条目、书房引用和媒体摘要。索引缺失时运行 `reindex`，从已保存的可读内容重建。
- 备份保存两库完整快照、增量媒体和备份时有效的私人换刊编排。恢复时校验编排摘要并对照冻结期次重新核验。保留整个备份根目录，其中 `objects/` 在多次快照间共享。每次会读取并校验全部媒体，已存在且相同的对象不会重写。示例为同机路径，长期备份请另存于独立设备。命令不会自动加密、上传或定时执行。采编目录中的原文、草稿和其他记录仍需单独备份。
- 恢复和导出要求目标目录尚不存在。恢复后切换 `OPTIMAL_LIFE_HOME` 试读、核对书房与历史期次，再决定是否长期使用该目录。
- `export` 生成按版本排列的 Markdown、对应图片和期次 JSON，可用 `import` 导入全新空库。为保证每一版原文可独立取用，导出包可能重复图片。`export-study` 单独生成私人的 `study.json`。完整恢复书房用数据库快照。上述两类导出包都不能作为公开精选直接部署。

## 静态演示与回归测试

```bash
# 1. 安装杂志依赖；跑全仓验证时也安装独立专栏依赖
pnpm install
pnpm --dir apps/ai-radar install

# 2. 启动本地开发服务器（默认 http://127.0.0.1:4321）
pnpm run dev

# 3. 校验 Markdown 内容结构、署名、本地图片与跨作品引用
pnpm run validate:content

# 4. 运行负向 Schema 校验断言
pnpm run test:schema

# 5. 类型检查（Astro Sync + Astro Check + TypeScript 严格模式）
pnpm run typecheck

# 6. 构建静态产物（构建前自动执行内容校验）
pnpm run build

# 7. 预览已构建的静态站点（http://127.0.0.1:4321）
pnpm run preview

# 8. 运行 Playwright 自动化验收（覆盖 A1–A5、1440×900/1024×768/320px 回流、200% 文本间距与 Axe 无障碍检查）
pnpm run test:e2e

# 9. 一键执行完整校验、构建与端到端验收
pnpm run verify
```

日常开发可用 `pnpm run verify:fast`（边界检查 + 同步 + 内容校验 + 全量单元快测 + 类型检查）或 `pnpm run verify:changed`（按变更路由增量验证）；也可单独运行 `pnpm run test:unit` 或 `pnpm run check:boundaries`。单独复测导入冲突、并发、回滚、损坏和恢复可运行 `pnpm run test:storage`。`pnpm run test:daily` 在临时库中验证稿件与原文变更、主文深度下限（含短稿、隐藏标签与标点/实体空白凑字、伪造阅读时长、重复灌水、历史短稿跳过、合格候补接替、旧期冻结、副栏和手动稿核验）、同日并发发刊、中断回滚、缺稿及缺图回退。完整验收为各组用例分配临时私人目录和独立端口（14323 至 14342 之间），并检查 4322 端口的演示站。私人站构建写入 `apps/magazine/build/private/`，静态样刊写入 `apps/magazine/dist/`。

## 编程学习独立应用

[apps/learning](../apps/learning/README.md) 是独立的静态本机学习应用，默认监听 [127.0.0.1:4326](http://127.0.0.1:4326/)，仅通过私人杂志顶栏「学习」链接连接，互不导入内部代码。`pnpm run private` **不会**启动该应用，需另开终端运行：

```bash
pnpm run learning            # 构建并启动 http://127.0.0.1:4326/
pnpm run dev:learning        # 开发模式
pnpm run start:learning      # 仅启动已构建的 apps/learning/dist/
pnpm run test:learning:unit  # 课程数据、安全解析与进度单测
pnpm run typecheck:learning  # Astro + TypeScript 检查
pnpm run test:learning:e2e   # 构建并运行 Playwright 验收（端口 14346）
```

复用仓库根目录已安装依赖，无需额外安装。只改 `apps/learning/` 时，`pnpm run verify:changed` 仅执行边界检查、学习应用构建、类型检查与单测/E2E。

## AI Radar 独立验证

专栏[配置和运行说明](../apps/ai-radar/README.md)与[八项验收场景](ai-radar.md#5-首版范围与验收)单独维护。只改专栏时，`pnpm run verify:changed` 选择跨包导入检查、专栏构建和测试，不启动杂志。快速验证执行专栏类型检查和离线测试。全仓验证还会构建专栏，并用浏览器检查收藏、往期和只读评估。专栏外的私人站入口只链接到默认本机端口，修改入口后按原流程重建私人站。

## 本期样刊路由（第 01 期 · 2026-12-16）

- 今日首页：`/`
- 主文（两项番茄研究对照 + 时间线 SVG 图 + 连续原位旁注 + 竖幅图）：`/works/tomato-chilling-comparison/`
- 纯文字散文（无图版式）：`/works/morning-route-two-streets/`
- 外链导读（保留原站入口与回退验证）：`/works/paris-movable-seating/`
- 纪实摄影（五幅横竖幅实景图版，先观画后展注）：`/works/paris-chairs-in-four-seasons/`

## 关键验收截图

执行 `pnpm run test:e2e` 后，会在 `apps/magazine/build/screenshots/` 下生成 12 张关键页面截图，覆盖日间纸色、夜读模式、1440×900 与 1024×768 视口、连续旁注展开、SVG 图表、无图散文、外链导读、摄影图版、私人检索、书房、分享确认和精选站检索。

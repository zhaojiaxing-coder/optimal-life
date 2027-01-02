# Optimal Life · 桌面阅读与学习书房

Optimal Life 把个人阅读分成三个入口。生活杂志按期编排长文，编程课程配有同页练习，AI Radar 则从技术动态中挑选值得验证的做法。三者可独立运行。

A personal reading workspace built with Astro and TypeScript. Preview a magazine issue, study programming with quizzes, or follow a curated AI engineering digest.

## 先翻一期样刊

从[第一期目录](apps/magazine/sites/demo/content/issues/issue-01.json)可以追到[公开样稿](apps/magazine/sites/demo/content/works/)。在本机查看完整排版，准备 Node.js 22.23.4 及以上版本和 pnpm 9 及以上版本，在仓库根目录运行以下命令。

```bash
pnpm install --frozen-lockfile
pnpm dev
```

打开[本机样刊](http://127.0.0.1:4321/)。静态演示读取仓内固定内容，不需要初始化私人数据库，也不会发布新一期。

| 想做什么 | 入口 |
| --- | --- |
| 建立个人阅读库、收藏或续读 | [杂志与书房](apps/magazine/README.md) · [初始化和备份](docs/DEVELOPMENT.md) |
| 练习 Python、Go 或 TypeScript | [编程学习](apps/learning/README.md) |
| 从原文查证一条 AI 技术动态 | [AI Radar](apps/ai-radar/README.md) · [选稿规则](apps/ai-radar/src/selection/policy.ts) |

## 快速找代码

| 我要做什么 | 从哪里开始 | 怎么验证 |
| --- | --- | --- |
| 改私人首页 | [首页](apps/magazine/sites/private/pages/index.astro)与[刊期视图](apps/magazine/src/reader/components/IssueView.astro) | `pnpm run verify:changed` |
| 调整正文和阅读时长 | [文章视图](apps/magazine/src/reader/components/ReadingView.astro)与[字数标准](apps/magazine/src/publishing/reading-length.ts) | `pnpm run test:daily` |
| 修改搜索 | [搜索与摘要定位](apps/magazine/src/search/search.ts) | `pnpm run test:storage` |
| 给日报加来源 | [订阅清单](apps/ai-radar/src/sources/subscriptions.ts) | `pnpm --dir apps/ai-radar test -- sources` |
| 改日报评分 | [选稿规则](apps/ai-radar/src/selection/policy.ts)与[计算顺序](apps/ai-radar/src/selection/score.ts) | `pnpm --dir apps/ai-radar test -- selection` |
| 改日报收藏 | [收藏与快照](apps/ai-radar/src/favorites/favorites.ts) | `pnpm --dir apps/ai-radar test -- editions` |
| 改 Agent 评估 | [只读评估](apps/ai-radar/src/evaluation)与[页面操作](apps/ai-radar/src/web/evaluation.js) | `pnpm run test:radar-browser` |
| 改学习课程与页面 | [课程数据](apps/learning/src/courses)与[统一渲染器](apps/learning/src/components/CourseRenderer.astro) | `pnpm run test:learning:unit` / `test:learning:e2e` |
| 改测试调度 | [任务选择](tools/verification-plan.ts)与[执行顺序](tools/run-tasks.ts) | `pnpm run verify:changed --dry-run` |

首次开发在仓库根目录运行 `pnpm install` 和 `pnpm --dir apps/ai-radar install`。平时用 `pnpm run verify:fast`，完整验收用 `pnpm run verify`。构建产物与浏览器记录都留在各应用内。

新增一个可独立运行的产品时，在 `apps/` 下新增目录，登记[导入边界](tools/check-boundaries.ts)与[验证任务](tools/verification-plan.ts)。已有产品的功能归入对应模块，测试放在该产品的 `tests/`。两边确有长期同步需求后再评估共享包。

## 项目初衷

十年后，希望自己看事情有更开阔的眼界，做判断有清晰的逻辑，遇到难题知道怎样着手。平常的一天，打开这里，能享受一篇好文章。

这是一个从个人长期使用出发的阅读与生活研究项目。希望通过好文章、影像、人物故事和亲身体验，潜移默化地拓宽眼界，培养独立思考和解决问题的能力。

每天精选一篇主文，配上可以随兴翻看的生活知识、见闻和作品。读到好奇的地方，可以追到原作、证据和相关专题。等到自己面临选择时，能想起读过的故事，知道还有哪些事实值得核实，哪些取舍要自己做。

**不要让引导思考变成替人思考。** 作品可以有鲜明的立场，读者也可以沿着自己的好奇心走向不同的结论。

首版先做自己在电脑浏览器里读的私人杂志。AI 从日常积累的稿件里编排每一期，重要结论经过额外核实。读者可以直接读，随时回到书房继续上次的阅读。手机端暂缓。

以后由本人逐篇选定并确认公开版本，供大家学习。私人期次、收藏和批注留在本机，第三方原作通过原出处阅读。仓库当前采用 [MIT 许可](LICENSE)。

**启动私人阅读版**。安装依赖后，首次试读用 `pnpm library seed` 在仓外建立样刊库，然后运行 `pnpm run private` 打开[本机私人日刊](http://127.0.0.1:4323/)。支持往期、中文检索、收藏和续读。运行 `pnpm daily preview` 预览当日选稿，`pnpm run read:today` 从已核实储备中编排当天一期并启动私人站。没有合格主文时继续读上一期。见[采编与发刊步骤](docs/DEVELOPMENT.md#采编与私人发刊)。私人阅读与共享精选共用一份内容库。文章默认仅自己可见，阅读页可按版本确认共享。[生成和预览精选](docs/DEVELOPMENT.md#共享精选)只在本机执行。

**编程学习**（`apps/learning/`）独立运行，不随 `pnpm run private` 启动。复用根目录依赖，在根目录执行 `pnpm run learning` 即可构建并打开[本机学习页](http://127.0.0.1:4326/)（或点击私人站顶栏的「学习」）。当前包含 Python、Go、TypeScript 三门课程与同页自测题库，共 117 道题，每题附参考答案和追问；详见[学习应用说明](apps/learning/README.md)。

**AI Radar 技术日报** 独立运行。首次使用按[专栏说明](apps/ai-radar/README.md)配置模型，运行 `pnpm --dir apps/ai-radar install` 和 `pnpm --dir apps/ai-radar run build`，之后用 `pnpm --dir apps/ai-radar start` 启动。点击私人站的「AI 日报」或直接打开[本机专栏](http://127.0.0.1:4325/)。单独使用专栏无需建立杂志库。

样刊文字由 AI 辅助编写，散文为虚构样稿。第三方照片沿用各自的 [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) 或 [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/) 许可，摄影者与原始链接见各作品图注。代码仓的 MIT 许可不覆盖这些照片。

- [产品方向与编辑取舍](docs/product.md) · 网站为什么存在，怎样选稿，给读者留下哪些自由
- [网站设计与技术调研](docs/design-research.md) · 参考网站、版面方案、中文长文、交互与验收
- [桌面网页与系统设计](docs/system-research.md) · 页面行为、异常恢复、分阶段验收、私人发刊、公开发布、检索、书房与技术取舍
- [全领域内容采编与信源评估](docs/content-sourcing-research.md) · 七大领域信源、开放协议与 API、版权边界、降噪核实与分阶段接入
- [长期存储评估](docs/storage-research.md) · 容量、索引、媒体去重与恢复策略
- [AI Radar 产品与验收](docs/ai-radar.md) · 多元信源、中文选稿、按需实践评估与独立应用边界

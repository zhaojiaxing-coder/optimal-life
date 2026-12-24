# 生活杂志

在仓库根目录运行命令。第一次使用或处理真实数据前，请看[开发说明](../../docs/DEVELOPMENT.md)。

| 要看的内容 | 入口 | 命令 |
| --- | --- | --- |
| 本机阅读和书房 | [私人站](sites/private/pages) | `pnpm run private` |
| 固定样刊 | [演示站](sites/demo/pages) | `pnpm dev` |
| 精选内容 | [精选站](sites/curated/pages) | `pnpm run test:sharing` 使用临时数据验证 |
| 文章查询 | [作品与期次](src/library/work-queries.ts) | `pnpm run test:unit` |
| 搜索 | [检索与索引](src/search/search.ts) | `pnpm run test:storage` |
| 发刊 | [编排](src/publishing/daily.ts)、[换刊](src/publishing/edition.ts)、[阅读时长](src/publishing/reading-length.ts) | `pnpm run test:daily` |
| 选题 | [抓取与排序](src/sources)、[编辑复核](src/editorial/review.ts) | `pnpm run test:sources` |

## 怎么读一次请求

打开[私人首页](sites/private/pages/index.astro)，先看它读取哪一期，再看数据怎样交给[刊期视图](src/reader/components/IssueView.astro)。改标题排版一般只需看视图和[对应样式](src/reader/styles/personal)。封面、外链和摄影图版统一在[文章媒体](src/reader/components/ArticleMedia.astro)。侧栏目录和同刊推荐在[文章侧栏](src/reader/components/ArticleSidebar.astro)。改目录跟随阅读进度的行为请看[滚动交互](src/reader/components/ReadingProgress.astro)。

`@/` 开头的导入指向 `src/reader/`。`@server/` 从 `src/` 开始找后端业务。`@private/`、`@curated/`、`@demo/` 分别指向对应站点，`@scripts/` 指向 `cli/`。`import type` 只在检查类型时生效。页面和命令入口共享业务函数，浏览器不能导入后端代码。

[命令入口](cli)负责解析参数。历史样刊放在 [sites/demo/content](sites/demo/content)，由[样刊加载器](sites/demo/content.ts)读取，私人文章通过导入命令进入仓外阅读库。构建输出在 `dist/` 与 `build/private/`，实际运行进程持有独立副本。精选站按核准清单生成到仓外，公开文件中不得包含私有阅读数据。

# 编程学习（apps/learning）

独立的本机静态学习应用，按语言维护课程数据并复用同一套 Astro 页面渲染器。与 `apps/magazine` 和 `apps/ai-radar` 互不导入内部代码；私人杂志仅通过顶栏链接跳转至默认本机地址 `http://127.0.0.1:4326/`。

## 网页学习

各语言默认从入门课开始，使用同一张小票讲解输出、变量、判断、循环、数据组织和函数。点击目录可以直接阅读某一节，例如 [Python 元组](http://127.0.0.1:4326/python/#basic-tuple)。没有指定章节时，页面打开第一节未完成的入门课。原有的项目阅读、面试题和资料仍在同页，进度分开统计。

从总览点击「直接读进阶」会定位到第一节未完成的进阶课。可以按目录选课、逐节翻页或浏览全部。例如 [Python 如何区分零值与缺省值](http://127.0.0.1:4326/python/#lesson-day-3)。每节从一个问题开始，标明示例能否独立运行。可以把代码复制到 IDE 试改，再展开答案或本节自测。勾选完成只更新进度，保留当前阅读位置。

点击配套视频后，页面才会连接[哔哩哔哩外链播放器](https://player.bilibili.com/)，宽屏并排显示，窄屏上下排列。打开视频后在入门课和进阶课翻页都会切换分集。文字、示例和本地字体无需访问视频站点。

## 目录结构

- `src/courses/types.ts` · 统一课程数据模型（`LearningCourse`）
- `src/courses/*-basics.ts` · 每门课的入门例题、执行结果、配套视频与变式练习
- `src/courses/videos.ts` · 视频分集与同页播放地址
- `src/courses/parser.ts` · 纯文本安全的代码块/行内代码分段器（不拼接原始 HTML）
- `src/courses/python.ts` · Python 核心语义、FastAPI 阅读与 45 道自测题库
- `src/courses/go.ts` · Go 语言核心、`net/http` 与 Gin 阅读及 36 道自测题库
- `src/courses/typescript.ts` · HTML/CSS 速览、JS 运行时、TypeScript 类型系统、Vue 3 / React 核心阅读（面向审阅 AI 代码）与 58 道自测题库
- `src/courses/index.ts` · 课程注册表（驱动顶栏、总览页与 `[course].astro` 静态路由）
- `src/lib/progress.ts` · 按 `storageKey` 隔离的本机 `localStorage` 进度读写工具
- `src/components/CourseRenderer.astro` 和 `src/lib/advanced.ts` · 进阶课、目录与题库。课程锚点和完成记录使用稳定的 `topic.id`，展示编号使用 `topic.code`。
- `src/components/CodeSample.astro`、`TraceTable.astro` 和 `QuestionPrompt.astro` · 共用代码、结果、执行过程和题目
- `src/components/BasicReader.astro`、`src/lib/chapters.ts` 和 `src/components/VideoPanel.astro` · 入门阅读、章节跳转与同页播放器
- `src/styles/` · 独立设计变量与响应式样式（日间纸色 + 夜间深底）
- `src/assets/jetbrains-mono/` · 随站点分发的 [JetBrains Mono Regular v2.304](https://github.com/JetBrains/JetBrainsMono/tree/v2.304/fonts/webfonts) 与 SIL OFL 1.1 许可证
- `bin/serve.ts` · 零依赖本机静态预览服务（仅允许回环地址 `127.0.0.1`、`localhost`、`::1`）

## 启动与端口

默认监听 `http://127.0.0.1:4326/`（可通过 `LEARNING_HOST` 和 `LEARNING_PORT` 覆盖，主机仅允许回环地址）。复用仓库根目录已安装的 Astro / TypeScript / Playwright，无需额外安装依赖。

```bash
# 在仓库根目录执行（pnpm run private 不会启动本应用）
pnpm run learning          # 构建并启动 http://127.0.0.1:4326/
pnpm run dev:learning      # 开发模式（热重载）
pnpm run start:learning    # 仅启动已构建的 apps/learning/dist/
```

也可以在应用目录运行 `pnpm --dir apps/learning run build`、`start`、`typecheck`、`test`、`test:e2e`。

## 验证

```bash
pnpm run test:learning:unit
pnpm run typecheck:learning
pnpm run test:learning:e2e
```

## 后续新增语言课程

1. 在 `src/courses/` 下新建 `<lang>.ts`，导出符合 `LearningCourse` 的数据对象，提供 `basics` 入门课和进阶模块，为每门课设置独立的 `slug` 与 `storageKey`。入门课的 `id` 参与网页锚点和本地进度，改标题或调整顺序时保持稳定。
2. 在 `src/courses/index.ts` 的 `COURSES` 数组中注册该课程。
3. 构建后会自动生成 `/<lang>/` 页面并出现在总览与顶栏导航中，无需复制页面或进度逻辑。

# 编程学习（apps/learning）

独立的本机静态学习应用，按语言维护课程数据并复用同一套 Astro 页面渲染器。与 `apps/magazine` 和 `apps/ai-radar` 互不导入内部代码；私人杂志仅通过顶栏链接跳转至默认本机地址 `http://127.0.0.1:4326/`。

## 目录结构

- `src/courses/types.ts` · 统一课程数据模型（`LearningCourse`）
- `src/courses/parser.ts` · 纯文本安全的代码块/行内代码分段器（不拼接原始 HTML）
- `src/courses/python.ts` · Python 核心语义、FastAPI 阅读与 45 道自测题库
- `src/courses/go.ts` · Go 语言核心、`net/http` 与 Gin 阅读及 36 道自测题库
- `src/courses/typescript.ts` · HTML/CSS 速览、JS 运行时、TypeScript 类型系统、Vue 3 / React 核心阅读（面向审阅 AI 代码）与 58 道自测题库
- `src/courses/index.ts` · 课程注册表（驱动顶栏、总览页与 `[course].astro` 静态路由）
- `src/lib/progress.ts` · 按 `storageKey` 隔离的本机 `localStorage` 进度读写工具
- `src/components/CourseRenderer.astro` · 可复用课程页面渲染器
- `src/styles/` · 独立设计变量与响应式样式（日间纸色 + 夜间深底，无外部依赖）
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

1. 在 `src/courses/` 下新建 `<lang>.ts`，导出符合 `LearningCourse` 的数据对象（为每门课设置独立的 `slug` 与 `storageKey`，例如 `ol:learn:<lang>:v1`）。
2. 在 `src/courses/index.ts` 的 `COURSES` 数组中注册该课程。
3. 构建后会自动生成 `/<lang>/` 页面并出现在总览与顶栏导航中，无需复制页面或进度逻辑。

# P0 桌面私人杂志 · 启动与验收说明

本文说明如何在本地启动、构建并复跑「高品质生活」桌面 P0 原型的自动化验收。

## 环境要求

- Node.js `>= 22.23.4`（本机验证版本：`v26.7.0`）
- pnpm `>= 9.0.0`（本机验证版本：`9.15.9`）
- 桌面 Chromium 或本机已安装的 Google Chrome（macOS 检测到 `/Applications/Google Chrome.app` 时 Playwright 会自动使用 `channel: 'chrome'`；其他环境可先运行 `pnpm exec playwright install chromium`）

## 常用命令

```bash
# 1. 安装依赖
pnpm install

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

## 本期样刊路由（第 01 期 · 2026-12-16）

- 今日首页：`/`
- 主文（两项番茄研究对照 + 时间线 SVG 图 + 连续原位旁注 + 竖幅图）：`/works/tomato-chilling-comparison/`
- 纯文字散文（无图版式）：`/works/morning-route-two-streets/`
- 外链导读（保留原站入口与回退验证）：`/works/paris-movable-seating/`
- 纪实摄影（五幅横竖幅实景图版，先观画后展注）：`/works/paris-chairs-in-four-seasons/`

## 关键验收截图

执行 `pnpm run test:e2e` 后，会在 `verification/screenshots/` 下生成 8 张关键页面截图，覆盖日间纸色、夜读模式、1440×900 与 1024×768 视口、连续旁注展开、SVG 图表、无图散文、外链导读和摄影图版。

# AI Radar · 程序员的个人 AI 技术日报

优先挑出可能改变编码、测试、调试和评审方式的实践。每期最多 8 条，可以没有更新。每条附原文、证据强度、适用条件和局限，方便决定跳过、观察或做一次小实验。

## 按功能找代码

从[日报生成](src/editions/generate-edition.ts)顺着读。先取[订阅](src/sources/subscriptions.ts)和[搜索结果](src/sources/active-search.ts)，然后[去重](src/selection/deduplicate.ts)、[评分](src/selection/score.ts)、[模型筛选](src/selection/curate.ts)，最后[保存本期](src/storage/edition-commit.ts)。改权重和条数先看[选稿规则](src/selection/policy.ts)。[收藏](src/favorites/favorites.ts)和[只读评估](src/evaluation)可单独维护。页面代码在 [src/web](src/web)。

单独验证评分用 `pnpm --dir apps/ai-radar test -- selection`。将最后一个参数替换成 `sources`、`editions`、`evaluation` 或 `pipeline` 可分别检查采集、日报与收藏、评估或离线全流程。在仓库根运行 `pnpm run test:radar-browser` 检查编译后的页面和交互。

日报、已见事件和运行记录依次写入。出现中断时保留 `pending-edition.json`，启动或再次生成前自动恢复，恢复只重放本地写入。不要在同一数据目录同时运行服务和生成命令。若恢复文件校验失败，先保留原始文件排查，避免用新日报覆盖未恢复的数据。

## 启动

使用 Node.js 22.23.4 或更高版本和 pnpm 9，在仓库根目录运行以下命令。独立包可以单独安装，无需启动杂志。

```bash
pnpm --dir apps/ai-radar install --frozen-lockfile
pnpm --dir apps/ai-radar run build
pnpm --dir apps/ai-radar start
```

打开 [本机日报](http://127.0.0.1:4325/)。默认只监听本机。启动时检查当天是否需要补生成，运行期间每 5 分钟检查一次本地日期。关掉进程即停止，不安装系统任务。全部失败时保留上期，运行中的服务会间隔至少 6 小时再自动尝试。若上次生成意外中断，页面会提示可手动重试，定时检查按上次开始时间计算重试间隔。当天已有一期或确认无更新时，可在页面手动重试。

## 模型与费用

未配置密钥时使用规则筛选，原文标题和摘要可能保留原语言。启用模型后，启动补生成、每日生成和手动重试可能产生 API 费用。已有兼容配置的 macOS 用户可在完成构建后用下面的命令启动。

```bash
AI_RADAR_AI_ENV="$HOME/Library/Application Support/Optimal Life/ai.env" pnpm --dir apps/ai-radar start
```

环境变量优先于配置文件。可用 `AI_RADAR_AI_ENV` 或 `--ai-env` 指定普通文件，否则只查找日报数据目录中的 `ai.env`。不读取符号链接。不要把密钥放入仓库。

| 设置 | 说明 |
| --- | --- |
| `OPTIMAL_LIFE_AI_API_KEY` 或 `DEEPSEEK_API_KEY` | 启用搜索规划和中文筛选 |
| `OPTIMAL_LIFE_AI_BASE_URL` 或 `DEEPSEEK_BASE_URL` | 默认 `https://api.deepseek.com/v1`，仅允许 HTTPS 或本机回环 HTTP |
| `OPTIMAL_LIFE_AI_MODEL` 或 `DEEPSEEK_MODEL` | 默认 `deepseek-flash`，按供应商实际支持的模型配置 |
| `OPTIMAL_LIFE_AI_EFFORT` | 可不填，按接口能力选用 `none`、`low`、`medium`、`high`、`max` |
| `AI_RADAR_HOST` 和 `AI_RADAR_PORT` | 默认 `127.0.0.1` 和 `4325`，变更端口后请直接打开新地址，杂志入口指向默认地址 |
| `AI_RADAR_DATA_DIR` 或 `--data-dir` | 使用仓外目录，与杂志数据目录不能互相包含。macOS 默认 `~/Library/Application Support/Optimal Life AI Radar`，Linux 默认 `$XDG_DATA_HOME/optimal-life-ai-radar` 或 `~/.local/share/optimal-life-ai-radar` |

## 信源与筛选

- [18 个中英文订阅](src/sources/subscriptions.ts)覆盖官方发布、工程师实践、研究和社区。另查 Hacker News 和 GitHub，寻找实践、复现及失败案例。单源请求超时 12 秒，短暂故障重试一次，页面单列缺失来源。
- 先合并转载和同一系列的小版本，再按相关性、证据和新变化排序。最多 24 个候选事件交给模型复筛，核对事实引用能否对应到候选来源。转载数量不能证明方法有效，引用匹配也无法保证结论正确，重要决策请打开原文核实。
- 搜索和筛选只处理公开资料。模型失败时回退到规则并显示提示。数据不足时保留最近一期的真实日期。当天重新生成只保留一期，收藏保存独立快照。
- 仅点击「让我的 Agent 评估」才调用本机 Codex CLI，可能消耗该账号的模型额度。只读评估使用空工作目录并禁用命令执行等工具，不读取项目基线。可选填 500 字以内的非敏感流程，随任务交给 Codex，并随评估记录保存在本机。未知信息要求明确标注。可单独复制同一任务给其他 Agent，不会自动执行实验。

## 开发与验证

```bash
pnpm --dir apps/ai-radar run typecheck
pnpm --dir apps/ai-radar run test
pnpm --dir apps/ai-radar run dev
```

测试使用临时数据目录和受控响应。开发服务会按正常配置生成日报。`--no-startup-generate` 仅跳过启动补生成，服务运行期间仍会定期检查。

如需单次测试公开信源，可在构建后执行以下命令。它会访问公网，跳过模型。请用独立目录，避免多个进程同时写同一份 JSON 数据。

```bash
pnpm --dir apps/ai-radar run generate -- --rules-only --data-dir "$(mktemp -d)"
```

// 产品规则集中在这里。改权重前固定候选和日期，对比入选顺序和证据等级。
export const selectionPolicy = {
  baseScore: 10,
  minimumTrialScore: 30,
  independentPublishers: 2,
  candidatesPerSlot: 3,
  maxPerChannel: 2,
  maxPerReleaseChannel: 1,
  maxPerRepository: 1,
  bonus: {
    official: 6,
    workflowPractice: 8,
    counterexample: 8,
    reproduction: 7,
    independentSources: 6,
    version: 4,
    newEvidence: 5,
  },
  penalty: { preview: 8, hype: 18, undated: 4 },
  freshness: {
    recentDays: 2, recentBonus: 8,
    lastWeekDays: 7, lastWeekBonus: 4,
    staleDays: 21, stalePenalty: 12,
  },
} as const;

export const AI_TECH_SIGNAL_RE =
  /\b(ai|llm|gpt|claude|codex|gemini|deepseek|qwen|copilot|cursor|cline|aider|mcp|rag|agent|agents|prompt|eval|evals|embedding|inference|fine-?tune|reasoning|transformer|sandbox|skill|skills)\b|人工智能|大模型|智能体|提示词|上下文|微调|推理|向量检索|代码助手/i;

export const CODING_WORKFLOW_KEYWORDS: Array<{ label: string; pattern: RegExp; weight: number }> = [
  { label: '需求澄清', pattern: /\b(spec|requirement|clarif|planning|plan mode)\b|需求|澄清|规划/i, weight: 8 },
  { label: '上下文管理', pattern: /\b(context|memory|compaction|rules|skill|skills|mcp|rag|index|ontology)\b|上下文|记忆|规则|按需加载|本体/i, weight: 12 },
  { label: '调试与定位', pattern: /\b(debug|trace|stack|root cause|diagnos|log)\b|调试|排错|定位|归因/i, weight: 10 },
  { label: '测试与验证', pattern: /\b(test|tdd|assertion|benchmark|eval|evals|verify|regression)\b|测试|断言|验证|评测|基准/i, weight: 12 },
  { label: '代码审查', pattern: /\b(review|diff|pr|lint|audit|static analysis|security|sandbox)\b|代码审查|审查|安全|沙箱/i, weight: 11 },
  { label: '长任务协作', pattern: /\b(long[- ]running|workflow|orchestrat|subagent|async|background|cli|ide|editor|coding agent)\b|长任务|协作|编排|工作流|编程|交付/i, weight: 10 },
];

export const CONCEPT_RE = /\b(mcp|rag|skill|skills|agentic|protocol|architecture|pattern|ontology)\b|概念|范式|协议|架构|本体/i;
export const HYPE_PENALTY_RE =
  /\b(funding|valuation|raises \$|series [abc]|stock price|ipo|billion valuation|celebrity)\b|融资|估值|股价|首富|发布会花絮/i;
export const PRERELEASE_RE = /\b(alpha|beta|rc\d*|nightly|canary|preview)\b/i;

export const MIN_SELECTION_SCORE = 18;
export const MAX_DAILY_ITEMS = 8;

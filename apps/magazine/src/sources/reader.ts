import type { Ranked } from './ranking';
import { needsReview, type Article } from './service';

import { controls, historyView, safe, type View } from './feedback-view';
import { active, labels } from './preferences';
import { SHELF_THEME_CSS, SURFACE_COLORS, THEME_PREPAINT_SCRIPT } from '@/lib/theme-colors';
import { parseConfiguredPort } from '@server/storage/database';

function personal(row: Ranked) {
  const amount = row.adjustment;
  return amount || row.deferred
    ? ` · 偏好 ${amount > 0 ? '+' : ''}${amount}（${safe(row.explanation)}${row.deferred ? '，暂不列入先读' : ''}）`
    : '';
}

export function question(article: Pick<Article, 'guide'>, review: Ranked['review']) {
  return review.verification || /[0-9%％]/.test(review.reason) || !/[?？]$/.test(review.reason)
    ? article.guide
    : review.reason;
}

function note(row?: Ranked) {
  if (!row) return '';
  const { review: r, score } = row;
  if (r.promotion) return '<small>初审发现推介倾向，暂不推荐</small>';
  const anchor =
    r.anchor && row.article.license
      ? ` · <a href="#p${safe(row.article.digest)}">跳到依据段落</a> “${safe(r.anchor)}…”`
      : ' · 请回原站核对';
  const label = r.source === 'rules' ? '规则初筛' : 'AI 初审';
  return `<details class="review"><summary>${label} · ${score} 分${personal(row)} · ${r.verification ? '需专项核实' : '待编审核对'}</summary>
    <p>${r.verification ? '专项核对时请回看原文中的适用条件、市场或人群、数据时间与例外。' : safe(question(row.article, r))}</p>
    ${r.verification ? '' : '<p><b>再想一步</b>　' + safe(r.limit) + '</p>'}
    <small>从 ${r.sampled} 个片段中选取 · 抽取文本第 ${r.paragraph} 段${anchor}<br>
    可迁移性 ${row.transfer}/4${row.transfer < r.transfer ? '（缺少可复用步骤或数值示例的组合线索，已下调）' : ''}　认知增量 ${r.insight}/4　论据 ${r.support}/4　${r.signals.length ? '原文线索有' + safe(r.signals.join('、')) : '未命中额外的例证线索'}</small></details>`;
}

function recommendations(rows: Ranked[]) {
  const picks = rows.filter((r) => r.pick);
  if (!picks.length)
    return '<section id="priority"><h2>值得先读</h2><p>暂无新的合适材料，仍可从目录回看。</p></section>';
  return `<section id="priority"><h2>值得先读</h2>
  <p>共初审了 ${rows.length} 篇（挑出 ${picks.length} 个不同方向）。分数只表示阅读优先级，重要判断仍需另核。</p>
  <details><summary>怎么选的</summary><p>可迁移性占 36 分，认知增量和论据各占 28 分，七个偏好方向另加 8 分。得分至少 60 分且论据至少 2 分才入选。初审过线后，按初审分加个人偏好调整值排序。每个方向最多一篇，同一站点最多两篇。展开文章下的初审记录，可以核对段落和局限。</p></details>
  <ol>${picks
    .map((row) => {
      const { article: a, review: r, score } = row;
      return `<li><small>${safe(a.topic)} · ${score} 分${personal(row)} · ${safe(a.publisher)} · ${a.body ? '可离线' : '原站阅读'}${r.verification ? ' · 需专项核实' : ''}</small>
    <br><a href="#a${safe(a.digest)}">${safe(question(row.article, r))}</a></li>`;
    })
    .join('')}</ol></section>`;
}

function entry(a: Article, row: Ranked | undefined, view: View, privateOrigin: string) {
  const record = view.history.get(a.digest);
  const vote = record && active(record, view.now) ? record.vote : null;
  const id = 'a' + safe(a.digest);
  const action = view.live
    ? a.stale
      ? vote
        ? controls(a.digest, record, view.now, id, true)
        : ''
      : controls(a.digest, record, view.now, id)
    : `<p><a href="${safe(privateOrigin)}/shelf#${id}" rel="noreferrer">${vote ? '已选「' + labels[vote] + '」 · 修改反馈' : '去私人书架反馈'}</a></p>`;

  const origin = new URL(a.url);
  if (origin.protocol !== 'https:') throw new Error('无效原作链接');
  const attribution = [
    a.discovery?.reason,
    a.publisher,
    a.author,
    a.language,
    a.published && /^\d{4}-\d{2}-\d{2}/.test(a.published) ? a.published.slice(0, 10) + ' 发表' : '',
    a.stale ? '最近核查失败，保留旧版' : needsReview(a.topic) ? '需专项核实' : '',
    a.fetchedAt.slice(0, 10) + ' 采集',
  ]
    .filter(Boolean)
    .join(' · ');
  const passage = row?.review.anchor && !row.review.promotion ? row.review.paragraph : 0;
  const body =
    a.body && a.license
      ? a.body
          .split(/\n\s*\n/)
          .map((p, i) =>
            i + 1 === passage ? `<mark id="p${safe(a.digest)}">${safe(p)}</mark>` : safe(p),
          )
          .join('\n\n')
      : '';
  const text =
    a.body && a.license
      ? `<details><summary>展开离线文本</summary>
  <small>${safe(a.license)} · ${safe(a.basis || a.url)}<br>私人学习用文本。保留原文语言，网页仅抽取主要文字，图表、格式和部分注释请回原站查看。</small>
  <div lang="${a.language === '中文' ? 'zh' : 'en'}">${body}${a.notice ? '\n\n' + safe(a.notice) : ''}</div></details>`
      : '';
  return `<article id="a${safe(a.digest)}"><small>${safe(attribution)}</small><h3><a href="${safe(a.url)}" rel="noreferrer">${safe(a.title)} ↗</a></h3>
  <p>${safe(a.guide)}</p>${note(row)}${text || '<small>点击标题到原站阅读</small>'}${action}</article>`;
}

export function reader(
  articles: Article[],
  topics: string[],
  latest: string[] = [],
  rows: Ranked[] = [],
  view: View = { history: new Map(), now: Date.now() },
) {
  const privateOrigin = `http://127.0.0.1:${parseConfiguredPort(process.env.PORT) ?? '4323'}`;
  const reviews = new Map(rows.map((row) => [row.article.digest, row]));
  const score = (a: Article) => reviews.get(a.digest)?.priority ?? -1;
  const rated = (a: Article) => {
    const e = view.history.get(a.digest);
    return e && active(e, view.now) ? 1 : 0;
  };
  const fresh = articles
    .filter((a) => !a.stale && !rated(a) && latest.includes(a.url))
    .sort((a, b) => latest.indexOf(a.url) - latest.indexOf(b.url));
  const picks = topics
    .flatMap((topic) => {
      const choice = fresh
        .filter((a) => a.topic === topic)
        .sort(
          (a, b) =>
            Number(b.language === '中文') - Number(a.language === '中文') ||
            Number(!!b.body) - Number(!!a.body),
        )[0];
      return choice ? [choice] : [];
    })
    .slice(0, 7);
  const highlights = rows.length
    ? recommendations(rows)
    : picks.length
      ? `<section><h2>最近先读什么</h2>
  <p>近期新增 ${fresh.length} 篇候选，按方向各选一问。点击问题查看原作和出处。</p>
  ${picks.map((a) => `<p><small>${safe(a.topic)}　·　${safe(a.discovery?.reason ?? a.publisher)}　·　${a.body ? '可离线' : '原站阅读'}</small><br><a href="#a${safe(a.digest)}">${safe(a.guide)}</a></p>`).join('')}</section>`
      : '';

  const sections = topics.map((topic, i) => {
    const subset = articles
      .filter((a) => a.topic === topic)
      .sort(
        (a, b) =>
          Number(!!a.stale) - Number(!!b.stale) ||
          rated(a) - rated(b) ||
          score(b) - score(a) ||
          Number(latest.includes(b.url)) - Number(latest.includes(a.url)) ||
          latest.indexOf(a.url) - latest.indexOf(b.url) ||
          Number(!!b.body) - Number(!!a.body),
      );
    return `<section id="s${i}"><a class="top" href="#list">返回目录 ↑</a><h2>${i + 1}　${safe(topic)}</h2>${subset.map((a) => entry(a, reviews.get(a.digest), view, privateOrigin)).join('') || '等待补稿'}</section>`;
  });
  const themeSync = view.live ? `<script>${THEME_PREPAINT_SCRIPT}</script>` : '';
  const p = SURFACE_COLORS.personal;
  const headerNav = view.live
    ? `<nav class="shelf-nav" aria-label="站点导航"><a href="/">今日</a><a href="/library/">文章库</a><a href="/tips/">生活手册</a><a href="/issues/">往期</a><a href="/search/">检索</a><a href="/study/">书房</a><a href="/shelf" aria-current="page">选题书架</a><a href="#list">按方向找文章</a></nav>`
    : `<p><a href="${safe(privateOrigin)}/shelf" rel="noreferrer">打开可反馈的私人书架</a> · 如未启动，请在项目内运行 <code>pnpm run private</code>。当前是离线快照。</p>`;
  return `<!doctype html><html lang="zh-Hans" data-theme="auto"><head><meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="referrer" content="no-referrer">
  <title>高品质生活 · 私人采编书架</title>
  ${themeSync}
  ${view.live ? '<link rel="stylesheet" href="/feedback.css"><script defer src="/feedback.js"></script>' : ''}
  <style>
  body{margin:auto;padding:5vh 5vw 15vh;max-width:49rem;color:${p.lightInk};background:${p.lightBg};font:18px/1.8 system-ui;overflow-wrap:anywhere}
  h1,h2,h3{font-family:Georgia,Songti SC,serif;line-height:1.4}h1{font-size:2.3rem}h2{margin:0}
  a,summary{color:var(--accent);text-underline-offset:4px}summary{cursor:pointer}small{color:${p.lightMuted}}
  .shelf-nav{display:flex;flex-wrap:wrap;gap:.5rem 1.25rem;margin:.75rem 0}
  .shelf-nav a[aria-current='page']{font-weight:650;text-decoration:underline 2px;text-underline-offset:.4em}
  #list{display:grid;grid-template-columns:repeat(auto-fit,minmax(218px,1fr));gap:.45rem}
  li{margin:1rem 0;padding-left:.3rem}ol{padding-left:1.5rem}.review{border-left:2px solid #9998;padding-left:1rem;margin:1rem 0}article:target{border-top:3px solid currentColor}article{scroll-margin-top:1.2rem}
  section{border-top:2px solid;margin-top:3rem;padding-top:1.5rem}
  article{border-bottom:1px solid ${p.lightRule};padding:1.4rem 0}h3,p{margin:.55rem 0}.top{float:right;font-size:.9rem}
  article details div{white-space:pre-wrap;max-width:67ch;font:20px/1.65 Georgia,serif;margin:2rem auto}
  mark{scroll-margin-top:15vh;background-color:#f5e4b4;color:#282417}mark:target{outline:2px solid #95701b}
  ${SHELF_THEME_CSS}
  html[data-theme='dark'] article{border-bottom-color:${p.darkRule}}
  @media(prefers-color-scheme:dark){html:not([data-theme='light']) article{border-bottom-color:${p.darkRule}}}
  </style></head><body><a class="skip-link" href="#main-content">跳至正文</a><header><small>高品质生活　／　私人采编</small><h1>选题书架</h1>
  <p>${articles.length} 篇候选　·　${articles.filter((a) => a.body).length} 篇有离线文本　·　${new Set(articles.map((a) => a.topic)).size} 个方向</p>
  ${headerNav}
  ${historyView(view, new Set(articles.map((a) => a.digest)))}
  <p>中文问题是编辑导读。点击原题可回出处，部分材料可就地展开。旧版教材适合学习概念，法规、费用和健康建议请另核适用地区及时间。内容尚未审定发刊。</p></header>
  <main id="main-content" tabindex="-1">${rows.length ? highlights : ''}<nav id="list" aria-label="专题方向目录">${topics.map((t, i) => `<a href="#s${i}">${String(i + 1).padStart(2, '0')}　${safe(t)}</a>`).join('')}</nav>${rows.length ? '' : highlights}${sections.join('')}</main></body></html>`;
}

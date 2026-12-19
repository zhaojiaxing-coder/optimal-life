import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { hash } from '@server/sources/service';
import { type DB, openStudy } from '@server/storage/database';
import { importFolder } from '@server/storage/import';
import { buildWorkMarkdown } from './fixtures';

export async function seedEditionFixture(
  temp: string,
  root: string,
  db: DB,
  today: string,
) {
  const studyDb = openStudy(root);
  const oldLeadSlug = 'orig-issue2-lead';
  const oldSideSlug = 'orig-issue2-side';
  const newLeadSlug = 'edition2-new-lead';
  const newKnowSlug = 'edition2-new-knowledge';
  const newDiscSlug = 'edition2-new-discovery';
  const newArtSlug = 'edition2-new-art';
  const futureSlug = 'edition2-future-work';
  const draftSlug = 'edition2-draft-work';

  const origDir = join(temp, 'orig-issue2');
  mkdirSync(join(origDir, 'works'), { recursive: true });
  mkdirSync(join(origDir, 'issues'), { recursive: true });
  mkdirSync(join(origDir, 'images'), { recursive: true });
  writeFileSync(
    join(origDir, 'images/orig-cover.jpg'),
    readFileSync('apps/magazine/sites/demo/public/images/tomato-vine-wood.jpg'),
  );

  const oldLeadTitle = '原刊第二期晦涩主文';
  const oldLeadDeck = '原刊导语：这篇旧主文表达过绕，读者反馈不易读懂。';
  const oldTheme = '原刊旧专题';
  const oldNote = '原刊旧卷首语：这是最初发刊时写入数据库的固定编记。';

  writeFileSync(
    join(origDir, 'works/old-lead.md'),
    buildWorkMarkdown({
      slug: oldLeadSlug,
      version: '1.0',
      title: oldLeadTitle,
      deck: oldLeadDeck,
      author: '原刊作者甲',
      topic: oldTheme,
      publishedAt: today,
      readingMinutes: 4,
      cover: { src: '/images/orig-cover.jpg' },
      body: '原刊主文初版正文第一段，用于验证冻结原刊、旧链接与续读进度。\n\n## 原刊章节\n\n原刊章节正文，确保旧进度锚点始终有效。',
    }),
  );
  writeFileSync(
    join(origDir, 'works/old-side.md'),
    buildWorkMarkdown({
      slug: oldSideSlug,
      version: '1.0',
      title: '原刊第二期旧副栏',
      deck: '原刊旧副栏导语。',
      author: '原刊作者乙',
      topic: '原刊副栏专题',
      publishedAt: today,
      readingMinutes: 3,
      body: '原刊旧副栏正文内容，用于验证原刊回看模式下的期次上下篇切换、侧栏同刊链接与返回原刊目录的行为保持一致。',
    }),
  );
  const origIssue2 = {
    issueNumber: 2,
    issueCode: '第 02 期',
    plannedDate: today,
    issuedAt: today,
    status: 'issued' as const,
    themeTitle: oldTheme,
    editorialNote: oldNote,
    leadWork: { slug: oldLeadSlug, version: '1.0', sectionLabel: '本期主文' },
    knowledgeWork: { slug: oldSideSlug, version: '1.0', sectionLabel: '生活' },
  };
  writeFileSync(join(origDir, 'issues/2.json'), JSON.stringify(origIssue2));
  await importFolder(db, root, origDir);

  const oldRevDir = join(temp, 'old-lead-v2');
  mkdirSync(join(oldRevDir, 'works'), { recursive: true });
  const oldRevTitle = '原刊旧主文修订二版';
  const oldRevIntro = '旧主文修订导语：绝不应盖过换刊后的新版卷首语。';
  writeFileSync(
    join(oldRevDir, 'works/old-lead-v2.md'),
    buildWorkMarkdown({
      slug: oldLeadSlug,
      version: '2.0',
      title: oldRevTitle,
      deck: '原刊旧主文修订导语。',
      author: '原刊作者甲',
      topic: oldTheme,
      publishedAt: today,
      readingMinutes: 5,
      dailyIntro: oldRevIntro,
      body: '原刊旧主文的修订二版正文内容，用于在换刊生效时确认不会盖过新版编排与新版卷首语，并在撤回换刊后正常恢复修订版展示。',
    }),
  );
  await importFolder(db, root, oldRevDir);

  const oldV1Row = db
    .prepare('SELECT headings FROM versions WHERE slug=? AND version=?')
    .get(oldLeadSlug, '1.0') as { headings: string };
  const oldV1Anchor = (JSON.parse(oldV1Row.headings) as Array<{ slug: string }>)[0]!.slug;
  studyDb
    .prepare('INSERT INTO progress(slug,version,anchor,updated) VALUES(?,?,?,?)')
    .run(oldLeadSlug, '1.0', oldV1Anchor, 200);
  studyDb.close();

  const newWorksDir = join(temp, 'new-works');
  mkdirSync(join(newWorksDir, 'works'), { recursive: true });
  const newWorks = [
    {
      slug: newLeadSlug,
      version: '1.0',
      title: '新版主文：把家常判断写清',
      subtitle: '四篇纯文字换刊测试主文',
      deck: '新版主文导语：用具体日常例子替代抽象术语，从头到尾顺畅读完。',
      author: '新版作者一',
      topic: '日常观察',
      readingMinutes: 6,
      body: '新版主文第一段，不含封面图，用于检验纯文字主文排版与文章页导航。\n\n## 第一节\n\n展开具体案例与比较边界。',
    },
    {
      slug: newKnowSlug,
      version: '1.0',
      title: '新版生活：厨房台面的三步整理',
      deck: '新版生活导语：把常用器具缩减到顺手的距离内。',
      author: '新版作者二',
      topic: '家居实践',
      readingMinutes: 4,
      body: '新版生活栏目正文，用于验证副栏双列纯文字对齐与上下篇切换。\n\n## 顺手原则\n\n减少拿取步骤比增加收纳盒更有效。',
    },
    {
      slug: newDiscSlug,
      version: '1.0',
      title: '新版见闻：社区旧书摊的傍晚',
      deck: '新版见闻导语：记录街角流动书摊如何维系熟客往来。',
      author: '新版作者三',
      topic: '城市见闻',
      readingMinutes: 5,
      body: '新版见闻栏目正文，无封面图，验证 discoveryWork 纯文字卡片与相邻卡片保持一致风格。\n\n## 摊位节奏\n\n傍晚六点后翻书的人最多。',
    },
    {
      slug: newArtSlug,
      version: '1.0',
      title: '新版欣赏：一段雨夜短散文',
      subtitle: '无图文字欣赏栏',
      deck: '新版欣赏导语：不配图片也能占满通栏，保留舒展的留白与阅读节奏。',
      author: '新版作者四',
      topic: '文字欣赏',
      readingMinutes: 3,
      body: '新版欣赏栏目正文，无封面且无图版，验证 artWork 纯文字通栏不会留下空白右半栏。\n\n## 听雨\n\n窗外檐水滴落的声音把夜晚分成了均匀的节拍。',
    },
  ];
  for (const w of newWorks) {
    writeFileSync(
      join(newWorksDir, `works/${w.slug}.md`),
      buildWorkMarkdown({ ...w, publishedAt: today }),
    );
  }
  writeFileSync(
    join(newWorksDir, `works/${futureSlug}.md`),
    buildWorkMarkdown({
      slug: futureSlug,
      version: '1.0',
      title: '未到期预排新稿',
      deck: '尚未到发布日期。',
      author: '未来作者',
      topic: '测试专题',
      publishedAt: '2099-01-01',
      readingMinutes: 4,
      body: '未到期测试稿正文内容，其发布日期设定在未来，用于验证换刊校验不会放行尚未到期的预排稿件进入当期编排。',
    }),
  );
  writeFileSync(
    join(newWorksDir, `works/${draftSlug}.md`),
    buildWorkMarkdown({
      slug: draftSlug,
      version: '1.0',
      title: '非就绪草稿测试',
      deck: '状态将被改为 draft。',
      author: '草稿作者',
      topic: '测试专题',
      publishedAt: today,
      readingMinutes: 4,
      body: '草稿测试正文内容，入库后将在测试数据库中改为 draft 状态，用于验证换刊校验会拒绝非 ready 状态的作品。',
    }),
  );
  await importFolder(db, root, newWorksDir);

  const draftRow = db
    .prepare('SELECT id, data FROM versions WHERE slug=? AND version=?')
    .get(draftSlug, '1.0') as { id: number; data: string };
  const draftMeta = JSON.parse(String(draftRow.data));
  draftMeta.status = 'draft';
  db.prepare('UPDATE versions SET data=? WHERE id=?').run(JSON.stringify(draftMeta), draftRow.id);

  const newTheme = '新版日常清晰读本';
  const newNote = '新版卷首语：本期刊物已整期换为四篇清晰易读的纯文字新作。';
  const validOverride = {
    issueNumber: 2,
    issueCode: '第 02 期',
    plannedDate: today,
    issuedAt: today,
    status: 'issued' as const,
    themeTitle: newTheme,
    editorialNote: newNote,
    leadWork: { slug: newLeadSlug, version: '1.0', sectionLabel: '本期主文' },
    knowledgeWork: { slug: newKnowSlug, version: '1.0', sectionLabel: '生活' },
    discoveryWork: { slug: newDiscSlug, version: '1.0', sectionLabel: '见闻' },
    artWork: { slug: newArtSlug, version: '1.0', sectionLabel: '欣赏' },
  };

  const editionsDir = join(root, 'editorial', 'editions');
  const editionFile = join(editionsDir, '2.json');

  return {
    oldLeadSlug,
    oldSideSlug,
    newLeadSlug,
    newKnowSlug,
    newDiscSlug,
    newArtSlug,
    futureSlug,
    draftSlug,
    oldLeadTitle,
    oldTheme,
    oldNote,
    oldRevTitle,
    oldRevIntro,
    oldV1Anchor,
    newWorks,
    newTheme,
    newNote,
    validOverride,
    editionsDir,
    editionFile,
  };
}

export async function seedRevisionIssue2(
  temp: string,
  root: string,
  db: DB,
  today: string,
) {
  const leadSlug = 'field-notes-revision-demo';
  const sideSlugA = 'morning-route-two-streets';
  const sideSlugB = 'paris-movable-seating';
  const unrelatedSlug = 'unrelated-reserve-draft';

  const issue2Dir = join(temp, 'issue2');
  mkdirSync(join(issue2Dir, 'works'), { recursive: true });
  mkdirSync(join(issue2Dir, 'issues'), { recursive: true });
  mkdirSync(join(issue2Dir, 'images'), { recursive: true });
  writeFileSync(
    join(issue2Dir, 'images/v1-cover.jpg'),
    readFileSync('apps/magazine/sites/demo/public/images/tomato-vine-wood.jpg'),
  );

  const oldTitle = '街角短稿初版标题';
  const oldDeck = '初版错误导语：这里记录了未核实的时间与数字。';
  const oldNote = '旧卷首语：初版事实有误的编记说明。';
  const oldAuthor = '初版作者甲';

  writeFileSync(
    join(issue2Dir, 'works/lead-v1.md'),
    buildWorkMarkdown({
      slug: leadSlug,
      version: '1.0',
      title: oldTitle,
      deck: oldDeck,
      author: oldAuthor,
      topic: '城市观察',
      publishedAt: today,
      readingMinutes: 2,
      padChars: 0,
      cover: {
        src: '/images/v1-cover.jpg',
        width: 1024,
        height: 768,
        alt: '初版横幅封面',
      },
      body: `初版第一段正文，长度较短且尚未展开核对，用于记录当时发刊的原始版本状态。\n\n## 初版小节\n\n初版小节正文，用于验证旧阅读进度回跳以及历史归档回看链接行为是否保持不变。`,
    }),
  );

  writeFileSync(
    join(issue2Dir, 'works/unrelated.md'),
    buildWorkMarkdown({
      slug: unrelatedSlug,
      version: '1.0',
      title: '无关储备稿件标题',
      deck: '这篇储备稿件尚未发刊，不应出现在今日首页。',
      author: '储备作者',
      topic: '储备专题',
      publishedAt: today,
      readingMinutes: 6,
      dailySlot: 'leadWork',
      body: '这是一篇独立储备稿件的正文内容，用于确认首页不会把无关或未发布稿件带入今日首页展示区域，也不应影响现有主文修订版逻辑。',
    }),
  );

  const issue2 = {
    issueNumber: 2,
    issueCode: '第 02 期',
    plannedDate: today,
    issuedAt: today,
    status: 'issued' as const,
    themeTitle: '城市观察',
    editorialNote: oldNote,
    leadWork: { slug: leadSlug, version: '1.0', sectionLabel: '本期主文' },
    knowledgeWork: { slug: sideSlugA, version: '1.0', sectionLabel: '生活' },
    discoveryWork: { slug: sideSlugB, version: '1.0', sectionLabel: '见闻' },
  };
  writeFileSync(join(issue2Dir, 'issues/2.json'), JSON.stringify(issue2));
  await importFolder(db, root, issue2Dir);

  const v1Row = db
    .prepare('SELECT headings FROM versions WHERE slug=? AND version=?')
    .get(leadSlug, '1.0') as { headings: string };
  const v1Anchor = (JSON.parse(v1Row.headings) as Array<{ slug: string }>)[0]!.slug;
  const studyDb = openStudy(root);
  studyDb
    .prepare('INSERT INTO progress(slug,version,anchor,updated) VALUES(?,?,?,?)')
    .run(leadSlug, '1.0', v1Anchor, 100);
  studyDb.close();

  return { leadSlug, sideSlugA, sideSlugB, oldTitle, oldDeck, oldNote, oldAuthor, v1Anchor };
}

export async function seedFutureRevision(temp: string, root: string, db: DB, leadSlug: string) {
  const futureDir = join(temp, 'future');
  mkdirSync(join(futureDir, 'works'), { recursive: true });
  writeFileSync(
    join(futureDir, 'works/lead-future.md'),
    buildWorkMarkdown({
      slug: leadSlug,
      version: '1.5',
      title: '未到期预排标题',
      deck: '未到期导语不应提前出现在首页。',
      author: '未来作者',
      topic: '城市观察',
      publishedAt: '2099-01-01',
      readingMinutes: 9,
      body: '未到期修订版正文内容，发布日期尚未到来，不应在今天被提前展示出来，也不应在旧期次页面或首页中被链接出来。',
    }),
  );
  await importFolder(db, root, futureDir);
}

export async function seedLibraryWorksFixture(
  temp: string,
  root: string,
  db: DB,
  today: string,
) {
  const extraDir = join(temp, 'extra');
  mkdirSync(join(extraDir, 'works'), { recursive: true });

  writeFileSync(
    join(extraDir, 'works/reserve-alpha.md'),
    buildWorkMarkdown({
      slug: 'reserve-alpha',
      version: '1.0',
      title: '未入刊成稿甲：旧日记录',
      deck: '导语甲：验证未选入期次的成稿也能在文章库直接读到。',
      topic: '家居观察',
      publishedAt: '2026-01-10',
      readingMinutes: 4,
      body: '未入刊成稿甲的完整合成正文内容，用于验证文章库按日期和 id 倒序排列并可直达正文页面。',
    }),
  );

  writeFileSync(
    join(extraDir, 'works/reserve-beta.md'),
    buildWorkMarkdown({
      slug: 'reserve-beta',
      version: '1.0',
      title: '未入刊成稿乙：同日较早入库',
      deck: '导语乙：同日入库时，id 较大的会排在前面。',
      topic: '理财基础',
      publishedAt: today,
      readingMinutes: 6,
      body: '未入刊成稿乙的完整合成正文内容，用于验证同日期下按 id 倒序排序以及主题筛选功能。',
    }),
  );

  writeFileSync(
    join(extraDir, 'works/reserve-gamma.md'),
    buildWorkMarkdown({
      slug: 'reserve-gamma',
      version: '1.0',
      title: '未入刊成稿丙：同日最新入库',
      deck: '导语丙：排在同日成稿最前面的最新储备稿件。',
      topic: '家居观察',
      publishedAt: today,
      readingMinutes: 5,
      body:
        '未入刊成稿丙的正文内容，用于验证最新入库且同主题的成稿排序在最前，并支持主题筛选。' +
        '\n\n<a class="editorial-video" href="https://www.youtube.com/watch?v=SNJduzbAzdY">原片</a>',
    }),
  );

  writeFileSync(
    join(extraDir, 'works/revised-work-v1.md'),
    buildWorkMarkdown({
      slug: 'revised-library-item',
      version: '1.0',
      title: '历史初版旧题不应出现',
      deck: '旧版导语不应在文章库出现。',
      topic: '时间管理',
      publishedAt: '2026-01-05',
      readingMinutes: 3,
      body: '历史初版正文内容，完成正式修订之后，已被 v2.0 替代，不应作为重复条目出现在文章库列表中。',
    }),
  );

  writeFileSync(
    join(extraDir, 'works/future-work.md'),
    buildWorkMarkdown({
      slug: 'future-library-item',
      version: '1.0',
      title: '未来日期预排稿件不可见',
      deck: '未来日期导语不应露出。',
      topic: '时间管理',
      publishedAt: '2099-01-01',
      readingMinutes: 7,
      body: '这是专门为未来一期准备的测试稿件，发布日期尚未到来，即使正文已经写完，也不应出现在今天的文章库列表。',
    }),
  );

  writeFileSync(
    join(extraDir, 'works/draft-work.md'),
    buildWorkMarkdown({
      slug: 'draft-library-item',
      version: '1.0',
      title: '非就绪草稿不可见',
      deck: '草稿导语不应露出。',
      topic: '时间管理',
      publishedAt: today,
      readingMinutes: 3,
      body: '草稿测试正文，导入后会在测试库改为 draft 状态，验证文章库仅展示 ready 稿件。',
    }),
  );

  writeFileSync(
    join(extraDir, 'works/old-short.md'),
    buildWorkMarkdown({
      slug: 'old-short',
      version: '1.0',
      title: '历史短稿虚报时长',
      topic: '旧稿',
      deck: '旧稿导语',
      publishedAt: today,
      readingMinutes: 15,
      padChars: 0,
      body: '这篇历史短稿内容非常有限。'.repeat(6),
    }),
  );
  await importFolder(db, root, extraDir);

  const revDir = join(temp, 'rev2');
  mkdirSync(join(revDir, 'works'), { recursive: true });
  writeFileSync(
    join(revDir, 'works/revised-work-v2.md'),
    buildWorkMarkdown({
      slug: 'revised-library-item',
      version: '2.0',
      title: '修订新版唯一成稿',
      deck: '新版导语：每个 slug 仅展示 current 最新一版。',
      topic: '时间管理',
      publishedAt: '2026-02-01',
      readingMinutes: 8,
      body: '修订新版正文内容，验证文章库对同一 slug 只展示 current 版本，不会把历史版一起列出。',
    }),
  );
  await importFolder(db, root, revDir);

  const draftRow = db
    .prepare('SELECT id, data FROM versions WHERE slug=? AND version=?')
    .get('draft-library-item', '1.0') as { id: number; data: string };
  const draftData = JSON.parse(String(draftRow.data));
  draftData.status = 'draft';
  db.prepare('UPDATE versions SET data=? WHERE id=?').run(JSON.stringify(draftData), draftRow.id);

  return { expectedWorkCount: 4 };
}

export function seedLibrarySourcesFixture(root: string) {
  const sourcesDir = join(root, 'editorial', 'sources');
  mkdirSync(sourcesDir, { recursive: true });
  const indexFile = join(sourcesDir, 'index.json');

  const fundUrl = 'https://example.org/mutual-funds-guide';
  const stockUrl = 'https://example.org/stocks-guide';
  const aiUrl = 'https://example.org/effective-agents-guide';
  const financeUrl = 'https://example.org/what-is-money-guide';
  const staleUrl = 'https://example.org/stale-item';
  const fundDigest = hash(fundUrl);
  const stockDigest = hash(stockUrl);
  const aiDigest = hash(aiUrl);
  const financeDigest = hash(financeUrl);

  const validSourceFixtures = [
    {
      topic: 'AI',
      publisher: 'Anthropic',
      url: aiUrl,
      title: 'Building effective agents',
      guide: '从任务能否预先拆成步骤，判断要不要用自主 Agent。',
      language: '英文',
      fetchedAt: '2026-12-16T00:00:00.000Z',
      digest: aiDigest,
      characters: 2100,
      offline: false,
      body: 'UNEXPECTED_RAW_BODY_MUST_NOT_APPEAR',
    },
    {
      topic: '基金',
      publisher: 'Saylor Academy · personal-finance',
      url: fundUrl,
      title: 'Mutual Funds',
      guide: '从共同基金的持有结构、费用和收益计算入门。',
      language: '英文',
      fetchedAt: '2026-12-16T00:00:00.000Z',
      digest: fundDigest,
      characters: 3200,
      offline: true,
    },
    {
      topic: '股票',
      publisher: 'Investor.gov',
      url: stockUrl,
      title: 'Stocks Basics',
      guide: '从股东的权利和风险认识股票。',
      language: '英文',
      fetchedAt: '2026-12-16T00:00:00.000Z',
      digest: stockDigest,
      characters: 1800,
      offline: false,
    },
    {
      topic: '金融',
      publisher: '澳大利亚储备银行',
      url: financeUrl,
      title: 'What is Money',
      guide: '纸币、银行存款为什么都能用来付款？先从货币的用途读起。',
      language: '英文',
      fetchedAt: '2026-12-16T00:00:00.000Z',
      digest: financeDigest,
      characters: 1950,
      offline: true,
    },
  ];

  for (const item of validSourceFixtures) {
    const { offline, ...articleData } = item;
    const storedArticle = offline
      ? {
          ...articleData,
          license: 'https://creativecommons.org/licenses/by-nc-sa/3.0/',
          basis: item.url,
          body: 'Sample offline educational paragraph for shelf testing.',
        }
      : { ...articleData, body: undefined };
    writeFileSync(
      join(sourcesDir, hash(item.url) + '.json'),
      JSON.stringify({ article: storedArticle }),
    );
  }

  const writeValidIndex = () => {
    writeFileSync(
      indexFile,
      JSON.stringify({
        articles: [
          ...validSourceFixtures,
          {
            topic: '基金',
            publisher: 'Stale Publisher',
            url: staleUrl,
            title: 'Stale Entry',
            guide: '这条失效导读不应显示在文章库。',
            digest: hash(staleUrl),
            offline: false,
            stale: true,
          },
          {
            topic: '基金',
            publisher: 'Duplicate Digest Publisher',
            url: 'https://example.org/duplicate-digest-url',
            title: 'Dup Digest',
            guide: '重复摘要导读不应显示。',
            digest: fundDigest,
            offline: false,
          },
          {
            topic: '股票',
            publisher: 'Duplicate URL Publisher',
            url: stockUrl,
            title: 'Dup URL',
            guide: '重复链接导读不应显示。',
            digest: hash('other-digest-same-url'),
            offline: false,
          },
          {
            topic: 'AI',
            publisher: 'Bad Digest Publisher',
            url: 'https://example.org/bad-digest',
            title: 'Bad Digest',
            guide: '无效摘要格式导读不应显示。',
            digest: 'not-a-sha256',
            offline: false,
          },
          {
            topic: '金融',
            publisher: 'Unsafe Protocol Publisher',
            url: 'javascript:alert(1)',
            title: 'Unsafe URL',
            guide: '危险协议链接导读不应显示。',
            digest: hash('unsafe'),
            offline: false,
          },
          {
            topic: '金融',
            publisher: 'Empty Guide Publisher',
            url: 'https://example.org/empty-guide',
            title: 'Empty Guide',
            guide: '   ',
            digest: hash('empty-guide'),
            offline: false,
          },
        ],
      }),
    );
  };

  return { sourcesDir, indexFile, fundDigest, writeValidIndex };
}

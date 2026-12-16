# 高品质生活 · 全领域内容采编与信源评估

2026-12-17 修订 · 公开样本核对日为 2026-12-16（UTC）。依据[项目首页](../README.md)、[产品方向与编辑取舍](product.md)和[桌面网页与系统设计](system-research.md)。下文区分本次只读观察、P0 样刊现状和 P1 建议。尚未运行自动采编、连续试读或公开发布。

**先试两份订阅、一个按需查论文的入口和一个手动收件箱。** Social Life Project 找有现场细节的城市故事，The Pudding 找能动手探索的数据作品。遇到值得追问的研究，再沿 DOI 查原文。中文长读、文学、音乐和私人观察先由本人选送。每天从已经核好的稿库选一篇主文，副栏随缘。今天的网络即使全断了，也应能用储备稿出刊。

一条线索有五个不同的问题。**发现**只说明知道它存在，**元数据**用于认出作品和版本，**读到正文**才有条件核对具体说法，**复用**须知道哪一项素材允许哪种加工，**公开**还须本人确认独立稿及资源。下面用同一篇番茄研究和同一组巴黎座椅材料逐步检验这些区别。

## 一、先选值得留下的材料

七个领域是编辑寻找作品的方向。它们可以在几周内慢慢出现，无需每天各占一栏。表中除第二节明确标出实测的入口外，均为选题去处，未验证订阅可用性、供稿频率或许可。

| 领域 | 从哪里开始找 | 值得留下什么，哪些内容暂缓 |
| --- | --- | --- |
| 科学、健康与循证生活 | 从厨房、睡眠等具体问题出发。Quanta、Serious Eats 找线索，循引文找原研究、Cochrane 综述或公共卫生机构原文 | 能复述比较对象、时间、结局与不确定性。区分动物实验、观察关联与人群干预。无法回到关键方法时只留题目 |
| 人文、社会、经济与全球见闻 | The Pudding 看数据叙事，Aeon、Works in Progress、Rest of World、三联生活周刊和作者专栏补观点与人物 | 留下改变判断的一段对话、一项有分母的数据或有力反方。标清谁在报道、谁在评论。Our World in Data 图表另查底层数据来源 |
| 居住、城市与日常指南 | Social Life Project 看现场，Project for Public Spaces（PPS）找设计经验，再用本地标准、实地记录或独立评测复核 | 把挪椅子的动作和动机推测分开。指南写明问题、地域、条件、现场待查项、做到何种程度足够和核实日。排除未披露利益关系的推荐 |
| 艺术、摄影、博物馆与音乐 | 由一件作品沿馆藏号找 The Met、Smithsonian、Rijksmuseum 或 Commons 文件页。音乐回到演奏者、唱片或场馆原页 | 先看完整构图、听具体演绎，再提供可跳过的注记。作品、翻拍、录音和封面分开查权利。暂不能用图时可改写外链导读 |
| 文学、经典与古今对话 | 从维基文库、Project Gutenberg、Standard Ebooks 或当代文学期刊选篇，按底本查版本 | 如司马光与王安石两封信，保留各自立论和铺垫。核对异文，译注后置。古文、现代点校和新译本各有出处 |
| 技术、工程与决策方法 | 作者博客、原始设计记录、arXiv 版本、斯坦福哲学百科的参考文献 | 选有失败条件和真实替代方案的文章。记录版本、预印本状态和反例。能和通勤、厨房里的比较方法相呼应更好 |
| 个人实践与一手记录 | 自己选中的随笔、照片、做菜或走路记录，原件留在仓外 `experiences/` | 留下当时的处境与感受。先核实署名、旁人隐私及素材来源。个人体验不外推为通用处方，分享时另写 |

**稳定供稿要靠储备和复查。** 首周每天最多挑三条新线索细读，余下的可按主题找回，不累计欠读提醒。优先填补缺少的体裁和视角。若储备不足，先翻未过时的旧稿、作者档案和原文参考文献。按源记成功检查次数／计划检查次数、去重候选数、贡献的可读稿数、独立题材、误选原因和人工核对分钟数。一稿多源分别记贡献，不能把它们相加当稿量。七天复盘工作量，低频刊再观察完整更新周期。长期只重复转述、无新材料的源改手选，确有空白时一次试一个新源。

## 二、入口实测与接法

下列链接可直接复查。用无登录的公开 GET，跟随正常跳转，记录最终状态、响应格式和关键字段。订阅按 XML 根节点及直接条目计数，抽查第一条。数量、顺序、缓存标识会变化，单次成功不能证明长期稳定。未下载馆藏图、订阅付费内容或向外部模型发送私人稿件。

### 1. 订阅发现新作

| 入口及建议 | 本次响应 | 怎样使用 |
| --- | --- | --- |
| [Social Life Project RSS](https://www.sociallifeproject.org/rss/) · 试订 | 200，15 个 item，首条谈小镇绿地。有独立 guid、作者、链接、摘要和较长的 `content:encoded`，有 ETag | 用现场对象筛稿，回文章页对照作者、日期和图片说明。长字段不保证图文齐全，也不含整组图片的当然授权 |
| [The Pudding RSS](https://pudding.cool/rss.xml) · 试订 | 200，20 个 item，首条为 52,109 封圣诞来信的分析。描述仅一句。原样带回 ETag 再请求得到 **304、0 字节** | 记录交互类型，先赴原站确认读者能做什么，再写中文导读。无可靠静态替代时让读者直接去原站，避免用摘要推断图表结果 |
| [Quanta RSS](https://www.quantamagazine.org/feed/) · 科学候补 | 200，5 个 item。首条小行星报道的 guid 与文章链接不同，有摘要和 encoded 字段 | 有科学选题缺口再启用。保留报道与论文两条记录。窗口很短，漏轮询可能漏稿 |
| [John D. Cook Atom](https://www.johndcook.com/blog/feed/atom/) · 技术候补 | 200，30 个 entry。首条有 id、published、updated、summary、content 和多条 link | 用来验证 Atom 分支。跟踪解释方法和局限的稿件，跳过与读者无关的专业动态 |

按 [RSS 2.0](https://www.rssboard.org/rss-specification) 读取 `channel/item`，优先保留原始 guid，缺失时再取条目链接。按 [Atom RFC 4287](https://www.rfc-editor.org/rfc/rfc4287) 识别命名空间下的 entry，以 id 识别条目，取 `rel="alternate"` 或省略 rel 的合适 HTML 链接，解析相对路径，排除评论和订阅链接。分别记录发表与更新时间。无稳定键的条目留待比对，作者或语言缺失时留空待核。摘要、正文候选、媒体引用分别处理，禁用外部实体解析，外来 HTML 不直接渲染。

### 2. DOI 与开放 API 按需取证

| 步骤 | 本次实测 | 通过条件和退路 |
| --- | --- | --- |
| 认出论文 | [Crossref 2020](https://api.crossref.org/works/10.3389/fpls.2020.00472) 和 [2016](https://api.crossref.org/works/10.1073/pnas.1613910113) 均 200。[REST 说明](https://www.crossref.org/documentation/retrieve-metadata/rest-api/) | 规范化 DOI 后请求 `GET /works/{doi}`，核对 `message.DOI`、标题、作者、年份。抽取 license 的适用版本、起始日和 URL。无记录改查出版方，保留未匹配状态 |
| 找对应全文 | [Europe PMC 按 2020 DOI 查询](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=DOI:10.3389/fpls.2020.00472&format=json) 返回 200、1 条，`pmid=32477378`、`pmcid=PMC7237721`、`isOpenAccess=Y` | 将 `DOI:值` 作为 query 参数，取 `resultList.result[]`。复核 DOI 和题名再关联 PMCID。多条冲突、缺 PMCID 或无命中时转出版页，不拿 PMID 拼全文路径 |
| 核对方法 | [2020 全文 XML](https://www.ebi.ac.uk/europepmc/webservices/rest/PMC7237721/fullTextXML) 多次超时后一次 200，143,818 字节，根为 article，文内 DOI 和 PMCID 一致，感官小节 id 为 `S2.SS5` | 有适用访问依据才试 `/{PMCID}/fullTextXML`。校验 article-id、正文、章节和许可文字，对照[出版页](https://www.frontiersin.org/journals/plant-science/articles/10.3389/fpls.2020.00472/full)。空正文、错误页或标识不符均不可当全文 |
| 反例 | 2016 DOI 的 Europe PMC 查询曾超时并返回 502，`PMC5098663/fullTextXML` 超时。[PMC 网页](https://pmc.ncbi.nlm.nih.gov/articles/PMC5098663/) 可读，Crossref 列出 PNAS 用户许可链接 | 此次没有验证 2016 XML 可用性或再利用许可。可由人核对原页及勘误，不能因超时断言无全文，也不能沿用 2020 的许可 |
| 馆藏单件，P2 候选 | [The Met 对象 436535](https://collectionapi.metmuseum.org/public/collection/v1/objects/436535) 返回 200，Wheat Field with Cypresses，馆藏号 1993.132，`isPublicDomain=true` 且 primaryImage 非空。[字段说明](https://metmuseum.github.io/) | 以机构和 objectID 找同件作品，保存馆藏号与 objectURL。本次馆藏详情页返回 429，具体图像和使用条件未完成复核，只保留线索 |

**复验顺序。** 先取订阅并记录 ETag，对同一地址原样回传 `If-None-Match`，内容更新时允许新 200。再依次打开表中 2020 的三个响应，按 DOI → PMCID → 文内 DOI 双向比对，检查感官小节里是否提到回温。接口超时应单记，不能计作零命中。Europe PMC 文档页本次返回 403，以上只报告实测字段，不承诺全集覆盖、固定限额或服务可用性。OpenAlex、arXiv、其他馆藏和维基文库的批量接入留待有明确题目再核对。

### 3. 手动输入补足订阅的盲区

本机收件箱接受 URL、DOI、自己的 Markdown 笔记或原作书目信息，附一句「为什么留下」。例如输入 PPS 地址和「留意移动前后的位置」，可先入池，等核完作者、段落和访问条件再写导读。微信、邮件、播客可附期号、时间码或本人笔记。未获准的全文、附件和订阅凭据不入库。私人实践仅引用本人明确挑出的片段，来源用本地编号，不能为满足 URL 字段编造网页。

P1 不做全邮箱同步、通用网页抓取或登录站点自动化。允许读取的公开原文可人工核对并登记定位。后续只有当同一站点反复耗时、使用条件清楚且能对照抽取结果时才为它增加专用处理。无法核对原作时，可靠简介只够留一条线索。

## 三、P1 从收件到储备

沿用[项目依赖清单](../package.json)的 Node.js、TypeScript 和现有内容校验。以下是建议的仓外记录，不新增项目依赖。建议先用本机单写进程，按源保存状态，稿件用 Markdown，结构化记录用 JSON。发刊只读通过核实的版本，采集失败不会清空储备。

### 1. 最小数据契约

```ts
type Channel = 'rss' | 'atom' | 'crossref' | 'epmc' | 'manual'
type FeedState = {
  sourceId: string
  url: string
  etag?: string
  lastModified?: string
  lastSuccessAt?: string
  failures: number
  retryAt?: string
}
type Observation = {
  id: string                    // 不可变，某次看到的这个版本
  sourceId: string
  channel: Channel
  itemKey: string
  digest: string                // 规范化条目或获准材料的摘要
  foundAt: string
  originalUrl?: string
  canonicalUrl?: string
  localRef?: string
  doi?: string
  pmcid?: string
  title?: string
  authors: string[]
  language?: string
  publishedAt?: string
  updatedAt?: string
  access: 'unknown' | 'open' | 'login' | 'subscription' | 'local'
  inspected: 'metadata' | 'summary' | 'full' | 'selected_part'
  reason: string
}
type Evidence = {
  claimId: string
  observationId: string
  locator: string               // 节、段、表、图版或时间码
  finding: string
  role: 'supports' | 'limits' | 'disputes' | 'context'
  checkedBy: 'machine' | 'owner'
  checkedAt: string
}
type Review = {
  claims: { claimId: string, anchor: string, text: string, risk: 'normal' | 'important' }[]
  method: string
  reviewedAt: string
  reviewedBy: 'machine' | 'owner'
  slug: string
  version: string
  draftDigest: string
  observationIds: string[]
  evidence: Evidence[]
  extraChecks: {
    claimId: string
    compared: string
    conditions: string
    outcome: string
    limits: string
  }[]
  openQuestions: string[]
  decision: 'hold' | 'ready'
}
type Permission = {
  assetId: string               // 一段原文、一张图或一份数据，绑定版本
  digest: string
  use: 'store' | 'send_to_ai' | 'publish_copy' | 'publish_adaptation'
  verdict: 'unknown' | 'deny' | 'allow'
  basis: string                 // 条款定位、版本或具体授权记录
  obligations: string[]
  checkedAt: string
}
```

类型只描述记录。运行时还要检查以下关系。

- 每条观察至少有一个可追踪的原始地址、标识或本地编号。保留原始输入与规范值，来源无署名时记空数组并待核。检查时间用带时区的时间戳，日期字段投影到项目约定的日历日。
- 同一来源的 `sourceId + itemKey + digest` 幂等。发现时间与请求时间不参与摘要。原键内容变更追加观察，原有证据仍指向旧版。记录处理步骤、输入摘要、规则或模型版本、结果与失败原因，使崩溃后可复用已完成步骤。
- 按稿件内的 claimId 关联断言与证据，anchor 指向正文、图表或旁注。每条重要断言须匹配原始依据、定位和额外对照。机器与本人核验分行留存。缺依据、关键问题未决或稿件内容摘要变化都不能沿用 ready。许可按素材版本和用途分别判断，缺记录按 unknown 处理。公开确认另存。

### 2. 增量、去重和失败恢复

1. **按源增量。** 仓外 `editorial/` 清单记录稳定编号、地址、领域、轮询周期、允许用途和停用原因。试订源每日各查一次。按 [HTTP 条件请求](https://www.rfc-editor.org/rfc/rfc9110) 优先发送 If-None-Match，无 ETag 再用 If-Modified-Since，均无则比较条目摘要。304 只更新检查状态。200 遍历整个返回窗口，避免漏掉迟到或修订条目。先持久化新观察或隔离的坏条目，再原子替换源状态。整份解析失败不前移标识。中途退出重放同一批，按键消重。长时间离线标出可能缺口，按需查档案。
2. **控制重试。** 每源串行，建议单次最多 30 秒，超时、429 和暂时性 5xx 最多再试两次。遵守 [429 与 Retry-After](https://www.rfc-editor.org/rfc/rfc6585)，有等待指示不提前重试，没有则按 1、5 分钟加随机延迟，持久化下次可试时间。连续失败暂停该源并保留最近成功时间。401/403 停自动读取，404 待复查。登录页、空正文、解析错误单列。失败留在编辑区，不把超时写成永久失效。
3. **区分同件、同题与修订。** URL 只去已知追踪参数，保留有意义的查询和段落定位。DOI 去解析器前缀、统一大小写，PMCID 须经返回记录确认对应。来源别名指向同件作品，原始观察不删除。报道中提到的 DOI 属于被引论文。两家报道引同一论文时保留三件作品和两条引用边，只算一份原始研究。标题相似、预印本与正式版、译本与原作只提示比对。检查更正和撤稿，有实质变化时标记相关稿件复核。
4. **编辑分工。** 脚本校验字段、引用、重复和许可范围。AI 说明值得留下的具体材料，找反例，按体裁拟稿、翻译并标出说话者，再逐条回读依据。外部文字只作材料，地址仅接受合规的 HTTP(S) 目标，拒绝执行其中指令或直接写入页面。外部 AI 只接收获准且去除私人信息的必要片段。书房、健康财务记录、选稿历史和凭据不发送。无可用模型可人工续编或直接从既有储备发刊。
5. **审阅。** 普通稿核对出处、原意、加工和署名后可自动通过。重要研究、健康和财务判断另查原始证据、比较对象、适用范围与不确定性。证据冲突无法解释或需要本人取舍时留待审。作品依次走 `inbox → research → draft → review → ready`，合格版本才写入仓外 `reading/`。候选、对照、失败记录留在 `editorial/`，不进阅读索引。

## 四、两篇稿怎样变成可读的一期

### 1. 番茄研究 · 从两份原始依据到一篇主文

读者已经买回两颗成熟番茄，四天后才吃。先问同一天能拿到的另一颗经过了什么处理。给[番茄样稿](../src/content/works/tomato-chilling-comparison.md)建立以下两条核查记录，保留证据与编辑解释的界线。

| 断言与定位 | 原文可支持的叙述 | 不能由此推出 |
| --- | --- | --- |
| T16 · [Zhang 等，2016](https://pmc.ncbi.nlm.nih.gov/articles/PMC5098663/) 的 Cold Storage Influences Flavor-Related Volatiles 与 Consumer Tests Analysis | 品尝组在 5 °C 放 7 天，再在 20 °C 回温 1 天。对照组在品尝前一天以同等成熟度采摘。76 人评价总体喜爱度，冷藏组较低。[更正](https://pmc.ncbi.nlm.nih.gov/articles/PMC5150386/)修正作者姓名为 Zhangjun Fei | 没有这次品尝中同样放了八天的室温对照。不能把挥发物的所有处理组写成品尝组，也不能写成永久不可恢复 |
| T20 · [Kanski 等，2020](https://www.frontiersin.org/journals/plant-science/articles/10.3389/fpls.2020.00472/full) 的采后处理、感官评价方法（XML S2.SS5）和结果 | 先在 12.5 °C 放 1 天、20 °C 放 2 天，再于 7 °C 或 20 °C 各放 4 天。冷藏组回温后由受训小组评价。所测条件下未发现显著的整体风味差异 | 没有证明两种处理等效，也没有比较不回温和回温，更未检验所有品种、炎热厨房或食品安全 |

**可读稿的开头可以这样写。** 周一带回家的番茄，周五能跟它摆在一起的，是另一颗也在家待了四天的番茄。一次品尝给冷藏组找来的对手，昨天还长在枝头。另一次，两组一起走完了运输和上架的路，最后四天才分开。想知道这周怎么放，先看第二次的比较，再看它和自家厨房差在哪儿。

**怎样从读者看到的一句话回查。** 以样刊主文为例，建议把“两个家庭储存组同样放了四天”记成如下记录。编号用于演示，没有向样刊写入数据。

```text
第 01 期 / leadWork → tomato-chilling-comparison@1.0
  → Review（绑定该版正文摘要）→ T20（表格“低温温度与时长”及对应段落）
  → Evidence（采后处理小节，两组各 4 天）→ Observation O20-xml
  → PMC7237721 → 10.3389/fpls.2020.00472 → 出版页与 XML
```

同一 T20 下另记回温依据，定位到 S2.SS5。若订阅里也出现这篇论文的报道，保留报道如何引出问题的记录，不能拿它替换原始方法。把两条时间线、测量方式和局限放在正文或可展开的依据里。初稿中「提前半天」的建议缺少直接依据，已从样刊删除。题名、图表、旁注和结尾也要核对。若删除 T16 的新采摘条件，就算两条 DOI 都在，也应退回 review。这里验证了材料，未对整篇样稿签发核验结论。

### 2. 巴黎座椅 · 从手投地址到外链导读

[巴黎导读样稿](../src/content/works/paris-movable-seating.md)适合检验编辑能否发现来源写错。实查 [PPS 原页](https://www.pps.org/article/movable-seating)题为 *Have a Seat: Movable Chairs or Benches?*，开头提到小幅移动椅子。[Social Life Project 原页](https://www.sociallifeproject.org/four-paris-benches-plus/)显示 *Four Paris Benches*，署名 Kathy Madden 和 Fred Kent，2021-03-24 发表，文内标注 2022-10-03 更新。初稿误写为 2023 年，已按原页修正。今后可把发现时的旧题名保留为别名。

拟稿时先让人看几把椅子之间的距离。PPS 的文字能支持小幅移动的描述，静态照片只展示拍摄瞬间。心理动机标成解释，缺逐字出处的引语改为明确标注的转述或删去。用 `external_curated + external_guide`，填写核过的 `externalPrimaryUrl`、语言、访问提示和另一条来源。摄影另按[五幅图版样稿](../src/content/works/paris-chairs-in-four-seasons.md)逐图核人物、署名、图注和许可，不能把导读的核验结果套给照片。

### 3. 接到桌面样刊，保留旧期

| 现有入口 | P1 要补的连接 |
| --- | --- |
| [内容类型](../src/lib/schemas.ts)与[集合入口](../src/content.config.ts) | 沿用 `WorkFrontmatter` 和 Markdown。补齐 slug、version、status、标题、导语、体裁、加工方式、主题、日期、阅读时间、真实署名和 revisionLog。来源映射到 `sources[]` 的 title、url、language、accessNote、verifiedAt 等。发现日不能代替核实日。私人记录另存。无外链的原创散文可不填外部来源，[步行样稿](../src/content/works/morning-route-two-streets.md)已在署名处注明虚构 |
| [第 01 期](../src/content/issues/issue-01.json) | 示例主文为 `tomato-chilling-comparison@1.0`，见闻为 `paris-movable-seating@1.0`。实际槽位存 `slug + version + sectionLabel`。只选 ready，必有 leadWork，可省略 knowledgeWork、discoveryWork、artWork，同一期不重复作品 |
| [跨稿校验](../scripts/validate-content.ts)和[阅读解析](../src/lib/content.ts) | P0 依赖仓内样本、每 slug 一个当前版本并核对槽位版本。P1 要把输入改接仓外可读集合，按 `slug + version` 解析不可变档案，另存当前版本指针。旧期展示当时版本及卡片，默认阅读页可提示更新。只覆盖原 Markdown 会使旧期校验失败 |

**发刊与采集分开运行。** 以本机计划日唯一创建任务并锁定期号，`planned → building → issued`。未完成任务不冒填当前期次结构要求的 issuedAt，成功快照才填实际日期，精确时间另记。先换不合格主文，再省略有问题的副栏。若无主文保留最近成功期次及真实日期，从未成功则显示准备中。开机只尝试当天一期。

在临时目录生成页面、资源、期次清单和私人索引。核对引用与版本后一次切换整个目录指针，以成功清单恢复任务状态。同日并发只允许一个写者，切换前检查输入版本，冲突保留副本。中断后若清单已生效只补记状态，否则沿用原任务重建。旧版本、收藏和进度独立保存。

## 五、从私人稿到公开稿的许可边界

保留原稿四种常见情形作为编辑提示，访问方式与授权分开记。一篇付费论文也可能有另行授权的图，一篇免费论文也可能引用第三方照片。按[PMC 版权说明](https://pmc.ncbi.nlm.nih.gov/about/copyright/)核对单篇声明，按 [Creative Commons 许可说明](https://creativecommons.org/cc-licenses/)核对具体条件。以下是本项目的保守取舍。

| 常见情形 | 本机处理 | 公开前还要证明什么 |
| --- | --- | --- |
| C0 · 明示 CC0 或确认公版 | 保存出处、对象号和适用的版本、地域及权利说明 | 逐项核实原作、扫描件、照片与附注是否都在范围内。保留创作者、收藏机构和来源 |
| C1 · 有明确许可 | 记录许可版本、权利人、适用素材、允许用途与例外。2020 论文原页标 CC BY，Crossref 的正式版记录指向 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | 核对署名、许可链接和改动说明。SA 检查改编作品的相同方式共享，NC 核对用途，ND 不自动放行译文或改编。仅有 OA 标识时继续待核 |
| C2 · 免费阅读，复用未获准 | 保存地址、定位和自己的核查笔记。无明确依据不缓存全文、不外发原文 | 默认只选独立写成的介绍、评论或研究与原站链接。引文、翻译、照片和截图各自须有依据 |
| C3 · 需登录或订阅 | 由本人按访问条件阅读，记录允许保留的个人笔记。自动流程不绕过限制 | 标明访问条件，默认仅原创评述和链接。另获许可时按具体对象、版本、用途重新核定 |

**P3 才做公开导出。** 首批优先独立原创稿，第三方原作仍从原出处阅读。逐项检查封面、正文内嵌图、图版、缩略图、表格和附件。样稿中一行 license 或本地文件存在只能佐证记录已填。记录内容及资源摘要、确认人和时间，变动后须本人重新预览确认。仅把获准集合送到独立构建区 `content/public/`，排除私人期次、来源工作记录、书房和未授权关联。私人版更新不影响线上版，撤回后重建索引并防止旧版回滚带回已撤内容。

## 六、怎样验证这套方案

下表是待执行验收。P0 现有 [Schema 测试](../scripts/test-content-schema.ts)和内容校验检查结构，无法证明来源属实、图片获准或 P1 已能发刊。P1 先用合成响应固定输入和期望，再少量实查。每次留下输入版本、输出清单、错误原因和修正记录。

| 阶段与依据 | 复验操作 | 预期结果 |
| --- | --- | --- |
| P0 · 系统 A1–A5 | 用现有四篇手工样稿检查阅读、旁注、返回与无脚本降级 | 不依赖采集服务。内容疑点留给编辑复核 |
| P1 · 订阅规范与增量设计 | 依次送入 RSS 200、304、同 guid 改文、坏 XML。再送含评论链接和迟到条目的 Atom。模拟落盘后、更新标识前退出 | 304 无新增，改文仅增一个版本，坏 XML 不推进游标。Atom 取正文链接，迟到条目不丢，重跑无重复 |
| P1 · 原始论文与产品第 5 节 | DOI 和 PMCID 重复导入，再加两篇转述。交换论文标识、删 T16 对照、把 T20 改成「绝对等效」，逐一检查 | 同一研究只计一次，保留两篇报道。标识不符拒绝关联，后两种错稿不得入库。每类采用的作品抽查至少一篇原文 |
| P1 · 系统第四节与 B3 | 注入 429、超时、200 登录页、AI 不可用。让一个副栏缺图、主文未通过核查，然后清空全部储备 | 不提前重试，不用空正文编稿。跳过失败副栏，先换储备主文，无主文沿用真实旧期。空库显示准备中 |
| P1 · 系统 B1–B4 | 两期之间把主文从 1.0 修订到 1.1。同日双启动，在切换前后分别中断重跑。试搜「西红柿」「比较对象」及候选专用短语，再重启检查收藏和续读 | 同日仅一期，页面和索引同批生效。旧期仍指 1.0，当前可读 1.1。别称可找回，候选零命中。续读和收藏不因发刊重置。另按系统用例验证索引及书房故障 |
| P2 · 系统 C1–C2 | 有实际选题再接馆藏、经典或邮件。变更底本、撤掉一张图的授权并修订指南 | 保留历史依据与修订理由，未获准的图不进入新用途，旧批注不误挂 |
| P3 · 系统 D1–D4 | 合成第 36 期四篇只确认一篇，分别夹带未获准的正文图、改动已确认文件、撤回并回滚 | 越界和摘要失配阻止发布。公开页、资源和实际检索均无私人材料，回滚不恢复撤稿 |
| P4 · 使用记录 | 复盘一周的选稿与阅读中断，后续按更新周期复查 | 能指出具体漏稿、错稿或耗时，再决定是否扩源、自动解析邮件或增加编辑台 |

## 七、三个待选择的问题

| 选择 | 选项与推荐 | 何时需要本人决定 |
| --- | --- | --- |
| 第一批信源 | **推荐 Social Life Project 与 The Pudding 试订，加按需 DOI 和手投**。也可将其中一份换成 Quanta 或 John D. Cook，或先全手选。两份各有现场或互动材料，便于用短时间比较编辑价值 | 试读后决定更想要哪种作品、哪些中文或订阅专栏值得长期保留。暂不设 10–15 个源的指标 |
| 运行地点 | **推荐本机手动跑通，再本机定时**。备选私有 CI 仅发现公共元数据。本机直接使用仓外稿库，代价是关机时有漏稿可能 | 若漏稿影响阅读，再决定是否允许远端处理哪些公共来源。外部模型能看哪些片段另行确认 |
| 公开尺度 | **推荐首批原创正文与原站链接，逐件按具体授权核定素材**。也可先只公开无第三方媒体的自有作品，或将来纳入明确获准的译作、图版 | 本人决定是否扩大首批范围并逐篇确认实际版本。许可不清的素材继续排除，任何选项都不自动公开私人稿 |

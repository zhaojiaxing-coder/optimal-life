import type { Job } from './service';

type Entry = Omit<Job, 'topic'>;
function page(
  publisher: string,
  url: string,
  titleMatch: RegExp,
  guide: string,
  selector = 'main,article',
): Entry {
  return { publisher, url, titleMatch, guide, selector };
}

const books = {
  finance: 'personal-finance',
  management: 'principles-of-management-v1.1',
  social: 'principles-of-social-psychology',
  business: 'exploring-business-v2.0',
  writing: 'business-communication-for-success',
  history: 'a-history-of-the-united-states-vol-2',
  society: 'social-problems-continuity-and-change',
  law: 'business-law-and-the-legal-environment-v1.0-a',
  money: 'money-and-banking-v2.0',
  psychology: 'introduction-to-psychology',
};
function chapter(book: keyof typeof books, slug: string, title: RegExp, guide: string): Entry {
  const root = 'https://saylordotorg.github.io/text_' + books[book] + '/';
  return {
    ...page('Saylor Academy · ' + books[book], root + slug + '.html', title, guide, '#book-content'),
    format: 'saylor',
    licensePage: root + 's00-license.html',
  };
}
const ml = 'https://raw.githubusercontent.com/microsoft/ML-For-Beginners/main/';

export const topics: Record<string, Entry[]> = {
  金融: [
    page(
      '澳大利亚储备银行',
      'https://www.rba.gov.au/education/resources/explainers/what-is-money.html',
      /What is Money/i,
      '纸币、银行存款为什么都能用来付款？先从货币的用途读起。',
      'body',
    ),
    page(
      '英格兰银行',
      'https://www.bankofengland.co.uk/explainers/what-is-money',
      /What is Money/i,
      '从日常支付看现金和电子货币的区别。',
    ),
    chapter(
      'money',
      's07-07-inflation-and-interest-rates',
      /Inflation/,
      '同样的存款利率，遇上不同的物价涨幅，购买力会怎样变？',
    ),
  ],
  股票: [
    chapter(
      'finance',
      's19-01-stocks-and-stock-markets',
      /Stocks and Stock Markets/i,
      '公司发行股票时拿到钱，那在市场上换手时，钱又到了哪里？',
    ),
    page(
      'Investor.gov',
      'https://www.investor.gov/introduction-investing/investing-basics/investment-products/stocks',
      /Stocks/i,
      '从股东的权利和风险认识股票。',
    ),
    chapter(
      'finance',
      's19-02-stock-value',
      /Stock Value/i,
      '一股值多少钱，取决于你为未来收入做了哪些假设？',
    ),
  ],
  基金: [
    chapter(
      'finance',
      's21-01-mutual-funds',
      /Mutual Funds/i,
      '从共同基金的持有结构、费用和收益计算入门。文中制度和例子来自美国。',
    ),
    page(
      'FINRA',
      'https://www.finra.org/investors/investing/investment-products/mutual-funds',
      /Mutual Funds/i,
      '读懂基金份额与持有费用。',
    ),
    page(
      'Vanguard',
      'https://investor.vanguard.com/investor-resources-education/mutual-funds/what-is-a-mutual-fund',
      /mutual fund/i,
      '从管理机构的解释了解集合投资，忽略产品推介。',
    ),
  ],
  AI: [
    page(
      '动手学深度学习',
      'https://zh.d2l.ai/chapter_introduction/index.html',
      /引言/,
      '从手写规则走向从数据中学习，看看这两种方法各适合解决什么问题。',
      'main,article,body',
    ),
    {
      ...page(
        'Microsoft · ML for Beginners',
        ml + '1-Introduction/1-intro-to-ML/README.md',
        /machine learning/i,
        '机器学习和传统编程的分界在哪里？保留英文原课的练习与阅读线索。',
      ),
      format: 'markdown',
      licensePage: ml + 'LICENSE',
    },
    page(
      'Anthropic',
      'https://www.anthropic.com/research/building-effective-agents',
      /Building effective/i,
      '从任务能否预先拆成步骤，判断要不要用自主 Agent。',
    ),
  ],
  养生健身: [
    page(
      '世界卫生组织',
      'https://www.who.int/zh/news-room/fact-sheets/detail/healthy-diet',
      /健康饮食/,
      '从整体饮食习惯理解食物选择，分清人群建议与个人需要。',
      'article.sf-detail-body-wrapper',
    ),
    page(
      '世界卫生组织',
      'https://www.who.int/zh/news-room/fact-sheets/detail/physical-activity',
      /身体活动/,
      '哪些日常活动也算运动？按人群阅读，别把总体建议当个人处方。',
      'article.sf-detail-body-wrapper',
    ),
    {
      ...page(
        'University of Hawaiʻi at Mānoa · Human Nutrition 2020',
        'https://pressbooks.oer.hawaii.edu/humannutrition2/chapter/16-the-benefits-of-physical-activity/',
        /Benefits of Physical Activity/i,
        '把日常活动的好处按身体系统拆开看。',
        '.chapter,.entry-content',
      ),
      format: 'hawaii',
    },
    chapter(
      'psychology',
      's09-01-sleeping-and-dreaming-revitali',
      /Sleeping and Dreaming/,
      '理解一次睡眠中不同阶段的变化。',
    ),
  ],
  世界与社会运行规则: [
    page(
      'Social Life Project',
      'https://www.sociallifeproject.org/four-paris-benches-plus/',
      /Place to Sit|Paris Benches/i,
      '观察公共空间的具体规则，谁有地方停下来，谁只能匆匆路过？',
      'article',
    ),
    page(
      'Our World in Data',
      'https://ourworldindata.org/economic-inequality',
      /Economic Inequality/i,
      '讨论差距之前，先看数据比较的是收入还是财富。',
    ),
    chapter(
      'society',
      's04-02-sociological-perspectives-on-s',
      /Sociological Perspectives/,
      '同一个社会问题，从制度、冲突与日常互动出发会得到哪些解释？',
    ),
  ],
  人情世故: [
    chapter(
      'management',
      's13-05-personal-operational-and-strat',
      /Personal, Operational/,
      '工作中经常联系的人、提供支持的人和带来新信息的人，分别是谁？',
    ),
    page(
      'Paul Graham',
      'https://paulgraham.com/disagree.html',
      /How to Disagree/i,
      '与人意见不同时，怎样把讨论带回对方真正提出的论点？',
      'body',
    ),
  ],
  认知偏差与决策: [
    page(
      'Farnam Street',
      'https://fs.blog/confirmation-bias/',
      /Confirmation Bias/i,
      '信息越多就越客观吗？看看自己有没有主动寻找反证。',
    ),
    chapter(
      'management',
      's15-03-faulty-decision-making',
      /Faulty Decision/,
      '决定继续投入之前，分清已经付出的代价和下一步的选择。',
    ),
  ],
  概率与风险管理: [
    page(
      '动手学深度学习',
      'https://zh.d2l.ai/chapter_preliminaries/probability.html',
      /概率/,
      '从随机试验开始理解概率，留意样本频率和真实概率的区别。',
      'main,article,body',
    ),
    chapter(
      'finance',
      's08-05-evaluating-risk',
      /Evaluating Risk/,
      '把几种可能结果和各自概率排在一起看。',
    ),
    page(
      'Seeing Theory · Brown University',
      'https://seeing-theory.brown.edu/basic-probability/index.html',
      /Basic Probability/i,
      '用互动例子区分一次结果与反复试验的频率。',
      'body',
    ),
    chapter(
      'finance',
      's16-04-diversification-return-with-le',
      /Diversification/,
      '同样持有多项资产，为什么分散风险的效果会不同？',
    ),
  ],
  心理学与人性: [
    page(
      '世界卫生组织',
      'https://www.who.int/zh/news-room/fact-sheets/detail/mental-health-strengthening-our-response',
      /精神卫生|心理健康/,
      '观察心理健康怎样受到个人处境、身边关系和社会条件的共同影响。',
      'article.sf-detail-body-wrapper',
    ),
    page(
      'OpenStax · Psychology 2e',
      'https://openstax.org/books/psychology-2e/pages/12-4-conformity-compliance-and-obedience',
      /Obedience/i,
      '把从众、顺从和服从分开，观察他人的存在如何改变判断。',
      'main,article,body',
    ),
    chapter(
      'social',
      's10-01-the-many-varieties-of-conformi',
      /Varieties of Conformity/,
      '顺应大家的选择，究竟是相信他们更了解情况，还是想被接纳？',
    ),
    page(
      'Simply Psychology',
      'https://www.simplypsychology.org/asch-conformity.html',
      /Asch/i,
      '从实验设置与局限读懂从众。',
    ),
  ],
  商业模式与赚钱逻辑: [
    chapter(
      'business',
      's13-03-pricing-a-product',
      /Pricing a Product/,
      '价格怎样同时受成本、竞争与顾客意愿影响？',
    ),
    page(
      'Paul Graham',
      'https://paulgraham.com/ds.html',
      /Do Things That Don.t Scale/i,
      '从早期客户怎样找来，理解生意起步时那些无法自动化的工作。',
      'body',
    ),
  ],
  职业与收入提升: [
    chapter(
      'finance',
      's22-01-choosing-a-job',
      /Choosing a Job/,
      '比较两份工作时，把薪资、福利和生活条件放在一起。',
    ),
    page(
      'Paul Graham',
      'https://paulgraham.com/love.html',
      /How to Do What You Love/i,
      '兴趣、认可和收入发生冲突时，如何辨别自己真正愿意投入的工作？',
      'body',
    ),
  ],
  法律与权益保护: [
    page(
      '中国政府网',
      'https://www.gov.cn/zhengce/content/202403/content_6940158.htm',
      /消费者权益保护法实施条例/,
      '从自动续费、预付消费和争议处理等日常问题回查中国法规原文。',
      '.pages_content,#UCAP-CONTENT',
    ),
    chapter(
      'law',
      's30-02-consumer-protection-laws-and-d',
      /Consumer Protection/,
      '美国历史教材案例，适合比较消费者信贷制度，不能据此判断今天的国内权益。',
    ),
  ],
  信息获取与辨别: [
    page(
      'FactCheck.org',
      'https://www.factcheck.org/2016/11/how-to-spot-fake-news/',
      /Spot Fake News/i,
      '从消息出处、日期和原始证据检查一条新闻。',
      'article,.entry-content',
    ),
    chapter(
      'writing',
      's09-04-ethics-plagiarism-and-reliable',
      /Reliable Sources/,
      '怎样从作者、出处和引用关系判断资料能不能用？',
    ),
    page(
      'Purdue OWL',
      'https://owl.purdue.edu/owl/research_and_citation/conducting_research/evaluating_sources_of_information/evaluating_sources_general_guidelines.html',
      /Evaluating Sources|General Guidelines/i,
      '读一则说法时，先检查信息是否足够新、证据是否直接。',
      '.main-content,.content,main',
    ),
  ],
  沟通与谈判: [
    page(
      'Harvard · Program on Negotiation',
      'https://www.pon.harvard.edu/daily/negotiation-skills-daily/what-is-negotiation/',
      /What Is Negotiation/i,
      '把双方利益和谈不成时的替代方案分开考虑。',
      'article,.entry-content,.post',
    ),
    chapter(
      'writing',
      's07-05-listening-and-reading-for-unde',
      /Listening and Reading/,
      '听完对方的话，怎样确认自己理解了对方的意思？',
    ),
  ],
  生活消费与产品选择: [
    page(
      '美国能源部',
      'https://www.energy.gov/energysaver/led-lighting',
      /LED Lighting/i,
      '买灯泡时，哪些长期使用差别值得比较？',
      'body',
    ),
    page(
      '美国能源信息署',
      'https://www.eia.gov/energyexplained/use-of-energy/homes.php',
      /in homes|households|home energy/i,
      '比较住宅日常能耗的组成，注意案例以美国家庭为主。',
      'body',
    ),
    chapter(
      'finance',
      's12-01-consumer-purchases',
      /Consumer Purchases/,
      '买东西以前如何比较替代品和真正要付的成本？',
    ),
    page(
      'ENERGY STAR',
      'https://www.energystar.gov/products/refrigerators',
      /Refrigerators/i,
      '以冰箱为例，比一比容量和使用成本。',
    ),
    chapter(
      'finance',
      's12-02-a-major-purchase-buying-a-car',
      /Buying a Car/,
      '拿买车做例子，列出一次性支出以外的长期成本。',
    ),
  ],
  真实失败案例: [
    chapter(
      'management',
      's15-01-case-in-point-bernard-ebbers-c',
      /WorldCom/,
      '世通公司的决策中，哪些信息和激励值得回头看？',
    ),
    page(
      'Cloudflare',
      'https://blog.cloudflare.com/details-of-the-cloudflare-outage-on-july-2-2019/',
      /outage/i,
      '回到一次服务中断现场，按时间线看发布与恢复决策。',
    ),
  ],
  历史中的现实经验: [
    page(
      'Federal Reserve History',
      'https://www.federalreservehistory.org/essays/banking-panics-1930-31',
      /Banking Panics/,
      '银行信心危机怎样从一家机构传导到另一家？',
      'body',
    ),
    chapter(
      'history',
      's09-04-the-crash-from-decadence-to-de',
      /The Crash/,
      '从繁荣走向萧条的过程中，家庭与企业各自看到了什么？',
    ),
  ],
};
export const jobs = Object.entries(topics).flatMap(([topic, entries]) =>
  entries.map((entry) => ({ ...entry, topic })),
);

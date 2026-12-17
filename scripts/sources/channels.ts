// Each rule needs both an editorial question and evidence in the page itself.
type Rule = [topic: string, headline: RegExp, body: RegExp, reason: string, guide: string];
export interface Channel {
  publisher: string;
  url: string;
  kind: 'rss' | 'atom' | 'directory';
  path: RegExp;
  selector: string;
  rules: Rule[];
  textbook?: boolean;
  heading?: string;
}

function textbook(book: string, rules: Rule[]): Channel {
  return {
    publisher: 'Saylor Academy · ' + book,
    url: 'https://saylordotorg.github.io/text_' + book + '/',
    kind: 'directory',
    path: /^s\d+-(?!00-)\d+-[a-z0-9-]+\.html$/,
    selector: '#book-content',
    textbook: true,
    rules,
  };
}

export const channels: Channel[] = [
  {
    publisher: '香港投资者及理财教育委员会',
    url: 'https://www.ifec.org.hk/web/sc/investment/investment-products/funds/index.page',
    kind: 'directory',
    path: /^\/web\/sc\/investment\/investment-products\/funds\/basics\/[a-z_-]+\.page$/,
    selector: '.main-content-page-body',
    heading: '.main-content-page-body h1',
    rules: [
      [
        '基金',
        /^计算基金的价值$/,
        /资产净值/,
        '香港投教 · 净值计算',
        '从资产和负债算到每份净值。有人大额赎回时，交易成本由谁承担？',
      ],
      [
        '基金',
        /^基金收费$/,
        /持续费用/,
        '香港投教 · 费用拆解',
        '把一次性交易费用和每年持续扣除的费用分开，试算不同持有期的差异。',
      ],
    ],
  },
  {
    publisher: 'Our World in Data',
    url: 'https://ourworldindata.org/atom.xml',
    kind: 'atom',
    path: /^\/[a-z0-9-]+$/,
    selector: 'article',
    rules: [
      [
        '信息获取与辨别',
        /AI.*(transparency|metric|measurement)/i,
        /data|measure/i,
        '数据分析 · AI 透明度',
        '用什么指标可以检验企业的公开承诺？留意数据缺口和统计口径。',
      ],
      [
        'AI',
        /about AI|AI adoption|using AI/i,
        /survey|respondents/i,
        '调查数据 · AI 使用和态度',
        '谁参加了调查？换一种提问方式，结论还成立吗？',
      ],
      [
        '世界与社会运行规则',
        /development aid|income inequality|social mobility/i,
        /income|countries|aid/i,
        '数据分析 · 资源分配',
        '沿着数据来源看统计对象，哪些人或地区没有被计入？',
      ],
    ],
  },
  {
    publisher: 'Investor.gov',
    url: 'https://www.investor.gov/introduction-investing/investing-basics/investment-products',
    kind: 'directory',
    path: /^\/introduction-investing\/investing-basics\/investment-products\//,
    selector: 'article .field--name-body',
    rules: [
      [
        '基金',
        /^Index Funds$/i,
        /benchmark|track|expense/i,
        '监管机构投教 · 指数跟踪',
        '同一指数的两只基金，为何实际回报会有差距？找找费用和跟踪方式。',
      ],
      [
        '基金',
        /^Exchange-Traded Funds \(ETFs\)$/i,
        /net asset value|market price/i,
        '监管机构投教 · 交易机制',
        '交易价格和每份净值分别怎样形成？哪些机制只适用于美国市场？',
      ],
      [
        '基金',
        /^Money Market Funds$/i,
        /liquidity|risk/i,
        '监管机构投教 · 流动性风险',
        '货币市场基金与存款的保障和赎回条件有什么差别？',
      ],
    ],
  },
  {
    publisher: 'FINRA',
    url: 'https://www.finra.org/investors/investing/investment-products',
    kind: 'directory',
    path: /^\/investors\/investing\/investment-products\/[a-z-]+$/,
    selector: 'main',
    rules: [
      [
        '基金',
        /^Exchange-Traded Funds and Products$/i,
        /ETFs?|net asset value/i,
        '美国行业自律组织投教 · 产品结构',
        '基金与其他场内交易产品有哪些结构差异？如何从说明书分辨？',
      ],
      [
        '股票',
        /^Stocks$/i,
        /shareholders?|ownership/i,
        '美国行业自律组织投教 · 股东权利',
        '普通股和优先股各有什么权利？公司清算时，股东排在哪里？',
      ],
    ],
  },
  {
    publisher: '澳大利亚储备银行',
    url: 'https://www.rba.gov.au/education/resources/explainers/',
    kind: 'directory',
    path: /^\/education\/resources\/explainers\/[a-z0-9-]+\.html$/,
    selector: 'body',
    rules: [
      [
        '金融',
        /Inflation and its Measurement/i,
        /basket|CPI/i,
        '央行课堂 · 物价统计',
        '用什么篮子衡量物价？为什么你的生活成本变化与公布的通胀率不同？',
      ],
      [
        '金融',
        /Causes of Inflation/i,
        /supply|demand/i,
        '央行课堂 · 价格机制',
        '同是涨价，怎样区分需求增加和供给收缩？',
      ],
      [
        '金融',
        /Bonds and the Yield Curve/i,
        /maturity|yield/i,
        '央行课堂 · 利率期限',
        '同一发行人的债券为什么有不同利率？试着按还款期限画一条曲线。',
      ],
      [
        '真实失败案例',
        /Global Financial Crisis/i,
        /mortgage|housing/i,
        '央行回顾 · 金融危机',
        '从一笔房贷出发，哪些环节把损失传到了其他机构？另核历史数据。',
      ],
    ],
  },
  {
    publisher: '英格兰银行',
    url: 'https://www.bankofengland.co.uk/explainers',
    kind: 'directory',
    path: /^\/explainers\/[a-z-]+$/,
    selector: 'main',
    rules: [
      [
        '金融',
        /^What are interest rates\?/i,
        /borrow|mortgage/i,
        '央行问答 · 利率传导',
        '政策利率改变后，固定和浮动利率贷款何时受影响？',
      ],
      [
        '金融',
        /^What is inflation\?/i,
        /prices/i,
        '央行问答 · 购买力',
        '一笔钱明年还能买到同样多的东西吗？比较价格水平和涨幅。',
      ],
    ],
  },
  {
    publisher: '世界卫生组织',
    url: 'https://www.who.int/zh/news-room/fact-sheets',
    kind: 'directory',
    path: /^\/zh\/news-room\/fact-sheets\/detail\/[a-z-]+$/,
    selector: 'article.sf-detail-body-wrapper',
    rules: [
      [
        '养生健身',
        /^腰痛$/,
        /腰痛/,
        '中文概况 · 日常活动',
        '看清适用人群，哪些日常活动与功能恢复有关？个体症状需另行评估。',
      ],
      ['养生健身', /糖与龋齿/, /游离糖/, '中文概况 · 口腔健康', '读饮料配料表时，哪些成分属于游离糖？'],
      [
        '养生健身',
        /健康素养/,
        /信息/,
        '中文概况 · 医疗信息',
        '就医前如何整理问题，哪些信息需要请专业人士解释？',
      ],
      [
        '养生健身',
        /高温与健康/,
        /高温/,
        '中文概况 · 环境风险',
        '比较不同工作条件，谁更容易受到热暴露影响？',
      ],
    ],
  },
  {
    publisher: 'Simon Willison',
    url: 'https://simonwillison.net/atom/everything/',
    kind: 'atom',
    path: /^\/\d{4}\/\w+\/\d+\/[\w-]+\/$/,
    selector: '.entryPage,article',
    rules: [
      [
        'AI',
        /\blocal LLMs?\b/i,
        /model|inference/i,
        '开发者实测 · 本地模型',
        '任务需要哪些数据和硬件？复现时记录等待时间和纠错成本。',
      ],
      [
        'AI',
        /\b(using|running|building|how|help)\b.*\b(agents?|llms?|language models?)\b/i,
        /\bagents?\b|\bLLMs?\b|language model/i,
        '开发者实测 · 工作流程',
        '找出交给模型的具体步骤。哪些结果可以用独立方法核对？',
      ],
    ],
  },
  {
    publisher: 'Social Life Project',
    url: 'https://www.sociallifeproject.org/rss/',
    kind: 'rss',
    path: /^\/[a-z0-9-]+\/$/,
    selector: 'article',
    rules: [
      [
        '世界与社会运行规则',
        /seating|bench|public space|town life|park\b/i,
        /people|public space|community/i,
        '街区观察 · 公共空间',
        '照片中谁停下来了，谁只能路过？找一个可以验证作者解释的反例。',
      ],
    ],
  },
  {
    publisher: 'Paul Graham',
    url: 'https://paulgraham.com/articles.html',
    kind: 'directory',
    path: /^\/[a-z0-9]+\.html$/,
    selector: 'body',
    rules: [
      [
        '职业与收入提升',
        /^How to (Do Great Work|Work Hard)$/i,
        /work|practice/i,
        '个人经验 · 工作方法',
        '把作者的方法拆成可试一周的小动作，哪些需要足够的时间自主权？',
      ],
      [
        '商业模式与赚钱逻辑',
        /^How to Get Startup Ideas$/i,
        /users|customers/i,
        '创业者经验 · 需求识别',
        '什么迹象说明用户真有这个问题？付费意愿还需要什么证据？',
      ],
      [
        '真实失败案例',
        /^The 18 Mistakes That Kill Startups$/i,
        /founders|customers/i,
        '创业者复盘 · 失败条件',
        '哪些选择在事前已有可见风险，哪些是事后才知道的？',
      ],
    ],
  },
  textbook('a-history-of-the-united-states-vol-2', [
    [
      '历史中的现实经验',
      /^The First New Deal/i,
      /unemployment|banks/i,
      '历史教材 · 政策效果',
      '当时首先要解决什么困难？分别寻找政策目标和实际结果的证据。',
    ],
    [
      '历史中的现实经验',
      /^Second New Deal/i,
      /labor|security/i,
      '历史教材 · 政策分歧',
      '哪些群体支持或反对改革？分别考虑他们的收益和成本。',
    ],
  ]),
  textbook('business-law-and-the-legal-environment-v1.0-a', [
    [
      '法律与权益保护',
      /^Warranties$/i,
      /warranty|warranties/i,
      '美国法律教材 · 品质承诺',
      '广告、书面保修、法定责任如何区分？仅用于比较概念，另核当地现行法律。',
    ],
    [
      '法律与权益保护',
      /^Contract Formation$/i,
      /contract/i,
      '美国法律教材 · 合意',
      '哪些行为会被理解为接受条件？查清案例中的适用法和交易类型。',
    ],
  ]),
  textbook('personal-finance', [
    [
      '生活消费与产品选择',
      /^Identify the Product and the Market$/i,
      /home|housing/i,
      '消费教材 · 居住需求',
      '看房时如何区分不能妥协的需求和可以替代的偏好？只读选房方法。',
    ],
    [
      '股票',
      /^Comparing and Analyzing Financial Statements$/i,
      /ratio|cash flow/i,
      '教材算例 · 财报比较',
      '把两期财报换算成比例，哪些变化值得回到原始报表追问？',
    ],
    [
      '概率与风险管理',
      /^Measuring Return and Risk$/i,
      /probability|deviation/i,
      '教材算例 · 风险度量',
      '平均数相同的两组收益，波动会有多大差别？',
    ],
    [
      '金融',
      /^Investor Behavior$/i,
      /bias/i,
      '教材案例 · 认知偏差',
      '哪些信息会让人高估自己的判断？这类金融案例需专项核实。',
    ],
    [
      '金融',
      /^Investment Information$/i,
      /source|analysis/i,
      '教材案例 · 财经资料',
      '一条财经结论来自原始报告还是二次解读？留意作者利益关系。',
    ],
  ]),
  textbook('principles-of-management-v1.1', [
    [
      '认知偏差与决策',
      /^Decision Making in Groups$/i,
      /groupthink|consensus/i,
      '教材案例 · 集体决策',
      '会议里的一致意见是怎么形成的？哪一步适合先让人独立判断？',
    ],
    [
      '沟通与谈判',
      /^Communication Barriers$/i,
      /feedback|filter|listening/i,
      '教材案例 · 沟通障碍',
      '一条消息经过几层转述后丢了什么？试着设计一句核对问题。',
    ],
    [
      '人情世故',
      /^Group Dynamics$/i,
      /norms|roles/i,
      '教材案例 · 群体规范',
      '同一件事为什么有人主动做、有人等分派？看角色和默认分工。',
    ],
  ]),
  textbook('principles-of-social-psychology', [
    [
      '人情世故',
      /^Close Relationships:/i,
      /trust|support/i,
      '社会心理学教材 · 关系维护',
      '长期关系中，人们如何解读彼此的支持和付出？注意研究人群。',
    ],
    [
      '心理学与人性',
      /^Ingroup Favoritism and Prejudice$/i,
      /ingroup|outgroup/i,
      '社会心理学教材 · 群体偏好',
      '同样的行为来自自己人和外人，判断是否改变？',
    ],
    [
      '人情世故',
      /^Improving Group Performance$/i,
      /group|team/i,
      '社会心理学教材 · 协作',
      '如何让分工更清楚，同时给不同意见留出空间？',
    ],
  ]),
  textbook('exploring-business-v2.0', [
    [
      '商业模式与赚钱逻辑',
      /^What Is an Entrepreneur\?$/i,
      /risk|business/i,
      '商业教材 · 创业动机',
      '承担风险的人如何获得回报？哪些资源必须先投入？',
    ],
    [
      '股票',
      /^Financial Statement Analysis$/i,
      /ratios?|balance sheet/i,
      '商业教材 · 报表解读',
      '对照资产负债表和利润表，盈利与偿债能力各看什么？',
    ],
  ]),
  textbook('business-communication-for-success', [
    [
      '信息获取与辨别',
      /^Making an Argument$/i,
      /evidence|reasoning/i,
      '写作教材 · 论据',
      '圈出结论和支持它的证据，中间省略了哪项前提？',
    ],
    [
      '沟通与谈判',
      /^Group Problem Solving$/i,
      /solution|problem/i,
      '写作教材 · 共同解决问题',
      '讨论方案之前，如何确认双方在解决同一个问题？',
    ],
  ]),
];

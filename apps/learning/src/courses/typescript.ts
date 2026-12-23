import type { LearningCourse } from './types';

export const TYPESCRIPT_PROGRESS_STORAGE_KEY = 'ol:learn:typescript:v1';
export const TS_MAIN_VIDEO_URL = 'https://www.bilibili.com/video/BV1Xy4y1v7S2/';
export const TS_JS_VIDEO_URL = 'https://www.bilibili.com/video/BV1ay4y1r78B/';
export const TS_HTML_CSS_VIDEO_URL = 'https://www.bilibili.com/video/BV14J4114768/';

export const typescriptCourse: LearningCourse = {
  slug: 'typescript',
  languageLabel: 'TypeScript',
  storageKey: TYPESCRIPT_PROGRESS_STORAGE_KEY,
  pageTitle: 'TypeScript 学习与自测 · 编程学习',
  pageDescription:
    '面向 Java 开发者的 HTML/CSS 速览前置、JavaScript 运行时核心、TypeScript 类型系统、Vue 3 与 React 核心机制（以读懂原理和审阅 AI 生成代码为主）及同页自测题库，进度保存在本机。',
  overview: {
    kickerLabel: '课程与题库',
    title: 'HTML/CSS、JS/TS 与 Vue 3 / React 核心阅读',
    deck: '从原生订单表单到 Vue 3 和 React 订单查询，抓住同一个本质：状态变了，界面怎么同步更新。读懂两套心智模型，就能全面理解并审阅 AI 生成的前端代码。',
    background: 'Java 背景切入 · HTML/CSS + JS + TS + Vue 3 / React',
    studyNote: '按专题顺序自主推进，按需选看与自测',
    goal: '能看懂前端仓库里的 HTML/CSS 页面、JavaScript 异步与事件代码、TypeScript 类型定义与 `tsconfig.json`，并全面理解 Vue 3 与 React 的核心更新机制、组件通信、副作用清理和工程入口；编码交给 AI 时，能读懂改动意图并识别状态、竞态、渲染与安全风险。',
    answerFramework: ['先结论', '再机制', '给例子', '讲限制', '回应追问'],
    boundaries: [
      'HTML/CSS 部分定位为“读懂真实项目的前置导览”，仅覆盖结构、语义、表单、选择器、盒模型、Flex/Grid 与 DOM 交互，不是完整网页设计或 UI 切图课程。',
      'Vue 3 与 React 模块定位为“能看懂、能全面理解、能审阅 AI 代码”，全部标注为「熟悉」或「了解」，不要求脱离文档手写完整前端应用，重点落在更新机制、数据流与高频缺陷识别。',
      '服务端渲染与全栈框架（Nuxt、Next.js、React Server Components）仅提供概念边界与识别线索，不展开完整工程配置课程。',
      '视频链接按具体知识点直达对应分 P，只作辅助速览；旧版构建工具、`tsconfig` 或早期框架示例请以 MDN、TypeScript、Vue 与 React 官方文档为准。',
      '本页题库为结合官方文档与公开题单整理改编和补充的自测要点，供口答自测核对，不代表任何特定公司的真题或频率统计。',
    ],
  },
  mainVideoLabel: 'Bilibili 课程 · TypeScript 基础',
  mainVideoAriaPrefix: '打开 Bilibili TypeScript 参考视频',
  backupVideoLabel: 'Bilibili 课程 · 前置与 JS',
  resourcesHeading: '视频课程与官方文档',
  resourcesMeta: '按专题选看视频或查阅官方文档，行为以各官方手册为准',
  resources: [
    {
      category: 'main-video',
      tag: '主选 · 类型声明 / 接口 / 泛型',
      title: '尚硅谷 · TypeScript 入门教程（Bilibili）',
      url: TS_MAIN_VIDEO_URL,
      note: '选看 P3 TS 类型声明、P19 接口、P21 泛型；早期 webpack 或编译配置演示仅作概念参考，以当前 `tsconfig` 文档为准。',
    },
    {
      category: 'backup-video',
      tag: '前置 · HTML / CSS 结构与盒模型',
      title: '黑马 pink 老师 · HTML/CSS 教程（Bilibili）',
      url: TS_HTML_CSS_VIDEO_URL,
      note: '只按需选看 P9 HTML 基本结构、P45 表单域、P67 类选择器、P138 盒子模型，无需通看切图实战。',
    },
    {
      category: 'backup-video',
      tag: '核心 · JS 箭头函数 / 解构 / Promise / 模块',
      title: '小马哥老师 · JavaScript 进阶教程（Bilibili）',
      url: TS_JS_VIDEO_URL,
      note: '选看 P6 箭头函数 this、P7 解构、P17 Promise、P23 模块化；旧版打包器或 Babel 配置请结合现代 ESM 理解。',
    },
    {
      category: 'official',
      title: 'MDN HTML 文档（中文）',
      url: 'https://developer.mozilla.org/zh-CN/docs/Web/HTML',
      note: '查阅语义标签、属性、链接与表单控件的浏览器默认行为。',
    },
    {
      category: 'official',
      title: 'MDN CSS 文档（中文）',
      url: 'https://developer.mozilla.org/zh-CN/docs/Web/CSS',
      note: '核对选择器优先级、层叠规则、盒模型、Flexbox、Grid 与媒体查询。',
    },
    {
      category: 'official',
      title: 'MDN JavaScript 指南（中文）',
      url: 'https://developer.mozilla.org/zh-CN/docs/Web/JavaScript',
      note: '核验作用域、闭包、`this`、原型链、Promise、事件循环与模块机制。',
    },
    {
      category: 'official',
      title: 'MDN DOM 接口参考',
      url: 'https://developer.mozilla.org/zh-CN/docs/Web/API/Document_Object_Model',
      note: '理解 JS/TS 如何查询节点、监听事件和修改属性/样式。',
    },
    {
      category: 'official',
      title: 'TypeScript for Java/C# Programmers（官方手册）',
      url: 'https://www.typescriptlang.org/docs/handbook/typescript-in-5-minutes-oop.html',
      note: '直接从 Java/C# 视角对照结构化类型、擦除与对象写法。',
    },
    {
      category: 'official',
      title: 'TypeScript Handbook 官方手册',
      url: 'https://www.typescriptlang.org/docs/handbook/intro.html',
      note: '系统了解静态类型层与 JavaScript 的关系，以及类型擦除理念。',
    },
    {
      category: 'official',
      title: 'TypeScript Handbook · Object Types',
      url: 'https://www.typescriptlang.org/docs/handbook/2/objects.html',
      note: '查阅 `interface`/`type`、可选/只读属性与结构化对象类型定义。',
    },
    {
      category: 'official',
      title: 'TSConfig Reference',
      url: 'https://www.typescriptlang.org/tsconfig/',
      note: '核对 `strict`、`strictNullChecks`、`module`、`moduleResolution`、`noEmit` 等关键编译选项。',
    },
    {
      category: 'official',
      title: 'Vue 3 官方中文文档 · 响应式基础',
      url: 'https://cn.vuejs.org/guide/essentials/reactivity-fundamentals.html',
      note: '核对 `ref`、`reactive` 与基于 `Proxy` 的响应式追踪机制。',
    },
    {
      category: 'official',
      title: 'Vue 3 官方中文文档 · 计算属性',
      url: 'https://cn.vuejs.org/guide/essentials/computed.html',
      note: '区分有缓存的 `computed` 派生状态与普通方法调用。',
    },
    {
      category: 'official',
      title: 'Vue 3 官方中文文档 · 侦听器',
      url: 'https://cn.vuejs.org/guide/essentials/watchers.html',
      note: '查阅 `watch` 与 `watchEffect` 的触发时机、依赖追踪与清理回调。',
    },
    {
      category: 'official',
      title: 'Vue 3 官方中文文档 · 响应式 Props 解构',
      url: 'https://cn.vuejs.org/guide/components/props.html#reactive-props-destructure',
      note: '查阅 Vue 3.5+ 响应式 `defineProps` 解构规则，以及传给 `watch` 时须包成 getter 的注意点。',
    },
    {
      category: 'official',
      title: 'Vue 3 官方中文文档 · 组合式函数',
      url: 'https://cn.vuejs.org/guide/reusability/composables.html',
      note: '理解 `useXxx` 如何封装与复用带响应式状态和生命周期清理的逻辑。',
    },
    {
      category: 'official',
      title: 'Vue Router 官方中文文档',
      url: 'https://router.vuejs.org/zh/',
      note: '阅读 SPA 路由映射、动态参数、路由嵌套与导航守卫语义。',
    },
    {
      category: 'official',
      title: 'Pinia 官方文档',
      url: 'https://pinia.vuejs.org/',
      note: '理解 Vue 3 官方推荐状态库（`defineStore`、`state`/`getters`/`actions` 与 `storeToRefs`）。',
    },
    {
      category: 'official',
      title: 'React 官方中文文档',
      url: 'https://zh-hans.react.dev/',
      note: '核对 JSX、组件渲染、Rules of React、Context、React Compiler 与升级说明。',
    },
    {
      category: 'official',
      title: 'React 官方中文文档 · useState',
      url: 'https://zh-hans.react.dev/reference/react/useState',
      note: '理解状态快照、不可变更新与函数式更新队列。',
    },
    {
      category: 'official',
      title: 'React 官方中文文档 · useEffect',
      url: 'https://zh-hans.react.dev/reference/react/useEffect',
      note: '区分外部系统同步、依赖数组、清理函数与竞态防护。',
    },
    {
      category: 'official',
      title: 'React Router 官方文档',
      url: 'https://reactrouter.com/',
      note: '对照阅读 React 生态的 URL 路由、嵌套布局与参数读取。',
    },
    {
      category: 'official',
      title: 'TanStack Query 官方文档',
      url: 'https://tanstack.com/query',
      note: '理解服务端缓存状态（loading/error/缓存失效/请求去重）与手写 `useEffect` 拉数的区别。',
    },
    {
      category: 'official',
      title: 'Zustand 官方文档',
      url: 'https://zustand.docs.pmnd.rs/',
      note: '阅读常见的轻量客户端 UI 状态库写法。',
    },
    {
      category: 'official',
      title: 'Vite 官方文档',
      url: 'https://vite.dev/',
      note: '查阅现代 Vue / React 项目的本地开发服务器、代理、环境变量与生产构建入口。',
    },
    {
      category: 'community',
      title: 'SegmentFault · TypeScript 面试中的接口数据校验',
      url: 'https://segmentfault.com/a/1190000048128569',
      note: '对照 Q22、Q25、Q36，检查接口数据时如何从 `unknown` 收窄到可以使用的类型。',
    },
    {
      category: 'community',
      title: 'GitHub · TypeScript Interview Questions and Answers',
      url: 'https://github.com/Iqbal0786/typescript-interview-questions-and-answers',
      note: '对照 Q25、Q29、Q31，练习解释 `any`、`unknown`、类型别名、接口与泛型。',
    },
    {
      category: 'community',
      title: 'GitHub：teamonn/interview-guide-for-FEE',
      url: 'https://github.com/teamonn/interview-guide-for-FEE',
      note: '参考交集主题：JS `Promise` 与事件循环（对应本地 Q16、Q18、Q35）。题面与答案已结合 MDN 自行改编并补充，并非企业真题或频率统计。',
    },
    {
      category: 'community',
      title: 'Front End Interview Handbook：Trivia',
      url: 'https://www.frontendinterviewhandbook.com/trivia',
      note: '辅助参考交集主题：HTML/CSS 选择器与盒模型、DOM 事件、JS 比较与 `this`/闭包（对应本地 Q3、Q5、Q7、Q9、Q10、Q12、Q13）。题面与答案已自行改编并补充，并非企业真题或频率统计。',
    },
  ],
  roadmapHeading: '专题阅读路线',
  roadmapMeta: '勾选完成状态自动保存在本机浏览器',
  modules: [
    {
      id: 'ts-mod-1',
      title: '模块一 · HTML/CSS 读项目前置速览',
      focus: '用简短篇幅熟悉真实项目里最常碰到的标记结构、样式规则和 DOM 挂钩，不展开网页设计细节。',
      checkpoint: {
        title: 'HTML/CSS 导览自检',
        criteria: [
          '打开一个简单网页源码，能说出语义结构、表单提交字段、链接行为以及样式为何生效或被覆盖。',
          '能用浏览器开发者工具看懂盒模型、Flex/Grid 排布，并找到 JS/TS 操作该节点用的选择器或 `data-*` 属性。',
        ],
      },
      topics: [
        {
          id: 'ts-01',
          code: 'TS-01',
          title: '文档骨架、语义元素与常见属性',
          summary: '认识 `<!doctype html>`、`head`/`body`、`header`/`nav`/`main`/`section`/`article`/`footer`，以及 `id`、`class`、`data-*` 和 `aria-*` 属性。',
          proficiency: '必会',
          contexts: ['项目常见'],
          pitfall: '用 `<div>` 绑定点击事件代替 `<button>`，会导致键盘聚焦和无障碍行为缺失；忽略 `data-*` 往往会让 JS 交互逻辑断链。',
          codeExample: {
            language: 'html',
            caption: '语义结构与 data-* 钩子（省略 <!doctype html>、<html> 与 <head>）',
            code: `<main>
  <section class="order-panel" data-order-id="42" aria-label="订单查询">
    <h1>订单查询</h1>
    <!-- TS-02 的表单与 TS-05 的状态输出挂在此容器内 -->
  </section>
</main>`,
          },
          videoLinks: [
            { label: 'pink老师 P9 · HTML 基本结构', url: 'https://www.bilibili.com/video/BV14J4114768/?p=9' },
          ],
          tasks: ['在任意 HTML 源码中找出语义地标标签与 `data-*` 交互钩子', '区分 `id`（页面唯一）与 `class`（可复用样式/分组）'],
          questions: ['Q1', 'Q2'],
        },
        {
          id: 'ts-02',
          code: 'TS-02',
          title: '链接、表单与基础交互语义',
          summary: '看懂 `<a href>`、`<form action method>`、`<label for>`、`<input name type>` 以及 `<button type="button|submit">` 的默认行为。',
          proficiency: '必会',
          contexts: ['项目常见'],
          pitfall: '表单里的 `<button>` 默认 `type="submit"`，不显式写成 `type="button"` 可能会意外触发表单提交与整页刷新。',
          codeExample: {
            language: 'html',
            caption: '与 TS-03/04/05 配套的订单查询表单（省略外层 <main>）',
            code: `<form id="order-form" class="order-form">
  <label for="order-id">订单号</label>
  <input id="order-id" class="field-input" name="orderId" value="42" />
  <button type="submit">查询</button>
  <button type="reset" id="reset-btn">重置</button>
  <p class="status" data-order-status aria-live="polite" hidden></p>
</form>`,
          },
          videoLinks: [
            { label: 'pink老师 P45 · 表单域', url: 'https://www.bilibili.com/video/BV14J4114768/?p=45' },
          ],
          tasks: ['对照一个登录/筛选表单找出每个字段的 `name`、`type` 与 `label` 关联', '理解 `rel="noreferrer"` / `target="_blank"` 等常见链接属性'],
          questions: ['Q2'],
        },
        {
          id: 'ts-03',
          code: 'TS-03',
          title: 'CSS 选择器、层叠（Cascade）与优先级',
          summary: '读懂元素/类/ID/属性/伪类选择器，理解样式冲突时“重要性 → 来源 → 优先级（Specificity）→ 出现顺序”的裁决规律。',
          proficiency: '必会',
          contexts: ['项目常见', '面试常问'],
          pitfall: '修改了一条样式却不生效，通常不是写错属性名，而是被更高优先级选择器或更靠后的规则覆盖了。',
          codeExample: {
            language: 'css',
            caption: '配套 TS-02 表单的类与状态选择器（省略配色变量定义）',
            code: `.field-input { border: 1px solid #bbb; }
.field-input:focus-visible { outline: 2px solid #2563eb; }
.order-form.is-loading .field-input { opacity: 0.6; }
.status.is-error { color: #b91c1c; }
.status[hidden] { display: none; }`,
          },
          videoLinks: [
            { label: 'pink老师 P67 · 类选择器', url: 'https://www.bilibili.com/video/BV14J4114768/?p=67' },
          ],
          tasks: ['比较 `.card .title` 与 `#header .title` 的优先级高低', '认识继承属性（如字体、颜色）与非继承属性（如边框、外边距）'],
          questions: ['Q3', 'Q4'],
        },
        {
          id: 'ts-04',
          code: 'TS-04',
          title: '盒模型、Flex / Grid 与响应式规则',
          summary: '掌握 `content`/`padding`/`border`/`margin`、`box-sizing: border-box`，认识一维布局 Flexbox、二维布局 Grid 以及 `@media` 断点。',
          proficiency: '熟悉',
          contexts: ['项目常见', '面试常问'],
          pitfall: '默认 `content-box` 下 `width` 不含 padding 和 border，容易撑爆容器；阅读 Tailwind/BEM 等命名时要分清是样式类还是 JS 选择钩子。',
          codeExample: {
            language: 'css',
            caption: '配套 TS-02 表单的盒模型与 Flex 排布',
            code: `.order-form {
  box-sizing: border-box; /* width 包含 padding 与 border */
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding: 12px;
}`,
          },
          videoLinks: [
            { label: 'pink老师 P138 · 盒子模型', url: 'https://www.bilibili.com/video/BV14J4114768/?p=138' },
          ],
          tasks: ['用开发者工具看懂一段 `display: flex` 与 `grid-template-columns` 页面结构', '识别项目里的类命名风格（如 BEM `.block__elem--mod` 或原子类）'],
          questions: ['Q5', 'Q6'],
        },
        {
          id: 'ts-05',
          code: 'TS-05',
          title: 'JS / TS 与 DOM 交互入口',
          summary: '了解 `document.querySelector`、`addEventListener`、`classList`、`dataset`、`hidden` 以及事件冒泡与事件委托。',
          proficiency: '必会',
          contexts: ['项目常见', '面试常问'],
          pitfall: '把用户可控字符串拼进 `innerHTML` 会引入 XSS 漏洞；更新纯文本应使用 `textContent`。',
          codeExample: {
            language: 'javascript',
            caption: '在表单加载之后执行，先用本地数据模拟一次查询',
            code: `const form = document.querySelector('#order-form');
const input = document.querySelector('#order-id');
const statusEl = document.querySelector('[data-order-status]');
if (!form || !input || !statusEl) {
  throw new Error('订单表单节点缺失');
}

form.addEventListener('submit', (event) => {
  event.preventDefault();               // 阻止整页刷新
  const id = input.value.trim();        // 默认输入 "42"
  const valid = /^[0-9]+$/.test(id);
  const found = valid && Number(id) === 42;
  statusEl.hidden = false;
  statusEl.classList.toggle('is-error', !found);
  if (!valid) {
    statusEl.textContent = '订单号应为数字';
    return;
  }
  statusEl.textContent = found ? '订单 42：已支付' : '未找到订单';
});

form.addEventListener('reset', () => {
  statusEl.hidden = true; // 输入框自动恢复为 HTML 中的 42
  statusEl.textContent = '';
  statusEl.classList.remove('is-error');
});`,
          },
          tasks: ['追踪一段事件监听代码，标出目标节点和状态切换属性', '分清 `event.target`（实际点击的子元素）与 `event.currentTarget`（绑定监听器的元素）'],
          questions: ['Q7', 'Q8'],
        },
      ],
    },
    {
      id: 'ts-mod-2',
      title: '模块二 · JavaScript 运行时核心',
      focus: 'TypeScript 最终会擦除类型变成 JavaScript 运行；必须先理解 JS 自身的作用域、`this`、原型与事件循环。',
      checkpoint: {
        title: 'JS 运行时自检',
        criteria: [
          '能准确判断一段涉及 `let`/`const`、闭包、`this` 丢失或 `Promise`/微任务的 JS 代码输出顺序。',
          '能说明浏览器与 Node 常见模块语法（ESM vs CommonJS）以及 `===` / truthiness 陷阱。',
        ],
      },
      topics: [
        {
          id: 'ts-06',
          code: 'TS-06',
          title: '变量声明、动态类型与 `===` vs `==`',
          summary: '理解 `let`/`const`/`var` 的作用域与暂时性死区（TDZ），区分原始类型与引用类型、`null` 与 `undefined` 以及隐式类型转换。',
          proficiency: '必会',
          contexts: ['面试常问', '项目常见'],
          javaContrast: '`const` 只锁定绑定不能重新赋值，不等同于深度不可变（对象属性仍可改），类似 Java `final` 引用。',
          pitfall: '`==` 会触发隐式类型转换（如 `0 == ""`）；`typeof null` 历史上返回 `"object"`。',
          codeExample: {
            language: 'typescript',
            caption: '解构、展开、可选链与空值合并（TS 短例）',
            code: `const order = { id: 42, coupon: null as { code: string } | null, discount: 0 };
const { id, ...rest } = order;           // 解构 + 展开剩余字段
const updated = { ...order, id: 43 };    // 浅拷贝并覆写字段
const code = rest.coupon?.code ?? 'NONE'; // 'NONE'（安全读取嵌套可选属性）
const fee = order.discount ?? 10;        // 0（区别于 || 会误覆盖 0 为 10）
// id === 42, updated.id === 43`,
          },
          videoLinks: [
            { label: '小马哥 P7 · 解构', url: 'https://www.bilibili.com/video/BV1ay4y1r78B/?p=7' },
          ],
          tasks: ['对照 `0`、`""`、`null`、`undefined`、`[]` 的布尔转换结果', '读懂浅拷贝 `{ ...obj }`、`[...arr]` 与可选链 `?.` / 空值合并 `??`（区别于 `||`）'],
          questions: ['Q9', 'Q10', 'Q11'],
        },
        {
          id: 'ts-07',
          code: 'TS-07',
          title: '闭包、`this` 绑定与箭头函数',
          summary: '理解词法作用域与闭包，掌握普通函数 `this` 取决于调用方式、而箭头函数捕获外层 `this` 的根本区别。',
          proficiency: '必会',
          contexts: ['面试常问', '项目常见', '深入追问'],
          javaContrast: 'Java 的绑定方法引用 `service::format` 记住了接收者。JS 写 `const f = service.format` 后再独立调用 `f()`，会丢失原接收者。可用 `service.format.bind(service)` 固定它。',
          pitfall: '把对象方法 `obj.handle` 直接传给 `addEventListener` 或 `setTimeout`，执行时容易出现 `this` 丢失。',
          codeExample: {
            language: 'javascript',
            caption: '普通函数丢失 this vs 箭头函数捕获外层 this（严格模式）',
            code: `const service = {
  prefix: 'ORDER',
  format(id) { return this.prefix + '-' + id; },
  formatArrow() { return (() => this.prefix + '-42')(); },
};
const detached = service.format;
// detached(42) -> TypeError（this 为 undefined）
console.log(service.formatArrow()); // 'ORDER-42'`,
          },
          videoLinks: [
            { label: '小马哥 P6 · 箭头函数 this', url: 'https://www.bilibili.com/video/BV1ay4y1r78B/?p=6' },
          ],
          tasks: ['复现并修复方法作为回调时的 `this` 丢失', '区分 `call`/`apply`/`bind` 的语义'],
          questions: ['Q12', 'Q13'],
        },
        {
          id: 'ts-08',
          code: 'TS-08',
          title: '原型链、Class 语法糖与数组常用方法',
          summary: '认识 JS 对象通过原型链查找属性、`class` 是原型之上的语法糖，并熟悉 `map`/`filter`/`reduce`/`find` 等不可变链式写法。',
          proficiency: '熟悉',
          contexts: ['面试常问', '项目常见'],
          javaContrast: 'Java 用类定义方法，JS 类的普通实例方法放在原型上。读数组处理时关注返回值，`map` 产生新数组，`sort` 和 `reverse` 会修改原数组。',
          pitfall: '对共享数组调用 `arr.sort()` 会直接破坏原顺序；不改原数组可用 ES2023 标准方法 `arr.toSorted()`（主流浏览器与 Node 20+ 均已支持）或先复制再排序。',
          codeExample: {
            language: 'typescript',
            caption: '箭头函数与数组不可变变换（TS 短例）',
            code: `const orders = [
  { id: 41, paid: false },
  { id: 42, paid: true },
  { id: 43, paid: true },
];
const paidIds = orders.filter((o) => o.paid).map((o) => o.id);
// paidIds = [42, 43]；原数组 orders 未被修改
const hit = orders.find((o) => o.id === 42); // { id: 42, paid: true } | undefined`,
          },
          tasks: ['标出常见数组方法中“返回新数组”与“原地修改”的两类方法', '读懂一段带解构赋值和对象展开的代码'],
          questions: ['Q14', 'Q15'],
        },
        {
          id: 'ts-09',
          code: 'TS-09',
          title: '事件循环、微任务与宏任务',
          summary: '建立 JS 单线程执行栈 + 任务队列心智模型，理解 `Promise.then`/`async-await`（微任务）与 `setTimeout`/I/O 回调（宏任务）的调度顺序。',
          proficiency: '必会',
          contexts: ['面试常问', '项目常见', '深入追问'],
          javaContrast: '不同于 Java 阻塞线程模型，JS 在主线程上靠事件循环驱动异步回调；同步长循环会直接冻结页面响应或 Node 服务。',
          pitfall: '误以为 `setTimeout(fn, 0)` 会比已 resolved 的 `Promise.then` 更早执行。',
          codeExample: {
            language: 'javascript',
            caption: '微任务优先于宏任务执行（纯 JS 可直接运行）',
            code: `console.log('1-sync');
setTimeout(() => console.log('4-macro'), 0);
Promise.resolve().then(() => console.log('3-micro'));
console.log('2-sync');
// 输出顺序：1-sync -> 2-sync -> 3-micro -> 4-macro`,
          },
          tasks: ['手写推演一段混合同步、`Promise` 和 `setTimeout` 的执行顺序', '理解浏览器渲染通常发生在微任务队列清空之后'],
          questions: ['Q16', 'Q17', 'Q35'],
        },
        {
          id: 'ts-10',
          code: 'TS-10',
          title: '`Promise`、`async/await` 与 `fetch` 边界',
          summary: '掌握 `Promise` 状态流转（pending → fulfilled/rejected）、`Promise.all`/`allSettled`、`async/await` 错误捕获，以及 `fetch` 不会因 HTTP 4xx/5xx 自动 reject。',
          proficiency: '必会',
          contexts: ['面试常问', '项目常见'],
          javaContrast: '`Promise` 接近 Java 的 `CompletableFuture`，`await` 是挂起当前异步函数并把后续逻辑包装成微任务继续执行。',
          pitfall: '在 `fetch()` 后直接 `await res.json()` 而不检查 `res.ok`；在 `for` 循环中串行 `await` 无关请求拖慢速度。',
          codeExample: {
            language: 'typescript',
            caption: '用 fetch 查询同源订单接口，先检查响应状态',
            code: `async function loadOrder(id: number): Promise<unknown> {
  const res = await fetch(\`/orders/\${id}\`);
  if (!res.ok) {                     // 404/500 不会自动进 catch
    throw new Error(\`HTTP \${res.status}\`);
  }
  return res.json();                 // 外层函数把结果约束为 unknown，调用方还须验证字段
}
// loadOrder(42) 在 200 时返回解析后 JSON；在 404 时抛 Error('HTTP 404')`,
          },
          videoLinks: [
            { label: '小马哥 P17 · Promise', url: 'https://www.bilibili.com/video/BV1ay4y1r78B/?p=17' },
            { label: '小马哥 P23 · 模块化', url: 'https://www.bilibili.com/video/BV1ay4y1r78B/?p=23' },
          ],
          tasks: ['区分 `Promise.all`（任一失败即 reject）与 `Promise.allSettled`（收集全部状态）', '确认项目使用的模块系统是 ESM（`import`/`export`）还是 CommonJS（`require`）'],
          questions: ['Q18', 'Q19', 'Q20'],
        },
      ],
    },
    {
      id: 'ts-mod-3',
      title: '模块三 · TypeScript 类型系统与工程边界',
      focus: '重点跨过 Java 名义类型与运行期类型检查的惯性思维，吃透 TS 的结构化类型与类型擦除。',
      checkpoint: {
        title: 'TS 类型系统自检',
        criteria: [
          '能向 Java 开发者清楚解释“类型擦除”和“结构化类型”分别会导致哪些真实项目隐患。',
          '能读懂项目中的 `interface`/`type`、联合类型收窄、泛型约束、常用工具类型以及 `tsconfig.json` 严格度配置。',
        ],
      },
      topics: [
        {
          id: 'ts-11',
          code: 'TS-11',
          title: '读懂类型标注、接口和类型擦除',
          summary: '读 `function load(id: number): Promise<Order>` 时，冒号分别标出参数和返回值。`Order[]` 表示订单数组，`note?: string` 表示字段可省略。`interface` 和 `as` 断言不会自动校验外部数据。',
          proficiency: '必会',
          contexts: ['面试常问', '项目常见', '深入追问'],
          javaContrast: 'Java 和 JavaScript 的类在运行时都能用 `instanceof` 检查。TypeScript 的 `interface` 只在类型检查时存在，不能写 `value instanceof Order` 来判断接口。',
          pitfall: '把 `await res.json()` 直接断言成 `Order` 可能掩盖缺失或类型错误的字段。先接成 `unknown`，在接口边界检查一次。',
          codeExample: {
            language: 'typescript',
            caption: '用运行时检查识别订单，比较合法数据与错误数据（TypeScript 4.9+）',
            code: `interface Order { id: number; status: string }
function isOrder(value: unknown): value is Order {
  return typeof value === 'object' && value !== null
    && 'id' in value && typeof value.id === 'number'
    && 'status' in value && typeof value.status === 'string';
}
const raw: unknown = JSON.parse('{"id": "oops"}');
console.log(isOrder(raw));                         // false
console.log(isOrder({ id: 42, status: 'paid' }));  // true`,
          },
          videoLinks: [
            { label: '尚硅谷 P3 · TS 类型声明', url: 'https://www.bilibili.com/video/BV1Xy4y1v7S2/?p=3' },
          ],
          tasks: ['对比 `tsc` 输出的 `.js` 文件，亲眼确认类型注解全部消失', '区分内部受控代码的类型注解与外部 JSON/表单边界的运行时校验'],
          questions: ['Q21', 'Q22', 'Q36'],
        },
        {
          id: 'ts-12',
          code: 'TS-12',
          title: '结构化类型（Structural Typing）与名义类型对比',
          summary: '掌握 TS 判断类型兼容看“形状（属性和方法签名）是否匹配”，而不是看类名或是否显式 `implements`。',
          proficiency: '必会',
          contexts: ['面试常问', '项目常见', '深入追问'],
          javaContrast: 'Java 是名义类型：两个字段完全相同的类 `UserDTO` 和 `CustomerDTO` 不能互赋；TS 默认只要结构兼容即可赋值。',
          pitfall: '两个同为 `string` 别名的值（如 `UserId` 与 `OrderId`）可被意外传错位置；字面量直接赋值还有额外的“多余属性检查（excess property check）”。',
          tasks: ['验证两个不同名的 `interface` 结构相同时可以相互赋值', '了解对象字面量赋值触发多余属性检查，而经变量中转时则按结构兼容处理'],
          questions: ['Q23', 'Q24'],
        },
        {
          id: 'ts-13',
          code: 'TS-13',
          title: '`any`、`unknown`、`never` 与 `void`',
          summary: '读到 `any` 时要留意哪些检查被跳过，`unknown` 则要求先确认值的类型。`never` 表示没有可能的值，`void` 常用于表达调用方不关心返回值。',
          proficiency: '必会',
          contexts: ['面试常问', '项目常见'],
          javaContrast: '不要把 `any` 当 Java 的 `Object`；更接近 `Object` 的安全类型是 `unknown`（使用前必须收窄）。',
          pitfall: '在 `catch (e)` 或 JSON 解析边界直接写 `any` 会让后续所有属性访问失去保护，悄悄蔓延到全仓库。',
          tasks: ['学会用 `never` 检查 `switch` 是否穷尽了联合类型的全部分支', '把项目代码里遇到的 `unknown` 顺着类型收窄逻辑读下去'],
          questions: ['Q25', 'Q26'],
        },
        {
          id: 'ts-14',
          code: 'TS-14',
          title: '联合类型、可辨识联合与类型收窄',
          summary: '掌握 `|`/`&`、字面量类型、`typeof`/`in`/`instanceof`、判别字段（discriminated union）和自定义类型谓词 `is`。',
          proficiency: '必会',
          contexts: ['面试常问', '项目常见'],
          javaContrast: '可辨识联合（如 `{ status: "ok"; data: T } | { status: "err"; message: string }`）接近 Java `sealed interface` + `record` 的模式匹配风格。',
          pitfall: '自定义类型守卫 `function isUser(x: unknown): x is User` 内部逻辑写错时，编译器会无条件信任它。',
          codeExample: {
            language: 'typescript',
            caption: '可辨识联合与类型收窄（省略 Order 数据获取逻辑）',
            code: `type OrderResult =
  | { status: 'ok'; id: number; paid: boolean }
  | { status: 'not_found'; id: number }
  | { status: 'error'; message: string };

function formatResult(r: OrderResult): string {
  switch (r.status) {
    case 'ok':        return \`#\${r.id} paid=\${r.paid}\`;
    case 'not_found': return \`#\${r.id} 不存在\`;
    case 'error':     return \`失败：\${r.message}\`;
  }
}
// formatResult({ status: 'ok', id: 42, paid: true }) -> "#42 paid=true"`,
          },
          tasks: ['阅读一段带 `kind`/`status` 字段的联合类型状态分支', '核验自定义类型守卫是否真正检查了所有必需字段'],
          questions: ['Q27', 'Q28'],
        },
        {
          id: 'ts-15',
          code: 'TS-15',
          title: '`interface`、`type`、泛型与常用工具类型',
          summary: '理解 `interface` 与 `type` 的常见差异、泛型约束 `extends`、`keyof`/索引访问，以及 `Partial`/`Required`/`Pick`/`Omit`/`Record`/`Readonly`。',
          proficiency: '熟悉',
          contexts: ['面试常问', '项目常见'],
          javaContrast: 'TS 工具类型像在类型层面做字段投影与变换，能大量减少 Java 中重复编写的 CreateDTO/UpdateDTO/VO。',
          pitfall: '不要把 `Record<string, T>` 当成一定存在每个键（打开 `noUncheckedIndexedAccess` 才更严谨）。',
          codeExample: {
            language: 'typescript',
            caption: '泛型与工具类型在编译后消失，getId 函数会保留',
            code: `interface Order { id: number; status: string; note?: string }
type OrderSummary = Pick<Order, 'id' | 'status'>;
type OrderPatch = Partial<Omit<Order, 'id'>>;

function getId<T extends { id: number }>(item: T): number {
  return item.id;
}
// getId({ id: 42, status: 'paid' }) -> 42`,
          },
          videoLinks: [
            { label: '尚硅谷 P19 · 接口', url: 'https://www.bilibili.com/video/BV1Xy4y1v7S2/?p=19' },
            { label: '尚硅谷 P21 · 泛型', url: 'https://www.bilibili.com/video/BV1Xy4y1v7S2/?p=21' },
          ],
          tasks: ['读懂 `Pick<User, "id" | "name">` 和 `Omit<User, "password">` 等投影定义', '理解 `interface` 支持声明合并、`type` 支持联合/元组/映射类型'],
          questions: ['Q29', 'Q30', 'Q31'],
        },
        {
          id: 'ts-16',
          code: 'TS-16',
          title: '`tsconfig.json` 关键选项与工程阅读',
          summary: '认识 `strict`、`strictNullChecks`、`noImplicitAny`、`target`/`module`/`moduleResolution`、`types`、`erasableSyntaxOnly`、`verbatimModuleSyntax`、`noEmit` 与 `.d.ts` 类型声明文件。注意 TS 6.0+（2026）已将 `strict` 默认改为 `true`、`module` 默认改为 `ESNext`、`types` 默认改为 `[]`（TS 5.x 仍默认 `strict: false`）；Node.js 22.18+ 与 24+ 默认支持直接运行可擦除语法的 `.ts` 文件（不做类型检查）。',
          proficiency: '熟悉',
          contexts: ['项目常见', '面试常问'],
          pitfall: '看到 TS 5.x 项目就默认“空值安全”，其实若未开启 `strictNullChecks`，编译器根本不会拦截 `null`/`undefined` 解引用；此外开启 `erasableSyntaxOnly` 或用 Node 直跑 `.ts` 时，`enum`、类参数属性等会生成运行时代码的语法会直接报错。',
          tasks: ['打开任意 TS 项目的 `tsconfig.json`，先检查 `strict`、`erasableSyntaxOnly`、`types` 与 `noEmit` 设置', '区分源码里的运行时逻辑文件 `.ts` 与纯类型声明 `.d.ts`（并记住 TS 7.0 已切至 Go 原生编译器）'],
          questions: ['Q32', 'Q33', 'Q34'],
        },
      ],
    },
    {
      id: 'ts-mod-4',
      title: '模块四 · Vue 3 核心机制与代码阅读',
      focus: '抓住本质：Vue 3 用编译期模板 + `Proxy` 细粒度依赖追踪，把“状态变化”自动同步到对应 DOM。本模块只求读懂原理与审阅 AI 代码，不要求手写。',
      checkpoint: {
        title: 'Vue 3 阅读与审阅自检',
        criteria: [
          '打开一个 `.vue` 单文件组件，能快速说出响应式状态从哪里声明、派生值怎么算、副作用在哪清理、数据如何进出子组件。',
          '能审阅 AI 生成的 Vue 3 片段，识别 `reactive` 解构断链、直改 `props`、`v-for` 与 `v-if` 同节点、索引 `key` 与 `v-html` 等常见隐患。',
        ],
      },
      topics: [
        {
          id: 'ts-17',
          code: 'TS-17',
          title: '单文件组件（SFC）与 `<script setup lang="ts">`',
          summary: '认识 `.vue` 文件的三段式结构：`<script setup lang="ts">` 声明状态、导入和事件函数，顶层绑定自动暴露给模板；`<template>` 声明界面结构与数据绑定；`<style scoped>` 在构建期为选择器加唯一属性限定局部样式。',
          proficiency: '熟悉',
          contexts: ['项目常见'],
          javaContrast: '把一个页面拆成一个个自包含的 `.vue` 模块，类似把小型控制器、视图模板和局部样式合在一个文件里；`<script setup>` 是编译期语法糖，顶层变量与导入在模板中自动可用，省去手动 `return`。',
          pitfall: '误把 `<style scoped>` 当成浏览器原生 Shadow DOM 隔离；若在非 `scoped` 的 `<style>` 块里写了宽泛选择器（如 `.btn`），会意外污染其他页面。',
          codeExample: {
            language: 'vue',
            caption: 'Vue 3 单文件组件版的订单查询（与 TS-02/TS-05 对应）',
            code: `<script setup lang="ts">
import { ref } from 'vue';

const orderId = ref('42');
const statusText = ref('待查询');

function queryOrder() {
  statusText.value = orderId.value === '42' ? '订单 42：已支付' : '未找到订单';
}
</script>

<template>
  <section class="order-panel">
    <input v-model.trim="orderId" placeholder="输入订单号" />
    <button type="button" @click="queryOrder">查询</button>
    <p>{{ statusText }}</p>
  </section>
</template>

<style scoped>
.order-panel { display: flex; gap: 8px; }
</style>`,
          },
          tasks: ['打开任意 `.vue` 文件，分别标出脚本状态、模板绑定与 `scoped` 样式三块职责', '留意组件顶层导入和变量可以直接在 `<template>` 中使用，而 `<style>` 是否带 `scoped` 决定样式影响范围'],
          questions: ['Q37'],
        },
        {
          id: 'ts-18',
          code: 'TS-18',
          title: '响应式系统：`ref`、`reactive`、`computed` 与 `watch`',
          summary: '普通 JS 变量改值不会通知页面；Vue 3 通过 `Proxy`（以及 `ref` 对象的 `.value` getter/setter）在渲染或计算时记录“谁读了哪个属性”，写入时只触发受影响的更新。`ref` 适合原始值与可整体替换的对象（脚本读 `.value`，模板顶层自动解包）；`reactive` 适合对象但不能直接解构原始字段；`computed` 缓存纯派生值；`watch` 显式监听数据源并在回调里做异步/副作用，`watchEffect` 则自动追踪回调内读到的响应式值。',
          proficiency: '熟悉',
          contexts: ['面试常问', '项目常见', '深入追问'],
          javaContrast: '`computed` 像带自动依赖缓存的电子表格公式，`watch` 像属性变更监听器；差别在于 Vue 在运行期自动收集读取依赖，不需要像 Java 那样手动注册 Observer 接口。',
          pitfall: '对 `reactive` 对象直接写 `const { onlyPaid } = filter` 会拿到普通布尔快照并悄悄断开响应式更新；把异步 `fetch` 或修改其他状态塞进 `computed` getter 会破坏纯计算语义。',
          codeExample: {
            language: 'typescript',
            caption: 'ref / reactive / computed / watch 与 onCleanup 取消旧请求（Vue 3）',
            code: `import { computed, reactive, ref, watch } from 'vue';

const orderId = ref('42');
const filter = reactive({ onlyPaid: true });
const orders = ref([{ id: '42', paid: true }, { id: '43', paid: false }]);
const visibleOrders = computed(() =>
  filter.onlyPaid ? orders.value.filter((o) => o.paid) : orders.value,
);

watch(orderId, (newId, _oldId, onCleanup) => {
  const controller = new AbortController();
  let active = true;
  onCleanup(() => {
    active = false;
    controller.abort(); // id 变更或组件卸载前取消旧请求
  });
  void fetch(\`/orders/\${encodeURIComponent(newId)}\`, { signal: controller.signal })
    .then((res) => (res.ok ? (res.json() as Promise<unknown>) : Promise.reject(new Error(\`HTTP \${res.status}\`))))
    .then((json) => { if (active) console.log('待校验订单响应', json); })
    .catch((err: unknown) => {
      if (active && !(err instanceof DOMException && err.name === 'AbortError')) {
        console.error(err);
      }
    });
}); // watch 默认惰性触发，仅在 orderId 变化后执行；首屏也拉取需传 { immediate: true }
// visibleOrders.value 仅含订单 42；const { onlyPaid } = filter 会丢失响应式`,
          },
          tasks: ['读懂 AI 代码里哪些值是原始状态（`ref`/`reactive`），哪些是纯派生（`computed`），哪些是副作用（`watch`）', '留意 Vue 3.5+ 中 `onWatcherCleanup` 与标准回调参数 `onCleanup` 都用于撤销上一轮异步任务'],
          questions: ['Q38', 'Q39'],
        },
        {
          id: 'ts-19',
          code: 'TS-19',
          title: '模板指令、条件/列表渲染、`v-model` 与 `:key`',
          summary: '看懂核心指令即可读懂大多数模板：`{{ text }}` 自动按纯文本插值转义；`:attr` 绑定动态属性；`@event` 绑定事件；`v-if`/`v-else` 会真正创建或销毁 DOM，而 `v-show` 只切换 CSS `display`；`v-for` 配合稳定唯一的 `:key` 帮助框架复用和对齐节点；`v-model` 是“传入值 + 监听更新事件”的双向语法糖。',
          proficiency: '熟悉',
          contexts: ['面试常问', '项目常见'],
          javaContrast: '模板语法很像 JSP/Thymeleaf 标签，区别是 Thymeleaf 按一次 HTTP 请求渲染一次 HTML，Vue 模板绑定着内存里的响应式状态，状态一变局部 DOM 自动同步。',
          pitfall: '在 Vue 3 中把 `v-if` 和 `v-for` 写在同一元素上时，`v-if` 优先级更高且读不到循环变量；可重排或含表单状态的列表用数组下标 `:key="index"` 会导致状态错位；`v-html` 会跳过转义并带来 XSS 风险。',
          codeExample: {
            language: 'html',
            caption: '订单筛选与列表模板：v-model.trim、v-if/v-else、v-for + :key 与 v-show',
            code: `<label for="vue-order-filter">筛选</label>
<input id="vue-order-filter" v-model.trim="keyword" placeholder="订单号" />

<p v-if="loading">加载中…</p>
<p v-else-if="orders.length === 0">暂无订单</p>
<ul v-else>
  <li v-for="order in orders" :key="order.id">
    <span>#{{ order.id }}</span>
    <span v-show="order.paid">已支付</span>
  </li>
</ul>`,
          },
          tasks: ['在模板里快速区分文本插值 `{{ }}` 与原始 HTML 指令 `v-html`', '审查 AI 写的列表是否使用业务唯一 ID（如 `order.id`）作 `:key`'],
          questions: ['Q40', 'Q41', 'Q58'],
        },
        {
          id: 'ts-20',
          code: 'TS-20',
          title: '组件通信：`props`、`emit`、`slot` 与 `provide`/`inject`',
          summary: 'Vue 遵循单向数据流：父组件通过 `props` 把数据向下传给子组件，子组件通过 `emit` 把事件向上通知父组件；`<slot>` 让父组件向子组件布局里插入自定义模板片段；深层组件跨多级共享配置或实例时使用 `provide`/`inject` 避免层层透传。Vue 3.5+ 支持直接解构 `defineProps` 并用 JS 原生语法设置默认值，模板与计算属性自动保持响应性；但把解构出的变量传给 `watch` 或外部 composable 时必须包一层 getter（如 `watch(() => order, ...)`）。',
          proficiency: '熟悉',
          contexts: ['面试常问', '项目常见'],
          javaContrast: '`props` 类似只读入参，`emit` 类似事件回调；`provide`/`inject` 接近作用域限定在某棵组件子树里的依赖注入容器，`<slot>` 则像让调用方传入一段渲染模板。',
          pitfall: 'Vue 3 对 `props` 仅做浅层只读保护，子组件直接修改对象 prop 的嵌套属性（如 `props.order.paid = true`）甚至不会触发运行时警告，却会静默改坏父级数据；直接写 `watch(order, ...)` 监听解构出的 prop 也会失效。',
          codeExample: {
            language: 'vue',
            caption: '带 TypeScript 类型的 OrderRow：Vue 3.5+ defineProps 解构、defineEmits 与默认 slot',
            code: `<script setup lang="ts">
interface Order { id: string; status: 'paid' | 'pending' }

// 模板与 computed 自动保持响应性；传给 watch 须写 watch(() => order, ...)
const { order, compact = false } = defineProps<{ order: Order; compact?: boolean }>();
const emit = defineEmits<{ select: [orderId: string] }>();
</script>

<template>
  <button type="button" :class="{ 'is-compact': compact }" @click="emit('select', order.id)">
    <slot>#{{ order.id }} · {{ order.status }}</slot>
  </button>
</template>`,
          },
          tasks: ['顺着一个列表页面标出“父传子 `props`”与“子抛父 `emit`”的数据闭环', '看到 `provide`/`inject` 时追溯提供点所在的祖先组件与注入键类型'],
          questions: ['Q41', 'Q42'],
        },
        {
          id: 'ts-21',
          code: 'TS-21',
          title: '生命周期、副作用清理与组合式函数（Composable）',
          summary: '读懂组件从创建到销毁的节点：`<script setup>` 顶层在创建期执行；`onMounted` 时真实 DOM 已就绪，适合聚焦输入框、读尺寸或挂浏览器事件；`onUpdated` 在 DOM 更新后触发；`onUnmounted` 负责清理定时器、监听器和订阅。把某段带响应式状态和生命周期清理的逻辑抽成 `useXxx` 函数，就是组合式函数（Composable）——每次调用都产生一份独立状态，且含生命周期钩子的 Composable 必须在 `<script setup>` 的同步顶层调用。',
          proficiency: '熟悉',
          contexts: ['项目常见', '深入追问'],
          javaContrast: 'Composable 不像静态工具类，也不等同全局单例 Service；每次在组件里调用 `useOrderQuery(id)`，更像给当前组件实例化了一小块自带资源清理逻辑的状态控制器。',
          pitfall: '在 `onMounted` 里挂了 `window.addEventListener` 或 `setInterval`，却忘了在 `onUnmounted` 里移除，切换路由后会不断累积重复回调与内存泄漏；在 `onUpdated` 里无条件改状态会引发死循环。',
          codeExample: {
            language: 'typescript',
            caption: '组合式函数 useOrderQuery：AbortController + active 守卫 + unknown 边界',
            code: `import { onUnmounted, ref, watch, type Ref } from 'vue';

export function useOrderQuery(orderId: Ref<string>) {
  const data = ref<unknown>(null);
  const error = ref<string | null>(null);
  const loading = ref(false);

  watch(orderId, async (id, _prev, onCleanup) => {
    const controller = new AbortController();
    let active = true;
    onCleanup(() => {
      active = false;
      controller.abort();
    });
    loading.value = true;
    error.value = null;
    try {
      const res = await fetch(\`/orders/\${encodeURIComponent(id)}\`, { signal: controller.signal });
      if (!res.ok) throw new Error(\`HTTP \${res.status}\`);
      const json: unknown = await res.json();
      if (active) data.value = json; // 边界处保持 unknown，交由调用方校验
    } catch (err) {
      if (active && !(err instanceof DOMException && err.name === 'AbortError')) {
        error.value = err instanceof Error ? err.message : '请求失败';
      }
    } finally {
      if (active) loading.value = false;
    }
  }, { immediate: true });

  onUnmounted(() => { /* 若另行挂载了 DOM 监听或定时器，在此处释放（需在 setup 同步顶层调用本函数） */ });
  return { data, error, loading };
}`,
          },
          tasks: ['在仓库 `src/composables/` 里找一个 `use*` 函数，核对其异步请求是否防竞态、监听是否在卸载时撤销', '分清普通纯函数工具（`utils/`）与带响应式状态或钩子的组合式函数（`composables/`）'],
          questions: ['Q43'],
        },
        {
          id: 'ts-22',
          code: 'TS-22',
          title: 'Vue 生态阅读：Vue Router、Pinia 与常见审阅坑',
          summary: '真实 Vue 3 项目通常搭配 Vue Router 管理页面 URL 与组件映射（`<RouterView>`、动态参数 `/orders/:id`、懒加载与 `beforeEach` 导航守卫），搭配 Pinia 管理跨组件共享状态（`defineStore` 含状态、派生 `computed`/getters 与方法 actions）。Nuxt 是 Vue 生态常见的 SSR/全栈元框架，先知道它负责服务端渲染与文件路由即可。',
          proficiency: '了解',
          contexts: ['项目常见', '面试常问'],
          javaContrast: 'Vue Router 像浏览器端的前端控制器（URL 分发器），Pinia 像前端内存里的应用级单例缓存；但两者都运行在用户浏览器里，不能替代后端接口鉴权。',
          pitfall: '直接写 `const { selectedId } = useOrderStore()` 会丢失响应式，需用 `storeToRefs(store)` 提取状态与 getter（方法 action 可直接解构）；把前端路由守卫当成唯一权限控制，而后端接口漏校验权限。',
          codeExample: {
            language: 'typescript',
            caption: 'Pinia Setup Store 与 storeToRefs 解构方式',
            code: `import { defineStore } from 'pinia';
import { computed, ref } from 'vue';

export const useOrderStore = defineStore('orders', () => {
  const selectedId = ref<string | null>(null);
  const items = ref<Array<{ id: string; paid: boolean }>>([]);
  const paidItems = computed(() => items.value.filter((item) => item.paid));

  function selectOrder(id: string) {
    selectedId.value = id;
  }
  return { selectedId, items, paidItems, selectOrder };
});

// 在组件 <script setup> 内使用（前提是应用入口已 app.use(createPinia())）：
// import { storeToRefs } from 'pinia';
// const store = useOrderStore();
// const { selectedId, paidItems } = storeToRefs(store); // 状态/getter 保活
// const { selectOrder } = store;                        // action 可直接解构`,
          },
          tasks: ['读路由表确认 URL 路径对应哪个页面组件及是否懒加载', '检查 Pinia store 在用户退出登录或切换账号时是否重置敏感缓存'],
          questions: ['Q44', 'Q45'],
        },
      ],
    },
    {
      id: 'ts-mod-5',
      title: '模块五 · React 核心机制与代码阅读',
      focus: '抓住本质：React 把每次渲染视为一次纯函数计算 `UI = f(state)`，状态通过不可变新值替换，再由框架对比新旧树更新真实 DOM。本模块只求读懂原理与审阅 AI 代码，不要求手写。',
      checkpoint: {
        title: 'React 阅读与审阅自检',
        criteria: [
          '打开一个 `.tsx` 组件，能沿着 `props` / `useState` / `useEffect` / `Context` 理清它何时重新渲染、为何需要新对象引用、副作用什么时候触发与清理。',
          '能审阅 AI 生成的 React 片段，识别漏依赖、过期闭包、原地改数组/对象、缺竞态取消、`{count && ...}` 渲染 `0` 与 `dangerouslySetInnerHTML` 风险。',
        ],
      },
      topics: [
        {
          id: 'ts-23',
          code: 'TS-23',
          title: 'JSX/TSX 语法、函数组件与 `UI = f(state)`',
          summary: 'React 组件本质上是接收 `props` 并返回 UI 描述对象的函数；JSX/TSX 最终会编译成 JS 函数调用而不是 HTML 字符串。语法差异主要记住四条：`class` 写成 `className`、`for` 写成 `htmlFor`、事件写成驼峰（`onClick`）、花括号 `{}` 内放 JS 表达式；若返回多个平级节点需包一层 `<>...</>` Fragment。',
          proficiency: '熟悉',
          contexts: ['项目常见', '面试常问'],
          javaContrast: '相比 Java Swing 或原生 DOM 一边查控件一边改属性，React 组件更像一个纯视图函数：只描述“当前状态对应的界面树长什么样”，差异计算和 DOM 更新交给框架。',
          pitfall: '写 `{orders.length && <OrderList />}` 时，空数组会直接把数字 `0` 渲染到页面上（应写成 `{orders.length > 0 && <OrderList />}` 或三元表达式）；在 TSX 中直接把 `props` 当模板指令字符串读会看错控制流。',
          codeExample: {
            language: 'tsx',
            caption: '直接复用 TS-14 的 OrderResult 可辨识联合渲染订单状态（TSX）',
            code: `type OrderResult =
  | { status: 'ok'; id: number; paid: boolean }
  | { status: 'not_found'; id: number }
  | { status: 'error'; message: string };

export function OrderStatus({ result }: { result: OrderResult }) {
  if (result.status === 'ok') {
    return (
      <p className="status">
        订单 #{result.id}：{result.paid ? '已支付' : '待支付'}
      </p>
    );
  }
  if (result.status === 'not_found') {
    return <p className="status">未找到订单 #{result.id}</p>;
  }
  return <p className="status is-error">失败：{result.message}</p>;
}`,
          },
          tasks: ['在任意 `.tsx` 文件里标出“纯 JSX 返回分支”和“条件渲染表达式”', '记住 React 组件名必须大写字母开头，否则会被当成原生 HTML 标签'],
          questions: ['Q46', 'Q47'],
        },
        {
          id: 'ts-24',
          code: 'TS-24',
          title: '`useState`、不可变更新、快照渲染与 `key`',
          summary: 'React 不使用 `Proxy` 监听对象内部修改，而是要求通过 `setState` 传入新值（按 `Object.is` 比较）来触发函数组件重新执行。每次渲染看到的 `state` 都像一张不可变“快照”：在同一事件处理器里连调三次 `setCount(count + 1)` 读到的都是同一个旧快照；若新值依赖上一笔待处理更新，应读作函数式更新 `setCount((c) => c + 1)`。`key` 决定 React 认为两个元素是不是同一实例，改变 `key` 甚至可以主动重置组件内部状态。',
          proficiency: '熟悉',
          contexts: ['面试常问', '项目常见', '深入追问'],
          javaContrast: '`useState` 更接近 Java 不可变 `record` 的整体替换，而不是修改可变 POJO 的 setter；原地 `list.push(x)` 后再把同一引用交给 `setList(list)`，React 会认为“没变”。',
          pitfall: '在 `setOrder(next)` 下一行立刻 `console.log(order)` 仍打印本次渲染的旧快照；可增删排序的列表用数组索引作 `key` 会让输入框或勾选项错配到另一条订单上。',
          codeExample: {
            language: 'tsx',
            caption: '不可变更新数组、函数式累加与稳定 key',
            code: `import { useState } from 'react';

interface Order { id: string; paid: boolean }

export function OrderList({ initial }: { initial: Order[] }) {
  const [orders, setOrders] = useState<Order[]>(initial);
  const [count, setCount] = useState(0);

  function markPaid(id: string) {
    setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, paid: true } : o)));
  }
  function addTwo() {
    setCount((c) => c + 1); // 基于队列中的最新值，两次调用累计 +2
    setCount((c) => c + 1);
  }

  return (
    <div>
      <button type="button" onClick={addTwo}>计数：{count}</button>
      <ul>
        {orders.map((o) => (
          <li key={o.id}>
            #{o.id} {o.paid ? '已支付' : '待支付'}
            {!o.paid && <button type="button" onClick={() => markPaid(o.id)}>标记已付</button>}
          </li>
        ))}
      </ul>
    </div>
  );
}`,
          },
          tasks: ['审查 AI 代码里有没有原地 `push`/`splice`/`sort` 状态数组或直接改写对象字段', '分清哪些数据真是独立状态，哪些只是渲染期间能直接算出的派生变量（不要重复放进 `useState`）'],
          questions: ['Q47', 'Q48'],
        },
        {
          id: 'ts-25',
          code: 'TS-25',
          title: '`useEffect` 副作用、依赖数组、清理与竞态',
          summary: '`useEffect` 的职责是把组件与外部系统（网络、DOM API、定时器、订阅）同步，而不是用来同步派生状态。依赖数组有三种语义：省略则每次渲染后都跑；`[]` 仅挂载后跑一次（开发环境下 Strict Mode 会刻意“挂载 → 清理 → 再挂载”以暴露漏清理）；`[orderId]` 在依赖变化后先执行上轮清理函数，再跑新一轮副作用。快速切换 ID 时，旧请求可能比新请求更晚返回，必须靠 `AbortController` 或 `cancelled` 标志防竞态。React 19.2+ 新增的 `useEffectEvent` 可把“想读最新 state/props 但不想触发重连”的回调抽离出依赖数组；`<Activity>` 则可在隐藏视图时暂停 effect 并保留输入与滚动状态。',
          proficiency: '熟悉',
          contexts: ['面试常问', '项目常见', '深入追问'],
          javaContrast: '返回的清理函数类似于 `try-with-resources` 的 `close()`：在切换键或卸载组件时，先把上一轮连接/订阅/请求体面收尾。',
          pitfall: '漏填依赖导致定时器或回调一直读到创建时的旧快照（过期闭包 stale closure）；把每次渲染都新建的对象/函数字面量放进依赖数组会导致死循环；只在 `useEffect` 里 `fetch` 不做取消保护会导致旧响应覆盖新界面。',
          codeExample: {
            language: 'tsx',
            caption: 'useEffect 拉取订单：可辨识联合状态（避免效应内同步 setState）+ AbortController',
            code: `import { useEffect, useState } from 'react';

type LoadState =
  | { forId: string; status: 'ok'; data: unknown }
  | { forId: string; status: 'error'; message: string };

export function OrderDetail({ orderId }: { orderId: string }) {
  const [state, setState] = useState<LoadState | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch(\`/orders/\${encodeURIComponent(orderId)}\`, {
          signal: controller.signal,
        });
        if (!res.ok) throw new Error(\`HTTP \${res.status}\`);
        const json: unknown = await res.json();
        if (!cancelled) setState({ forId: orderId, status: 'ok', data: json });
      } catch (err) {
        if (!cancelled && !(err instanceof DOMException && err.name === 'AbortError')) {
          setState({
            forId: orderId,
            status: 'error',
            message: err instanceof Error ? err.message : '请求失败',
          });
        }
      }
    })();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [orderId]);

  if (!state || state.forId !== orderId) return <p>加载中…</p>;
  if (state.status === 'error') return <p>{state.message}</p>;
  return <pre>{JSON.stringify(state.data)}</pre>;
}`,
          },
          tasks: ['审查每个 `useEffect`：它真的在同步外部系统吗？还是只是多此一举地把 `props` 复制进 `state`？', '检查所有定时器、监听器和请求是否都有对应的 cleanup 返回函数'],
          questions: ['Q49', 'Q50', 'Q54'],
        },
        {
          id: 'ts-26',
          code: 'TS-26',
          title: '组件通信、`props`/`children`、`Context` 与自定义 Hook',
          summary: 'React 通过单向 `props` 传数据与回调函数（如 `onSelect`），用 `children` 组合内部界面片段（对应 Vue 默认 `<slot>`）。兄弟组件共享状态通常先“状态提升”到最近公共父组件，跨多层传递主题/登录态等全局上下文时用 `createContext` + `useContext`。自定义 Hook 必须以 `use` 开头，复用的是有状态逻辑本身，而不是共享同一份数据值。所有 Hook 只能在顶层调用（不能放在 `if`/循环里），因为 React 靠每次渲染固定的调用顺序对齐内部状态槽位（注：React 19 新增的 `use()` API 可在条件分支内调用，不属于常规 Hook）。',
          proficiency: '熟悉',
          contexts: ['面试常问', '项目常见'],
          javaContrast: 'Hooks 像挂在组件实例上按顺序编号的槽位数组；若在 `if` 分支里跳过一个 Hook，后续所有槽位的下标都会错位。',
          pitfall: '误以为两个组件各自调用 `useOrderQuery()` 就会自动共享接口缓存（其实各自维护一份独立状态）；把 `useEffect` 写在 `if (!id) return null;` 的提前返回之后违反 Rules of Hooks。',
          codeExample: {
            language: 'tsx',
            caption: 'OrderCard：typed props、回调 prop 与 children 组合',
            code: `import type { ReactNode } from 'react';

interface OrderCardProps {
  orderId: string;
  onSelect: (id: string) => void;
  children: ReactNode;
}

export function OrderCard({ orderId, onSelect, children }: OrderCardProps) {
  return (
    <article className="order-card">
      <div>{children}</div>
      <button type="button" onClick={() => onSelect(orderId)}>查看详情</button>
    </article>
  );
}`,
          },
          tasks: ['在代码中遇到 `useXxx` 函数时，核对它返回的是每组件独立状态还是读取了外层 `Context` / 缓存库', '确认所有 Hook 调用都位于组件或自定义 Hook 顶层，没有被条件早返回截断'],
          questions: ['Q51', 'Q52'],
        },
        {
          id: 'ts-27',
          code: 'TS-27',
          title: '`useRef`、`useMemo`、`useCallback` 与 React Compiler',
          summary: '`useRef` 保存一个跨渲染存活的 `{ current }` 可变盒子，修改 `ref.current` 不会触发重渲染，常用于持有 DOM 节点或定时器 ID；React 19 中函数组件直接把 `ref` 当普通 prop 接收。`useMemo` 缓存计算结果，`useCallback` 缓存函数引用，用于昂贵计算或避免子组件/Effect 因引用变动重复工作；React Compiler（1.0 稳定版）则是构建期编译器，能在遵循 Rules of React 的代码上自动完成记忆化优化。',
          proficiency: '了解',
          contexts: ['面试常问', '项目常见', '深入追问'],
          javaContrast: '`useRef` 类似组件实例上不通知 UI 的普通可变字段；`useMemo` 则是带依赖键的局部结果缓存。',
          pitfall: '修改 `ref.current` 却期望界面文字跟着刷新；在已启用 React Compiler 或无明显瓶颈处盲目堆砌 `useMemo`/`useCallback`，反而增加阅读负担与依赖遗漏风险。',
          codeExample: {
            language: 'tsx',
            caption: 'React 19 直接接收 ref prop + useMemo 缓存派生结果',
            code: `import { useMemo, type Ref } from 'react';

interface SearchInputProps {
  ref?: Ref<HTMLInputElement>; // React 19 中直接作为普通 prop 接收
  orders: Array<{ id: string; paid: boolean }>;
}

export function OrderSearchSummary({ ref, orders }: SearchInputProps) {
  const paidCount = useMemo(
    () => orders.filter((o) => o.paid).length,
    [orders], // 小数组直接计算即可，此处仅示意依赖缓存语法
  );
  return (
    <label>
      订单号 <input ref={ref} placeholder="输入订单号" />
      <span>已支付：{paidCount}</span>
    </label>
  );
}`,
          },
          tasks: ['读到 `useRef` 时先判断它是挂在 DOM 节点上，还是在保存跨渲染可变值（如 `timerId`）', '看到 `useMemo`/`useCallback` 时看依赖数组，识别其是为性能缓存还是为稳定 Effect/子组件引用'],
          questions: ['Q52', 'Q53'],
        },
        {
          id: 'ts-28',
          code: 'TS-28',
          title: 'React 生态阅读：路由、状态/请求库与 SSR/RSC 概念',
          summary: '现代 React 工程常把状态分两类管理：客户端 UI 状态（弹窗、筛选项、主题）用 `useState` / `Context` / Zustand 等轻量库；服务端缓存状态（loading、error、重试、去重、缓存失效）常交给 TanStack Query 这类请求库，替代脆弱的手写 `useEffect` 拉数。路由层常用 React Router。概念上还需分清 CSR（浏览器拿到空 HTML 后靠 JS 渲染）、SSR（服务端先吐 HTML，浏览器再注水 hydration 挂事件）与 RSC（如 Next.js App Router 中的 React Server Components，服务端组件不向浏览器发送组件 JS，用 `\'use client\'` 划分交互边界）。',
          proficiency: '了解',
          contexts: ['项目常见', '深入追问'],
          javaContrast: '服务端组件有点像在服务端直接渲染的 Thymeleaf 模板，而 `\'use client\'` 划出的客户端组件则是浏览器端真正接管点击与状态的 JS 岛屿。',
          pitfall: '在 SSR/服务端组件里直接访问 `window` 或 `localStorage`，或把依赖客户端时间/随机数的值直接写进首屏导致 hydration 不匹配；把服务端异步接口数据全塞进 Zustand 全局 store 自己手搓缓存失效。',
          codeExample: {
            language: 'tsx',
            caption: '概念示意：TanStack Query 接管服务端状态 + \'use client\' 客户端边界标记',
            code: `'use client'; // Next.js 等 RSC 框架中声明此文件为客户端交互边界
import { useQuery } from '@tanstack/react-query';

export function OrderBadge({ orderId }: { orderId: string }) {
  // 前提：外层客户端组件树已包裹 <QueryClientProvider>
  const { data, isPending, error } = useQuery({
    queryKey: ['order', orderId],
    queryFn: async ({ signal }): Promise<unknown> => {
      const res = await fetch(\`/orders/\${encodeURIComponent(orderId)}\`, { signal });
      if (!res.ok) throw new Error(\`HTTP \${res.status}\`);
      return res.json();
    },
  });
  if (isPending) return <span>加载中…</span>;
  if (error) return <span>加载失败</span>;
  return <span>{data !== undefined && data !== null ? '已获取订单数据（渲染前仍需校验字段）' : '无数据'}</span>;
}`,
          },
          tasks: ['打开项目 `package.json` 辨认服务端请求缓存库（如 TanStack Query）与客户端状态库（如 Zustand）是否职责分离', '遇到 `\'use client\'` 时记住它标记的是“需要浏览器交互/Hook 的边界”，不是给整个页面关掉 SSR'],
          questions: ['Q53', 'Q58'],
        },
      ],
    },
    {
      id: 'ts-mod-6',
      title: '模块六 · 双框架对照、工程入口与 AI 代码审阅',
      focus: '跳出 API 细节，用同一套订单查询心智图横向打通 Vue 3 与 React，并掌握陌生仓库 5 步入口与审阅 AI 前端代码的核心检查清单。',
      checkpoint: {
        title: '跨框架理解与 AI 审阅自检',
        criteria: [
          '面对同一个功能需求，能对照说出 Vue 3 和 React 各自用什么机制管理状态、派生值、副作用、组件通信与危险 HTML 出口。',
          '拿到 AI 生成的前端 PR 或陌生仓库时，能先定位 5 类入口文件，并按 5 类检查清单抓出编译检查漏掉的真实缺陷。',
        ],
      },
      topics: [
        {
          id: 'ts-29',
          code: 'TS-29',
          title: 'Vue 3 与 React 核心机制同题对照',
          summary: '两个框架解决的是同一个第一性问题：状态变了，如何以最小心智负担同步更新 DOM。最大分歧在更新模型——Vue 3 偏“编译模板 + `Proxy` 自动追踪可变状态”，React 偏“JSX 函数 + 不可变快照重渲染”。抓牢这张对照表，看另一套框架代码时就能瞬间翻译过去。',
          proficiency: '熟悉',
          contexts: ['面试常问', '项目常见'],
          javaContrast: '打个近似比方：Vue 3 更像带自动依赖监听的可变 ViewModel；React 更像每次状态变更都产出一份新不可变视图快照的纯函数管线。',
          pitfall: '写提示词或读代码时把两套心智混用——例如在 Vue 里用 React 习惯频繁解构对象期望不变，或在 React 里用 Vue 习惯直接改属性期望界面自动刷新。',
          codeExample: {
            language: 'text',
            caption: 'Vue 3 与 React 核心概念对照表',
            code: `维度        | Vue 3 (<script setup>)      | React (Function + Hooks)
------------+-----------------------------+------------------------------
文件与模板  | .vue SFC / template 指令    | .tsx / JSX 表达式
更新机制    | Proxy 追踪 + 可变赋值       | setState 快照 + 不可变重渲染
派生状态    | computed（自动追踪缓存）    | 直接计算（重计算用 useMemo）
副作用清理  | watch + onCleanup / 卸载    | useEffect + return cleanup
通信与插槽  | defineProps/Emits + slot    | props/回调 + children
跨层/复用   | provide/inject + Composable | Context + Custom Hook
路由/状态   | Vue Router + Pinia          | React Router + Query/Zustand
危险 HTML   | v-html                      | dangerouslySetInnerHTML`,
          },
          tasks: ['把一个熟悉的 Vue 组件在脑中翻译成 React 概念（或反之），找出状态、派生、副作用与通信四处对应点', '确认需求是否真的需要跨页全局状态，还是留在组件局部状态或 URL 参数里更简单'],
          questions: ['Q55', 'Q58'],
        },
        {
          id: 'ts-30',
          code: 'TS-30',
          title: '陌生仓库 5 步入口与 AI 前端代码审阅清单',
          summary: '编码交给 AI 后，你的核心杠杆在于“快速定位入口 + 识破编译通过但运行出错的隐患”。打开陌生前端仓库先看 5 个位置理清骨架，再按 5 类清单逐条审阅改动：1) 状态归属与更新语义（有无冗余 state、Vue 解构断链或浅只读 props 误改、React 原地修改或漏依赖）；2) 异步边界与竞态（是否判 `res.ok`、用 `encodeURIComponent` 与 `unknown` 校验、loading/empty/error 三态及 `AbortController` 取消）；3) 列表 `key` 与条件渲染（业务 ID、`v-for`/`v-if`、`{count > 0 && ...}`）；4) 副作用清理（定时器/监听/订阅在卸载或依赖变化时撤销）；5) 类型、安全与验证（有无 `any`/`as`/`!.` 绕过、`v-html`/`dangerouslySetInnerHTML` XSS、后端鉴权，以及是否分别跑了类型检查、构建与真实页面验证）。',
          proficiency: '熟悉',
          contexts: ['项目常见'],
          pitfall: '只看到“页面能打开、没有红字报错”或打包构建通过就合并 AI 代码——Vite 等工具默认往往不跑完整 `tsc --noEmit` 类型检查，也发现不了竞态、XSS 和未清理的监听器。',
          codeExample: {
            language: 'text',
            caption: '打开陌生 Vue / React 仓库的 5 步阅读顺序',
            code: `1. package.json             -> 看框架版本、路由/状态/请求/校验依赖与 scripts
2. vite.config.* / tsconfig -> 看 @ 别名、代理、strict 与 build/typecheck 分工
3. index.html -> main.ts(x) -> 看挂载节点、Router、Store/Provider 与全局样式
4. src/router/ 或 app/      -> 按 URL 定位页面组件、布局层级与导航守卫
5. src/api/ & stores/hooks  -> 顺着 fetch/请求库边界核对校验、缓存与错误态`,
          },
          tasks: ['每次审阅 AI 生成的前端 PR 时，顺手搜索 diff 里的 `any`、`as `、`!.`、`v-html`、`dangerouslySetInnerHTML` 与缺失的 cleanup', '核对 `package.json` 的验证命令，确认“类型检查”和“打包构建”是否各自执行通过'],
          questions: ['Q56', 'Q57'],
        },
      ],
    },
  ],
  questionBankHeading: '自测与面试题库',
  questionBankMeta: '结合官方文档与公开题单整理改编，非企业真题或频率统计',
  questionSections: [
    {
      id: 'ts-sec-a',
      code: 'A',
      title: 'HTML/CSS 前置与 DOM 交互',
      description: '覆盖语义标签、表单默认行为、选择器优先级、盒模型、Flex/Grid 与 DOM/XSS 边界（Q1–Q8）。',
      questionIds: ['Q1', 'Q2', 'Q3', 'Q4', 'Q5', 'Q6', 'Q7', 'Q8'],
    },
    {
      id: 'ts-sec-b',
      code: 'B',
      title: 'JavaScript 运行时核心',
      description: '覆盖作用域、TDZ、相等比较、闭包、`this`、原型、数组方法、事件循环与 Promise/fetch（Q9–Q20）。',
      questionIds: ['Q9', 'Q10', 'Q11', 'Q12', 'Q13', 'Q14', 'Q15', 'Q16', 'Q17', 'Q18', 'Q19', 'Q20'],
    },
    {
      id: 'ts-sec-c',
      code: 'C',
      title: 'TypeScript 类型系统与工程',
      description: '覆盖类型擦除、结构化类型、`any`/`unknown`/`never`、收窄、工具类型、泛型与 `tsconfig`（Q21–Q34）。',
      questionIds: ['Q21', 'Q22', 'Q23', 'Q24', 'Q25', 'Q26', 'Q27', 'Q28', 'Q29', 'Q30', 'Q31', 'Q32', 'Q33', 'Q34'],
    },
    {
      id: 'ts-sec-d',
      code: 'D',
      title: 'TS/JS 代码阅读与诊断',
      description: '覆盖事件循环输出顺序判断与 `as` 类型断言运行时风险诊断（Q35–Q36）。',
      questionIds: ['Q35', 'Q36'],
    },
    {
      id: 'ts-sec-e',
      code: 'E',
      title: 'Vue 3 核心机制与审阅',
      description: '覆盖 SFC 结构、`ref`/`reactive`/`computed`/`watch`、指令与 `:key`、通信、`Composable`、Pinia/Router 与诊断（Q37–Q45）。',
      questionIds: ['Q37', 'Q38', 'Q39', 'Q40', 'Q41', 'Q42', 'Q43', 'Q44', 'Q45'],
    },
    {
      id: 'ts-sec-f',
      code: 'F',
      title: 'React 核心机制与审阅',
      description: '覆盖 JSX/TSX、快照与不可变状态、`useEffect` 清理与竞态、过期闭包、通信、Hooks 规则、生态概念与诊断（Q46–Q54）。',
      questionIds: ['Q46', 'Q47', 'Q48', 'Q49', 'Q50', 'Q51', 'Q52', 'Q53', 'Q54'],
    },
    {
      id: 'ts-sec-g',
      code: 'G',
      title: '双框架对照与 AI 代码审阅',
      description: '覆盖 Vue 3 与 React 更新机制对照、陌生仓库入口、AI 改动审查清单与 XSS 边界（Q55–Q58）。',
      questionIds: ['Q55', 'Q56', 'Q57', 'Q58'],
    },
  ],
  questions: [
    {
      id: 'Q1',
      proficiency: '必会',
      contexts: ['项目常见'],
      category: 'HTML/CSS',
      prompt: '阅读页面代码时，语义化标签（如 `header`/`nav`/`main`/`button`）相比全用 `div` 有什么实际作用？',
      answer: '`main` 标出主要内容，`nav` 标出导航。原生 `button` 支持 Enter 和空格激活，带 `href` 的链接通常用 Enter 打开。只给 `div` 绑定点击事件，键盘用户往往无法聚焦或操作它。',
      followUp: '把页面上的提交按钮写成 `<div class="btn">提交</div>`，只靠键盘 `Tab` 键和 `Enter` 键能触发它吗？如果确实不能用原生 `<button>`，还差哪些属性和键盘事件？',
    },
    {
      id: 'Q2',
      proficiency: '必会',
      contexts: ['项目常见'],
      category: 'HTML/CSS',
      prompt: '表单里的 `<button>` 不写 `type` 会有什么默认行为？`data-*` 属性常用来做什么？',
      answer: '在 `<form>` 内未指定 `type` 的 `<button>` 默认是 `type="submit"`，点击会触发表单提交。`data-*` 用于在 DOM 元素上挂自定义数据/状态钩子，JS 可通过 `element.dataset` 读取，避免把交互状态硬编码在样式类名里。',
      followUp: '在 `<form>` 里放了“保存”和“取消”两个按钮，若“取消”按钮忘了写 `type="button"` 会发生什么？想在 JS 里读取 `data-order-id="42"`，应访问 `element.dataset` 上的哪个属性名？',
    },
    {
      id: 'Q3',
      proficiency: '必会',
      contexts: ['面试常问', '项目常见'],
      category: 'HTML/CSS',
      prompt: 'CSS 多条规则同时匹配同一元素时，优先级（Specificity）大致怎么比较？',
      answer: '先排除没有匹配的规则，再看来源、重要性和层叠层。同一层内比较 ID、类与属性及伪类、元素与伪元素的数量，逐项比较。权重相同还要考虑作用域距离，仍相同时后声明的生效。例如 `.status.is-error` 比 `.status` 更具体。',
      followUp: '假设 `#submit { color: blue; }` 和 `.btn.btn-primary.is-active { color: red; }` 同时命中同一个按钮，文字最终是什么颜色？为什么叠很多个 class 也压不过一个 ID？',
    },
    {
      id: 'Q4',
      proficiency: '了解',
      contexts: ['项目常见'],
      category: 'HTML/CSS',
      prompt: 'CSS 中的哪些属性默认会继承，哪些通常不会？',
      answer: '文字与排版相关属性（如 `color`、`font-family`、`line-height`）通常会从父元素继承；盒模型与布局属性（如 `margin`、`padding`、`border`、`display`）默认不会继承。',
      followUp: '给父容器写了 `border: 1px solid red; color: gray;`，里面的 `<p>` 会自动出现红框吗？如果子元素是 `<button>` 或 `<a>`，它们的文字颜色一定会跟着变成灰色吗？',
    },
    {
      id: 'Q5',
      proficiency: '必会',
      contexts: ['面试常问', '项目常见'],
      category: 'HTML/CSS',
      prompt: '`box-sizing: content-box` 与 `border-box` 的区别是什么？',
      answer: '`content-box`（浏览器默认）的 `width`/`height` 只算内容区，加上 `padding` 和 `border` 会变宽；`border-box` 的 `width`/`height` 已包含 `padding` 和 `border`，更符合直观排版，现代项目通常全局设置它。',
      followUp: '一个盒子的 CSS 写了 `width: 200px; padding: 20px; border: 5px solid black;`，在默认的 `content-box` 和 `border-box` 下，它实际占据的总宽度分别是多少？',
    },
    {
      id: 'Q6',
      proficiency: '熟悉',
      contexts: ['项目常见'],
      category: 'HTML/CSS',
      prompt: '阅读布局样式时，Flexbox 和 Grid 各自擅长什么场景？`@media` 做什么？',
      answer: 'Flexbox 适合一维排布（单行导航、对齐、伸缩分布）；Grid 适合二维网格（行列同时约束的卡片墙或整体骨架）。`@media` 按视口宽度、主题偏好（如深色模式）等条件切换样式。',
      followUp: '顶部导航栏（左 logo、右 3 个链接且垂直居中）和商品列表（窄屏 1 列、宽屏 4 列等宽卡片），各自优先用 Flexbox 还是 Grid？若 flex 子项里的长无空格文本把容器撑破，常漏掉哪条属性？',
    },
    {
      id: 'Q7',
      proficiency: '必会',
      contexts: ['面试常问', '项目常见'],
      category: 'DOM',
      prompt: '什么是事件冒泡与事件委托？`event.target` 和 `event.currentTarget` 有何区别？',
      answer: '事件从触发节点向上传播到祖先节点即为冒泡；把监听器绑在共同父容器上统一处理子元素事件即为事件委托。`target` 是实际触发源节点，`currentTarget` 是当前绑定监听器的节点。',
      followUp: '在 `<ul>` 上绑点击监听器，用户点了 `<li>` 里面的 `<span>图标</span>` 时，`event.target` 和 `event.currentTarget` 各自指向谁？直接读 `event.target.dataset.id` 为什么可能拿到 `undefined`？',
    },
    {
      id: 'Q8',
      proficiency: '必会',
      contexts: ['项目常见', '深入追问'],
      category: 'DOM',
      prompt: '向页面插入外部数据时，为什么用 `textContent` 而不是 `innerHTML`？',
      answer: '`textContent` 直接把字符串当文本写入。`innerHTML` 会把内容解析成标记，可能改变页面结构并引入安全风险。展示订单名等普通文本时，用 `textContent` 就能表达意图。',
      followUp: '把字符串 `<strong>订单 42</strong>` 赋给 `textContent`，用户会看到标签还是加粗文本？如果只需要加粗订单名，你会怎样创建元素并填入文字？',
    },
    {
      id: 'Q9',
      proficiency: '必会',
      contexts: ['面试常问', '项目常见'],
      category: 'JS 运行时',
      prompt: '`var`、`let`、`const` 有什么区别？什么是暂时性死区（TDZ）？',
      answer: '`var` 是函数作用域并有声明提升且允许重复声明；`let`/`const` 是块级作用域且不允许重复声明，`const` 禁止重新绑定引用（但对象内部仍可修改）。在块作用域内 `let`/`const` 声明语句执行前访问它们会抛 `ReferenceError`，这段区域即 TDZ。',
      followUp: '执行 `const user = { name: "Ann" }; user.name = "Bob";` 会报错吗？如果先 `console.log(x)` 再写 `let x = 1`，和把 `let` 换成 `var` 相比，两者的输出或报错有何不同？',
    },
    {
      id: 'Q10',
      proficiency: '必会',
      contexts: ['面试常问', '项目常见'],
      category: 'JS 运行时',
      prompt: '`===` 与 `==`、`??` 与 `||` 分别有什么区别？',
      answer: '`===` 不做隐式类型转换，`==` 在部分不同类型间会做转换，例如 `0 == ""` 为真。`??` 只在左侧为 `null` 或 `undefined` 时取默认值。`0 ?? 10` 得 0，`0 || 10` 得 10。',
      followUp: '把空字符串 `""` 或数字 `0` 分别放到 `x ?? "默认"` 和 `x || "默认"` 里，四个表达式的结果各是什么？哪种写法容易把合法输入误覆盖掉？',
    },
    {
      id: 'Q11',
      proficiency: '熟悉',
      contexts: ['面试常问'],
      category: 'JS 运行时',
      prompt: 'JavaScript 中 `null` 和 `undefined` 通常代表什么语义？',
      answer: '`undefined` 表示变量未赋值、缺失属性或函数无显式返回值；`null` 通常表示开发者有意赋予的“空值”。注意可选参数判空常同时考虑二者（如 `x == null` 或严格配合 TS 类型）。',
      followUp: '执行 `typeof null` 和 `typeof undefined` 分别返回什么？用 `x == null` 判断空值时，会不会误命中 `0`、`false` 或 `""`？',
    },
    {
      id: 'Q12',
      proficiency: '必会',
      contexts: ['面试常问', '项目常见', '深入追问'],
      category: 'JS 运行时',
      prompt: '普通函数与箭头函数的 `this` 绑定规则有什么本质区别？',
      answer: '普通函数的 `this` 在调用时由调用点决定（对象方法调用、独立调用、`new`、`call`/`apply`/`bind`）；箭头函数没有自己的 `this`，它在定义时捕获外层词法作用域的 `this`，因此常用于回调以防 `this` 丢失。',
      followUp: '对象 `obj` 有方法 `greet() { return this.name }`，单独取出 `const fn = obj.greet; fn()` 在严格模式下会返回什么或报什么错？把方法改成类字段箭头函数，和挂在原型上相比有什么代价？',
    },
    {
      id: 'Q13',
      proficiency: '熟悉',
      contexts: ['面试常问'],
      category: 'JS 运行时',
      prompt: '什么是闭包？在前端或 Node 代码里它常用来做什么？也有什么注意点？',
      answer: '函数记住并访问其定义时所在的词法作用域即为闭包。常用于封装私有状态、工厂函数、防抖节流与回调传参。注意不要在长期存活的闭包里无意保留不再需要的大对象或 DOM 引用。',
      followUp: '用闭包写计数器 `makeCounter()`，连调两次 `const a = makeCounter(); const b = makeCounter();` 后，`a()` 和 `b()` 的值会互相影响吗？若闭包里长期抓着已移除的 DOM 节点会发生什么？',
    },
    {
      id: 'Q14',
      proficiency: '熟悉',
      contexts: ['面试常问'],
      category: 'JS 运行时',
      prompt: 'JavaScript 的 `class` 和 Java 的类有什么底层差别？',
      answer: 'JS 的 `class` 主要是原型链之上的语法糖，方法实际定义在原型对象上并沿原型链查找，运行期对象结构依然可以动态修改，且没有 Java 式的静态访问权限保护（私有字段需用 `#field`）。',
      followUp: '执行 `typeof Order`（`Order` 是 JS `class`）返回什么？与 Java 相比，如果在 TS 里只写 `private total = 0` 而不是 JS 私有字段 `#total = 0`，编译成 JS 后运行时真的能拦住外部访问吗？',
    },
    {
      id: 'Q15',
      proficiency: '必会',
      contexts: ['项目常见'],
      category: 'JS 运行时',
      prompt: '读数组变换代码时，哪些常见方法会原地修改原数组，哪些返回新数组？',
      answer: '`map`、`filter`、`slice`、`concat` 返回新数组；`push`、`pop`、`splice`、`sort`、`reverse` 会原地修改原数组。共享状态场景下误用原地方法容易造成隐蔽副作用。',
      followUp: '执行 `const a = [3, 1, 2]; const b = a.sort();` 后，`a === b` 是 `true` 还是 `false`？如果想按数值升序排 `[10, 2, 1]` 又不改动原数组，该怎么写？',
    },
    {
      id: 'Q16',
      proficiency: '必会',
      contexts: ['面试常问', '项目常见', '深入追问'],
      category: 'JS 运行时',
      prompt: '什么是事件循环（Event Loop）？微任务和宏任务的执行顺序是什么？',
      answer: 'JS 单线程主栈先执行完当前同步任务，随后清空整个微任务队列（如 `Promise.then`、`queueMicrotask`、`await` 后续部分），然后才进入下一轮宏任务（如 `setTimeout`、I/O 事件回调）。',
      followUp: '如果一个 `Promise.then` 回调里不断递归 `Promise.resolve().then(...)` 产生新微任务，后面的 `setTimeout(..., 0)` 和浏览器渲染还能按时执行吗？这和在宏任务里递归 `setTimeout` 有何不同？',
    },
    {
      id: 'Q17',
      proficiency: '熟悉',
      contexts: ['深入追问'],
      category: 'JS 运行时',
      prompt: '为什么一段同步 CPU 密集循环会让浏览器页面卡死或 Node 接口全部超时？',
      answer: '因为 JS 业务代码默认在单一主线程执行，同步循环占住调用栈时，事件循环无法调度微任务、用户点击、画面渲染或其他请求的回调。耗时计算需分片、交给 Web Worker 或独立服务进程。',
      followUp: '页面上设了 `setTimeout(..., 100)` 的倒计时，同时主线程跑了一段 2 秒的同步大数组排序，第 100 毫秒时回调会准点触发吗？在浏览器和 Node 里各自怎么把重计算挪出主线程？',
    },
    {
      id: 'Q18',
      proficiency: '必会',
      contexts: ['面试常问', '项目常见'],
      category: 'JS 运行时',
      prompt: '`async/await` 与 `Promise` 是什么关系？`Promise.all` 和 `Promise.allSettled` 有何区别？',
      answer: '`async` 函数返回 Promise，`await` 挂起当前异步函数。`Promise.all` 在所有任务成功时按输入顺序给出值，遇到拒绝会提前失败，其他任务仍可能继续。`Promise.allSettled` 等全部结束后给出每个任务的状态与结果。',
      followUp: '3 个互不依赖的请求在 `async` 函数里连续写三次 `await`，和用 `Promise.all` 发起，总耗时趋势差在哪？若第 2 个请求失败，两者对第 1、3 个请求的结果处理有何不同？',
    },
    {
      id: 'Q19',
      proficiency: '必会',
      contexts: ['项目常见', '深入追问'],
      category: 'JS 运行时',
      prompt: '使用 `fetch()` 请求接口返回 HTTP 500 或 404 时，会自动进入 `catch` 吗？',
      answer: 'HTTP 404 和 500 本身不会使 `fetch` 返回的 Promise 被拒绝。代码应先检查 `response.ok` 或 `response.status`。网络错误和主动取消可能使请求失败，随后解析 JSON 也可能单独失败。',
      followUp: '若接口返回 HTTP 500 且响应体是 HTML 错误页而非 JSON，漏判 `response.ok` 直接调 `await response.json()`，`catch` 拿到的报错能直接看出是 500 吗？请求超时时 `fetch` 默认会自动取消吗？',
    },
    {
      id: 'Q20',
      proficiency: '了解',
      contexts: ['项目常见'],
      category: '模块系统',
      prompt: 'ESM（`import`/`export`）与 CommonJS（`require`/`module.exports`）的主要差异是什么？',
      answer: 'ESM 是语言标准，静态分析友好、支持顶层 `await` 和 Tree-shaking；CommonJS 是 Node 早期模块规范，运行时动态加载。阅读仓库时先看 `package.json` 的 `"type": "module"` 与 `tsconfig` 配置判断模块模式。',
      followUp: '如果 `package.json` 里没写 `"type": "module"`，直接用 `node run.js` 执行含 `import x from "./a.js"` 的文件会报什么错？写 `import` 时为什么要留意文件扩展名和模块解析配置？',
    },
    {
      id: 'Q21',
      proficiency: '必会',
      contexts: ['面试常问', '项目常见', '深入追问'],
      category: 'TS 类型',
      prompt: '什么是 TypeScript 的“类型擦除”？它与 Java 的类型系统有什么关键差别？',
      answer: '`interface`、`type`、类型注解和 `as` 断言不会自动产生运行时校验。Java 的类信息在 JVM 中可用，TS 中的类也会保留为 JS 值，普通 `enum` 通常还会生成运行时对象。Node.js 22.18+ 与 24+ 默认直跑 `.ts`（只做类型擦除），遇到 `enum` 或类参数属性会报错，因此新项目普遍改用字面量联合并开启 `erasableSyntaxOnly: true`。',
      followUp: '写 `if (data instanceof Order)` 时，当 `Order` 分别是 `interface` 和 `class`，哪一种能通过编译？为什么开启 `erasableSyntaxOnly` 或用 Node 直跑 `.ts` 时，普通 `enum` 会被拦截而字面量联合不会？',
    },
    {
      id: 'Q22',
      proficiency: '必会',
      contexts: ['面试常问', '项目常见'],
      category: 'TS 类型',
      prompt: '既然 TS 运行时没有类型校验，怎么安全地处理外部 API 返回的 JSON？',
      answer: '把外部输入先标为 `unknown` 而非直接 `as TargetType`，在系统边界使用手写类型守卫或运行时 schema 校验库（如 Zod 等，视项目而定）验证结构后，再让内部代码享受强类型。',
      followUp: '后端把 `amount` 从数字改成了字符串，前端仍写 `const order = (await res.json()) as Order;`，`tsc` 会报错吗？运行时执行 `order.amount.toFixed(2)` 会在哪里崩溃？',
    },
    {
      id: 'Q23',
      proficiency: '必会',
      contexts: ['面试常问', '项目常见', '深入追问'],
      category: 'TS 类型',
      prompt: '什么是结构化类型（Structural Typing）？与 Java 名义类型有什么区别？',
      answer: '赋值有方向。已有变量包含 `id` 和 `name` 时，可以传给只要求兼容 `id` 的函数，反过来可能缺少 `name`。类中的私有和受保护成员还有额外限制。Java 主要依据声明的继承与接口关系判断兼容性。',
      followUp: '假设两个类 `User` 和 `Product` 都有 `public id: string`，把 `Product` 实例传给接收 `User` 的函数在 TS 里能通过编译吗？若给其中一类加上 `private` 成员，兼容性会怎么变？',
    },
    {
      id: 'Q24',
      proficiency: '熟悉',
      contexts: ['深入追问'],
      category: 'TS 类型',
      prompt: '对象字面量直接赋值给类型时，有时多写一个字段会报错，但先存成变量再赋值却不报错，为什么？',
      answer: '直接传入对象字面量会触发多余属性检查，有助于发现拼写错误。先赋给变量时通常只检查目标要求的成员。还有一个边界，如果目标只有可选属性，而变量和它完全没有同名属性，仍然可能报错。',
      followUp: '给 `render(opts: { color?: string })` 传 `{ color: "red", size: 2 }`，直接传字面量和先存为变量再传，检查结果有什么不同？',
    },
    {
      id: 'Q25',
      proficiency: '必会',
      contexts: ['面试常问', '项目常见'],
      category: 'TS 类型',
      prompt: '`any` 和 `unknown` 有什么区别？为什么推荐用 `unknown` 替代 `any`？',
      answer: '`any` 会直接关闭类型检查，允许任意属性访问和赋值并污染下游；`unknown` 是类型安全的顶类型，允许接收任何值，但使用前必须通过类型检查收窄到具体类型。',
      followUp: '把 `let x: any = "hi"` 和 `let y: unknown = "hi"` 各自直接调 `.toUpperCase()`，编译结果有何不同？若函数返回值标了 `any`，调用方后续哪些类型检查会跟着失效？',
    },
    {
      id: 'Q26',
      proficiency: '熟悉',
      contexts: ['面试常问', '深入追问'],
      category: 'TS 类型',
      prompt: '`never` 类型代表什么？在工程里常见用途是什么？',
      answer: '`never` 是永远不会产生值的底类型（例如总是抛异常或死循环的函数返回值）。常见用途是配合联合类型做“穷尽性检查”，确保新增枚举分支时编译期立刻报错。',
      followUp: '在 `switch` 的 `default` 分支写了 `const _x: never = s;`，当联合类型 `Status` 新增 `"failed"` 却忘了加 `case` 时，编译器会在哪一行报错？若不写这个 `never` 赋值会怎样？',
    },
    {
      id: 'Q27',
      proficiency: '必会',
      contexts: ['面试常问', '项目常见'],
      category: 'TS 类型',
      prompt: '什么是可辨识联合（Discriminated Union）？它解决了什么问题？',
      answer: '多个对象类型共享一个字面量判别字段（如 `status: "loading" | "ok" | "error"`）。通过 `if`/`switch` 判断该字段后，TS 能自动收窄对应分支上的可用属性，让非法状态组合难以表示。',
      followUp: '相比 `{ loading: boolean; data?: Order; error?: string }`，可辨识联合能阻止哪类“不可能同时成立的字段组合”？在 `case "ok":` 分支里能不加非空断言就读 `res.data.id` 吗？',
    },
    {
      id: 'Q28',
      proficiency: '熟悉',
      contexts: ['项目常见', '深入追问'],
      category: 'TS 类型',
      prompt: '常见的类型收窄方式有哪些？使用 `x is T` 类型谓词有什么风险？',
      answer: '常用 `typeof`、`instanceof`、`in`、真值/判空判断以及判别字段比较。自定义类型谓词 `x is T` 由开发者保证正确性，如果内部检查漏字段，编译器仍会信任该断言。',
      followUp: '假设写了 `function isOrder(x: unknown): x is Order { return typeof x === "object" && x !== null; }`，编译器会警告漏查了 `id` 和 `amount` 吗？运行期传入 `{}` 后错误会在哪里爆发？',
    },
    {
      id: 'Q29',
      proficiency: '必会',
      contexts: ['面试常问', '项目常见'],
      category: 'TS 类型',
      prompt: '`interface` 和 `type` 有什么区别？项目里一般怎么读/用？',
      answer: '两者都能描述对象结构并可相互扩展。`interface` 支持同名声明合并、常用于定义对象契约与类实现；`type` 还可以表达联合、交叉、元组、条件/映射等更丰富的类型组合。',
      followUp: '如果在同一作用域里写了两次 `interface User`，和写了两次 `type User = ...`，编译器分别怎么处理？要表达 `"pending" | "paid"` 联合类型时只能用哪一个？',
    },
    {
      id: 'Q30',
      proficiency: '熟悉',
      contexts: ['面试常问', '项目常见'],
      category: 'TS 类型',
      prompt: '`Partial<T>`、`Pick<T, K>`、`Omit<T, K>`、`Record<K, V>` 分别做什么？',
      answer: '`Partial` 把属性全变可选；`Pick` 只保留指定键；`Omit` 剔除指定键；`Record` 定义键集合到值类型的映射。它们用于从单一领域类型派生表单/接口视图类型，减少重复定义。',
      followUp: '假设 `User` 含 `id`、`name`、`passwordHash`，构造“更新昵称入参”和“返回前端的用户信息”时各自怎么用 `Pick`/`Omit`/`Partial`？直接用 `Partial<User>` 当更新入参有什么风险？',
    },
    {
      id: 'Q31',
      proficiency: '熟悉',
      contexts: ['面试常问'],
      category: 'TS 类型',
      prompt: '泛型参数 `<T extends { id: string }>` 表达什么意思？',
      answer: '对类型参数 `T` 施加结构约束：传入的任意类型只要至少包含 `id: string` 属性即可，无需继承某个特定基类；函数体内因此可以安全访问 `item.id`。',
      followUp: '给 `function getId<T extends { id: string }>(item: T): string` 分别传入 `{ id: "1", title: "book" }` 和 `{ id: 1 }` 会怎样？若函数要把原对象原样返回，改用普通参数 `item: { id: string }` 会丢掉什么类型信息？',
    },
    {
      id: 'Q32',
      proficiency: '必会',
      contexts: ['项目常见', '面试常问'],
      category: 'TS 工程',
      prompt: '阅读 TS 项目时，为什么先看 `tsconfig.json` 的 `strict` 与 `strictNullChecks`？',
      answer: '`strict` 开启一组严格检查，子选项还可以单独覆盖。TS 6.0+ 已将 `strict` 默认改为 `true`（TS 5.x 项目若未显式开启则默认为 `false`）。开启 `strictNullChecks` 后 `find` 的结果通常要处理 `undefined`，关闭它时编译器可能不提醒你判空，运行时仍然可能缺值。',
      followUp: '执行 `const u = users.find(x => x.id === "1"); console.log(u.name);`，在 `strictNullChecks` 开启和关闭时 `tsc` 各自如何反应？强行写成 `u!.name` 过编译后少了哪层保护？',
    },
    {
      id: 'Q33',
      proficiency: '了解',
      contexts: ['项目常见'],
      category: 'TS 工程',
      prompt: '`.d.ts` 类型声明文件里为什么没有运行时代码？',
      answer: '`.d.ts` 只向编译器描述已有 JS 库、全局对象或模块的类型形状，供 IDE 提示与类型检查使用，本身不生成任何 JS 输出。',
      followUp: '如果在一个 `.d.ts` 文件里把外部 JS 库的字段名拼错了，运行 `tsc` 检查会立刻报错吗？真正运行到那行代码时会发生什么？',
    },
    {
      id: 'Q34',
      proficiency: '了解',
      contexts: ['项目常见'],
      category: 'TS 工程',
      prompt: '`noEmit: true` 通常出现在什么配置中？',
      answer: '常见于由 Vite（8.0 起默认 Rolldown + Oxc）、esbuild/SWC、Astro 等工具负责转译打包、而 `tsc`（或 Node.js 原生类型擦除直跑 `.ts` 配合 CI 检查）只负责类型检查的项目中，表示运行 `tsc` 不输出 `.js` 文件。',
      followUp: '一个 Astro 或 Vite 项目只跑了打包构建命令而没跑 `tsc --noEmit`，某处 TS 类型写错了会不会一定阻止构建成功？这两步各自负责什么？',
    },
    {
      id: 'Q35',
      proficiency: '必会',
      contexts: ['面试常问', '项目常见', '深入追问'],
      category: '代码阅读',
      prompt: '判断下面代码的输出顺序并解释原因。\n\n```javascript\nconsole.log("A");\nsetTimeout(() => console.log("B"), 0);\nPromise.resolve().then(() => console.log("C"));\nconsole.log("D");\n```',
      answer: '输出顺序为 `A`、`D`、`C`、`B`。先执行同步代码 `A` 与 `D`，主栈清空后先清空微任务队列输出 `C`，最后执行宏任务回调输出 `B`。',
      followUp: '若在 `Promise.resolve().then(() => console.log("C"))` 的回调内部再加一句 `Promise.resolve().then(() => console.log("E"))`，`E` 会排在 `B` 前面还是后面？若把 `E` 改成放进 `setTimeout` 回调里呢？',
    },
    {
      id: 'Q36',
      proficiency: '必会',
      contexts: ['面试常问', '项目常见', '深入追问'],
      category: '代码阅读',
      prompt: '分析下面代码的风险并说明更稳妥的做法。\n\n```typescript\ninterface Order { id: string; amount: number }\nasync function fetchOrder(url: string): Promise<Order> {\n  const res = await fetch(url);\n  return (await res.json()) as Order;\n}\n```',
      answer: '存在两处典型风险：一是未检查 `res.ok`，4xx/5xx 也会尝试当 JSON 解析并直接返回；二是 `as Order` 仅在编译期生效，运行期不会验证 `id` 和 `amount` 的存在及类型。应先判 `res.ok`，再把 JSON 视为 `unknown` 并做运行时结构校验。',
      followUp: '如果后端返回 HTTP 200 但 JSON 是 `{"id": "1", "amount": "100"}`（`amount` 变成了字符串），补上 `res.ok` 检查后问题就解决了吗？为什么只靠 `try/catch` 包住这段 `await` 也拦不住这种漂移？',
    },
    {
      id: 'Q37',
      proficiency: '了解',
      contexts: ['项目常见'],
      category: 'Vue 3',
      prompt: '读 `.vue` 单文件组件时，`<script setup lang="ts">`、`<template>` 和 `<style scoped>` 各管什么？',
      answer: '`<script setup lang="ts">` 声明响应式状态、导入和事件函数，顶层绑定会自动暴露给模板；`<template>` 声明界面结构与数据绑定；`<style scoped>` 在构建期给元素和选择器加唯一属性以限制样式作用范围（不是浏览器原生 Shadow DOM）。',
      followUp: '如果在 `<style scoped>` 里写了 `.card .title`，它会影响子组件内部同名元素吗？`<script setup>` 里顶层 `const` 声明的函数和变量，为什么不用 `return` 就能直接写进 `<template>`？',
    },
    {
      id: 'Q38',
      proficiency: '熟悉',
      contexts: ['面试常问', '项目常见', '深入追问'],
      category: 'Vue 3',
      prompt: 'Vue 3 里 `ref` 和 `reactive` 有什么区别？为什么解构 `reactive` 对象容易踩坑？',
      answer: '`ref` 通过带 `.value` 的包装对象支持原始值和对象，脚本中通过 `.value` 读写，模板顶层会自动解包；`reactive` 用 `Proxy` 直接代理对象，但把其中的原始字段解构出来（如 `const { paid } = state`）得到的是普通值快照，失去了与原代理对象的依赖连接。',
      followUp: '写 `const state = reactive({ count: 0 }); let { count } = state; state.count = 1;`，后续模板里渲染的 `count` 会跟着更新吗？应该用什么工具函数或写法保留响应式？',
    },
    {
      id: 'Q39',
      proficiency: '熟悉',
      contexts: ['面试常问', '项目常见'],
      category: 'Vue 3',
      prompt: '`computed`、`watch` 和 `watchEffect` 各自用在什么场景？为什么不要在 `computed` 里发请求？',
      answer: '`computed` 用于纯派生值，会基于响应式依赖自动缓存，依赖不变时直接复用结果；`watch` 显式声明监听源并可拿到新旧值，适合在变化时执行异步请求或副作用；`watchEffect` 会立即执行并自动收集回调里读到的响应式依赖。在 `computed` 里发请求会产生不可预测的副作用且与缓存模型冲突。',
      followUp: '当用户频繁切换订单 ID 触发 `watch(orderId, ...)` 发请求时，如果不使用 `onCleanup` 或 `AbortController`，会有什么并发结果错位风险？`watch` 默认会在组件挂载时立刻执行一次吗？',
    },
    {
      id: 'Q40',
      proficiency: '熟悉',
      contexts: ['面试常问', '项目常见'],
      category: 'Vue 3',
      prompt: 'Vue 中 `v-if` 与 `v-show` 的差异是什么？为什么不建议 `v-for` 与 `v-if` 同写在一个标签上，也不宜随便用数组下标作 `:key`？',
      answer: '`v-if` 条件为假时不渲染或直接销毁对应 DOM（适合低频切换或避免子组件初始化）；`v-show` 始终渲染 DOM，只切换 CSS `display`（适合高频显隐）。Vue 3 中同元素上的 `v-if` 先于 `v-for` 求值，访问不到循环变量。可增删或重排的列表用下标作 `:key` 会让节点与本地输入状态错位。',
      followUp: '一个需要每点一次 Tab 就来回切换的筛选面板，和一个包含权限控制与初始化请求的管理弹窗，各自更适合 `v-show` 还是 `v-if`？想过滤列表后再 `v-for`，应该先用什么构造过滤数组？',
    },
    {
      id: 'Q41',
      proficiency: '熟悉',
      contexts: ['项目常见', '面试常问'],
      category: 'Vue 3',
      prompt: '`v-model` 的本质是什么？为什么子组件不能直接修改收到的 `props`？',
      answer: '`v-model` 是单向数据流的语法糖：展开后相当于传入当前值属性并监听对应的更新事件来改写父级状态。子组件直改 `props` 会破坏“谁拥有状态、谁负责修改”的清晰边界。注意 Vue 3 对 `props` 仅做浅层只读保护（`shallowReadonly`）：顶层重赋值（`props.order = ...`）会告警并被拦截，但修改嵌套属性（如 `props.order.note = "x"`）不会触发 Vue 运行时警告，却会静默改坏父级数据。',
      followUp: '如果子组件确实想编辑一个父组件传进来的订单表单对象，直接写 `props.order.note = "x"` 和通过 `emit` 让父组件更新，在排查“是谁改坏了数据”时差别在哪？',
    },
    {
      id: 'Q42',
      proficiency: '熟悉',
      contexts: ['面试常问', '项目常见'],
      category: 'Vue 3',
      prompt: 'Vue 3 中 `props`/`emit`、`slot` 和 `provide`/`inject` 分别适合什么层级的通信？',
      answer: '父子间传数据与事件优先用 `props` 和 `emit`；父组件想往子组件骨架里插入自定义模板片段用 `<slot>`（插槽）；跨很多层祖先和后代共享主题、语言或上下文对象时用 `provide`/`inject`，避免每一层中间组件都无意义透传 `props`。',
      followUp: '在 Vue 3.5+ 中使用 `const { order } = defineProps<{ order: Order }>()` 解构后，直接把 `order` 传给 `watch(order, ...)` 还能触发监听吗，应该怎么写？',
    },
    {
      id: 'Q43',
      proficiency: '熟悉',
      contexts: ['项目常见', '深入追问'],
      category: 'Vue 3',
      prompt: 'Vue 3 的组合式函数（Composable，`useXxx`）和普通工具函数有什么差别？事件监听和定时器应该在哪清理？',
      answer: '普通工具函数通常无状态、输入决定输出；Composable 内部会使用 `ref`/`computed`/`watch`/生命周期钩子来封装可复用的有状态逻辑，每次调用都创建一份独立状态。组件内挂载的 DOM 监听、定时器或订阅应在 `onUnmounted` 或 `watch` 的 `onCleanup` 里撤销。',
      followUp: '如果页面 A 和页面 B 都调用了同一个 `useOrderQuery(id)`，两者拿到的是同一份共享缓存对象还是两份独立 `ref`？如果 `onMounted` 注册了 `window.addEventListener("resize", ...)` 却没移除，来回切路由 10 次会发生什么？',
    },
    {
      id: 'Q44',
      proficiency: '了解',
      contexts: ['项目常见', '面试常问'],
      category: 'Vue 3',
      prompt: 'Vue Router 和 Pinia 在项目里各自管什么？为什么从 Pinia store 解构状态常看到 `storeToRefs(store)`？',
      answer: 'Vue Router 负责 URL 与页面组件映射、动态参数、嵌套布局和导航守卫；Pinia 负责跨页面共享的应用级状态（`state`、`getters`、`actions`）。因为 Pinia store 本身是响应式对象，直接解构状态/getter 会断开追踪，所以用 `storeToRefs` 转为保持响应性的 `ref`，而 `action` 函数可直接解构。',
      followUp: '如果管理员页面只靠 Vue Router 的 `beforeEach` 守卫拦截普通用户，后端 API 却没校验角色，普通用户还能访问到数据吗？为什么？',
    },
    {
      id: 'Q45',
      proficiency: '熟悉',
      contexts: ['项目常见', '深入追问'],
      category: 'Vue 3 诊断',
      prompt: '指出下面 AI 生成的 Vue 3 片段里的主要隐患。\n\n```vue\n<script setup lang="ts">\nimport { reactive } from "vue";\ntype Order = { id: string; paid: boolean };\nconst props = defineProps<{ order: Order; list: Order[] }>();\nconst state = reactive({ keyword: "" });\nconst { keyword } = state;\nfunction markPaid() { props.order.paid = true; }\n</script>\n<template>\n  <button type="button" @click="markPaid">标记已付</button>\n  <ul>\n    <li v-for="(item, idx) in props.list" v-if="item.paid" :key="idx">{{ keyword }}</li>\n  </ul>\n</template>\n```',
      answer: '至少有四处典型问题：1) `const { keyword } = state` 解构了 `reactive` 对象，丢失响应式；2) `props.order.paid = true` 直接修改对象 prop 的嵌套属性，因为 `props` 是浅层只读甚至不会触发 Vue 运行时警告，却静默违背单向数据流；3) Vue 3 中 `v-for` 与 `v-if` 写在同一节点上，`v-if` 优先级更高导致访问不到 `item`；4) `:key="idx"` 使用数组下标，列表排序或增删时易错位（应改为先用 `computed` 过滤再以 `item.id` 作 `:key`）。',
      followUp: '修复时如果把 `v-if` 挪到外层 `<template v-for>` 内的子元素上，还是提前用 `computed` 生成 `paidList` 再渲染，哪种读起来更清楚且更容易配合 TS 类型收窄？',
    },
    {
      id: 'Q46',
      proficiency: '熟悉',
      contexts: ['项目常见', '面试常问'],
      category: 'React',
      prompt: '阅读 TSX/JSX 时，它和普通 HTML 有哪些高频语法区别？`{orders.length && <OrderList />}` 有什么陷阱？',
      answer: 'JSX 会编译为 JS 函数调用，因此 `class` 要写 `className`、`for` 写 `htmlFor`、事件用驼峰（如 `onClick`）、花括号 `{}` 里放 JS 表达式，多个平级节点需包 `<>...</>`。`{orders.length && <OrderList />}` 在空数组时左侧求值为数字 `0`，React 会直接把 `0` 渲染到屏幕上，应改为 `orders.length > 0 && ...` 或三元表达式。',
      followUp: '如果把空字符串 `""` 或布尔值 `false` 放在 `&&` 左侧，React 会渲染出文本吗？为什么偏偏 `0` 和 `NaN` 会出现在页面上？',
    },
    {
      id: 'Q47',
      proficiency: '熟悉',
      contexts: ['面试常问', '项目常见'],
      category: 'React',
      prompt: '怎么理解 React 的 `UI = f(state)`？为什么原地 `items.push(x)` 再 `setItems(items)` 往往不更新界面？',
      answer: 'React 把函数组件当成依据当前 `props` 和 `state` 返回界面描述树的函数，且靠 `Object.is` 比较新旧状态值决定是否重渲染。原地 `push` 没有改变数组引用地址，React 会判断“引用没变”而跳过更新；应创建新数组/新对象（如 `[...items, x]` 或 `map`）。',
      followUp: '如果一个组件没有用 `useState`，而是修改了外层普通变量 `let total = 0; total += 1;`，页面会自动刷新吗？在 React 里触发重渲染的官方机制是什么？',
    },
    {
      id: 'Q48',
      proficiency: '熟悉',
      contexts: ['面试常问', '项目常见', '深入追问'],
      category: 'React',
      prompt: '为什么说 React 里的 `state` 像一张“快照”？`setCount(count + 1)` 和 `setCount(c => c + 1)` 连续调用时有何差别？',
      answer: '每次渲染函数执行时拿到的 `state` 值在该次渲染周期内是固定的。在同一个点击事件里连写三次 `setCount(count + 1)`，三次读到的都是同一个旧快照（最终只加 1）；传函数式更新 `setCount(c => c + 1)` 会把更新排入队列，每次拿到上一笔计算后的最新值（最终加 3）。',
      followUp: '在 `setOrder({ id: "43", paid: true })` 紧接着的下一行执行 `console.log(order.id)`，打印的是 `"42"` 还是 `"43"`？若想在更新后观察新状态或做计算，应该怎么处理？',
    },
    {
      id: 'Q49',
      proficiency: '熟悉',
      contexts: ['面试常问', '项目常见', '深入追问'],
      category: 'React',
      prompt: '`useEffect` 的依赖数组（省略 / `[]` / `[orderId]`）各表示什么？清理函数何时运行，为何异步请求要防竞态？',
      answer: '省略依赖会在每次渲染后执行；`[]` 仅在挂载后执行（开发模式下 Strict Mode 会刻意多跑一次“挂载 → 清理 → 再挂载”以检查漏清理）；`[orderId]` 在 `orderId` 变化后先跑上轮 cleanup 再执行新一轮。网络请求可能后发先至，若不配合 `AbortController` 或 `cancelled` 标志在 cleanup 中丢弃旧响应，就会出现旧数据覆盖新页面的竞态。',
      followUp: '如果只是想根据 `orders` 数组算出 `paidCount` 展示在界面上，有必要放进 `useEffect` + 另一个 `useState` 吗？这样做会多出哪一次额外渲染或同步漏洞？',
    },
    {
      id: 'Q50',
      proficiency: '熟悉',
      contexts: ['面试常问', '深入追问'],
      category: 'React',
      prompt: '什么是 React 里的“过期闭包（stale closure）”？为什么 `setInterval` 或异步回调里常读到旧 `state`？',
      answer: '组件每次渲染都会创建新的局部变量和闭包。如果一个在首次渲染时创建的函数（如 `useEffect(..., [])` 里注册的 `setInterval` 回调）捕获了当时的 `count = 0`，之后即便界面重新渲染到 `count = 5`，那个旧回调里读到的 `count` 仍是 `0`。常见修复是补齐依赖、改用函数式更新 `setCount(c => c + 1)`，或在 React 19.2+ 中用 `useEffectEvent` 抽离“读最新值但不触发重跑”的事件逻辑。',
      followUp: '假设 `useEffect(() => { const id = setInterval(() => console.log(count), 1000); return () => clearInterval(id); }, []);` 跑了 5 秒且用户点了 3 次加一，控制台会一直打印什么？如果把 `count` 加进依赖数组，定时器会怎么重新调度？',
    },
    {
      id: 'Q51',
      proficiency: '熟悉',
      contexts: ['面试常问', '项目常见'],
      category: 'React',
      prompt: 'React 组件通信里的 `props`、`children`、状态提升、`Context` 和自定义 Hook 各解决什么问题？',
      answer: '`props` 和回调 prop 负责父子单向数据与事件；`children` 用于组件内容组合（类似 Vue 默认插槽）；状态提升把多个兄弟要共享的 state 放到最近共同父组件；`Context` 跨深层传递全局/子树配置；自定义 Hook（`useXxx`）复用有状态逻辑，但每次调用相互独立，不自动共享数据值。',
      followUp: '如果两个相邻页面组件都调用了 `useOrderQuery("42")`，而且内部只用了 `useState` + `useEffect`，它们会自动共用一份接口请求结果还是各自发一次请求？',
    },
    {
      id: 'Q52',
      proficiency: '熟悉',
      contexts: ['面试常问', '项目常见'],
      category: 'React',
      prompt: '为什么 React Hooks 不能写在 `if` 或循环里？`useRef` 和 `useState` 的核心差别是什么？',
      answer: 'React 在内部按固定调用顺序把 Hooks 对应到当前组件的状态槽位；如果条件分支跳过了某个 Hook，后续所有槽位都会错位。`useRef` 返回跨渲染持久化的 `{ current }` 可变对象，改它不会触发重渲染（适合 DOM 引用、定时器 ID）；`useState` 改值会调度组件重渲染。',
      followUp: '在 React 19 中读到函数组件参数直接写 `function Input({ ref })`，为什么合法且无需额外包裹？把 `ref.current` 从 `0` 改成 `1` 后页面上的数字会刷新吗？',
    },
    {
      id: 'Q53',
      proficiency: '了解',
      contexts: ['面试常问', '项目常见', '深入追问'],
      category: 'React',
      prompt: '`useMemo`/`useCallback` 和 React Compiler 各自做什么？React 生态里如何区分 Zustand、TanStack Query 以及 CSR/SSR/RSC？',
      answer: '`useMemo` 缓存计算值，`useCallback` 缓存函数引用，仅在重计算或需要引用稳定时才有意义；React Compiler（1.0 稳定版）可在构建期对符合规则的组件自动记忆化。生态上 Zustand/Context 常管客户端 UI 状态，TanStack Query 常管服务端接口缓存；CSR 在浏览器全量渲染，SSR 先由服务端生成 HTML 再 hydration，RSC（服务端组件）则允许部分组件仅在服务端运行，用 `\'use client\'` 标出客户端交互边界。',
      followUp: '如果某个项目已经用 TanStack Query 管订单接口数据，审阅 AI 代码时看到它又把同一份订单列表复制一份塞进 Zustand store 或手写 `useEffect`，可能会埋下什么同步问题？',
    },
    {
      id: 'Q54',
      proficiency: '熟悉',
      contexts: ['项目常见', '深入追问'],
      category: 'React 诊断',
      prompt: '指出下面 AI 生成的 React 片段里的主要隐患。\n\n```tsx\nfunction OrderPanel({ orderId }: { orderId: string }) {\n  const [items, setItems] = useState<string[]>([]);\n  useEffect(() => {\n    fetch(`/orders/${orderId}`).then(r => r.json()).then(d => {\n      items.push(d.title);\n      setItems(items);\n    });\n  }, []);\n  return <ul>{items.map((t, i) => <li key={i}>{t}</li>)}</ul>;\n}\n```',
      answer: '至少有五组典型问题：1) 依赖数组是 `[]`，漏掉了 `orderId`，切换订单后不会重新拉数；2) URL 缺少 `encodeURIComponent(orderId)`，未检查 `r.ok`、未加 `.catch()` 处理失败，也未把 `d` 当 `unknown` 做字段校验；3) 缺少 `AbortController` 或 `cancelled` 清理守卫，存在请求竞态和卸载后写状态风险；4) `items.push(d.title)` 原地改数组且传入同一引用，React 会跳过重渲染（应改用函数式更新 `prev => [...prev, title]`）；5) 使用数组索引 `key={i}`。',
      followUp: '补上 `[orderId]` 依赖并改为 `setItems(prev => [...prev, title])` 后，如果用户快速从订单 `42` 切到 `43` 且 `42` 响应更慢（或在开发模式 Strict Mode 下触发两次 effect），列表会出现什么现象？',
    },
    {
      id: 'Q55',
      proficiency: '熟悉',
      contexts: ['面试常问', '项目常见'],
      category: '框架对照',
      prompt: '从更新机制出发，Vue 3 和 React 最本质的区别是什么？读两种代码时分别该盯住哪里？',
      answer: 'Vue 3 通过编译期模板和 `Proxy` 自动追踪读写依赖，允许直接修改 `.value`/属性并精准触发局部更新；React 把每次渲染视为基于不可变快照的函数计算 `UI = f(state)`，通过 `setState` 传入新值触发组件重执行再 diff 更新 DOM。读 Vue 时重点盯响应式是否断开（解构/`reactive`/`storeToRefs`），读 React 时重点盯引用是否不可变、闭包依赖是否完整与副作用是否多余。',
      followUp: '把同一段订单查询功能分别放到 Vue 3 和 React 里，哪些概念其实一一对应（例如 `computed`、`watch`、`slot`、`provide`/`inject`）？',
    },
    {
      id: 'Q56',
      proficiency: '熟悉',
      contexts: ['项目常见'],
      category: '工程阅读',
      prompt: '打开一个陌生的 Vue 或 React 前端仓库时，先读哪 5 类文件能最快理清整体骨架？',
      answer: '按顺序看：1) `package.json`（确认框架版本、路由/状态/请求/校验库及校验命令）；2) 构建与 TS 配置（`vite.config.*`、`tsconfig.json` 等，查别名、代理与 `strict`）；3) `index.html` 与 `main.ts`/`main.tsx`（看挂载点、Router、Store/Provider 与全局样式）；4) 路由目录或 `app/` 文件路由（按 URL 找到页面组件）；5) `src/api/` 与 `stores/`、`composables/`/`hooks/`（查请求校验、缓存与错误态）。',
      followUp: '拿到一个 React 或 Vue 项目，想确认 `tsc` 类型检查有没有真正在 CI/构建脚本里执行，应该先去哪个文件的哪个字段查？',
    },
    {
      id: 'Q57',
      proficiency: '熟悉',
      contexts: ['项目常见', '深入追问'],
      category: 'AI 代码审阅',
      prompt: '让 AI 写完 Vue 或 React 页面后，哪怕构建和类型检查都通过了，还必须人工核验哪几类高频隐蔽风险？',
      answer: '重点核验五类：1) 状态归属与更新语义（有无冗余 state、Vue 解构断链或浅只读 props 误改、React 原地修改或漏依赖）；2) 异步边界与竞态（是否判 `res.ok`、用 `encodeURIComponent` 与 `unknown` 运行时校验而非直接 `as`、是否有 loading/empty/error 三态和取消旧请求）；3) 列表 `key` 与条件渲染（业务 ID、`v-for`/`v-if`、`{count > 0 && ...}`）；4) 副作用清理（定时器/监听/订阅在卸载或依赖变化时撤销）；5) 类型、安全与验证（是否混入 `any`/`as`/`!.`/`v-html`/`dangerouslySetInnerHTML`，是否误把前端路由守卫当成后端鉴权，以及是否分别跑了类型检查与构建）。',
      followUp: '为什么“Vite build 成功”不能等同于“TypeScript 类型安全”或“界面逻辑没有竞态与安全隐患”？你会怎样在提交前把 AI 的自查结论拆成可验证命令？',
    },
    {
      id: 'Q58',
      proficiency: '熟悉',
      contexts: ['项目常见', '面试常问'],
      category: '安全边界',
      prompt: '为什么 Vue 的 `v-html` 和 React 的 `dangerouslySetInnerHTML` 都不能直接渲染用户输入？它们与 `{{ }}` / `{}` 有何区别？',
      answer: 'Vue 的 `{{ text }}` 和 React 的 `{text}` 默认会把值当作纯文本转义输出，类似原生 DOM 的 `textContent`；而 `v-html` 与 `dangerouslySetInnerHTML` 会像 `innerHTML` 一样把字符串当 HTML 解析执行，一旦混入用户输入就可能触发跨站脚本攻击（XSS）。',
      followUp: '如果产品确实要展示一段允许加粗和链接的富文本内容，不能直接禁掉格式时，通常需要先经过什么处理（并核对后端/渲染两端的允许标签列表）？',
    },
  ],
  sidebarVideoLinks: [
    { label: '尚硅谷：TypeScript 教程 ↗', url: TS_MAIN_VIDEO_URL },
    { label: '小马哥：JS 核心教程 ↗', url: TS_JS_VIDEO_URL },
    { label: 'pink老师：HTML/CSS ↗', url: TS_HTML_CSS_VIDEO_URL },
    { label: 'TS Java/C# 开发者指南 ↗', url: 'https://www.typescriptlang.org/docs/handbook/typescript-in-5-minutes-oop.html' },
    { label: 'Vue 3 官方中文文档 ↗', url: 'https://cn.vuejs.org/guide/essentials/reactivity-fundamentals.html' },
    { label: 'React 官方中文文档 ↗', url: 'https://zh-hans.react.dev/' },
  ],
  sidebarVideoNote: 'Vue 3 与 React 以读懂机制、看懂仓库和审阅 AI 生成代码为主，不要求从零手写。',
};

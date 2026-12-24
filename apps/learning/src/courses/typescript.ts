import { applyCourseEnrichment } from './enrich';
import { typescriptBasics } from './typescript-basics';
import { tsMod1Enrich, tsMod1Lab } from './typescript-enrich/mod1';
import { tsMod2Enrich, tsMod2Lab } from './typescript-enrich/mod2';
import { tsMod3Enrich, tsMod3Lab } from './typescript-enrich/mod3';
import { tsMod4Enrich, tsMod4Lab } from './typescript-enrich/mod4';
import { tsMod5Enrich, tsMod5Lab } from './typescript-enrich/mod5';
import { tsMod6Enrich, tsMod6Lab, tsSetup } from './typescript-enrich/mod6';
import { DEFAULT_OVERVIEW_META, type LearningCourse } from './types';
import { videoPart, videoUrl } from './videos';

export const TYPESCRIPT_PROGRESS_STORAGE_KEY = 'ol:learn:typescript:v1';
export const TS_MAIN_VIDEO_URL = videoUrl('ts');
export const TS_JS_VIDEO_URL = videoUrl('es6');
export const TS_HTML_CSS_VIDEO_URL = videoUrl('html');

const baseTypescriptCourse: LearningCourse = {
  slug: 'typescript',
  codeLanguage: 'typescript',
  languageLabel: 'TypeScript',
  storageKey: TYPESCRIPT_PROGRESS_STORAGE_KEY,
  basics: typescriptBasics,
  pageTitle: 'TypeScript 零基础入门与进阶 · 编程学习',
  pageDescription:
    '先学 JavaScript 里的变量、判断、循环和数据结构，再用 TypeScript 标注类型。进阶阅读包括 HTML、CSS、Vue 和 React。',
  overview: {
    ...DEFAULT_OVERVIEW_META,
    title: 'HTML/CSS、JS/TS 与 Vue 3 / React 核心阅读',
    deck: '从原生订单表单到 Vue 3 和 React 订单查询，抓住同一个本质：状态变了，界面怎么同步更新。读懂两套心智模型，就能全面理解并审阅 AI 生成的前端代码。',
    background: 'HTML/CSS + JS + TS + Vue 3 / React',
    goal: '能看懂前端仓库里的 HTML/CSS 页面、JavaScript 异步与事件代码、TypeScript 类型定义与 `tsconfig.json`，并全面理解 Vue 3 与 React 的核心更新机制、组件通信、副作用清理和工程入口；编码交给 AI 时，能读懂改动意图并识别状态、竞态、渲染与安全风险。',
    boundaries: [
      'HTML/CSS 部分定位为“读懂真实项目的前置导览”，仅覆盖结构、语义、表单、选择器、盒模型、Flex/Grid 与 DOM 交互，不是完整网页设计或 UI 切图课程。',
      'Vue 3 与 React 模块定位为“能看懂、能全面理解、能审阅 AI 代码”，全部标注为「熟悉」或「了解」，不要求脱离文档手写完整前端应用，重点落在更新机制、数据流与高频缺陷识别。',
      '服务端渲染与全栈框架（Nuxt、Next.js、React Server Components）仅提供概念边界与识别线索，不展开完整工程配置课程。',
      '点击知识点下方的视频，可以在本页对照代码阅读。旧版构建工具、`tsconfig` 或早期框架示例请以 MDN、TypeScript、Vue 与 React 官方文档为准。',
      '本页题库为结合官方文档与公开题单整理改编和补充的自测要点，供口答自测核对，不代表任何特定公司的真题或频率统计。',
    ],
  },
  mainVideoLabel: 'Bilibili 课程 · TypeScript 基础',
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
      title: 'TypeScript Handbook · 类型兼容性',
      url: 'https://www.typescriptlang.org/docs/handbook/type-compatibility.html',
      note: '用对象和函数的例子，检查赋值方向与必需成员。',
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
  roadmapHeading: '进阶课',
  roadmapMeta: '勾选完成状态自动保存在本机浏览器',
  modules: [
    {
      id: 'ts-mod-1',
      title: '模块一 · HTML/CSS 与查单表单',
      focus: '从输入框、查询按钮和重置按钮开始，给同一张表单加上样式、提交事件和结果提示。',
      checkpoint: {
        title: '让表单给出反馈',
        criteria: [
          '能说出输入框的 `id`、`name` 和 `value` 分别用在哪里。',
          '能让表单在窄屏换行，给错误提示设置单独的样式。',
          '能用 42、99、abc 分别验证成功、未找到和输入错误。',
        ],
      },
      topics: [
        {
          id: 'ts-01',
          code: 'TS-01',
          title: '从 HTML 找到订单区',
          problem: '页面上能看见标题，为什么找不到代码里的数字 42？',
          summary: '先从 `main` 找到页面主体，再进入 `section`。开始标签里面的 `class` 给样式使用，`data-order-id` 给脚本保存编号。真正显示在页面上的文字位于 `h1` 的开始和结束标签之间。接下来四节会把查单表单放进这个区域。',
          proficiency: '必会',
          contexts: ['项目常见'],
          pitfall: '用 `<div>` 绑定点击事件代替 `<button>`，会导致键盘聚焦和无障碍行为缺失；忽略 `data-*` 往往会让 JS 交互逻辑断链。',
          codeExample: {
            language: 'html',
            caption: '订单页的外层结构',
            code: `<main>
  <section class="order-panel" data-order-id="42" aria-label="订单查询">
    <h1>订单查询</h1>
    <!-- TS-02 的表单与 TS-05 的状态输出挂在此容器内 -->
  </section>
</main>`,
            effect: '浏览器显示标题“订单查询”。检查元素时，可以在 section 上看到编号 42。',
          },
          videoLinks: [videoPart('html', 9, 'HTML 基本结构')],
          exercise: '只把 `data-order-id` 改成 99，标题会跟着变化吗？',
          answer: '不会。要把编号显示给读者，可以把标题文字改成 `订单查询 99`，也可以由脚本读取属性再写入标题。',
          tasks: ['在任意 HTML 源码中找出语义地标标签与 `data-*` 交互钩子', '区分 `id`（页面唯一）与 `class`（可复用样式/分组）'],
          questions: ['Q1', 'Q2'],
        },
        {
          id: 'ts-02',
          code: 'TS-02',
          title: '用表单接收订单号',
          problem: '在输入框里把 42 改成 99，为什么一点重置又成了 42？',
          summary: '`label` 的 `for` 指向输入框的 `id`，点击“订单号”就能定位到输入框。`value` 给出初始值，`name` 决定提交时用的字段名。两个按钮各自声明用途，一个提交当前值，一个恢复初始值。',
          proficiency: '必会',
          contexts: ['项目常见'],
          pitfall: '表单里的 `<button>` 默认 `type="submit"`，不显式写成 `type="button"` 可能会意外触发表单提交与整页刷新。',
          codeExample: {
            language: 'html',
            caption: '把这段表单放进上一节的 section',
            code: `<form id="order-form" class="order-form">
  <label for="order-id">订单号</label>
  <input id="order-id" class="field-input" name="orderId" value="42" />
  <button type="submit">查询</button>
  <button type="reset" id="reset-btn">重置</button>
  <p class="status" data-order-status aria-live="polite" hidden></p>
</form>`,
            effect: '输入框一开始显示 42。输入 99 后点击重置，输入框恢复为 42。提示段落暂时隐藏。',
          },
          videoLinks: [videoPart('html', 45, '表单域')],
          exercise: '把 `value="42"` 改成 `value=""`，输入 99 后重置会怎样？',
          answer: '输入框会清空。重置回到 HTML 声明的初始值，和上一次查询是否成功无关。',
          tasks: ['对照一个登录/筛选表单找出每个字段的 `name`、`type` 与 `label` 关联', '理解 `rel="noreferrer"` / `target="_blank"` 等常见链接属性'],
          questions: ['Q2'],
        },
        {
          id: 'ts-03',
          code: 'TS-03',
          title: '用 CSS 表示加载和失败',
          problem: '给表单加了一个类，里面的输入框为什么也变浅了？',
          summary: '`.order-form.is-loading` 中间没有空格，表示同一个元素同时有两个类。后面的空格表示再到它的后代里找 `.field-input`。这样只要切换外层表单的类，里面的输入框就会改变透明度。最后两条规则分别处理出错和隐藏。',
          proficiency: '必会',
          contexts: ['项目常见', '面试常问'],
          pitfall: '`.status.is-error` 匹配同时拥有两个类的元素，`.status .is-error` 匹配里面的后代。一个空格会改变查找范围。',
          codeExample: {
            language: 'css',
            caption: '给订单表单添加状态样式',
            code: `.field-input { border: 1px solid #bbb; }
.field-input:focus-visible { outline: 2px solid #2563eb; }
.order-form.is-loading .field-input { opacity: 0.6; }
.status.is-error { color: #b91c1c; }
.status[hidden] { display: none; }`,
            effect: '表单同时有 order-form 和 is-loading 时，输入框以 60% 的不透明度显示。可见的错误提示显示为红色。',
          },
          videoLinks: [videoPart('html', 67, '类选择器')],
          exercise: '把 `is-loading` 只加到输入框上，保留表单原来的类，还能命中变浅规则吗？',
          answer: '不能。选择器要求外层表单自己拥有两个类。可以在浏览器的元素面板中勾选类名，观察规则何时生效。',
          tasks: ['比较 `.card .title` 与 `#header .title` 的优先级高低', '认识继承属性（如字体、颜色）与非继承属性（如边框、外边距）'],
          questions: ['Q3', 'Q4'],
        },
        {
          id: 'ts-04',
          code: 'TS-04',
          title: '让表单在窄屏换行',
          problem: '输入框和两个按钮挤不下时，怎样让按钮排到下一行？',
          summary: '`display: flex` 让直接子元素沿主轴排布，默认方向是横向。`gap` 留出元素间距，`padding` 在表单内侧留白。缩小窗口时，`flex-wrap: wrap` 允许放不下的子元素换到下一行。',
          proficiency: '熟悉',
          contexts: ['项目常见', '面试常问'],
          pitfall: '默认 `content-box` 下 `width` 不含 padding 和 border，容易撑爆容器；阅读 Tailwind/BEM 等命名时要分清是样式类还是 JS 选择钩子。',
          codeExample: {
            language: 'css',
            caption: '用 Flex 布局排列上一节的表单',
            code: `.order-form {
  box-sizing: border-box; /* width 包含 padding 与 border */
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding: 12px;
}`,
            effect: '宽度足够时控件横排。逐渐缩窄表单，放不下的控件会整项换行，行间也留出 8px。',
          },
          videoLinks: [videoPart('html', 138, '盒子模型')],
          exercise: '只把 `wrap` 改成 `nowrap`，继续缩小窗口，控件会怎样排列？',
          answer: '控件会试着挤在同一行。可以收缩的先收缩，达到最小宽度后，内容可能超出表单。',
          tasks: ['用开发者工具看懂一段 `display: flex` 与 `grid-template-columns` 页面结构', '识别项目里的类命名风格（如 BEM `.block__elem--mod` 或原子类）'],
          questions: ['Q5', 'Q6'],
        },
        {
          id: 'ts-05',
          code: 'TS-05',
          title: '监听提交并更新提示',
          problem: '同一张表单怎样分别显示查到、没查到和输入错误？',
          summary: '把脚本放在表单之后。`querySelector` 先找到三个元素，提交事件触发后用 `preventDefault` 留在当前页。输入先去掉两端空格，再判断是否全是数字，最后才比较编号。`hidden` 决定是否显示提示，`textContent` 决定显示什么。',
          trace: {
            columns: ['输入', '经过的判断', '提示'],
            rows: [
              ['42', '是数字，查到订单', '订单 42：已支付'],
              ['99', '是数字，没有匹配', '未找到订单'],
              ['abc', '格式不符，提前返回', '订单号应为数字'],
            ],
          },
          proficiency: '必会',
          contexts: ['项目常见', '面试常问'],
          pitfall: '把用户可控字符串拼进 `innerHTML` 会引入 XSS 漏洞；更新纯文本应使用 `textContent`。',
          codeExample: {
            language: 'javascript',
            caption: '连接前四节的 HTML、CSS 和脚本',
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
            effect: '提交 42 显示“订单 42：已支付”，99 显示“未找到订单”，abc 显示“订单号应为数字”。重置会清除提示。',
          },
          videoLinks: [videoPart('js', 94, '事件监听')],
          exercise: '输入带空格的 ` 042 ` 并提交，会落入哪个分支？',
          answer: '去掉空格后得到 `042`，它全是数字，转换后又等于 42，所以走已支付分支。若前导零有业务含义，就应按字符串比较。',
          tasks: ['追踪一段事件监听代码，标出目标节点和状态切换属性', '分清 `event.target`（实际点击的子元素）与 `event.currentTarget`（绑定监听器的元素）'],
          questions: ['Q7', 'Q8'],
        },
      ],
    },
    {
      id: 'ts-mod-2',
      title: '模块二 · JavaScript 里的数据与执行顺序',
      focus: '先读懂订单字段和数组怎样变化，再看点击查询后同步代码和异步回调各在什么时候执行。',
      checkpoint: {
        title: '数据变化和异步顺序',
        criteria: [
          '能保留数值为 0 的优惠，并筛出所有已付编号。',
          '能根据调用方式判断方法读取的是谁的属性。',
          '能给同步日志、Promise 和计时器排序，并区分 404 和解析失败。',
        ],
      },
      topics: [
        {
          id: 'ts-06',
          code: 'TS-06',
          title: '解构、复制和缺省值',
          problem: '优惠金额是 0 时，怎样避免它被默认值 10 覆盖？',
          summary: '解构取出 `id` 后，剩余字段放进 `rest`。展开语法先复制订单，再用后写的 43 覆盖新对象的编号。`?.` 在优惠券为空时停止读取，`??` 只在左边是 `null` 或 `undefined` 时取右边的默认值，因此有效的 0 被保留下来。',
          proficiency: '必会',
          contexts: ['面试常问', '项目常见'],
          pitfall: '`...order` 只复制最外层。若里面有商品数组，直接修改新订单里的数组也可能影响旧订单。',
          codeExample: {
            language: 'typescript',
            caption: '保留旧编号和零元优惠',
            code: `const order = {
  id: 42,
  coupon: null as { code: string } | null,
  discount: 0,
};
const { id, ...rest } = order;
const updated = { ...order, id: 43 };
const code = rest.coupon?.code ?? 'NONE';
const fee = order.discount ?? 10;

console.log(id, updated.id);
console.log(code, fee);`,
            output: '42 43\nNONE 0',
          },
          videoLinks: [videoPart('es6', 7, '解构')],
          exercise: '只把最后一个 `??` 改成 `||`，对第二行有什么影响？',
          answer: '第二行变为 `NONE 10`。`||` 遇到 0、空字符串或假值也会取右侧的值。',
          tasks: ['对照 `0`、`""`、`null`、`undefined`、`[]` 的布尔转换结果', '读懂浅拷贝 `{ ...obj }`、`[...arr]` 与可选链 `?.` / 空值合并 `??`（区别于 `||`）'],
          questions: ['Q9', 'Q10', 'Q11'],
        },
        {
          id: 'ts-07',
          code: 'TS-07',
          title: '方法里的 this 指向谁',
          problem: '同一个格式化方法，换个调用者为什么前缀会变？',
          summary: '普通方法的 `this` 取决于调用方式。第一次点号左边是 `service`，第二次是 `other`。最后的箭头函数在 `service` 的方法内创建，保留了外层方法的 `this`，交给别处调用也能读到原前缀。',
          proficiency: '必会',
          contexts: ['面试常问', '项目常见', '深入追问'],
          pitfall: '把普通方法单独拿出来当回调时，原来的点号调用关系会消失。可以用箭头函数包一层，显式调用 `service.format(id)`。',
          codeExample: {
            language: 'javascript',
            caption: '让两个对象共用一个方法',
            code: `const service = {
  prefix: 'ORDER',
  format(id) { return this.prefix + '-' + id; },
  makeLabel() { return id => this.prefix + '-' + id; },
};
const other = { prefix: 'ITEM', format: service.format };

console.log(service.format(42));
console.log(other.format(42));
const label = service.makeLabel();
console.log(label(42));`,
            output: 'ORDER-42\nITEM-42\nORDER-42',
          },
          videoLinks: [videoPart('es6', 6, '箭头函数 this')],
          exercise: '把最后的 `service.makeLabel()` 改成 `service.makeLabel.call(other)`，最后一行会是什么？',
          answer: '`ITEM-42`。`call` 让外层方法以 `other` 为调用者，里面创建的箭头函数随之记下这个对象。',
          tasks: ['复现并修复方法作为回调时的 `this` 丢失', '区分 `call`/`apply`/`bind` 的语义'],
          questions: ['Q12', 'Q13', 'Q14'],
        },
        {
          id: 'ts-08',
          code: 'TS-08',
          title: '筛选、转换和查找数组',
          problem: '要列出所有已付编号，和只查一笔订单，分别用哪个方法？',
          summary: '`filter` 先留下状态为真的两笔订单，`map` 再从每笔订单里取出编号。两步都返回新数组。`find` 只寻找第一个符合条件的元素，找不到会得到 `undefined`。',
          proficiency: '熟悉',
          contexts: ['面试常问', '项目常见'],
          pitfall: '对共享数组调用 `arr.sort()` 会直接破坏原顺序；不改原数组可用 ES2023 标准方法 `arr.toSorted()`（主流浏览器与 Node 20+ 均已支持）或先复制再排序。',
          codeExample: {
            language: 'typescript',
            caption: '分别拿到一组编号和一笔订单',
            code: `const orders = [
  { id: 41, paid: false },
  { id: 42, paid: true },
  { id: 43, paid: true },
];
const paidIds = orders.filter(o => o.paid).map(o => o.id);
const hit = orders.find(o => o.id === 42);
console.log(paidIds.join(','));
console.log(hit?.id ?? '未找到');`,
            output: '42,43\n42',
          },
          videoLinks: [videoPart('js', 134, '数组的 map 和 join 方法')],
          exercise: '把 `find` 里的 42 改成 99，最后一行会怎样？',
          answer: '打印“未找到”。可选链 `hit?.id` 在没有结果时得到 `undefined`，再由 `??` 提供提示。',
          tasks: ['标出常见数组方法中“返回新数组”与“原地修改”的两类方法', '读懂一段带解构赋值和对象展开的代码'],
          questions: ['Q15'],
        },
        {
          id: 'ts-09',
          code: 'TS-09',
          title: '事件循环与微任务',
          problem: '计时器明明写在第二行，为什么最后才打印？',
          summary: '先跟着当前脚本往下读。计时器只登记稍后要做的事，已完成的 Promise 会把 `then` 回调放进微任务队列。两条同步日志打印完后先处理微任务，之后才有机会执行计时器对应的任务。',
          trace: {
            columns: ['执行阶段', '打印内容', '下一步'],
            rows: [
              ['同步脚本', '1-sync、2-sync', '处理微任务'],
              ['Promise 回调', '3-micro', '等待计时器任务'],
              ['计时器回调', '4-macro', '本例结束'],
            ],
          },
          proficiency: '必会',
          contexts: ['面试常问', '项目常见', '深入追问'],
          pitfall: '误以为 `setTimeout(fn, 0)` 会比已 resolved 的 `Promise.then` 更早执行。',
          codeExample: {
            language: 'javascript',
            caption: '把同步语句、微任务和计时器排好序',
            code: `console.log('1-sync');
setTimeout(() => console.log('4-macro'), 0);
Promise.resolve().then(() => console.log('3-micro'));
console.log('2-sync');`,
            output: '1-sync\n2-sync\n3-micro\n4-macro',
          },
          videoLinks: [videoPart('eventLoop', 1, '事件循环')],
          exercise: '把计时器和 `Promise.resolve()` 两行互换，输出顺序有变化吗？',
          answer: '没有。这里的两种回调进入不同队列，当前脚本执行完后，微任务仍然先运行。',
          tasks: ['手写推演一段混合同步、`Promise` 和 `setTimeout` 的执行顺序', '理解浏览器渲染通常发生在微任务队列清空之后'],
          questions: ['Q16', 'Q17', 'Q35'],
        },
        {
          id: 'ts-10',
          code: 'TS-10',
          title: '判断 HTTP 请求是否成功',
          problem: '查不到订单时，为什么有时进不了 `catch`？',
          summary: '`await fetch` 等到响应到达，404 也有响应。先检查 `res.ok`，遇到失败状态主动抛出错误，调用处才能统一处理。成功后再等正文解析完成，返回的 JSON 仍要在下一节检查字段。',
          proficiency: '必会',
          contexts: ['面试常问', '项目常见'],
          pitfall: '在 `fetch()` 后直接 `await res.json()` 而不检查 `res.ok`；在 `for` 循环中串行 `await` 无关请求拖慢速度。',
          codeExample: {
            language: 'typescript',
            caption: '在浏览器中请求同站点的订单接口',
            code: `async function loadOrder(id: number): Promise<unknown> {
  const res = await fetch(\`/orders/\${id}\`);
  if (!res.ok) {                     // 404/500 不会自动进 catch
    throw new Error(\`HTTP \${res.status}\`);
  }
  return res.json();                 // 外层函数把结果约束为 unknown，调用方还须验证字段
}
// loadOrder(42) 在 200 时返回解析后 JSON；在 404 时抛 Error('HTTP 404')`,
            effect: '调用 loadOrder(42) 并等待它。若服务返回合法 JSON 和 200，就能拿到解析后的值。若返回 404，则得到 HTTP 404 错误。',
          },
          videoLinks: [
            videoPart('es6', 17, 'Promise 的基本使用'),
            videoPart('es6', 20, 'async 的用法'),
          ],
          exercise: '服务返回 200，但正文是一页 HTML。哪一步会报错？',
          answer: '状态检查会通过，`res.json()` 尝试解析 HTML 时失败，调用方等待这个 Promise 时会收到异常。',
          tasks: ['区分 `Promise.all`（任一失败即 reject）与 `Promise.allSettled`（收集全部状态）', '确认项目使用的模块系统是 ESM（`import`/`export`）还是 CommonJS（`require`）'],
          questions: ['Q18', 'Q19'],
        },
      ],
    },
    {
      id: 'ts-mod-3',
      title: '模块三 · TypeScript 如何检查订单数据',
      focus: '从一份接口返回值开始，分清编译时能检查什么、运行时还要验证什么。',
      checkpoint: {
        title: '从未知数据到订单',
        criteria: [
          '能说明为什么从网络得到的值还要检查字段。',
          '能按状态区分成功、未找到和请求失败三种结果。',
          '能从订单类型中选取字段，并找到控制数组下标检查的配置。',
        ],
      },
      topics: [
        {
          id: 'ts-11',
          code: 'TS-11',
          title: '先验证，再相信接口数据',
          problem: '写了 `interface Order`，为什么还要逐个检查 JSON 字段？',
          summary: '类型声明帮助编辑器检查写法，运行时读到的网络数据仍可能缺字段。这里先把数据当成 `unknown`，依次排除空值、缺少属性和字段类型不对的情况。`value is Order` 告诉编译器，通过这些检查后可以按订单读取。',
          proficiency: '必会',
          contexts: ['面试常问', '项目常见', '深入追问'],
          pitfall: '把 `await res.json()` 直接断言成 `Order` 可能掩盖缺失或类型错误的字段。先接成 `unknown`，在接口边界检查一次。',
          codeExample: {
            language: 'typescript',
            caption: '给两份响应做同样的检查',
            code: `interface Order { id: number; status: string }
function isOrder(value: unknown): value is Order {
  return typeof value === 'object' && value !== null
    && 'id' in value && typeof value.id === 'number'
    && 'status' in value && typeof value.status === 'string';
}
const raw: unknown = JSON.parse('{"id": "oops"}');
console.log(isOrder(raw));
console.log(isOrder({ id: 42, status: 'paid' }));`,
            output: 'false\ntrue',
          },
          videoLinks: [videoPart('ts', 3, 'TS 类型声明')],
          exercise: '把第一份 JSON 改成 `{"id":42}`，还缺少什么条件？',
          answer: '还缺少字符串字段 `status`，第一行仍为 `false`。把它补成 `"paid"` 后两次检查才都会通过。',
          tasks: ['对比 `tsc` 输出的 `.js` 文件，亲眼确认类型注解全部消失', '区分内部受控代码的类型注解与外部 JSON/表单边界的运行时校验'],
          questions: ['Q21', 'Q22', 'Q36'],
        },
        {
          id: 'ts-12',
          code: 'TS-12',
          title: '按字段判断类型兼容',
          problem: '函数只要求编号，能传入带有状态的整张订单吗？',
          summary: '看参数需要哪些字段。`printId` 要求有一个数字 `id`，变量 `order` 已经具备这个结构，额外带的 `status` 不妨碍调用。函数内部只能按声明好的结构访问字段。',
          proficiency: '必会',
          contexts: ['面试常问', '项目常见', '深入追问'],
          pitfall: '把带有多余字段的对象字面量直接传给函数时，TypeScript 还会做额外属性检查。可以对比 `printId(order)` 和直接传字面量的提示。',
          codeExample: {
            language: 'typescript',
            caption: '让同一个函数接收两种数据',
            code: `interface HasId { id: number }

function printId(item: HasId) {
  console.log('#' + item.id);
}

const order = { id: 42, status: 'paid' };
printId(order);
printId({ id: 43 });`,
            output: '#42\n#43',
          },
          videoLinks: [videoPart('ts', 19, '接口的写法')],
          exercise: '把 `order.id` 的初始值改成字符串 `"42"`，类型检查会通过吗？',
          answer: '不会。字段名相同，类型也必须兼容。这里要求数字，编译器不会自动把字符串转换成数字。',
          tasks: ['验证两个不同名的 `interface` 结构相同时可以相互赋值', '了解对象字面量赋值触发多余属性检查，而经变量中转时则按结构兼容处理'],
          questions: ['Q23', 'Q24'],
        },
        {
          id: 'ts-13',
          code: 'TS-13',
          title: '从 unknown 取出安全的值',
          problem: '外部数据里既有数字又有字符串，怎样只给数字加一？',
          summary: '`unknown` 允许暂时保存任何输入。执行 `typeof` 后，在数字分支里编译器知道可以做加法。其他输入统一返回提示，调用方不需要猜字符串会拼接成什么。',
          proficiency: '必会',
          contexts: ['面试常问', '项目常见'],
          pitfall: '在 `catch (e)` 或 JSON 解析边界直接写 `any` 会让后续所有属性访问失去保护，悄悄蔓延到全仓库。',
          codeExample: {
            language: 'typescript',
            caption: '限制能参与计算的输入',
            code: `function nextId(value: unknown): number | string {
  if (typeof value === 'number') return value + 1;
  return '编号无效';
}

console.log(nextId(42));
console.log(nextId('42'));`,
            output: '43\n编号无效',
          },
          videoLinks: [videoPart('ts', 5, '常见类型的使用')],
          exercise: '传入 `null` 和 `0`，两次会分别输出什么？',
          answer: '`null` 进入无效分支，0 的类型是数字，会得到 1。这里验证类型，不会把零误判成缺失。',
          tasks: ['学会用 `never` 检查 `switch` 是否穷尽了联合类型的全部分支', '把项目代码里遇到的 `unknown` 顺着类型收窄逻辑读下去'],
          questions: ['Q25', 'Q26'],
        },
        {
          id: 'ts-14',
          code: 'TS-14',
          title: '按状态区分联合类型',
          problem: '查到、未找到和请求失败，为什么只有成功分支能读 `paid`？',
          summary: '每种结果都带有 `status`，它的值决定其他字段是否存在。进入 `ok` 后可读编号和支付状态。`not_found` 只有编号，`error` 则有错误信息。`switch` 帮助编译器和读者同时缩小可能的类型范围。',
          proficiency: '必会',
          contexts: ['面试常问', '项目常见'],
          pitfall: '自定义类型守卫 `function isUser(x: unknown): x is User` 内部逻辑写错时，编译器会无条件信任它。',
          codeExample: {
            language: 'typescript',
            caption: '为不同结果生成提示',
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
console.log(formatResult({ status: 'ok', id: 42, paid: true }));
console.log(formatResult({ status: 'not_found', id: 99 }));`,
            output: '#42 paid=true\n#99 不存在',
          },
          videoLinks: [videoPart('ts', 4, '联合类型基础')],
          exercise: '在 `not_found` 分支读取 `r.paid`，编辑器为什么会提示错误？',
          answer: '找不到的订单没有支付信息。这个分支的类型只声明了 `status` 和 `id`，要显示付款状态就得在成功分支里取。',
          tasks: ['阅读一段带 `kind`/`status` 字段的联合类型状态分支', '核验自定义类型守卫是否真正检查了所有必需字段'],
          questions: ['Q27', 'Q28'],
        },
        {
          id: 'ts-15',
          code: 'TS-15',
          title: '从完整订单提取类型',
          problem: '列表只显示两列，编辑时只改备注，需要再写两份订单定义吗？',
          summary: '`Pick` 取出列表需要的字段。`Omit` 先排除不允许修改的编号，`Partial` 再把剩余字段改成可选。最后 `T extends` 限制泛型函数只接收有数字编号的数据，因此可以同时处理订单和摘要。',
          proficiency: '熟悉',
          contexts: ['面试常问', '项目常见'],
          pitfall: '不要把 `Record<string, T>` 当成一定存在每个键（打开 `noUncheckedIndexedAccess` 才更严谨）。',
          codeExample: {
            language: 'typescript',
            caption: '从同一个接口派生摘要和修改内容',
            code: `interface Order { id: number; status: string; note?: string }
type OrderSummary = Pick<Order, 'id' | 'status'>;
type OrderPatch = Partial<Omit<Order, 'id'>>;

function getId<T extends { id: number }>(item: T): number {
  return item.id;
}
const row: OrderSummary = { id: 42, status: 'paid' };
const patch: OrderPatch = { note: 'gift' };
console.log(getId(row));
console.log(patch.note);`,
            output: '42\ngift',
          },
          videoLinks: [
            videoPart('ts', 19, '接口'),
            videoPart('ts', 21, '泛型'),
          ],
          exercise: '把 `patch` 改成 `{ id: 99 }`，编辑器会允许吗？',
          answer: '这里会报错。`OrderPatch` 从可修改字段里排除了 `id`。如果数据来自真实请求，还要在服务端独立校验字段。',
          tasks: ['读懂 `Pick<User, "id" | "name">` 和 `Omit<User, "password">` 等投影定义', '理解 `interface` 支持声明合并、`type` 支持联合/元组/映射类型'],
          questions: ['Q29', 'Q30', 'Q31'],
        },
        {
          id: 'ts-16',
          code: 'TS-16',
          title: '读懂项目的类型检查配置',
          problem: '数组可能为空，为什么有些项目会提醒你检查第一项，有些不会？',
          summary: '读 `tsconfig.json` 时先看 `strict` 是否打开严格检查，再看 `noUncheckedIndexedAccess` 是否要求处理下标取不到值的情况。`noEmit` 让这次检查只报告问题，生成运行文件的工作可以交给项目里的构建工具。',
          proficiency: '熟悉',
          contexts: ['项目常见', '面试常问'],
          pitfall: '看到 TS 5.x 项目就默认“空值安全”，其实若未开启 `strictNullChecks`，编译器根本不会拦截 `null`/`undefined` 解引用；此外开启 `erasableSyntaxOnly` 或用 Node 直跑 `.ts` 时，`enum`、类参数属性等会生成运行时代码的语法会直接报错。',
          codeExample: {
            language: 'json',
            caption: 'tsconfig.json · 给数组访问加上检查',
            code: `{
  "compilerOptions": {
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noEmit": true
  }
}`,
            effect: '启用这份配置后，若 orders 是普通的 Order[]，读取 orders[0] 的类型包含 undefined。直接使用 orders[0].id 会收到提示。',
          },
          videoLinks: [videoPart('ts', 6, '编译选项和配置文件')],
          exercise: '要让空列表也能显示友好提示，怎样安全地读第一项的编号？',
          answer: '可以用 `orders[0]?.id ?? "暂无订单"`。第一项不存在时跳过字段读取，显示缺省文字。',
          tasks: ['打开任意 TS 项目的 `tsconfig.json`，先检查 `strict`、`erasableSyntaxOnly`、`types` 与 `noEmit` 设置', '区分源码里的运行时逻辑文件 `.ts` 与纯类型声明 `.d.ts`（并记住 TS 7.0 已切至 Go 原生编译器）'],
          questions: ['Q32', 'Q33', 'Q34', 'Q20'],
        },
      ],
    },
    {
      id: 'ts-mod-4',
      title: '模块四 · 在 Vue 3 里查订单',
      focus: '跟着一次点击从模板读到脚本，再试着快速切换两次订单，找出页面如何避免显示过期结果。',
      checkpoint: {
        title: '阅读 Vue 3 组件',
        criteria: [
          '能从按钮找到事件处理函数，指出是哪一行更新了提示。',
          '能区分列表筛选和发起请求，说明前者适合用计算属性的原因。',
          '能找到上一次请求的清理逻辑，并追踪两个组件如何共享选中编号。',
        ],
      },
      topics: [
        {
          id: 'ts-17',
          code: 'TS-17',
          title: '在 Vue 组件里追踪一次点击',
          problem: '点下查询按钮后，哪一行让页面从待查询变成已支付？',
          summary: '先看模板里的 `@click`，它把按钮连到 `queryOrder`。输入框用 `v-model.trim` 把去掉两端空格的内容写入 `orderId`。函数读取它的 `.value`，改写 `statusText.value`。模板引用同一个状态，文字就随之刷新。',
          proficiency: '熟悉',
          contexts: ['项目常见'],
          pitfall: '误把 `<style scoped>` 当成浏览器原生 Shadow DOM 隔离；若在非 `scoped` 的 `<style>` 块里写了宽泛选择器（如 `.btn`），会意外污染其他页面。',
          codeExample: {
            language: 'vue',
            caption: 'Vue 3 · 一个完整的查单组件',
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
            effect: '初始显示“待查询”。直接点击查询，显示“订单 42：已支付”。输入 99 再查，显示“未找到订单”。',
          },
          videoLinks: [videoPart('vue', 10, 'setup 语法糖')],
          exercise: '只改输入框里的数字，暂时不点查询，提示会更新吗？',
          answer: '不会。输入动作只更新 `orderId`，写入 `statusText` 的函数要等点击才执行。',
          tasks: ['打开任意 `.vue` 文件，分别标出脚本状态、模板绑定与 `scoped` 样式三块职责', '留意组件顶层导入和变量可以直接在 `<template>` 中使用，而 `<style>` 是否带 `scoped` 决定样式影响范围'],
          questions: ['Q37'],
        },
        {
          id: 'ts-18',
          code: 'TS-18',
          title: '派生列表和监听变化',
          problem: '切换“只看已付”和改订单号，为什么只有一个动作会发请求？',
          summary: '`computed` 负责从已有数据计算列表，读取了 `filter.onlyPaid` 和 `orders.value`。`watch` 显式监听 `orderId`，只在它变化时执行请求。想知道某个动作会触发什么，就找它修改的状态被谁读取。',
          proficiency: '熟悉',
          contexts: ['面试常问', '项目常见', '深入追问'],
          pitfall: '对 `reactive` 对象直接写 `const { onlyPaid } = filter` 会拿到普通布尔快照并悄悄断开响应式更新；把异步 `fetch` 或修改其他状态塞进 `computed` getter 会破坏纯计算语义。',
          codeExample: {
            language: 'typescript',
            caption: 'Vue 3 · 对照 computed 和 watch',
            code: `import { computed, reactive, ref, watch } from 'vue';

const orderId = ref('42');
const filter = reactive({ onlyPaid: true });
const orders = ref([
  { id: '42', paid: true },
  { id: '43', paid: false },
]);

const visibleOrders = computed(() =>
  filter.onlyPaid ? orders.value.filter(o => o.paid) : orders.value
);

watch(orderId, (id, _previous, onCleanup) => {
  const controller = new AbortController();
  onCleanup(() => controller.abort());
  const url = '/orders/' + encodeURIComponent(id);
  void fetch(url, { signal: controller.signal })
    .then(res => console.log(id, res.status))
    .catch(err => {
      if (!controller.signal.aborted) console.error(err);
    });
});`,
            effect: '初始列表只有 42。关闭筛选后列表出现 42 和 43，不发请求。修改 orderId 后才会请求新订单。',
          },
          videoLinks: [
            videoPart('vue', 16, 'computed 计算属性'),
            videoPart('vue', 17, 'watch 监听变化'),
          ],
          exercise: '如果首屏就要查询一次，应该给哪个调用传什么选项？',
          answer: '给 `watch` 的第三个参数传入 `{ immediate: true }`。这样注册监听时先按当前编号查一次，以后继续随编号变化。',
          tasks: ['读懂 AI 代码里哪些值是原始状态（`ref`/`reactive`），哪些是纯派生（`computed`），哪些是副作用（`watch`）', '留意 Vue 3.5+ 中 `onWatcherCleanup` 与标准回调参数 `onCleanup` 都用于撤销上一轮异步任务'],
          questions: ['Q38', 'Q39'],
        },
        {
          id: 'ts-19',
          code: 'TS-19',
          title: '在模板中切换三种界面',
          problem: '列表明明为空，为什么有时显示加载中，有时显示暂无订单？',
          summary: '从上往下读 `v-if`、`v-else-if` 和 `v-else`，第一条满足的条件就决定了当前画面。进入列表后，`v-for` 为每笔订单生成一行，`:key` 帮助识别每一行，`v-show` 只控制付款标记的可见性。',
          proficiency: '熟悉',
          contexts: ['面试常问', '项目常见'],
          pitfall: '在 Vue 3 中把 `v-if` 和 `v-for` 写在同一元素上时，`v-if` 优先级更高且读不到循环变量；可重排或含表单状态的列表用数组下标 `:key="index"` 会导致状态错位；`v-html` 会跳过转义并带来 XSS 风险。',
          codeExample: {
            language: 'html',
            caption: 'Vue 3 · 放入已有 keyword、loading 和 orders 的模板',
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
            effect: '加载中优先显示等待文字。加载结束且数据为空时显示“暂无订单”。有数据时，每行显示编号，已付的行再多一个标记。',
          },
          videoLinks: [videoPart('vue', 55, '理解 v-model')],
          exercise: '输入框已经绑了 `keyword`，为什么敲入 42 并不会自动筛选？',
          answer: '循环仍然读取完整的 `orders`。要先按 `keyword` 计算筛选结果，再把空列表判断和循环都改成读取筛选结果。',
          tasks: ['在模板里快速区分文本插值 `{{ }}` 与原始 HTML 指令 `v-html`', '审查 AI 写的列表是否使用业务唯一 ID（如 `order.id`）作 `:key`'],
          questions: ['Q40', 'Q41', 'Q58'],
        },
        {
          id: 'ts-20',
          code: 'TS-20',
          title: '把订单传下去，把选择传回来',
          problem: '子组件收到整笔订单，点击时怎样只把编号告诉父组件？',
          summary: '`defineProps` 声明父组件给的订单和可选的紧凑样式。点击时子组件发出名为 `select` 的事件，附上 `order.id`。父组件可用 `@select` 接收编号。标签之间的 `slot` 让父组件自定义按钮文字。',
          proficiency: '熟悉',
          contexts: ['面试常问', '项目常见'],
          pitfall: 'Vue 3 对 `props` 仅做浅层只读保护，子组件直接修改对象 prop 的嵌套属性（如 `props.order.paid = true`）甚至不会触发运行时警告，却会静默改坏父级数据；直接写 `watch(order, ...)` 监听解构出的 prop 也会失效。',
          codeExample: {
            language: 'vue',
            caption: 'Vue 3.5+ · 订单按钮组件',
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
            effect: '传入编号 42 和状态 paid，未提供插槽时按钮显示 #42 · paid。点击会发出 select 事件，携带字符串 42。',
          },
          videoLinks: [
            videoPart('vue', 52, '用 props 传值'),
            videoPart('vue', 53, '用自定义事件通知父组件'),
          ],
          exercise: '父组件传入插槽文字“查看详情”，事件里还会收到订单号吗？',
          answer: '会。插槽只替换按钮里的展示内容，按钮上的点击处理仍然传出 `order.id`。',
          tasks: ['顺着一个列表页面标出“父传子 `props`”与“子抛父 `emit`”的数据闭环', '看到 `provide`/`inject` 时追溯提供点所在的祖先组件与注入键类型'],
          questions: ['Q41', 'Q42'],
        },
        {
          id: 'ts-21',
          code: 'TS-21',
          title: '取消上一笔订单的请求',
          problem: '先查 42，再查 43，如果 42 最晚返回，怎样避免它覆盖新结果？',
          summary: '每次编号变化都会创建自己的请求。`onCleanup` 使上一次的 `active` 失效，同时尝试取消网络操作。写回数据、错误和加载状态前都检查 `active`，就能挡住迟到的旧结果。这个函数要在组件初始化时同步调用，让监听跟随组件释放。',
          proficiency: '熟悉',
          contexts: ['项目常见', '深入追问'],
          pitfall: '在 `onMounted` 里挂了 `window.addEventListener` 或 `setInterval`，却忘了在 `onUnmounted` 里移除，切换路由后会不断累积重复回调与内存泄漏；在 `onUpdated` 里无条件改状态会引发死循环。',
          codeExample: {
            language: 'typescript',
            caption: 'Vue 3 · 封装可复用的查询逻辑',
            code: `import { ref, watch, type Ref } from 'vue';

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
    data.value = null;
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

  return { data, error, loading };
}`,
            effect: '快速切换 42 和 43。旧请求即使晚到，也不会用自己的结果覆盖 43 的查询，或提前关闭新请求的加载状态。',
          },
          videoLinks: [videoPart('vue', 28, '组件的生命周期')],
          exercise: '如果只在成功分支检查 `active`，而在 `finally` 中直接关闭加载，会发生什么？',
          answer: '旧请求取消后也会执行 `finally`。它可能把仍在等待的 43 号订单标成加载完成，所以收尾时也要检查本次请求是否有效。',
          tasks: ['在仓库 `src/composables/` 里找一个 `use*` 函数，核对其异步请求是否防竞态、监听是否在卸载时撤销', '分清普通纯函数工具（`utils/`）与带响应式状态或钩子的组合式函数（`composables/`）'],
          questions: ['Q43'],
        },
        {
          id: 'ts-22',
          code: 'TS-22',
          title: '用 Pinia 共享订单状态',
          problem: '列表选中一笔订单，详情栏怎样读到同一个编号？',
          summary: '两个组件在同一个 Pinia 实例里使用 `useOrderStore`。列表通过 `selectOrder` 更新编号，详情栏从同一份状态读取它。`paidItems` 则从列表筛选已付订单，改编号不会顺便改动订单数组。',
          proficiency: '了解',
          contexts: ['项目常见', '面试常问'],
          pitfall: '直接写 `const { selectedId } = useOrderStore()` 会丢失响应式，需用 `storeToRefs(store)` 提取状态与 getter（方法 action 可直接解构）；把前端路由守卫当成唯一权限控制，而后端接口漏校验权限。',
          codeExample: {
            language: 'typescript',
            caption: 'Pinia · 注册 orders 仓库并在组件中读取',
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
            effect: '调用 selectOrder("42") 后，读取同一个仓库的组件都能看到新编号。已付款列表仍取决于 items。',
          },
          videoLinks: [videoPart('vue', 43, 'Pinia 管理的状态')],
          exercise: '想把 `selectedId` 单独拿出来使用，怎样保持它跟随仓库变化？',
          answer: '用 `const { selectedId } = storeToRefs(store)`。在脚本里从 `selectedId.value` 读取，模板里直接用 `selectedId`。',
          tasks: ['读路由表确认 URL 路径对应哪个页面组件及是否懒加载', '检查 Pinia store 在用户退出登录或切换账号时是否重置敏感缓存'],
          questions: ['Q44', 'Q45'],
        },
      ],
    },
    {
      id: 'ts-mod-5',
      title: '模块五 · 在 React 里查订单',
      focus: '用同一批订单读 JSX、状态更新和请求清理。重点观察从 42 切到 43 时，页面显示谁的数据。',
      checkpoint: {
        title: '阅读 React 组件',
        criteria: [
          '能根据传入的结果预测页面上的文字。',
          '能解释连续两次更新为什么有时只增加 1。',
          '能找出请求何时重发、旧结果何时失效，以及缓存怎样区分不同的订单。',
        ],
      },
      topics: [
        {
          id: 'ts-23',
          code: 'TS-23',
          title: '让 React 组件按结果渲染',
          problem: '同一个组件怎样显示已支付、未找到和失败提示？',
          summary: '把第 14 节判断联合类型的函数换成返回 JSX 的组件。先看 `result.status`，每个 `return` 决定当前显示哪段内容。大括号里可以读字段，也可以根据 `paid` 选择文字。',
          proficiency: '熟悉',
          contexts: ['项目常见', '面试常问'],
          pitfall: '写 `{orders.length && <OrderList />}` 时，空数组会直接把数字 `0` 渲染到页面上（应写成 `{orders.length > 0 && <OrderList />}` 或三元表达式）；在 TSX 中直接把 `props` 当模板指令字符串读会看错控制流。',
          codeExample: {
            language: 'tsx',
            caption: 'React · 用 TSX 编写状态提示',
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
            effect: '传入成功结果且 paid 为真时显示“订单 #42：已支付”。传入 not_found 时显示对应编号，失败时显示错误信息。',
          },
          videoLinks: [videoPart('react', 4, 'JSX 的概念和本质')],
          exercise: '传入 `{ status: "ok", id: 42, paid: false }`，页面会显示什么？',
          answer: '“订单 #42：待支付”。查到订单和订单已经付款是两个独立问题，先按查询状态选分支，再判断付款状态。',
          tasks: ['在任意 `.tsx` 文件里标出“纯 JSX 返回分支”和“条件渲染表达式”', '记住 React 组件名必须大写字母开头，否则会被当成原生 HTML 标签'],
          questions: ['Q46', 'Q47'],
        },
        {
          id: 'ts-24',
          code: 'TS-24',
          title: '更新列表和连续计数',
          problem: '同一次点击里调用两次更新，计数为什么能从 0 变成 2？',
          summary: '`setCount` 收到两个更新函数。第一个拿 0 算出 1，第二个接着拿 1 算出 2。更新列表时也能用相同思路，从上一次的数组出发，用 `map` 创建新数组，只替换被标记的订单。',
          trace: {
            columns: ['操作', '交给更新函数的值', '算出的新值'],
            rows: [
              ['第一次更新', '0', '1'],
              ['第二次更新', '1', '2'],
            ],
          },
          proficiency: '熟悉',
          contexts: ['面试常问', '项目常见', '深入追问'],
          pitfall: '在 `setOrder(next)` 下一行立刻 `console.log(order)` 仍打印本次渲染的旧快照；可增删排序的列表用数组索引作 `key` 会让输入框或勾选项错配到另一条订单上。',
          codeExample: {
            language: 'tsx',
            caption: 'React · 给未付订单增加操作按钮',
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
            effect: '计数按钮首次点击后显示 2。点击某一行的“标记已付”，只有那一行切换为已支付，操作按钮随之消失。',
          },
          videoLinks: [videoPart('react', 12, 'useState 更新规则')],
          exercise: '把两处更新都改为 `setCount(count + 1)`，从 0 开始，点击一次会显示几？',
          answer: '显示 1。两次调用读到同一次渲染里的 0，各自要求把结果设成 1。使用更新函数才能逐次累加。',
          tasks: ['审查 AI 代码里有没有原地 `push`/`splice`/`sort` 状态数组或直接改写对象字段', '分清哪些数据真是独立状态，哪些只是渲染期间能直接算出的派生变量（不要重复放进 `useState`）'],
          questions: ['Q47', 'Q48', 'Q54'],
        },
        {
          id: 'ts-25',
          code: 'TS-25',
          title: '用 Effect 跟随订单号查询',
          problem: '从订单 42 切到 43 时，怎样不让旧数据闪现在新标题下面？',
          summary: '先从最末尾读渲染判断。`state.forId` 和当前编号不一致时先显示加载中。再回到 `useEffect`，依赖数组中的 `orderId` 改变会清理上一次请求并启动新请求，晚到的旧响应会被标记拦下。',
          trace: {
            columns: ['发生的事', '当前编号', '画面'],
            rows: [
              ['发出请求 42', '42', '加载中'],
              ['切到 43', '43', '加载中'],
              ['43 先返回', '43', '43 的结果'],
              ['42 的旧结果迟到', '43', '仍是 43 的结果'],
            ],
          },
          proficiency: '熟悉',
          contexts: ['面试常问', '项目常见', '深入追问'],
          pitfall: '漏填依赖导致定时器或回调一直读到创建时的旧快照（过期闭包 stale closure）；把每次渲染都新建的对象/函数字面量放进依赖数组会导致死循环；只在 `useEffect` 里 `fetch` 不做取消保护会导致旧响应覆盖新界面。',
          codeExample: {
            language: 'tsx',
            caption: 'React · 请求、清理和渲染',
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
            effect: '切到 43 时，42 的结果会立刻让位给加载提示。等 43 返回，显示这一次的 JSON 或错误信息。',
          },
          videoLinks: [videoPart('react', 32, 'useEffect 清理副作用')],
          exercise: '保留取消请求的代码，删去 `state.forId !== orderId` 有什么影响？',
          answer: '已经写进状态的 42 号结果不会随取消自动消失。新请求完成前，界面可能短暂显示上一笔订单。',
          tasks: ['审查每个 `useEffect`：它真的在同步外部系统吗？还是只是多此一举地把 `props` 复制进 `state`？', '检查所有定时器、监听器和请求是否都有对应的 cleanup 返回函数'],
          questions: ['Q49', 'Q50'],
        },
        {
          id: 'ts-26',
          code: 'TS-26',
          title: '传入内容和点击回调',
          problem: '同一张订单卡片怎样显示不同内容，又能告诉父组件点了哪张？',
          summary: '父组件通过 `children` 填入卡片内容，通过 `onSelect` 传入处理函数。子组件决定何时调用它，并把当前的 `orderId` 作为参数。阅读时顺着这条调用关系就能找到选中状态真正保存在哪里。',
          proficiency: '熟悉',
          contexts: ['面试常问', '项目常见'],
          pitfall: '误以为两个组件各自调用 `useOrderQuery()` 就会自动共享接口缓存（其实各自维护一份独立状态）；把 `useEffect` 写在 `if (!id) return null;` 的提前返回之后违反 Rules of Hooks。',
          codeExample: {
            language: 'tsx',
            caption: 'React · 一张可复用的订单卡',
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
            effect: '传入订单号 42，卡片中显示父组件提供的内容。点击“查看详情”时，父组件给出的回调收到字符串 42。',
          },
          videoLinks: [videoPart('react', 27, '子组件通知父组件')],
          exercise: '为什么 `onClick` 后面要写箭头函数，不能直接写 `onSelect(orderId)`？',
          answer: '直接调用会在渲染时执行。传入箭头函数会等到用户点击时再运行，而且能在调用时附上订单号。',
          tasks: ['在代码中遇到 `useXxx` 函数时，核对它返回的是每组件独立状态还是读取了外层 `Context` / 缓存库', '确认所有 Hook 调用都位于组件或自定义 Hook 顶层，没有被条件早返回截断'],
          questions: ['Q51', 'Q52'],
        },
        {
          id: 'ts-27',
          code: 'TS-27',
          title: '引用输入框与缓存统计结果',
          problem: '让输入框获得焦点，和显示已付订单数量，需要保存同一种数据吗？',
          summary: '`ref` 把输入框节点交给外层，用来执行聚焦这样的操作。已付数量则能直接从 `orders` 推导。这里用 `useMemo` 在数组引用不变时复用计算结果，小列表通常直接计算就足够。',
          proficiency: '了解',
          contexts: ['面试常问', '项目常见', '深入追问'],
          pitfall: '修改 `ref.current` 却期望界面文字跟着刷新；在已启用 React Compiler 或无明显瓶颈处盲目堆砌 `useMemo`/`useCallback`，反而增加阅读负担与依赖遗漏风险。',
          codeExample: {
            language: 'tsx',
            caption: 'React 19 · 将 ref 作为属性接收',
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
            effect: '传入一笔已付和一笔未付订单，标签显示“已支付：1”。父组件可以通过 ref 获取输入框并调用 focus()。',
          },
          videoLinks: [videoPart('react', 20, '获取 DOM 元素')],
          exercise: '直接改数组内的 `paid` 再把原数组传入，缓存能可靠地刷新吗？',
          answer: '不能。依赖检查比较的是数组引用。应创建新数组并替换变更的条目，让新的输入反映数据变化。',
          tasks: ['读到 `useRef` 时先判断它是挂在 DOM 节点上，还是在保存跨渲染可变值（如 `timerId`）', '看到 `useMemo`/`useCallback` 时看依赖数组，识别其是为性能缓存还是为稳定 Effect/子组件引用'],
          questions: ['Q53'],
        },
        {
          id: 'ts-28',
          code: 'TS-28',
          title: '按订单号区分请求缓存',
          problem: '从 42 切换到 43，查询库如何区分两笔订单？',
          summary: '把查询键读成两部分。`order` 表示资源种类，`orderId` 表示具体记录。请求地址也使用这个编号。加载、错误和成功分支围绕当前查询键的状态来显示。项目需要提前配置 `QueryClientProvider`。',
          proficiency: '了解',
          contexts: ['项目常见', '深入追问'],
          pitfall: '在 SSR/服务端组件里直接访问 `window` 或 `localStorage`，或把依赖客户端时间/随机数的值直接写进首屏导致 hydration 不匹配；把服务端异步接口数据全塞进 Zustand 全局 store 自己手搓缓存失效。',
          codeExample: {
            language: 'tsx',
            caption: 'TanStack Query v5 · 在客户端组件里查询订单',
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
            effect: '切换编号时会对应不同缓存项。若新编号没有缓存，组件先显示加载中，随后按请求结果显示成功或失败。',
          },
          videoLinks: [videoPart('react', 36, '从组件中抽出请求逻辑')],
          exercise: '保留请求地址中的编号，只把 `queryKey` 改成 `["order"]`，会有什么风险？',
          answer: '两笔订单现在共享同一缓存键。查询库可能复用上一笔数据，切换编号时也可能没有发出预期请求。',
          tasks: ['打开项目 `package.json` 辨认服务端请求缓存库（如 TanStack Query）与客户端状态库（如 Zustand）是否职责分离', '遇到 `\'use client\'` 时记住它标记的是“需要浏览器交互/Hook 的边界”，不是给整个页面关掉 SSR'],
          questions: ['Q19', 'Q49', 'Q57'],
        },
      ],
    },
    {
      id: 'ts-mod-6',
      title: '模块六 · 双框架对照与 AI 代码审阅',
      focus: '同样的订单筛选分别用 Vue 和 React 怎么写？再检查一段把查询失败误报成付款成功的代码。',
      checkpoint: {
        title: '复查查询逻辑',
        criteria: [
          '能在两种框架里找到订单列表的来源、筛选条件和更新时机。',
          '能从页面追到请求函数，并用 404、未付款和错误字段类型三种输入验证修改。',
        ],
      },
      topics: [
        {
          id: 'ts-29',
          code: 'TS-29',
          title: '同一份筛选逻辑，读两种写法',
          problem: '只看已付订单，Vue 和 React 各在什么时候重新计算列表？',
          summary: '先看两段代码相同的地方，都是 `filter` 逐项检查 `paid`。Vue 在计算属性中读取了响应式数据，依赖变化后下次读取时会重新求值。React 在组件每次执行时用当前属性算出结果。两边都能从原数据得到列表，不用再单独保存一份。',
          proficiency: '熟悉',
          contexts: ['面试常问', '项目常见'],
          pitfall: '在 React 里直接改旧数组，可能无法触发重新渲染。迁移相同业务逻辑时，还需要核对每个框架如何接收变化。',
          codeExample: {
            language: 'typescript',
            caption: '分别放入 Vue 的 setup 和 React 组件',
            code: `// Vue 3 · orders 是 ref
const visible = computed(() =>
  orders.value.filter(o => o.paid)
);

// React · orders 是组件收到的数组
const visibleOrders = orders.filter(o => o.paid);`,
            effect: '如果只有 42 已付，两边都只保留 42。把 43 也标成已付并按各自方式更新数据，两边都出现两行。',
          },
          videoLinks: [
            videoPart('vue', 16, 'Vue 计算属性'),
            videoPart('react', 12, 'React 的状态更新'),
          ],
          exercise: '如果改成只看未付款，需要把请求逻辑也改一遍吗？',
          answer: '已有完整列表时不用。两边都能把条件改为 `!o.paid`。如果接口只返回已付订单，就得先调整数据来源。',
          tasks: ['把一个熟悉的 Vue 组件在脑中翻译成 React 概念（或反之），找出状态、派生、副作用与通信四处对应点', '确认需求是否真的需要跨页全局状态，还是留在组件局部状态或 URL 参数里更简单'],
          questions: ['Q55', 'Q58'],
        },
        {
          id: 'ts-30',
          code: 'TS-30',
          title: '顺着一个错误提示读项目',
          problem: '页面把 404 显示成了已付款，怎样从组件追到出错的那一行？',
          summary: '先从路由找到页面，再从页面里的 `loadStatus` 找到请求函数。这里的旧写法拿到响应后直接返回已付款，完全没读状态和正文。下面的修订版把查不到、请求失败、数据异常和真实付款状态分开，便于逐项验证。',
          proficiency: '熟悉',
          contexts: ['项目常见'],
          pitfall: '断网或正文无法解析时，函数仍可能抛出异常。调用它的页面要捕获这些错误，并让用户能重试。',
          codeExample: {
            language: 'typescript',
            caption: '审阅一段请求代码，按响应逐项核对',
            code: `async function oldStatus(url: string) {
  await fetch(url);
  return '已付款';
}

async function loadStatus(url: string) {
  const res = await fetch(url);
  if (res.status === 404) return '未找到';
  if (!res.ok) return '请求失败';

  const row: unknown = await res.json();
  if (typeof row !== 'object' || row === null ||
      !('paid' in row) || typeof row.paid !== 'boolean') {
    return '数据异常';
  }
  return row.paid ? '已付款' : '待付款';
}`,
            effect: '请求返回 404 时旧函数仍显示已付款，修订版显示未找到。返回 200 和 {"paid":false} 时修订版显示待付款。',
          },
          videoLinks: [videoPart('react', 36, '在项目中定位请求逻辑')],
          exercise: '如果 200 响应里传来的是 `{"paid":"false"}`，可以用真假判断直接显示付款状态吗？',
          answer: '不可以。非空字符串在条件中为真，会把这笔订单误报成已付款。先检查字段确实为布尔值，这份响应应显示数据异常。',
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
      prompt: '同一个 `class` 创建的两个实例，为什么可以共用一个方法？',
      answer: '在类体中声明的普通实例方法放在类的原型对象上。实例自身没有同名属性时，会沿原型链找到它。不同实例调用同一方法时，方法里的 `this` 指向各自的调用者。',
      followUp: '执行 `typeof Order`（`Order` 是 JS `class`）返回什么？如果在 TS 里只写 `private total = 0` 而不是 JS 私有字段 `#total = 0`，编译成 JS 后运行时真的能拦住外部访问吗？',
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
      prompt: 'TypeScript 的类型标注在运行时还存在吗？为什么 `as Order` 无法验证接口返回值？',
      answer: '`interface`、`type`、类型注解和 `as` 断言在生成 JavaScript 时会被移除。`as Order` 只影响类型检查，接口仍可能返回缺少字段的对象。需要在读取数据时检查实际字段，或调用校验函数。类则会保留为运行时的值。',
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
      prompt: '一个对象比参数类型多了 `name` 字段，为什么有时仍然可以传进去？',
      answer: '赋值有方向。已有变量包含 `id` 和 `name` 时，可以传给只要求兼容 `id` 的函数，反过来可能缺少 `name`。类中的私有和受保护成员还有额外限制。直接传入新写的对象字面量时，还可能触发额外属性检查。',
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
    { label: '▶ 尚硅谷：TypeScript 教程', url: TS_MAIN_VIDEO_URL },
    { label: '▶ 小马哥：JS 核心教程', url: TS_JS_VIDEO_URL },
    { label: '▶ pink老师：HTML/CSS', url: TS_HTML_CSS_VIDEO_URL },
    { label: 'TypeScript 类型兼容性 ↗', url: 'https://www.typescriptlang.org/docs/handbook/type-compatibility.html' },
    { label: 'Vue 3 官方中文文档 ↗', url: 'https://cn.vuejs.org/guide/essentials/reactivity-fundamentals.html' },
    { label: 'React 官方中文文档 ↗', url: 'https://zh-hans.react.dev/' },
  ],
  sidebarVideoNote: 'Vue 3 与 React 以读懂机制、看懂仓库和审阅 AI 生成代码为主，不要求从零手写。',
};

export const typescriptCourse: LearningCourse = applyCourseEnrichment(baseTypescriptCourse, {
  setup: tsSetup,
  moduleLabs: {
    'ts-mod-1': tsMod1Lab,
    'ts-mod-2': tsMod2Lab,
    'ts-mod-3': tsMod3Lab,
    'ts-mod-4': tsMod4Lab,
    'ts-mod-5': tsMod5Lab,
    'ts-mod-6': tsMod6Lab,
  },
  topics: {
    ...tsMod1Enrich,
    ...tsMod2Enrich,
    ...tsMod3Enrich,
    ...tsMod4Enrich,
    ...tsMod5Enrich,
    ...tsMod6Enrich,
  },
});

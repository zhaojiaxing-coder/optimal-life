import type { TopicEnrichment } from '../enrich';
import type { ModuleProjectLab, SetupGuide } from '../types';

export const tsSetup: SetupGuide = {
  title: 'TypeScript 与前端工程本地检查环境',
  runtimeNote:
    '建议使用 Node.js 22.18+（LTS）或 24+。Node 默认可直接运行仅含可擦除类型注解的 `.ts` 文件，但它只剥离类型而不做类型检查；真正拦截类型错误必须运行 `tsc --noEmit --strict`。在 Vite 项目里，开发服务和打包构建同样只做转译，不能替代 `tsc` 或 `vue-tsc`。',
  commands: [
    { label: '核对 Node 与包管理器版本', command: 'node -v && npm -v && pnpm -v' },
    { label: '直接运行单个 TS 脚本（仅剥离类型）', command: 'node order-check.ts' },
    { label: '独立执行严格类型检查（推荐）', command: 'npx tsc --noEmit --strict' },
    { label: '查看项目脚本（区分检查与打包）', command: 'npm pkg get scripts' },
  ],
  tip: '看到 `vite build` 成功先别放心，去 `package.json` 的 `scripts` 确认是否有独立的 `typecheck`（如 `tsc --noEmit` 或 `vue-tsc --noEmit`）且执行通过。若本机 Node 低于 22.18，可改用 `npx tsx order-check.ts` 运行独立脚本。',
};

export const tsMod6Lab: ModuleProjectLab = {
  title: '实验：AI 前端 PR 全流程审阅清单',
  scenario:
    '面对一段 AI 生成的订单详情 PR diff（同时含请求函数 `loadStatus` 与列表组件 `OrderPanel`），按真实审阅顺序逐项揪出类型逃生口、响应吞错、XSS 注入、清理缺失与无效 `key`，并用双命令完成最终核验。',
  steps: [
    '扫描 diff 中的类型逃生口：检索 `: any`、`as ` 与非空断言 `!.`，把响应体 `const data = (await res.json()) as Order` 改成 `unknown` 加运行时字段校验。',
    '核对异步响应与错误边界：给动态路径加 `encodeURIComponent(orderId)`，补全 `res.status === 404`、`!res.ok` 分支，并用 `try/catch` 区分断网与坏 JSON，配齐 loading / empty / error 三态。',
    '排查 XSS 风险点：检索 `v-html`、`dangerouslySetInnerHTML` 与 `innerHTML`，确认订单备注和报错信息全部改回 `{{ msg }}` 或 `{msg}` 纯文本插值。',
    '检查副作用清理与竞态：确认 `watch` 的 `onCleanup` 或 `useEffect` 返回值里已调用 `controller.abort()`、`clearInterval` 或 `removeEventListener`，并在 `catch` 中忽略 `AbortError`。',
    '核对列表 `key` 与更新语义：把 `:key="index"` / `key={i}` 换成稳定业务 ID（如 `order.id`），确认 React 侧无 `items.push` 原地修改，Vue 3 侧未解构断开响应式。',
    '查看 `package.json` 的 `scripts`，分别执行类型检查（`tsc --noEmit` 或 `vue-tsc --noEmit`）与打包构建（`vite build`），最后用 `404`、`500`、`{"paid":"false"}` 和快速切单四组场景复测。',
  ],
  verify:
    'diff 中无未解释的 `any` / `as ` / `!.` / `v-html` / `dangerouslySetInnerHTML` 与索引 `key`；快速切换订单不会回写旧数据；类型检查与 `vite build` 各自返回退出码 0，且四种响应场景均显示正确状态。',
};

export const tsMod6Enrich: Readonly<Record<string, TopicEnrichment>> = {
  'ts-29': {
    goal: '把同一套订单筛选与更新逻辑在 Vue 3 和 React 间双向翻译，读码时盯住各自更新边界。',
    deepExplanation: [
      '两段代码的业务规则完全一样：`orders.filter(o => o.paid)`，差别在触发更新的机制。Vue 3 用 `Proxy` 与编译期模板追踪读写依赖，直接改 `orders.value` 就能定位受影响的计算属性和节点做局部更新。',
      'React 把每次渲染视作快照 `UI = f(state)`，需把新引用交给 `setOrders` 才重新执行组件函数并比对界面。读 React 时盯紧不可变引用、Hook 调用顺序与闭包依赖；读 Vue 3 时盯紧响应式是否断开。',
      '两侧都推崇单一数据源：能从原数组算出来的列表放进 `computed` 或渲染期表达式即可，不要再抄一份独立状态。只有多页共享时，才考虑 Pinia、Zustand 或服务端缓存层（如 TanStack Query），避免两份数据失同步。',
      '日常需求先问“能否留在组件局部状态或 URL 查询参数里”。把筛选开关放进 URL 还能支持刷新保留和链接分享，比急着塞进全局 store 更简单可靠。',
    ],
    trace: {
      columns: ['关注维度', 'Vue 3（script setup）', 'React（函数组件）'],
      rows: [
        ['状态声明', '`ref([])` / `reactive({})`', '`useState([])` 返回新快照'],
        ['派生计算', '`computed(() => ...)`', '直接计算；重计算用 `useMemo`'],
        ['副作用清理', '`watch` + `onCleanup`', '`useEffect` 返回清理函数'],
        ['模板与列表', '`v-if` / `v-for` + `:key`', '三元 / `&&` + `.map` + `key`'],
        ['跨层与组合', '`provide`/`inject`、`slot`', '`Context`、`children`'],
        ['读码易错点', '解构断链、勿改只读 `props`', '原地改引用、漏写依赖数组'],
      ],
    },
    syntaxNotes: [
      {
        label: 'computed vs 表达式',
        detail: '`computed` 自动缓存；React 每次渲染直接重算，轻过滤不必套 `useMemo`。',
      },
      {
        label: '.value vs setState',
        detail: 'Vue 3 改 `ref.value` 即触发追踪；React 必须传新引用给 `setOrders`。',
      },
      {
        label: 'props 单向流',
        detail: '两侧都禁改 `props`；变更应经 `emit` 或回调 prop 通知父层。',
      },
    ],
    variants: [
      {
        title: '新增已付订单',
        scenario: '在 `42` 后追加已付订单 `43`，对照两侧更新写法。',
        language: 'typescript',
        code: `// Vue 3：修改 ref.value，computed 自动重算
orders.value.push({ id: 43, paid: true });

// React：返回新引用，触发重渲染
setOrders((prev) => [...prev, { id: 43, paid: true }]);`,
        effect: '两边都从只显示 `42` 更新为显示 `42` 与 `43`。',
        explanation: ['Vue 3 代理拦截数组变更；React 靠新引用判定状态变化。'],
        takeaway: 'Vue 改代理，React 换引用，切勿混用。',
      },
      {
        title: '竞态清理对照',
        scenario: '从 `42` 切到 `43`，中止先发后至的旧请求。',
        language: 'typescript',
        code: `// Vue 3：依赖变化时先跑 onCleanup
watch(orderId, async (id, _old, onCleanup) => {
  const ctrl = new AbortController();
  onCleanup(() => ctrl.abort());
  await fetch(\`/orders/\${encodeURIComponent(id)}\`, { signal: ctrl.signal });
});

// React：卸载或重跑前执行返回函数
useEffect(() => {
  const ctrl = new AbortController();
  void fetch(\`/orders/\${encodeURIComponent(orderId)}\`, { signal: ctrl.signal });
  return () => ctrl.abort();
}, [orderId]);`,
        effect: '切到 `43` 时，`42` 的请求立即中止。',
        explanation: ['清理函数都注册在副作用内部，与请求同生命周期。'],
      },
    ],
    commonErrors: [
      {
        title: 'React 原地 push 旧数组',
        language: 'typescript',
        wrongCode: `orders.push({ id: 43, paid: true });
setOrders(orders);`,
        errorOrResult: '无报错，但界面仍停留在只有 `42` 的旧画面。',
        why: '`Object.is` 看到同一引用，React 认为无变化而跳过渲染。',
        fixCode: `setOrders((prev) => [...prev, { id: 43, paid: true }]);`,
        fixNote: '展开成新数组并基于 `prev` 更新，避免读到旧闭包。',
      },
      {
        title: '解构 Vue 3 reactive 对象',
        language: 'typescript',
        wrongCode: `const state = reactive({ paidOnly: true });
const { paidOnly } = state;`,
        errorOrResult: '改 `state.paidOnly = false`，模板读取的 `paidOnly` 不更新。',
        why: '原始布尔值解构瞬间失去 `Proxy` 依赖连接。',
        fixCode: `const { paidOnly } = toRefs(state);`,
        fixNote: '用 `toRefs`（Pinia 用 `storeToRefs`）保留响应式 `ref`。',
      },
    ],
    checks: [
      {
        id: 'ts-adv-29-1',
        kind: 'choice',
        prompt: '为何 React 要写 `setOrders(prev => [...prev, item])`，Vue 3 可写 `orders.value.push(item)`？',
        options: [
          'React 靠新引用判定变更，Vue 3 的 `Proxy` 追踪原地修改',
          'React 默认冻结数组，调用 `push` 会抛错',
          'Vue 3 每次 `push` 整页刷新',
          '`computed` 会阻止 React 接收数组',
        ],
        answer: 'React 靠新引用判定变更，Vue 3 的 `Proxy` 追踪原地修改',
        explain: '核心差异在快照引用对比 vs 代理依赖追踪。',
      },
      {
        id: 'ts-adv-29-2',
        kind: 'predict',
        prompt: '把 `const { count } = toRefs(state)` 误写成 `const { count } = state`（数字），改 `state.count` 后页面会变吗？',
        answer: '不会。解构出的数字已脱离 `Proxy`，变成普通快照。',
        explain: '基础类型按值拷贝，须保留 `.value` 或用 `toRefs`。',
      },
    ],
    practices: [
      {
        level: '读码预测',
        prompt: '哪一段会把筛选条件锁死？为什么？',
        starterCode: `// Vue 3
const { onlyPaid } = filterState;
const list = computed(() => orders.value.filter(o => !onlyPaid || o.paid));

// React
const list = orders.filter(o => !onlyPaid || o.paid);`,
        language: 'typescript',
        answer: 'Vue 3 解构丢了响应式，改 `filterState.onlyPaid` 不重算；React 重渲染时从 `props`/`state` 读新快照。',
        verifyCriteria: ['指出 Vue 解构断链', '说明 React 重渲染读快照'],
      },
      {
        level: '改错调试',
        prompt: '修复两处缺陷：原地修改数组、缺少切换时的请求中止清理。',
        starterCode: `useEffect(() => {
  fetch('/orders/' + id).then(r => r.json()).then(d => {
    items.push(d.title);
    setItems(items);
  });
}, []);`,
        language: 'typescript',
        hint: '补 `[id]`、`encodeURIComponent`、`AbortController` 与不可变更新。',
        solutionCode: `useEffect(() => {
  const ctrl = new AbortController();
  fetch(\`/orders/\${encodeURIComponent(id)}\`, { signal: ctrl.signal })
    .then((r) => {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json() as Promise<unknown>;
    })
    .then((d) => {
      if (d && typeof d === 'object' && 'title' in d && typeof d.title === 'string') {
        const title = d.title;
        setItems((prev) => [...prev, title]);
      }
    })
    .catch((err: unknown) => {
      if (!(err instanceof DOMException && err.name === 'AbortError')) setError('加载失败');
    });
  return () => ctrl.abort();
}, [id]);`,
        answer: '补 `[id]`、`AbortController`、`r.ok` 与 `unknown` 收窄，并用 `[...prev, title]`。',
        verifyCriteria: ['依赖含 `id`', '返回 `ctrl.abort()`', '无原地 `push`'],
      },
    ],
  },
  'ts-30': {
    goal: '从路由一路追到请求函数定位误报 bug，并按固定清单审阅 AI 生成的前端 PR。',
    deepExplanation: [
      '查“404 显示成已付款”按五步定位最快：`package.json` → `tsconfig.json` 与构建配置 → `index.html` 与 `main.ts`/`main.tsx` → 路由与页面组件 → `src/api/` 请求层。顺着 `loadStatus` 点进去，一眼能看到旧代码忽略了状态码与正文。',
      '请求边界须把 `res.json()` 当作 `unknown`。`fetch` 遇到 `404` 或 `500` 不会抛错，仅断网、CORS 失败或中止请求才 reject。所以先分清 `404`、`!res.ok` 与 `200`，再校验字段类型，最后在调用层 `try/catch` 兜住断网与坏 JSON。',
      '审阅 AI PR 时别只看页面“能跑”。先搜 diff 里的 `any`、`as `、`!.`、`v-html`、`dangerouslySetInnerHTML`、数组索引 `key`、缺失清理回调与前端伪鉴权，再分别确认类型检查与打包构建各自通过。',
      '还要警惕路径注入与旧请求回写：动态单号应先经 `encodeURIComponent` 编码，切换详情时配 `AbortController` 中止在途请求；涉及权限的按钮隐藏只改善体验，真正鉴权必须由后端接口完成。',
    ],
    trace: {
      columns: ['响应或异常', '旧写法（忽略响应）', '修订版处理结果'],
      rows: [
        ['HTTP 404', '吞掉状态，误报“已付款”', '命中 `404`，返回“未找到”'],
        ['HTTP 500', '不进 catch，误报“已付款”', '命中 `!res.ok`，返回“请求失败”'],
        ['200 `{"paid":"false"}`', '非空串判真，误报“已付款”', '非布尔，返回“数据异常”'],
        ['断网 / 坏 JSON', '未捕获异常导致崩溃', '调用层 `try/catch` 提示并重试'],
      ],
    },
    syntaxNotes: [
      {
        label: 'res.ok 不进 catch',
        detail: '`fetch` 仅网络故障或 `abort` 时 reject，4xx/5xx 须检 `res.ok`。',
      },
      {
        label: 'unknown 拒用 as',
        detail: '`as Order` 只骗编译器；`unknown` + 运行时校验才防字段漂移。',
      },
      {
        label: '检查与构建分离',
        detail: '`vite build` 不跑 `tsc`；须分别确认 `typecheck` 和 `build` 退出码 0。',
      },
    ],
    variants: [
      {
        title: 'as 断言 vs 运行时守卫',
        scenario: '后端误把 `paid` 发成 `"false"`，对照两种写法。',
        language: 'typescript',
        code: `// 危险：as 运行期消失，"false" 被当成真值
const bad = (await res.json()) as { paid: boolean };
const label = bad.paid ? '已付款' : '待付款'; // 误报“已付款”

// 安全：unknown 强迫先收窄
const raw: unknown = await res.json();
if (typeof raw !== 'object' || raw === null || !('paid' in raw) || typeof raw.paid !== 'boolean') {
  return '数据异常';
}
return raw.paid ? '已付款' : '待付款';`,
        effect: '收到 `{"paid":"false"}` 时安全写法返回“数据异常”。',
        explanation: ['TS 类型运行期擦除，网络输入必须靠运行时判断把关。'],
        takeaway: '边界先标 `unknown`，验证形状再进业务。',
      },
      {
        title: 'AI PR diff 三条速查命令',
        scenario: '合并前扫描高危词并核对双门禁。',
        language: 'text',
        code: `# 1. 检索类型逃生口与 XSS 点
git diff | grep -E "(: any| as |!\\.|v-html|dangerouslySetInnerHTML|innerHTML)"

# 2. 分别跑类型检查与打包构建
npx tsc --noEmit --strict
npm run build`,
        effect: '暴露静态隐患，确保类型检查与打包独立通过。',
        explanation: ['竞态、鉴权边界与三态仍需人工复核。'],
      },
    ],
    commonErrors: [
      {
        title: '字符串 "false" 当布尔渲染',
        language: 'typescript',
        wrongCode: `const data = await res.json();
return data.paid ? '已付款' : '待付款';`,
        errorOrResult: '返回 `{"paid":"false"}` 时显示“已付款”。',
        why: 'JavaScript 中非空字符串均为真值，含 `"false"`。',
        fixCode: `if (typeof data?.paid !== 'boolean') return '数据异常';
return data.paid ? '已付款' : '待付款';`,
        fixNote: '先确认 `typeof === "boolean"` 再映射文案。',
      },
      {
        title: 'v-html / dangerouslySetInnerHTML 渲染报错',
        language: 'typescript',
        wrongCode: `<p dangerouslySetInnerHTML={{ __html: errorMessage }} />`,
        errorOrResult: '消息含脚本或事件标签时触发 XSS。',
        why: '跳过默认转义，等同原生 `innerHTML`。',
        fixCode: `<p>{errorMessage}</p>`,
        fixNote: '一律用纯文本插值；富文本须经白名单清洗。',
      },
    ],
    checks: [
      {
        id: 'ts-adv-30-1',
        kind: 'choice',
        prompt: '未写 `if (!res.ok)` 时，`fetch` 收到 `HTTP 500` 会进 `catch` 吗？',
        options: [
          '不会，仅断网或中止等网络层异常时 reject',
          '会，所有 4xx/5xx 都自动抛错',
          '仅 `POST` 抛错，`GET` 不会',
          '取决于是否开启 `strict`',
        ],
        answer: '不会，仅断网或中止等网络层异常时 reject',
        explain: 'HTTP 500 仍拿到了响应，须显式检 `res.ok` 或 `res.status`。',
      },
      {
        id: 'ts-adv-30-2',
        kind: 'predict',
        prompt: '收到 `200 {"paid":"false"}`：旧写法和修订版 `loadStatus` 各返回什么？',
        answer: '旧写法返回“已付款”；修订版因非布尔返回“数据异常”。',
        explain: '不做运行时校验就会把异常数据误判为成功。',
      },
    ],
    practices: [
      {
        level: '读码预测',
        prompt: '依次推演 `404`、`502`、`200 {"paid":"false"}`、`200 {"paid":false}` 传入修订版 `loadStatus`。',
        language: 'typescript',
        answer: '依次返回“未找到”、“请求失败”、“数据异常”、“待付款”；断网或坏 JSON 由调用层捕获并提示重试。',
        verifyCriteria: ['四返回值准确', '指出断网/坏 JSON 由调用层捕获'],
      },
      {
        level: '改错调试',
        prompt: '消除下面函数的类型逃生口、未编码路径、吞错和 XSS。',
        starterCode: `export async function showOrder(id: any, el: HTMLElement) {
  const res = await fetch('/api/orders/' + id);
  const data = (await res.json()) as { paid: boolean };
  el.innerHTML = data.paid ? '已付款' : '待付款';
}`,
        language: 'typescript',
        hint: '改 `id: string`、`encodeURIComponent`、检 `res.ok`、`unknown` 收窄与 `textContent`。',
        solutionCode: `export async function showOrder(id: string, el: HTMLElement, signal?: AbortSignal) {
  const res = await fetch(\`/api/orders/\${encodeURIComponent(id)}\`, { signal });
  if (res.status === 404) {
    el.textContent = '未找到';
    return;
  }
  if (!res.ok) {
    el.textContent = '请求失败';
    return;
  }
  const data: unknown = await res.json();
  if (typeof data !== 'object' || data === null || !('paid' in data) || typeof data.paid !== 'boolean') {
    el.textContent = '数据异常';
    return;
  }
  el.textContent = data.paid ? '已付款' : '待付款';
}`,
        answer: '去掉 `any`/`as`/`innerHTML`，补编码、`AbortSignal`、`res.ok` 与 `unknown` 守卫。',
        verifyCriteria: ['无 `any`/`as`/`innerHTML`', '含 `404` 与 `!res.ok`', '校验布尔 `paid`'],
      },
    ],
  },
};

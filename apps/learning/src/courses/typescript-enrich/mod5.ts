import type { TopicEnrichment } from '../enrich';
import type { ModuleProjectLab } from '../types';

export const tsMod5Lab: ModuleProjectLab = {
  title: '模块五审查实验 · 审计 React 19 + TanStack Query 订单页',
  scenario: '接手一段 AI 生成的订单查询与改状态页面，不急着改写，先按读码清单逐项核查四类高频缺陷：过期闭包、缺失请求取消、原地修改状态与服务端/客户端边界越界。',
  steps: [
    '核查渲染与状态：找出 `{orders.length && ...}`、直接 `orders.push()` 或 `o.paid = true` 的原地修改，以及未用更新函数却连续两次 `setCount(count + 1)` 的代码。',
    '核查 Effect 与 Hook 规则：确认所有 Hook 均位于顶层无早返回阻断；查清每个 `useEffect` 是否漏填依赖导致过期闭包，以及异步请求是否传入 `AbortSignal` 并带 `cancelled` 或 `forId` 守卫。',
    '核查查询缓存与变更：确认 `useQuery` 的 `queryKey` 完整包含 `orderId` 与筛选条件，且 `queryFn` 透传 `{ signal }`；检查 `useMutation` 成功后是否调用 `invalidateQueries` 刷新目标键，而非手改 Zustand 里的接口副本。',
    '核查 SSR 与客户端边界：检查标有 `\'use client\'` 的组件是否仍在首屏渲染路径里直读 `window`、`localStorage` 或 `Date.now()`，并确认 `ref` 作为普通属性传入 DOM 元素而未被拿来保存界面文案状态。',
  ],
  verify: '输出一份四项审阅记录（位置、触发场景、后果、最小修复方案），并对照 React 19 Strict Mode 双重执行与 `npx tsc --noEmit --strict` 确认零类型报错、切单不串数据、首屏无 hydration 警告。',
};

export const tsMod5Enrich: Readonly<Record<string, TopicEnrichment>> = {
  'ts-23': {
    goal: '看懂 JSX 表达式规则、避开 `{count && ...}` 渲染 `0` 的陷阱，并顺着联合类型分支读出页面结果。',
    deepExplanation: [
      'JSX 不是模板字符串，而会被编译成创建虚拟节点的函数调用。大括号 `{}` 里只能放有值的表达式（变量、三元运算符、`&&`、`.map()`），不能写 `if` 或 `for` 语句。遇到多分支结果时，把 `if` 提前 `return` 写在组件函数体里，控制流最直观。',
      '`{orders.length && <OrderList />}` 是 AI 代码最常见失误。`&&` 返回左侧第一个假值，`0` 虽为假值却会被 React 原样渲染成文字 `0`，而非留白；只有 `false`、`null`、`undefined` 才会跳过渲染。须改写为 `orders.length > 0 && ...` 或三元表达式。',
      '搭配可辨识联合 `result.status` 时，每个分支天然对应一种界面状态。审阅组件还要盯住两条底线：自定义组件名首字母必须大写（小写会被当作原生 HTML 标签）；渲染过程必须保持纯函数，不在组件顶层直接发请求或修改外部变量。',
    ],
    syntaxNotes: [
      { label: '{} 表达式', detail: '仅接收表达式；多分支用提前 `return` 或三元运算符 `? :`。' },
      { label: '0 会被渲染', detail: '`false` / `null` / `undefined` 不输出节点，数字 `0` 会显示在页面上。' },
      { label: '组件命名', detail: '大写开头识别为组件，小写开头（如 `<status />`）按原生标签处理。' },
    ],
    variants: [
      {
        title: '空列表保护与三元兜底',
        scenario: '筛选后 `orders` 可能为空数组，需要渲染空态提示而不是数字 `0`。',
        code: `export function OrderSection({ orders }: { orders: string[] }) {
  return (
    <section>
      {orders.length > 0 ? (
        <ul>{orders.map((id) => <li key={id}>#{id}</li>)}</ul>
      ) : (
        <p>暂无匹配订单</p>
      )}
    </section>
  );
}`,
        language: 'tsx',
        effect: '空数组时显示“暂无匹配订单”，非空时渲染带稳定 `key` 的列表项。',
        explanation: [
          '条件 `orders.length > 0` 返回纯布尔值，彻底杜绝把数字 `0` 漏进 DOM。',
          '三元分支顺便交代了空态文案，比只写 `&&` 留白更容易让用户理解当前状态。',
        ],
        takeaway: '凡左侧可能是数字或空串，都显式转为布尔或改用三元。',
      },
    ],
    commonErrors: [
      {
        title: '用 length && 导致空列表页脚冒出数字 0',
        wrongCode: `export function OrderPanel({ orders }: { orders: string[] }) {
  return <div>{orders.length && <ul><li>{orders[0]}</li></ul>}</div>;
}`,
        language: 'tsx',
        errorOrResult: '当 `orders` 为 `[]` 时，页面直接显示字符 `0`。',
        why: '`0 && <ul />` 的求值结果是 `0`，React 会将数字节点渲染为可见文本。',
        fixCode: `export function OrderPanel({ orders }: { orders: string[] }) {
  return <div>{orders.length > 0 ? <ul><li>{orders[0]}</li></ul> : null}</div>;
}`,
        fixNote: '把判断改成布尔比较 `orders.length > 0`，空态返回 `null` 或空态文案。',
      },
    ],
    checks: [
      {
        id: 'ts-adv-23-1',
        kind: 'choice',
        prompt: '`const total = 0;` 时，JSX `{total && <span>有订单</span>}` 实际渲染什么？',
        options: ['什么都不渲染', '渲染数字 0', '渲染“有订单”', '编译报错'],
        answer: '渲染数字 0',
        explain: '逻辑与返回左侧假值 `0`，React 会把数字 `0` 当作文本节点渲染。',
      },
      {
        id: 'ts-adv-23-2',
        kind: 'predict',
        prompt: '`{result.status === "ok" && result.paid ? "已付" : "未就绪"}` 传入 `{ status: "ok", paid: false }` 输出什么？',
        answer: '未就绪',
        explain: '左侧表达式为 `false`，三元运算符进入冒号后的默认分支。',
      },
    ],
    practices: [
      {
        level: '读码预测',
        prompt: '若 JSX 同时出现 `{false}`、`{null}`、`{undefined}` 与 `{0}`，页面会留下哪些字符？',
        answer: '只留下 `0`。前三种值 React 均忽略，不会生成文本节点。',
      },
      {
        level: '改错调试',
        prompt: '审阅 `function badge({ count }: { count: number }) { return <>{count && <b>{count}</b>}</>; }`，指出两处问题并给出改法。',
        hint: '检查组件首字母大小写以及 `count` 为 `0` 时的输出。',
        answer: '组件名改为大写 `Badge` 才能被当成组件调用；条件改为 `count > 0 ? <b>{count}</b> : null`，避免显示多余的 `0`。',
        verifyCriteria: ['函数名以大写字母开头', '`count === 0` 时不渲染 `0`'],
      },
    ],
  },

  'ts-24': {
    goal: '用 `UI = f(state)` 快照心智模型读懂批处理更新、不可变数组替换与稳定 `key`。',
    deepExplanation: [
      'React 的核心公式是 `UI = f(state)`：每次渲染都是一张独立的常量快照，本次事件回调捕获的是渲染那一刻的 `count` 与 `orders`。调用 `setCount` 只是预约下一次渲染，不会改写当前局部变量，所以在下一行立刻 `console.log(count)` 仍打印旧值。',
      '同一次点击里连续写两次 `setCount(count + 1)`，两次都读取同一快照 `0`，批处理结束后结果只是 `1`。改传更新函数 `setCount((c) => c + 1)`，React 会把它排进队列，第一个拿到 `0` 算出 `1`，第二个接着拿到 `1` 算出 `2`。',
      'React 通过 `Object.is` 判断引用是否变化。原地执行 `orders.push(...)`、`splice` 或直接修改 `o.paid = true` 再传回原数组引用，界面往往不会刷新。应使用 `map`、`filter` 或展开语法返回新数组，并在动态列表使用业务主键作 `key`，避免删除排序后输入框状态错位。',
    ],
    syntaxNotes: [
      { label: '快照语义', detail: '一次渲染内的 `state` 是只读快照，`setState` 在下一轮渲染才生效。' },
      { label: '更新队列', detail: '依赖上一值时传 `(prev) => next` 函数，避免连续更新相互覆盖。' },
      { label: '不可变与派生', detail: '数组用 `map` / `filter` 产出新引用；能现算的计数不要再存 `useState`。' },
    ],
    variants: [
      {
        title: '快照值与更新函数对比',
        scenario: '点击按钮连续加两次时，观察两种写法对批处理结果的影响。',
        code: `// 写法 A：读取同一快照 -> 结果 1
function bumpSnapshot(count: number, setCount: (n: number) => void) {
  setCount(count + 1);
  setCount(count + 1);
}
// 写法 B：排队传递最新值 -> 结果 2
function bumpQueue(setCount: (fn: (c: number) => number) => void) {
  setCount((c) => c + 1);
  setCount((c) => c + 1);
}`,
        language: 'tsx',
        effect: '`count` 为 `0` 时，A 结束为 `1`，B 结束为 `2`。',
        explanation: [
          'A 中两次调用提交的都是数值 `1`，后者覆盖前者。',
          'B 中两次提交的是函数，React 按顺序把上一次返回值喂给下一函数。',
        ],
        takeaway: '凡基于旧值计算新值，统一使用函数式更新。',
      },
    ],
    commonErrors: [
      {
        title: '原地修改数组或字段导致界面静默不更新',
        wrongCode: `function markFirstPaid(orders: Order[], setOrders: (v: Order[]) => void) {
  if (orders[0]) orders[0].paid = true;
  setOrders(orders);
}`,
        language: 'tsx',
        errorOrResult: '引用地址未变，React 判定无变更并跳过重渲染。',
        why: '`Object.is(prev, next)` 为 `true` 时，状态更新会被直接丢弃。',
        fixCode: `function markFirstPaid(setOrders: (fn: (p: Order[]) => Order[]) => void) {
  setOrders((prev) => prev.map((o, i) => (i === 0 ? { ...o, paid: true } : o)));
}`,
        fixNote: '用 `map` 与展开语法同时创建新数组和新对象，确保引用变化。',
      },
    ],
    checks: [
      {
        id: 'ts-adv-24-1',
        kind: 'choice',
        prompt: '在事件处理函数中执行 `setCount(5); console.log(count);`（原 `count` 为 `0`），控制台打印什么？',
        options: ['5', '0', 'undefined', '抛出运行时错误'],
        answer: '0',
        explain: '`setCount` 只调度下一次渲染，当前函数作用域内 `count` 仍是本次渲染的快照 `0`。',
      },
      {
        id: 'ts-adv-24-2',
        kind: 'predict',
        prompt: '初始 `count` 为 `0`，依次调用 `setCount(c => c + 1); setCount(10); setCount(c => c + 2);` 后界面显示多少？',
        answer: '12',
        explain: '队列依次算出 `0 -> 1`，再被数值 `10` 直接替换，最后由 `10 -> 12`。',
      },
    ],
    practices: [
      {
        level: '读码预测',
        prompt: 'AI 代码用 `orders.map((o, idx) => <li key={idx}><input defaultValue={o.note} /></li>)` 渲染列表，删掉第一项后会发生什么？',
        answer: '第二项移到索引 `0` 但沿用 `key={0}`，React 会复用原第一项的 DOM 节点，导致旧备注文字串到第二条订单上。应改用 `key={o.id}`。',
      },
      {
        level: '改错调试',
        prompt: '修复：`const [paid, setPaid] = useState(0);` 并在每次 `setOrders` 后手算 `setPaid(next.filter(o => o.paid).length)`。',
        hint: '判断 `paid` 是独立输入还是可由 `orders` 直接推导的值。',
        answer: '删掉 `paid` 的 `useState`，直接在组件体里写 `const paidCount = orders.filter((o) => o.paid).length;` 派生计算，彻底消除双份状态失步。',
        verifyCriteria: ['不再维护冗余 `paid` 状态', '列表更新后计数同步变化'],
      },
    ],
  },

  'ts-25': {
    goal: '分清 `useEffect` 依赖数组、Strict Mode 双重执行、`AbortController` 竞态清理与过期闭包。',
    deepExplanation: [
      '`useEffect` 的职责是把组件同步到外部系统（接口请求、定时器、事件监听），不是把 `props` 抄进 `state`。依赖数组按 `Object.is` 比较每项：漏填依赖会让回调长期捕获创建时的旧快照（过期闭包）；把每次渲染新建的对象或函数字面量放进依赖则会不断触发重跑。',
      '开发环境下 Strict Mode 会故意执行“挂载 → cleanup → 再挂载”。这不是 Bug，而是帮你提前发现未取消的请求与未清理的定时器。并且 cleanup 不仅在卸载时运行，每次 `orderId` 变化准备运行新 Effect 前，都会先执行上一次的 cleanup。',
      '切换订单 42 到 43 时需要双重防线：`controller.abort()` 与 `cancelled` 标志拦下迟到的网络响应及 `AbortError`；渲染端的 `state.forId !== orderId` 则防止旧数据在新请求返回前短暂闪现。两者缺一都会留下串单隐患。',
    ],
    syntaxNotes: [
      { label: 'cleanup 时机', detail: '先清理上一次副作用，再启动新一次；卸载时执行最后一次清理。' },
      { label: '过期闭包', detail: 'Effect 或定时器未把用到的 `state`/`props` 列入依赖，会一直读旧值。' },
      { label: 'forId 守卫', detail: '把结果绑上所属 `orderId`，渲染期核对不符立刻显示加载态。' },
    ],
    variants: [
      {
        title: '定时器里的过期闭包与修复',
        scenario: '每秒累加计数时，漏填依赖或误用快照都会让计数卡死在 `1`。',
        code: `// 修复：使用函数式更新，Effect 不再依赖 count 快照
useEffect(() => {
  const id = window.setInterval(() => {
    setCount((c) => c + 1);
  }, 1000);
  return () => window.clearInterval(id);
}, []);`,
        language: 'tsx',
        effect: '每秒稳定递增 1，组件卸载或 Strict Mode 重挂时清掉旧定时器。',
        explanation: [
          '若回调写 `setCount(count + 1)` 且依赖为 `[]`，每次触发都把 `0 + 1` 写进状态。',
          '改用 `(c) => c + 1` 消除对外部 `count` 快照的闭包读取，同时保留 `clearInterval` 清理。',
        ],
        takeaway: '要么补全依赖并配清理，要么用更新函数去掉多余依赖。',
      },
    ],
    commonErrors: [
      {
        title: '只发 fetch 不取消，弱网切单发生旧覆盖新',
        wrongCode: `useEffect(() => {
  fetch(\`/orders/\${orderId}\`)
    .then((r) => r.json())
    .then((data) => setOrder(data));
}, [orderId]);`,
        language: 'tsx',
        errorOrResult: '42 号请求比 43 号晚到，页面标题是 43 却显示 42 的内容。',
        why: '没有 `AbortController`、`cancelled` 标记与 `forId` 校验，异步回调按到达顺序盲写状态。',
        fixCode: `useEffect(() => {
  const ctrl = new AbortController();
  let active = true;
  fetch(\`/orders/\${orderId}\`, { signal: ctrl.signal })
    .then((r) => r.json())
    .then((data) => { if (active) setOrder({ forId: orderId, data }); })
    .catch((err: unknown) => {
      if (active && !(err instanceof DOMException && err.name === 'AbortError')) setErr(err);
    });
  return () => { active = false; ctrl.abort(); };
}, [orderId]);`,
        fixNote: '退出时终止旧请求并置 `active = false`，吞掉主动取消引发的 `AbortError`。',
      },
    ],
    checks: [
      {
        id: 'ts-adv-25-1',
        kind: 'choice',
        prompt: '把 `const params = { id: orderId };` 放进组件体并写入 `useEffect(..., [params])` 会怎样？',
        options: ['只在 orderId 改变时运行', '每次渲染都生成新对象引用，导致 Effect 反复重跑', '直接报语法错误', '自动按字段深比较'],
        answer: '每次渲染都生成新对象引用，导致 Effect 反复重跑',
        explain: '依赖比较使用 `Object.is`，新对象引用永远不等；应直接依赖原始值 `[orderId]`。',
      },
      {
        id: 'ts-adv-25-2',
        kind: 'predict',
        prompt: '若 `orderId` 从 `"42"` 改为 `"43"`，上一次 Effect 的 cleanup 和新 Effect 哪个先运行？',
        answer: '上一次 Effect 的 cleanup 先运行，再运行 `"43"` 的新 Effect。',
        explain: 'React 会在提交新依赖对应的副作用前先清理旧订阅与旧请求。',
      },
    ],
    practices: [
      {
        level: '读码预测',
        prompt: '开发模式开启 Strict Mode 后，打开详情页发现 `console.log("fetch 42")` 打印两次，这说明代码错了吗？',
        answer: '不一定。若紧跟着看到 `cleanup 42` 且旧请求被 `abort()` 取消，说明是 Strict Mode 的预期检查；若产生两条未取消的重复监听或计数翻倍，则说明缺少 cleanup。',
      },
      {
        level: '改错调试',
        prompt: '审查：`useEffect(() => { setFullTitle(prefix + orderId); }, [prefix, orderId]);` 指出可删除 `useEffect` 的理由。',
        hint: '这是否涉及任何浏览器外的外部系统？',
        answer: '这只是纯派生计算，多绕一轮 Effect 会造成无谓的二次渲染和旧标题闪屏。直接写 `const fullTitle = prefix + orderId;` 即可。',
        verifyCriteria: ['移除不必要的 `useEffect` 与冗余 `state`', '标题随 `props` 同帧更新'],
      },
    ],
  },

  'ts-26': {
    goal: '顺着 `children` 与回调 props 追踪状态归属，识别违反 Rules of Hooks 与自定义 Hook 不共享状态。',
    deepExplanation: [
      'React 采用单向数据流：`children: ReactNode` 把内容结构留给父组件决定，子组件只负责外壳与触发时机；回调 prop（如 `onSelect`）把事件往上报告。务必写 `onClick={() => onSelect(orderId)}` 延迟执行，若直接写 `onClick={onSelect(orderId)}`，函数会在渲染阶段就被立即调用。',
      '所有 Hook 必须位于组件或自定义 Hook 最顶层，禁止放进 `if` 条件、早返回之后或循环体。因为 React 靠“调用顺序”把每个 `useState`/`useEffect` 对应到槽位，并不靠变量名匹配；只要某次渲染跳过了前一个 Hook，后续状态就会整体错位。',
      '自定义 Hook 复用的是**逻辑**，不是**状态**。两个组件各自调用 `useOrderSelection()` 会得到两份独立状态和独立请求；审阅 AI 代码时若发现兄弟组件各自调 Hook 却期待同步数据，应将状态提升到共同父组件，或交给 `Context` 与查询缓存库。',
    ],
    syntaxNotes: [
      { label: 'children 类型', detail: '用 `ReactNode` 接收文本、元素或片段，避免把子内容写死在组件内部。' },
      { label: 'Rules of Hooks', detail: '仅在组件/自定义 Hook 顶层调用，不可跟在 `if (!id) return null;` 之后。' },
      { label: 'Hook 状态隔离', detail: '每次调用自定义 Hook 都创建独立槽位，需要共享时提升状态或用缓存库。' },
    ],
    variants: [
      {
        title: '自定义 Hook 独立状态 vs 状态提升',
        scenario: '列表页和顶栏都需要知道当前选中的 `selectedId`。',
        code: `// 状态提升到共同父组件，经由 prop 与回调同步
export function OrderWorkspace({ ids }: { ids: string[] }) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  return (
    <>
      <header>当前：{selectedId ?? '未选'}</header>
      {ids.map((id) => (
        <button key={id} type="button" onClick={() => setSelectedId(id)}>
          订单 #{id}
        </button>
      ))}
    </>
  );
}`,
        language: 'tsx',
        effect: '点击任意按钮，顶栏与列表共享同一个 `selectedId`。',
        explanation: [
          '如果把 `useState` 分别藏进 `<Header />` 和 `<OrderCard />` 的自定义 Hook 里，两边互不可见。',
          '状态放在最近共同祖先里，再通过参数往下传、通过回调往上改，数据流单一可追踪。',
        ],
        takeaway: '需要同步状态时向上找共同父组件，而非重复调用自定义 Hook。',
      },
    ],
    commonErrors: [
      {
        title: '在提前 return 之后调用 Hook',
        wrongCode: `export function OrderHint({ id }: { id: string | null }) {
  if (!id) return null;
  const [open, setOpen] = useState(false);
  return <button type="button" onClick={() => setOpen(!open)}>{id}</button>;
}`,
        language: 'tsx',
        errorOrResult: '运行报错：Rendered more/fewer hooks than expected。',
        why: '`id` 从 `null` 变为字符串时，Hook 调用数量从 0 变成 1，破坏了槽位顺序。',
        fixCode: `export function OrderHint({ id }: { id: string | null }) {
  const [open, setOpen] = useState(false);
  if (!id) return null;
  return <button type="button" onClick={() => setOpen(!open)}>{id}</button>;
}`,
        fixNote: '把 `useState` 提到所有条件早返回之前，保持每次渲染调用顺序一致。',
      },
    ],
    checks: [
      {
        id: 'ts-adv-26-1',
        kind: 'choice',
        prompt: '`<Header />` 与 `<Sidebar />` 都调用了自定义 Hook `useSelectedOrder()`（内部只有 `useState`），点击侧栏切换后顶栏会更新吗？',
        options: ['会自动同步更新', '不会，每个组件各自持有一份独立状态', '只在开发模式同步', '会抛出 Hook 冲突错误'],
        answer: '不会，每个组件各自持有一份独立状态',
        explain: '自定义 Hook 只抽离逻辑，内部 `useState` 仍绑定到各自的调用组件实例。',
      },
      {
        id: 'ts-adv-26-2',
        kind: 'predict',
        prompt: '写成 `<button onClick={onSelect(orderId)}>详情</button>` 时，`onSelect` 会在什么时候执行？',
        answer: '组件渲染时就会立即执行，点击时反而无效（若返回 `undefined`）。',
        explain: 'JSX 求值属性表达式时立刻调用了 `onSelect(orderId)`，须改为 `() => onSelect(orderId)`。',
      },
    ],
    practices: [
      {
        level: '读码预测',
        prompt: '阅读 AI 写的 `useOrderCard`：它内部调用 `useState` 和 `useEffect` 拉取订单。列表渲染 10 张卡片会发出几次请求？',
        answer: '10 次独立请求，且每张卡片各自维护一份加载态与数据；若需复用同一请求缓存应改用 TanStack Query 或在父层集中查询。',
      },
      {
        level: '改错调试',
        prompt: '修复：`function Card({ id, onPick }: Props) { if (!id) return null; useEffect(() => { track(id); }, [id]); return <div onClick={onPick(id)} />; }`。',
        hint: '同时修正 Hook 位置与点击事件绑定方式。',
        answer: '把 `useEffect` 移到顶层并在 Effect 内部判断 `if (!id) return;`；点击事件改为 `onClick={() => onPick(id)}`。',
        verifyCriteria: ['Hook 位于顶层且无条件分支包裹', '仅在真实点击时才调用 `onPick`'],
      },
    ],
  },

  'ts-27': {
    goal: '看懂 React 19 中 `ref` 作为普通属性传递，区分 `useRef` 与 `useState`，并审慎看待 `useMemo`。',
    deepExplanation: [
      '在 React 19 里，函数组件可以把 `ref` 当作普通 prop 直接解构使用（如 `{ ref, orders }: SearchInputProps` 并标注 `ref?: Ref<HTMLInputElement>`）。这让外层父组件能够拿到真实 DOM 节点调用 `focus()` 或 `scrollIntoView()`，组件签名更直白，读码时也更容易追踪引用流向。',
      '`useRef` 返回一个跨渲染保持同一地址的 `{ current }` 容器，修改 `ref.current` **不会**触发重新渲染。因此它适合保存 DOM 元素、`timerId` 或“上一次的订单号”；凡是需要展示在页面上的文字或数字，必须放进 `useState`，否则内存改了界面却纹丝不动。',
      '`useMemo` 与 `useCallback` 按依赖引用复用计算结果或函数对象。小列表直接过滤求和几乎无开销，盲目包裹反而增加阅读负担与漏依赖风险。若项目已启用 React Compiler，多数手动缓存可省去；而一旦上游原地修改了数组，引用未变会导致 `useMemo` 一直吐出陈旧统计。',
    ],
    syntaxNotes: [
      { label: 'React 19 ref', detail: '`ref?: Ref<HTMLInputElement>` 直接作为普通 prop 接收并透传给 DOM 节点。' },
      { label: 'useRef vs useState', detail: '改 `ref.current` 静默无重渲染；改 `state` 才会驱动界面刷新。' },
      { label: '缓存前提', detail: '`useMemo` 依赖浅比较；输入若被原地修改，缓存会滞留旧值。' },
    ],
    variants: [
      {
        title: '用 useRef 保存定时器句柄',
        scenario: '搜索框防抖需要在多次输入渲染之间留住上一个 `timerId` 以便取消。',
        code: `import { useRef } from 'react';

export function DebouncedSearch({ onSearch }: { onSearch: (q: string) => void }) {
  const timerRef = useRef<number | null>(null);
  function handleChange(value: string) {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => onSearch(value), 300);
  }
  return <input onChange={(e) => handleChange(e.target.value)} />;
}`,
        language: 'tsx',
        effect: '连续敲字会不断取消旧定时器并重新计时，且切换句柄不引起额外渲染。',
        explanation: [
          '普通局部变量每次渲染都会重置，无法记住上一轮创建的 `timerId`。',
          '`timerId` 无需显示在 UI 上，放进 `useRef` 既跨渲染持久又不触发无谓刷新。',
        ],
        takeaway: '影响画面的存 `useState`，仅内部记账或操控 DOM 的存 `useRef`。',
      },
    ],
    commonErrors: [
      {
        title: '修改 ref.current 却期待页面文字刷新',
        wrongCode: `export function ClickMeter() {
  const hits = useRef(0);
  return <button type="button" onClick={() => { hits.current += 1; }}>点击：{hits.current}</button>;
}`,
        language: 'tsx',
        errorOrResult: '无论点击多少次，按钮文字始终停留在 `点击：0`。',
        why: '`useRef` 的写入不会通知 React 调度重新渲染。',
        fixCode: `export function ClickMeter() {
  const [hits, setHits] = useState(0);
  return <button type="button" onClick={() => setHits((n) => n + 1)}>点击：{hits}</button>;
}`,
        fixNote: '只要值出现在 JSX 展示里，就必须由 `useState` 管理。',
      },
    ],
    checks: [
      {
        id: 'ts-adv-27-1',
        kind: 'choice',
        prompt: '把原数组 `orders.push(newOrder)` 后再传给 `useMemo(() => orders.filter(o => o.paid).length, [orders])`，结果会怎样？',
        options: ['立刻重新统计', '数组引用未变，继续返回旧缓存结果', 'React 自动深比较数组内容', '触发无限循环'],
        answer: '数组引用未变，继续返回旧缓存结果',
        explain: '`useMemo` 只用 `Object.is` 比较依赖项引用，原地改数组会让缓存失效判断失灵。',
      },
      {
        id: 'ts-adv-27-2',
        kind: 'predict',
        prompt: 'React 19 函数组件签名 `function SearchBox({ ref }: { ref?: Ref<HTMLInputElement> })` 中，父组件传入的 `ref={inputRef}` 最终指向什么？',
        answer: '组件内部挂上 `ref={ref}` 的 `<input>` 真实 DOM 元素（卸载时回到 `null`）。',
        explain: 'React 19 直接将 `ref` 作为普通属性透传到原生输入框节点。',
      },
    ],
    practices: [
      {
        level: '读码预测',
        prompt: '审阅 AI 代码发现 15 条小数组统计同时包裹了 `useMemo` 与 `useCallback`，但子组件未用缓存且已开启 React Compiler。应怎样评价？',
        answer: '属于过度手工缓存：对小数组反而增加闭包内存与依赖维护成本，容易因漏依赖埋坑；建议移除多余包裹，等性能分析确有瓶颈再局部优化。',
      },
      {
        level: '改错调试',
        prompt: '修复：`const lastId = useRef("");` 在渲染体里写 `return <p>上笔：{lastId.current}</p>;` 并希望在点击事件 `lastId.current = id` 后立刻显示。',
        hint: '决定这段数据是界面可见状态还是静默记录。',
        answer: '改用 `const [lastId, setLastId] = useState("");`，在点击事件里调用 `setLastId(id)`，让画面与值保持同步。',
        verifyCriteria: ['页面显示值来自 `useState`', '点击后文案即时刷新'],
      },
    ],
  },

  'ts-28': {
    goal: '理清 TanStack Query `queryKey` 缓存隔离、与 Zustand 的职责分工，以及 `\'use client\'` 与 SSR 边界。',
    deepExplanation: [
      'TanStack Query v5 用 `queryKey` 唯一标识一条服务端缓存：`[\'order\', orderId]` 让 42 和 43 拥有独立缓存桶、独立加载态与自动请求去重。`queryFn` 务必接收并透传 `{ signal }` 给 `fetch`，切单时库才能中断旧请求。v5 用 `isPending` 表示尚无缓存数据，改写数据后用 `useMutation` + `invalidateQueries` 精确失效对应键。',
      '审阅项目时要划清服务端状态与客户端状态：接口数据会过期、需重试和缓存失效，应交给 TanStack Query；弹窗开关、筛选草稿、侧栏折叠等纯 UI 状态才放进 `useState` 或 Zustand。若 AI 代码把整张订单接口表塞进 Zustand 并手写 `loading` 与 `cacheMap`，等于重造了一套易出错的缓存层。',
      '`\'use client\'` 在 RSC 框架里标记的是“允许使用 Hook、事件与浏览器 API 的客户端交互边界”，并不代表关闭服务端渲染——它仍可能先在服务端输出首屏 HTML。因此渲染期间直接访问 `window`、`localStorage` 或用 `Date.now()`/`Math.random()` 生成文案，会导致服务端报错或 hydration 不匹配，应推迟到 `useEffect` 执行。',
    ],
    syntaxNotes: [
      { label: 'queryKey 分层', detail: '`[\'order\', orderId]` 须包含所有影响响应的参数（ID、分页、筛选）。' },
      { label: '状态归属分工', detail: '服务端异步数据归 TanStack Query，纯界面交互归 `useState` / Zustand。' },
      { label: '\'use client\' 误区', detail: '仅划定客户端交互边界，组件首帧仍可能在服务端预渲染。' },
    ],
    variants: [
      {
        title: 'useMutation 精准失效订单缓存',
        scenario: '标记订单已支付后，让对应订单与列表自动重新拉取最新数据。',
        code: `const qc = useQueryClient();
const markPaid = useMutation({
  mutationFn: async (orderId: string) => {
    const res = await fetch(\`/orders/\${encodeURIComponent(orderId)}/pay\`, { method: 'POST' });
    if (!res.ok) throw new Error(\`HTTP \${res.status}\`);
  },
  onSuccess: (_data, orderId) => {
    void qc.invalidateQueries({ queryKey: ['order', orderId] });
  },
});`,
        language: 'tsx',
        effect: '支付请求成功后仅失效对应 `orderId` 的查询缓存并自动刷新展示。',
        explanation: [
          '不需要手工往 Zustand 找数组再改字段，服务器返回值始终是唯一真相源。',
          '若订单列表使用 `[\'order\', \'list\']` 前缀，也可在 `onSuccess` 里一并失效。',
        ],
        takeaway: '读用 `useQuery` 分键，写用 `useMutation` 失效重取。',
      },
    ],
    commonErrors: [
      {
        title: 'queryKey 漏掉 orderId 引发串单缓存',
        wrongCode: `useQuery({
  queryKey: ['order'],
  queryFn: () => fetch(\`/orders/\${orderId}\`).then((r) => r.json()),
});`,
        language: 'tsx',
        errorOrResult: '从订单 42 切到 43，依然显示 42 的缓存内容且不发新请求。',
        why: '缓存键缺少 `orderId`，库认为两条请求对应同一份资源；同时未透传 `{ signal }`。',
        fixCode: `useQuery({
  queryKey: ['order', orderId],
  queryFn: ({ signal }) =>
    fetch(\`/orders/\${encodeURIComponent(orderId)}\`, { signal }).then((r) => r.json()),
});`,
        fixNote: '把所有请求参数写入 `queryKey`，并透传 `signal` 支持自动取消。',
      },
      {
        title: '在客户端组件首屏渲染期直读 localStorage',
        wrongCode: `'use client';
export function SavedOrder() {
  const lastId = window.localStorage.getItem('lastOrderId') ?? '';
  return <span>上次查看：{lastId}</span>;
}`,
        language: 'tsx',
        errorOrResult: 'SSR 阶段报 `ReferenceError: window is not defined`，或水合内容不一致。',
        why: '标了 `\'use client\'` 的组件仍可能在服务端预渲染首屏 HTML，服务端没有 `window`。',
        fixCode: `'use client';
export function SavedOrder() {
  const [lastId, setLastId] = useState('');
  useEffect(() => {
    setLastId(window.localStorage.getItem('lastOrderId') ?? '');
  }, []);
  return <span>上次查看：{lastId}</span>;
}`,
        fixNote: '首屏渲染输出确定值，浏览器专属存储放到挂载后的 `useEffect` 读取。',
      },
    ],
    checks: [
      {
        id: 'ts-adv-28-1',
        kind: 'choice',
        prompt: '在 RSC 框架的 `\'use client\'` 组件中，直接在组件体写 `const now = Date.now();` 并渲染进 JSX，会出现什么问题？',
        options: ['自动只在浏览器执行', '服务端与浏览器时间戳不同，引发 hydration 不匹配警告', 'TanStack Query 会自动缓存该值', '编译期直接拦截'],
        answer: '服务端与浏览器时间戳不同，引发 hydration 不匹配警告',
        explain: '客户端组件仍可能先进行 SSR，动态时间应在 `useEffect` 中设置或使用统一服务端值。',
      },
      {
        id: 'ts-adv-28-2',
        kind: 'predict',
        prompt: '把筛选状态 `paidOnly` 加进请求地址却忘放进 `queryKey: [\'orders\']`，点击“仅看已付”时会怎样？',
        answer: '命中旧的 `[\'orders\']` 缓存，页面可能仍展示全部订单而不会按新条件发请求。',
        explain: '必须写成 `queryKey: [\'orders\', { paidOnly }]`，让不同筛选各自独立缓存。',
      },
    ],
    practices: [
      {
        level: '读码预测',
        prompt: 'AI 生成的代码在 Zustand store 里同时放了 `sidebarOpen`、`ordersList`、`ordersLoading` 和 `fetchOrders()`。按职责边界应怎样拆分？',
        answer: '`sidebarOpen` 属于纯客户端 UI 状态，留在 Zustand 或 `useState`；`ordersList`、`ordersLoading` 与请求函数移交 TanStack Query，避免手写失效与竞态逻辑。',
      },
      {
        level: '改错调试',
        prompt: '审查一段分页订单查询：`queryKey: [\'orders\']`、`fetch(\`/orders?page=\${page}\`)` 且未包裹 `QueryClientProvider`，指出三处缺口。',
        hint: '对照缓存键完整性、取消信号与上下文前提逐项检查。',
        answer: '① `queryKey` 补上 `page` 变为 `[\'orders\', page]`；② `queryFn` 接收 `{ signal }` 传给 `fetch`；③ 确认外层客户端组件树已挂载 `<QueryClientProvider>`。',
        verifyCriteria: ['不同页码拥有独立缓存键', '切换页码可取消旧请求且上下文齐全'],
      },
    ],
  },
};

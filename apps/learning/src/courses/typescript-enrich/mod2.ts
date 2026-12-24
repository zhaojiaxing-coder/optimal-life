import type { TopicEnrichment } from '../enrich';
import type { ModuleProjectLab } from '../types';

export const tsMod2Lab: ModuleProjectLab = {
  title: '订单统计与异步状态核对脚本',
  scenario:
    '用一份零依赖的 `node` 脚本串起本模块的数据复制、方法 `this` 绑定、数组纯转换与异步请求分级，在终端里一次核对全部核心边界。',
  steps: [
    '新建 `order-check.ts`，构造带零元 `discount`、可空 `coupon` 和嵌套 `items` 的订单清单；用解构、`?.` 与 `??` 提取摘要，再对比展开浅拷贝与 `structuredClone` 修改副本 `items` 后的原对象状态。',
    '编写 `formatter` 对象，演示把方法单独赋给变量时 `this` 丢失，再用箭头函数包裹与 `.bind` 两种写法恢复前缀输出。',
    '链式调用 `filter`、`map`、`find`、`toSorted` 产出已付编号、金额降序快照与缺失单号提示，断言原数组顺序与字段未被改动。',
    '编写本地 `mockFetch` 覆盖 200 JSON、200 HTML、404 与 `AbortSignal.timeout` 四类响应；用 `res.ok` 拦截状态码错误，用 `Promise.allSettled` 汇总结果，最后穿插同步日志、`Promise.resolve().then` 与 `setTimeout(..., 0)` 观察执行顺序。',
  ],
  verify:
    '执行 `node order-check.ts` 确认零元优惠未丢失、原 `items` 与原数组顺序未变、微任务先于计时器，且 404/HTML/超时不会中断同批其余请求；再补跑 `tsc --noEmit` 检查类型。',
};

export const tsMod2Enrich: Readonly<Record<string, TopicEnrichment>> = {
  'ts-06': {
    goal: '能分清浅拷贝与 `structuredClone` 的隔离边界、展开覆盖顺序，以及 `??` 保留 `0` 和空串的语义。',
    deepExplanation: [
      '对象展开 `{ ...order }` 与数组展开 `[...arr]` 都是浅拷贝：只复制第一层属性槽位，嵌套对象或数组仍共用同一个堆引用。改写副本里的 `items.push(...)` 会连带污染原订单，这类跨引用串扰在表单编辑与缓存回滚里最难排查；需要彻底隔离嵌套数据时，应使用内建 `structuredClone(order)`（支持日期、Map、Set 与循环引用，但遇函数或 DOM 节点会抛 `DataCloneError`）。',
      '解构 `{ id, ...rest }` 按属性名拆出字段，并把剩余自有属性收进新对象。展开赋值严格按从左到右覆盖，因此 `{ ...order, id: 43 }` 会用新编号覆盖旧值且不动原对象；若把 `id: 43` 写在展开前面，反会被 `order.id` 改回 `42`。另外解构默认值只对 `undefined` 生效，遇到 `null` 仍会保留 `null`。',
      '`||` 按布尔真假回退，会把 `0`、`""`、`false`、`NaN` 都当作缺失（而 `[]` 和 `{}` 反而为真）；`??` 只在左侧为 `null` 或 `undefined` 时才取右侧默认值。搭配可选链 `?.` 在空引用处短路返回 `undefined`，就能稳妥保留零元优惠、空备注与零重试次数。',
    ],
    syntaxNotes: [
      {
        label: '浅拷贝 vs structuredClone',
        detail: '`{ ...a }` 只隔开第一层；`structuredClone(a)` 递归复制嵌套结构，遇函数会抛 `DataCloneError`。',
      },
      {
        label: '?? 与 || 的边界',
        detail: '`0 ?? 10` 得 `0`，`0 || 10` 得 `10`；`Boolean([])` 为 `true`，空数组不可直接当假值判空。',
      },
      {
        label: '解构默认值只防 undefined',
        detail: '`const { code = "NONE" } = { code: null }` 仍得 `null`，需再配合 `??` 兜底。',
      },
    ],
    variants: [
      {
        title: '浅拷贝污染 vs 深拷贝隔离',
        scenario: '订单含嵌套商品数组时，对比展开复制与 `structuredClone` 的结果。',
        language: 'javascript',
        code: `const order = { id: 1, items: ['tea'] };
const shallow = { ...order };
const deep = structuredClone(order);
shallow.items.push('cake');
console.log('orig:', order.items.join(','));
console.log('deep:', deep.items.join(','));`,
        output: 'orig: tea,cake\ndeep: tea',
        explanation: [
          '`shallow.items` 与 `order.items` 指向同一数组，推入元素会波及原订单。',
          '`deep` 经 `structuredClone` 克隆，拥有独立数组引用。',
        ],
        takeaway: '只要要改嵌套字段，先确认复制层级。',
      },
      {
        title: '假值对照：?? vs ||',
        scenario: '一行看清常见值在布尔转换、`??` 与 `||` 下的差异。',
        language: 'javascript',
        code: `const fmt = (v) => (v === '' ? '""' : Array.isArray(v) ? '[]' : String(v));
for (const v of [0, '', false, null, undefined, []]) {
  console.log(fmt(v), Boolean(v), fmt(v ?? 'D'), fmt(v || 'D'));
}`,
        output: '0 false 0 D\n"" false "" D\nfalse false false D\nnull false D D\nundefined false D D\n[] true [] []',
        explanation: [
          '`0`、空串 `""`、`false` 只在 `||` 下回退为 `D`，在 `??` 下原样保留。',
          '空数组 `[]` 的布尔值为 `true`，不能靠 `arr || fallback` 判空。',
        ],
        takeaway: '业务数值与文本默认兜底优先用 `??`。',
      },
    ],
    commonErrors: [
      {
        title: '覆盖字段写在展开之前',
        language: 'javascript',
        wrongCode: `const order = { id: 42 };
const updated = { id: 43, ...order };
console.log(updated.id);`,
        errorOrResult: '输出 42，新编号被旧值盖掉。',
        why: '对象属性按书写顺序覆盖，后面的 `order.id` 会冲掉前面的 `43`。',
        fixCode: `const order = { id: 42 };
const updated = { ...order, id: 43 };
console.log(updated.id);`,
        fixNote: '先展开基础对象，再把要更新的字段放在末尾。',
      },
    ],
    checks: [
      {
        id: 'ts-adv-06-1',
        kind: 'predict',
        language: 'javascript',
        prompt: '下面代码输出什么？',
        code: `const a = { n: 0, meta: { tag: 'v1' } };
const b = { ...a };
b.meta.tag = 'v2';
console.log(a.meta.tag, a.n ?? 9, a.n || 9);`,
        answer: 'v2 0 9',
        explain: '浅拷贝共享 `meta` 引用故变为 `v2`；`??` 保留 `0`，`||` 把 `0` 当假值改为 `9`。',
      },
    ],
    practices: [
      {
        level: '读码预测',
        language: 'javascript',
        prompt: '不运行代码，写出 `console.log(cfg.retry, JSON.stringify(cfg.title))` 的结果。',
        starterCode: `const base = { retry: 0, title: '' };
const cfg = { retry: base.retry || 3, title: base.title ?? '默认' };
console.log(cfg.retry, JSON.stringify(cfg.title));`,
        answer: '3 ""',
        verifyCriteria: ['能解释为何 `retry` 变成 `3` 而 `title` 保留空串。'],
      },
      {
        level: '动手编写',
        language: 'javascript',
        prompt: '写函数 `cloneWithTag(order, tag)`，不修改原 `order.tags` 就追加一个新标签。',
        hint: '用 `structuredClone` 或 `{ ...order, tags: [...order.tags, tag] }`。',
        solutionCode: `const cloneWithTag = (order, tag) => ({
  ...order,
  tags: [...order.tags, tag],
});`,
        answer: '返回一个新对象并复制 `tags` 数组后再追加 `tag`，避免直接对原数组执行 `push`。',
        verifyCriteria: ['调用后原 `order.tags.length` 保持不变。'],
      },
    ],
    runnableJs: `const order = {
  id: 42,
  coupon: null,
  discount: 0,
};
const { id, ...rest } = order;
const updated = { ...order, id: 43 };
const code = rest.coupon?.code ?? 'NONE';
const fee = order.discount ?? 10;

console.log(id, updated.id);
console.log(code, fee);`,
    runnableNote: '去掉 TS 类型断言后的等价 JS，试着把最后一个 `??` 改成 `||` 观察第二行变化。',
    verifyCommand: 'node -e "const o={id:42,coupon:null,discount:0};const u={...o,id:43};console.log(o.id,u.id,o.coupon?.code??\'NONE\',o.discount??10)"',
  },
  'ts-07': {
    goal: '能按调用点判断普通函数的 `this` 绑定，区分箭头词法捕获，并用 `bind` 或箭头包裹修复回调丢失上下文。',
    deepExplanation: [
      '普通函数的 `this` 不是在定义时写死的，而是由每次调用点决定：`obj.fn()` 让 `this` 指向 `obj`；一旦把方法拆进变量 `const f = obj.fn` 或作为回调传给事件处理器、计时器，点号关系消失。在严格模式和 ESM 模块下 `this` 会变成 `undefined`，访问属性直接抛 `TypeError`；非严格模式则会静默漏到全局对象。',
      '箭头函数没有自己的 `this`，它沿词法作用域向上捕获创建那一刻外层函数的 `this`，且之后无法被 `call`、`apply`、`bind` 强行改写。因此 `makeLabel()` 里返回的箭头能牢记外层调用者；但若把对象字面量里的方法本身写成箭头，对象本身不构成作用域，它会误捕获模块顶层 `this`。',
      '显式绑定有三兄弟：`call(obj, a, b)` 逐个传参并立即执行，`apply(obj, [a, b])` 用数组传参并立即执行，`bind(obj, a)` 不立即执行而是返回一个永久绑定 `this`（并可预填前导参数）的新函数。事件或异步回调里优先写成 `() => service.format(42)`，意图直白且利于类型推导。',
    ],
    syntaxNotes: [
      {
        label: 'call / apply / bind',
        detail: '`call` 散参即调、`apply` 数组即调、`bind` 返回绑死的新函数供稍后调用。',
      },
      {
        label: '箭头函数不能改写 this',
        detail: '对箭头函数调用 `.call(other)` 无效，它始终沿用创建时的外层 `this`。',
      },
      {
        label: 'bind 只认第一次',
        detail: '已绑定的函数再调用 `.bind(other)` 不会覆盖上下文，但可继续追加预填参数。',
      },
    ],
    variants: [
      {
        title: '方法解绑丢失 this 与两种修复',
        scenario: '模拟将对象方法交给回调执行器时的表现差异。',
        language: 'javascript',
        code: `'use strict';
const svc = { prefix: 'ORD', fmt(id) { return this.prefix + '-' + id; } };
const run = (fn) => fn(7);
try {
  run(svc.fmt);
} catch (e) {
  console.log('err:', e.name);
}
console.log('arrow:', run((id) => svc.fmt(id)));
console.log('bind:', run(svc.fmt.bind(svc)));`,
        output: 'err: TypeError\narrow: ORD-7\nbind: ORD-7',
        explanation: [
          '直接传 `svc.fmt` 会丢掉调用者，`run` 里执行时 `this` 为 `undefined`。',
          '箭头包裹和 `bind` 都能保住 `svc` 上下文。',
        ],
        takeaway: '传方法给回调前，先确认里面是否读取了 `this`。',
      },
      {
        title: 'call、apply 与二次 bind',
        scenario: '比较三种显式绑定调用以及箭头函数忽略 `call` 的行为。',
        language: 'javascript',
        code: `function show(a, b) { return this.tag + ':' + (a + b); }
const bound = show.bind({ tag: 'X' });
const arrow = () => this?.tag;
console.log(show.call({ tag: 'C' }, 1, 2));
console.log(show.apply({ tag: 'A' }, [3, 4]));
console.log(bound.bind({ tag: 'Y' })(5, 6));
console.log(arrow.call({ tag: 'Z' }));`,
        output: 'C:3\nA:7\nX:11\nundefined',
        explanation: [
          '`bind` 第一次绑定的 `{ tag: "X" }` 不会被二次 `bind` 覆盖。',
          '箭头函数忽略 `.call({ tag: "Z" })`，读取的是外层空 `this`。',
        ],
        takeaway: '记住 `bind` 只认首次绑定，箭头函数不认 `call`。',
      },
    ],
    commonErrors: [
      {
        title: '对象字面量里把方法写成箭头函数',
        language: 'javascript',
        wrongCode: `const box = {
  label: 'OK',
  get: () => this?.label,
};
console.log(box.get());`,
        errorOrResult: '输出 undefined，读不到 box.label。',
        why: '对象字面量不会创建新作用域，箭头函数捕获的是外层 `this`。',
        fixCode: `const box = {
  label: 'OK',
  get() { return this.label; },
};
console.log(box.get());`,
        fixNote: '需要访问自身属性的对象方法必须使用普通函数或方法简写。',
      },
    ],
    checks: [
      {
        id: 'ts-adv-07-1',
        kind: 'choice',
        prompt: '把 `service.makeLabel()` 改成 `service.makeLabel.call(other)` 后调用返回值，输出什么？',
        options: ['ORDER-42', 'ITEM-42', 'undefined-42'],
        answer: 'ITEM-42',
        explain: '外层 `makeLabel` 以 `other` 调用，内部创建的箭头函数随即捕获 `other`。',
      },
    ],
    practices: [
      {
        level: '改错调试',
        language: 'javascript',
        prompt: '修复下方回调丢失上下文的问题（严格模式下应输出 `U` 而非抛错）。',
        starterCode: `const user = { prefix: 'U', say() { return this.prefix; } };
const invoke = (fn) => fn();
console.log(invoke(user.say));`,
        hint: '用箭头函数包裹调用，或传入 `user.say.bind(user)`。',
        solutionCode: `const user = { prefix: 'U', say() { return this.prefix; } };
const invoke = (fn) => fn();
console.log(invoke(() => user.say()));`,
        answer: '改为 `invoke(() => user.say())` 或 `invoke(user.say.bind(user))`，输出 `U`。',
        verifyCriteria: ['严格模式下不再抛 `TypeError`，输出为 `U`。'],
      },
      {
        level: '读码预测',
        language: 'javascript',
        prompt: '说出 `call` 与 `apply` 的参数形态差异，并写出输出。',
        starterCode: `function sum(a, b) { return this.base + a + b; }
console.log(sum.apply({ base: 10 }, [2, 3]));`,
        answer: '15；`call` 逐个传参，`apply` 把参数打包成数组传递。',
        verifyCriteria: ['准确区分两者传参形态。'],
      },
    ],
    runnableJs: `const service = {
  prefix: 'ORDER',
  format(id) { return this.prefix + '-' + id; },
  makeLabel() { return id => this.prefix + '-' + id; },
};
const other = { prefix: 'ITEM', format: service.format };

console.log(service.format(42));
console.log(other.format(42));
const label = service.makeLabel();
console.log(label(42));`,
    runnableNote: '该例本身就是纯 JS，试着把第 10 行改成 `service.makeLabel.call(other)` 核对。',
    verifyCommand: 'node -e "const s={p:\'ORDER\',f(i){return this.p+\'-\'+i}};const o={p:\'ITEM\',f:s.f};console.log(s.f(42),o.f(42))"',
  },
  'ts-08': {
    goal: '能区分原地修改与纯数组方法，用 `toSorted` 避免污染原顺序，并妥善处理 `find` 返回的 `undefined`。',
    deepExplanation: [
      '数组方法分两大阵营：纯方法（`filter`、`map`、`slice`、`concat`、`toSorted`、`toReversed`、`toSpliced`）总是返回新数组而不改动原顺序；原地方法（`sort`、`reverse`、`splice`、`push`、`pop`、`shift`、`unshift`）会直接改写调用者本身。在状态管理或共享参数上误调 `sort()`，会悄悄打乱上游列表顺序并制造极难复现的视图漂移。',
      '排序还有高频暗坑：无参 `sort()` / `toSorted()` 默认把元素转成字符串按 UTF-16 码点比较，所以 `[10, 2, 1].toSorted()` 会得到 `[1, 10, 2]`。排数字必须显式传入比较函数 `(a, b) => a - b`；ES2023 的 `toSorted` 在 Node 20+ 与主流浏览器均原生可用，省去了先 `[...arr]` 复制再排序的样板代码。',
      '还须记住纯方法产出的新数组仍是浅层容器：`filter` 留下的对象元素与原数组指向同一份内存，直接改 `hit.paid = false` 仍会回写原列表；更新字段应改用 `map` 配合对象展开生成新对象。此外 `find` 未命中时返回 `undefined`，下游必须用 `?.`、`??` 或判空保护；仅需判断存在性则用 `some` / `every` 更清晰。',
    ],
    syntaxNotes: [
      {
        label: '纯方法 vs 原地方法',
        detail: '`toSorted` / `filter` / `map` 返回新数组；`sort` / `splice` / `reverse` 原地修改调用者。',
      },
      {
        label: 'find 与 filter 返回类型',
        detail: '`filter` 无匹配时返回 `[]`；`find` 命中首项后立即停止，无匹配返回 `undefined`。',
      },
      {
        label: '浅容器勿直接改元素属性',
        detail: '修改某项字段时用 `map(x => x.id === id ? { ...x, paid: true } : x)` 避免串改原列表。',
      },
    ],
    variants: [
      {
        title: 'toSorted 数值排序与字典序对照',
        scenario: '生成价格升序快照并对比无参默认排序，同时保持原数组顺序完好。',
        language: 'javascript',
        code: `const prices = [10, 2, 30];
const asc = prices.toSorted((a, b) => a - b);
const lex = prices.toSorted();
console.log('orig:', prices.join(','));
console.log('asc:', asc.join(','));
console.log('lex:', lex.join(','));`,
        output: 'orig: 10,2,30\nasc: 2,10,30\nlex: 10,2,30',
        explanation: [
          '无参 `toSorted()` 按字符串排序，把 `"10"` 排在 `"2"` 前面。',
          '传入 `(a, b) => a - b` 后既得到数值升序，又保留 `prices` 原貌。',
        ],
        takeaway: '数字排序永远显式传入比较函数。',
      },
    ],
    commonErrors: [
      {
        title: '对共享数组直接调 sort() 排数字',
        language: 'javascript',
        wrongCode: `const nums = [10, 2, 1];
const sorted = nums.sort();
console.log(nums.join(','), sorted.join(','));`,
        errorOrResult: '输出 1,10,2 1,10,2：顺序错且污染原数组。',
        why: '`sort` 原地改写并返回原引用，无参默认按字典序比较。',
        fixCode: `const nums = [10, 2, 1];
const sorted = nums.toSorted((a, b) => a - b);
console.log(nums.join(','), sorted.join(','));`,
        fixNote: '改用 `toSorted((a, b) => a - b)` 保证顺序正确且不改原数组。',
      },
    ],
    checks: [
      {
        id: 'ts-adv-08-1',
        kind: 'predict',
        language: 'javascript',
        prompt: '下面输出什么？',
        code: `const list = [{ id: 1, ok: false }, { id: 2, ok: true }];
const hit = list.find(x => x.id === 9);
console.log(list.filter(x => x.id === 9).length, hit?.id ?? 'none');`,
        answer: '0 none',
        explain: '`filter` 返回空数组长度为 `0`；`find` 返回 `undefined`，经 `?.` 和 `??` 得 `none`。',
      },
      {
        id: 'ts-adv-08-2',
        kind: 'choice',
        prompt: '需要确认订单列表里“是否至少有一笔未支付”时，哪个方法语义最贴切且可短路？',
        options: ['map', 'some', 'filter'],
        answer: 'some',
        explain: '`some` 命中第一笔未支付就立刻返回 `true`，无需遍历完整个数组或分配新数组。',
      },
    ],
    practices: [
      {
        level: '动手编写',
        language: 'javascript',
        prompt: '编写 `markPaid(orders, targetId)`，返回新数组并将目标订单的 `paid` 改为 `true`，不修改原数组和原对象。',
        hint: '使用 `orders.map(o => o.id === targetId ? { ...o, paid: true } : o)`。',
        solutionCode: `const markPaid = (orders, targetId) =>
  orders.map((o) => (o.id === targetId ? { ...o, paid: true } : o));`,
        answer: '用 `map` 配合条件对象展开，只复制被改写的那一项，其余保持原引用且整体返回新数组。',
        verifyCriteria: ['原 `orders` 中目标订单的 `paid` 仍为原值。'],
      },
      {
        level: '读码预测',
        language: 'javascript',
        prompt: '判断 `[3, 12, 2].toSorted()` 的结果并说明原因。',
        answer: '`[12, 2, 3]`，因为未传比较函数时元素按字符串比较，`"12"` 小于 `"2"`。',
        verifyCriteria: ['能写出修正后的 `(a, b) => a - b`。'],
      },
    ],
    runnableJs: `const orders = [
  { id: 41, paid: false },
  { id: 42, paid: true },
  { id: 43, paid: true },
];
const paidIds = orders.filter(o => o.paid).map(o => o.id);
const hit = orders.find(o => o.id === 42);
console.log(paidIds.join(','));
console.log(hit?.id ?? '未找到');`,
    runnableNote: '试着把 `42` 改成 `99`，或追加 `toSorted` 对比原数组是否改动。',
    verifyCommand: 'node -e "console.log([10,2,1].toSorted((a,b)=>a-b).join(\',\'))"',
  },
  'ts-09': {
    goal: '能按调用栈、微任务队列、渲染帧机会与宏任务队列的顺序推演混合异步代码。',
    deepExplanation: [
      'JS 单线程靠事件循环推进异步回调：先跑完当前调用栈里的全部同步语句，然后彻底清空微任务队列（`Promise.then`、`queueMicrotask`、`MutationObserver`），随后浏览器才有机会执行一帧的布局与绘制，最后才从宏任务队列（`setTimeout`、`setInterval`、I/O）取出一个任务并重复整套节拍。',
      '两个高频误判点：`new Promise(executor)` 的执行器函数体是同步运行的，只有 `.then`、`catch`、`finally` 回调才进微任务队列；其次，微任务执行期间如果继续登记新的微任务，这些新任务会在当前轮继续排空，直到队列彻底为空才会让位给计时器或画面绘制——递归入队微任务会把页面彻底卡死。',
      '`setTimeout(fn, 0)` 并非立即执行，它只是投递一个宏任务并受最小延迟限制（浏览器嵌套计时器还有 4ms 钳位）。而 `await expr` 本质上是语法糖：`expr` 本身同步求值，函数在 `await` 处暂停，其后半段语句被包成相当于 `Promise.resolve(expr).then(...)` 的微任务，等同步调用栈清空后恢复。',
    ],
    syntaxNotes: [
      {
        label: 'Promise 执行器是同步的',
        detail: '`new Promise(r => { log(); r(); })` 中的 `log()` 立即在调用栈运行，不进队列。',
      },
      {
        label: '微任务排空后才渲染',
        detail: '连续 `Promise.then` 会抢在帧绘制和 `setTimeout` 之前全部执行完毕，慎防饥饿卡顿。',
      },
      {
        label: 'await 后半段进微任务',
        detail: '`await` 左侧同步结束，其后的代码挂入微任务等待当前调用栈清空后继续。',
      },
    ],
    variants: [
      {
        title: '含 Promise 执行器与嵌套微任务',
        scenario: '验证同步执行器、链式微任务和 `setTimeout` 的真实先后顺序。',
        language: 'javascript',
        code: `setTimeout(() => console.log('macro'), 0);
new Promise((resolve) => {
  console.log('executor');
  resolve();
}).then(() => {
  console.log('micro-1');
  queueMicrotask(() => console.log('micro-2'));
});
console.log('sync-end');`,
        output: 'executor\nsync-end\nmicro-1\nmicro-2\nmacro',
        explanation: [
          '`executor` 与 `sync-end` 都在首轮同步栈完成。',
          '`micro-1` 里新入队的 `micro-2` 仍在同一轮微任务阶段跑光，最后才轮到 `macro`。',
        ],
        takeaway: '微任务队列不清空，宏任务与绘制就不会开始。',
      },
    ],
    commonErrors: [
      {
        title: '误以为 Promise 构造函数体异步执行',
        language: 'javascript',
        wrongCode: `const p = new Promise((r) => { console.log('in'); r(); });
console.log('out');
p.then(() => console.log('then'));`,
        errorOrResult: '实际输出 in -> out -> then，并非 out -> in -> then。',
        why: '执行器在创建 Promise 时立即同步运行，仅回调进入微任务。',
        fixCode: `console.log('out');
Promise.resolve().then(() => {
  console.log('in');
  console.log('then');
});`,
        fixNote: '确实想推迟到同步代码之后，应把逻辑放进 `.then` 或 `queueMicrotask`。',
      },
    ],
    checks: [
      {
        id: 'ts-adv-09-1',
        kind: 'predict',
        language: 'javascript',
        prompt: '按顺序写出三行输出。',
        code: `async function run() {
  console.log('A');
  await null;
  console.log('B');
}
run();
console.log('C');`,
        answer: 'A\nC\nB',
        explain: '`await` 前的 `A` 同步执行；遇到 `await` 暂停并把 `B` 排入微任务，先打印 `C` 再打印 `B`。',
      },
    ],
    practices: [
      {
        level: '读码预测',
        language: 'javascript',
        prompt: '写出四行输出，并标出每行所属阶段（同步/微任务/宏任务）。',
        starterCode: `console.log(1);
setTimeout(() => console.log(2), 0);
queueMicrotask(() => console.log(3));
console.log(4);`,
        answer: '1（同步）、4（同步）、3（微任务）、2（宏任务）。',
        verifyCriteria: ['正确标出 `queueMicrotask` 早于 `setTimeout`。'],
      },
      {
        level: '改错调试',
        language: 'javascript',
        prompt: '下面代码想先打印 `done` 再打印 `ready`，实际却总是先打出 `ready`，请改写并解释原因。',
        starterCode: `setTimeout(() => console.log('done'), 0);
Promise.resolve().then(() => console.log('ready'));`,
        hint: '微任务始终先于宏任务，需让两条日志处在同一优先级队列或推迟 `ready`。',
        solutionCode: `setTimeout(() => console.log('done'), 0);
setTimeout(() => console.log('ready'), 0);`,
        answer: '`Promise.then` 是微任务，`setTimeout` 是宏任务，调换注册顺序没用；把两者都放到 `setTimeout` 按先后注册即可稳定先 `done` 再 `ready`。',
        verifyCriteria: ['能解释为何仅互换两行位置无法改变输出顺序。'],
      },
    ],
    runnableJs: `console.log('1-sync');
setTimeout(() => console.log('4-macro'), 0);
Promise.resolve().then(() => console.log('3-micro'));
console.log('2-sync');`,
    runnableNote: '试着在 `3-micro` 回调里再追加一次 `queueMicrotask`，观察它是否依然先于 `4-macro`。',
    verifyCommand: 'node -e "console.log(\'1-sync\');setTimeout(()=>console.log(\'4-macro\'),0);Promise.resolve().then(()=>console.log(\'3-micro\'));console.log(\'2-sync\')"',
  },
  'ts-10': {
    goal: '能区分网络错误与 HTTP 错误码，加上超时与正文解析保护，并按容错要求选择 `Promise.all` 或 `Promise.allSettled`。',
    deepExplanation: [
      '`fetch()` 只在断网、DNS 失败、跨域被拒或请求被中止时 reject；只要服务器返回了合法 HTTP 响应，哪怕状态码是 `404` 或 `500`，`fetch` 仍会 resolve 并交出 `Response`。所以必须主动检查 `res.ok`（状态码 200–299），失败时抛出携带状态码的错误，调用方才能统一分流处理。',
      '即便 `res.ok` 为真，网关维护页仍可能以 `200` 返回 HTML，使 `res.json()` 抛 `SyntaxError`。此外裸 `fetch` 默认没有超时上限，慢接口会长期挂起；传入 `signal: AbortSignal.timeout(3000)` 可在到期后自动中止并抛出 `TimeoutError`（需要随切页手动取消时则用 `AbortController`）。',
      '拉取多个无关订单时，切勿在 `for` 循环中串行 `await` 叠加总耗时。并发发起后按容错需求选型：`Promise.all` 遇任一失败立刻 reject，适合强一致事务；`Promise.allSettled` 等待全部落定并逐项标记 `fulfilled` 或 `rejected`，适合允许局部降级的批量核对与看板汇总。',
    ],
    syntaxNotes: [
      {
        label: 'AbortSignal.timeout(ms)',
        detail: 'Node 与现代浏览器内建超时信号，到期自动取消请求并以 `TimeoutError` reject。',
      },
      {
        label: 'all vs allSettled',
        detail: '`all` 任一失败即短路；`allSettled` 始终 resolve 并收集全部成功值与失败原因。',
      },
      {
        label: '解析后仍需边界校验',
        detail: '`res.json()` 的返回类型应视作 `unknown`，使用前须校验必填字段与类型。',
      },
    ],
    variants: [
      {
        title: '离线模拟 200 JSON、200 HTML 与 404',
        scenario: '用标准 `Response` 构造三类返回，在 `node` 中直接检验 `res.ok` 与 JSON 解析边界。',
        language: 'javascript',
        code: `async function parseResp(res) {
  if (!res.ok) throw new Error('HTTP ' + res.status);
  return res.json();
}
const cases = [
  new Response('{"id":42}', { status: 200 }),
  new Response('<h1>err</h1>', { status: 200 }),
  new Response('', { status: 404 }),
];
for (const res of cases) {
  try {
    console.log('ok:', (await parseResp(res)).id);
  } catch (e) {
    console.log('fail:', e.name, e.name === 'SyntaxError' ? 'bad-json' : e.message);
  }
}`,
        output: 'ok: 42\nfail: SyntaxError bad-json\nfail: Error HTTP 404',
        explanation: [
          '第二项虽然 `res.ok` 为真，但正文是 HTML，在 `res.json()` 处抛 `SyntaxError`。',
          '第三项因主动检查 `res.ok`，抛出可识别的 `HTTP 404`。',
        ],
        takeaway: '状态检查和解析校验缺一不可，且返回后还须验证业务字段。',
      },
      {
        title: 'Promise.all vs Promise.allSettled',
        scenario: '批量拉取三笔订单，其中一笔 404 失败。',
        language: 'javascript',
        code: `const tasks = [
  Promise.resolve({ id: 1 }),
  Promise.reject(new Error('HTTP 404')),
  Promise.resolve({ id: 3 }),
];
Promise.all(tasks).catch((e) => console.log('all:', e.message));
const res = await Promise.allSettled(tasks);
console.log('settled:', res.map((r) => r.status).join(','));`,
        output: 'all: HTTP 404\nsettled: fulfilled,rejected,fulfilled',
        explanation: [
          '`all` 遇到 404 立刻中止等待；`allSettled` 完整保留第 1、3 笔成功结果和第 2 笔原因。',
        ],
        takeaway: '部分失败可降级时优先使用 `Promise.allSettled`。',
      },
    ],
    commonErrors: [
      {
        title: '跳过 res.ok 检查且在循环里串行 await',
        language: 'javascript',
        wrongCode: `async function fetchMany(ids) {
  const out = [];
  for (const id of ids) {
    const res = await fetch(\`/orders/\${id}\`);
    out.push(await res.json());
  }
  return out;
}`,
        errorOrResult: '404 直接掉进 JSON 解析报错，且总耗时等于所有请求时长之和。',
        why: '`fetch` 不因 404/500 reject，串行 `await` 又阻塞了下一笔请求发出。',
        fixCode: `async function fetchMany(ids) {
  const reqs = ids.map(async (id) => {
    const res = await fetch(\`/orders/\${id}\`, { signal: AbortSignal.timeout(3000) });
    if (!res.ok) throw new Error(\`HTTP \${res.status}\`);
    return res.json();
  });
  return Promise.allSettled(reqs);
}`,
        fixNote: '并发发起请求，加超时信号与 `res.ok` 检查，再用 `allSettled` 独立统计成败。',
      },
    ],
    checks: [
      {
        id: 'ts-adv-10-1',
        kind: 'choice',
        prompt: '服务端返回状态码 `200`，但正文是一页 HTML，哪一步会抛出异常？',
        options: ['fetch() 调用本身', 'if (!res.ok) 检查', 'res.json() 解析'],
        answer: 'res.json() 解析',
        explain: '200 让 `res.ok` 为真，错误只会在把 HTML 当 JSON 解析时以 `SyntaxError` 抛出。',
      },
    ],
    practices: [
      {
        level: '动手编写',
        language: 'javascript',
        prompt: '用 `Promise.allSettled` 实现 `splitResults(promises)`，返回 `{ ok, failed }` 两个数组。',
        hint: '按 `item.status === "fulfilled"` 分流取 `value` 或 `reason`。',
        solutionCode: `async function splitResults(promises) {
  const settled = await Promise.allSettled(promises);
  return {
    ok: settled.filter((r) => r.status === 'fulfilled').map((r) => r.value),
    failed: settled.filter((r) => r.status === 'rejected').map((r) => r.reason),
  };
}`,
        answer: '返回 `{ ok, failed }`，确保单笔失败不影响收集其余成功结果。',
        verifyCriteria: ['混合 resolve 与 reject 输入时，两个数组长度之和等于输入总数。'],
      },
      {
        level: '读码预测',
        language: 'javascript',
        prompt: '为什么 `try { const r = await fetch("/404"); } catch {}` 不会走进 `catch`？',
        answer: '因为收到 HTTP 404 响应说明网络通信已完成，`fetch` 会正常 resolve 且 `r.ok` 为 `false`。',
        verifyCriteria: ['能明确写出 `if (!r.ok) throw new Error(...)`。'],
      },
    ],
    verifyCommand: '将变体保存为 `fetch-check.mjs`（顶层 `await` 需 `.mjs`）后执行 `node fetch-check.mjs` 核对输出。',
  },
};

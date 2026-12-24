import type { TopicEnrichment } from '../enrich';
import type { ModuleProjectLab } from '../types';

const STRIP_NOTE = '试跑台执行去掉类型标注后的等价 JS；类型检查请在本地运行 `npx tsc --noEmit` 或对照下方报错。';

export const tsMod3Lab: ModuleProjectLab = {
  title: '模块三小项目 · 订单 JSON 解析与严格校验脚本',
  scenario: '在独立目录新建 `order-lab.ts` 与 `tsconfig.json`，把外部 JSON 字符串解析为受类型保护的 `OrderResult`，再格式化输出并验证严格配置。',
  steps: [
    '写 `tsconfig.json`，打开 `strict`、`noUncheckedIndexedAccess`、`noEmit` 与 `erasableSyntaxOnly`，确保不生成多余 `.js` 产物。',
    '定义 `Order`、`OrderResult`（区分 `ok`、`not_found`、`error`）以及 `OrderSummary = Pick<Order, "id" | "status">`，禁止用 `as Order` 跳过检查。',
    '实现 `parseOrderResult(raw: string): OrderResult`：先 `JSON.parse` 接成 `unknown`，再逐项检查对象非空、字段存在与基础类型，数组首项用 `orders[0]` 判空读取。',
    '用 `switch (res.status)` 格式化提示并在 `default` 分支调用 `assertNever(res)`；补三条样本测试（合法订单、缺字段脏数据、`not_found`）。',
  ],
  verify: '运行 `npx tsc --noEmit && node order-lab.ts`：零类型报错，合法订单打印 `#42 paid=true`，缺字段样本进入 `error` 分支；临时删掉一个 `case` 后重新 `tsc` 应报 `TS2345`。',
};

export const tsMod3Enrich: Readonly<Record<string, TopicEnrichment>> = {
  'ts-11': {
    goal: '能分清编译期类型擦除与运行时边界校验，会用 `unknown` + 类型守卫安全接收 JSON。',
    deepExplanation: [
      'TypeScript 最大的误区是把 `interface` 当成运行时防火墙。编译器执行**类型擦除**：`interface`、类型别名、`: Order` 和 `as Order` 在输出 JS 或被 Node 直跑前会全部消失，运行时只剩普通对象。',
      '因此外部边界（接口 JSON、表单、本地存储）必须先接成 `unknown`，集中校验一次。用 `typeof`、判空、`in` 和 `Number.isFinite` 逐项确认后，内部函数就能放心依赖编译期类型，不必处处重复防空。',
      '自定义守卫 `value is Order` 是你向编译器签下的承诺：函数返回 `true` 时，调用方分支里的类型会被收窄为 `Order`。若漏判 `null` 或没校验 `status` 取值，编译器仍会信任它，错误就会拖到线上才暴露。',
    ],
    syntaxNotes: [
      { label: '类型擦除', detail: '`tsc` 只保留运行时 JS 语法；`interface Order` 不会生成校验代码。' },
      { label: 'in 与判空顺序', detail: '`typeof v === "object"` 对 `null` 也返回 `true`，必须先排除 `v !== null` 再用 `"id" in v`。' },
      { label: 'value is Order', detail: '类型谓词告诉编译器：返回 `true` 的分支可按 `Order` 访问字段。' },
    ],
    runnableJs: `function isOrder(value) {
  return typeof value === 'object' && value !== null
    && 'id' in value && typeof value.id === 'number'
    && 'status' in value && typeof value.status === 'string';
}
const raw = JSON.parse('{"id": "oops"}');
console.log(isOrder(raw));
console.log(isOrder({ id: 42, status: 'paid' }));`,
    runnableNote: STRIP_NOTE,
    variants: [
      {
        title: '过滤订单列表并排除 NaN 与非法状态',
        scenario: '接口返回的数组里可能混入字段为 `null` 或状态值非法的记录。',
        code: `interface Order { id: number; status: 'paid' | 'pending' }
function isOrder(v: unknown): v is Order {
  return typeof v === 'object' && v !== null
    && 'id' in v && typeof v.id === 'number' && Number.isFinite(v.id)
    && 'status' in v && (v.status === 'paid' || v.status === 'pending');
}
const list: unknown = JSON.parse('[{"id":1,"status":"paid"},{"id":null,"status":"paid"}]');
const valid = Array.isArray(list) ? list.filter(isOrder) : [];
console.log(valid.length, valid[0]?.id);`,
        output: '1 1',
        runnableJs: `function isOrder(v) {
  return typeof v === 'object' && v !== null
    && 'id' in v && typeof v.id === 'number' && Number.isFinite(v.id)
    && 'status' in v && (v.status === 'paid' || v.status === 'pending');
}
const list = JSON.parse('[{"id":1,"status":"paid"},{"id":null,"status":"paid"}]');
const valid = Array.isArray(list) ? list.filter(isOrder) : [];
console.log(valid.length, valid[0]?.id);`,
        runnableNote: STRIP_NOTE,
        explanation: [
          '`Array.isArray(list)` 先确认顶层是数组，`list.filter(isOrder)` 利用类型谓词自动把 `valid` 推断为 `Order[]`。',
          '`Number.isFinite` 可额外拦住 `NaN` 和 `Infinity`，字面量并集检查保证 `status` 只有两种合法值。',
        ],
        takeaway: '边界校验同时核对字段存在、基础类型与业务取值范围。',
      },
    ],
    commonErrors: [
      {
        title: '忘记排除 null 就使用 in 操作符',
        wrongCode: `function readId(v: unknown) {
  return typeof v === 'object' && 'id' in v ? v.id : null;
}`,
        language: 'typescript',
        errorOrResult: `TS18047: 'v' is possibly 'null'.`,
        why: '在 JS 中 `typeof null === "object"`，因此仅凭 `typeof` 不能证明 `v` 不是 `null`。',
        fixCode: `function readId(v: unknown) {
  return typeof v === 'object' && v !== null && 'id' in v ? v.id : null;
}`,
        fixNote: '补上 `v !== null`；若直接写 `raw.id` 不做收窄，还会触发 `TS18046: "raw" is of type "unknown"`。',
      },
    ],
    checks: [
      {
        id: 'ts-adv-11-1',
        kind: 'choice',
        prompt: '把 `JSON.parse(text) as Order` 写进业务代码后，运行期会怎样？',
        options: ['自动生成字段检查', '只消除编译报错，运行时字段照样可能缺失', '缺少字段时抛出 TypeError', 'TS 会把缺失字段补成默认值'],
        answer: '只消除编译报错，运行时字段照样可能缺失',
        explain: '`as Order` 仅在编译期生效，类型擦除后不会留下任何校验逻辑。',
      },
      {
        id: 'ts-adv-11-2',
        kind: 'predict',
        prompt: '执行 `isOrder({ id: 42 })` 会输出什么？',
        answer: 'false',
        explain: '对象缺少 `status` 字符串字段，守卫里的 `"status" in value` 返回 `false`。',
      },
    ],
    practices: [
      {
        level: '读码预测',
        prompt: '若把 `raw` 改成 `JSON.parse(\'{"id":NaN}\')`，只写 `typeof v.id === "number"` 的守卫会通过吗？',
        answer: '标准 JSON 不允许 `NaN`（`JSON.parse` 会抛语法错）；但若是内存对象 `{ id: NaN, status: "paid" }`，`typeof NaN === "number"` 为 `true`，须加 `Number.isFinite(v.id)` 拦截。',
      },
      {
        level: '动手编写',
        prompt: '给 `isOrder` 增加 `paid: boolean` 字段检查，并让 `{ id: 1, status: "paid" }` 返回 `false`。',
        hint: '参照 `status` 的写法追加 `"paid" in value && typeof value.paid === "boolean"`。',
        answer: '校验通过的订单必须同时拥有数字 `id`、字符串 `status` 和布尔 `paid`。',
        verifyCriteria: ['`isOrder({ id: 1, status: "paid" })` 返回 `false`', '`isOrder({ id: 1, status: "paid", paid: true })` 返回 `true`', '`tsc --noEmit --strict` 零报错'],
      },
    ],
    verifyCommand: 'npx tsc --noEmit --strict order-guard.ts && node order-guard.ts',
  },

  'ts-12': {
    goal: '理解结构化类型兼容规则，分清“变量传入”和“直接传对象字面量”时的检查差异。',
    deepExplanation: [
      'TypeScript 采用**结构化类型**（看“长得像不像”，而非接口名字）。只要两个类型具备兼容的属性名与值类型，即使接口名完全不同也可以相互赋值；多余的字段在通过变量传递时不会阻碍兼容。',
      '但当你把一个**新建对象字面量**直接传给函数或赋值给目标类型时，编译器会额外开启**多余属性检查**（excess property check）。这样做的目的很现实：把拼错的可选属性名或没人读取的废字段当场揪出来。',
      '读代码时记住两条边界：其一，结构兼容只保证“至少有这些字段”，函数体内仍只能访问声明的 `item.id`；其二，遇到 `TS2353` 先排查是不是属性名拼错，确认是复用宽对象再经变量中转或扩展接口。',
    ],
    syntaxNotes: [
      { label: '结构化兼容', detail: '`{ id: number; status: string }` 含 `HasId` 所需的全部字段，故可赋给 `HasId`。' },
      { label: '多余属性检查', detail: '仅针对“新建对象字面量”直接赋值或传参，用来拦截拼写错误。' },
      { label: '最小接口原则', detail: '函数参数只声明用到的 `{ id: number }`，复用面比绑死整张 `Order` 更广。' },
    ],
    runnableJs: `function printId(item) {
  console.log('#' + item.id);
}

const order = { id: 42, status: 'paid' };
printId(order);
printId({ id: 43 });`,
    runnableNote: STRIP_NOTE,
    variants: [
      {
        title: '不同名接口只要结构相同就能互传',
        scenario: '订单模块与回执模块各自声明了接口，字段完全一致。',
        code: `interface Order { id: number; status: string }
interface Receipt { id: number; status: string }
const order: Order = { id: 42, status: 'paid' };
const receipt: Receipt = order;
const pickId = (x: { id: number }) => '#' + x.id;
console.log(receipt.status, pickId(receipt));`,
        output: 'paid #42',
        runnableJs: `const order = { id: 42, status: 'paid' };
const receipt = order;
const pickId = (x) => '#' + x.id;
console.log(receipt.status, pickId(receipt));`,
        runnableNote: STRIP_NOTE,
        explanation: [
          '`Order` 与 `Receipt` 名字不同，但字段结构完全一致，因此可以直接赋值。',
          '`pickId` 只要求 `{ id: number }`，所以 `Receipt` 变量也能安全传入。',
        ],
        takeaway: '需要防止同结构 ID 混用（如订单号 vs 用户号）时，光靠两个不同名 `interface` 拦不住。',
      },
    ],
    commonErrors: [
      {
        title: '直接传带多余字段的对象字面量',
        wrongCode: `interface HasId { id: number }
function printId(item: HasId) { console.log(item.id); }
printId({ id: 43, status: 'paid' });`,
        language: 'typescript',
        errorOrResult: `TS2353: Object literal may only specify known properties, and 'status' does not exist in type 'HasId'.`,
        why: '新建字面量直接传参会触发多余属性检查，编译器担心 `status` 是拼错或无用的字段。',
        fixCode: `interface HasId { id: number }
function printId(item: HasId) { console.log(item.id); }
const order = { id: 43, status: 'paid' };
printId(order);`,
        fixNote: '先确认 `status` 并非拼写错误，再按已有变量传递或把所需字段补进参数接口。',
      },
    ],
    checks: [
      {
        id: 'ts-adv-12-1',
        kind: 'choice',
        prompt: '定义 `interface OrderId { id: number }` 和 `interface UserId { id: number }` 后，`const u: UserId = orderId` 会怎样？',
        options: ['编译报错，接口名不同', '编译通过，结构完全相同', '运行时抛错', '仅在 strict 模式下报错'],
        answer: '编译通过，结构完全相同',
        explain: 'TS 按字段结构判断兼容，不看两个 `interface` 的名称。',
      },
      {
        id: 'ts-adv-12-2',
        kind: 'choice',
        prompt: '为什么 `printId(order)` 通过而 `printId({ id: 43, status: "paid" })` 报错？',
        options: ['字面量会触发多余属性检查', '变量自动丢弃多余字段', '字面量不能用单引号', '函数只能收变量'],
        answer: '字面量会触发多余属性检查',
        explain: '运行时字段都不会被丢弃；报错只因字面量直传开启了多余属性检查。',
      },
    ],
    practices: [
      {
        level: '改错调试',
        prompt: '调用 `printId({ id: 10, idNum: 10 })` 报 `TS2353`，应怎么处理？',
        answer: '先删除拼写多余的 `idNum`，保留 `{ id: 10 }`；不要盲目套变量绕过检查，否则会把真实拼写错误藏起来。',
      },
      {
        level: '动手编写',
        prompt: '写一个 `formatSummary(item: { id: number; status: string })` 函数，分别传入带 `note` 的变量与精确字面量。',
        answer: '函数只依赖 `id` 与 `status`，变量带 `note` 仍能复用，字面量则精确提供两个字段。',
        verifyCriteria: ['`const full = { id: 1, status: "paid", note: "vip" }` 传入通过', '字面量 `{ id: 1, status: "paid" }` 传入通过', '`tsc --noEmit --strict` 零报错'],
      },
    ],
    verifyCommand: 'npx tsc --noEmit --strict structural.ts && node structural.ts',
  },

  'ts-13': {
    goal: '养成在未知输入处用 `unknown` 替代 `any` 的习惯，并会用 `never` 验证分支穷尽。',
    deepExplanation: [
      '`any` 和 `unknown` 都接收任意值，但方向相反：`any` 直接关闭类型检查，读写任意属性和调用任意方法都能编译通过，并顺着返回值传染到整条调用链；`unknown` 是安全容器，**未经收窄禁止运算或访问属性**，把校验责任牢牢钉在数据入口处。',
      '收窄 `unknown` 依赖真正会执行的 JS 表达式：`typeof` 区分原始类型，`Array.isArray` 识别数组，`instanceof Error` 安全读取 `catch (e)` 里的错误消息。这些判断既为编译器提供分支推断依据，也在运行时拦截脏输入。',
      '`never` 表示“逻辑上不可能存在的值”。把 `switch` 的 `default` 分支交给参数类型为 `never` 的 `assertNever` 后，将来联合类型一旦新增状态却忘了补 `case`，编译器会立刻报 `TS2345` 并指出漏掉的字面量，防止遗漏悄悄溜进线上。',
    ],
    syntaxNotes: [
      { label: 'unknown vs any', detail: '`unknown` 必须先收窄再使用；`any` 会跳过所有检查并扩散到下游。' },
      { label: 'typeof 精确区分', detail: '`typeof value === "number"` 不会把 `0` 或 `NaN` 误判成空值。' },
      { label: 'never 穷尽检查', detail: '当所有联合分支都被处理后，剩余变量类型自动收缩为 `never`。' },
    ],
    runnableJs: `function nextId(value) {
  if (typeof value === 'number') return value + 1;
  return '编号无效';
}

console.log(nextId(42));
console.log(nextId('42'));`,
    runnableNote: STRIP_NOTE,
    variants: [
      {
        title: '用 assertNever 锁住全部订单状态',
        scenario: '状态枚举未来可能新增取值，希望漏改 `switch` 时编译立刻报警。',
        code: `type Status = 'draft' | 'paid' | 'refunded';
function assertNever(x: never): never {
  throw new Error('未处理状态: ' + String(x));
}
function label(s: Status): string {
  switch (s) {
    case 'draft': return '待支付';
    case 'paid': return '已支付';
    case 'refunded': return '已退款';
    default: return assertNever(s);
  }
}
console.log(label('paid'), label('refunded'));`,
        output: '已支付 已退款',
        runnableJs: `function assertNever(x) {
  throw new Error('未处理状态: ' + String(x));
}
function label(s) {
  switch (s) {
    case 'draft': return '待支付';
    case 'paid': return '已支付';
    case 'refunded': return '已退款';
    default: return assertNever(s);
  }
}
console.log(label('paid'), label('refunded'));`,
        runnableNote: STRIP_NOTE,
        explanation: [
          '三个 `case` 处理完毕后，`default` 里的 `s` 被收窄为 `never`，满足 `assertNever` 参数要求。',
          '若运行时仍收到越界脏值，抛出异常也能避免返回 `undefined`。',
        ],
        takeaway: '穷尽检查同时守住编译期漏写分支与运行时非法输入。',
      },
    ],
    commonErrors: [
      {
        title: '新增状态后忘记补 switch 分支',
        wrongCode: `type Status = 'draft' | 'paid' | 'refunded';
function assertNever(x: never): never { throw new Error(String(x)); }
function label(s: Status): string {
  switch (s) {
    case 'draft': return '待支付';
    case 'paid': return '已支付';
    default: return assertNever(s);
  }
}`,
        language: 'typescript',
        errorOrResult: `TS2345: Argument of type '"refunded"' is not assignable to parameter of type 'never'.`,
        why: '漏掉了 `"refunded"` 分支，到达 `default` 时 `s` 的类型不是 `never` 而是 `"refunded"`。',
        fixCode: `type Status = 'draft' | 'paid' | 'refunded';
function assertNever(x: never): never { throw new Error(String(x)); }
function label(s: Status): string {
  switch (s) {
    case 'draft': return '待支付';
    case 'paid': return '已支付';
    case 'refunded': return '已退款';
    default: return assertNever(s);
  }
}`,
        fixNote: '补全 `case "refunded"`；编辑器报错信息会直接列出漏掉的字面量值。',
      },
    ],
    checks: [
      {
        id: 'ts-adv-13-1',
        kind: 'predict',
        prompt: '先后调用 `nextId(0)` 和 `nextId(null)` 会输出什么？',
        answer: '1\n编号无效',
        explain: '`0` 的 `typeof` 是 `"number"` 会执行 `0 + 1`；`null` 的 `typeof` 是 `"object"` 会进入无效分支。',
      },
      {
        id: 'ts-adv-13-2',
        kind: 'choice',
        prompt: '`catch (err)` 在 `strict` 模式下默认把 `err` 推断为什么？',
        options: ['Error', 'unknown', 'string', 'never'],
        answer: 'unknown',
        explain: 'JS 允许抛出任意值，默认成 `unknown` 迫使先写 `err instanceof Error` 再读 `err.message`。',
      },
    ],
    practices: [
      {
        level: '改错调试',
        prompt: '把 `function readMsg(e: any) { return e.message; }` 改成安全收窄版本。',
        answer: '参数改为 `e: unknown`，用 `return e instanceof Error ? e.message : String(e)` 兜底非 `Error` 异常值。',
      },
      {
        level: '动手编写',
        prompt: '给 `Status` 加上 `"cancelled"` 并用 `assertNever` 验证所有 `switch` 都被编译器提醒补齐。',
        answer: '加上 `"cancelled"` 后先跑 `tsc` 确认报 `TS2345`，补上 `case "cancelled": return "已取消"` 后恢复零报错。',
        verifyCriteria: ['删分支时触发 `TS2345`', '补分支后 `tsc --noEmit --strict` 零报错'],
      },
    ],
    verifyCommand: 'npx tsc --noEmit --strict unknown-never.ts && node unknown-never.ts',
  },

  'ts-14': {
    goal: '会用可辨识联合消除“不可能存在的状态组合”，并在判断分支内安全读取专属字段。',
    deepExplanation: [
      '传统写法常把所有字段塞进一个接口：`{ loading: boolean; error?: string; data?: Order }`。这种“可选字段大杂烩”允许 `loading: true` 同时又有 `error` 和 `data`，每个读取点都要猜字段到底有没有。',
      '**可辨识联合**（discriminated union）用同一个字面量标签字段（如 `status`、`ok` 或 `kind`）拆成多个独立分支。成功分支一定有 `paid`，失败分支一定有 `message`，**非法状态在类型层根本无法写出来**。',
      '在 `switch` 或 `if` 中比较标签字段后，控制流分析会自动收窄联合类型；读错分支字段会立即报 `TS2339`。标签字段必须是字符串/数字/布尔等字面量类型，若写成宽泛的 `string` 就无法收窄。',
    ],
    syntaxNotes: [
      { label: '判别标签', detail: '所有成员共享同名字段且取不同字面量（如 `"ok"`、`"not_found"`、`"error"`）。' },
      { label: '控制流收窄', detail: '通过 `switch (r.status)` 或 `if (!r.ok)` 后，各分支只能访问该成员声明的字段。' },
      { label: '提前返回', detail: '`if (!r.ok) return ...` 之后，函数剩余代码自动收窄为成功分支。' },
    ],
    runnableJs: `function formatResult(r) {
  switch (r.status) {
    case 'ok':        return \`#\${r.id} paid=\${r.paid}\`;
    case 'not_found': return \`#\${r.id} 不存在\`;
    case 'error':     return \`失败：\${r.message}\`;
  }
}
console.log(formatResult({ status: 'ok', id: 42, paid: true }));
console.log(formatResult({ status: 'not_found', id: 99 }));`,
    runnableNote: STRIP_NOTE,
    variants: [
      {
        title: '用布尔标签 ok 封装泛型接口响应',
        scenario: '接口成功带业务数据 `T`，失败带错误码与提示文案。',
        code: `type Reply<T> =
  | { ok: true; data: T }
  | { ok: false; code: number; msg: string };

function showTotal(r: Reply<{ total: number }>): string {
  if (!r.ok) return \`错误 \${r.code}：\${r.msg}\`;
  return \`合计 \${r.data.total}\`;
}
console.log(showTotal({ ok: true, data: { total: 120 } }));
console.log(showTotal({ ok: false, code: 404, msg: '无记录' }));`,
        output: '合计 120\n错误 404：无记录',
        runnableJs: `function showTotal(r) {
  if (!r.ok) return \`错误 \${r.code}：\${r.msg}\`;
  return \`合计 \${r.data.total}\`;
}
console.log(showTotal({ ok: true, data: { total: 120 } }));
console.log(showTotal({ ok: false, code: 404, msg: '无记录' }));`,
        runnableNote: STRIP_NOTE,
        explanation: [
          '`if (!r.ok)` 提前返回失败文案，下一行不用再写 `r.data?.total` 或非空断言。',
          '泛型 `Reply<T>` 可复用在任意接口返回体上，避免每张表重复写一遍状态组合。',
        ],
        takeaway: '能用联合区分互斥状态，就不要堆一堆 `?` 可选字段。',
      },
    ],
    commonErrors: [
      {
        title: '在未找到分支里读取成功专属字段 paid',
        wrongCode: `type OrderResult =
  | { status: 'ok'; id: number; paid: boolean }
  | { status: 'not_found'; id: number };
function check(r: OrderResult) {
  if (r.status === 'not_found') return r.paid;
  return r.paid;
}`,
        language: 'typescript',
        errorOrResult: `TS2339: Property 'paid' does not exist on type '{ status: "not_found"; id: number; }'.`,
        why: '进入 `not_found` 分支后，`r` 只剩 `status` 和 `id`，编译器阻止读取不存在的 `paid`。',
        fixCode: `type OrderResult =
  | { status: 'ok'; id: number; paid: boolean }
  | { status: 'not_found'; id: number };
function check(r: OrderResult) {
  if (r.status === 'not_found') return false;
  return r.paid;
}`,
        fixNote: '先处理 `not_found` 并提前返回默认值，剩余分支里 `r.paid` 必然存在。',
      },
    ],
    checks: [
      {
        id: 'ts-adv-14-1',
        kind: 'choice',
        prompt: '相比 `{ ok: boolean; data?: Order; msg?: string }`，可辨识联合最大的优势是什么？',
        options: ['运行时体积更小', '编译期禁止同时缺失或并存冲突字段', '不需要写 switch', '自动验证 JSON'],
        answer: '编译期禁止同时缺失或并存冲突字段',
        explain: '它把“成功却无数据、失败却带数据”这类不可能状态挡在编译期之外。',
      },
      {
        id: 'ts-adv-14-2',
        kind: 'choice',
        prompt: '如果把 `status` 声明成普通 `string` 而不是字面量，还能正常收窄吗？',
        options: ['可以，TS 会读引号值', '不能，普通 string 无法当判别标签', '只有 if 可以', '只有 switch 可以'],
        answer: '不能，普通 string 无法当判别标签',
        explain: '判别字段必须是互不重叠的字面量类型，否则各成员无法区分。',
      },
    ],
    practices: [
      {
        level: '读码预测',
        prompt: '调用 `formatResult({ status: "error", message: "超时" })` 会输出什么？',
        answer: '输出 `失败：超时`。进入 `error` 分支后只能读 `r.message`，没有 `r.id`。',
      },
      {
        level: '动手编写',
        prompt: '给 `OrderResult` 加上 `{ status: "loading" }` 分支并更新 `formatResult` 返回 `"查询中..."`。',
        answer: '新增分支只含标签字段，不需虚设假 `id` 或 `paid`；更新 `switch` 后即可编译通过。',
        verifyCriteria: ['`loading` 分支不带多余可选字段', '调用 `formatResult({ status: "loading" })` 输出 `"查询中..."`'],
      },
    ],
    verifyCommand: 'npx tsc --noEmit --strict union-result.ts && node union-result.ts',
  },

  'ts-15': {
    goal: '能从单一权威接口派生列表与补丁类型，并看懂 `Pick`/`Omit`/`Partial`/`Record` 和泛型约束。',
    deepExplanation: [
      '业务模型最怕重复手写：`Order`、`OrderSummary`、`OrderPatch` 各写一遍，一旦加减字段就会失同步。工具类型把它们**派生自同一份权威定义**，源接口修改时所有投影类型自动跟随。',
      '`Pick<T, K>` 白名单提取字段，`Omit<T, K>` 黑名单剔除字段，`Partial<T>` 把字段全部改成可选（组合起来就是安全补丁）；`Record<K, V>` 则强制对象覆盖 `K` 里的每一个状态键，漏写文案立刻报错。',
      '泛型参数 `T extends { id: number }` 叫**泛型约束**：它保留调用方原有的精确类型，又保证函数体内一定能安全读取 `item.id`。另外要记住：`Omit` 只是编译期类型，服务端仍须独立拦截非法修改 `id` 的请求。',
    ],
    syntaxNotes: [
      { label: 'Pick 与 Omit', detail: '前者只留指定键，后者排除指定键；改源接口会同步更新派生类型。' },
      { label: 'Record<K, V>', detail: '当 `K` 是字面量联合时，漏写任意键都会编译报错；若 `K` 是 `string`，配 `noUncheckedIndexedAccess` 才安全。' },
      { label: 'extends 约束', detail: '`<T extends { id: number }>` 让泛型函数既能读 `item.id`，又不丢失 `T` 的完整类型。' },
    ],
    runnableJs: `function getId(item) {
  return item.id;
}
const row = { id: 42, status: 'paid' };
const patch = { note: 'gift' };
console.log(getId(row));
console.log(patch.note);`,
    runnableNote: STRIP_NOTE,
    variants: [
      {
        title: '用 Record 约束全状态文案并用 keyof 安全取值',
        scenario: '界面需要把订单状态翻译成中文，同时提供一个只读任意合法键的工具函数。',
        code: `type OrderStatus = 'draft' | 'paid' | 'refunded';
const STATUS_LABEL: Record<OrderStatus, string> = {
  draft: '待支付',
  paid: '已支付',
  refunded: '已退款',
};
function pluck<T, K extends keyof T>(item: T, key: K): T[K] {
  return item[key];
}
const order: { id: number; status: OrderStatus } = { id: 42, status: 'paid' };
console.log(STATUS_LABEL[pluck(order, 'status')]);`,
        output: '已支付',
        runnableJs: `const STATUS_LABEL = {
  draft: '待支付',
  paid: '已支付',
  refunded: '已退款',
};
function pluck(item, key) {
  return item[key];
}
const order = { id: 42, status: 'paid' };
console.log(STATUS_LABEL[pluck(order, 'status')]);`,
        runnableNote: STRIP_NOTE,
        explanation: [
          '`Record<OrderStatus, string>` 确保三种状态都有中文文案，新增状态时此处会立刻报错提醒。',
          '`K extends keyof T` 限定只能传 `item` 真实存在的键，返回值自动保留 `T[K]` 精确类型。',
        ],
        takeaway: '涉及 `interface` 声明合并时用它，组合联合/映射/工具类型时用 `type`。',
      },
    ],
    commonErrors: [
      {
        title: '给排除了 id 的补丁类型传入 id',
        wrongCode: `interface Order { id: number; status: string; note?: string }
type OrderPatch = Partial<Omit<Order, 'id'>>;
const patch: OrderPatch = { id: 99 };`,
        language: 'typescript',
        errorOrResult: `TS2353: Object literal may only specify known properties, and 'id' does not exist in type 'Partial<Omit<Order, "id">>'.`,
        why: '`Omit<Order, "id">` 先移除了主键 `id`，再经 `Partial` 变成可选的 `{ status?: string; note?: string }`。',
        fixCode: `interface Order { id: number; status: string; note?: string }
type OrderPatch = Partial<Omit<Order, 'id'>>;
const patch: OrderPatch = { note: '加急' };`,
        fixNote: '补丁只填允许修改的字段；真实 HTTP 接口还要在服务端白名单校验禁止覆写 `id`。',
      },
    ],
    checks: [
      {
        id: 'ts-adv-15-1',
        kind: 'choice',
        prompt: '`Partial<Omit<Order, "id">>` 允许传入下列哪一个对象？',
        options: ['{ id: 1 }', '{ status: "paid" }', '{ id: 1, note: "a" }', '{ foo: "bar" }'],
        answer: '{ status: "paid" }',
        explain: '排除 `id` 后剩余 `status` 与 `note` 都变为可选，只有 `{ status: "paid" }` 合法。',
      },
      {
        id: 'ts-adv-15-2',
        kind: 'choice',
        prompt: '`Record<string, Order>` 在未开 `noUncheckedIndexedAccess` 时有什么隐患？',
        options: ['不能存数组', '访问不存在的键仍被推断成 Order 而非 Order | undefined', '不能修改值', '性能很差'],
        answer: '访问不存在的键仍被推断成 Order 而非 Order | undefined',
        explain: '编译器默认假设键一定存在，容易在运行时读出 `undefined` 后触发解引用错误。',
      },
    ],
    practices: [
      {
        level: '读码预测',
        prompt: '把 `const patch: OrderPatch = {}` 交给编译器会报错吗？',
        answer: '不会。`Partial` 把剩余字段全改成可选，空对象 `{}` 在类型上合法，业务层如需“至少改一项”须另做校验。',
      },
      {
        level: '动手编写',
        prompt: '从 `Order` 派生 `OrderCreate`，要求必填 `status`、可选 `note`，同样排除由服务端生成的 `id`。',
        hint: '直接写 `Omit<Order, "id">` 即可保留原有的必选/可选性。',
        answer: '`type OrderCreate = Omit<Order, "id">;`，此时 `status` 保持必填、`note` 保持可选且禁止传入 `id`。',
        verifyCriteria: ['`{ status: "draft" }` 通过', '`{ note: "x" }` 报错缺 `status`', '`{ id: 1, status: "draft" }` 报 `TS2353`'],
      },
    ],
    verifyCommand: 'npx tsc --noEmit --strict utility-types.ts && node utility-types.ts',
  },

  'ts-16': {
    goal: '能看懂项目 `tsconfig.json` 的核心严格开关，知道它们如何改变报错行为与运行兼容。',
    deepExplanation: [
      '同样的 `.ts` 文件在不同仓库里报错结果天差地别，根源往往在 `tsconfig.json`。打开 `strict: true` 会一并启用 `strictNullChecks`、`noImplicitAny` 等基础防线；若它被关闭，编译器会放行 `null`/`undefined` 解引用与隐式 `any`。',
      '`noUncheckedIndexedAccess: true` 是很容易漏看的一档严格检查：它把数组下标 `orders[0]` 和字典取值 `map[key]` 的推断结果加上 `undefined`，迫使你先判空或用可选链兜底，极大减少运行时“读 undefined 属性”崩盘。',
      '`noEmit: true` 把职责切干净——`tsc` 只做静态检查，不写出 `.js`，构建交给 Vite/Astro 或 Node 直跑。同时 `erasableSyntaxOnly: true` 会禁止 `enum` 与类参数属性这类会生成运行时代码的语法，保证 `.ts` 可被无转译直接擦除运行。',
    ],
    syntaxNotes: [
      { label: 'strict 与 strictNullChecks', detail: '`strict` 总开关开启后才会拦截空值解引用与隐式 `any`；排查老项目必先看这一项。' },
      { label: 'noUncheckedIndexedAccess', detail: '让 `orders[0]` 变成 `Order | undefined`，强制处理空数组和越界键。' },
      { label: 'noEmit 与 erasableSyntaxOnly', detail: '`noEmit` 只检查不产文件；`erasableSyntaxOnly` 拦截 `enum` 等非纯类型语法，兼容 Node 直跑 `.ts`。' },
    ],
    variants: [
      {
        title: '在严格下标检查下安全读取首笔订单',
        scenario: '列表页可能返回空数组，开启 `noUncheckedIndexedAccess` 后需要给出兜底提示。',
        code: `interface Order { id: number }
function firstOrderId(orders: readonly Order[]): string {
  const first = orders[0];
  return first ? \`#\${first.id}\` : '暂无订单';
}
console.log(firstOrderId([]));
console.log(firstOrderId([{ id: 7 }]));`,
        output: '暂无订单\n#7',
        runnableJs: `function firstOrderId(orders) {
  const first = orders[0];
  return first ? \`#\${first.id}\` : '暂无订单';
}
console.log(firstOrderId([]));
console.log(firstOrderId([{ id: 7 }]));`,
        runnableNote: STRIP_NOTE,
        explanation: [
          '开启 `noUncheckedIndexedAccess` 后，`first` 被推断为 `Order | undefined`，不能直接写 `first.id`。',
          '通过 `first ? ... : ...` 收窄后，空数组返回友好文案，非空数组安全读取编号。',
        ],
        takeaway: '先读 `tsconfig.json` 再评价一段 TS 代码“安不安全”。',
      },
    ],
    commonErrors: [
      {
        title: '开启 noUncheckedIndexedAccess 后直接读 orders[0].id',
        wrongCode: `interface Order { id: number }
const orders: Order[] = [];
console.log(orders[0].id);`,
        language: 'typescript',
        errorOrResult: `TS2532: Object is possibly 'undefined'.`,
        why: '严格下标检查认为 `orders[0]` 可能越界得到 `undefined`，禁止直接访问 `.id`。',
        fixCode: `interface Order { id: number }
const orders: Order[] = [];
console.log(orders[0]?.id ?? '暂无订单');`,
        fixNote: '使用可选链 `?.` 与空值合并 `??`，或先用 `if (first)` 收窄。',
      },
      {
        title: '在 erasableSyntaxOnly 下使用 enum',
        wrongCode: `enum OrderStatus { Draft = 'draft', Paid = 'paid' }
console.log(OrderStatus.Paid);`,
        language: 'typescript',
        errorOrResult: `TS1294: This syntax is not allowed when 'erasableSyntaxOnly' is enabled.`,
        why: '`enum` 擦除类型后仍需生成运行时对象，与纯类型擦除模式及 Node 直跑 `.ts` 冲突。',
        fixCode: `type OrderStatus = 'draft' | 'paid';
const orderStatus: OrderStatus = 'paid';
console.log(orderStatus);`,
        fixNote: '改用字面量联合类型，或 `as const` 对象映射，零额外运行时代码。',
      },
    ],
    checks: [
      {
        id: 'ts-adv-16-1',
        kind: 'choice',
        prompt: '下面哪项配置会让 `orders[0]` 的推断结果变成 `Order | undefined`？',
        options: ['noEmit', 'noUncheckedIndexedAccess', 'erasableSyntaxOnly', 'skipLibCheck'],
        answer: 'noUncheckedIndexedAccess',
        explain: '`strict` 本身不包含 `noUncheckedIndexedAccess`，需要单独显式开启。',
      },
      {
        id: 'ts-adv-16-2',
        kind: 'choice',
        prompt: '项目同时用 Vite 构建和 `tsc` 检查，为什么 `tsconfig.json` 常设 `noEmit: true`？',
        options: ['关闭全部报错', '让 tsc 只做类型检查而不输出 .js', '跳过 node_modules', '加快 Node 运行'],
        answer: '让 tsc 只做类型检查而不输出 .js',
        explain: '编译产物的生成交给构建工具，避免两套工具重复写出 `.js` 互相覆盖。',
      },
    ],
    practices: [
      {
        level: '改错调试',
        prompt: '接手老仓库发现 `user.name` 从不报空值错，该优先检查 `tsconfig.json` 的哪两个选项？',
        answer: '检查 `"strict"` 和 `"strictNullChecks"` 是否被设成 `false` 或未开启。',
      },
      {
        level: '动手编写',
        prompt: '在临时目录写入本节 `tsconfig.json` 并加上 `"erasableSyntaxOnly": true`，跑 `npx tsc --noEmit` 观察 `orders[0].id` 与 `enum` 的报错。',
        answer: '依次看到 `TS2532` 与 `TS1294`，改为可选链与字面量联合后恢复零报错。',
        verifyCriteria: ['`tsconfig.json` 包含四个核心开关', '修改后 `npx tsc --noEmit` 退出码为 0'],
      },
    ],
    verifyCommand: 'npx tsc --noEmit --strict --noUncheckedIndexedAccess --erasableSyntaxOnly',
  },
};

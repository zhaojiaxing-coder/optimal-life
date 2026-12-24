import type { TopicEnrichment } from '../enrich';
import type { ModuleProjectLab } from '../types';

export const tsMod4Lab: ModuleProjectLab = {
  title: '模块四审阅实验 · 订单查询组件链路审计',
  scenario: '拿一份由 AI 生成的 Vue 3 订单查询页（含 `.vue` 组件、`useOrderQuery` 组合式函数与 `useOrderStore` 仓库），逐层排查响应性断链、竞态覆盖、模板安全隐患与权限边界漏洞。',
  steps: [
    '审组件入口与样式：在 `<script setup lang="ts">` 核对顶层 `ref` 状态与模板 `@click`、`v-model.trim` 的连线；确认 `<style scoped>` 未泄漏全局 `.btn` 选择器，且组件未把 `v-html` 接到不可信字段。',
    '审派生与副作用：标出 `computed` getter 中是否混入 `fetch` 或改状态语句；检查 `reactive` 对象有无裸解构；核对 `watch` 是否用 `onCleanup` 或同步 `onWatcherCleanup` 撤销旧请求，以及 `v-if` 是否与 `v-for` 拆开并使用业务 `:key="order.id"`。',
    '审组件通信与异步：核对 `defineProps` 解构值传给 `watch` 时是否包了箭头 getter `() => order`；排查子组件有无直改 `order.paid` 等嵌套属性；确认 `useOrderQuery` 在 `data`、`error`、`finally` 三处都校验了 `active` 且忽略 `AbortError`。',
    '审共享状态与路由：检查消费 `useOrderStore` 时状态和 `paidItems` 是否通过 `storeToRefs` 读取；确认退出登录时调用显式 `reset()` 清空敏感缓存，并在后端接口核实权限校验而非只依赖路由守卫。',
  ],
  verify: '输出一份四项审计清单，每条问题都附具体行号、运行时后果与最小修复 diff；本地若接入真实工程，运行 `npx vue-tsc --noEmit` 确认模板与 props/emits 类型零报错。',
};

export const tsMod4Enrich: Readonly<Record<string, TopicEnrichment>> = {
  'ts-17': {
    goal: '能从 Vue 3.5+ `<script setup lang="ts">` 追踪一次点击的数据流，并分辨 `ref` 解包规则与 `<style scoped>` 的边界。',
    deepExplanation: [
      '`<script setup lang="ts">` 是编译期语法糖：顶层导入、变量与函数自动暴露给同文件 `<template>`，无需手工返回对象。`ref` 返回带 `.value` 的包装对象，Vue 靠 getter/setter 追踪读写；脚本里必须写 `orderId.value` 才真正读写状态，模板顶层引用则自动解包，因此直接写 `{{ statusText }}`。',
      '追踪交互时按“输入 → 事件 → 状态 → 视图”四步走：`v-model.trim="orderId"` 只在输入时去除首尾空格并同步 `orderId.value`，不会自动查单；`@click="queryOrder"` 才触发函数改写 `statusText.value`，随后触发关联模板重新渲染。审阅 AI 代码时，最易漏看脚本里少写 `.value` 导致条件判断恒为真。',
      '`<style scoped>` 并非浏览器 Shadow DOM：编译时只是给当前组件元素与选择器加上 `data-v-*` 属性后缀来缩小匹配范围。若另开不带 `scoped` 的 `<style>` 写了宽泛选择器（如 `.btn`），仍会污染全局；深度修改子组件内部类名才需要 `:deep(.child)`。',
    ],
    syntaxNotes: [
      { label: '顶层自动暴露', detail: '`<script setup>` 顶层声明的变量与函数可直接出现在 `<template>` 中。' },
      { label: 'ref 解包规则', detail: '脚本内读写 `.value`；模板顶层引用自动解包，直接写 `statusText`。' },
      { label: 'scoped 原理', detail: '靠 `data-v-*` 属性选择器隔离，不等同原生 Shadow DOM。' },
    ],
    variants: [
      {
        title: 'AI 易错写法：脚本漏写 .value 且全局样式泄漏',
        scenario: '审查 AI 生成的查单按钮组件，对比漏写 `.value` 与非 `scoped` 样式的风险。',
        language: 'vue',
        code: `<script setup lang="ts">
import { ref } from 'vue';
const orderId = ref('42');
const statusText = ref('待查询');

function queryBad() {
  // 隐患 1：ref 对象恒真，比较永远走 else
  statusText.value = orderId === '42' ? '已支付' : '未找到';
}
</script>
<style>
.btn { padding: 4px; } /* 隐患 2：无 scoped，污染全站 */
</style>`,
        effect: '即便输入框是 42，函数也总显示“未找到”；全局 `.btn` 还会覆盖其他页面按钮边距。',
        explanation: [
          '严格 TS 下 `orderId === "42"` 会触发类型不兼容报错；若被 AI 强转或关闭检查，运行时就会静默失效。',
          '样式隔离应加 `scoped` 或使用语义化组件前缀类名，避免宽泛选择器外溢。',
        ],
        takeaway: '读 `<script setup>` 先盯 `.value`，读 `<style>` 先盯 `scoped`。',
      },
    ],
    commonErrors: [
      {
        title: '误把 ref 整个变量当作字符串重新赋值',
        language: 'typescript',
        wrongCode: `const statusText = ref('待查询');
function queryOrder() {
  statusText = '已支付';
}`,
        errorOrResult: '编译报无法赋值给常量，运行时（若用 `let`）也会彻底断开模板监听。',
        why: '模板绑定的是最初那个 `ref` 对象引用，覆盖变量本身不会通知 Vue 更新视图。',
        fixCode: `const statusText = ref('待查询');
function queryOrder() {
  statusText.value = '已支付';
}`,
        fixNote: '保持 `ref` 声明为 `const`，每次通过 `.value` 更新内部值。',
      },
    ],
    checks: [
      {
        id: 'ts-adv-17-1',
        kind: 'choice',
        prompt: '在 `<script setup lang="ts">` 里执行 `console.log(orderId)`（`orderId = ref("42")`）会看到什么？',
        options: ['字符串 "42"', '带 .value 属性的 RefImpl 包装对象', 'undefined', '普通 Proxy 数组'],
        answer: '带 .value 属性的 RefImpl 包装对象',
        explain: '模板顶层会自动解包，但脚本内 `orderId` 仍是 `ref` 包装对象，需读 `orderId.value`。',
      },
      {
        id: 'ts-adv-17-2',
        kind: 'predict',
        prompt: '组件已有 `<style scoped>`，但下面又写了无 `scoped` 的 `<style>p { color: red; }</style>`，其他页面 `<p>` 会受影响吗？',
        answer: '会受影响',
        explain: '一个 SFC 可含多个 `<style>` 块；没有 `scoped` 的块会作为全局 CSS 生效。',
      },
    ],
    practices: [
      {
        level: '读码预测',
        language: 'vue',
        prompt: '若用户只在 `v-model.trim="orderId"` 输入框键入 `"  99 "` 并失焦，不点查询，`statusText` 还是 `"待查询"` 吗？`orderId.value` 是什么？',
        answer: '`statusText` 仍是 `"待查询"`；`orderId.value` 已同步变为去除首尾空格后的 `"99"`。',
      },
      {
        level: '改错调试',
        language: 'vue',
        prompt: '找出下面 AI 代码的两处隐患并说明最小改法。',
        starterCode: `<script setup lang="ts">
import { ref } from 'vue';
let msg = ref('ok');
const reset = () => { msg = 'idle'; };
</script>
<template><button @click="reset">{{ msg }}</button></template>
<style>button { border: 0; }</style>`,
        answer: '把 `let msg` 改回 `const msg`，`reset` 内写 `msg.value = "idle"`；给 `<style>` 加上 `scoped` 或改用 `.order-btn` 局部类。',
      },
    ],
  },

  'ts-18': {
    goal: '能准确区分 `ref`/`reactive` 代理追踪、`computed` 纯派生与 `watch`/`watchEffect` 副作用，识别 AI 代码中的解构断链。',
    deepExplanation: [
      '`reactive` 返回对象本身的 `Proxy`，读写属性触发依赖收集；一旦写 `const { onlyPaid } = filter`，拿到的只是普通布尔快照，后续改 `filter.onlyPaid` 不会触发更新。需要单独传出字段时应使用 `toRefs(filter)`，或直接用 `ref` 管理独立状态。',
      '`computed` 只做纯派生：惰性求值、按依赖缓存，在渲染前同步返回新值。把异步 `fetch` 或修改其他状态塞进 `computed` getter 会破坏纯函数语义，造成重复请求或难查的渲染连锁反应。',
      '发请求、写日志等副作用应交给 `watch` 或 `watchEffect`。`watch` 显式声明监听源且默认惰性（首屏触发需 `{ immediate: true }`）；`watchEffect` 立即运行并自动追踪同步阶段读到的依赖，但**首个 `await` 之后**读取的状态不会被追踪。Vue 3.5+ 中回调参数 `onCleanup` 与 `onWatcherCleanup` 都用于取消上一轮副作用，其中 `onWatcherCleanup` 必须在异步回调首个 `await` 之前同步调用。',
    ],
    syntaxNotes: [
      { label: 'reactive 解构陷阱', detail: '解构基本类型属性会断开 Proxy 追踪，保活须用 `toRefs(filter)`。' },
      { label: 'computed vs watch', detail: '前者同步缓存纯派生值；后者显式监听并在变化时执行副作用。' },
      { label: 'watchEffect 追踪边界', detail: '仅自动追踪首个 `await` 之前同步读取的响应式值。' },
    ],
    variants: [
      {
        title: 'AI 易错代码 vs 干净 Vue 3.5+ 写法',
        scenario: '同时筛选已支付订单并按订单号拉取详情。',
        language: 'typescript',
        code: `// 坏写法：裸解构断链 + computed 里发请求
const { onlyPaid } = filter;
const badList = computed(() => {
  void fetch('/orders/' + orderId.value);
  return orders.value.filter(o => !onlyPaid || o.paid);
});

// 好写法：保持响应式读取 + 纯派生与副作用分离
const visibleOrders = computed(() =>
  filter.onlyPaid ? orders.value.filter(o => o.paid) : orders.value,
);
watch(orderId, (id, _prev, onCleanup) => {
  const controller = new AbortController();
  onCleanup(() => controller.abort());
  void fetch('/orders/' + encodeURIComponent(id), { signal: controller.signal });
});`,
        effect: '切换 `filter.onlyPaid` 只重算 `visibleOrders` 不发请求；只有修改 `orderId` 才发起并可中止请求。',
        explanation: [
          '坏写法里的 `onlyPaid` 永久停留在初始布尔值，切换开关列表纹丝不动。',
          '把 `fetch` 迁入 `watch` 并绑定 `AbortController`，才能在连续改号时撤销旧请求。',
        ],
        takeaway: '派生留给 `computed`，网络与定时副作用放进 `watch`。',
      },
    ],
    commonErrors: [
      {
        title: '在 await 之后调用 onWatcherCleanup',
        language: 'typescript',
        wrongCode: `import { onWatcherCleanup, watch } from 'vue';
watch(orderId, async (id) => {
  const res = await fetch('/orders/' + id);
  const controller = new AbortController();
  onWatcherCleanup(() => controller.abort());
  console.log(res.status);
});`,
        errorOrResult: '运行时提示无法在当前激活的 watcher 上下文中注册清理函数，清理回调失效。',
        why: '`await` 恢复执行时已脱离同步调用栈，Vue 无法关联当前的 watcher 实例。',
        fixCode: `import { onWatcherCleanup, watch } from 'vue';
watch(orderId, async (id) => {
  const controller = new AbortController();
  onWatcherCleanup(() => controller.abort());
  const res = await fetch('/orders/' + encodeURIComponent(id), { signal: controller.signal });
  console.log(res.status);
});`,
        fixNote: '要么在首个 `await` 前同步调用 `onWatcherCleanup`，要么改用回调第三参数 `onCleanup`。',
      },
    ],
    checks: [
      {
        id: 'ts-adv-18-1',
        kind: 'choice',
        prompt: '下面哪段代码在切换 `filter.onlyPaid` 后会让列表失去响应？',
        options: [
          'computed(() => filter.onlyPaid ? orders.value : [])',
          'const { onlyPaid } = toRefs(filter); computed(() => onlyPaid.value ? orders.value : [])',
          'const { onlyPaid } = filter; computed(() => onlyPaid ? orders.value : [])',
          'watch(() => filter.onlyPaid, () => load())',
        ],
        answer: 'const { onlyPaid } = filter; computed(() => onlyPaid ? orders.value : [])',
        explain: '直接解构 `reactive` 对象拿到的是普通布尔值，脱离了 `Proxy` 依赖追踪。',
      },
      {
        id: 'ts-adv-18-2',
        kind: 'predict',
        prompt: '`watch(orderId, fn)` 不传选项时，组件刚挂载会立刻调用 `fn` 吗？',
        answer: '不会',
        explain: '`watch` 默认惰性执行；首屏立即触发须传 `{ immediate: true }`。',
      },
    ],
    practices: [
      {
        level: '读码预测',
        language: 'typescript',
        prompt: '判断 `watchEffect(async () => { await delay(10); console.log(orderId.value); })` 之后修改 `orderId.value` 会重跑吗？',
        answer: '不会。`orderId.value` 位于 `await` 之后，异步微任务期间 `watchEffect` 无法收集该依赖。',
      },
      {
        level: '改错调试',
        language: 'typescript',
        prompt: '指出 AI 这段派生逻辑的两个问题，并给出拆解思路。',
        starterCode: `const list = computed(() => {
  error.value = null;
  if (onlyPaid) return orders.value.filter(o => o.paid);
  return orders.value;
});`,
        answer: '① 在 `computed` 内修改外部状态 `error.value` 违反纯计算语义，应移到加载流程或 `watch`；② 若 `onlyPaid` 是从 `reactive` 裸解构出的布尔值，会断开响应性，须读 `filter.onlyPaid` 或 `toRefs` 后的 `.value`。',
      },
    ],
  },

  'ts-19': {
    goal: '能快速审计模板里的条件分支、列表 `:key` 稳定性以及 `v-html` 的 XSS 风险。',
    deepExplanation: [
      '`v-if` / `v-else-if` / `v-else` 从上到下短路求值，未命中分支会真正卸载 DOM 及其内部组件状态；`v-show` 始终渲染节点，仅切换 CSS `display: none`。频繁显隐的徽章或折叠面板适合 `v-show`，重型弹窗或互斥空态适合 `v-if`。',
      'Vue 3 里把 `v-if` 和 `v-for` 写在同一元素时，`v-if` 优先级更高，它看不到循环变量 `order` 而报错。另外 `:key` 决定虚拟 DOM 复用哪一行：若用数组下标 `:key="index"`，删除首行或重排后，输入框草稿、勾选框等 DOM 状态会错位贴到下一笔订单上。',
      '模板插值 `{{ order.note }}` 默认转义 HTML 标签，能挡住注入；`v-html` 会直接把字符串当作真实 DOM 解析执行。审阅 AI 代码只要看到 `v-html` 接了接口备注、用户名或查询词，都应视为高危 XSS 隐患。',
    ],
    syntaxNotes: [
      { label: 'v-if vs v-show', detail: '`v-if` 控制挂载与销毁（适合互斥分支）；`v-show` 只切换 `display` 样式。' },
      { label: 'v-for + :key', detail: '用稳定业务唯一 ID（如 `order.id`）作 `:key`，禁止在可变动列表里用 `index`。' },
      { label: '{{ }} vs v-html', detail: '`{{ }}` 自动转义防注入；`v-html` 仅可用于可信或严格清洗后的静态 HTML。' },
    ],
    variants: [
      {
        title: 'AI 易错模板 vs 安全模板',
        scenario: '渲染带备注的已支付订单列表，同时处理筛选关键字。',
        language: 'html',
        code: `<!-- 坏写法：同行 v-if/v-for + index key + 原始 v-html -->
<ul>
  <li v-for="(order, index) in orders" :key="index" v-if="order.paid">
    <span v-html="order.note"></span>
  </li>
</ul>

<!-- 好写法：先用 computed 过滤 + 业务 ID key + 自动转义插值 -->
<ul>
  <li v-for="order in filteredPaidOrders" :key="order.id">
    <span>#{{ order.id }} · {{ order.note }}</span>
  </li>
</ul>`,
        effect: '坏写法会因 `order` 未定义报错，并带来错位复用与脚本注入风险；好写法只渲染已付记录且安全转义备注。',
        explanation: [
          '把过滤移入 `computed` 后，空状态判断与循环共用同一个 `filteredPaidOrders`，顺带解决关键字未联动的问题。',
          '改用 `{{ order.note }}` 后，即使备注含 `<img src=x onerror=...>` 也只会作为纯文本显示。',
        ],
        takeaway: '先过滤再 `v-for`，`:key` 绑定 ID，默认绝不写 `v-html`。',
      },
    ],
    commonErrors: [
      {
        title: '列表删除首项时使用下标作 key 导致输入框错位',
        language: 'html',
        wrongCode: `<li v-for="(order, index) in orders" :key="index">
  <span>#{{ order.id }}</span>
  <input placeholder="备注" />
</li>`,
        errorOrResult: '删除订单 42 后，原本填在 42 行输入框里的草稿留在了 43 行。',
        why: 'Vue 按 `:key` 复用 `<input>`；下标 `0` 未变，DOM 节点被误当成同一项留了下来。',
        fixCode: `<li v-for="order in orders" :key="order.id">
  <span>#{{ order.id }}</span>
  <input placeholder="备注" />
</li>`,
        fixNote: '绑定业务主键 `order.id`，删除首项时会精确销毁对应的 `<li>` 与草稿输入。',
      },
    ],
    checks: [
      {
        id: 'ts-adv-19-1',
        kind: 'choice',
        prompt: '同一元素写 `<li v-for="o in orders" :key="o.id" v-if="o.paid">`，Vue 3 运行结果是什么？',
        options: [
          '只渲染已付订单',
          'v-if 优先级更高，读不到循环变量 o 而报错',
          '先循环再隐藏未付节点',
          '自动转成 v-show',
        ],
        answer: 'v-if 优先级更高，读不到循环变量 o 而报错',
        explain: 'Vue 3 规定同一节点上 `v-if` 先于 `v-for` 执行，因此作用域内还不存在 `o`。',
      },
      {
        id: 'ts-adv-19-2',
        kind: 'predict',
        prompt: '把 `<span v-show="false">已支付</span>` 放进页面后，用浏览器审查元素还能找到这个 `<span>` 吗？',
        answer: '能找到',
        explain: '`v-show` 仅设置内联样式 `display: none`，不会移除 DOM 节点。',
      },
    ],
    practices: [
      {
        level: '读码预测',
        language: 'html',
        prompt: '接口返回 `order.note = "<b>加急</b><img src=x onerror=alert(1)>"`，分别使用 `{{ order.note }}` 与 `v-html="order.note"` 会渲染出什么？',
        answer: '`{{ }}` 原样显示整段字符且不执行脚本；`v-html` 会把 `<b>` 渲染为粗体并触发 `onerror` 脚本执行（XSS）。',
      },
      {
        level: '改错调试',
        language: 'html',
        prompt: '修复下面模板中的三处审阅问题：',
        starterCode: `<p v-if="orders.length === 0">暂无</p>
<div v-for="(item, i) in orders" :key="i" v-if="item.paid">
  <span v-html="item.title"></span>
</div>`,
        answer: '用 `computed` 生成 `paidOrders`，空判断与列表都改为读取 `paidOrders`；`:key` 改为 `item.id` 并拆开 `v-if`/`v-for`；`v-html` 改为 `{{ item.title }}`。',
      },
    ],
  },

  'ts-20': {
    goal: '读懂 Vue 3.5+ `defineProps` 响应式解构、浅层只读陷阱、`defineEmits` 与插槽的数据闭环。',
    deepExplanation: [
      'Vue 3.5+ 支持直接解构 `defineProps` 并内联默认值：`const { order, compact = false } = defineProps<{ order: Order; compact?: boolean }>()`。编译器会自动把脚本与模板里的 `order` 改写为 `props.order`，因此模板和 `computed` 中都保留响应性。但若把 `order` 原样传给 `watch(order, ...)`，监听会失效——必须包一层 getter `watch(() => order, ...)`。',
      'Vue 对 `props` 只施加**浅层只读**（`shallowReadonly`）保护：直接重赋值 `props.order = next` 会被拦下并警告，但修改对象内部字段（如 `order.status = "paid"`）运行时甚至不会发出警告，却会静默改坏父级数据源。正确做法永远是由子组件 `emit("select", order.id)` 通知父组件更新。',
      '插槽 `<slot>` 只负责替换展示内容，不会拦截按钮自身的 `@click` 行为。遇到跨多层的共享配置时，AI 有时会使用 `provide`/`inject`：审阅时沿着 `InjectionKey<T>` 向上追查提供点与默认值，避免空值静默流转。',
    ],
    syntaxNotes: [
      { label: 'props 响应式解构', detail: 'Vue 3.5+ 支持 `const { compact = false } = defineProps<Props>()`；传给 `watch` 须写 `() => order`。' },
      { label: 'shallowReadonly 陷阱', detail: '禁止在子组件修改 `order.status` 等嵌套属性，改状态须通过 `emit` 交回父组件。' },
      { label: '元组 emit 与插槽', detail: '`defineEmits<{ select: [orderId: string] }>()` 约束事件载荷；`<slot>` 替换显示不改变点击事件。' },
    ],
    variants: [
      {
        title: 'AI 易错写法：直改嵌套 prop 与错误监听',
        scenario: '点击按钮想把订单标为已支付并在订单变化时打印日志。',
        language: 'vue',
        code: `<script setup lang="ts">
import { watch } from 'vue';
interface Order { id: string; status: 'paid' | 'pending' }
const { order } = defineProps<{ order: Order }>();
const emit = defineEmits<{ markPaid: [id: string] }>();

// 隐患 1：传解构值而非 getter，父级换订单时不触发
watch(order, (next) => console.log('bad', next.id));
// 正解：watch(() => order, (next) => console.log('ok', next.id));

function handleBad() {
  order.status = 'paid'; // 隐患 2：静默改坏父级数据
}
// 正解：function handleOk() { emit('markPaid', order.id); }
</script>`,
        effect: '坏写法会漏掉订单切换日志，且在无任何警告下篡改父组件的订单状态。',
        explanation: [
          '单向数据流要求“数据向下（props），事件向上（emits）”；直改嵌套属性会让多处引用同时失控。',
          '传给 `watch` 或外部组合式函数时，包裹 `() => order` 才能保持响应式读取。',
        ],
        takeaway: '看到子组件给 prop 的点号属性赋值，直接判为架构缺陷。',
      },
    ],
    commonErrors: [
      {
        title: '把解构出的 prop 直接交给 watch 监听',
        language: 'typescript',
        wrongCode: `const { order } = defineProps<{ order: Order }>();
watch(order, (next) => console.log(next.id));`,
        errorOrResult: '编译或运行时警告监听源非法，父级替换整笔 `order` 对象时回调不会触发。',
        why: '解构出的 `order` 在调用 `watch` 那一刻被当作普通值传入，而非响应式 getter。',
        fixCode: `const { order } = defineProps<{ order: Order }>();
watch(() => order, (next) => console.log(next.id));`,
        fixNote: '使用箭头函数 getter 返回解构后的 prop，Vue 会在依赖变化时重新求值并触发回调。',
      },
    ],
    checks: [
      {
        id: 'ts-adv-20-1',
        kind: 'choice',
        prompt: '子组件里执行 `props.order.status = "paid"`，Vue 3 运行时会怎样？',
        options: [
          '抛出 TypeError 阻止修改',
          '控制台打印警告并忽略修改',
          '静默修改成功，直接污染父组件对象',
          '自动触发父组件的 update:order 事件',
        ],
        answer: '静默修改成功，直接污染父组件对象',
        explain: 'Vue 3 对 `props` 仅做 `shallowReadonly` 保护，嵌套属性不会触发只读拦截。',
      },
      {
        id: 'ts-adv-20-2',
        kind: 'predict',
        prompt: '父组件写成 `<OrderBtn :order="item">查看详情</OrderBtn>`，点击后仍会触发 `select` 事件并传出 `item.id` 吗？',
        answer: '会触发',
        explain: '默认插槽只替换按钮内部文本，外层按钮绑定的 `@click="emit(\'select\', order.id)"` 照常执行。',
      },
    ],
    practices: [
      {
        level: '读码预测',
        language: 'vue',
        prompt: '若 `OrderBtn` 内部写 `const badge = computed(() => compact ? "紧凑" : "标准")`，父组件动态把 `compact` 从 `false` 改成 `true`，`badge` 会更新吗？',
        answer: '会更新。Vue 3.5+ 编译期将 `compact` 改写为 `props.compact`，在 `computed` 内部读取仍保持追踪。',
      },
      {
        level: '改错调试',
        language: 'typescript',
        prompt: '审查下面两行 `defineProps` 与 `watch` 的用法，并给出修复代码。',
        starterCode: `const { order } = defineProps<{ order: { id: string; paid: boolean } }>();
watch(order, (val) => { val.paid = true; });`,
        answer: '改为 `watch(() => order, ...)` 或监听 `() => order.id`；不要在子组件内直接改 `val.paid`，应 `emit("markPaid", val.id)` 交由父级或 store 修改。',
      },
    ],
  },

  'ts-21': {
    goal: '能审阅组合式函数 `useOrderQuery` 的异步竞态防护、`finally` 收尾边界与生命周期资源释放。',
    deepExplanation: [
      '先划清目录职责：`utils/` 放纯函数工具，不依赖 Vue 响应性；`composables/` 放 `use*` 组合式函数，内部可创建 `ref`、注册 `watch` 或生命周期钩子。它们必须在 `<script setup>` 顶层同步调用，这样注册的监听与卸载回调才能正确绑定当前组件实例。',
      '快速从订单 42 切到 43 时，旧请求可能更晚返回。完整防竞态需要双保险：`AbortController` 尝试中止网络传输，布尔标记 `active` 在 `onCleanup`（或首个 `await` 前同步调用的 `onWatcherCleanup`）里置为 `false`。在写入 `data`、`error` 以及 **`finally` 关闭 `loading`** 三处都要检查 `active`，并过滤 `AbortError`，防止旧请求抹掉新结果或误关加载动画。',
      '生命周期审阅重点看成对释放：在 `onMounted` 里注册的 `window.addEventListener`、`setInterval` 或观察器，必须在 `onUnmounted` 中一一移除，否则每次切换路由都会叠加重复回调。另外切忌在 `onUpdated` 里无条件修改响应式状态，否则会触发无限重绘死循环。',
    ],
    syntaxNotes: [
      { label: 'composables vs utils', detail: '`composables/` 持有响应式状态或钩子且须同步调用；`utils/` 只放纯函数。' },
      { label: '竞态三处守卫', detail: '`data`、`error`、`finally` 的 `loading = false` 都必须判断 `if (active)`。' },
      { label: 'AbortError 过滤', detail: '主动取消会抛 `DOMException("AbortError")`，不应展示为网络错误。' },
    ],
    variants: [
      {
        title: 'AI 易错写法：漏掉 finally 守卫与事件泄漏',
        scenario: '对比缺少 `active` 检查的 `finally` 与遗忘 `onUnmounted` 的监听。',
        language: 'typescript',
        code: `// 隐患 1：42 被取消后仍执行 finally，提前把 43 的 loading 关掉
try {
  const res = await fetch('/orders/' + encodeURIComponent(id), { signal: controller.signal });
  if (active) data.value = await res.json();
} finally {
  loading.value = false; // 应改为：if (active) loading.value = false;
}

// 隐患 2：挂载监听未卸载，切换路由反复累积回调
onMounted(() => {
  window.addEventListener('resize', onResize);
});
// 正解：补 onUnmounted(() => window.removeEventListener('resize', onResize));`,
        effect: '坏写法会让加载指示器闪烁提前消失，并在多次进出页面后触发成倍的 `onResize`。',
        explanation: [
          '哪怕网络层已中止请求，Promise 仍会落入 `catch` 再进入 `finally`，只有 `if (active)` 能挡住过期收尾。',
          '监听回调应保留函数引用，避免匿名箭头函数导致 `removeEventListener` 找不到目标。',
        ],
        takeaway: '异步写回必查 `active`，副作用挂载必配卸载函数。',
      },
    ],
    commonErrors: [
      {
        title: '把主动取消请求的 AbortError 展示成报错提示',
        language: 'typescript',
        wrongCode: `} catch (err) {
  error.value = err instanceof Error ? err.message : '请求失败';
}`,
        errorOrResult: '用户快速切换订单号时，界面闪现红字“signal is aborted without reason”。',
        why: '`controller.abort()` 会使 `fetch` 以 `AbortError` 拒绝，这不是真正的接口故障。',
        fixCode: `} catch (err) {
  if (active && !(err instanceof DOMException && err.name === 'AbortError')) {
    error.value = err instanceof Error ? err.message : '请求失败';
  }
}`,
        fixNote: '同时检查 `active` 与非 `AbortError`，只向用户呈现当前有效请求的真实失败。',
      },
    ],
    checks: [
      {
        id: 'ts-adv-21-1',
        kind: 'choice',
        prompt: '先查 42 再立刻切到 43，如果只在 `data.value = ...` 前检查 `active`，`finally` 直接写 `loading.value = false`，会发生什么？',
        options: [
          '没有任何副作用',
          '42 的收尾会把仍在请求中的 43 错误标成加载完成',
          '43 会被自动取消',
          'Vue 会忽略已取消请求的 finally',
        ],
        answer: '42 的收尾会把仍在请求中的 43 错误标成加载完成',
        explain: '旧请求取消或晚到后依然会执行 `finally`，漏查 `active` 就会提前关掉新请求的加载态。',
      },
      {
        id: 'ts-adv-21-2',
        kind: 'predict',
        prompt: '响应 JSON 拿到后先赋给 `const json: unknown = await res.json()` 而不直接 `as Order`，用意是什么？',
        answer: '保留外部边界未校验状态',
        explain: '`res.json()` 类型不保证字段齐全；先接 `unknown` 可迫使调用方在边界做校验收窄。',
      },
    ],
    practices: [
      {
        level: '读码预测',
        language: 'typescript',
        prompt: '若 `onMounted` 内写 `setInterval(refresh, 5000)` 却没写 `onUnmounted` 清理，用户往返切换 3 次页面后会同时跑几个定时器？',
        answer: '至少 3 个。旧组件虽被销毁但定时器仍持有回调引用，造成重复请求与内存泄漏；须保存 ID 并在 `onUnmounted` 里 `clearInterval`。',
      },
      {
        level: '改错调试',
        language: 'typescript',
        prompt: '指出下面 `useOrderQuery` 调用处的两个风险：',
        starterCode: `async function onClick() {
  const res = useOrderQuery(orderId);
  console.log(res.data.value);
}`,
        answer: '① 不能在点击回调里异步/延迟调用组合式函数，它必须在 `<script setup>` 顶层同步执行才能随组件自动销毁；② 返回的 `data` 初始是 `null`，异步请求尚未完成时直接打印拿不到结果。',
      },
    ],
  },

  'ts-22': {
    goal: '能审阅 Pinia Setup Store 的共享与解构保活规则、登出清理以及前端路由守卫的安全边界。',
    deepExplanation: [
      '应用入口执行 `app.use(createPinia())` 后，所有组件调用 `useOrderStore()` 都会连向同一个共享实例。Setup Store 中，`ref` 对应状态，`computed` 对应 getter，`function` 对应 action；列表组件调用 `selectOrder` 更新 `selectedId`，详情栏即刻读到新编号，无需层层透传 props。',
      '审阅组件消费仓库代码时盯紧解构方式：直接写 `const { selectedId, paidItems } = useOrderStore()` 会把状态和 getter 拆成普通快照而丢失响应性，必须用 `const { selectedId, paidItems } = storeToRefs(store)`；方法 action 不是响应式值，可以直接 `const { selectOrder } = store`。',
      '仓库与路由还涉及两项关键安全审计：第一，Setup Store 不自带默认 `$reset()`，退出登录或切换账号时必须调用显式 `reset()` 清空订单列表等敏感缓存，防止下一位用户闪见旧数据；第二，前端路由守卫只负责跳转体验，用户可随时绕过前端代码，真正的数据鉴权必须落在后端接口上。',
    ],
    syntaxNotes: [
      { label: 'storeToRefs 保活', detail: '用 `storeToRefs(store)` 解构状态与 getter；action 方法直接从 `store` 解构。' },
      { label: 'Setup Store 重置', detail: '不自带默认 `$reset()`，须显式提供 `reset()` 并在登出/切号时清理敏感缓存。' },
      { label: '路由守卫边界', detail: '前端路由守卫仅优化导航体验，真实权限控制必须在后端接口强制校验。' },
    ],
    variants: [
      {
        title: 'AI 易错写法：裸解构仓库状态与漏清登出缓存',
        scenario: '详情栏读取选中订单并准备在退出登录时切换账号。',
        language: 'typescript',
        code: `// 坏写法：状态与 getter 失去响应性
const store = useOrderStore();
const { selectedId, paidItems, selectOrder } = store;

// 好写法：storeToRefs 保活状态与 getter，action 直接解构
import { storeToRefs } from 'pinia';
const orderStore = useOrderStore();
const { selectedId: activeId, paidItems: activePaid } = storeToRefs(orderStore);
const { selectOrder: pickOrder, reset } = orderStore;

// 登出或切号时显式清理：reset() -> selectedId = null, items = []`,
        effect: '坏写法点击列表后详情栏不会更新；好写法中 `activeId.value` 随仓库实时刷新，切号也不留旧订单。',
        explanation: [
          '在 `<script setup>` 脚本里通过 `activeId.value` 读取，在模板里直接写 `{{ activeId }}`。',
          '查看路由表时顺手确认受保护页面是否使用动态导入懒加载（如 `() => import("./OrdersView.vue")`），以及接口层是否独立校验会话权限。',
        ],
        takeaway: '状态与 getter 过 `storeToRefs`，敏感仓库配显式 `reset()`。',
      },
    ],
    commonErrors: [
      {
        title: '把前端路由守卫当作唯一的权限防线',
        language: 'typescript',
        wrongCode: `router.beforeEach((to) => {
  if (to.meta.admin && !userStore.isAdmin) return '/login';
});
// 后端 GET /api/orders/:id 却未校验当前用户身份与归属`,
        errorOrResult: '未授权用户直接用 curl 或浏览器控制台请求接口仍能拉取他人订单数据。',
        why: '前端 JS、Pinia 状态与路由逻辑全部运行在用户设备，可被任意篡改或跳过。',
        fixCode: `// 前端守卫只做界面引导：
router.beforeEach((to) => {
  if (to.meta.admin && !userStore.isAdmin) return '/login';
});
// 后端接口必须校验令牌、角色与资源归属，否则返回 401 / 403`,
        fixNote: '任何涉及越权读取或写入的接口都必须在服务端重新核验权限。',
      },
    ],
    checks: [
      {
        id: 'ts-adv-22-1',
        kind: 'choice',
        prompt: '下面哪项从 Pinia 仓库 `store` 中解构后**不会**丢失功能或响应性？',
        options: [
          'const { selectedId } = store',
          'const { paidItems } = store',
          'const { selectOrder } = store',
          'const { items } = store',
        ],
        answer: 'const { selectOrder } = store',
        explain: '`selectOrder` 是 action 方法可直接解构；状态（`selectedId`、`items`）与 getter（`paidItems`）须通过 `storeToRefs(store)` 解构。',
      },
      {
        id: 'ts-adv-22-2',
        kind: 'predict',
        prompt: '用户 A 退出登录、用户 B 同标签页登录后，若 `useOrderStore` 未在登出时重置 `items`，界面会有什么风险？',
        answer: '短暂或持续显示用户 A 的旧订单',
        explain: 'Pinia 仓库存活在内存里，单页应用切换路由不会刷新内存，必须显式调用 `reset()` 清空旧账号状态。',
      },
    ],
    practices: [
      {
        level: '读码预测',
        language: 'typescript',
        prompt: '执行 `const { selectedId, paidItems } = storeToRefs(store)` 后，在 `<script setup>` 脚本里打印已付订单数量应写 `paidItems.length` 还是 `paidItems.value.length`？',
        answer: '`paidItems.value.length`。`storeToRefs` 返回的是 `Ref`，脚本内须通过 `.value` 访问数组；模板中才会自动解包为 `paidItems.length`。',
      },
      {
        level: '改错调试',
        language: 'typescript',
        prompt: '给下面 Pinia Setup Store 补上退出登录所需的清理能力，并指出消费端代码的问题。',
        starterCode: `export const useOrderStore = defineStore('orders', () => {
  const selectedId = ref<string | null>(null);
  const items = ref<Array<{ id: string; paid: boolean }>>([]);
  return { selectedId, items };
});
// 组件内：const { selectedId } = useOrderStore();`,
        answer: '仓库内新增 `function reset() { selectedId.value = null; items.value = []; }` 并一并返回；组件内改为 `const { selectedId } = storeToRefs(useOrderStore());`。',
      },
    ],
  },
};

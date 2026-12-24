import type { TopicEnrichment } from '../enrich';
import type { ModuleProjectLab } from '../types';

export const tsMod1Lab: ModuleProjectLab = {
  title: '实验：在本地拼装并验收完整查单页',
  scenario:
    '把本模块五节的 HTML 语义容器、表单控件、状态样式、窄屏 Flex 布局和 DOM 提交逻辑合进同一个本地页面，实测全部输入分支、重置行为与键盘可访问性。',
  steps: [
    '新建本地目录 `order-lab/` 与 `index.html`，放入 `<main>`、`<section class="order-panel" data-order-id="42" aria-label="订单查询">` 和 `<h1>订单查询</h1>`。',
    '在容器内嵌入 `id="order-form"` 表单，确保 `<label for="order-id">`、`<input name="orderId" value="42">`、显式 `type="submit"` 与 `type="reset"` 按钮及 `aria-live="polite"` 状态段落完整。',
    '合入状态与布局 CSS：开启 `box-sizing: border-box`、`display: flex`、`flex-wrap: wrap`、`gap: 8px`，保留 `.order-form.is-loading .field-input`、`.status.is-error`、`.status[hidden]` 与 `:focus-visible` 轮廓。',
    '在表单之后挂载提交与重置监听脚本，拦截默认刷新，对输入做 `trim()`、纯数字正则校验和 `Number(id) === 42` 判断，仅用 `textContent` 更新提示文字。',
    '用浏览器打开页面，依次提交 `42`、`99`、`abc`、` 042 `；每次提交后点「重置」，确认输入框回到 `42` 且提示段落隐藏并移除 `.is-error`。',
    '仅用键盘操作：按 `Tab` 遍历输入框与按钮确认焦点框清晰，在输入框按 `Enter` 提交；在 DevTools 中将容器缩窄至 `260px` 检查换行，再手动给表单加上 `is-loading` 观察输入框变浅。',
  ],
  verify:
    '控制台无报错；42 和 " 042 " 显示“订单 42：已支付”，99 显示红色“未找到订单”，abc 显示红色“订单号应为数字”；重置恢复 42 并隐藏提示；Tab 焦点顺序与 Enter 提交正常，260px 窄宽下控件整齐换行无溢出。',
};

export const tsMod1Enrich: Readonly<Record<string, TopicEnrichment>> = {
  'ts-01': {
    goal: '分清 HTML 语义地标、页面可见文本、`class` 样式类与 `data-*` 脚本钩子的职责边界。',
    deepExplanation: [
      '浏览器解析 HTML 时会按标签嵌套生成 DOM 树。`<main>` 标出页面主内容，`<section>` 划分独立功能区，`aria-label` 给读屏软件朗读区块名称；这些语义不增加额外文字，却决定辅助技术能否直接定位。',
      '开始标签里的属性面向程序而非肉眼：样式规则匹配 `class`，脚本通过 `data-order-id` 读写编号。用户能看见的文字位于标签起止之间，所以单改 `data-order-id` 不会自动改写 `<h1>` 的显示内容。',
      '把 `class` 留给视觉样式、`data-*` 留给交互钩子，换皮肤时就不容易弄断脚本。把点击动作交给原生 `<button>` 而非 `<div>`，还能直接获得 `Tab` 聚焦、回车触发与按钮角色语义。',
    ],
    syntaxNotes: [
      {
        label: '<main> / <section>',
        detail: '语义地标划分主体与独立区块，`aria-label` 为无可见标题或需明确语境的区域提供名称。',
      },
      {
        label: 'id 与 class',
        detail: '`id` 在同一文档内唯一，常给 `label for` 或锚点引用；`class` 可在多处复用以共享样式。',
      },
      {
        label: 'data-* 与 dataset',
        detail: '属性 `data-order-id="42"` 在脚本中经 `el.dataset.orderId` 读取，返回字符串 `"42"`。',
      },
    ],
    variants: [
      {
        title: '无语义 div 堆砌 vs 语义结构',
        scenario: '同样展示订单查询标题，右侧结构更利于键盘用户、样式维护与脚本选择。',
        language: 'html',
        code: `<!-- 语义清晰且样式/脚本解耦 -->
<main>
  <section class="order-panel" data-order-id="42" aria-label="订单查询">
    <h1>订单查询</h1>
    <button type="button" data-action="copy-id">复制单号</button>
  </section>
</main>`,
        effect: '读屏软件可识别主区域、标题与按钮；脚本按 `data-action` 绑定，不依赖视觉类名。',
        explanation: [
          '用 `data-action` 替代 `.copy-btn` 作为脚本选择器，修改视觉命名不会破坏事件绑定。',
        ],
        takeaway: '结构归语义标签，外观归 `class`，数据与钩子归 `data-*`。',
      },
    ],
    commonErrors: [
      {
        title: '用 <div> 绑定点击冒充按钮',
        language: 'html',
        wrongCode: `<div class="submit-btn" onclick="search()">查询</div>`,
        errorOrResult: '鼠标能点，但 `Tab` 跳过它，按 `Enter` 无响应，读屏也不播报为按钮。',
        why: '`<div>` 没有原生焦点、键盘激活与按钮角色，用它模拟控件会破坏可访问性。',
        fixCode: `<button type="button" class="submit-btn" data-action="search">查询</button>`,
        fixNote: '原生 `<button>` 自动具备聚焦、回车/空格触发与语义角色，且与内联事件解耦。',
      },
    ],
    checks: [
      {
        id: 'ts-adv-01-1',
        kind: 'choice',
        prompt: '读取 `<section data-order-id="42">` 的 `section.dataset.orderId` 会得到什么值？',
        options: ['数字 42', '字符串 "42"', 'undefined', '对象 { id: 42 }'],
        answer: '字符串 "42"',
        explain: 'HTML 属性值一律按字符串存储，短横线 `order-id` 会转为驼峰 `orderId`。',
      },
      {
        id: 'ts-adv-01-2',
        kind: 'predict',
        prompt: '把 `data-order-id="42"` 改成 `"99"`，但不改 `<h1>订单查询</h1>`，页面文字会变吗？',
        answer: '不会。页面仍只显示“订单查询”，因为 `data-*` 只存属性数据，不渲染为文本节点。',
        explain: '只有标签内部的文本或脚本主动写入 DOM 的内容才会出现在页面上。',
      },
    ],
    practices: [
      {
        level: '改错调试',
        prompt: '下面片段用了过多 `<div>`，请改为语义地标并把假按钮换成原生按钮。',
        starterCode: `<div class="main">
  <div class="order-panel" id="42">
    <div class="title">订单查询</div>
    <div class="btn">刷新</div>
  </div>
</div>`,
        language: 'html',
        hint: '主区域用 `<main>`，区块用 `<section data-order-id="42" aria-label="订单查询">`。',
        solutionCode: `<main>
  <section class="order-panel" data-order-id="42" aria-label="订单查询">
    <h1>订单查询</h1>
    <button type="button" class="btn">刷新</button>
  </section>
</main>`,
        answer: '用 `<main>`、`section`、`h1` 和 `<button type="button">` 补齐语义与键盘支持。',
        verifyCriteria: ['无 `onclick` 内联脚本', '按钮可用 Tab 聚焦', '编号放在 `data-order-id`'],
      },
      {
        level: '动手编写',
        prompt: '写一段订单详情外壳：主区域内含 `data-order-id="108"` 的 `section`、标题和一个带 `data-action="print"` 的按钮。',
        language: 'html',
        answer: '包含 `<main>`、带 `aria-label` 与 `data-order-id="108"` 的 `<section>`、`<h1>` 与 `<button type="button" data-action="print">`。',
        verifyCriteria: ['样式类与脚本钩子分离', '标题清晰可读'],
      },
    ],
    previewHtml: `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; }
  body { margin: 0; padding: 14px; background: #ffffff; color: #111827; font-family: system-ui, -apple-system, sans-serif; }
  .shell { border: 1px dashed #94a3b8; border-radius: 10px; padding: 10px; background: #f8fafc; }
  .tag { display: inline-block; font-size: 11px; font-family: ui-monospace, monospace; color: #334155; background: #e2e8f0; padding: 2px 6px; border-radius: 4px; margin-bottom: 8px; }
  .order-panel { background: #ffffff; border: 1px solid #cbd5e1; border-radius: 8px; padding: 12px 14px; }
  .order-panel h1 { margin: 6px 0 6px; font-size: 19px; color: #0f172a; }
  .meta { margin: 0; font-size: 12px; color: #475569; }
</style>
</head>
<body>
  <main class="shell">
    <span class="tag">&lt;main&gt;</span>
    <section class="order-panel" data-order-id="42" aria-label="订单查询">
      <span class="tag">&lt;section data-order-id="42" aria-label="订单查询"&gt;</span>
      <h1>订单查询</h1>
      <p class="meta">可见文字来自 h1；编号 42 保存在元素属性里，不会自动显示。</p>
    </section>
  </main>
</body>
</html>`,
  },

  'ts-02': {
    goal: '掌握表单标签关联、初始值与实时值区别，以及按钮 `type` 的默认提交行为。',
    deepExplanation: [
      '`<label for="order-id">` 与 `<input id="order-id">` 关联后，点击文字即可聚焦输入框，读屏软件也会播报字段含义。相比仅写 `placeholder`，标签不会在用户键入内容后消失，始终保持输入语境清晰。',
      'HTML 里声明的 `value="42"` 对应 DOM 的 `defaultValue`，而用户输入 `99` 改变的是当前 `value`。点击 `type="reset"` 时，浏览器会把控件还原为 HTML 初始值 `42`，与上次查询是否成功无关。',
      '位于 `<form>` 内部的 `<button>` 默认 `type="submit"`；一旦漏写 `type="button"`，辅助按钮也会触发表单提交甚至刷新整页。`name="orderId"` 决定序列化或提交时的字段键名，`aria-live="polite"` 则让读屏软件在状态文字更新时温和播报而不打断当前阅读。',
    ],
    syntaxNotes: [
      {
        label: 'for / id / name',
        detail: '`for` 对应 `id` 绑定标签与控件；`name` 决定提交数据时该输入框的字段名。',
      },
      {
        label: 'defaultValue vs value',
        detail: '标签属性给出 `defaultValue`，用户编辑修改当前 `value`，`reset` 会把后者拉回前者。',
      },
      {
        label: '按钮三种 type',
        detail: '`submit` 触发表单提交，`reset` 恢复初始值，`button` 只执行脚本不干扰表单。',
      },
    ],
    variants: [
      {
        title: '增加不提交表单的辅助按钮',
        scenario: '需要在查单表单内放一个「清空」按钮，直接置空而非回到 `42`。',
        language: 'html',
        code: `<form id="order-form" class="order-form">
  <label for="order-id">订单号</label>
  <input id="order-id" class="field-input" name="orderId" value="42" />
  <button type="submit">查询</button>
  <button type="reset">重置</button>
  <button type="button" data-action="clear">清空</button>
</form>`,
        effect: '点「重置」回到 42；点「清空」不会提交表单，只交由脚本把输入框设为空串。',
        explanation: [
          '明确写 `type="button"` 能防止浏览器把普通工具按钮误判成提交动作。',
        ],
        takeaway: '只要按钮不是提交或重置，在 `<form>` 内都应显式写 `type="button"`。',
      },
    ],
    commonErrors: [
      {
        title: '表单内辅助按钮漏写 type="button"',
        language: 'html',
        wrongCode: `<form id="order-form">
  <input name="orderId" value="42" />
  <button id="copy-btn">复制单号</button>
</form>`,
        errorOrResult: '点击「复制单号」会意外触发 `submit` 并导致页面整页刷新。',
        why: '规范规定表单内 `<button>` 的默认类型为 `submit`，未声明时点击即提交。',
        fixCode: `<form id="order-form">
  <input name="orderId" value="42" />
  <button type="button" id="copy-btn">复制单号</button>
</form>`,
        fixNote: '补上 `type="button"` 后，按钮仅响应自身点击监听，不再提交表单。',
      },
    ],
    checks: [
      {
        id: 'ts-adv-02-1',
        kind: 'choice',
        prompt: '在 `<form>` 内写 `<button>提示</button>`（省略 `type`），点击时默认行为是什么？',
        options: ['什么也不做', '等同 type="button"', '等同 type="submit"', '等同 type="reset"'],
        answer: '等同 type="submit"',
        explain: '表单里的按钮默认触发 `submit` 事件；辅助按钮必须显式声明 `type="button"`。',
      },
      {
        id: 'ts-adv-02-2',
        kind: 'predict',
        prompt: '输入 `99` 后点击 `type="reset"` 按钮，输入框的值会变成什么？若 `value` 原为 `""` 呢？',
        answer: '分别回到 `42` 和清空为 `""`。',
        explain: '`reset` 始终还原为 HTML 属性中声明的 `defaultValue`，与上次输入或查询无关。',
      },
    ],
    practices: [
      {
        level: '改错调试',
        prompt: '修复下面表单：让点击文字能聚焦输入框，且「复制」按钮不触发表单提交。',
        starterCode: `<form id="order-form">
  <label for="order">订单号</label>
  <input id="order-id" value="42" />
  <button id="copy">复制</button>
  <button>查询</button>
</form>`,
        language: 'html',
        hint: '对齐 `for` 与 `id`，补上 `name` 和各按钮的 `type`。',
        solutionCode: `<form id="order-form">
  <label for="order-id">订单号</label>
  <input id="order-id" name="orderId" value="42" />
  <button type="button" id="copy">复制</button>
  <button type="submit">查询</button>
</form>`,
        answer: '`for="order-id"` 对齐输入框 `id`，补 `name="orderId"` 并显式区分 `button` 与 `submit`。',
        verifyCriteria: ['点文字可聚焦输入框', '点「复制」不触发 submit'],
      },
      {
        level: '动手编写',
        prompt: '编写带 `label`、`input`、查询、重置和 `aria-live="polite"` 提示区的查单表单，初始值为空。',
        language: 'html',
        answer: '包含 `<label for>`、`<input name="orderId" value="">`、`type="submit"`、`type="reset"` 及 `hidden` 状态段落。',
        verifyCriteria: ['`for` 与 `id` 一致', '状态段落带 `aria-live="polite"` 与 `hidden`'],
      },
    ],
    previewHtml: `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; }
  body { margin: 0; padding: 14px; background: #ffffff; color: #111827; font-family: system-ui, -apple-system, sans-serif; }
  .order-form { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 12px; border: 1px solid #cbd5e1; border-radius: 8px; background: #f8fafc; }
  label { font-size: 14px; font-weight: 600; color: #0f172a; }
  .field-input { padding: 6px 10px; border: 1px solid #94a3b8; border-radius: 6px; font-size: 14px; width: 130px; color: #0f172a; background: #ffffff; }
  .field-input:focus-visible { outline: 2px solid #2563eb; outline-offset: 1px; }
  button { padding: 6px 12px; border-radius: 6px; font-size: 13px; cursor: pointer; border: 1px solid #cbd5e1; background: #ffffff; color: #1e293b; }
  button[type="submit"] { background: #2563eb; border-color: #2563eb; color: #ffffff; font-weight: 600; }
  .hint { width: 100%; margin: 2px 0 0; font-size: 12px; color: #475569; }
</style>
</head>
<body>
  <form id="order-form" class="order-form">
    <label for="order-id">订单号</label>
    <input id="order-id" class="field-input" name="orderId" value="42" />
    <button type="submit">查询</button>
    <button type="reset">重置</button>
    <p class="hint">点击“订单号”会聚焦输入框；修改为 99 后点“重置”可恢复为初始值 42。</p>
  </form>
</body>
</html>`,
  },

  'ts-03': {
    goal: '分清复合与后代选择器，理解层叠优先级、属性继承与 `[hidden]` 显示规则。',
    deepExplanation: [
      'CSS 选择器里的空格表示“进入后代查找”：`.order-form.is-loading` 紧连在一起，要求同一元素同时具备两个类名；再接空格和 `.field-input` 才命中其内部输入框。这样只需切换外层状态类，整组控件就能联动。',
      '多条规则命中同一元素时按权重决胜：ID 高于类、属性与伪类，后者又高于标签名；同权重时后者覆盖前者。例如 `#header .title` 永远压过 `.card .title`。字体与颜色会沿 DOM 树向下继承，但边框、内边距与外边距不会继承，需要直接命中目标元素。',
      'HTML 的 `hidden` 默认靠浏览器样式表的 `display: none` 隐藏元素，但作者给 `.status` 写上 `display: flex` 后会盖掉它。显式补充 `.status[hidden] { display: none; }` 才能确保隐藏状态始终可靠。',
    ],
    syntaxNotes: [
      {
        label: '.a.b 与 .a .b',
        detail: '无空格匹配同时拥有两类的自身元素；有空格匹配 `.a` 内部拥有 `.b` 的后代节点。',
      },
      {
        label: '优先级顺序',
        detail: '比较 `(ID, 类/属性/伪类, 标签)`；`.status.is-error` 权重 `(0,2,0)` 高于 `.status` `(0,1,0)`。',
      },
      {
        label: ':focus-visible',
        detail: '仅在键盘等需要明确焦点线索时画出外框，避免鼠标点击时出现多余蓝边。',
      },
    ],
    variants: [
      {
        title: '防止 display 覆盖 hidden 属性',
        scenario: '给 `.status` 设置 `display: flex` 对齐图标和文字后，`hidden` 失效了。',
        language: 'css',
        code: `.status {
  display: flex;
  align-items: center;
  gap: 6px;
}
.status[hidden] {
  display: none;
}`,
        effect: '带 `hidden` 时强制隐藏；移除 `hidden` 后恢复为 Flex 横排。',
        explanation: [
          '`.status[hidden]` 权重高于单独 `.status`，保证作者自定义布局不破坏隐藏语义。',
        ],
        takeaway: '只要元素改写了 `display`，就要同时验证它的 `[hidden]` 规则。',
      },
    ],
    commonErrors: [
      {
        title: '状态选择器误加空格',
        language: 'css',
        wrongCode: `.status .is-error {
  color: #b91c1c;
}`,
        errorOrResult: '提示段落本身同时挂着 `status` 与 `is-error`，文字却仍是默认黑色。',
        why: '中间空格让 CSS 去 `.status` 子元素里找 `.is-error`，而实际类名都在段落自己身上。',
        fixCode: `.status.is-error {
  color: #b91c1c;
}`,
        fixNote: '删掉空格即可命中同时包含两个类的提示段落本身。',
      },
    ],
    checks: [
      {
        id: 'ts-adv-03-1',
        kind: 'choice',
        prompt: '下面哪条选择器优先级最高？',
        options: ['.status', '.status.is-error', '#order-form .status', 'p.status'],
        answer: '#order-form .status',
        explain: '`#order-form` 贡献 1 个 ID 权重 `(1,1,0)`，高于只有类和标签的 `(0,2,0)` 与 `(0,1,1)`。',
      },
      {
        id: 'ts-adv-03-2',
        kind: 'predict',
        prompt: '规则是 `.order-form.is-loading .field-input { opacity: 0.6; }`。只给输入框加 `is-loading` 会变浅吗？',
        answer: '不会，输入框仍保持 `opacity: 1`。',
        explain: '规则要求 `.is-loading` 挂在外层 `.order-form` 自身，加在子元素上不会命中。',
      },
    ],
    practices: [
      {
        level: '改错调试',
        prompt: '修复下面样式，让带 `hidden` 的错误提示确实隐藏，且可见时显示为红色。',
        starterCode: `.status { display: flex; }
.status .is-error { color: #b91c1c; }`,
        language: 'css',
        hint: '删除状态类之间的空格，并给 `[hidden]` 写 `display: none`。',
        solutionCode: `.status { display: flex; }
.status.is-error { color: #b91c1c; }
.status[hidden] { display: none; }`,
        answer: '改为 `.status.is-error` 并补 `.status[hidden] { display: none; }`。',
        verifyCriteria: ['错误状态红字生效', '带 `hidden` 时不占布局空间'],
      },
      {
        level: '动手编写',
        prompt: '编写包含 `.field-input` 边框、`:focus-visible` 蓝框、`.is-loading` 半透明与 `.status.is-error` 红色提示的完整状态样式。',
        language: 'css',
        answer: '涵盖基础边框、焦点环、父容器加载态联动后代及错误与隐藏态四组规则。',
        verifyCriteria: ['复合选择器无多余空格', '含 `.status[hidden]`'],
      },
    ],
    previewHtml: `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; }
  body { margin: 0; padding: 14px; background: #ffffff; color: #111827; font-family: system-ui, -apple-system, sans-serif; display: grid; gap: 10px; }
  .card { border: 1px solid #cbd5e1; border-radius: 8px; padding: 10px 12px; background: #f8fafc; }
  .cap { font-size: 11px; font-family: ui-monospace, monospace; color: #334155; margin-bottom: 6px; }
  .row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  .field-input { padding: 5px 8px; border: 1px solid #94a3b8; border-radius: 5px; font-size: 13px; background: #ffffff; color: #0f172a; width: 110px; }
  .field-input.demo-focus { outline: 2px solid #2563eb; outline-offset: 1px; }
  .order-form.is-loading .field-input { opacity: 0.6; }
  .status { margin: 0; font-size: 13px; font-weight: 600; }
  .status.is-error { color: #b91c1c; }
  .status.is-ok { color: #15803d; }
</style>
</head>
<body>
  <div class="card">
    <div class="cap">默认 + :focus-visible 轮廓</div>
    <div class="row">
      <input class="field-input demo-focus" value="42" readonly />
      <p class="status is-ok">订单 42：已支付</p>
    </div>
  </div>
  <div class="card order-form is-loading">
    <div class="cap">.order-form.is-loading .field-input (opacity: 0.6)</div>
    <div class="row">
      <input class="field-input" value="42" readonly />
      <span style="font-size:12px;color:#475569;">查询中，输入框已变浅</span>
    </div>
  </div>
  <div class="card">
    <div class="cap">.status.is-error (color: #b91c1c)</div>
    <p class="status is-error">未找到订单</p>
  </div>
</body>
</html>`,
  },

  'ts-04': {
    goal: '掌握 `border-box` 盒模型尺寸计算与 Flex 主轴换行策略，避免窄屏溢出。',
    deepExplanation: [
      '默认 `content-box` 下，`width` 只计算内容区，再加 `padding` 与 `border` 就会把元素撑破父容器。设成 `box-sizing: border-box` 后，内边距和边框都被包进声明宽度内，列宽与表单对齐更稳定。',
      '给表单启用 `display: flex` 后，直接子元素默认沿横向主轴排布，`gap` 同时控制同行列距与换行后的行距，不会在首尾留下多余外边距。加上 `flex-wrap: wrap`，空间不足的子项就会整块折到下一行。',
      '窄屏输入框常搭配 `flex: 1 1 160px; min-width: 0;`：宽屏时自动伸展填满余量，窄于 `160px` 时允许按钮先换行，既防止控件缩成一条缝，也避免默认 `min-width: auto` 让长内容撑出滚动条。若页面需要同时控制行和列对齐，则更适合改用 CSS Grid（如 `grid-template-columns`）。',
    ],
    syntaxNotes: [
      {
        label: 'border-box',
        detail: '元素最终占位宽度等于 `width`，内边距和边框向内消化，不再外扩溢出。',
      },
      {
        label: 'flex-wrap + gap',
        detail: '`wrap` 允许主轴放不下时折行，`gap: 8px` 同时管住横向间距与折行后的行间空隙。',
      },
      {
        label: 'flex: 1 1 160px',
        detail: '依次表示可放大、可缩小以及换行前的基础宽度 `160px`，常配 `min-width: 0`。',
      },
    ],
    variants: [
      {
        title: 'nowrap 挤压 vs wrap 自适应',
        scenario: '在 `240px` 窄面板中放置输入框与两个按钮。',
        language: 'css',
        code: `.order-form {
  box-sizing: border-box;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding: 12px;
}
.field-input {
  flex: 1 1 140px;
  min-width: 0;
}`,
        effect: '宽屏时横排舒展；窄屏时按钮整体折到下一行且无横向溢出。',
        explanation: [
          '不写 `wrap` 时默认 `nowrap`，输入框与按钮会硬挤在一行并可能超出外框。',
        ],
        takeaway: '涉及多控件的表单工具栏默认开启 `border-box` 与 `flex-wrap: wrap`。',
      },
    ],
    commonErrors: [
      {
        title: 'content-box 下 width: 100% 撑破容器',
        language: 'css',
        wrongCode: `.order-form {
  width: 100%;
  padding: 12px;
  border: 1px solid #cbd5e1;
}`,
        errorOrResult: '实际宽度变成 `100% + 26px`，右侧边框超出父容器并触发横向滚动条。',
        why: '默认 `content-box` 不会把 `padding` 和 `border` 算进 `width` 中。',
        fixCode: `.order-form {
  box-sizing: border-box;
  width: 100%;
  padding: 12px;
  border: 1px solid #cbd5e1;
}`,
        fixNote: '声明 `box-sizing: border-box` 后，外框总宽严格等于父容器 `100%`。',
      },
    ],
    checks: [
      {
        id: 'ts-adv-04-1',
        kind: 'choice',
        prompt: '默认 `content-box` 下，`width: 200px; padding: 12px; border: 1px solid #bbb;` 实际占宽是多少？',
        options: ['200px', '213px', '224px', '226px'],
        answer: '226px',
        explain: '左右内边距 `12 × 2 = 24px` 加左右边框 `1 × 2 = 2px`，总宽 `200 + 24 + 2 = 226px`。',
      },
      {
        id: 'ts-adv-04-2',
        kind: 'predict',
        prompt: '只把 `.order-form` 的 `flex-wrap: wrap` 改成 `nowrap`，并继续缩窄容器，会发生什么？',
        answer: '所有子项被迫挤在同一行，先收缩到最小宽度，再窄就会溢出容器。',
        explain: '`nowrap` 禁止换行，容器不够宽时只能压窄子项或产生横向溢出。',
      },
    ],
    practices: [
      {
        level: '改错调试',
        prompt: '修复下面表单 CSS，消除 `100%` 溢出并允许窄屏换行。',
        starterCode: `.order-form {
  width: 100%;
  padding: 12px;
  border: 1px solid #bbb;
  display: flex;
  flex-wrap: nowrap;
}`,
        language: 'css',
        hint: '补上 `box-sizing: border-box`、`gap: 8px`，并把 `nowrap` 改为 `wrap`。',
        solutionCode: `.order-form {
  box-sizing: border-box;
  width: 100%;
  padding: 12px;
  border: 1px solid #bbb;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}`,
        answer: '改用 `border-box` 防止撑破容器，改用 `wrap` + `gap` 支持窄屏折行。',
        verifyCriteria: ['无横向溢出', '折行后有 8px 间距'],
      },
      {
        level: '动手编写',
        prompt: '编写一套查单表单样式，使其在 `440px` 宽度单行排列、在 `240px` 宽度自动换行且输入框弹性填充。',
        language: 'css',
        answer: '容器含 `border-box`、`display: flex`、`flex-wrap: wrap`、`gap: 8px`，输入框含 `flex: 1 1 140px; min-width: 0;`。',
        verifyCriteria: ['宽屏单行不留大块空白', '窄屏按钮整齐折行'],
      },
    ],
    previewHtml: `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; }
  body { margin: 0; padding: 14px; background: #ffffff; color: #111827; font-family: system-ui, -apple-system, sans-serif; display: grid; gap: 12px; }
  .label { font-size: 11px; font-family: ui-monospace, monospace; color: #334155; margin-bottom: 4px; }
  .order-form { box-sizing: border-box; display: flex; flex-wrap: wrap; align-items: center; gap: 8px; padding: 12px; border: 1px solid #cbd5e1; border-radius: 8px; background: #f8fafc; }
  .wide { width: 440px; max-width: 100%; }
  .narrow { width: 240px; }
  .field-input { flex: 1 1 120px; min-width: 0; padding: 5px 8px; border: 1px solid #94a3b8; border-radius: 5px; font-size: 13px; background: #ffffff; color: #0f172a; }
  .btn { padding: 5px 10px; border: 1px solid #cbd5e1; border-radius: 5px; font-size: 13px; background: #ffffff; color: #1e293b; }
  .btn-primary { background: #2563eb; border-color: #2563eb; color: #ffffff; font-weight: 600; }
</style>
</head>
<body>
  <div>
    <div class="label">宽容器 440px · 单行横排</div>
    <form class="order-form wide">
      <input class="field-input" value="42" readonly aria-label="订单号" />
      <button type="button" class="btn btn-primary">查询</button>
      <button type="button" class="btn">重置</button>
    </form>
  </div>
  <div>
    <div class="label">窄容器 240px · flex-wrap: wrap 自动换行</div>
    <form class="order-form narrow">
      <input class="field-input" value="42" readonly aria-label="订单号" />
      <button type="button" class="btn btn-primary">查询</button>
      <button type="button" class="btn">重置</button>
    </form>
  </div>
</body>
</html>`,
  },

  'ts-05': {
    goal: '掌握表单提交拦截、输入校验提前返回与 `textContent` 安全更新，避开 XSS 风险。',
    deepExplanation: [
      '无论用户点「查询」还是在输入框按 `Enter`，浏览器都会在 `<form>` 上派发 `submit` 事件；只给按钮绑 `click` 会漏掉键盘提交。调用 `event.preventDefault()` 可阻止整页刷新，把渲染控制权留在脚本中。',
      '事件回调里的 `event.target` 指向实际触发的源元素，而 `event.currentTarget` 才是挂着监听器的表单本身。校验输入时先 `trim()` 去空格，遇到格式错误立即 `return` 提示，保持分支扁平且不易漏判。',
      '将用户可控文本拼入 `innerHTML` 会被当作 HTML 解析执行，例如输入 `<img src=x onerror=...>` 即可触发 XSS 攻击。展示提示文字时一律使用 `textContent`，浏览器只会将其按纯文本安全输出。',
    ],
    syntaxNotes: [
      {
        label: 'submit + preventDefault',
        detail: '监听表单 `submit` 可同时覆盖点击与回车提交，`preventDefault()` 取消默认刷新跳转。',
      },
      {
        label: 'target vs currentTarget',
        detail: '`target` 是事件源头元素，`currentTarget` 始终是当前绑定监听器的节点。',
      },
      {
        label: 'textContent vs innerHTML',
        detail: '`textContent` 按纯文本渲染防 XSS；`innerHTML` 会解析标签，严禁直接拼接用户输入。',
      },
    ],
    variants: [
      {
        title: '用 Map 扩展多条订单状态',
        scenario: '从硬编码 `42` 升级为查询多笔订单，同时保持安全输出。',
        language: 'javascript',
        code: `const ORDERS = new Map([
  [42, '已支付'],
  [108, '待发货'],
]);

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const id = input.value.trim();
  statusEl.hidden = false;
  if (!/^[0-9]+$/.test(id)) {
    statusEl.classList.add('is-error');
    statusEl.textContent = '订单号应为数字';
    return;
  }
  const state = ORDERS.get(Number(id));
  statusEl.classList.toggle('is-error', !state);
  statusEl.textContent = state ? \`订单 \${Number(id)}：\${state}\` : '未找到订单';
});`,
        effect: '查 42 得“已支付”，查 108 得“待发货”，查 99 得“未找到订单”。',
        explanation: [
          '查表与渲染逻辑解耦，新增订单无需堆叠 `if/else`。',
        ],
        takeaway: '提前返回处理异常格式，核心分支只处理干净数据并走 `textContent`。',
      },
    ],
    commonErrors: [
      {
        title: '用 innerHTML 拼接用户输入引发 XSS',
        language: 'javascript',
        wrongCode: `statusEl.innerHTML = \`无效订单号：\${input.value}\`;`,
        errorOrResult: '用户输入 `<img src=x onerror=alert(1)>` 时，浏览器会解析标签并执行注入代码。',
        why: '`innerHTML` 把字符串当作 HTML 文档片段解析，未经转义的用户数据会变成可执行标记。',
        fixCode: `statusEl.textContent = \`无效订单号：\${input.value.trim()}\`;`,
        fixNote: '`textContent` 将整段内容视为纯文本节点，彻底消除 HTML/脚本注入可能。',
      },
    ],
    checks: [
      {
        id: 'ts-adv-05-1',
        kind: 'choice',
        prompt: '给 `<form>` 绑定 `click` 委托监听器，用户点到里面的 `<button>` 时 `event.currentTarget` 是谁？',
        options: ['<button> 按钮', '<form> 表单', 'document 文档', 'window 对象'],
        answer: '<form> 表单',
        explain: '`event.target` 才是被点击的 `<button>`，`event.currentTarget` 始终指向绑定监听器的 `<form>`。',
      },
      {
        id: 'ts-adv-05-2',
        kind: 'predict',
        prompt: '向订单表单输入 `<img src=x onerror=alert(1)>` 并提交，现有代码会弹窗吗？输出什么？',
        answer: '不会弹窗；正则校验未通过，提示段落用 `textContent` 显示“订单号应为数字”。',
        explain: '即使需要回显原输入，`textContent` 也会把尖括号原样当作文本，不会解析标签。',
      },
    ],
    practices: [
      {
        level: '改错调试',
        prompt: '下面监听代码有三个缺陷：漏拦截刷新、漏掉回车提交、使用 `innerHTML`，请一并修复。',
        starterCode: `document.querySelector('#search-btn').addEventListener('click', () => {
  const id = input.value;
  statusEl.hidden = false;
  statusEl.innerHTML = '未找到：' + id;
});`,
        language: 'javascript',
        hint: '改为监听 `form` 的 `submit`，加 `preventDefault()` 与 `textContent`。',
        solutionCode: `form.addEventListener('submit', (event) => {
  event.preventDefault();
  const id = input.value.trim();
  statusEl.hidden = false;
  statusEl.classList.add('is-error');
  statusEl.textContent = \`未找到：\${id}\`;
});`,
        answer: '改听 `form` 的 `submit`、调用 `preventDefault()`、`trim()` 后以 `textContent` 输出。',
        verifyCriteria: ['回车可触发提交', '页面不整页刷新', '无 `innerHTML`'],
      },
      {
        level: '动手编写',
        prompt: '补全提交校验：空串提示“请输入订单号”，非纯数字提示“订单号应为数字”，`42` 提示已支付，其他数字提示未找到；重置时隐藏提示。',
        language: 'javascript',
        answer: '在 `submit` 回调里先 `trim()`，按空串 → 正则 → 查单顺序提前返回并用 `textContent` 输出；在 `reset` 回调里设 `hidden = true` 并清空类名与文本。',
        verifyCriteria: ['覆盖空串、abc、42、99、reset', '全流程仅用 `textContent`'],
      },
    ],
  },
};

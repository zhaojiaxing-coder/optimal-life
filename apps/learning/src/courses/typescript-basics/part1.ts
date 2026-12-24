import type { BasicLesson } from '../types';
import { videoPart } from '../videos';

const STRIP_NOTE = '试跑台运行的是去掉类型标注后的等价 JS；类型检查请在本地执行 `npx tsc --noEmit` 或看下方报错对照。';

export const typescriptBasicsPart1: readonly BasicLesson[] = [
  {
    id: 'print',
    title: '第一行代码与输出',
    question: '买了两杯茶，每杯 12 元。怎么让电脑先显示品名，再算出总价？',
    goal: '能写出最小可运行的输出语句，分清“原样文字”与“先算再输出”的表达式，并知道 Node 直跑 `.ts` 与 `tsc` 检查的分工。',
    code: `console.log("茶")
console.log(12 * 2)`,
    output: '茶\n24',
    runnableJs: `console.log("茶")
console.log(12 * 2)`,
    runnableNote: '这两行同时是合法的 JS 与 TS，改改引号或算式即可直接试跑。',
    mentalModel: [
      '程序是**按行从上到下执行**的指令清单。`console.log(...)` 的作用只有一个：先把括号里的表达式算出结果，再把结果打印到控制台，方便你肉眼核对程序内部发生了什么。',
      '初学者最先要建立的边界是：**引号内是数据本身（文字），引号外是指令或表达式**。另外记住一条关键工程事实：Node.js 可以直接执行 `.ts` 文件（自动擦除类型），但它**不会替你检查类型错误**；真正拦截类型错误的是编辑器波浪线或 `npx tsc --noEmit`。',
    ],
    explanation: [
      '新建 `tea.ts`，在目录里执行 `node tea.ts` 就会在控制台看到两行输出。这 2 行代码目前没有任何 TypeScript 专属语法，所以同时也是合法的 JavaScript。',
      '第 1 行的 `"茶"` 被双引号包起来，表示一段文本（字符串）。引号只是告诉编译器“这里面是文字”，打印出来的画面不会保留引号。',
      '第 2 行的 `12 * 2` 没有引号，程序会先算出乘法结果 `24`，再把它交给 `console.log` 输出。每调用一次 `console.log`，默认自动换行。',
      '如果把多个值用逗号隔开传进去，例如 `console.log("总价", 12 * 2)`，控制台会用空格把它们拼在同一行输出，调试时比写多行更省事。',
    ],
    syntaxNotes: [
      { label: '引号规则', detail: '英文双引号 `""` 与单引号 `\'\'` 在 JS/TS 里含义相同；中文全角引号 `“”` 会直接报错。' },
      { label: '分号可选', detail: 'JS/TS 行末分号多数情况可省略，但同一项目里应保持风格一致。' },
      { label: 'Node 运行 vs 类型检查', detail: '`node tea.ts` 只负责执行（擦除类型后运行）；`npx tsc --noEmit` 才负责检查类型是否写错。' },
    ],
    variants: [
      {
        title: '一行输出多个值与注释',
        scenario: '调试小票时，往往希望在数字前带上一个标签，并给某行代码留下备注。',
        code: `// 计算两杯茶和一杯牛奶的总价
console.log("茶", 12 * 2)
console.log("合计", 12 * 2 + 8)
console.log("单价差", 12 - 8)`,
        output: '茶 24\n合计 32\n单价差 4',
        runnableJs: `// 计算两杯茶和一杯牛奶的总价
console.log("茶", 12 * 2)
console.log("合计", 12 * 2 + 8)
console.log("单价差", 12 - 8)`,
        explanation: [
          '第 1 行以 `//` 开头的是单行注释，程序运行会跳过它，专门写给人看。',
          '第 2 到第 4 行用逗号向 `console.log` 传入两项：标签文字和算式结果，两者之间自动补一个空格。',
          '算术运算遵循先乘除后加减，所以第 3 行先算 `12 * 2` 得 `24`，再加上 `8` 得 `32`。',
        ],
        takeaway: '调试时多用 `console.log("标签", 表达式)`，一眼就能分清屏幕上每个数字对应哪一行。',
      },
      {
        title: '常见算术运算符速览',
        scenario: '分账、计算折扣和判断奇偶数时，除了加减乘除还需要取余和幂运算。',
        code: `console.log(10 / 4)
console.log(10 % 3)
console.log(2 ** 3)
console.log((12 + 8) * 2)`,
        output: '2.5\n1\n8\n40',
        runnableJs: `console.log(10 / 4)
console.log(10 % 3)
console.log(2 ** 3)
console.log((12 + 8) * 2)`,
        explanation: [
          '第 1 行 `/` 在 JS/TS 里是真除法，`10 / 4` 直接得到 `2.5`（不会自动丢掉小数）。',
          '第 2 行 `%` 是取余，`10` 除以 `3` 商 `3` 余 `1`，判断偶奇数（`n % 2 === 0`）或循环下标常用它。',
          '第 3 行 `**` 表示乘方；第 4 行用圆括号改变优先级，先加后乘得到 `40`。',
        ],
        takeaway: '需要优先改变计算顺序时直接加 `()`，不要靠猜运算符优先级。',
      },
    ],
    commonErrors: [
      {
        title: '误用中文引号或忘写右括号',
        wrongCode: `console.log(“茶”)`,
        errorOrResult: `SyntaxError: Invalid or unexpected token`,
        why: '代码里的标点（引号、括号、逗号）只认英文半角符号；中文输入法打出的 `“”` 会让解析器直接报错并停止执行。',
        fixCode: `console.log("茶")`,
        fixNote: '切换到英文输入状态重写引号，编辑器通常会自动成对补全。',
      },
    ],
    checks: [
      {
        id: 'ts-b-print-1',
        kind: 'choice',
        prompt: '运行 `console.log("12 * 2")` 会打印什么？',
        options: ['24', '12 * 2', '"12 * 2"', '报语法错误'],
        answer: '12 * 2',
        explain: '引号把内容标成普通文字，不会触发乘法计算，且输出时引号本身不会显示。',
      },
      {
        id: 'ts-b-print-2',
        kind: 'predict',
        prompt: '写出下面两行代码的控制台输出：',
        code: `console.log("人数", 3 + 1)
console.log(10 % 4)`,
        answer: '人数 4\n2',
        explain: '第一行逗号分隔的文字和算式结果之间会加一个空格；第二行 10 除以 4 余 2。',
      },
    ],
    practices: [
      {
        level: '读码预测',
        prompt: '下面两行输出分别是什么？',
        starterCode: `console.log("10" + "2")
console.log(10 + 2 * 3)`,
        hint: '先看第一行两边是不是字符串，再回忆先乘除后加减。',
        answer: '第一行输出 `102`（字符串拼接），第二行输出 `16`（先算 `2 * 3 = 6`，再加 `10`）。',
        verifyCriteria: ['能解释第一行不是 12 的原因', '能指出乘法先于加法执行'],
      },
      {
        level: '动手编写',
        prompt: '用 3 行以内打印一顿三人聚餐的分账：餐费 96 元、饮料 24 元，输出总计以及每人应付金额。',
        hint: '先用圆括号把餐费和饮料相加，再除以 3。',
        solutionCode: `console.log("总计", 96 + 24)
console.log("人均", (96 + 24) / 3)`,
        answer: '控制台依次输出 `总计 120` 和 `人均 40`。',
        verifyCriteria: ['使用括号保证先相加再除以 3', '给输出加上可读标签'],
      },
    ],
    video: videoPart('js', 6, '输入、输出与字面量'),
    watchFor: '如需补充听讲，可对照视频看 `console.log` 与控制台窗口的对应关系。',
    exercise: '把 `console.log(12 * 2)` 改成 `console.log("12 * 2")`。多了一对引号后显示什么？',
    answer: '显示 `12 * 2`。引号里的内容按原样当作文字处理，不再参与乘法。',
  },
  {
    id: 'variables',
    title: '变量与赋值',
    question: '单价固定，顾客却可能加单。怎么给这两个数起名字，让代码说明自己在算什么？',
    goal: '分清 `const` 与 `let` 的选择规则，理解“赋值是覆盖标签而不是数学公式”。',
    code: `const price = 12
let cups = 2
console.log(price * cups)
cups = 3
console.log(price * cups)`,
    output: '24\n36',
    runnableJs: `const price = 12
let cups = 2
console.log(price * cups)
cups = 3
console.log(price * cups)`,
    mentalModel: [
      '把变量想成**贴在值上的便签纸**。等号 `=` 不是数学里的“两边相等”，而是动作：“先算出右边的值，再把左边的名字贴到它上面。”',
      '选择 `const` 还是 `let` 的决策规则非常简单：**默认一律写 `const`，只有明确会在后面重新赋值（`=`）时才改成 `let`**。这样阅读别人代码时，一眼就能排除 80% 不会被悄悄改掉的变量。',
    ],
    explanation: [
      '第 1 行用 `const` 声明固定不变的单价 `price`，后续如果误写 `price = 10`，编辑器和运行时都会立刻拦住你。',
      '第 2 行用 `let` 声明杯数 `cups`，因为第 4 行还要改它。注意第 4 行不能再写 `let cups = 3`，重复声明同名变量会报错。',
      '第 3 行执行时 `cups` 是 `2`，所以打印 `24`。第 4 行把 `cups` 改成 `3` 后，第 5 行重新读到新值，打印 `36`。',
      '关键直觉：**已经算出来的结果不会自动跟随源变量联动**。如果你提前写 `const total = price * cups`，之后再改 `cups`，`total` 仍然停留在旧值 `24`。',
    ],
    trace: {
      columns: ['执行完的行', 'price', 'cups / 输出'],
      rows: [
        ['第 1–2 行', '12', 'cups = 2'],
        ['第 3 行', '12', '输出 24'],
        ['第 4 行', '12', 'cups = 3'],
        ['第 5 行', '12', '输出 36'],
      ],
    },
    syntaxNotes: [
      { label: 'const vs let', detail: '优先 `const`（禁止重新绑定 `=`）；计数器、累加器、待替换状态用 `let`。现代代码不再使用 `var`。' },
      { label: '复合赋值', detail: '`cups = cups + 2` 可简写为 `cups += 2`；加 1 常用 `cups++` 或 `cups += 1`。' },
      { label: '命名规范', detail: 'JS/TS 习惯小驼峰 `totalPrice`，区分大小写；不能以数字开头，也不能用关键字（如 `let`、`return`）。' },
    ],
    variants: [
      {
        title: '保存计算结果的变量不会自动联动',
        scenario: '很多人初学时会以为 `total = price * cups` 像 Excel 公式一样会自己跟着变，其实不会。',
        code: `const price = 12
let cups = 2
const total = price * cups
cups = 3
console.log("旧 total", total)
console.log("重算", price * cups)`,
        output: '旧 total 24\n重算 36',
        runnableJs: `const price = 12
let cups = 2
const total = price * cups
cups = 3
console.log("旧 total", total)
console.log("重算", price * cups)`,
        explanation: [
          '第 3 行把当时的 `12 * 2` 算成数值 `24` 存进 `total`，`total` 并不记得自己来自 `price * cups`。',
          '第 4 行修改 `cups` 只影响第 6 行重新进行的乘法，不会回去改写第 3 行已经算完的 `total`。',
        ],
        takeaway: '普通变量存的是那一瞬间的**值**，不是会实时重算的**公式**。',
      },
      {
        title: '交换两个变量的值',
        scenario: '调整左右两个座位的编号或排序时，直接互相赋值会覆盖掉先被改的那一个。',
        code: `let left = "A"
let right = "B"
const temp = left
left = right
right = temp
console.log(left, right)`,
        output: 'B A',
        runnableJs: `let left = "A"
let right = "B"
const temp = left
left = right
right = temp
console.log(left, right)`,
        explanation: [
          '第 3 行先把 `left` 的原值 `"A"` 备份到 `temp`。如果跳过这行直接写 `left = right`，`"A"` 就再也找不回来了。',
          '第 4–5 行完成交换；之后还会学到解构写法 `[left, right] = [right, left]`，底层思路依然是同时保留旧值。',
        ],
        takeaway: '改写一个之后还会用到的变量前，先问自己：“旧值还要不要？”',
      },
    ],
    commonErrors: [
      {
        title: '给 const 变量重新赋值',
        wrongCode: `const cups = 2
cups = 3
console.log(cups)`,
        errorOrResult: `TS2588: Cannot assign to 'cups' because it is a constant.\n（运行时：TypeError: Assignment to constant variable.）`,
        why: '`const` 承诺这个名字永远指向当前绑定，重新用 `=` 赋值会在编译检查和运行时都被拦截。',
        fixCode: `let cups = 2
cups = 3
console.log(cups)`,
        fixNote: '确认这个值确实需要变动时，把第 1 行声明改成 `let`。',
      },
    ],
    checks: [
      {
        id: 'ts-b-var-1',
        kind: 'choice',
        prompt: '在写 JS/TS 时，判断一个变量该用 `const` 还是 `let`，最稳妥的做法是？',
        options: [
          '全部写 `let`，省得改来改去',
          '默认写 `const`，只有后面需要重新赋值时才改成 `let`',
          '数字用 `let`，文字用 `const`',
          '超过 10 的数字用 `const`',
        ],
        answer: '默认写 `const`，只有后面需要重新赋值时才改成 `let`',
        explain: '`const` 能防止误覆盖变量，让读代码的人一眼看出哪些名字不会被重新绑定，与值的类型和大小无关。',
      },
      {
        id: 'ts-b-var-2',
        kind: 'predict',
        prompt: '写出下面代码的输出：',
        code: `let stock = 10
stock = stock - 3
stock += 2
console.log(stock)`,
        answer: '9',
        explain: '第 2 行算出 `10 - 3 = 7` 写回 `stock`，第 3 行在 `7` 上加 `2` 得到 `9`。',
      },
    ],
    practices: [
      {
        level: '改错调试',
        prompt: '下面代码想计算加单后的新金额，但不仅报错，还算错了结果。找出两处问题并修好。',
        starterCode: `const unitPrice = 15
const count = 2
const total = unitPrice * count
count = 4
console.log(total)`,
        hint: '第一处看 `count` 的声明方式；第二处看 `total` 是什么时候计算的。',
        solutionCode: `const unitPrice = 15
let count = 2
count = 4
const total = unitPrice * count
console.log(total)`,
        answer: '把 `count` 改成 `let`，并且把 `total` 的计算放到 `count = 4` 之后，输出 `60`。',
        verifyCriteria: ['不再出现给常量赋值错误', '最终输出 60 而不是 30'],
      },
      {
        level: '动手编写',
        prompt: '声明一个固定折扣率 `0.8` 和可变原价 `100`，先输出折后价，再把原价改成 `150` 后输出新折后价。',
        solutionCode: `const discount = 0.8
let price = 100
console.log(price * discount)
price = 150
console.log(price * discount)`,
        answer: '依次输出 `80` 和 `120`。',
        verifyCriteria: ['折扣率用 `const`，原价用 `let`', '两次计算各得到 80 和 120'],
      },
    ],
    video: videoPart('js', 7, '变量的声明和赋值'),
    watchFor: '如需补充听讲，可对照视频看声明和重新赋值的区别。',
    exercise: '把 `cups = 3` 换成 `cups = cups + 2`。第二次打印多少？',
    answer: '48。等号右边先读取旧杯数 `2` 加上 `2` 得 `4`，再把新值 `4` 赋回 `cups`。',
  },
  {
    id: 'types',
    title: '数字、字符串与类型标注',
    question: '单价是 12，菜单标签写着“12”。怎么让编辑器帮你分清数字和文字？',
    goal: '掌握 JS/TS 三种最基础的原始类型（`number`、`string`、`boolean`），理解类型推断与“类型只存在于检查期”。',
    code: `const price: number = 12
const label: string = "12"
console.log(price + price)
console.log(label + label)`,
    output: '24\n1212',
    runnableJs: `const price = 12
const label = "12"
console.log(price + price)
console.log(label + label)`,
    runnableNote: STRIP_NOTE,
    mentalModel: [
      '同样是 `+`，遇到两个数字做加法，遇到字符串就会拼接。如果你把接口或表单读来的 `"12"` 当数字用，程序不会崩，却会悄悄算出 `"1212"` 这种离谱总价。',
      'TypeScript 就像在代码运行前加了一位**静态安检员**：你在冒号后面写 `: number`，它就在你保存或运行 `npx tsc --noEmit` 时核对有没有误塞进字符串。**记住关键边界：TypeScript 编译或被 Node 直跑时类型标注会被全部擦除，它不会在运行时替你转换数据。**',
    ],
    explanation: [
      '第 1 行 `: number` 约定 `price` 只能装数字；第 2 行 `: string` 约定 `label` 只能装文字。其实不写冒号，TypeScript 也能根据右边的 `12` 和 `"12"` 自动推断类型。',
      '第 3 行两个数字相加得 `24`；第 4 行两个字符串首尾相接得 `"1212"`。同样叫 `+`，行为完全由值本身的类型决定。',
      '真正需要主动写类型标注的地方通常是：**没有初始值的变量、函数的参数与返回值、以及还没确定结构的外部数据**；已有明确初始值的局部变量交给推断反而更清爽。',
      '验证类型必须依赖 IDE 的报错提示或执行 `npx tsc --noEmit`。单独跑 `node file.ts` 即使类型写错，只要语法合法也会照常运行下去。',
    ],
    syntaxNotes: [
      { label: '写标注 vs 靠推断', detail: '局部变量 `const count = 2` 直接靠推断；函数参数 `function f(n: number)` 必须显式标注。' },
      { label: '显式转换', detail: '文字转数字用 `Number("12")` 或 `parseInt("12px", 10)`；数字转文字用 `String(12)`。遇到非数字时 `Number("abc")` 得到 `NaN`。' },
      { label: '运行时查类型', detail: '`typeof x` 返回 `"number"`、`"string"`、`"boolean"`、`"undefined"` 等字符串（历史遗留：`typeof null === "object"`）。' },
    ],
    variants: [
      {
        title: '混合 `+`、`-` 与 `NaN` 的隐式坑',
        scenario: '在纯 JS 里，字符串混入算术运算时 `+` 会拼接，而 `-`、`*` 会硬转成数字。',
        code: `console.log("12" + 3)
console.log("12" - 3)
console.log(Number("abc"))
console.log(Number.isNaN(Number("abc")))`,
        output: '123\n9\nNaN\ntrue',
        runnableJs: `console.log("12" + 3)
console.log("12" - 3)
console.log(Number("abc"))
console.log(Number.isNaN(Number("abc")))`,
        explanation: [
          '第 1 行只要 `+` 的一边是字符串，另一边的 `3` 也会被转成 `"3"` 后拼接成 `"123"`。',
          '第 2 行 `-` 没有拼接语义，强行把 `"12"` 转成数字后减 `3` 得 `9`。在 TypeScript 里直接写 `"12" - 3` 会直接被编译器报错拦截。',
          '第 3–4 行 `Number("abc")` 得 `NaN`（Not a Number）。注意检查 `NaN` 必须用 `Number.isNaN(x)`，因为 `NaN === NaN` 是 `false`。',
        ],
        takeaway: '涉及外部输入的文本一律先显式 `Number(...)` 并检查 `Number.isNaN(...)`，绝不依赖 `+`/`-` 自动猜测。',
      },
      {
        title: '让 TypeScript 检查类型而不是靠猜',
        scenario: '在 `price` 和 `label` 上用 `typeof` 核对运行时类型，再看看小数精度边界。',
        code: `const count = 3
const title = "红茶"
console.log(typeof count, typeof title)
console.log(0.1 + 0.2)
console.log((0.1 + 0.2).toFixed(2))`,
        output: 'number string\n0.30000000000000004\n0.30',
        runnableJs: `const count = 3
const title = "红茶"
console.log(typeof count, typeof title)
console.log(0.1 + 0.2)
console.log((0.1 + 0.2).toFixed(2))`,
        explanation: [
          '第 1–2 行没写冒号，TypeScript 仍自动推断出 `count: number`、`title: string`。',
          '第 4 行 `0.1 + 0.2` 不是正好 `0.3`，这是二进制浮点数的通用现象。算钱时应优先按“分”（整数）保存，只在展示时格式化。',
        ],
        takeaway: '金额计算尽量用整数“分”，展示时再除以 100 配合 `.toFixed(2)`（注意 `.toFixed` 返回的是字符串）。',
      },
    ],
    commonErrors: [
      {
        title: '把带引号的文字赋给 number 变量',
        wrongCode: `const price: number = "12"
console.log(price * 2)`,
        errorOrResult: `TS2322: Type 'string' is not assignable to type 'number'.`,
        why: '`price` 约定只能接收 `number`，而 `"12"` 是字符串字面量。若直接用 `node` 运行而不跑 `tsc`，JS 会悄悄按 `24` 算过去，掩盖类型错误。',
        fixCode: `const price: number = Number("12")
console.log(price * 2)`,
        fixNote: '如果确实从文字来源读数据，先用 `Number("12")` 转换再赋给 `number` 变量（并留意 `NaN`）。',
      },
    ],
    checks: [
      {
        id: 'ts-b-types-1',
        kind: 'choice',
        prompt: '下面哪一条关于 TypeScript 类型标注的说法是正确的？',
        options: [
          '写 `const n: number = input` 会在运行时自动把字符串转成数字',
          '`node file.ts` 运行时一定会自动拦住所有 TS 类型错误',
          '类型标注只用于检查期，运行前会被擦除，不会自动转换数据',
          '所有局部变量都必须手写 `: number` 或 `: string` 才能运行',
        ],
        answer: '类型标注只用于检查期，运行前会被擦除，不会自动转换数据',
        explain: 'TS 是静态类型检查层，既不会在运行时转换数据，Node 直跑 `.ts` 也只做类型擦除不做类型检查。',
      },
      {
        id: 'ts-b-types-2',
        kind: 'predict',
        prompt: '预测下面两行的输出：',
        code: `console.log("5" + 5)
console.log(Number("5") + 5)`,
        answer: '55\n10',
        explain: '第一行遇到字符串会拼接成 `"55"`；第二行先转成数字 `5`，再做加法得到 `10`。',
      },
    ],
    practices: [
      {
        level: '改错调试',
        prompt: '下面代码用 `.toFixed(2)` 格式化金额后再加 `5` 元运费，结果变成了 `"12.505"`。修复它并让总价输出 `17.50`。',
        starterCode: `const subtotal = 12.5
const shown = subtotal.toFixed(2)
console.log(shown + 5)`,
        hint: '`.toFixed(2)` 返回的是什么类型？应该在相加前调用还是相加后调用？',
        solutionCode: `const subtotal = 12.5
const total = subtotal + 5
console.log(total.toFixed(2))`,
        answer: '先用数字做加法得到 `17.5`，最后展示时再调 `.toFixed(2)` 输出 `"17.50"`。',
        verifyCriteria: ['加法运算发生在 number 之间', '最终输出 17.50'],
      },
      {
        level: '动手编写',
        prompt: '把字符串 `"1990"`（分）转成数字，加 `500` 分运费后，按元输出两位小数字符串（如 `24.90`）。',
        solutionCode: `const rawCents: string = "1990"
const totalCents: number = Number(rawCents) + 500
console.log((totalCents / 100).toFixed(2))`,
        answer: '输出 `24.90`。',
        verifyCriteria: ['先转数字再计算', '全程以整数分计算，最后一步才转为元并格式化'],
      },
    ],
    video: videoPart('ts', 3, '类型声明'),
    watchFor: '如需补充听讲，可对照视频看变量名、类型标注与初始值的位置。',
    exercise: '把 `price` 右侧的 `12` 改成 `"12"`。编辑器为什么会提示类型不对？',
    answer: '引号把数字变成了字符串，而 `price` 要求 `number`（触发 `TS2322`）。去掉引号或写 `Number("12")` 才会得到数字。',
  },
  {
    id: 'strings',
    title: '模板字符串与常用方法',
    question: '要把品名、杯数和总价拼成一句小票文案，还想去掉用户输入的多余空格，怎么做最清爽？',
    goal: '用反引号模板字符串替代繁琐的 `+` 拼接，掌握 `trim`、`slice`、`includes`、`replace`、`split` 等高频字符串方法。',
    code: `const rawName = "  乌龙茶  "
const cleanName = rawName.trim()
const cups = 2
const total = 12 * cups
console.log(\`\${cleanName} × \${cups} = \${total} 元\`)`,
    output: '乌龙茶 × 2 = 24 元',
    runnableJs: `const rawName = "  乌龙茶  "
const cleanName = rawName.trim()
const cups = 2
const total = 12 * cups
console.log(\`\${cleanName} × \${cups} = \${total} 元\`)`,
    mentalModel: [
      'JS/TS 里字符串是**不可变的**：你调用 `rawName.trim()` 或 `.toUpperCase()` 时，原来的 `rawName` 一个字符都不会变，而是返回一个全新的字符串，所以必须把返回值接进新变量里。',
      '拼接变量时，反引号模板字符串 `你好，${name}` 比 `"你好，" + name + "！"` 可读性高得多，还支持直接跨行书写；只有单纯写固定文字时才用普通引号。',
    ],
    explanation: [
      '第 1 行模拟用户在表单里多打了前后空格，直接展示或比较 `"  乌龙茶  " === "乌龙茶"` 会出问题。',
      '第 2 行调用 `.trim()` 去掉首尾空白，返回一个新字符串 `"乌龙茶"`，`rawName` 自身依然保留空格。',
      '第 5 行使用反引号包住整段文案，`${...}` 里面可以放任意变量或表达式，运行完会自动转成文字嵌入该位置。',
    ],
    trace: {
      columns: ['表达式', '返回值', '原字符串是否改变'],
      rows: [
        ['rawName.trim()', '"乌龙茶"', '否，仍带空格'],
        ['"Tea".toLowerCase()', '"tea"', '否'],
        ['"a,b,c".split(",")', '["a", "b", "c"]', '否'],
        ['"2026-12".slice(0, 4)', '"2026"', '否'],
      ],
    },
    syntaxNotes: [
      { label: '模板字符串 vs +', detail: '含变量或换行时优先用反引号模板字符串（里面写 `${a}-${b}`）；注意 `${}` 写进普通引号 `""` 里不会插值，只会原样输出字符。' },
      { label: 'replace vs replaceAll', detail: '`str.replace("-", "/")` 只替换**第一个**匹配项；全部替换用 `replaceAll` 或带 `g` 标志的正则。' },
      { label: 'length 与下标', detail: '`"乌龙茶".length` 是 `3`；`"a,b".includes(",")` 返回布尔值，用来判断子串比 `indexOf(...) !== -1` 更清晰。' },
    ],
    variants: [
      {
        title: '解析一行 CSV 风格记录',
        scenario: '处理日志、导出的订单行或标签列表时，经常先去空格、再按逗号切开。',
        code: `const line = " paid , ORD-042 , 36 "
const parts = line.split(",")
const status = parts[0].trim().toUpperCase()
const id = parts[1].trim()
console.log(\`\${id} -> \${status}\`)
console.log(id.startsWith("ORD-"), id.slice(4))`,
        output: 'ORD-042 -> PAID\ntrue 042',
        runnableJs: `const line = " paid , ORD-042 , 36 "
const parts = line.split(",")
const status = parts[0].trim().toUpperCase()
const id = parts[1].trim()
console.log(\`\${id} -> \${status}\`)
console.log(id.startsWith("ORD-"), id.slice(4))`,
        explanation: [
          '第 2 行 `split(",")` 把一行文字切成数组；因为逗号两侧带空格，后面读取字段时链式接 `.trim()` 清洗。',
          '第 6 行 `startsWith("ORD-")` 用来检验前缀，`slice(4)` 从下标 `4` 一直切到末尾取出纯编号 `"042"`。',
        ],
        takeaway: '处理外部文本时，养成“先 `trim()` 再判断/切分/转换”的固定动作。',
      },
      {
        title: '补齐位数与多行文本',
        scenario: '生成订单流水号或小票标题时，常用 `padStart` 把 `7` 补成 `"007"`。',
        code: `const seq = String(7).padStart(3, "0")
const code = \`NO-\${seq}\`
console.log(code)
console.log("2026-01-01".replaceAll("-", "/"))`,
        output: 'NO-007\n2026/01/01',
        runnableJs: `const seq = String(7).padStart(3, "0")
const code = \`NO-\${seq}\`
console.log(code)
console.log("2026-01-01".replaceAll("-", "/"))`,
        explanation: [
          '第 1 行先用 `String(7)` 转成字符串，再用 `padStart(3, "0")` 在左侧补零到长度 3。',
          '第 4 行用 `replaceAll` 替换全部连字符；如果写成 `replace("-", "/")`，结果会变成 `"2026/01-01"`，只改了第一个。',
        ],
        takeaway: '字符串方法几乎都不会修改原值，记得接收返回值。',
      },
    ],
    commonErrors: [
      {
        title: '把 ${} 误写进双引号，且忘了接收 trim() 返回值',
        wrongCode: `const name = "  茶  "
name.trim()
console.log("品名：\${name}")`,
        errorOrResult: `输出：品名：\${name}（既没插值，name 也仍保留空格）`,
        why: '`${}` 只在反引号模板字符串里生效；并且 `name.trim()` 不会就地修改 `name`，直接丢弃返回值等于白调。',
        fixCode: `const raw = "  茶  "
const name = raw.trim()
console.log(\`品名：\${name}\`)`,
        fixNote: '把 `trim()` 的结果存进变量，并用反引号包住含 `${}` 的模板。',
      },
    ],
    checks: [
      {
        id: 'ts-b-str-1',
        kind: 'choice',
        prompt: '执行 `"2026-12-24".replace("-", "/")` 得到什么？',
        options: ['"2026/12/24"', '"2026/12-24"', '"2026-12/24"', '修改原字符串并无返回值'],
        answer: '"2026/12-24"',
        explain: '传普通字符串给 `replace` 只会替换第一次出现的匹配项；全部替换需要用 `replaceAll`。',
      },
      {
        id: 'ts-b-str-2',
        kind: 'predict',
        prompt: '预测下面两行的输出：',
        code: `const tag = "  Vip  ".trim().toLowerCase()
console.log(tag)
console.log(tag.includes("ip"))`,
        answer: 'vip\ntrue',
        explain: '先去空格再转小写得到 `"vip"`，其中包含子串 `"ip"`，因此第二行打印 `true`。',
      },
    ],
    practices: [
      {
        level: '改错调试',
        prompt: '下面的邮箱清洗脚本打印 `"  ADMIN@SHOP.COM  "` 而不是 `"admin@shop.com"`，修复它。',
        starterCode: `const email = "  ADMIN@SHOP.COM  "
email.trim()
email.toLowerCase()
console.log(email)`,
        hint: '字符串不可变，每一次调用都返回新字符串。',
        solutionCode: `const rawEmail = "  ADMIN@SHOP.COM  "
const email = rawEmail.trim().toLowerCase()
console.log(email)`,
        answer: '通过链式调用接住返回值，输出 `admin@shop.com`。',
        verifyCriteria: ['输出不含首尾空格', '全部为小写'],
      },
      {
        level: '动手编写',
        prompt: '给定手机号 `"13812345678"`，用 `slice` 拼出脱敏字符串 `"138****5678"`。',
        solutionCode: `const phone = "13812345678"
console.log(\`\${phone.slice(0, 3)}****\${phone.slice(-4)}\`)`,
        answer: '输出 `138****5678`。',
        verifyCriteria: ['前 3 位使用 `slice(0, 3)`', '后 4 位使用 `slice(-4)` 或 `slice(7)`'],
      },
    ],
    video: videoPart('js', 134, '字符串与常用方法对照'),
    watchFor: '如需补充听讲，可对照视频看字符串与常用方法的链式调用。',
    exercise: '`"茶".padStart(3, " ")` 的 `length` 是多少？',
    answer: '`3`。它在 `"茶"` 前面补了 2 个空格，总长度达到 3。',
  },
  {
    id: 'compare',
    title: '比较与布尔值',
    question: '满 30 元就免运费，正好 30 元能免吗？怎么把这个问题写成代码？',
    goal: '能用 `===` / `!==` / `>` / `>=` 准确表达边界条件，并彻底避开 `==` 隐式转换和字符串字典序陷阱。',
    code: `const total = 30
const free: boolean = total >= 30
console.log(free)
console.log(total > 30)
console.log(total === 30)`,
    output: 'true\nfalse\ntrue',
    runnableJs: `const total = 30
const free = total >= 30
console.log(free)
console.log(total > 30)
console.log(total === 30)`,
    runnableNote: STRIP_NOTE,
    mentalModel: [
      '比较表达式的结果是一种只有两个取值的新类型——**布尔值（`boolean`）**：`true`（成立）或 `false`（不成立）。后面所有的 `if` 和 `while`，本质上都是在等一个布尔值。',
      '两条铁律：**1. 相等判断一律用三个等号 `===` 和 `!==`**（绝不用 `==`，它会偷偷做类型转换）；**2. 边界题永远代入临界值测一遍**（“满 30”要测 29、30、31 三个数）。',
    ],
    explanation: [
      '第 1 行是边界金额 `30`。第 2 行把比较结果存进布尔变量 `free`，说明比较运算本身就产生值，不需要硬塞进 `if` 里才能用。',
      '第 2 行 `>=` 包含相等，所以 `free` 为 `true`；第 4 行 `>` 不含相等，得到 `false`；第 5 行 `===` 同时检查类型和值是否完全一致，得到 `true`。',
      '别把单个 `=`（赋值）和 `===`（比较）混淆：TypeScript 会在条件判断里帮你拦截大多数误写。',
    ],
    trace: {
      columns: ['total', 'total > 30', 'total >= 30',],
      rows: [
        ['29', 'false', 'false'],
        ['30（边界）', 'false', 'true'],
        ['31', 'true', 'true'],
      ],
    },
    syntaxNotes: [
      { label: '=== vs ==', detail: '`"0" == 0` 和 `"" == false` 在 `==` 下居然是 `true`，隐患极大；统一用 `===` 与 `!==`。' },
      { label: '不要连写比较', detail: 'JS/TS 不支持 `10 <= x <= 20`（会先算成布尔值再和 20 比），必须写成 `x >= 10 && x <= 20`。' },
      { label: '字符串比大小', detail: '`"10" < "2"` 是 `true`！因为字符串按字符编码逐位比较，`"1"` 小于 `"2"`。比数值前必须先转 `number`。' },
    ],
    variants: [
      {
        title: '字符串比较与区间判断陷阱',
        scenario: '比版本号、价格文本或分数区间时，最容易踩到两个坑：没转数字就比大小、以及像数学一样连写比较。',
        code: `console.log("10" < "2")
console.log(Number("10") < Number("2"))
const score = 85
console.log(score >= 80 && score < 90)`,
        output: 'true\nfalse\ntrue',
        runnableJs: `console.log("10" < "2")
console.log(Number("10") < Number("2"))
const score = 85
console.log(score >= 80 && score < 90)`,
        explanation: [
          '第 1 行逐位对比首字符 `"1"` 与 `"2"`，所以 `"10"` 被判成“小于”`"2"`；第 2 行转数字后才得到正确结果 `false`。',
          '第 4 行展示了正确的区间写法：用 `&&` 连接两个独立比较，不要写 `80 <= score < 90`。',
        ],
        takeaway: '做数值比较前先确认两边都是 `number`，写区间用 `&&` 拆成两次比较。',
      },
      {
        title: '用 !== 与 === 检查状态值',
        scenario: '判断订单状态是不是待支付或是否已经为空，用语义明确的布尔变量名让条件像人话一样可读。',
        code: `const status = "pending"
const isPending = status === "pending"
const needsAction = status !== "cancelled"
console.log(isPending, needsAction)`,
        output: 'true true',
        runnableJs: `const status = "pending"
const isPending = status === "pending"
const needsAction = status !== "cancelled"
console.log(isPending, needsAction)`,
        explanation: [
          '给布尔变量起 `is...`、`has...`、`can...` 或 `needs...` 前缀，后面读到 `if (isPending)` 立刻知道它在问什么。',
        ],
        takeaway: '把复杂比较先命名成 `isFreeShipping` 这样的布尔常量，条件逻辑会清晰很多。',
      },
    ],
    commonErrors: [
      {
        title: '用 === 跨类型比较数字和字符串',
        wrongCode: `const total: number = 30
console.log(total === "30")`,
        errorOrResult: `TS2367: This comparison appears to be unintentional because the types 'number' and 'string' have no overlap.`,
        why: 'TypeScript 发现两边类型完全不重叠，恒为 `false`，直接替你提前报出可能是表单字符串忘转数字的 bug。',
        fixCode: `const total: number = 30
console.log(total === Number("30"))`,
        fixNote: '确保比较双方处于同一类型再使用 `===`。',
      },
    ],
    checks: [
      {
        id: 'ts-b-cmp-1',
        kind: 'choice',
        prompt: '在 JavaScript 中，下面哪个表达式的结果是 `true`？',
        options: ['"10" > "2"', '10 === "10"', '"10" < "2"', 'NaN === NaN'],
        answer: '"10" < "2"',
        explain: '字符串按字典序逐字符比较，首字符 `"1"` 排在 `"2"` 之前，所以 `"10" < "2"` 为 `true`。',
      },
      {
        id: 'ts-b-cmp-2',
        kind: 'predict',
        prompt: '预测下面两行的输出：',
        code: `const x = 15
console.log(x >= 15)
console.log(x !== 15)`,
        answer: 'true\nfalse',
        explain: '`>=` 包含相等所以为 `true`；`!==` 问“不等于吗”，15 等于 15 所以为 `false`。',
      },
    ],
    practices: [
      {
        level: '读码预测',
        prompt: '判断 `const ok = 29 >= 30; console.log(ok, 29 < 30)` 的输出。',
        hint: '分别求 `>=` 和 `<`。',
        answer: '输出 `false true`。29 不满 30，小于 30。',
        verifyCriteria: ['正确区分 >= 和 < 的临界值'],
      },
      {
        level: '动手编写',
        prompt: '给定 `age = 18`，写布尔变量 `isAdult`（满 18）和 `isTeen`（13 到 19 岁含两端），并打印它们。',
        solutionCode: `const age = 18
const isAdult = age >= 18
const isTeen = age >= 13 && age <= 19
console.log(isAdult, isTeen)`,
        answer: '输出 `true true`。',
        verifyCriteria: ['使用 `>=` 和 `<=`', '区间使用 `&&` 连接而不是连写'],
      },
    ],
    video: videoPart('js', 22, '比较运算符'),
    watchFor: '如需补充听讲，可对照视频看 `===`、`==` 与大小比较的差异。',
    exercise: '把初始金额改成 `29`，再预测三行输出。',
    answer: '三行都是 `false`。29 小于 30，也不等于 30。',
  },
  {
    id: 'logic',
    title: '逻辑运算、真假值与短路',
    question: '“满 30 元，并且是会员（或使用了免邮券）才免运费”，怎么把多条条件组合起来而不出错？',
    goal: '掌握 `&&`、`||`、`!` 的真值规律、优先级和短路行为，认清 JS 里的 6 个常见假值（falsy）。',
    code: `const total = 25
const isMember = true
const hasCoupon = false
const free = total >= 30 || (isMember && hasCoupon)
console.log(free, !hasCoupon)`,
    output: 'false true',
    runnableJs: `const total = 25
const isMember = true
const hasCoupon = false
const free = total >= 30 || (isMember && hasCoupon)
console.log(free, !hasCoupon)`,
    mentalModel: [
      '`&&`（并且）要求**两边都为真**；`||`（或者）要求**至少一边为真**；`!`（取反）把真变假、假变真。',
      '更重要的是**短路求值**：JS 从左往右算，只要左边已经能决定最终结果，就**根本不会执行右边**。比如 `user !== null && user.isVip`，当 `user` 为 `null` 时右边不会执行，避免了报错崩溃。',
    ],
    explanation: [
      '第 4 行把“满 30 元”和“是会员且有免邮券”用 `||` 连在一起。括号明确告诉读者（也告诉编译器）哪两条先绑定。',
      '逐项代入：`total >= 30` 是 `false`，所以继续看右边；`isMember && hasCoupon` 是 `true && false`，结果也是 `false`，因此 `free` 为 `false`。',
      '第 5 行 `!hasCoupon` 对 `false` 取反，得到 `true`。',
      '在 JS/TS 里，`&&` 和 `||` 其实会**返回决定结果的那个操作数本身**（不一定是布尔值！）。例如 `"" || "默认"` 返回 `"默认"`，但 `0 || 10` 也会误返回 `10`——下一批课会专门讲怎么用 `??` 修复这个坑。',
    ],
    trace: {
      columns: ['表达式', '左侧', '是否执行右侧 / 结果'],
      rows: [
        ['false && check()', 'false', '短路跳过 → false'],
        ['true || check()', 'true', '短路跳过 → true'],
        ['"茶" || "默认"', '"茶"（真值）', '跳过 → "茶"'],
        ['0 || 10', '0（假值！）', '继续看右 → 10'],
      ],
    },
    syntaxNotes: [
      { label: 'JS 的假值（falsy）', detail: '只有 `false`、`0`、`-0`、`0n`、`""`、`null`、`undefined`、`NaN`；注意空数组 `[]` 和空对象 `{}` 都是**真值**！' },
      { label: '优先级', detail: '`!` > `&&` > `||`。混用 `&&` 和 `||` 时一律加圆括号，绝不赌记忆。' },
      { label: '&& 与 || 的选择', detail: '做条件判断时用于组合布尔表达式；给缺省值时别再用 `||`（会误吞 `0` 和 `""`），优先用 `??`。' },
    ],
    variants: [
      {
        title: '用短路保护避免访问空值或除以零',
        scenario: '在算平均值或读字段前，利用 `&&` 左侧为假即停止的特性先做守卫。',
        code: `const count = 0
const sum = 100
const hasItems = count > 0 && sum / count > 10
console.log(hasItems)
const list = []
console.log(Boolean(list), list.length > 0)`,
        output: 'false\ntrue false',
        runnableJs: `const count = 0
const sum = 100
const hasItems = count > 0 && sum / count > 10
console.log(hasItems)
const list = []
console.log(Boolean(list), list.length > 0)`,
        explanation: [
          '第 3 行先检查 `count > 0`，为假后直接短路返回 `false`，后面的 `sum / count` 压根不会被算。',
          '第 6 行验证了一个极常见误区：空数组 `[]` 在布尔判断里是 `true`！要判断“有没有元素”，必须写 `list.length > 0`。',
        ],
        takeaway: '判断数组是否为空用 `.length > 0`，不要写 `if (list)`。',
      },
      {
        title: '括号如何改变 && 与 || 的结果',
        scenario: '同一组三个布尔值，只因有没有括号，放行条件就会完全不同。',
        code: `console.log(false && true || true)
console.log(false && (true || true))`,
        output: 'true\nfalse',
        runnableJs: `console.log(false && true || true)
console.log(false && (true || true))`,
        explanation: [
          '第 1 行因为 `&&` 优先级更高，先算 `(false && true)` 得 `false`，再和 `true` 做 `||`，结果变成 `true`。',
          '第 2 行加上括号后先算右边得 `true`，再与开头的 `false` 做 `&&`，直接短路为 `false`。',
        ],
        takeaway: '混用 `&&` 和 `||` 时，用括号把业务意图写死。',
      },
    ],
    commonErrors: [
      {
        title: '用 || 给数字折扣提供默认值，误吞合法的 0',
        wrongCode: `const discount = 0
const applied = discount || 10
console.log(applied)`,
        errorOrResult: `输出：10（合法的 0 元优惠被错误覆盖成 10 元）`,
        why: '`0` 在 `||` 眼里是假值，所以表达式继续返回右侧的 `10`。',
        fixCode: `const discount = 0
const applied = discount ?? 10
console.log(applied)`,
        fixNote: '换成空值合并 `??` 后，只有在左侧为 `null` 或 `undefined` 时才取默认值。',
      },
    ],
    checks: [
      {
        id: 'ts-b-logic-1',
        kind: 'choice',
        prompt: '下面哪个值在 JS/TS 的 `if (...)` 条件判断里会被当成 **true（真值）**？',
        options: ['0', '""（空字符串）', '[]（空数组）', 'NaN'],
        answer: '[]（空数组）',
        explain: '空数组 `[]` 和空对象 `{}` 在 JS 里都是真值；判断数组是否为空必须检查 `arr.length > 0`。',
      },
      {
        id: 'ts-b-logic-2',
        kind: 'predict',
        prompt: '写出下面两行的控制台输出：',
        code: `console.log(!"")
console.log(false && (true || true))`,
        answer: 'true\nfalse',
        explain: '空字符串是假值，`!""` 取反得 `true`；第二行括号内为 `true`，但与左侧 `false` 相与后为 `false`。',
      },
    ],
    practices: [
      {
        level: '读码预测',
        prompt: '输入 `age = 65`、`isStudent = false`，`const halfPrice = age < 18 || age >= 60 || isStudent` 的结果是什么？如果误把最后一个 `||` 写成 `&&` 呢？',
        hint: '注意 `&&` 的优先级高于 `||`。',
        answer: '原式为 `true`。如果误写成 `age < 18 || age >= 60 && isStudent`，会先算 `true && false` 得 `false`，最终变成 `false`！',
        verifyCriteria: ['能按优先级正确拆解 `&&` 和 `||`'],
      },
      {
        level: '动手编写',
        prompt: '写一条免运判断：`isVip` 为真，或（`total >= 30` 且未超出配送范围 `!outOfRange`）。用 `total = 35, isVip = false, outOfRange = true` 测试。',
        solutionCode: `const total = 35
const isVip = false
const outOfRange = true
const free = isVip || (total >= 30 && !outOfRange)
console.log(free)`,
        answer: '输出 `false`，因为超出配送范围且不是 VIP。',
        verifyCriteria: ['混用 `||` 和 `&&` 时加了圆括号', '对 `outOfRange` 使用 `!` 取反'],
      },
    ],
    video: videoPart('js', 22, '逻辑与比较运算符'),
    watchFor: '如需补充听讲，可对照视频看 `&&`、`||`、`!` 的真值规律。',
    exercise: '`console.log("0" && "ok")` 会输出什么？',
    answer: '输出 `"ok"`。带引号的 `"0"` 是非空字符串（真值），所以 `&&` 会继续求值并返回右侧的 `"ok"`。',
  },
  {
    id: 'if',
    title: '条件判断 if 与 else',
    question: '满 30 元免配送费，否则收 5 元。如何只执行其中一条规则，并让 TypeScript 确保变量一定被赋值？',
    goal: '写清楚互斥的 `if / else` 分支，理解 TypeScript 的明确赋值检查（为什么漏写 `else` 会报 `TS2454`），并学会什么时候用 `let` 默认值或提前返回。',
    code: `const total = 24
let fee: number
if (total >= 30) {
  fee = 0
} else {
  fee = 5
}
console.log(total + fee)`,
    output: '29',
    runnableJs: `const total = 24
let fee
if (total >= 30) {
  fee = 0
} else {
  fee = 5
}
console.log(total + fee)`,
    runnableNote: STRIP_NOTE,
    mentalModel: [
      '把 `if / else` 想成铁路的**道岔**：一列程序开到第 3 行，根据条件只可能扳向 `if` 或 `else` **其中一条轨道**，两条都执行完后会在第 7 行右花括号后重新汇合到主轨道。',
      '再看第 2 行的 TypeScript 门禁：写 `let fee: number` 而不给初始值时，TypeScript 会沿每一条可能的轨道做**明确赋值分析（definite assignment analysis）**。只有证明“无论走哪条路，到达第 8 行前 `fee` 都肯定被赋过值”，编译器才会放行；只要漏写 `else`，哪怕你觉得不会走到，它也会直接报 `TS2454`。',
    ],
    explanation: [
      '第 2 行只声明 `fee` 是数字、暂不赋初值。因为第 3–7 行是完整的 `if / else` 双分支，两条轨道都给 `fee` 赋了数字，所以 TypeScript 允许第 8 行安全读取它。',
      '第 3 行检查 `total >= 30`：`24 >= 30` 为 `false`，程序直接跳过第 4 行，进入第 5–7 行的 `else` 分支执行 `fee = 5`。',
      '第 8 行在两对花括号之外，属于**汇合后的公共路径**，不管刚才走了哪条路都会执行。于是 `24 + 5` 打印出 `29`。',
      '实际工程里还有一种更常见的写法：先写 `let fee = 5` 作为默认运费，只用一个单分支 `if (total >= 30) { fee = 0 }` 覆盖它。**决策规则**：两种结果平权、都不像“默认情况”时用 `if / else`；有明确默认值且只是特殊情况例外时，用“默认值 + 单 `if`”代码更短更不容易漏分支。',
    ],
    trace: {
      columns: ['total', '走哪条轨道', 'fee 与最终输出'],
      rows: [
        ['24', 'else 分支（第 6 行）', 'fee = 5 → 输出 29'],
        ['29', 'else 分支（第 6 行）', 'fee = 5 → 输出 34'],
        ['30（临界）', 'if 分支（第 4 行）', 'fee = 0 → 输出 30'],
        ['45', 'if 分支（第 4 行）', 'fee = 0 → 输出 45'],
      ],
    },
    syntaxNotes: [
      { label: 'if / else vs 默认值 + 单 if', detail: '两条分支互斥且同等重要时用 `if / else`（配合 TS 查漏）；有明显兜底值时写 `let fee = 5; if (total >= 30) fee = 0`。' },
      { label: '花括号作用域', detail: '在 `if { ... }` 里面声明的 `const`/`let` 外面访问不到；需要在汇合后继续使用的值，必须在 `if` 之前声明。' },
      { label: '别省略花括号', detail: '单行 `if` 虽可省略 `{}`，但后续加一行日志时极易误放在分支外，统一保留花括号最安全。' },
      { label: 'TS2454 明确赋值', detail: '如果 `let fee: number` 没给初始值且漏写 `else`，`tsc --noEmit` 会报错，而 `node` 运行时只会悄悄变成 `NaN`（`24 + undefined`）。' },
    ],
    variants: [
      {
        title: '默认值 + 单分支 if（更简练）',
        scenario: '绝大多数订单都要收 5 元运费，只有满 30 元是例外免邮。',
        code: `const total = 30
let fee = 5
if (total >= 30) {
  fee = 0
}
console.log(\`商品 \${total}，运费 \${fee}，应付 \${total + fee}\`)`,
        output: '商品 30，运费 0，应付 30',
        runnableJs: `const total = 30
let fee = 5
if (total >= 30) {
  fee = 0
}
console.log(\`商品 \${total}，运费 \${fee}，应付 \${total + fee}\`)`,
        explanation: [
          '第 2 行直接给出默认运费 `5`，TypeScript 自动推断 `fee` 是 `number` 且已经初始化。',
          '第 3–5 行只在满额时把运费改写为 `0`。读代码的人一眼就抓住“默认收费，满足条件才免”。',
        ],
        takeaway: '能先给安全默认值时，少写一层 `else` 可以降低阅读负担，也彻底避免未初始化变量。',
      },
      {
        title: '阶梯规则：if / else if / else（顺序决定对错）',
        scenario: '满 50 元免运费，满 30 元收 2 元，其余收 5 元。60 元同时满足两条门槛！',
        code: `const total = 60
let fee: number
if (total >= 50) {
  fee = 0
} else if (total >= 30) {
  fee = 2
} else {
  fee = 5
}
console.log(\`总额 \${total}，运费 \${fee}\`)`,
        output: '总额 60，运费 0',
        runnableJs: `const total = 60
let fee
if (total >= 50) {
  fee = 0
} else if (total >= 30) {
  fee = 2
} else {
  fee = 5
}
console.log(\`总额 \${total}，运费 \${fee}\`)`,
        explanation: [
          '`if / else if / else` **从上往下匹配，命中第一条后就会跳过后面所有分支**。',
          '因为 `60 >= 50` 成立，第 4 行把 `fee` 设为 `0`，第 5 行再也不会检查。',
          '如果把顺序写反（先判 `total >= 30`），那么 `60` 元的订单会被第一条接走，错收 `2` 元！',
        ],
        takeaway: '写 `else if` 阶梯条件时，条件重叠就必须**把更严格/更高的门槛放前面**。',
      },
      {
        title: '提前校验：卫语句避免深层嵌套',
        scenario: '判断库存和余额之前，先拦住不合法的购买数量，让主逻辑保持扁平。',
        code: `function checkOrder(count: number, stock: number): string {
  if (count <= 0) {
    return "数量必须大于 0"
  }
  if (count > stock) {
    return "库存不足"
  }
  return "可以下单"
}
console.log(checkOrder(0, 5))
console.log(checkOrder(6, 5))
console.log(checkOrder(2, 5))`,
        output: '数量必须大于 0\n库存不足\n可以下单',
        runnableJs: `function checkOrder(count, stock) {
  if (count <= 0) {
    return "数量必须大于 0"
  }
  if (count > stock) {
    return "库存不足"
  }
  return "可以下单"
}
console.log(checkOrder(0, 5))
console.log(checkOrder(6, 5))
console.log(checkOrder(2, 5))`,
        runnableNote: STRIP_NOTE,
        explanation: [
          '函数里每遇到一个非法条件就直接 `return`，相当于把错误情况挡在门外，剩下的代码不必包进三层 `if { if { if { ... } } }` 里。',
          '每一条拦截规则彼此独立，删改某条规则时不会误伤其他缩进层级。',
        ],
        takeaway: '在函数里处理多种异常情况时，优先写扁平的早返回（卫语句），少写套娃式 `else`。',
      },
    ],
    commonErrors: [
      {
        title: '漏写 else 导致 TS2454 与运行时 NaN',
        wrongCode: `const total = 24
let fee: number
if (total >= 30) {
  fee = 0
}
console.log(total + fee)`,
        errorOrResult: `TS2454: Variable 'fee' is used before being assigned.\n（如果绕过 tsc 用 node 直跑：24 + undefined = NaN）`,
        why: '当 `total < 30` 时程序跳过了 `if`，没有任何地方给 `fee` 赋值。TypeScript 在检查期就发现了这条漏网轨道。',
        fixCode: `const total = 24
let fee: number
if (total >= 30) {
  fee = 0
} else {
  fee = 5
}
console.log(total + fee)`,
        fixNote: '补全 `else` 分支，或在声明处直接赋默认值 `let fee = 5`。',
      },
      {
        title: '在 if 内声明变量，想在 if 外读取',
        wrongCode: `const total = 24
if (total >= 30) {
  const fee = 0
} else {
  const fee = 5
}
console.log(total + fee)`,
        errorOrResult: `ReferenceError: fee is not defined`,
        why: '`const`/`let` 只在它所在的那一对花括号 `{}` 内有效，离开分支后 `fee` 就看不见了。',
        fixCode: `const total = 24
let fee = 5
if (total >= 30) {
  fee = 0
}
console.log(total + fee)`,
        fixNote: '把后续还要读取的变量提前声明在 `if` 外层作用域。',
      },
    ],
    checks: [
      {
        id: 'ts-b-if-1',
        kind: 'choice',
        prompt: '在 `let fee: number; if (total >= 30) { fee = 0 } console.log(total + fee)` 中，如果跳过 `tsc` 直接用 `node` 运行（`total = 24`），会输出什么？',
        options: ['编译报错直接退出', '24', '29', 'NaN'],
        answer: 'NaN',
        explain: 'Node 直跑 `.ts` 不做类型检查；`fee` 没被赋值所以是 `undefined`，`24 + undefined` 会算出 `NaN`。',
      },
      {
        id: 'ts-b-if-2',
        kind: 'predict',
        prompt: '如果把 `else if` 顺序写反，下面代码会打印多少？',
        code: `const total = 60
let fee = 5
if (total >= 30) {
  fee = 2
} else if (total >= 50) {
  fee = 0
}
console.log(fee)`,
        answer: '2',
        explain: '60 先命中了第一条 `total >= 30`，因此直接跳过后面的 `else if (total >= 50)`，错收 2 元。',
      },
    ],
    practices: [
      {
        level: '读码预测',
        prompt: '分别代入 `score = 92`、`80`、`59`，写出下面代码的输出：',
        starterCode: `function grade(score: number): string {
  if (score >= 90) return "A"
  if (score >= 75) return "B"
  if (score >= 60) return "C"
  return "D"
}`,
        hint: '按顺序检查第一个成立的 `return`。',
        answer: '依次返回 `"A"`、`"B"`、`"D"`。注意 80 不满足 `>= 90`，落到第二条 `>= 75` 就直接返回 `"B"` 了。',
        verifyCriteria: ['正确给出 92、80、59 三个边界的输出'],
      },
      {
        level: '改错调试',
        prompt: '下面的优惠判断让 `>= 200` 的订单只减了 10 元而不是 40 元，请修复它并验证 100、200、50 三种金额。',
        starterCode: `const amount = 200
let off = 0
if (amount >= 100) {
  off = 10
} else if (amount >= 200) {
  off = 40
}
console.log(amount - off)`,
        hint: '把更高的门槛放到最前面。',
        solutionCode: `const amount = 200
let off = 0
if (amount >= 200) {
  off = 40
} else if (amount >= 100) {
  off = 10
}
console.log(amount - off)`,
        answer: '调换两个分支顺序后，200 输出 `160`，100 输出 `90`，50 输出 `50`。',
        verifyCriteria: ['高门槛条件在前', '100/200/50 三个结果都正确'],
      },
      {
        level: '动手编写',
        prompt: '编写分档运费计算：输入 `total`（商品金额）和 `isMember`（布尔值）。规则：会员一律免运费；非会员满 50 免邮，满 30 收 2 元，其余收 5 元。',
        solutionCode: `function calcShipping(total: number, isMember: boolean): number {
  if (isMember || total >= 50) {
    return 0
  }
  if (total >= 30) {
    return 2
  }
  return 5
}
console.log(calcShipping(10, true))
console.log(calcShipping(50, false))
console.log(calcShipping(35, false))
console.log(calcShipping(20, false))`,
        answer: '依次输出 `0`、`0`、`2`、`5`。',
        verifyCriteria: ['覆盖会员、满 50、满 30、不足 30 四种分支', '优先使用卫语句或从高到低排列条件'],
      },
    ],
    video: videoPart('js', 25, 'if 双分支语句'),
    watchFor: '如需补充听讲，可对照视频看花括号范围与双分支执行流。',
    exercise: '把金额改成 `30`，分别使用 `>=` 和 `>`。哪一次多收了钱？',
    answer: '用 `>` 时会走到 `else`，收 `35` 元。使用 `>=` 才符合满 30 免运费的要求。',
  },
];

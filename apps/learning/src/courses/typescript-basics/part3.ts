import type { BasicLesson } from '../types';
import { videoPart } from '../videos';

const STRIP_NOTE = '试跑台运行的是去掉类型标注后的等价 JS；类型检查请在本地执行 `npx tsc --noEmit` 或看下方报错对照。';

export const typescriptBasicsPart3: readonly BasicLesson[] = [
  {
    id: 'object',
    title: '对象与属性',
    question: '一条商品记录既有品名又有价格，怎样打包在一起，让每个值都自带名字？',
    goal: '用对象字面量表达一条结构化记录，掌握点号/方括号读取、可选属性、解构与浅拷贝更新。',
    code: `const tea = { name: "茶", price: 12 }
console.log(tea.name)
tea.price = 10
console.log(tea.price * 2)`,
    output: '茶\n20',
    runnableJs: `const tea = { name: "茶", price: 12 }
console.log(tea.name)
tea.price = 10
console.log(tea.price * 2)`,
    mentalModel: [
      '数组按**位置**（0、1、2）找数据，适合“同一种东西排成一队”；对象按**名字**（`name`、`price`）找数据，适合“一条记录包含多种不同含义的字段”。',
      '为什么 `const tea = ...` 之后第 3 行还能改 `tea.price = 10`？因为 `const` 锁住的是“变量 `tea` 指向哪个对象”，不锁对象内部的属性。想连属性也禁止改写，需要用 TypeScript 的 `readonly` 或 `as const`。',
    ],
    explanation: [
      '第 1 行用花括号创建对象，`name` 和 `price` 是属性名（键），冒号右边是对应值。TypeScript 自动推断它的形状是 `{ name: string; price: number }`。',
      '第 2 行用点号 `tea.name` 读取属性值；如果属性名存在变量 `key` 里，则改用方括号 `tea[key]`。',
      '第 3 行把 `tea.price` 从 `12` 改为 `10`；如果误写成 `tea.price = "10"`，TypeScript 会直接报 `TS2322`。',
      '第 4 行读取改价后的 `10`，乘以 `2` 输出 `20`。',
    ],
    syntaxNotes: [
      { label: '对象 vs 数组', detail: '一条商品/订单/用户用对象 `{ id, name, price }`；多条订单列表用数组 `Order[]`。' },
      { label: '解构与简写', detail: '`const { name, price } = tea` 一次取出两个字段；构建对象时变量名与字段名相同可简写为 `{ name, price }`。' },
      { label: '浅拷贝更新', detail: '`const next = { ...tea, price: 10 }` 会生成新对象且不改动原 `tea`（仅复制第一层！）。' },
    ],
    variants: [
      {
        title: '对象解构、字段重命名与展开复制',
        scenario: '在函数或页面里不改动原订单对象，派生出一份修改过价格的新订单。',
        code: `const tea = { name: "茶", price: 12, iced: true }
const { name: productName, price } = tea
const discounted = { ...tea, price: price - 2 }
console.log(productName, tea.price, discounted.price)`,
        output: '茶 12 10',
        runnableJs: `const tea = { name: "茶", price: 12, iced: true }
const { name: productName, price } = tea
const discounted = { ...tea, price: price - 2 }
console.log(productName, tea.price, discounted.price)`,
        explanation: [
          '第 2 行 `name: productName` 把 `tea.name` 取出来并重命名为 `productName`（注意这在对象解构里不是类型标注！）。',
          '第 3 行 `{ ...tea, price: price - 2 }` 先展开原字段，再用后写的 `price` 覆盖，原 `tea.price` 保持 `12`。',
        ],
        takeaway: '对象解构里的冒号是**重命名**，不是类型标注；需要标类型要写在花括号外面：`: { name: string }`。',
      },
      {
        title: '别名赋值会共享同一个对象',
        scenario: '把一个对象直接赋给另一个变量，修改副本会悄悄改坏原数据。',
        code: `const a = { name: "茶", price: 12 }
const b = a
b.price = 8
console.log("a:", a.price, "b:", b.price)
const c = { ...a }
c.price = 20
console.log("a:", a.price, "c:", c.price)`,
        output: 'a: 8 b: 8\na: 8 c: 20',
        runnableJs: `const a = { name: "茶", price: 12 }
const b = a
b.price = 8
console.log("a:", a.price, "b:", b.price)
const c = { ...a }
c.price = 20
console.log("a:", a.price, "c:", c.price)`,
        explanation: [
          '第 2 行 `b = a` 只是给同一份对象多贴了一张标签，所以第 3 行改 `b.price` 后，`a.price` 也变成了 `8`。',
          '第 5 行展开 `{ ...a }` 才真正新建了外层对象，改 `c.price` 不会影响 `a`。',
        ],
        takeaway: '需要独立修改对象属性时先复制（嵌套对象还需复制内层或用 `structuredClone`）。',
      },
    ],
    commonErrors: [
      {
        title: '读取不存在的属性或把重命名误当类型',
        wrongCode: `const tea = { name: "茶", price: 12 }
console.log(tea.cost)`,
        errorOrResult: `TS2339: Property 'cost' does not exist on type '{ name: string; price: number; }'.\n（运行时：输出 undefined）`,
        why: 'TypeScript 知道 `tea` 只有 `name` 和 `price`，拼错字段名时立刻报 `TS2339`；纯 JS 只会静默给你 `undefined`。',
        fixCode: `const tea = { name: "茶", price: 12 }
console.log(tea.price)`,
        fixNote: '检查字段拼写，或在类型定义中显式声明可选字段。',
      },
    ],
    checks: [
      {
        id: 'ts-b-obj-1',
        kind: 'choice',
        prompt: '执行 `const a = { x: 1 }; const b = a; b.x = 2` 后，`a.x` 的值是？',
        options: ['1（const 不可改）', '1（赋值会复制对象）', '2（a 和 b 指向同一对象）', '运行时报错'],
        answer: '2（a 和 b 指向同一对象）',
        explain: '对象赋值传递的是引用，两个变量共享同一份对象，`const` 只阻止 `a = ...` 重新绑定。',
      },
      {
        id: 'ts-b-obj-2',
        kind: 'predict',
        prompt: '写出下面代码的输出：',
        code: `const base = { city: "上海", fee: 5 }
const next = { fee: 0, ...base }
console.log(next.city, next.fee)`,
        answer: '上海 5',
        explain: '展开运算按从左到右覆盖，后面的 `...base` 里自带 `fee: 5`，把前面写的 `fee: 0` 覆盖掉了！',
      },
    ],
    practices: [
      {
        level: '改错调试',
        prompt: '下面代码想把运费默认设为 `0`，但当 `order` 自带 `fee: 8` 时仍显示 `8`，调整顺序让覆盖生效。',
        starterCode: `const order = { id: 1, fee: 8 }
const freeOrder = { fee: 0, ...order }
console.log(freeOrder.fee)`,
        hint: '后写的属性会覆盖先写的属性。',
        solutionCode: `const order = { id: 1, fee: 8 }
const freeOrder = { ...order, fee: 0 }
console.log(freeOrder.fee)`,
        answer: '把 `fee: 0` 放到 `...order` 后面，输出 `0`。',
        verifyCriteria: ['原 `order.fee` 仍为 8', '`freeOrder.fee` 为 0'],
      },
      {
        level: '动手编写',
        prompt: '创建一个用户对象 `{ id: 7, name: "林", active: true }`，用对象解构取出 `name` 和 `active`，再创建一个 `active` 为 `false` 的新对象。',
        solutionCode: `const user = { id: 7, name: "林", active: true }
const { name, active } = user
const disabled = { ...user, active: false }
console.log(name, active, disabled.active)`,
        answer: '输出 `林 true false`。',
        verifyCriteria: ['不直接修改原 `user.active`', '使用解构和展开语法'],
      },
    ],
    video: videoPart('js', 65, '对象的基本使用'),
    watchFor: '如需补充听讲，可对照视频看对象创建与属性读取。',
    exercise: '将第三行换成 `tea.price = tea.price + 1`。最后会输出多少？',
    answer: '26。原价 `12` 加 `1` 得到 `13`，再乘 `2`。',
  },
  {
    id: 'tuple',
    title: '元组与固定位置',
    question: '收到一条简短记录，第一项固定是品名，第二项固定是杯数。如何让编辑器发现写反的情况？',
    goal: '分清普通数组 `T[]` 与定长位置元组 `[string, number]` 的适用场景，掌握 `readonly` 元组和解构。',
    code: `const item: [string, number] = ["茶", 2]
const [product, cups] = item
console.log(product)
console.log(cups * 12)`,
    output: '茶\n24',
    runnableJs: `const item = ["茶", 2]
const [product, cups] = item
console.log(product)
console.log(cups * 12)`,
    runnableNote: STRIP_NOTE,
    mentalModel: [
      '普通数组 `(string | number)[]` 管不了“第 0 项必须是文字、第 1 项必须是数字、总共恰好 2 项”；**元组（tuple）把每个下标的类型和数量都钉死了**。',
      '**决策规则**：位置只有 2–3 项且顺序一目了然时（如坐标 `[x, y]`、键值对 `[key, val]`、函数返回 `[value, error]`）可用元组；字段超过 3 项或名字很重要时，**果断改用对象**（读者不用死记第 4 项是什么）。',
    ],
    explanation: [
      '第 1 行冒号后的 `[string, number]` 是**类型**（第一项字符串、第二项数字），等号右边的 `["茶", 2]` 才是**值**。',
      '第 2 行使用数组解构按位置取出两项，分别起名 `product`（推断为 `string`）和 `cups`（推断为 `number`）。',
      '第 4 行 `cups * 12` 能直接通过类型检查，正是因为 TypeScript 记得元组的第 2 项一定是 `number`。',
      '运行时元组依然是普通 JS 数组。如果想连 `.push(...)` 也禁止，就在类型前加 `readonly`，写成 `readonly [string, number]`。',
    ],
    syntaxNotes: [
      { label: '元组 vs 对象', detail: '坐标/二元返回用元组 `[number, number]`；商品/订单/用户用对象 `{ name: string; cups: number }`。' },
      { label: 'readonly 元组', detail: '不加 `readonly` 时，`item.push(99)` 居然能绕过检查改坏长度！不可变元组请写 `readonly [string, number]`。' },
      { label: '带标签元组', detail: 'TS 支持 `type Item = [name: string, cups: number]`，悬停提示更清楚，运行时无开销。' },
    ],
    variants: [
      {
        title: '用元组表示坐标或 RGB 颜色',
        scenario: '二维坐标 `[x, y]` 永远只有两个数字，用元组写起来比对象更简洁。',
        code: `type Point = readonly [x: number, y: number]
const origin: Point = [0, 0]
const target: Point = [3, 4]
const dx = target[0] - origin[0]
const dy = target[1] - origin[1]
console.log(Math.hypot(dx, dy))`,
        output: '5',
        runnableJs: `const origin = [0, 0]
const target = [3, 4]
const dx = target[0] - origin[0]
const dy = target[1] - origin[1]
console.log(Math.hypot(dx, dy))`,
        runnableNote: STRIP_NOTE,
        explanation: [
          '第 1 行用 `readonly` 加标签命名两个位置，鼠标悬停时立刻知道第 0 项是 `x`、第 1 项是 `y`。',
          '第 6 行 `Math.hypot(3, 4)` 计算直角三角形斜边长 `5`。',
        ],
        takeaway: '给重要元组加上 `readonly`，防止误调用 `.push()` 破坏定长契约。',
      },
      {
        title: '作为函数返回值一次带回两项',
        scenario: '比如计算除法时，同时返回商和余数，或者解析结果 `[ok, value]`。',
        code: `function divide(a: number, b: number): [number, number] {
  return [Math.floor(a / b), a % b]
}
const [quotient, remainder] = divide(17, 5)
console.log(\`商 \${quotient}，余 \${remainder}\`)`,
        output: '商 3，余 2',
        runnableJs: `function divide(a, b) {
  return [Math.floor(a / b), a % b]
}
const [quotient, remainder] = divide(17, 5)
console.log(\`商 \${quotient}，余 \${remainder}\`)`,
        runnableNote: STRIP_NOTE,
        explanation: [
          '第 1 行返回值标成 `[number, number]`，调用方可以直接用数组解构把商和余数分别命名为 `quotient`、`remainder`。',
        ],
        takeaway: '调用方能自由给解构出来的元组项起名，但超过 2 项时对象返回更不容易接反。',
      },
    ],
    commonErrors: [
      {
        title: '元组位置写反',
        wrongCode: `const item: [string, number] = [2, "茶"]
console.log(item)`,
        errorOrResult: `TS2322: Type 'number' is not assignable to type 'string'.\nTS2322: Type 'string' is not assignable to type 'number'.`,
        why: '元组严格按位置核对类型：下标 0 必须是 `string`，下标 1 必须是 `number`。',
        fixCode: `const item: [string, number] = ["茶", 2]
console.log(item)`,
        fixNote: '按声明顺序摆放值；若容易记混顺序，直接改用对象 `{ product: "茶", cups: 2 }`。',
      },
    ],
    checks: [
      {
        id: 'ts-b-tuple-1',
        kind: 'choice',
        prompt: '在以下哪种场景里，**对象**比**元组**明显更合适？',
        options: [
          '表示屏幕上的二维坐标 `[x, y]`',
          '一条包含品名、单价、杯数、备注、折扣、是否打包 6 个字段的订单',
          '`Object.entries(obj)` 返回的 `[key, value]` 对',
          '函数同时返回 `[商, 余数]`',
        ],
        answer: '一条包含品名、单价、杯数、备注、折扣、是否打包 6 个字段的订单',
        explain: '字段多时元组只能靠下标猜含义，极易写反；对象用字段名自解释，更安全好读。',
      },
      {
        id: 'ts-b-tuple-2',
        kind: 'predict',
        prompt: '写出下面代码的输出：',
        code: `const pair = ["A", 10]
const [label, n] = pair
console.log(label + ":" + (n + 5))`,
        answer: 'A:15',
        explain: '解构出 `label = "A"`、`n = 10`，括号里先算 `10 + 5 = 15`，再拼成 `"A:15"`。',
      },
    ],
    practices: [
      {
        level: '改错调试',
        prompt: '想让 `const row: [string, number]` 禁止被 `.push()` 修改长度，应如何改动类型定义？',
        starterCode: `type Row = [string, number]
const row: Row = ["茶", 2]
row.push(99)`,
        hint: '在元组方括号前加上一个修饰符。',
        solutionCode: `type Row = readonly [string, number]
const row: Row = ["茶", 2]
console.log(row[0], row[1])`,
        answer: '加上 `readonly` 后，`row.push(99)` 会触发 `TS2339` 编译报错。',
        verifyCriteria: ['类型改为 `readonly [string, number]`', '移除破坏长度的 `.push`'],
      },
      {
        level: '动手编写',
        prompt: '编写函数 `minMax(nums: number[]): [number, number]`，遍历数组并返回 `[最小值, 最大值]`（假设非空）。',
        solutionCode: `function minMax(nums: number[]): [number, number] {
  let min = nums[0]!
  let max = nums[0]!
  for (const n of nums) {
    if (n < min) min = n
    if (n > max) max = n
  }
  return [min, max]
}
const [lo, hi] = minMax([12, 8, 15, 3])
console.log(lo, hi)`,
        answer: '输出 `3 15`。',
        verifyCriteria: ['返回值类型为 `[number, number]`', '调用方用解构接收'],
      },
    ],
    video: videoPart('ts', 5, 'TypeScript 中的类型'),
    watchFor: '如需补充听讲，可对照视频看元组与普通数组的类型写法差异。',
    exercise: '只把等号右边改成 `[2, "茶"]`。编辑器为什么会提醒你？',
    answer: '第一个位置要求字符串，第二个位置要求数字，两个位置都放反了（触发 `TS2322`）。',
  },
  {
    id: 'function',
    title: '函数、参数与返回值',
    question: '每一张小票都要计算运费。怎么把这个规则封装起来，换个金额就能再用一次？',
    goal: '能写出带清晰参数类型与返回值类型的函数，分清 `return` 与 `console.log` 的本质差异。',
    code: `function shipping(
  total: number
): number {
  if (total >= 30) {
    return 0
  }
  return 5
}
console.log(shipping(24))
console.log(shipping(35))`,
    output: '5\n0',
    runnableJs: `function shipping(total) {
  if (total >= 30) {
    return 0
  }
  return 5
}
console.log(shipping(24))
console.log(shipping(35))`,
    runnableNote: STRIP_NOTE,
    mentalModel: [
      '把函数想成一台**有入口、有出口的小机器**：括号里的参数是**进料口**（调用时传入具体值），`return` 是**出料口**（把计算结果交还给调用它的地方），函数体就是中间的加工步骤。',
      '初学者最常犯的混淆是把 `console.log` 当成 `return`：`console.log` 只是**把结果打在屏幕上给人看，机器出料口什么也没交出来**（返回 `undefined`），调用方没法拿它继续做加法！',
    ],
    explanation: [
      '第 1–3 行定义函数 `shipping`：`total: number` 规定进料必须是数字，括号外的 `: number` 约定出料也一定是数字（还能帮编译器检查有没有漏写 `return`）。',
      '第 4–7 行是函数体：如果满 30 元，第 5 行立刻 `return 0` 并结束本次调用，不会再往下执行第 7 行。',
      '第 9 行先执行 `shipping(24)` 得到 `5`，再把 `5` 交给外面的 `console.log` 打印。',
      '第 10 行传入 `35` 命中第 4 行，提前返回 `0`。每次调用之间互不影响。',
    ],
    syntaxNotes: [
      { label: 'return vs console.log', detail: '需要拿结果继续计算/判断/渲染的函数必须 `return`；打印交给最外层调用处。' },
      { label: 'void 返回值', detail: '故意不返回任何值的函数（如只写日志）返回值类型是 `void`。' },
      { label: '纯函数倾向', detail: '同样输入总是返回同样输出、不偷改外部变量的函数最容易测试和复用。' },
    ],
    variants: [
      {
        title: '把返回值直接用于后续计算与组合',
        scenario: '封装好单价和运费函数后，外层计算应付金额像读中文句子一样自然。',
        code: `function shipping(total: number): number {
  return total >= 30 ? 0 : 5
}
function payable(price: number, cups: number): number {
  const goods = price * cups
  return goods + shipping(goods)
}
console.log(payable(12, 2))
console.log(payable(12, 3))`,
        output: '29\n36',
        runnableJs: `function shipping(total) {
  return total >= 30 ? 0 : 5
}
function payable(price, cups) {
  const goods = price * cups
  return goods + shipping(goods)
}
console.log(payable(12, 2))
console.log(payable(12, 3))`,
        runnableNote: STRIP_NOTE,
        explanation: [
          '第 6 行调用了 `shipping(goods)` 并把返回的运费直接加进 `goods`。',
          '因为运费规则集中在一处，以后改成“满 40 免邮”只需改第 2 行，不用全项目到处翻找。',
        ],
        takeaway: '小函数像乐高积木，能组合的前提是它们通过 `return` 交出值而不是只做 `console.log`。',
      },
    ],
    commonErrors: [
      {
        title: '把 console.log 当成 return',
        wrongCode: `function double(n: number) {
  console.log(n * 2)
}
const result = double(5)
console.log("结果", result)`,
        errorOrResult: `10\n结果 undefined（result 拿到的是 undefined，不是 10）`,
        why: '函数末尾没有 `return` 语句时，JS 自动返回 `undefined`；`console.log` 只是打印到控制台。',
        fixCode: `function double(n: number): number {
  return n * 2
}
const result = double(5)
console.log("结果", result)`,
        fixNote: '把函数里的打印改成 `return`，同时显式标注返回值类型 `: number` 让编译器替你盯住漏写 `return`。',
      },
      {
        title: '漏写某条路径的返回值（TS2366）',
        wrongCode: `function shipping(total: number): number {
  if (total >= 30) {
    return 0
  }
}`,
        errorOrResult: `TS2366: Function lacks ending return statement and return type does not include 'undefined'.`,
        why: '标注了返回值 `: number`，但当 `total < 30` 时函数没有返回数字。',
        fixCode: `function shipping(total: number): number {
  if (total >= 30) {
    return 0
  }
  return 5
}`,
        fixNote: '确保每一条分支都返回符合声明类型的值。',
      },
    ],
    checks: [
      {
        id: 'ts-b-fn-1',
        kind: 'choice',
        prompt: '函数里只写了 `console.log(a + b)` 而没有写 `return`，调用 `const s = add(2, 3)` 后 `s` 的值是？',
        options: ['5', '"5"', 'undefined', 'null'],
        answer: 'undefined',
        explain: '没有执行 `return` 的函数默认返回 `undefined`；`console.log` 的返回值也是 `undefined`。',
      },
      {
        id: 'ts-b-fn-2',
        kind: 'predict',
        prompt: '写出下面代码的输出：',
        code: `function addFee(n) {
  if (n >= 30) return n
  return n + 5
}
console.log(addFee(20), addFee(30))`,
        answer: '25 30',
        explain: '20 不满足 `>= 30` 走到 `return 20 + 5` 得 25；30 满足条件直接返回 30。',
      },
    ],
    practices: [
      {
        level: '改错调试',
        prompt: '下面代码想计算 `total + shipping(total)`，结果打印了 `NaN`，修好它。',
        starterCode: `function shipping(total: number) {
  console.log(total >= 30 ? 0 : 5)
}
console.log(24 + shipping(24))`,
        hint: '把 `shipping` 里的输出改成返回，并补上 `: number`。',
        solutionCode: `function shipping(total: number): number {
  return total >= 30 ? 0 : 5
}
console.log(24 + shipping(24))`,
        answer: '输出 `29`。',
        verifyCriteria: ['`shipping` 明确返回 `number`', '调用处得到 29 而不是 NaN'],
      },
      {
        level: '动手编写',
        prompt: '写函数 `applyCoupon(price: number, off: number): number`，返回减免后金额，但最低不能低于 `0`（防止负价）。',
        solutionCode: `function applyCoupon(price: number, off: number): number {
  return Math.max(0, price - off)
}
console.log(applyCoupon(20, 5), applyCoupon(20, 30))`,
        answer: '输出 `15 0`。',
        verifyCriteria: ['返回值不低于 0', '参数与返回值均有明确类型标注'],
      },
    ],
    video: videoPart('js', 53, '函数的返回值'),
    watchFor: '如需补充听讲，可对照视频看 `return` 如何把值交回调用处。',
    exercise: '把最后两行改为 `console.log(24 + shipping(24))`，这次显示的是什么？',
    answer: '显示 `29`，这是 `24` 元商品加上函数返回的 `5` 元配送费。',
  },
  {
    id: 'arrow-functions',
    title: '默认参数、可选参数与箭头函数',
    question: '回调函数里天天看到 `(x) => x * 2`，参数后面的 `?` 和 `= 5` 又是什么含义？',
    goal: '读懂并写出箭头函数、默认参数、可选参数和函数类型 `(n: number) => number`，知道何时用普通声明何时用箭头函数。',
    code: `const format = (price: number, currency = "元"): string =>
  \`\${price.toFixed(2)} \${currency}\`
const double = (n: number) => n * 2
console.log(format(12))
console.log(format(12, "USD"))
console.log([1, 2, 3].map(double).join(","))`,
    output: '12.00 元\n12.00 USD\n2,4,6',
    runnableJs: `const format = (price, currency = "元") =>
  \`\${price.toFixed(2)} \${currency}\`
const double = (n) => n * 2
console.log(format(12))
console.log(format(12, "USD"))
console.log([1, 2, 3].map(double).join(","))`,
    runnableNote: STRIP_NOTE,
    mentalModel: [
      '箭头函数 `=>` 是写小函数和回调的简洁语法：没有花括号时，右边表达式的值会**自动 `return`**；一旦加上花括号 `{ ... }`，就必须**自己写 `return`**！',
      '默认参数 `currency = "元"` 和可选参数 `note?: string` 的区别在于：默认值保证函数体里 `currency` 永远是 `string`（传 `undefined` 或省略都生效）；可选参数 `note?` 在函数体里类型是 `string | undefined`，使用前必须判空。',
    ],
    explanation: [
      '第 1–2 行省略了花括号，所以模板字符串的结果被隐式返回；第 2 个参数给了默认值 `"元"`，TypeScript 自动把它推断成可选的 `string`。',
      '第 3 行 `double` 演示极简回调写法，第 6 行把它直接传给 `.map(double)`，不用再套一层 `x => double(x)`。',
      '第 4 行省略第二个参数时使用 `"元"`；第 5 行传入 `"USD"` 覆盖默认值。',
    ],
    syntaxNotes: [
      { label: '箭头函数返回对象', detail: '想隐式返回对象字面量，必须包一层圆括号：`() => ({ id: 1 })`；否则 `{}` 会被当成函数体！' },
      { label: '默认参数 vs 可选参数', detail: '有合理兜底值用 `fee = 5`；真的可能没传且需要区分“没传”时用 `coupon?: string`。' },
      { label: '普通函数 vs 箭头函数', detail: '顶层业务函数用 `function` 声明（清晰且支持提升）；数组回调/短转换/需要继承外层 `this` 时用箭头函数。' },
    ],
    variants: [
      {
        title: '可选参数与默认值必须放在必选参数后面',
        scenario: '设计一个打印小票标题的函数，店铺名必填，备注选填。',
        code: `function receiptTitle(shop: string, note?: string): string {
  return note ? \`\${shop}（\${note}）\` : shop
}
console.log(receiptTitle("茶铺"))
console.log(receiptTitle("茶铺", "少冰"))`,
        output: '茶铺\n茶铺（少冰）',
        runnableJs: `function receiptTitle(shop, note) {
  return note ? \`\${shop}（\${note}）\` : shop
}
console.log(receiptTitle("茶铺"))
console.log(receiptTitle("茶铺", "少冰"))`,
        runnableNote: STRIP_NOTE,
        explanation: [
          '第 1 行 `note?: string` 放在 `shop` 之后；若把可选参数放在必选参数前面，TypeScript 会报 `TS1016`。',
          '函数体内用条件判断 `note ? ... : shop` 安全收窄 `undefined`。',
        ],
        takeaway: '参数列表遵循“必选在前、可选/默认在后”，调用方最不容易传错位置。',
      },
    ],
    commonErrors: [
      {
        title: '箭头函数加了 {} 却忘了写 return',
        wrongCode: `const nums = [1, 2, 3].map((n) => {
  n * 2
})
console.log(nums)`,
        errorOrResult: `输出：[ undefined, undefined, undefined ]`,
        why: '花括号开启了多语句函数体，必须显式写 `return` 才会交出计算结果。',
        fixCode: `const nums = [1, 2, 3].map((n) => n * 2)
console.log(nums)`,
        fixNote: '单行表达式去掉 `{}` 即可隐式返回；多行函数体保留 `{}` 并补上 `return`。',
      },
    ],
    checks: [
      {
        id: 'ts-b-arrow-1',
        kind: 'choice',
        prompt: '下面哪个箭头函数能正确返回对象 `{ id: 1 }`？',
        options: ['() => { id: 1 }', '() => ({ id: 1 })', '() => [id: 1]', '=> { return id: 1 }'],
        answer: '() => ({ id: 1 })',
        explain: '裸花括号会被解析成函数体代码块；返回对象字面量必须用圆括号包裹。',
      },
      {
        id: 'ts-b-arrow-2',
        kind: 'predict',
        prompt: '写出下面代码的输出：',
        code: `const greet = (name = "游客") => "你好，" + name
console.log(greet())
console.log(greet(undefined))`,
        answer: '你好，游客\n你好，游客',
        explain: '省略参数或显式传入 `undefined` 都会触发默认参数 `"游客"`（注意传 `null` 不会触发默认值）。',
      },
    ],
    practices: [
      {
        level: '改错调试',
        prompt: '下面 `makeItem` 本想返回商品对象，结果打印出 3 个 `undefined`，请修复。',
        starterCode: `const makeItem = (name: string) => { name, price: 12 }
console.log(makeItem("茶"))`,
        hint: '对象字面量外面需要加什么括号？',
        solutionCode: `const makeItem = (name: string) => ({ name, price: 12 })
console.log(makeItem("茶"))`,
        answer: '包一层圆括号后返回 `{ name: "茶", price: 12 }`。',
        verifyCriteria: ['正确返回对象而不是语法错误/undefined'],
      },
      {
        level: '动手编写',
        prompt: '用箭头函数写 `taxedPrice(price: number, rate = 0.1): number`，返回含税价，测试 `100` 和 `(100, 0.2)`。',
        solutionCode: `const taxedPrice = (price: number, rate = 0.1): number =>
  price * (1 + rate)
console.log(taxedPrice(100), taxedPrice(100, 0.2))`,
        answer: '输出 `110 120`。',
        verifyCriteria: ['默认税率 `0.1` 生效', '传参 `0.2` 可覆盖默认税率'],
      },
    ],
    video: videoPart('es6', 6, '箭头函数'),
    watchFor: '如需补充听讲，可对照视频看箭头函数简洁写法。',
    exercise: '`greet(null)` 和 `greet(undefined)` 对默认参数 `name = "游客"` 有什么区别？',
    answer: '`undefined` 会启用默认值 `"游客"`；`null` 被视为刻意传入的空值，不会触发默认参数。',
  },
  {
    id: 'interfaces',
    title: 'type、interface 与字面量联合',
    question: '订单状态只有待支付、已支付、已取消三种。怎样让编译器拦住拼错的 `"paied"`？',
    goal: '用 `interface`/`type` 给对象定契约，用字面量联合类型 `"pending" | "paid" | "cancelled"` 消灭魔法字符串拼写 bug。',
    code: `type OrderStatus = "pending" | "paid" | "cancelled"
interface Order {
  id: number
  status: OrderStatus
  note?: string
}
function describe(order: Order): string {
  if (order.status === "paid") return \`#\${order.id} 已支付\`
  if (order.status === "pending") return \`#\${order.id} 待支付\`
  return \`#\${order.id} 已取消\`
}
console.log(describe({ id: 42, status: "paid" }))`,
    output: '#42 已支付',
    runnableJs: `function describe(order) {
  if (order.status === "paid") return \`#\${order.id} 已支付\`
  if (order.status === "pending") return \`#\${order.id} 待支付\`
  return \`#\${order.id} 已取消\`
}
console.log(describe({ id: 42, status: "paid" }))`,
    runnableNote: STRIP_NOTE,
    mentalModel: [
      '把 `status` 标成普通的 `string`，编译器根本不知道 `"paied"` 是拼写错误。改成**字面量联合类型** `"pending" | "paid" | "cancelled"` 后，编辑器不仅自动补全，还会当场把拼错的值标红。',
      '入门阶段先记住 `type` 与 `interface` 的简单选择：**描述对象结构两者都能用；需要联合（`|`）、元组或工具类型时必须用 `type`；项目里已有统一风格时跟着项目走。**',
    ],
    explanation: [
      '第 1 行定义 `OrderStatus` 联合类型，只允许这 3 个精确字符串值。',
      '第 2–6 行用 `interface Order` 描述一张订单包含哪些字段：`note?: string` 的问号表示备注可省略。',
      '第 7–11 行接收 `Order`；每次判断 `order.status === ...` 后，编译器在剩余路径里自动缩小 `order.status` 的可能范围（第 10 行只剩下 `"cancelled"`）。',
      '第 12 行省略了可选的 `note`，依然通过检查并输出 `#42 已支付`。',
    ],
    syntaxNotes: [
      { label: '字面量联合 vs string', detail: '取值集合有限且固定（状态、角色、方向）一律用字面量联合，别用宽泛的 `string`。' },
      { label: '可选字段 ?', detail: '`note?: string` 读取前需判空（例如 `order.note ?? "无备注"`）。' },
      { label: '类型擦除再提醒', detail: '`type` 和 `interface` 不会出现在运行时的 JS 里；接口 JSON 进来仍需运行时校验（见进阶课 TS-11）。' },
    ],
    variants: [
      {
        title: '用联合类型收窄多种输入',
        scenario: '查询函数既可能接收数字 ID `42`，也可能接收带前缀字符串 `"ORD-42"`。',
        code: `function normalizeId(input: number | string): string {
  if (typeof input === "number") {
    return \`ORD-\${input}\`
  }
  return input.trim().toUpperCase()
}
console.log(normalizeId(42))
console.log(normalizeId(" ord-9 "))`,
        output: 'ORD-42\nORD-9',
        runnableJs: `function normalizeId(input) {
  if (typeof input === "number") {
    return \`ORD-\${input}\`
  }
  return input.trim().toUpperCase()
}
console.log(normalizeId(42))
console.log(normalizeId(" ord-9 "))`,
        runnableNote: STRIP_NOTE,
        explanation: [
          '第 2 行用 `typeof input === "number"` 把联合类型收窄成 `number`；穿过 `if` 后，第 5 行编译器知道 `input` 只能是 `string`，所以放心地让你调 `.trim()`。',
        ],
        takeaway: '遇到 `A | B` 联合类型，先用 `typeof` 或判别字段收窄，再调用各自独有的方法。',
      },
    ],
    commonErrors: [
      {
        title: '拼错联合类型里的字面量值',
        wrongCode: `type OrderStatus = "pending" | "paid" | "cancelled"
const status: OrderStatus = "paied"`,
        errorOrResult: `TS2322: Type '"paied"' is not assignable to type 'OrderStatus'. Did you mean '"paid"'?`,
        why: 'TypeScript 甚至能直接猜出你大概想打 `"paid"`，把原本要上线后才会暴露的逻辑失误提前扼杀在写代码时。',
        fixCode: `type OrderStatus = "pending" | "paid" | "cancelled"
const status: OrderStatus = "paid"`,
        fixNote: '按提示修正拼写，写引号时直接用编辑器自动补全。',
      },
    ],
    checks: [
      {
        id: 'ts-b-iface-1',
        kind: 'choice',
        prompt: '想定义一个只允许 `"GET"` 或 `"POST"` 的类型，只能使用哪种写法？',
        options: [
          'interface Method = "GET" | "POST"',
          'type Method = "GET" | "POST"',
          'const Method = "GET" | "POST"',
          'interface Method { "GET" | "POST" }',
        ],
        answer: 'type Method = "GET" | "POST"',
        explain: '联合类型（`|`）只能用 `type` 类型别名来表达，`interface` 只能描述对象结构。',
      },
      {
        id: 'ts-b-iface-2',
        kind: 'predict',
        prompt: '写出下面代码的输出：',
        code: `function fmt(x) {
  return typeof x === "number" ? "#" + x : x.toUpperCase()
}
console.log(fmt(7), fmt("ok"))`,
        answer: '#7 OK',
        explain: '数字 7 走 `"#7"`；字符串 `"ok"` 走 `.toUpperCase()` 得 `"OK"`。',
      },
    ],
    practices: [
      {
        level: '动手编写',
        prompt: '定义 `type Role = "admin" | "member" | "guest"` 和 `interface Account { name: string; role: Role }`，写函数 `canDelete(a: Account): boolean`（仅 `admin` 为 `true`）。',
        solutionCode: `type Role = "admin" | "member" | "guest"
interface Account {
  name: string
  role: Role
}
function canDelete(a: Account): boolean {
  return a.role === "admin"
}
console.log(canDelete({ name: "林", role: "admin" }))
console.log(canDelete({ name: "陈", role: "guest" }))`,
        answer: '依次输出 `true` 和 `false`。',
        verifyCriteria: ['`role` 使用字面量联合而非 `string`', '拼错 `"adimn"` 时编译器会拦截'],
      },
    ],
    video: videoPart('ts', 19, '接口与类型别名'),
    watchFor: '如需补充听讲，可对照视频看 `interface` 的写法。',
    exercise: '如果 `Order` 里的 `note` 没加 `?`，调用 `describe({ id: 42, status: "paid" })` 会怎样？',
    answer: '编译器会报 `TS2741`（缺少必填属性 `note`），提醒你要么补上值，要么把它标成可选。',
  },
  {
    id: 'errors',
    title: '读懂 tsc 报错与运行时异常',
    question: '屏幕突然冒出一大片红色英文报错，怎么在 10 秒内定位到自己写错的那一行？',
    goal: '掌握读取 TS 编译报错（`TS2322` / `TS2454` / `TS2532` / `TS2339`）和 JS 运行时异常（`ReferenceError` / `TypeError` / `SyntaxError`）的固定步骤。',
    code: `function parseAmount(raw: string): number | null {
  const n = Number(raw.trim())
  if (raw.trim() === "" || Number.isNaN(n)) {
    return null
  }
  return n
}
console.log(parseAmount(" 42 "))
console.log(parseAmount("abc"))`,
    output: '42\nnull',
    runnableJs: `function parseAmount(raw) {
  const n = Number(raw.trim())
  if (raw.trim() === "" || Number.isNaN(n)) {
    return null
  }
  return n
}
console.log(parseAmount(" 42 "))
console.log(parseAmount("abc"))`,
    runnableNote: STRIP_NOTE,
    mentalModel: [
      '初学者看到红字就慌，其实报错是程序在**免费帮你指路**。无论英文多长，按固定三步读：**① 文件名:行号:列号 → ② 错误类别/编号 → ③ 最后一句具体原因**（比如 `Type \'string\' is not assignable to type \'number\'` = 塞错了类型）。',
      '记住两类报错的区别：**编译报错（`TSxxxx`）发生在运行前**，修好才能安心上线；**运行时异常（`TypeError` 等）发生在真正执行到那一行时**，通常靠判空或 `try/catch` 处理边界。',
    ],
    explanation: [
      '第 1–7 行演示“把可能失败的解析写成明确返回值”：返回 `number | null`，比让下游拿到 `NaN` 去悄悄污染总价安全得多。',
      '第 3 行特意先挡住 `raw.trim() === ""`，因为 `Number("")` 会返回 `0` 而不是 `NaN`！',
      '第 8 行得到 `42`，第 9 行遇到非法输入 `"abc"` 返回 `null`，提醒调用方先判空再计算。',
    ],
    trace: {
      columns: ['报错编号 / 名称', '常见含义', '第一步怎么查'],
      rows: [
        ['TS2322', '类型不兼容', '对比实际值类型和左边要求的类型'],
        ['TS2454', '变量可能未赋值', '检查是否漏了 `else` 或初始值'],
        ['TS2339', '属性不存在', '检查字段拼写，或是否忘了先收窄联合类型'],
        ['TypeError', '对 undefined/null 读属性或调用', '看报错行前一个变量是不是空的'],
        ['ReferenceError', '使用了未定义的名字', '检查变量拼写或花括号作用域'],
      ],
    },
    syntaxNotes: [
      { label: 'try / catch 的边界', detail: '只包住真正可能抛错的边界操作（如 `JSON.parse`），不要用空 `catch {}` 把错误悄悄吞掉。' },
      { label: 'Number("") === 0', detail: '空字符串转数字会变 `0` 而不是 `NaN`，验证用户输入时务必先检查 `raw.trim() === ""`。' },
      { label: '排错顺序', detail: '多条报错同时出现时，**先修第一条**——后面几条常常是第一条引发的连锁误报。' },
    ],
    variants: [
      {
        title: '用 try / catch 安全解析 JSON',
        scenario: '读取本地缓存或外部传来的 JSON 字符串时，格式坏掉会直接抛出 `SyntaxError`。',
        code: `function safeParse(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch (err) {
    console.log("解析失败:", err instanceof Error ? err.message : "未知错误")
    return null
  }
}
console.log(safeParse('{"ok":true}'))
console.log(safeParse("{broken"))`,
        output: '{ ok: true }\n解析失败: Expected property name or \'}\' in JSON at position 1 (line 1 column 2)\nnull',
        runnableJs: `function safeParse(text) {
  try {
    return JSON.parse(text)
  } catch (err) {
    console.log("解析失败:", err instanceof Error ? err.message : "未知错误")
    return null
  }
}
console.log(safeParse('{"ok":true}'))
console.log(safeParse("{broken"))`,
        runnableNote: STRIP_NOTE,
        explanation: [
          '第 1 行返回值标成 `unknown` 而不是 `any`，提醒调用方拿到结果后还要检查字段。',
          '第 5 行先用 `err instanceof Error` 收窄错误对象再读 `.message`，因为 JS 里 `throw` 可以抛出任何值。',
        ],
        takeaway: '`catch (err)` 里的 `err` 在严格 TS 中是 `unknown`，读 `.message` 前先判 `instanceof Error`。',
      },
    ],
    commonErrors: [
      {
        title: '空 catch 块把 bug 彻底隐藏',
        wrongCode: `function load(text: string) {
  try {
    return JSON.parse(text)
  } catch {
    return {}
  }
}
console.log(load("{bad"))`,
        errorOrResult: `输出：{}（调用方以为成功拿到空对象，完全不知道数据已损坏）`,
        why: '静默吞错会让故障离真正的原因越来越远。',
        fixCode: `function load(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}
console.log(load("{bad") === null ? "数据损坏" : "正常")`,
        fixNote: '失败时返回可明确区分的 `null`/错误状态并记录原因，别用 `{}` 假装成功。',
      },
    ],
    checks: [
      {
        id: 'ts-b-err-1',
        kind: 'choice',
        prompt: '控制台一次弹出 8 条 TypeScript 报错，最稳妥的处理顺序是？',
        options: [
          '先加 `as any` 把红字全部消掉',
          '从最后一条开始往上修',
          '从第一条报错看起，修完重新检查，因为后面的常是连锁反应',
          '跳过 `tsc` 直接用 `node` 运行',
        ],
        answer: '从第一条报错看起，修完重新检查，因为后面的常是连锁反应',
        explain: '语法或类型错一处往往会在后面连带触发好几条派生报错，先修第一条通常能一次消掉一大片。',
      },
      {
        id: 'ts-b-err-2',
        kind: 'predict',
        prompt: '预测 `Number("   ")` 的返回值：',
        code: `console.log(Number("   "))`,
        answer: '0',
        explain: '纯空白字符串转数字会被当成 `0` 而不是 `NaN`，表单校验数字前必须先 `trim()` 判断是否为空。',
      },
    ],
    practices: [
      {
        level: '改错调试',
        prompt: '下面 `parseAge("")` 错误返回了 `0` 岁，补充空字符串拦截让它返回 `null`。',
        starterCode: `function parseAge(raw: string): number | null {
  const n = Number(raw.trim())
  if (Number.isNaN(n)) return null
  return n
}
console.log(parseAge(""))`,
        hint: '先检查 `const s = raw.trim(); if (s === "") return null`。',
        solutionCode: `function parseAge(raw: string): number | null {
  const s = raw.trim()
  if (s === "") return null
  const n = Number(s)
  if (Number.isNaN(n)) return null
  return n
}
console.log(parseAge(""))`,
        answer: '先判空串，再转数字查 `NaN`，输出 `null`。',
        verifyCriteria: ['`""` 和 `"   "` 都返回 `null`', '`"0"` 仍合法返回 `0`'],
      },
    ],
    video: videoPart('ts', 6, '编译选项与报错排查'),
    watchFor: '如需补充听讲，可对照视频看编译配置文件如何影响报错。',
    exercise: '在 `parseAmount("0")` 中，该函数返回 `0` 还是 `null`？',
    answer: '返回 `0`。因为 `"0".trim()` 不是空串，也不是 `NaN`，合法的零值被完整保留。',
  },
  {
    id: 'receipt',
    title: '综合练习 · 打印小票',
    question: '顾客买了两杯茶和一杯牛奶。把品名、单价和数量放进订单，计算小计、优惠和最终付款。',
    goal: '把类型定义、数组、循环、函数、条件判断和模板字符串串成一份清晰可读、可独立校验的完整小程序。',
    code: `function shipping(
  total: number
): number {
  if (total >= 30) return 0
  return 5
}
const order = [
  { name: "茶", price: 12, cups: 2 },
  { name: "牛奶", price: 8, cups: 1 }
]
let total = 0
for (const item of order) {
  const cost = item.price * item.cups
  total = total + cost
}
console.log("商品", total)
const due = total + shipping(total)
console.log("应付", due)`,
    output: '商品 32\n应付 32',
    runnableJs: `function shipping(total) {
  if (total >= 30) return 0
  return 5
}
const order = [
  { name: "茶", price: 12, cups: 2 },
  { name: "牛奶", price: 8, cups: 1 }
]
let total = 0
for (const item of order) {
  const cost = item.price * item.cups
  total = total + cost
}
console.log("商品", total)
const due = total + shipping(total)
console.log("应付", due)`,
    runnableNote: STRIP_NOTE,
    mentalModel: [
      '写一个完整的业务脚本，推荐按**“数据结构 → 纯计算函数 → 汇总与输出”**三段拆开：先想清订单长什么样（数据），再把每条独立规则包成小函数（运费、折扣），最后用循环汇总并打印结果。',
      '为什么运费计算必须在**循环结束后**才调用？因为“满 30 免运费”看的是整张订单的合计金额，而不是单杯茶的价格！把计算时机放错是初学者最高频的逻辑 bug 之一。',
    ],
    explanation: [
      '第 1–6 行把运费规则封装进独立函数 `shipping`，输入商品小计 `number`，返回运费 `number`。',
      '第 7–10 行用对象数组保存整张订单，每一项把品名、单价、杯数绑在一起，比维护 3 个并行数组安全得多。',
      '第 11–15 行遍历订单累加 `total`：第 1 轮加 `12 * 2 = 24`，第 2 轮加 `8 * 1 = 8`，结束后 `total` 为 `32`。',
      '第 16–18 行打印商品小计 `32`，再调用 `shipping(32)` 返回 `0`，算出应付 `32`。',
    ],
    trace: {
      columns: ['循环轮次', 'item.price × item.cups', '累计 total'],
      rows: [
        ['开始前', '—', '0'],
        ['第 1 轮（茶）', '12 × 2 = 24', '24'],
        ['第 2 轮（牛奶）', '8 × 1 = 8', '32'],
        ['循环后', 'shipping(32) = 0', '应付 32'],
      ],
    },
    syntaxNotes: [
      { label: '类型升级写法', detail: '加上 `interface OrderItem { name: string; price: number; cups: number }` 后，任何一行少写 `cups` 或把 `price` 写成文字都会立即报错。' },
      { label: '扩展方向', detail: '从 CLI 小票到网页版订单查询，只需要把“静态数组”换成表单/接口数据，核心计算函数可以直接复用！' },
    ],
    variants: [
      {
        title: '带类型约束、明细行与免费门槛提示的完整小票',
        scenario: '在控制台打印出每行商品明细、距离免邮还差多少（若未满），以及总计。',
        code: `interface OrderItem {
  name: string
  price: number
  cups: number
}
const calcFee = (goods: number): number => (goods >= 30 ? 0 : 5)

function formatReceipt(items: readonly OrderItem[]): string {
  const lines: string[] = []
  let goods = 0
  for (const item of items) {
    if (item.cups <= 0) continue
    const lineCost = item.price * item.cups
    goods += lineCost
    lines.push(\`\${item.name} × \${item.cups} = \${lineCost} 元\`)
  }
  const fee = calcFee(goods)
  lines.push(\`商品：\${goods} 元，运费：\${fee} 元，应付：\${goods + fee} 元\`)
  return lines.join("\\n")
}
console.log(formatReceipt([
  { name: "茶", price: 12, cups: 1 },
  { name: "牛奶", price: 8, cups: 2 },
  { name: "空单", price: 10, cups: 0 },
]))`,
        output: '茶 × 1 = 12 元\n牛奶 × 2 = 16 元\n商品：28 元，运费：5 元，应付：33 元',
        runnableJs: `const calcFee = (goods) => (goods >= 30 ? 0 : 5)
function formatReceipt(items) {
  const lines = []
  let goods = 0
  for (const item of items) {
    if (item.cups <= 0) continue
    const lineCost = item.price * item.cups
    goods += lineCost
    lines.push(\`\${item.name} × \${item.cups} = \${lineCost} 元\`)
  }
  const fee = calcFee(goods)
  lines.push(\`商品：\${goods} 元，运费：\${fee} 元，应付：\${goods + fee} 元\`)
  return lines.join("\\n")
}
console.log(formatReceipt([
  { name: "茶", price: 12, cups: 1 },
  { name: "牛奶", price: 8, cups: 2 },
  { name: "空单", price: 10, cups: 0 },
]))`,
        runnableNote: STRIP_NOTE,
        explanation: [
          '第 8 行参数用 `readonly OrderItem[]` 承诺该函数不会修改调用方的订单数组。',
          '第 12 行用 `continue` 跳过数量为 0 的无效条目，保持主流程平铺直叙。',
          '第 17 行在循环结束拿到整单 `goods = 28` 后才计算运费 `5`，最后用 `lines.join("\\n")` 返回完整文本。',
        ],
        takeaway: '真实业务代码里，“计算并返回字符串/对象”的函数比“里面直接 `console.log`”的函数更好复用、更好测试。',
      },
    ],
    commonErrors: [
      {
        title: '把运费误放在循环里面每行算一次',
        wrongCode: `const order = [
  { name: "茶", price: 12, cups: 2 },
  { name: "牛奶", price: 8, cups: 1 }
]
let total = 0
for (const item of order) {
  const cost = item.price * item.cups
  total += cost + (cost >= 30 ? 0 : 5)
}
console.log(total)`,
        errorOrResult: `输出：42（两行各自不满 30 元，被重复收了两次 5 元运费！）`,
        why: '运费取决于整张订单小计（32 元已免邮），不是取决于单个商品行的金额。',
        fixCode: `const order = [
  { name: "茶", price: 12, cups: 2 },
  { name: "牛奶", price: 8, cups: 1 }
]
let goods = 0
for (const item of order) {
  goods += item.price * item.cups
}
console.log(goods + (goods >= 30 ? 0 : 5))`,
        fixNote: '先把商品小计完全算完，跳出循环后再按整单金额决定运费。',
      },
    ],
    checks: [
      {
        id: 'ts-b-receipt-1',
        kind: 'choice',
        prompt: '订单有 2 杯 12 元的茶和 1 杯 8 元的牛奶，满 30 免运费。应付是多少？',
        options: ['32 元', '37 元', '42 元', '28 元'],
        answer: '32 元',
        explain: '商品小计 `24 + 8 = 32` 元，已经达到 30 元门槛，所以运费为 0。',
      },
      {
        id: 'ts-b-receipt-2',
        kind: 'predict',
        prompt: '把订单改为 1 杯茶（12 元）+ 2 杯牛奶（8 元），写出原程序的两行输出：',
        code: `const order = [
  { price: 12, cups: 1 },
  { price: 8, cups: 2 }
]
let total = 0
for (const item of order) total += item.price * item.cups
console.log("商品", total)
console.log("应付", total + (total >= 30 ? 0 : 5))`,
        answer: '商品 28\n应付 33',
        explain: '商品小计 `12 + 16 = 28` 元，不满 30 元加收 5 元运费，应付 `33` 元。',
      },
    ],
    practices: [
      {
        level: '动手编写',
        prompt: '给 `formatReceipt` 新增“会员 9 折（`isMember: boolean`）”逻辑：先算商品折后价（取整 `Math.round`），再按**折后价**判断是否满 30 免邮。',
        solutionCode: `interface OrderItem { name: string; price: number; cups: number }
function calcDue(items: readonly OrderItem[], isMember: boolean): number {
  let goods = 0
  for (const item of items) {
    goods += item.price * item.cups
  }
  const afterDiscount = isMember ? Math.round(goods * 0.9) : goods
  const fee = afterDiscount >= 30 ? 0 : 5
  return afterDiscount + fee
}
console.log(calcDue([{ name: "茶", price: 12, cups: 2 }, { name: "牛奶", price: 8, cups: 1 }], true))
console.log(calcDue([{ name: "茶", price: 12, cups: 2 }, { name: "牛奶", price: 8, cups: 1 }], false))`,
        answer: '会员折后 `Math.round(32 * 0.9) = 29`，不满 30 收 5 元运费，最终 `34`；非会员 `32`。',
        verifyCriteria: ['按折后价而不是原价判断免邮门槛', '测试会员与非会员两种结果'],
      },
    ],
    video: videoPart('js', 52, '函数封装数组求和'),
    watchFor: '如需补充听讲，可对照视频看函数与数组求和的配合。',
    exercise: '改成一杯茶、两杯牛奶。先独立算出商品小计和应付金额，再改代码验证。',
    answer: '商品 `28` 元，运费 `5` 元，应付 `33` 元。运费取决于整张订单的金额，所以要在循环结束后计算。',
  },
];

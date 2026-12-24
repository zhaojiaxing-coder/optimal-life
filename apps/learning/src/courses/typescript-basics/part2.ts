import type { BasicLesson } from '../types';
import { videoPart } from '../videos';

const TS_RUNNABLE_NOTE = '试跑台运行的是去掉类型标注后的等价 JS；类型检查请在本地用 npx tsc --noEmit 或看下方报错对照。';

export const typescriptBasicsPart2: readonly BasicLesson[] = [
  {
    id: 'switch',
    title: '多分支选择：else if、switch 与三元',
    question: '会员按等级打折，未知等级原价。何时用 else if、switch，还是三元运算符？',
    goal: '能按条件形态选出最清晰的多分支写法，并避开 break 漏写与 else if 顺序陷阱。',
    code: `const tier: string = "silver"
let discount: number
switch (tier) {
  case "gold":
    discount = 0.8
    break
  case "silver":
    discount = 0.9
    break
  default:
    discount = 1
}
console.log(discount)`,
    output: '0.9',
    runnableJs: `const tier = "silver"
let discount
switch (tier) {
  case "gold":
    discount = 0.8
    break
  case "silver":
    discount = 0.9
    break
  default:
    discount = 1
}
console.log(discount)`,
    runnableNote: TS_RUNNABLE_NOTE,
    mentalModel: [
      '固定值枚举匹配用 `switch`，区间或复合条件用 `else if`，二选一直接取值用三元。',
      '运行期 `switch` 按 `===` 严格比较，不会把 `"1"` 当成 `1`；编译期 TS 还会拦住不可能命中的类型分支。',
      '遇到超过三层的条件分支时，先问自己在比对“同一变量的不同取值”，还是在判断“多组不等式范围”。',
    ],
    explanation: [
      '第 1–2 行声明等级字符串与折扣数字；先用 `let` 留出占位，保证每个分支都会给它赋值。',
      '第 3 行把 `tier` 交给 `switch`，逐个按 `===` 比较下面的 `case`。未命中 `"gold"` 时直接跳过第 4–6 行。',
      '第 7–8 行命中 `"silver"`，赋值 `0.9`；第 9 行 `break` 立即跳出整个 `switch`，避免继续执行 `default`。',
      '第 10–11 行 `default` 负责兜底所有未知等级，否则 TS 在严格模式下会抱怨变量可能未赋值。第 13 行输出 `0.9`。',
    ],
    trace: {
      columns: ['tier 值', '匹配路径', 'discount'],
      rows: [
        ['"gold"', 'case "gold" → break', '0.8'],
        ['"silver"', 'case "silver" → break', '0.9'],
        ['"guest"', 'default', '1'],
      ],
    },
    syntaxNotes: [
      { label: 'else if', detail: '适合范围或组合条件；高门槛必须排在低门槛前面。' },
      { label: 'switch + break', detail: '同一值比对多个常量；漏写 `break` 会继续落入下一分支。' },
      { label: 'cond ? a : b', detail: '三元适合简单二选一赋值；不要多层嵌套。' },
    ],
    variants: [
      {
        title: '区间分档：else if 降序排列',
        scenario: '分数转等级属于区间判断，不适合枚举 `switch`。',
        code: `const score: number = 86
let grade: string
if (score >= 90) {
  grade = "A"
} else if (score >= 80) {
  grade = "B"
} else {
  grade = "C"
}
console.log(grade)`,
        output: 'B',
        runnableJs: `const score = 86
let grade
if (score >= 90) {
  grade = "A"
} else if (score >= 80) {
  grade = "B"
} else {
  grade = "C"
}
console.log(grade)`,
        runnableNote: TS_RUNNABLE_NOTE,
        explanation: ['先判 `>= 90` 再判 `>= 80`，86 会稳妥落入 `"B"`；一旦命中最先成立的分支就跳过后续。'],
        takeaway: '区间条件按门槛从高到低排，才能避免低门槛提前吞掉高值。',
      },
      {
        title: '二选一取值：三元运算符',
        scenario: '满 30 元免运费，直接得到结果变量。',
        code: `const total: number = 25
const fee: number = total >= 30 ? 0 : 5
console.log(fee)`,
        output: '5',
        runnableJs: `const total = 25
const fee = total >= 30 ? 0 : 5
console.log(fee)`,
        runnableNote: TS_RUNNABLE_NOTE,
        explanation: ['条件为真取冒号前的值，为假取冒号后的值，比四行 `if` 更紧凑。'],
        takeaway: '表达式能直接赋值给 `const`，比先声明 `let` 再改写更安全。',
      },
    ],
    commonErrors: [
      {
        title: 'switch 漏写 break 引发贯穿',
        wrongCode: `const tier: string = "gold"
let discount: number
switch (tier) {
  case "gold":
    discount = 0.8
  case "silver":
    discount = 0.9
    break
  default:
    discount = 1
}
console.log(discount)`,
        errorOrResult: '输出 0.9（预期 0.8）',
        why: '第 5 行后缺少 `break`，JS 运行时不会报错，而是继续执行 `"silver"` 分支覆盖 `discount`。',
        fixCode: `const tier: string = "gold"
let discount: number
switch (tier) {
  case "gold":
    discount = 0.8
    break
  case "silver":
    discount = 0.9
    break
  default:
    discount = 1
}
console.log(discount)`,
        fixNote: '每个非空 `case` 末尾补 `break`，或在函数里直接 `return`。',
      },
      {
        title: 'else if 顺序写反吞掉高分',
        wrongCode: `const score: number = 95
let grade: string
if (score >= 60) {
  grade = "及格"
} else if (score >= 90) {
  grade = "优秀"
} else {
  grade = "重修"
}
console.log(grade)`,
        errorOrResult: '输出 及格（预期 优秀）',
        why: '`95 >= 60` 先成立，后面的 `score >= 90` 永远没有机会执行。',
        fixCode: `const score: number = 95
let grade: string
if (score >= 90) {
  grade = "优秀"
} else if (score >= 60) {
  grade = "及格"
} else {
  grade = "重修"
}
console.log(grade)`,
        fixNote: '把更严格的高门槛分支放到前面。',
      },
    ],
    checks: [
      {
        id: 'ts-b-switch-1',
        kind: 'choice',
        prompt: '要把数值分数按 90、80、60 划分等级，优先选哪种写法？',
        options: ['从高到低的 if / else if', '逐个数字列举 case 的 switch', '两层嵌套三元运算符'],
        answer: '从高到低的 if / else if',
        explain: '区间判断属于不等式条件，应按门槛降序写 `if / else if`。',
      },
      {
        id: 'ts-b-switch-2',
        kind: 'predict',
        prompt: '预测下面代码会打印什么？',
        code: `const code: number = 2
switch (code) {
  case 1:
    console.log("一")
  case 2:
    console.log("二")
  case 3:
    console.log("三")
    break
  default:
    console.log("其他")
}`,
        answer: '二\n三',
        explain: '命中 `case 2` 后没有 `break`，继续贯穿执行 `case 3` 才停下。',
      },
    ],
    video: videoPart('js', 25, 'if 双分支语句'),
    watchFor: '如需补充听讲，可对照视频看条件分支的流程走向，再回本节区分三种写法。',
    exercise: '把主例子的 `tier` 改成 `"vip"`，输出会是什么？',
    answer: '`"vip"` 未匹配任何 `case`，走 `default` 输出 `1`。',
    practices: [
      {
        level: '读码预测',
        prompt: '预测 `const n = 0; console.log(n > 0 ? "正" : "非正")` 的输出。',
        answer: '非正',
      },
      {
        level: '改错调试',
        prompt: '修复下面漏写 `break` 导致的折扣错误。',
        starterCode: `const role: string = "vip"\nlet rate = 1\nswitch (role) {\n  case "vip":\n    rate = 0.7\n  default:\n    rate = 1\n}\nconsole.log(rate)`,
        hint: '在 `rate = 0.7` 后面加上跳出语句。',
        solutionCode: `const role: string = "vip"\nlet rate = 1\nswitch (role) {\n  case "vip":\n    rate = 0.7\n    break\n  default:\n    rate = 1\n}\nconsole.log(rate)`,
        answer: '在 `case "vip"` 末尾补 `break`，输出 `0.7`。',
      },
      {
        level: '动手编写',
        prompt: '用 `switch` 把 HTTP 状态码 `200`、`404`、`500` 转为中文提示，其余输出 `"未知"`。',
        solutionCode: `const statusCode: number = 404\nlet msg: string\nswitch (statusCode) {\n  case 200:\n    msg = "成功"\n    break\n  case 404:\n    msg = "未找到"\n    break\n  case 500:\n    msg = "服务异常"\n    break\n  default:\n    msg = "未知"\n}\nconsole.log(msg)`,
        answer: '`404` 应输出 `未找到`，并确保每个分支有 `break` 与 `default`（变量名避开全局 `status`）。',
        verifyCriteria: ['包含 `default`', '每个 `case` 有 `break`', '404 输出 `未找到`'],
      },
    ],
  },
  {
    id: 'nullish',
    title: '空值安全：null、undefined、?. 与 ??',
    question: '昵称没填要显示“匿名”，但未读数是 `0` 时不能被当成没填，该怎么写？',
    goal: '分清空值与假值，正确使用 `??` 与 `?.`，并理解 TS 的 `strictNullChecks`。',
    code: `type Profile = { name?: string | null; unread?: number }
const user: Profile = { name: null, unread: 0 }
const displayName: string = user.name ?? "匿名"
const unreadCount: number = user.unread ?? 1
const upperName: string | undefined = user.name?.toUpperCase()
console.log(displayName)
console.log(unreadCount)
console.log(upperName)`,
    output: '匿名\n0\nundefined',
    runnableJs: `const user = { name: null, unread: 0 }
const displayName = user.name ?? "匿名"
const unreadCount = user.unread ?? 1
const upperName = user.name?.toUpperCase()
console.log(displayName)
console.log(unreadCount)
console.log(upperName)`,
    runnableNote: TS_RUNNABLE_NOTE,
    mentalModel: [
      '`undefined` 多为未赋值或缺属性，`null` 是显式留空；`0`、`""`、`false` 都是合法假值，绝不是空值。',
      'TS `strictNullChecks` 在编译期把空值从普通类型里拆出来拦截误用；`?.` 和 `??` 则在 JS 运行时真正短路兜底。',
      '默认用 `??` 给缺失字段补默认值，只有在确实想连 `0`、`""`、`false` 一起覆盖时才退回 `||`。',
    ],
    explanation: [
      '第 1–2 行声明允许缺失或为空的资料对象，`name` 显式设为 `null`，`unread` 是合法数字 `0`。',
      '第 3–4 行使用 `??`：只在左侧是 `null` 或 `undefined` 时才取右侧，所以昵称变 `"匿名"` 而未读数 `0` 原样保留。',
      '第 5 行用 `?.` 安全调用方法：左侧为空时立刻短路返回 `undefined`，不会抛运行时 `TypeError`。第 6–8 行依次输出三项结果。',
    ],
    trace: {
      columns: ['左侧表达式', '?? 结果', '|| 结果'],
      rows: [
        ['null', '右侧默认值', '右侧默认值'],
        ['undefined', '右侧默认值', '右侧默认值'],
        ['0 或 ""', '保留左侧值', '被误换成默认值'],
      ],
    },
    syntaxNotes: [
      { label: '?? vs ||', detail: '赋默认值优先 `??`；只有想连 `0`、`""`、`false` 一起替换时才用 `||`。' },
      { label: '?. 可选链', detail: '左侧为空时直接返回 `undefined`，避免运行时 `TypeError`。' },
      { label: 'strictNullChecks', detail: '开启后 `string` 不再默认包含 `null` 或 `undefined`，强制先判空。' },
    ],
    variants: [
      {
        title: '超时配置：保留合法的 0',
        scenario: '接口超时设 `0` 代表不限制，绝不能用 `||`。',
        code: `const config: { timeoutMs?: number } = { timeoutMs: 0 }
console.log(config.timeoutMs ?? 3000)
console.log(config.timeoutMs || 3000)`,
        output: '0\n3000',
        runnableJs: `const config = { timeoutMs: 0 }
console.log(config.timeoutMs ?? 3000)
console.log(config.timeoutMs || 3000)`,
        runnableNote: TS_RUNNABLE_NOTE,
        explanation: ['第一行保留了 `0`，第二行因为 `0` 是假值而被误改为 `3000`。'],
        takeaway: '数字、布尔、字符串允许取零值或空串时，默认值一律用 `??`。',
      },
      {
        title: '深层属性读取：?. 搭配 ??',
        scenario: '未填写收货地址时安全取出城市名。',
        code: `type Order = { shipping?: { city?: string } }
const order: Order = {}
console.log(order.shipping?.city ?? "未填写")`,
        output: '未填写',
        runnableJs: `const order = {}
console.log(order.shipping?.city ?? "未填写")`,
        runnableNote: TS_RUNNABLE_NOTE,
        explanation: ['`order.shipping` 为 `undefined` 时 `?.` 立即短路，再由 `??` 给出 `"未填写"`。'],
        takeaway: '深层取值先用 `?.` 防崩，再用 `??` 给出确定兜底类型。',
      },
    ],
    commonErrors: [
      {
        title: 'strictNullChecks 下直接读取可能为空的属性',
        wrongCode: `type Profile = { name?: string | null }
const user: Profile = { name: null }
console.log(user.name.length)`,
        errorOrResult: "error TS18049: 'user.name' is possibly 'null' or 'undefined'.",
        why: '`tsc --noEmit --strict` 开启了 `strictNullChecks`，编译器拒绝在未判空时访问 `.length`。',
        fixCode: `type Profile = { name?: string | null }
const user: Profile = { name: null }
console.log(user.name?.length ?? 0)`,
        fixNote: '先用 `?.` 安全访问，再用 `?? 0` 收口成确定数字。',
      },
      {
        title: '用 || 给数字字段兜底吞掉 0',
        wrongCode: `const stock: number | null = 0
console.log(stock || 10)`,
        errorOrResult: '输出 10（把合法的 0 误当缺值）',
        why: 'JS 运行时把 `0` 当作假值，`||` 不区分“没填”和“填了 0”，TS 也不会为此报错。',
        fixCode: `const stock: number | null = 0
console.log(stock ?? 10)`,
        fixNote: '改用 `??`，只回退 `null` 和 `undefined`。',
      },
    ],
    checks: [
      {
        id: 'ts-b-nullish-1',
        kind: 'choice',
        prompt: '当变量可能为 `0`、`null` 或 `undefined`，且 `0` 是合法值时，设默认值应选？',
        options: ['??', '||', '?.'],
        answer: '??',
        explain: '`??` 仅在 `null` 和 `undefined` 时回退，能完整保留 `0`。',
      },
      {
        id: 'ts-b-nullish-2',
        kind: 'predict',
        prompt: '预测下面两行的输出。',
        code: `const note = ""
console.log(note ?? "无备注")
console.log(note || "无备注")`,
        answer: '\n无备注',
        explain: '空字符串 `""` 不是空值，`??` 保留空行；`||` 视其为假值而打印 `"无备注"`。',
      },
    ],
    video: videoPart('ts', 4, '联合类型基础'),
    watchFor: '如需补充听讲，可借该节理解联合类型，再回到本节练习 `??` 与 `?.`。',
    exercise: '把主例子的 `user.unread` 改为 `undefined`，三行分别输出什么？',
    answer: '依次输出 `匿名`、`1`、`undefined`。',
    practices: [
      {
        level: '读码预测',
        prompt: '预测 `const a: number | null = 0; console.log(a ?? 9)` 的输出。',
        answer: '0',
      },
      {
        level: '改错调试',
        prompt: '下面折扣码允许为空串 `""`，修复默认文案误判。',
        starterCode: `const coupon: string | undefined = ""\nconsole.log(coupon || "未选择")`,
        hint: '把逻辑或替换成只针对空值的运算符。',
        solutionCode: `const coupon: string | undefined = ""\nconsole.log(coupon ?? "未选择")`,
        answer: '改用 `coupon ?? "未选择"`，保留合法空串。',
      },
      {
        level: '动手编写',
        prompt: '安全取出 `user.contact?.phone`，若缺失则回退 `"未绑定"`。',
        solutionCode: `type User = { contact?: { phone?: string } }\nconst user: User = {}\nconst phone: string = user.contact?.phone ?? "未绑定"\nconsole.log(phone)`,
        answer: '组合使用 `?.` 与 `??`，输出 `未绑定`。',
        verifyCriteria: ['包含 `?.`', '包含 `?? "未绑定"`', '通过 `--strict` 检查'],
      },
    ],
  },
  {
    id: 'while',
    title: 'while 循环与停止条件',
    question: '还剩 3 杯茶要做。怎样重复提醒，直到待做杯数为 0？',
    goal: '掌握条件循环的终止条件、死循环风险，以及 `while` 与 `do...while` 的选用时机。',
    code: `let left: number = 3
while (left > 0) {
  console.log(left)
  left = left - 1
}
console.log("完成")`,
    output: '3\n2\n1\n完成',
    runnableJs: `let left = 3
while (left > 0) {
  console.log(left)
  left = left - 1
}
console.log("完成")`,
    runnableNote: TS_RUNNABLE_NOTE,
    mentalModel: [
      '先不知轮数、只知“何时停”时用 `while`；已知集合逐项处理时优先用 `for...of`。',
      '每个循环都要写清循环不变量与终止证明：有初始状态、每轮单调逼近、有必达边界。',
      '编译器和 TS 类型系统都无法替你查出所有死循环，边界与步长必须靠自己核对。',
    ],
    explanation: [
      '第 1 行设初始剩余杯数为 `3`。第 2 行在每次进入循环体前检查 `left > 0`，不成立就一次也不进。',
      '第 3–4 行打印当前杯数并把 `left` 减 1；每次严格逼近 `0`，确保有限步后必然停下。',
      '当 `left` 变为 `0` 时条件转假，控制权跳到循环外的第 6 行，打印一次 `"完成"`。',
    ],
    trace: {
      columns: ['轮前 left', 'left > 0', '打印与更新后'],
      rows: [
        ['3', 'true', '打印 3 → 2'],
        ['2', 'true', '打印 2 → 1'],
        ['1', 'true', '打印 1 → 0'],
        ['0', 'false', '退出循环 → 完成'],
      ],
    },
    syntaxNotes: [
      { label: 'while', detail: '先判断再执行，条件一开始为假时执行 0 次。' },
      { label: 'do...while', detail: '先执行再判断，无论条件如何至少执行 1 次。' },
      { label: '死循环风险', detail: '忘写更新语句或更新方向反了，会让进程卡死。' },
    ],
    variants: [
      {
        title: '余额扣款计数',
        scenario: '未知能买几杯，每次扣 18 元直到不够付。',
        code: `let balance: number = 50
let bought: number = 0
while (balance >= 18) {
  balance = balance - 18
  bought = bought + 1
}
console.log(bought, balance)`,
        output: '2 14',
        runnableJs: `let balance = 50
let bought = 0
while (balance >= 18) {
  balance = balance - 18
  bought = bought + 1
}
console.log(bought, balance)`,
        runnableNote: TS_RUNNABLE_NOTE,
        explanation: ['每轮余额减少 18，直到剩下 14 元小于单价，输出杯数和余额。'],
        takeaway: '无法提前确定循环次数时，`while` 比强行算好次数的 `for` 更直白。',
      },
      {
        title: 'do...while 至少执行一次',
        scenario: '先发一次探测请求，再决定是否重试。',
        code: `let attempts: number = 3
do {
  attempts = attempts + 1
  console.log("尝试第", attempts)
} while (attempts < 3)`,
        output: '尝试第 4',
        runnableJs: `let attempts = 3
do {
  attempts = attempts + 1
  console.log("尝试第", attempts)
} while (attempts < 3)`,
        runnableNote: TS_RUNNABLE_NOTE,
        explanation: ['虽然 `attempts` 已不小于 3，但 `do...while` 仍会先跑一次再检查。'],
        takeaway: '“先做一次、再问要不要重来”才用 `do...while`，其余场合用 `while`。',
      },
    ],
    commonErrors: [
      {
        title: '边界写成 >= 0 多跑一轮',
        wrongCode: `let left: number = 2
while (left >= 0) {
  console.log(left)
  left = left - 1
}`,
        errorOrResult: '输出 2、1、0（多出一轮 0）',
        why: '`left` 为 `0` 时 `>= 0` 仍成立，导致多做了一次“剩 0 杯”的提醒。',
        fixCode: `let left: number = 2
while (left > 0) {
  console.log(left)
  left = left - 1
}`,
        fixNote: '检查边界是否应排除 `0`，避免差一错误。',
      },
      {
        title: '误用 while 处理已失控的步长导致死循环',
        wrongCode: `let count: number = 1
while (count > 0 && count < 4) {
  console.log(count)
  count = count + 1
}`,
        errorOrResult: '输出 1、2、3（对比：漏写上限或写反方向会卡死）',
        why: '若把 `count = count + 1` 写成 `count = count - 1` 或漏掉更新，条件永远不会转假，直接阻塞整个运行线程。',
        fixCode: `let count: number = 1
while (count <= 3) {
  console.log(count)
  count = count + 1
}`,
        fixNote: '写循环前先写清上限条件与单调更新方向，必要时加最大重试次数兜底。',
      },
    ],
    checks: [
      {
        id: 'ts-b-while-1',
        kind: 'choice',
        prompt: '条件一开始就不成立时，`while` 与 `do...while` 有何区别？',
        options: ['while 执行 0 次，do...while 执行 1 次', '两者都执行 0 次', 'while 执行 1 次，do...while 执行 0 次'],
        answer: 'while 执行 0 次，do...while 执行 1 次',
        explain: '`do...while` 把条件检查放在末尾，因此至少执行一次循环体。',
      },
      {
        id: 'ts-b-while-2',
        kind: 'predict',
        prompt: '把主例子的 `left` 初始值改为 `0`，输出是什么？',
        answer: '完成',
        explain: '第一次 `0 > 0` 即为假，跳过循环体，直接打印 `"完成"`。',
      },
    ],
    video: videoPart('js', 31, 'while 循环'),
    watchFor: '如需补充听讲，可对照视频观察每轮执行后程序跳回哪一行检查条件。',
    exercise: '若把 `left = left - 1` 错写成 `left = left + 1`，会发生什么？',
    answer: '`left` 越来越大，`left > 0` 永远成立，程序陷入死循环。',
    practices: [
      {
        level: '读码预测',
        prompt: '预测 `let n = 4; while (n > 1) { n = n - 2 }; console.log(n)` 的输出。',
        answer: '0',
      },
      {
        level: '改错调试',
        prompt: '修复下面无法停止的倒计时循环。',
        starterCode: `let sec: number = 3\nwhile (sec > 0) {\n  console.log(sec)\n  sec = sec + 1\n}`,
        hint: '把变化方向改成朝 `0` 靠近。',
        solutionCode: `let sec: number = 3\nwhile (sec > 0) {\n  console.log(sec)\n  sec = sec - 1\n}`,
        answer: '改为 `sec = sec - 1`，输出 3、2、1 后结束。',
      },
      {
        level: '动手编写',
        prompt: '用 `while` 把 `100` 反复除以 `2`（用 `Math.floor` 取整），统计降到 `1` 或以下需要几步。',
        solutionCode: `let val: number = 100\nlet steps: number = 0\nwhile (val > 1) {\n  val = Math.floor(val / 2)\n  steps = steps + 1\n}\nconsole.log(steps)`,
        answer: '输出 `6`（100→50→25→12→6→3→1，共 6 步）。',
        verifyCriteria: ['使用 `while (val > 1)`', '每轮更新 `val` 与 `steps`', '输出 `6`'],
      },
    ],
  },
  {
    id: 'array',
    title: '数组与下标',
    question: '小票有三笔金额。怎么只改第二项，并安全拿到最后一项？',
    goal: '理解零基下标、`const` 引用与元素修改的区别，以及越界读取时的 TS 保护。',
    code: `const prices: number[] = [12, 8, 15]
console.log(prices[0])
prices[1] = 10
console.log(prices[1])
console.log(prices.at(-1))
console.log(prices.length)`,
    output: '12\n10\n15\n3',
    runnableJs: `const prices = [12, 8, 15]
console.log(prices[0])
prices[1] = 10
console.log(prices[1])
console.log(prices.at(-1))
console.log(prices.length)`,
    runnableNote: TS_RUNNABLE_NOTE,
    mentalModel: [
      '`const` 锁住的是变量绑定（引用地址），不锁数组内部元素；想让编译器禁改内容，要写 `readonly number[]`。',
      'JS 运行时越界读取会静默返回 `undefined`，不会报错；TS 默认仍当成 `number`，开启 `noUncheckedIndexedAccess` 后才会标成 `number | undefined`。',
      '日常读取末位元素优先用 `at(-1)`，少写容易差一出错的 `arr[arr.length - 1]`。',
    ],
    explanation: [
      '第 1 行声明数字数组，长度 `3`，合法下标只有 `0`、`1`、`2`。第 2 行取出首项 `12`。',
      '第 3–4 行改写下标 `1`（第二项）为 `10`，证明 `const` 声明的数组仍允许修改内部元素。',
      '第 5 行用 `at(-1)` 从末尾倒数取最后一项 `15`（空数组时返回 `undefined`）；第 6 行打印总个数 `3`。',
    ],
    trace: {
      columns: ['操作', '返回值', '数组变化'],
      rows: [
        ['prices[0]', '12', '不变'],
        ['prices[1] = 10', '10', '[12, 10, 15]'],
        ['prices.at(-1)', '15', '不变'],
      ],
    },
    syntaxNotes: [
      { label: 'number[]', detail: '限定每项都是数字；混入字符串会在编译期报错。' },
      { label: 'at(-1)', detail: '负下标从末尾倒数，比 `arr[arr.length - 1]` 易读。' },
      { label: 'noUncheckedIndexedAccess', detail: '开启后 `prices[i]` 类型变为 `number | undefined`，防越界崩溃。' },
    ],
    variants: [
      {
        title: '队尾读取并安全兜底',
        scenario: '可能遇到空数组，取最后一项时用 `?? 0`。',
        code: `const empty: readonly number[] = []
const last: number = empty.at(-1) ?? 0
console.log(last)`,
        output: '0',
        runnableJs: `const empty = []
const last = empty.at(-1) ?? 0
console.log(last)`,
        runnableNote: TS_RUNNABLE_NOTE,
        explanation: ['`readonly` 防止误改原数组，`at(-1) ?? 0` 安全处理空数组。'],
        takeaway: '需要只读契约时写 `readonly T[]`，`const` 本身不防元素被改写。',
      },
      {
        title: '追加元素后观察下标',
        scenario: '待办列表新增一项并查看新长度和末位下标。',
        code: `const tasks: string[] = ["买茶", "取件"]
tasks.push("核对账单")
console.log(tasks.length, tasks[2])`,
        output: '3 核对账单',
        runnableJs: `const tasks = ["买茶", "取件"]
tasks.push("核对账单")
console.log(tasks.length, tasks[2])`,
        runnableNote: TS_RUNNABLE_NOTE,
        explanation: ['长度从 2 变为 3，新元素落在下标 `length - 1` 即 `2`。'],
        takeaway: '末尾新增元素后，新元素的下标永远等于旧数组的 `length`。',
      },
    ],
    commonErrors: [
      {
        title: '给 const 数组变量重新赋值',
        wrongCode: `const prices: number[] = [12, 8, 15]
prices = [1, 2]`,
        errorOrResult: "error TS2588: Cannot assign to 'prices' because it is a constant.",
        why: '`const` 禁止把变量名改成指向另一个新数组，尽管允许改写 `prices[1]`。',
        fixCode: `let prices: number[] = [12, 8, 15]
prices = [1, 2]
console.log(prices.length)`,
        fixNote: '确实要整组替换时改用 `let`；否则只改元素或新建新变量。',
      },
      {
        title: '未判空就调用越界下标方法',
        wrongCode: `const prices: number[] = [12, 8, 15]
console.log(prices[9].toFixed(2))`,
        errorOrResult: "error TS2532: Object is possibly 'undefined'.（开启 --noUncheckedIndexedAccess）",
        why: '运行时 `prices[9]` 是 `undefined`，直接调 `.toFixed` 会抛错；开启该编译选项可提前拦住。',
        fixCode: `const prices: number[] = [12, 8, 15]
console.log((prices[9] ?? 0).toFixed(2))`,
        fixNote: '先用 `?? 0` 兜底再格式化数字。',
      },
    ],
    checks: [
      {
        id: 'ts-b-array-1',
        kind: 'choice',
        prompt: '对于 `const prices: number[] = [12, 8]`，以下哪种操作合法？',
        options: ['prices[0] = 20', 'prices = [20, 8]', 'prices[0] = "20"'],
        answer: 'prices[0] = 20',
        explain: '`const` 允许改写现有数组元素，但不允许重新赋值变量或塞入错误类型。',
      },
      {
        id: 'ts-b-array-2',
        kind: 'predict',
        prompt: '预测 `console.log([12, 8, 15][5])` 的运行时输出。',
        answer: 'undefined',
        explain: 'JS 访问越界下标不会抛异常，而是返回 `undefined`。',
      },
    ],
    video: videoPart('js', 41, '数组的基本使用'),
    watchFor: '如需补充听讲，可对照视频看数组声明与下标读写，留意末位下标与长度差 1。',
    exercise: '在主例子末尾追加 `prices.push(6)`，新的 `length` 和 `prices.at(-1)` 是多少？',
    answer: '`length` 是 `4`，`prices.at(-1)` 是 `6`。',
    practices: [
      {
        level: '读码预测',
        prompt: '预测 `const a = ["x", "y", "z"]; console.log(a.at(-2))` 的输出。',
        answer: 'y',
      },
      {
        level: '改错调试',
        prompt: '修复下面取最后一项差一越界的错误。',
        starterCode: `const list: number[] = [10, 20, 30]\nconsole.log(list[list.length])`,
        hint: '最后一项下标比长度小 1，也可以用 `at(-1)`。',
        solutionCode: `const list: number[] = [10, 20, 30]\nconsole.log(list.at(-1))`,
        answer: '改为 `list.at(-1)` 或 `list[list.length - 1]`，输出 `30`。',
      },
      {
        level: '动手编写',
        prompt: '声明一个 `readonly string[]`，安全读取第 5 项，不存在时输出 `"空"`。',
        solutionCode: `const tags: readonly string[] = ["工作", "阅读"]\nconsole.log(tags[4] ?? "空")`,
        answer: '下标 4 越界得到 `undefined`，经 `??` 输出 `空`。',
        verifyCriteria: ['使用 `readonly string[]`', '用 `?? "空"` 兜底', '输出 `空`'],
      },
    ],
  },
  {
    id: 'for',
    title: 'for...of 遍历与累计初值',
    question: '清单有多笔金额，怎样不碰下标就把求和、连乘、最大值都算对？',
    goal: '熟练用 `for...of` 按值遍历，并为求和、连乘、求极值选对初始值。',
    code: `const prices: number[] = [12, 8, 15]
let total: number = 0
for (const price of prices) {
  total = total + price
}
console.log(total)`,
    output: '35',
    runnableJs: `const prices = [12, 8, 15]
let total = 0
for (const price of prices) {
  total = total + price
}
console.log(total)`,
    runnableNote: TS_RUNNABLE_NOTE,
    mentalModel: [
      '只关心每一项的值时优先 `for...of`，天然避开下标越界；需要索引或倒序才换经典 `for`。',
      '累计初值必须与运算匹配：求和用 `0`，连乘用 `1`，求极值先判空再取首项 `arr[0]`。',
      '`for...of` 每轮都会新建一次循环变量绑定，所以不用改写它时直接写 `const` 最清晰。',
    ],
    explanation: [
      '第 1 行定义金额数组。第 2 行在循环外声明累加器 `total` 并设加法初值 `0`；放进循环体会被每轮清零。',
      '第 3 行每轮按顺序把一个元素绑定到 `const price`，不用维护下标或担心 `length` 差一。',
      '第 4 行把当前金额加回 `total`；三轮结束自动退出，第 6 行打印最终合计 `35`。',
    ],
    trace: {
      columns: ['当前 price', '累加过程', '新的 total'],
      rows: [
        ['12', '0 + 12', '12'],
        ['8', '12 + 8', '20'],
        ['15', '20 + 15', '35'],
      ],
    },
    syntaxNotes: [
      { label: '求和初值 0', detail: '0 加任何数不变，空数组自然得到 0。' },
      { label: '连乘初值 1', detail: '1 乘任何数不变；若误设 0，结果永远是 0。' },
      { label: '极值取首项', detail: '全负数时设 0 会凭空多出最大值 0，须先判空再取 `arr[0]`。' },
    ],
    variants: [
      {
        title: '连乘计算综合折扣',
        scenario: '叠加三张折扣券，必须从 `1` 开始累乘。',
        code: `const factors: number[] = [0.9, 0.8, 0.5]
let finalRate: number = 1
for (const f of factors) {
  finalRate = finalRate * f
}
console.log(finalRate.toFixed(2))`,
        output: '0.36',
        runnableJs: `const factors = [0.9, 0.8, 0.5]
let finalRate = 1
for (const f of factors) {
  finalRate = finalRate * f
}
console.log(finalRate.toFixed(2))`,
        runnableNote: TS_RUNNABLE_NOTE,
        explanation: ['初值用 `1` 依次乘以三个系数，输出 `0.36`。'],
        takeaway: '做连乘或叠加百分比系数时，初值永远从 `1` 起步。',
      },
      {
        title: '负数数组求最大值',
        scenario: '冬季三天零下气温，找出最高温。',
        code: `const temps: number[] = [-8, -3, -12]
let maxTemp = temps[0] ?? -Infinity
for (const t of temps) {
  if (t > maxTemp) maxTemp = t
}
console.log(maxTemp)`,
        output: '-3',
        runnableJs: `const temps = [-8, -3, -12]
let maxTemp = temps[0] ?? -Infinity
for (const t of temps) {
  if (t > maxTemp) maxTemp = t
}
console.log(maxTemp)`,
        runnableNote: TS_RUNNABLE_NOTE,
        explanation: ['用首项 `-8`（搭配 `?? -Infinity` 满足 TS 空值检查）起步，得到真实最高温 `-3`。'],
        takeaway: '求最大或最小值时不要猜一个魔法数字 `0`，用数组自身元素起步更稳妥。',
      },
    ],
    commonErrors: [
      {
        title: '全负数求最大值却用 0 当初值',
        wrongCode: `const temps: number[] = [-8, -3, -12]
let maxTemp: number = 0
for (const t of temps) {
  if (t > maxTemp) maxTemp = t
}
console.log(maxTemp)`,
        errorOrResult: '输出 0（数据里根本没有 0）',
        why: '所有温度都小于 0，`if` 从未成立，最后原样输出了凭空设定的初值 `0`。',
        fixCode: `const temps: number[] = [-8, -3, -12]
let maxTemp: number = temps[0] ?? -Infinity
for (const t of temps) {
  if (t > maxTemp) maxTemp = t
}
console.log(maxTemp)`,
        fixNote: '把初值改为首项（空数组时回退 `-Infinity` 或单独返回 `undefined`）。',
      },
      {
        title: '连乘累计器误用初值 0',
        wrongCode: `const nums: number[] = [2, 3, 5]
let prod: number = 0
for (const n of nums) {
  prod = prod * n
}
console.log(prod)`,
        errorOrResult: '输出 0（预期 30）',
        why: '任何数乘以 `0` 都等于 `0`，TS 只看类型全为 `number`，不会提醒这个算术陷阱。',
        fixCode: `const nums: number[] = [2, 3, 5]
let prod: number = 1
for (const n of nums) {
  prod = prod * n
}
console.log(prod)`,
        fixNote: '乘法累计器须以单位元 `1` 初始化。',
      },
    ],
    checks: [
      {
        id: 'ts-b-for-1',
        kind: 'choice',
        prompt: '给可能全是负数的数组求最大值，初值应该怎么选？',
        options: ['取数组首项（先处理空数组）', '固定写 0', '固定写 1'],
        answer: '取数组首项（先处理空数组）',
        explain: '用 `0` 会让全负数结果失真；取首项才能保证候选来自真实数据。',
      },
      {
        id: 'ts-b-for-2',
        kind: 'predict',
        prompt: '把主例子的 `console.log(total)` 移到 `total = total + price` 下一行，会打印什么？',
        answer: '12\n20\n35',
        explain: '每完成一轮累加就打印一次当前小计。',
      },
    ],
    video: videoPart('js', 36, '遍历数组'),
    watchFor: '如需补充听讲，可把视频里的下标取值与本节的 `price` 逐项对照。',
    exercise: '若把 `let total = 0` 移进循环体第一行，最后 `total` 会是多少？',
    answer: '外部无法访问，且每轮都会归零；块内变量只在当轮存在。',
    practices: [
      {
        level: '读码预测',
        prompt: '预测 `let p = 0; for (const n of [2, 3, 4]) { p = p * n }; console.log(p)` 的输出。',
        answer: '0',
      },
      {
        level: '改错调试',
        prompt: '修复下面连乘结果总是 0 的问题。',
        starterCode: `const nums: number[] = [2, 3, 5]\nlet prod = 0\nfor (const n of nums) {\n  prod = prod * n\n}\nconsole.log(prod)`,
        hint: '乘法单位元不是 0。',
        solutionCode: `const nums: number[] = [2, 3, 5]\nlet prod = 1\nfor (const n of nums) {\n  prod = prod * n\n}\nconsole.log(prod)`,
        answer: '初值改为 `1`，输出 `30`。',
      },
      {
        level: '动手编写',
        prompt: '用 `for...of` 计算 `[-5, -2, -9]` 的最小值。',
        solutionCode: `const nums: number[] = [-5, -2, -9]\nlet minVal = nums[0] ?? Infinity\nfor (const n of nums) {\n  if (n < minVal) minVal = n\n}\nconsole.log(minVal)`,
        answer: '输出 `-9`。',
        verifyCriteria: ['初值取首项而非 0', '使用 `for...of`', '输出 `-9`'],
      },
    ],
  },
  {
    id: 'loops-control',
    title: '下标循环与流程控制：break / continue / 早返回',
    question: '扫描日志时，怎么跳过空行、遇到首个错误就停，并少写几层缩进？',
    goal: '能分辨经典 `for` 与 `for...of`、正确使用 `break` 与 `continue`，并用早返回压平嵌套。',
    code: `const logs: string[] = ["", "ok", "ERR:timeout", "ok"]
for (let i = 0; i < logs.length; i++) {
  const line = logs[i] ?? ""
  if (line === "") continue
  console.log(\`\${i}:\${line}\`)
  if (line.startsWith("ERR")) break
}`,
    output: '1:ok\n2:ERR:timeout',
    runnableJs: `const logs = ["", "ok", "ERR:timeout", "ok"]
for (let i = 0; i < logs.length; i++) {
  const line = logs[i] ?? ""
  if (line === "") continue
  console.log(\`\${i}:\${line}\`)
  if (line.startsWith("ERR")) break
}`,
    runnableNote: TS_RUNNABLE_NOTE,
    mentalModel: [
      '需要下标、倒序或隔步遍历时用经典 `for`；只需正序读值时仍优先 `for...of`，避免写错循环边界。',
      '`continue` 只跳过当前这一轮，`break` 结束整个循环；函数内用早返回 `return` 能直接收尾并压平嵌套。',
      '看到循环外设 `let found = false` 再配合多层 `if...else` 时，通常意味着该抽成函数用早返回。',
    ],
    explanation: [
      '第 1–2 行用经典 `for` 维护下标 `i`，从 `0` 走到 `length - 1`，方便在输出里拼出日志行号。',
      '第 3–4 行取出当前行并用 `?? ""` 满足严格索引检查；空串触发 `continue`，直接跳过本轮后面的语句进入下一轮。',
      '第 5–6 行印出 `1:ok` 与 `2:ERR:timeout`；一旦开头是 `"ERR"`，`break` 立刻退出循环，末尾 `"ok"` 不会被扫到。',
    ],
    trace: {
      columns: ['下标 i', 'line 内容', '动作'],
      rows: [
        ['0', '""', 'continue（跳过）'],
        ['1', '"ok"', '打印 1:ok'],
        ['2', '"ERR:timeout"', '打印后 break'],
      ],
    },
    syntaxNotes: [
      { label: 'continue', detail: '只结束本轮剩余代码，立刻开启下一轮。' },
      { label: 'break', detail: '立刻结束所在循环，跳到循环外第一行。' },
      { label: '早返回 return', detail: '函数里命中条件直接返回，比层层 `if...else` 更扁平易读。' },
    ],
    variants: [
      {
        title: '倒序找最近一次成功记录',
        scenario: '经典 `for` 擅长从末尾往前扫。',
        code: `const states: string[] = ["ok", "fail", "ok", "fail"]
for (let i = states.length - 1; i >= 0; i--) {
  if (states[i] === "ok") {
    console.log("最近成功下标:", i)
    break
  }
}`,
        output: '最近成功下标: 2',
        runnableJs: `const states = ["ok", "fail", "ok", "fail"]
for (let i = states.length - 1; i >= 0; i--) {
  if (states[i] === "ok") {
    console.log("最近成功下标:", i)
    break
  }
}`,
        runnableNote: TS_RUNNABLE_NOTE,
        explanation: ['从 `length - 1` 倒数到 `0`，命中第一个 `"ok"` 立刻 `break`。'],
        takeaway: '倒序扫描找“最近一次”记录，可以节省整段反转数组的开销。',
      },
      {
        title: '函数内早返回替代 break',
        scenario: '消除布尔标记与多层缩进。',
        code: `function firstError(logs: string[]): string | null {
  for (const line of logs) {
    if (line === "") continue
    if (line.startsWith("ERR")) return line
  }
  return null
}
console.log(firstError(["", "ok", "ERR:500"]))`,
        output: 'ERR:500',
        runnableJs: `function firstError(logs) {
  for (const line of logs) {
    if (line === "") continue
    if (line.startsWith("ERR")) return line
  }
  return null
}
console.log(firstError(["", "ok", "ERR:500"]))`,
        runnableNote: TS_RUNNABLE_NOTE,
        explanation: ['遇到错误直接 `return`，不用再设 `found` 变量，主路径干净利落。'],
        takeaway: '早返回把异常和命中情况尽早收口，让读者一眼看清主流程。',
      },
    ],
    commonErrors: [
      {
        title: '把 continue 错写成 break',
        wrongCode: `const logs: string[] = ["", "ok", "ERR:timeout"]
for (let i = 0; i < logs.length; i++) {
  const line = logs[i] ?? ""
  if (line === "") break
  console.log(line)
}`,
        errorOrResult: '无任何输出（提前终止）',
        why: '第 0 行就是空串，`break` 直接杀死了整个循环，后面的日志全部漏检。',
        fixCode: `const logs: string[] = ["", "ok", "ERR:timeout"]
for (let i = 0; i < logs.length; i++) {
  const line = logs[i] ?? ""
  if (line === "") continue
  console.log(line)
}`,
        fixNote: '“忽略这一条继续往后看”必须用 `continue`。',
      },
      {
        title: '循环条件写成 i <= length 越界',
        wrongCode: `const items: string[] = ["a", "b"]
for (let i = 0; i <= items.length; i++) {
  console.log(i, items[i])
}`,
        errorOrResult: '末尾多出 2 undefined',
        why: '长度为 2 时最大有效下标是 `1`，`<=` 会多跑一次 `i = 2` 越界读取。',
        fixCode: `const items: string[] = ["a", "b"]
for (let i = 0; i < items.length; i++) {
  console.log(i, items[i])
}`,
        fixNote: '零基数组正向遍历一律用 `i < arr.length`。',
      },
    ],
    checks: [
      {
        id: 'ts-b-loops-control-1',
        kind: 'choice',
        prompt: '下面哪种场景最需要经典下标 `for` 而非 `for...of`？',
        options: ['从末尾倒序查找并打印下标', '给数组每个数累加求和', '判断数组中是否存在负数'],
        answer: '从末尾倒序查找并打印下标',
        explain: '`for...of` 只正序给值；倒序、隔步和读取索引位置适合经典 `for`。',
      },
      {
        id: 'ts-b-loops-control-2',
        kind: 'predict',
        prompt: '预测下面代码输出什么？',
        code: `for (let i = 0; i < 5; i++) {
  if (i === 2) continue
  if (i === 4) break
  console.log(i)
}`,
        answer: '0\n1\n3',
        explain: '跳过 `2`，在 `4` 时终止循环，因此打印 `0`、`1`、`3`。',
      },
    ],
    video: videoPart('js', 36, '遍历数组'),
    watchFor: '如需补充听讲，可对照视频里的下标循环，再回到本节练习 `continue` 与早返回。',
    exercise: '把主例子的第 1 项 `""` 移到 `"ok"` 后面，输出的行号会变成什么？',
    answer: '`"ok"` 在下标 `0`，`"ERR:timeout"` 在下标 `2`，输出 `0:ok` 与 `2:ERR:timeout`。',
    practices: [
      {
        level: '读码预测',
        prompt: '预测 `for (let i = 3; i > 0; i--) { if (i === 2) break; console.log(i) }` 输出。',
        answer: '3',
      },
      {
        level: '改错调试',
        prompt: '修复下面统计正数和时把 `0` 误停掉的错误。',
        starterCode: `let sum = 0\nfor (const n of [4, 0, 6]) {\n  if (n <= 0) break\n  sum = sum + n\n}\nconsole.log(sum)`,
        hint: '跳过非正数而非结束整个循环。',
        solutionCode: `let sum = 0\nfor (const n of [4, 0, 6]) {\n  if (n <= 0) continue\n  sum = sum + n\n}\nconsole.log(sum)`,
        answer: '将 `break` 改为 `continue`，输出 `10`。',
      },
      {
        level: '动手编写',
        prompt: '写函数 `firstOver(nums, limit)`，用早返回找出首个大于 `limit` 的数，没有则返回 `null`。',
        solutionCode: `function firstOver(nums: number[], limit: number): number | null {\n  for (const n of nums) {\n    if (n > limit) return n\n  }\n  return null\n}\nconsole.log(firstOver([3, 9, 12], 8))`,
        answer: '输出 `9`。',
        verifyCriteria: ['使用早返回', '未命中返回 `null`', '无多余标记变量'],
      },
    ],
  },
  {
    id: 'array-methods',
    title: '数组常用方法：改原数组 vs 返回新数组',
    question: '要筛选有货商品、取名称并检查是否缺货，怎么避免意外改坏原数组？',
    goal: '分清会改原数组的方法与返回新数据的方法，并掌握 `map`、`filter`、`find`、`some`/`every`、`reduce` 的选用规则。',
    code: `type Item = { name: string; price: number; inStock: boolean }
const items: Item[] = [
  { name: "茶", price: 12, inStock: true },
  { name: "糕点", price: 18, inStock: false },
  { name: "坚果", price: 20, inStock: true },
]
const names: string[] = items.filter((item) => item.inStock).map((item) => item.name)
const hasExpensive: boolean = items.some((item) => item.price >= 20)
const allPriced: boolean = items.every((item) => item.price > 0)
const firstOut = items.find((item) => !item.inStock)
console.log(names.join("、"))
console.log(hasExpensive, allPriced)
console.log(firstOut?.name ?? "全部有货")`,
    output: '茶、坚果\ntrue true\n糕点',
    runnableJs: `const items = [
  { name: "茶", price: 12, inStock: true },
  { name: "糕点", price: 18, inStock: false },
  { name: "坚果", price: 20, inStock: true },
]
const names = items.filter((item) => item.inStock).map((item) => item.name)
const hasExpensive = items.some((item) => item.price >= 20)
const allPriced = items.every((item) => item.price > 0)
const firstOut = items.find((item) => !item.inStock)
console.log(names.join("、"))
console.log(hasExpensive, allPriced)
console.log(firstOut?.name ?? "全部有货")`,
    runnableNote: TS_RUNNABLE_NOTE,
    mentalModel: [
      '先分副作用：`push`/`pop` 直接改原数组；`slice`/`includes`/`map`/`filter`/`find` 均不改原数组。',
      '单步纯数字汇总可用 `reduce`；一旦包含条件分支、提前 `break` 或多种累加状态，优先 `for...of` 保可读性。',
      '编译期 TS 会把 `find` 的返回值标成 `T | undefined`，迫使你先判空，防住运行时空指针崩溃。',
    ],
    explanation: [
      '第 1–6 行定义商品数组。第 7 行先用 `filter` 筛选有货项，再链式 `map` 提取商品名；原数组 `items` 保持不变。',
      '第 8–9 行 `some` 判断“至少一个满足”，`every` 判断“全部满足”，都返回布尔值并在结果确定时提前短路。',
      '第 10 行 `find` 返回首个缺货对象或 `undefined`；第 11–13 行拼接名称、打印检查结果，并用 `?.` 与 `??` 安全兜底。',
    ],
    trace: {
      columns: ['方法', '是否改原数组', '返回值'],
      rows: [
        ['push / pop', '会修改', '新长度 / 被删元素'],
        ['slice / includes', '不修改', '新子数组 / 布尔值'],
        ['map / filter / find', '不修改', '新数组 / 子集 / 首项或 undefined'],
      ],
    },
    syntaxNotes: [
      { label: 'map vs filter', detail: '`map` 改形状保持长度不变；`filter` 保留原形状只筛选子集。' },
      { label: 'some vs every', detail: '任一成立用 `some`，全员达标用 `every`。' },
      { label: 'reduce vs for...of', detail: '简单求和用 `reduce`；复杂逻辑回退 `for...of` 避免晦涩写法。' },
    ],
    variants: [
      {
        title: 'push/pop 与 slice/includes 对照',
        scenario: '直观区分哪些操作会动到原数据。',
        code: `const tags: string[] = ["a", "b", "c"]
const copy = tags.slice(0, 2)
tags.push("d")
const removed = tags.pop()
console.log(copy.join(","), tags.includes("b"), removed, tags.length)`,
        output: 'a,b true d 3',
        runnableJs: `const tags = ["a", "b", "c"]
const copy = tags.slice(0, 2)
tags.push("d")
const removed = tags.pop()
console.log(copy.join(","), tags.includes("b"), removed, tags.length)`,
        runnableNote: TS_RUNNABLE_NOTE,
        explanation: ['`slice` 复制前两项不影响 `tags`；`push`/`pop` 直接增删原数组末尾。'],
        takeaway: '需要保留原数组给后续步骤用时，优先 `slice` 或展开 `[...arr, x]`。',
      },
      {
        title: 'reduce 简洁求和',
        scenario: '无复杂分支时，一行完成总价汇总。',
        code: `const nums: number[] = [12, 18, 20]
const sum: number = nums.reduce((acc, n) => acc + n, 0)
console.log(sum)`,
        output: '50',
        runnableJs: `const nums = [12, 18, 20]
const sum = nums.reduce((acc, n) => acc + n, 0)
console.log(sum)`,
        runnableNote: TS_RUNNABLE_NOTE,
        explanation: ['第二个参数 `0` 是初值；若逻辑需要 `break` 或多种计数，改用 `for...of`。'],
        takeaway: '判断 `reduce` 值不值得用：同事能否在三秒内读懂累加器类型和含义。',
      },
    ],
    commonErrors: [
      {
        title: '误把 push 的返回值当新数组',
        wrongCode: `const list: number[] = [1, 2]
const next: number[] = list.push(3)`,
        errorOrResult: "error TS2322: Type 'number' is not assignable to type 'number[]'.",
        why: '`push` 修改原数组后返回的是**新长度数字**（此处为 `3`），不是数组本身。',
        fixCode: `const list: number[] = [1, 2]
const next: number[] = [...list, 3]
console.log(next.join(","))`,
        fixNote: '需要不改原数组的新副本时用 `[...list, 3]` 或先 `slice()` 再 `push`。',
      },
      {
        title: '不判空直接取 find 返回值属性',
        wrongCode: `type Item = { name: string; inStock: boolean }
const items: Item[] = [{ name: "茶", inStock: true }]
const firstOut = items.find((item) => !item.inStock)
console.log(firstOut.name)`,
        errorOrResult: "error TS18048: 'firstOut' is possibly 'undefined'.",
        why: '`find` 找不到匹配项时返回 `undefined`，TS 严格模式强制先判空。',
        fixCode: `type Item = { name: string; inStock: boolean }
const items: Item[] = [{ name: "茶", inStock: true }]
const firstOut = items.find((item) => !item.inStock)
console.log(firstOut?.name ?? "全部有货")`,
        fixNote: '搭配 `?.` 与 `??` 安全读取属性。',
      },
    ],
    checks: [
      {
        id: 'ts-b-array-methods-1',
        kind: 'choice',
        prompt: '下面哪一组方法**不会**修改原数组？',
        options: ['slice、map、filter', 'push、pop、filter', 'push、slice、includes'],
        answer: 'slice、map、filter',
        explain: '`push` 和 `pop` 会原地改动数组；`slice`、`map`、`filter` 均返回新数组。',
      },
      {
        id: 'ts-b-array-methods-2',
        kind: 'predict',
        prompt: '预测 `const arr = [1, 2]; console.log(arr.push(3))` 的输出。',
        answer: '3',
        explain: '`push` 返回追加后的新长度，而不是新数组。',
      },
    ],
    video: videoPart('js', 134, '数组的 map 和 join 方法'),
    watchFor: '如需补充听讲，可对照视频看 `map` 与 `join` 的串联写法，再对照本节表格记副作用。',
    exercise: '若把主例子所有商品的 `inStock` 都设为 `true`，第 13 行输出什么？',
    answer: '`find` 返回 `undefined`，经 `?.` 和 `??` 后输出 `全部有货`。',
    practices: [
      {
        level: '读码预测',
        prompt: '预测 `[1, 2, 3, 4].filter((n) => n % 2 === 0).map((n) => n * 10).join("-")` 输出。',
        answer: '20-40',
      },
      {
        level: '改错调试',
        prompt: '修复下面误用 `push` 返回值的写法，保留原数组不变。',
        starterCode: `const base: number[] = [1, 2]\nconst added: number[] = base.push(3)\nconsole.log(base.length, added.length)`,
        hint: '用展开语法生成新数组。',
        solutionCode: `const base: number[] = [1, 2]\nconst added: number[] = [...base, 3]\nconsole.log(base.length, added.length)`,
        answer: '改为 `[...base, 3]`，输出 `2 3`。',
      },
      {
        level: '动手编写',
        prompt: '对 `[10, 25, 8, 40]` 筛选出大于 `10` 的数，用 `reduce` 求和并输出。',
        solutionCode: `const scores: number[] = [10, 25, 8, 40]\nconst total: number = scores.filter((n) => n > 10).reduce((acc, n) => acc + n, 0)\nconsole.log(total)`,
        answer: '输出 `65`。',
        verifyCriteria: ['使用 `filter` 与 `reduce`', '传入初值 `0`', '输出 `65`'],
      },
    ],
  },
];

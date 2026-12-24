import type { BasicLesson } from '../types';
import { videoPart } from '../videos';

export const pythonBasicsPart1: readonly BasicLesson[] = [
  {
    id: 'print',
    title: '第一行代码与输出',
    question: '买了两杯茶，每杯 12 元。怎么让电脑先写出商品名，再算出要付多少钱？',
    goal: '分清原样文字与表达式求值，掌握 print() 的 sep、end 默认规则。',
    code: `print("茶")
print(12 * 2)`,
    output: '茶\n24',
    mentalModel: [
      '`print()` 把括号里的内容先求值，再转成文字送到终端屏幕（标准输出）。它只执行你写下的指令，不会自动补单位或标题。',
      '加引号还是不加引号：想原样显示字面字符（商品名、提示语、分隔符）就加引号；想先计算算式或读取变量值就不加引号。',
    ],
    explanation: [
      '第 1 行调用 `print("茶")`。英文双引号标记文本边界，引号本身不会打印出来；执行完 `print()` 默认换行。',
      '第 2 行执行 `print(12 * 2)`。Python 先算出括号内表达式的值 `24`，再交给 `print()` 显示。若给算式加上引号，屏幕只会照抄文字 `12 * 2`。',
      '`print()` 接收多个参数时，默认用单个空格拼接（`sep=" "`），末尾自动换行（`end="\\n"`）。空括号 `print()` 会输出一个空行，适合在终端给结果分段。',
      '输出方式取舍：多条独立记录优先分写多行 `print()`；同一行的标签与数值优先用逗号传多参数（如 `print("合计", 24)`），省去手动敲空格和转字符串。',
    ],
    syntaxNotes: [
      {
        label: 'sep 分隔符',
        detail: '控制同一行多个参数之间的连接文本，默认是 `" "`；设为 `sep="-"` 或 `sep=""` 可改成短横线或紧贴拼接。',
      },
      {
        label: 'end 结尾符',
        detail: '控制每次打印末尾附加什么，默认是 `"\\n"` 换行；设为 `end=" "` 可让下一次输出接在同一行。',
      },
      {
        label: '单引号与双引号',
        detail: 'Python 中 `\'茶\'` 与 `"茶"` 等价，只需成对闭合。文本里自带英文撇号时，外层改用双引号更省转义。',
      },
    ],
    variants: [
      {
        title: '物流面单编号拼接',
        scenario: '把多段编码用短横线连起来，并在同一行末尾接上状态词。',
        code: `print("SF", "2025", "0819", sep="-", end=" ")
print("已揽收")`,
        output: 'SF-2025-0819 已揽收',
        explanation: [
          '第 1 行 `sep="-"` 替代默认空格，`end=" "` 把换行换成单个空格，光标停在同一行等待后续输出。',
          '第 2 行继续接在刚才的空格后打印，适合拼装命令行状态行。',
        ],
        takeaway: '需要把两步计算的结果写在同一行时，改动 `end` 比拼大字符串更清晰。',
      },
      {
        title: '命令行步骤与空行分段',
        scenario: '打印进度提示，空一行后再紧贴显示完成百分比。',
        code: `print("步骤", 1, "共", 3)
print()
print("完成:", 100, "%", sep="")`,
        output: '步骤 1 共 3\n\n完成:100%',
        explanation: [
          '第 1 行沿用默认 `sep=" "`，四个参数间自动插入空格。',
          '第 2 行空括号只输出换行；第 3 行设置 `sep=""`，去掉数字与百分号之间的多余空格。',
        ],
        takeaway: '单位符号（如 `%`、`元`）紧跟数字时，优先用 `sep=""` 或 f-string 控制间距。',
      },
    ],
    commonErrors: [
      {
        title: '误用中文引号',
        wrongCode: `print(“茶”)`,
        errorOrResult: "SyntaxError: invalid character '“' (U+201C)",
        why: '中文输入法打出的弯引号不是 Python 合法语法记号，解释器在词法阶段就会直接拒绝运行。',
        fixCode: `print("茶")`,
        fixNote: '把括号里的引号切回英文半角成对引号 `""` 或 `\'\'`。',
      },
      {
        title: '把算式放进引号里',
        wrongCode: `print("12 * 2")`,
        errorOrResult: '12 * 2',
        why: '代码不报错，但引号把算式变成了普通文字，Python 不会替你做乘法。',
        fixCode: `print(12 * 2)`,
        fixNote: '去掉包裹算式的引号，让 Python 先求值再打印。',
      },
    ],
    checks: [
      {
        id: 'py-b-print-1',
        kind: 'choice',
        prompt: '下面两行代码执行后，终端输出是什么？',
        code: `print("A", "B", sep="/", end="!")
print("C")`,
        options: ['A/B!C', 'A/B!\nC', 'A / B!C', 'A/B C'],
        answer: 'A/B!C',
        explain: '`sep="/"` 让 `"A"` 和 `"B"` 用斜杠相连，`end="!"` 取代了默认换行，所以 `"C"` 紧接在感叹号后面。',
      },
      {
        id: 'py-b-print-2',
        kind: 'predict',
        prompt: '写出下面两行代码的准确输出（含换行）：',
        code: `print("3 + 4")
print(3 + 4)`,
        answer: '3 + 4\n7',
        explain: '第 1 行带引号，照原样打印文字 `3 + 4`；第 2 行不带引号，先算出 `7` 再输出。',
      },
    ],
    video: videoPart('python', 6, '用 print 输出文字'),
    watchFor: '如需补充听讲，可对照视频看引号边界与运行按钮位置。',
    exercise: '把第 2 行换成 `print("12 * 2")`。第二行还会显示 24 吗？',
    answer: '会显示 `12 * 2`。引号内是普通文字，去掉引号才会执行乘法得到 `24`。',
    practices: [
      {
        level: '读码预测',
        prompt: '先在脑中推演下面代码打印几行、每行内容是什么，再核对答案。',
        starterCode: `print("Hi", 2025, sep=":")
print("ok", end="")
print("!")`,
        answer: '两行：`Hi:2025` 和 `ok!`。',
        verifyCriteria: ['第 1 行中间是冒号且无空格', '第 2 行 `ok` 与 `!` 紧贴在同一行'],
      },
      {
        level: '改错调试',
        prompt: '下面代码想打印 `总额: 24`，请找出两处问题并修正。',
        starterCode: `print("总额:", "12 * 2")`,
        hint: '把算式从引号里拿出来，避免让 `print()` 照抄算式。',
        solutionCode: `print("总额:", 12 * 2)`,
        answer: '去掉 `"12 * 2"` 的引号。默认 `sep=" "` 会在冒号和 `24` 之间自动补一个空格。',
        verifyCriteria: ['输出准确为 `总额: 24`'],
      },
      {
        level: '动手编写',
        prompt: '用两条 `print()` 在同一行打印 `2025-08-19 晴`（日期部分用 `sep="-"` 传入三个字段）。',
        solutionCode: `print("2025", "08", "19", sep="-", end=" ")
print("晴")`,
        answer: '第一条设 `sep="-"` 和 `end=" "`，第二条直接打印 `"晴"`。',
        verifyCriteria: ['使用两条 `print()`', '终端只有一行输出 `2025-08-19 晴`'],
      },
    ],
  },
  {
    id: 'variables',
    title: '变量与赋值',
    question: '单价和杯数以后都会改。给数起名字后，改其中一个，已算好的总价会跟着变吗？',
    goal: '建立“名字绑定对象”的心智模型，分清不可变对象重绑与可变对象原地改动。',
    code: `price = 12
cups = 2
total = price * cups
cups = 3
print(total, cups)`,
    output: '24 3',
    mentalModel: [
      'Python 的赋值不是“把值塞进固定盒子”，而是**把名字标签贴到某个对象上**。等号右侧先算出结果对象，左侧名字再指向它。',
      '为什么改 `cups` 不影响 `total`：整数属于不可变对象，重绑 `cups` 只是撕下标签贴到新对象 `3` 上，`total` 仍贴在 `24`。只有像列表这类可变对象被原地修改时，共享同一对象的所有名字才会同步看到变化。',
    ],
    explanation: [
      '第 1、2 行创建整数 `12`、`2`，分别绑定给 `price` 和 `cups`。`=` 读作“把名字绑向右侧对象”，不是数学里永久成立的等式。',
      '第 3 行先读取当时绑定的 `12` 与 `2`，算出 `24` 后让 `total` 指向它。`total` 记住的是这次的**结果对象**，不会存下一条自动重算的公式。',
      '第 4 行把 `cups` 改贴到新对象 `3`，`price` 和 `total` 的指向纹丝不动。因此第 5 行输出 `24 3`，而非 `36 3`。',
      '写法取舍：希望派生值随原值更新时，应在修改后重新计算或封装成函数现算；希望保留旧数值快照时，用另一名字绑住旧整数即可，遇到列表、字典等可变对象时才需要显式复制。',
    ],
    trace: {
      columns: ['执行行', '绑定快照', '说明'],
      rows: [
        ['1–2', 'price→12, cups→2', '各自绑定整数对象'],
        ['3', 'total→24', '按当前值算出结果并绑定'],
        ['4', 'cups→3, total→24', '只改贴 cups，total 不重算'],
        ['5', '输出 24 3', '读取两个名字当前指向的值'],
      ],
    },
    syntaxNotes: [
      {
        label: '命名规范',
        detail: '只能用字母、数字、下划线且不能以数字开头，区分大小写；多词变量统一用小写下划线（如 `unit_price`）。',
      },
      {
        label: '别覆盖内建名',
        detail: '不要给变量起名叫 `print`、`list`、`str`、`sum`，一旦覆盖，本文件后面就无法再调用同名内建函数。',
      },
      {
        label: '一行交换两值',
        detail: '写 `a, b = b, a` 时，Python 会先打包右侧当前值再按位置重绑，不需要手动开临时变量 `tmp`。',
      },
    ],
    variants: [
      {
        title: '账户余额快照',
        scenario: '扣款前留存一份旧余额，验证整数重绑不会改写快照。',
        code: `balance = 100
snapshot = balance
balance = balance - 35
print(snapshot, balance)`,
        output: '100 65',
        explanation: [
          '第 2 行让 `snapshot` 和 `balance` 暂时指向同一个 `100`。',
          '第 3 行算出新对象 `65` 并改绑 `balance`，`snapshot` 仍稳稳指向 `100`。',
        ],
        takeaway: '不可变对象（整数、字符串、元组）放心直接赋值留快照。',
      },
      {
        title: '共享可变列表预告',
        scenario: '两个名字贴着同一份购物车列表，原地追加一项会产生联动。',
        code: `cart = ["牛奶"]
alias = cart
cart.append("面包")
print(alias)`,
        output: "['牛奶', '面包']",
        explanation: [
          '第 2 行没有复制列表，只是给同一个列表多贴了标签 `alias`。',
          '第 3 行 `.append()` 原地修改列表内容，第 4 行通过 `alias` 看到的是同一份清单。',
        ],
        takeaway: '后续学到列表与字典时，若想隔离改动，需要写 `cart.copy()` 而不是直接 `=`。',
      },
    ],
    commonErrors: [
      {
        title: '读取尚未赋值的变量',
        wrongCode: `print(amount)
amount = 50`,
        errorOrResult: "NameError: name 'amount' is not defined",
        why: 'Python 从上往下逐行执行，第 1 行查找 `amount` 时，第 2 行的赋值还没发生。',
        fixCode: `amount = 50
print(amount)`,
        fixNote: '先完成赋值绑定，再在后面的代码里读取该变量。',
      },
      {
        title: '意外覆盖内建函数名',
        wrongCode: `print = 10
print("hi")`,
        errorOrResult: "TypeError: 'int' object is not callable",
        why: '第 1 行把名字 `print` 改绑成了整数 `10`，第 2 行再去调用它时，整数不能加括号执行。',
        fixCode: `count = 10
print("hi", count)`,
        fixNote: '避开 `print`、`list`、`str`、`id` 等内建名，改用具业务含义的名字。',
      },
    ],
    checks: [
      {
        id: 'py-b-variables-1',
        kind: 'choice',
        prompt: '执行 `x = 1; y = x; x = 2` 与 `a = [1]; b = a; a.append(2)` 后，`y` 和 `b` 分别是？',
        options: ['1 和 [1, 2]', '2 和 [1, 2]', '1 和 [1]', '2 和 [1]'],
        answer: '1 和 [1, 2]',
        explain: '`x = 2` 是重绑整数，`y` 仍指向 `1`；`a.append(2)` 是原地改动同一列表，所以 `b` 也看到 `[1, 2]`。',
      },
      {
        id: 'py-b-variables-2',
        kind: 'predict',
        prompt: '写出下面代码的输出：',
        code: `a = 5
b = 9
a, b = b, a
print(a, b)`,
        answer: '9 5',
        explain: '第 3 行先取右侧 `(9, 5)`，再同时重绑给 `a` 和 `b`，完成两值交换。',
      },
    ],
    video: videoPart('python', 8, '变量'),
    watchFor: '如需补充听讲，可对照视频看变量首次获得绑定值的那一行。',
    exercise: '在示例第 3 行计算 `total` 之前把 `cups = 3` 挪上去，输出会变成什么？',
    answer: '变成 `36 3`。第 3 行读到的是已更新为 `3` 的 `cups`，算出的 `total` 就是 `36`。',
    practices: [
      {
        level: '读码预测',
        prompt: '写出最终打印的两数，并解释为何 `old` 没变。',
        starterCode: `score = 80
old = score
score = score + 5
print(old, score)`,
        answer: '`80 85`。第 3 行把 `score` 改绑到新整数 `85`，`old` 仍指向 `80`。',
        verifyCriteria: ['正确算出 `80 85`', '说出重绑与快照区别'],
      },
      {
        level: '改错调试',
        prompt: '下面代码无法运行，找出命名冲突并改写。',
        starterCode: `str = "茶"
print(str(12))`,
        hint: '`str` 原本是把值转成文本的内建函数。',
        solutionCode: `item = "茶"
print(item, str(12))`,
        answer: '不要用 `str` 当变量名，改名后内建函数 `str()` 就能正常调用。',
        verifyCriteria: ['不再报错', '保留对 `str(12)` 的正常调用'],
      },
      {
        level: '动手编写',
        prompt: '定义 `unit_price = 18` 和 `qty = 3`，算出 `total` 后再把 `qty` 改为 `4` 并重新计算 `new_total`，打印两次结果。',
        solutionCode: `unit_price = 18
qty = 3
total = unit_price * qty
qty = 4
new_total = unit_price * qty
print(total, new_total)`,
        answer: '先绑定算出 `54`，改完 `qty` 后需重新写乘法表达式才得到 `72`。',
        verifyCriteria: ['输出 `54 72`', '变量名符合 snake_case'],
      },
    ],
  },
  {
    id: 'types',
    title: '数据类型与显式转换',
    question: '收银机里的 12 和菜单文字 "12" 长得一样，分别做加法、乘法或用 type() 检查，结果相同吗？',
    goal: '分清 int、float、str、bool 四种类型，掌握隐式提升与显式转换边界。',
    code: `print(12 + 12, type(12))
print("12" + "12", type("12"))
print(12.5 * 2, type(12 / 2))
print(type(True), isinstance(True, int))`,
    output: "24 <class 'int'>\n1212 <class 'str'>\n25.0 <class 'float'>\n<class 'bool'> True",
    mentalModel: [
      'Python 是**强类型、动态类型**语言：变量名不锁死类型，但**每个对象都自带明确的类型标签**，决定 `+`、`*` 是做算术还是拼文本。',
      '隐式还是显式：`int` 和 `float` 混算及真除法 `/` 会自动提升为 `float`；而 `str` 与数字之间绝不静默互转，必须显式调用 `int()`、`float()` 或 `str()`，从源头杜绝算错账。',
    ],
    explanation: [
      '第 1 行两个整数相加做算术求和得 `24`，`type(12)` 返回 `<class \'int\'>`。不带小数点的数字字面量默认都是 `int`。',
      '第 2 行两个字符串间的 `+` 含义变成首尾拼接，得到 `"1212"`。同样一个加号，行为完全由操作数类型决定。',
      '第 3 行展示隐式提升：`12.5 * 2` 自动变为浮点数 `25.0`；即使刚好整除，`12 / 2` 也固定返回 `float`（需要整数商时改用 `//`）。',
      '第 4 行提示一个常见细节：`bool` 是 `int` 的子类，因此 `isinstance(True, int)` 返回 `True`（`True == 1`、`False == 0`），统计列表里纯数字个数时需留神。',
    ],
    trace: {
      columns: ['表达式', '结果与类型', '规则说明'],
      rows: [
        ['12 + 12', '24 (int)', '同为数值，算术相加'],
        ['"12" + "12"', '"1212" (str)', '同为文本，首尾拼接'],
        ['"12" * 2', '"1212" (str)', '文本乘整数，重复拼接'],
        ['12 / 2', '6.0 (float)', '真除法恒返回浮点数'],
      ],
    },
    syntaxNotes: [
      {
        label: '四大核心类型',
        detail: '`int` 精确整数、`float` 双精度浮点、`str` 文本、`bool` 布尔值（首字母必须大写 `True`、`False`）。',
      },
      {
        label: '+ 与 * 的边界',
        detail: '`str + str` 可拼接，`str * int` 可重复；但 `"12" + 2` 和 `"12" * 2.0` 都会直接抛出 `TypeError`。',
      },
      {
        label: '/ 与 // 与 %',
        detail: '`/` 得浮点商，`//` 向下取整商（`-5 // 2` 得 `-3`），`%` 取余数，三者各司其职。',
      },
      {
        label: 'type() vs isinstance()',
        detail: '调试打印精确类型用 `type(x)`；业务判断包含子类关系用 `isinstance(x, int)`。',
      },
    ],
    variants: [
      {
        title: '分账整除与浮点精度',
        scenario: '拆分金额时比较 `/`、`//`、`%`，并观察二进制浮点的经典误差。',
        code: `subtotal = 199 + 100
print(subtotal / 2, subtotal // 2, subtotal % 2)
print(0.1 + 0.2)`,
        output: '149.5 149 1\n0.30000000000000004',
        explanation: [
          '第 2 行同时算出精确均值、每人整元数与多出的 1 元余数。',
          '第 3 行说明 `float` 采用二进制近似存储十进制小数，财务金额建议存整数“分”或改用标准库 `decimal.Decimal`。',
        ],
        takeaway: '需要精确比较小数时，别直接用 `0.1 + 0.2 == 0.3`。',
      },
      {
        title: '报表横线与页码拼接',
        scenario: '用字符串重复画分隔线，再显式转页码拼接标题。',
        code: `line = "-" * 10
page = 3
print(line + " 第" + str(page) + "页 " + line)`,
        output: '---------- 第3页 ----------',
        explanation: [
          '第 1 行利用 `str * int` 一次生成十个短横线，比手打十个字符更好改长度。',
          '第 3 行用 `str(page)` 把整数转成文本后再与两侧文字相加，避免 `TypeError`。',
        ],
        takeaway: '用 `+` 拼文本时，混入的每个数字都必须显式包一层 `str()`（更推荐用 f-string）。',
      },
    ],
    commonErrors: [
      {
        title: '字符串与整数直接相加',
        wrongCode: `print("合计:" + 24)`,
        errorOrResult: 'TypeError: can only concatenate str (not "int") to str',
        why: 'Python 不会猜你是想做加法还是拼文字，遇到 `str + int` 直接报错拒绝执行。',
        fixCode: `print("合计:" + str(24))`,
        fixNote: '显式写成 `str(24)`，或者改用 `print("合计:", 24)` / f-string。',
      },
      {
        title: '把小数字符串直接交给 int()',
        wrongCode: `print(int("12.5"))`,
        errorOrResult: "ValueError: invalid literal for int() with base 10: '12.5'",
        why: '`int()` 只接受看起来像整数的文本，带小数点的 `"12.5"` 不算合法整数字面量。',
        fixCode: `print(int(float("12.5")))`,
        fixNote: '先用 `float()` 解析小数，再按业务决定截断 `int()` 还是四舍五入 `round()`。',
      },
    ],
    checks: [
      {
        id: 'py-b-types-1',
        kind: 'choice',
        prompt: '`type(10 / 2)`、`type(10 // 2)`、`type("10" * 2)` 三者的结果依次是？',
        options: ['float、int、str', 'int、int、str', 'float、float、int', 'int、float、str'],
        answer: 'float、int、str',
        explain: '真除法 `/` 恒返回 `float`；整除 `//` 在两操作数都是整数时返回 `int`；字符串乘整数仍返回 `str`。',
      },
      {
        id: 'py-b-types-2',
        kind: 'predict',
        prompt: '写出下面两行代码的输出：',
        code: `print("3" * 2 + "0")
print(3 * 2 + 0)`,
        answer: '330\n6',
        explain: '第 1 行先重复 `"3"` 得 `"33"` 再拼 `"0"`；第 2 行做整数乘法加零得 `6`。',
      },
    ],
    video: videoPart('python', 12, '数据类型'),
    watchFor: '如需补充听讲，可对照视频看带引号与不带引号的数据在运算时的差别。',
    exercise: '把 `12 + 12` 与 `"12" + "12"` 中的 `+` 都改成 `*`，右侧都放整数 `2`，输出分别是什么？',
    answer: '`12 * 2` 得 `24`，`"12" * 2` 会把文本重复两次得 `1212`。',
    practices: [
      {
        level: '读码预测',
        prompt: '不运行代码，写出三行输出。',
        starterCode: `print(type(4 / 2))
print(True + True)
print("5" * 3)`,
        answer: '`<class \'float\'>`、`2`、`555`。',
        verifyCriteria: ['知道 `4 / 2` 仍是 `float`', '知道 `True` 参与算术时等价于 `1`'],
      },
      {
        level: '改错调试',
        prompt: '修复下面代码中的类型错误，使其输出 `共 15 分钟`。',
        starterCode: `mins = "15"
print("共 " + (mins + 0) + " 分钟")`,
        hint: '检查 `mins` 现在是字符串还是整数。',
        solutionCode: `mins = 15
print("共 " + str(mins + 0) + " 分钟")`,
        answer: '把 `mins` 转为整数后再做加法，拼回文本时再用 `str()` 转换。',
        verifyCriteria: ['正常输出 `共 15 分钟`'],
      },
      {
        level: '动手编写',
        prompt: '把总秒数 `185` 拆分成几分几秒并打印成 `3 分 5 秒`。',
        solutionCode: `total_sec = 185
minutes = total_sec // 60
seconds = total_sec % 60
print(minutes, "分", seconds, "秒")`,
        answer: '使用 `//` 求整分钟，`%` 求剩余秒数。',
        verifyCriteria: ['输出含 `3` 和 `5`', '未使用手算写死结果'],
      },
    ],
  },
  {
    id: 'input',
    title: '输入清理与安全解析',
    question: '用户在键盘输入 "  3  " 或误输 "三"，怎么避免程序崩溃或算出一长串重复文字？',
    goal: '牢记 input() 恒返回 str，养成“先 .strip() 清理、再显式转换、边界处捕获 ValueError”的习惯。',
    code: `raw = input()
clean = raw.strip()
cups = int(clean)
print(cups * 12)`,
    input: '  3  ',
    output: '36',
    mentalModel: [
      '所有来自用户的键盘输入都是不可信文本。**`input()` 无论你输入 `3`、`3.5` 还是 `True`，返回值永远是 `str`**，程序必须先清理再转换。',
      '解析方式取舍：确定是整数时用 `int(raw.strip())`；可能含小数时用 `float()`；面向真实用户的命令行入口，在边界包一层 `try/except ValueError`，给出提示而不是让报错直接打断程序。',
    ],
    explanation: [
      '第 1 行运行到 `input()` 时程序暂停等待键盘回车，收下这一行并去掉末尾换行符。输入 `  3  ` 时，`raw` 仍保留首尾空格。',
      '第 2 行调用 `.strip()` 去除首尾空白（空格、`\\t`、`\\r`），得到 `"3"`。即使 `int(" 3 ")` 本身能容忍空格，先清理仍必不可少——判空或匹配口令时多一个空格就会出错。',
      '第 3 行用 `int(clean)` 将文本转成整数 `3`。如果省掉这一步直接拿 `clean * 12`，Python 不会报错，而是静默把 `"3"` 重复十二次。',
      '第 4 行拿整数相乘输出 `36`。如果输入是 `""`、`3.5` 或 `"三"`，第 3 行会抛出 `ValueError`；真实程序需用 `try/except` 兜底（见变体 1），别盲目依赖 `.isdigit()`。',
    ],
    trace: {
      columns: ['输入 raw', 'clean = raw.strip()', 'int(clean) 结果'],
      rows: [
        ['"  3  "', '"3"', '3（合法整数）'],
        ['""', '""', 'ValueError（空串）'],
        ['"3.5"', '"3.5"', 'ValueError（含小数点）'],
        ['"三"', '"三"', 'ValueError（非数字字符）'],
      ],
    },
    syntaxNotes: [
      {
        label: 'input("提示语")',
        detail: '括号里传提示文本时，Python 会先把它原样打印到屏幕（不换行），再停下来等用户输入。',
      },
      {
        label: '.isdigit() 的盲区',
        detail: '`"3".isdigit()` 为 `True`，但 `"-3".isdigit()` 和 `"3.5".isdigit()` 都是 `False`；校验负数与小数优先用 `try/except`。',
      },
      {
        label: '解析带小数输入',
        detail: '`int("3.5")` 会直接失败；应先 `float(clean)` 拿到浮点数，再视需要保留小数或显式取整。',
      },
    ],
    variants: [
      {
        title: '体温登记安全解析',
        scenario: '封装边界解析函数，遇到 `"未测"` 这类异常文本时返回 `None` 而不是崩掉。',
        code: `def parse_temp(raw):
    try:
        return float(raw.strip())
    except ValueError:
        return None

print(parse_temp(" 36.8 "), parse_temp("未测"))`,
        output: '36.8 None',
        explanation: [
          '第 2–5 行把不可信文本转浮点数的逻辑关进 `try/except ValueError`，合法值返回 `float`，非法值返回 `None`。',
          '第 7 行验证了两类典型输入：带空格的小数与中文备注，程序都平稳运行。',
        ],
        takeaway: '凡是外部输入的数字解析，都值得单独收口到一个带 `ValueError` 处理的小步骤里。',
      },
      {
        title: '一行输入拆分两个字段',
        scenario: '用户用逗号同时输入城市和年份，分别去空格后把年份加 1。',
        code: `line = " 北京 , 2025 "
city, year_text = line.split(",")
print(city.strip(), int(year_text.strip()) + 1)`,
        output: '北京 2026',
        explanation: [
          '第 2 行按逗号切成两部分并拆包；此时两侧文本仍带着多余空格。',
          '第 3 行先 `.strip()` 再分别输出与转换，`int("2025") + 1` 得到 `2026`。',
        ],
        takeaway: '拆完分隔符的每个字段仍要各自 `.strip()`，别假设用户在逗号后不敲空格。',
      },
    ],
    commonErrors: [
      {
        title: '忘记转类型直接相乘',
        wrongCode: `cups = "2"
print(cups * 5)`,
        errorOrResult: '22222',
        why: '`input()` 拿到的是字符串，直接乘整数 `5` 会触发文本重复，不会报错但金额全错。',
        fixCode: `cups = int("2")
print(cups * 5)`,
        fixNote: '在参与任何算术运算之前，先用 `int()` 或 `float()` 显式转换。',
      },
      {
        title: '空回车直接交给 int()',
        wrongCode: `print(int(""))`,
        errorOrResult: "ValueError: invalid literal for int() with base 10: ''",
        why: '用户直接敲回车时 `raw` 是空字符串 `""`，它无法转成任何整数。',
        fixCode: `raw = ""
clean = raw.strip()
print(int(clean) if clean else 0)`,
        fixNote: '转换前先判断 `clean` 是否为空，或放进 `try/except ValueError` 给出默认值。',
      },
    ],
    checks: [
      {
        id: 'py-b-input-1',
        kind: 'choice',
        prompt: '哪种方式能把 `"-12"` 正确识别为整数，同时不误判 `"3.5"` 和 `"三"`？',
        options: [
          '用 try/except ValueError 包裹 int(raw.strip())',
          '先判断 raw.strip().isdigit()',
          '直接用 float(raw.strip()) 判断',
          '判断 len(raw) > 0 后直接乘',
        ],
        answer: '用 try/except ValueError 包裹 int(raw.strip())',
        explain: '`.isdigit()` 会把负号判成 `False`；`float()` 会放行 `"3.5"`；只有 `try/except ValueError` 包住 `int()` 最准确。',
      },
      {
        id: 'py-b-input-2',
        kind: 'predict',
        prompt: '写出下面两行代码的输出：',
        code: `raw = " 4 "
print(raw.strip() * 2, int(raw.strip()) * 2)`,
        answer: '44 8',
        explain: '左边仍是字符串 `"4"`，乘 `2` 重复得到 `"44"`；右边转成整数 `4` 后乘 `2` 得到 `8`。',
      },
    ],
    video: videoPart('python', 14, 'input 与键盘输入'),
    watchFor: '如需补充听讲，可对照视频看按回车前程序停在哪一行。',
    exercise: '输入 `2`，分别用 `int(clean) * 12` 和 `clean * 12` 运行，输出有何差异？',
    answer: '前者输出 `24`；后者 `clean` 仍是字符串 `"2"`，乘 `12` 会输出十二个 `2`。',
    practices: [
      {
        level: '读码预测',
        prompt: '分别输入 `"  7 "` 与 `"0"` 时，代码会输出什么？',
        starterCode: `raw = "  7 "
print(int(raw.strip()) + 3)`,
        answer: '输入 `"  7 "` 输出 `10`；输入 `"0"` 输出 `3`。',
        verifyCriteria: ['正确算出 `10` 与 `3`'],
      },
      {
        level: '改错调试',
        prompt: '修复下面代码，使 `raw = " 12.5 "` 能算出两倍价格 `25.0`。',
        starterCode: `raw = " 12.5 "
print(int(raw) * 2)`,
        hint: '带小数点的数字文本不能直接交给 `int()`。',
        solutionCode: `raw = " 12.5 "
print(float(raw.strip()) * 2)`,
        answer: '改用 `float(raw.strip())`，避免 `ValueError`。',
        verifyCriteria: ['输出为 `25.0`', '无异常抛出'],
      },
      {
        level: '动手编写',
        prompt: '写一个函数 `safe_int(raw)`：去除首尾空白后尝试转 `int`，非法输入统一返回 `0`。',
        solutionCode: `def safe_int(raw):
    try:
        return int(raw.strip())
    except ValueError:
        return 0`,
        answer: '用 `try/except ValueError` 包裹 `int(raw.strip())`，失败时返回 `0`。',
        verifyCriteria: ['`safe_int(" -5 ")` 返回 `-5`', '`safe_int("")` 和 `safe_int("abc")` 返回 `0`'],
      },
    ],
  },
  {
    id: 'strings',
    title: '字符串切片、方法与格式化',
    question: '拿到一条日志 "  [WARN] disk=87.456  "，怎么截出级别、清理空格并保留两位小数输出？',
    goal: '掌握正负下标、半开切片 [start:end:step]、不可变方法链与 f-string 格式说明符。',
    code: `raw = "  [WARN] disk=87.456  "
clean = raw.strip()
level = clean[1:5]
usage = float(clean.split("=")[1])
print(f"{level.lower()} | {usage:.2f}%")`,
    output: 'warn | 87.46%',
    mentalModel: [
      '字符串是**不可变的字符序列**：从左往右下标从 `0` 开始，从右往左从 `-1` 开始。所有方法（`.strip()`、`.lower()`、`.replace()`）都**返回新字符串**，不会改写原文本。',
      '切片 `[start:end:step]` 采用**左闭右开**：包含 `start`、不含 `end`。这样 `end - start` 正好等于截取长度，而且 `s[:k] + s[k:]` 拼回去无缝不重。',
    ],
    explanation: [
      '第 1、2 行清理首尾空白得到 `"[WARN] disk=87.456"`。必须把结果重新赋给 `clean`；如果只单独写 `raw.strip()`，原变量 `raw` 不会有任何变化。',
      '第 3 行 `clean[1:5]` 从下标 `1`（`W`）取到下标 `5` 之前（不含 `]`），精确切出 `"WARN"`。用负下标也能从右定位，例如 `clean[-1]` 是 `"6"`，`clean[::-1]` 按步长 `-1` 反转文本。',
      '第 4 行用 `.split("=")` 拆成列表 `["[WARN] disk", "87.456"]`，再取 `[1]` 并转 `float`。位置固定的短格式适合切片；分隔符清晰的键值或 CSV 字段优先用 `.split()`。',
      '第 5 行用 f-string 拼装输出：`{level.lower()}` 转小写，`{usage:.2f}` 按两位小数四舍五入显示（只改变显示，不改 `usage` 原值）。相比 `+` 拼接，f-string 不用手动套 `str()`，更直观。',
    ],
    trace: {
      columns: ['表达式', '返回值', '要点'],
      rows: [
        ['clean[0]', '"["', '正下标从 0 开始'],
        ['clean[1:5]', '"WARN"', '含 1 不含 5，共 4 个字符'],
        ['clean[-3:]', '"456"', '负下标从右侧倒数 3 位到末尾'],
        ['clean[::-1][:6]', '"654.78"', '步长 -1 反转后再取前 6 位'],
        ['f"{usage:.2f}"', '"87.46"', '仅格式化展示，四舍五入到 2 位'],
      ],
    },
    syntaxNotes: [
      {
        label: '下标 vs 切片越界',
        detail: '`s[99]` 会直接抛出 `IndexError`；而切片 `s[1:99]` 会安静截到末尾，不会报错。',
      },
      {
        label: '常用方法四件套',
        detail: '`.strip()` 去首尾空白、`.lower()` 转小写、`.split(sep)` 按分隔符拆成列表、`.replace(old, new)` 替换子串；全都返回新对象。',
      },
      {
        label: 'f-string 常用格式',
        detail: '`{x:.2f}` 两位小数、`{x:,}` 千分位、`{x:04d}` 左侧补零到 4 位、`{s:>6}` 右对齐。',
      },
      {
        label: '选切片还是 .split()',
        detail: '长度固定的字段（如 `"2025-08-19"` 的年月）用切片利落；长度不定的字段（如 `k=v`、句子分词）用 `.split()` 更稳。',
      },
    ],
    variants: [
      {
        title: '手机号脱敏与隔位抽样',
        scenario: '保留前 3 位与后 4 位做展示脱敏，并演示步长切片 `::2`。',
        code: `phone = "13800138000"
masked = phone[:3] + "****" + phone[-4:]
every_two = phone[::2]
print(masked, every_two)`,
        output: '138****8000 180300',
        explanation: [
          '第 2 行省略 `start` 的 `[:3]` 从头取到下标 3 之前，`[-4:]` 从倒数第 4 位取到末尾。',
          '第 3 行 `[::2]` 省略起止，只指定步长 `2`，从下标 0 开始每隔一位取一个字符。',
        ],
        takeaway: '脱敏固定位数文本用 `[:m]` 与 `[-n:]` 组合，代码一眼就能核对露出的位数。',
      },
      {
        title: '带千分位价格行清洗',
        scenario: '把分号分隔的记录清洗掉空格和逗号，再按千分位两位小数格式化输出。',
        code: `row = "  laptop; 1,299.5  "
name, price_text = row.strip().split(";")
price = float(price_text.replace(",", "").strip())
print(f"{name.upper()}: ¥{price:,.2f}")`,
        output: 'LAPTOP: ¥1,299.50',
        explanation: [
          '第 2 行链式调用 `.strip().split(";")` 一次完成首尾清理和按字段拆包。',
          '第 3 行去掉数字里的千分位逗号再转 `float`，否则 `float("1,299.5")` 会报 `ValueError`。',
          '第 4 行用 `,.2f` 同时加上千分位和补齐两位小数 `.50`。',
        ],
        takeaway: '外部数字常混着千分位或货币符号，先 `.replace()` 去掉装饰字符再解析。',
      },
    ],
    commonErrors: [
      {
        title: '试图原地修改某个字符',
        wrongCode: `s = "warn"
s[0] = "W"`,
        errorOrResult: "TypeError: 'str' object does not support item assignment",
        why: '字符串是不可变序列，不允许像列表那样直接给下标位置重新赋值。',
        fixCode: `s = "warn"
s = "W" + s[1:]
print(s)`,
        fixNote: '拼出新字符串（如 `"W" + s[1:]` 或 `s.capitalize()`）再重新绑定给变量名。',
      },
      {
        title: '调用 .strip() 却忘了接收返回值',
        wrongCode: `tag = "  VIP "
tag.strip()
print(len(tag))`,
        errorOrResult: '6',
        why: '第 2 行确实生成了去掉空格的 `"VIP"`，但没有赋给任何变量，随即被丢弃，`tag` 原样未变。',
        fixCode: `tag = "  VIP "
tag = tag.strip()
print(len(tag))`,
        fixNote: '字符串方法永远返回新文本，需要保留结果时必须显式赋值。',
      },
    ],
    checks: [
      {
        id: 'py-b-strings-1',
        kind: 'choice',
        prompt: '`s = "abcdef"` 时，`s[1:4]`、`s[-2:]`、`s[::2]` 依次是？',
        options: ['"bcd"、"ef"、"ace"', '"bcde"、"ef"、"ace"', '"bcd"、"de"、"bdf"', '"abc"、"ef"、"ace"'],
        answer: '"bcd"、"ef"、"ace"',
        explain: '`1:4` 取下标 1、2、3；`-2:` 从倒数第 2 位取到结尾；`::2` 从 0 开始隔一个取一个。',
      },
      {
        id: 'py-b-strings-2',
        kind: 'predict',
        prompt: '写出下面代码的输出：',
        code: `raw = "  12.345  "
val = float(raw.strip())
print(f"{val:.1f}|{'ok'.upper()}")`,
        answer: '12.3|OK',
        explain: '`12.345` 保留一位小数显示为 `12.3`，`\'ok\'.upper()` 返回 `"OK"`。',
      },
    ],
    video: videoPart('pythonDetail', 71, '切片'),
    watchFor: '如需补充听讲，可对照视频看起止下标、负索引与步长的截取规则。',
    exercise: '给 `date = "2025-08-19"` 分别用切片取出年份和日，再用 `.split("-")` 取出月份。',
    answer: '年份 `date[:4]` 得 `"2025"`，日 `date[-2:]` 得 `"19"`，月份 `date.split("-")[1]` 得 `"08"`。',
    practices: [
      {
        level: '读码预测',
        prompt: '推演下面两行输出。',
        starterCode: `code = "PY-2025-09"
print(code[:2], code[::-1][:2])`,
        answer: '`PY 90`。先取前 2 位，再反转字符串后取前 2 位。',
        verifyCriteria: ['正确算出 `PY 90`'],
      },
      {
        level: '改错调试',
        prompt: '下面代码想把 `"  user:Alice  "` 规整成 `"alice"`，修正其中的问题。',
        starterCode: `raw = "  user:Alice  "
raw.strip()
print(raw.split(":")[1].lower())`,
        hint: '`.strip()` 没有改写原变量 `raw`。',
        solutionCode: `raw = "  user:Alice  "
name = raw.strip().split(":")[1].lower()
print(name)`,
        answer: '接收 `.strip()` 返回值再切分转小写，否则末尾还会带着两个空格。',
        verifyCriteria: ['结果长度恰好为 `5`', '输出 `"alice"` 且无尾随空格'],
      },
      {
        level: '动手编写',
        prompt: '把 `msg = " item=pen , price=9.5 "` 解析并打印成 `PEN ¥9.50`。',
        solutionCode: `msg = " item=pen , price=9.5 "
left, right = msg.split(",")
item = left.split("=")[1].strip().upper()
price = float(right.split("=")[1].strip())
print(f"{item} ¥{price:.2f}")`,
        answer: '先按逗号拆两段，再各按等号取值、清理并格式化。',
        verifyCriteria: ['输出准确为 `PEN ¥9.50`'],
      },
    ],
  },
  {
    id: 'compare',
    title: '比较运算与链式区间',
    question: '要判断年龄是否在 18 到 64 岁之间，还要比对 "10" 与 "2"，直接写 "10" < "2" 会发生什么？',
    goal: '分清 = 与 ==、== 与 is、字典序与数值比较，熟练使用链式比较表达区间。',
    code: `age = 22
print(age == 22, age != 18)
print(18 <= age < 65)
print("10" < "2", 10 < 2)`,
    output: 'True True\nTrue\nTrue False',
    mentalModel: [
      '比较运算永远产出布尔值（`True` 或 `False`），且不会改动左右两侧的变量。遇到“满 30”“不超过 65”时，先画数轴核对端点是闭（`>=`、`<=`）还是开（`>`、`<`）。',
      '为什么 `"10" < "2"` 是 `True`：字符串按字符编码**从左到右逐字比字典序**，第一位 `"1"` 小于 `"2"` 时比较就结束了，根本不看位数。要比数值大小，必须先转成 `int` 或 `float`。',
    ],
    explanation: [
      '第 1 行把 `age` 绑定为 `22`。记住单个 `=` 是赋值，双等号 `==` 才是判断是否相等；在条件里误写成 `=` 会直接触发 `SyntaxError`。',
      '第 2 行分别检查相等（`==`）与不等（`!=`），两者都返回 `True`，且 `age` 仍保持 `22`。',
      '第 3 行是 Python 的**链式比较** `18 <= age < 65`，等价于 `18 <= age and age < 65`，但 `age` 只求值一次，读起来更像数学区间。',
      '第 4 行对照字符串与数值：`"10" < "2"` 因首字符 `"1"` 排在 `"2"` 前而得 `True`；转成整数后 `10 < 2` 才是 `False`。页码、版本号、金额排序前务必先核对类型。',
    ],
    trace: {
      columns: ['表达式', '拆解过程', '结果'],
      rows: [
        ['age == 22', '22 与 22 值相等', 'True'],
        ['18 <= age < 65', '18 <= 22 且 22 < 65', 'True'],
        ['"10" < "2"', '首字符 "1" < "2" 即结束', 'True'],
        ['10 < 2', '按整数数值大小比较', 'False'],
        ['10 == "10"', '不同类型判等直接为假', 'False'],
      ],
    },
    syntaxNotes: [
      {
        label: '== vs is',
        detail: '比较值是否相等一律用 `==`；`is` 只判断是不是内存里的同一对象，日常几乎只用于 `x is None` 和 `x is not None`。',
      },
      {
        label: '链式比较的用法',
        detail: '适合单调区间如 `low <= x < high`；避免写出 `1 < 3 > 2` 或 `a == b == False` 这类绕弯写法。',
      },
      {
        label: '跨类型比较差异',
        detail: 'Python 3 中 `10 < "2"` 直接报 `TypeError`；但 `10 == "10"` 不会报错，而是安静返回 `False`。',
      },
      {
        label: '日期字符串特例',
        detail: '只有严格补零的 ISO 日期（如 `"2025-08-09"`）才适合直接用 `<` 比先后，未补零的 `"2025-8-9"` 会比错。',
      },
    ],
    variants: [
      {
        title: '传感器区间与空值判断',
        scenario: '同时检验体温是否在正常闭区间，并规范地判断设备读数是否为空。',
        code: `temp = 37.3
sensor = None
print(36.0 <= temp <= 37.2)
print(sensor is None, 10 == "10")`,
        output: 'False\nTrue False',
        explanation: [
          '第 3 行闭区间包含两端 `36.0` 与 `37.2`，`37.3` 超出上限返回 `False`。',
          '第 4 行用 `is None` 检查缺失值；同时确认整数 `10` 与字符串 `"10"` 判等不会报错但返回 `False`。',
        ],
        takeaway: '判断空值养成写 `is None` 的习惯，数值区间养成写链式比较的习惯。',
      },
      {
        title: 'ISO 补零日期 vs 未补零日期',
        scenario: '对比同一组日期补零与不补零时的字典序结果。',
        code: `print("2025-08-09" < "2025-10-01")
print("2025-8-9" < "2025-10-01")`,
        output: 'True\nFalse',
        explanation: [
          '第 1 行第 6 个字符 `"0"` 小于 `"1"`，所以 `"2025-08-09"` 正确排在十月之前。',
          '第 2 行未补零时第 6 个字符 `"8"` 大于 `"1"`，结果颠倒，说明非定长文本不能直接比大小。',
        ],
        takeaway: '要用字符串排顺序时，月份、编号等必须先左侧补零到固定宽度。',
      },
    ],
    commonErrors: [
      {
        title: '字符串与整数直接比大小',
        wrongCode: `print("10" < 2)`,
        errorOrResult: "TypeError: '<' not supported between instances of 'str' and 'int'",
        why: '大小关系在文本和数字之间没有自然定义，Python 3 拒绝强行比较。',
        fixCode: `print(int("10") < 2)`,
        fixNote: '先把文本解析成 `int` 或 `float`，确保两边同为数值类型。',
      },
      {
        title: '条件判断里把 == 误写成 =',
        wrongCode: `age = 18
if age = 18:
    print("adult")`,
        errorOrResult: "SyntaxError: invalid syntax. Maybe you meant '==' or ':=' instead of '='?",
        why: '赋值语句不能直接充当 `if` 条件，Python 会提示你可能想写 `==`。',
        fixCode: `age = 18
if age == 18:
    print("adult")`,
        fixNote: '询问是否相等时用双等号 `==`。',
      },
    ],
    checks: [
      {
        id: 'py-b-compare-1',
        kind: 'choice',
        prompt: '`score = "9"` 时，下面哪个表达式的结果是 `False`？',
        options: ['int(score) > 10', 'score > "10"', 'score == "9"', '1 <= int(score) < 10'],
        answer: 'int(score) > 10',
        explain: '转整数后 `9 > 10` 为 `False`；而字典序下 `"9" > "10"` 因 `"9" > "1"` 反而是 `True`。',
      },
      {
        id: 'py-b-compare-2',
        kind: 'predict',
        prompt: '写出下面代码的输出：',
        code: `x = 10
print(0 < x <= 10, x == "10", "9" > "10")`,
        answer: 'True False True',
        explain: '`x` 在半开半闭区间内为 `True`；跨类型 `==` 为 `False`；字典序 `"9" > "10"` 为 `True`。',
      },
    ],
    video: videoPart('pythonDetail', 29, '布尔类型和比较运算符'),
    watchFor: '如需补充听讲，可对照视频看赋值 `=` 与判等 `==` 的语法区分。',
    exercise: '把 `age` 改成 `65`，分别判断 `18 <= age < 65` 和 `18 <= age <= 65` 的结果。',
    answer: '前者 `False`（不含 `65`），后者 `True`（含 `65`）。',
    practices: [
      {
        level: '读码预测',
        prompt: '先预测三项真假值，再核对解释。',
        starterCode: `print("20" < "3", 20 < 3, "20" == 20)`,
        answer: '`True False False`。字典序比较首字符 `"2" < "3"` 为真，数值与跨类型判等均为假。',
        verifyCriteria: ['正确区分字典序、数值比较与跨类型判等'],
      },
      {
        level: '改错调试',
        prompt: '找出下面判断“18 到 64 岁之间且不为空”的写法问题并修正。',
        starterCode: `age = "25"
print(18 <= age < 65)`,
        hint: '`age` 还是字符串，直接跟整数比大小会报 `TypeError`。',
        solutionCode: `age = int("25")
print(18 <= age < 65)`,
        answer: '先用 `int()` 转换类型，再用链式比较判断区间。',
        verifyCriteria: ['不报错', '输出 `True`'],
      },
      {
        level: '动手编写',
        prompt: '给定 `level = "8"` 和 `min_level = 10`，先转换再判断等级是否达标（含 10）并打印布尔值。',
        solutionCode: `level = "8"
min_level = 10
print(int(level) >= min_level)`,
        answer: '必须先转 `int(level)` 再用 `>=` 判断，结果为 `False`。',
        verifyCriteria: ['输出 `False`', '未直接写 `"8" >= "10"`'],
      },
    ],
  },
  {
    id: 'logic',
    title: '逻辑运算、短路与真假值',
    question: '写 display = name or "访客" 时，Python 为什么返回字符串而不是 True？遇到 0、""、[] 又怎么判真假？',
    goal: '掌握 not > and > or 优先级、短路求值返回原操作数的机制，以及真假值（truthy/falsy）边界。',
    code: `name = ""
display = name or "访客"
items = []
has_items = bool(items)
print(display, has_items, not has_items and 10 / 2 > 3)`,
    output: '访客 False True',
    mentalModel: [
      '`and` 和 `or` **并不强行产出布尔值**，而是按**短路求值**返回**决定结果的那个原操作数**。只要左侧已经足以定胜负，右侧表达式根本不会被执行。',
      '为什么这很有用：`a or b` 可做缺省回落，`count > 0 and total / count > 5` 可防除零。但务必小心：**`0` 也是假值**；如果 `0` 是合法业务值（如库存 `0`），不能写 `stock or 10`，而要写 `10 if stock is None else stock`。',
    ],
    explanation: [
      '第 1、2 行利用了 `or` 的短路规则：空串 `""` 为假，Python 接着求值并返回右侧原对象 `"访客"`（并非 `True`）。若 `name` 为 `"林"`，右侧根本不会读取，直接返回 `"林"`。',
      '第 3、4 行展示空容器的真值规则：空列表 `[]` 为假，非空列表为真。需要显式向外部交出严格布尔值时，用 `bool()` 包装即可。',
      '第 5 行体现了优先级铁律：**`not` 高于 `and`，`and` 高于 `or`**。先算 `not has_items` 得 `True`，再算 `10 / 2 > 3` 得 `True`，最后做 `and` 得 `True`。混用 `and` 与 `or` 时，加上圆括号能避免心算出错。',
      '常见假值只需记“空与零”：`False`、`None`、`0`、`0.0`、`""`、`[]`、`{}`、`()`、`set()`；其余对象——包括 `"0"`、`" "`、`[0]`——全部为真值。',
    ],
    trace: {
      columns: ['表达式', '是否执行右侧', '返回值'],
      rows: [
        ['"" or "访客"', '是（左侧为假）', '"访客"'],
        ['"林" or "访客"', '否（左侧为真）', '"林"'],
        ['0 and 1 / 0', '否（左侧为假）', '0（未除零）'],
        ['"" and "ok"', '否（左侧为假）', '""'],
        ['bool("0")', '—', 'True（非空串）'],
      ],
    },
    syntaxNotes: [
      {
        label: '优先级顺序',
        detail: '`not > and > or`；条件里同时出现 `and` 与 `or` 时，主动用圆括号写出你的真实分组意图。',
      },
      {
        label: 'or vs is None',
        detail: '空串或 `0` 都想替换成默认值时用 `a or b`；若只有 `None` 才算缺失，必须写 `b if a is None else a`。',
      },
      {
        label: '"0" 与 " " 都是真值',
        detail: '字符串的真假只看长度是不是 0，不看里面写的是不是零或空格；判空白应先 `.strip()`。',
      },
      {
        label: '短路保护顺序',
        detail: '把前置守卫条件（如 `count > 0`、`obj is not None`）写在 `and` 左边，危险运算写在右边。',
      },
    ],
    variants: [
      {
        title: '库存为 0 的兜底陷阱',
        scenario: '真实库存恰为 `0` 时，比较 `or` 回落与显式判 `None` 的差别。',
        code: `stock = 0
fallback_bad = stock or 10
fallback_ok = 10 if stock is None else stock
print(fallback_bad, fallback_ok)`,
        output: '10 0',
        explanation: [
          '第 2 行把合法的 `0` 误当成假值，悄悄替换成了 `10`，极易造成超卖。',
          '第 3 行只在 `stock is None` 时才回落到 `10`，准确保留库存 `0`。',
        ],
        takeaway: '涉及数量、价格、开关 `False` 时，优先用 `is None` 判断缺失，别图省事写 `or`。',
      },
      {
        title: '短路防除零与易错真值核对',
        scenario: '分母为 0 时安全跳过除法，并集中验证三类容易看错的真值。',
        code: `total, count = 50, 0
safe = count > 0 and total / count > 5
print(safe, bool("0"), bool(" "), bool([0]))`,
        output: 'False True True True',
        explanation: [
          '第 2 行左侧 `count > 0` 为假后直接短路返回 `False`，右侧 `total / count` 根本没有执行。',
          '第 3 行提醒：`"0"`（非空串）、`" "`（含一个空格）、`[0]`（含一个元素）长度都大于 0，所以全为 `True`。',
        ],
        takeaway: '校验列表或字符串是否有内容时，先分清你要查“非空”还是“数值非零”。',
      },
    ],
    commonErrors: [
      {
        title: '把自然语言写成 role == "admin" or "owner"',
        wrongCode: `role = "guest"
print(role == "admin" or "owner")`,
        errorOrResult: 'owner',
        why: '`==` 优先级高于 `or`，式子被理解为 `(role == "admin") or "owner"`；左侧为假，于是返回真值字符串 `"owner"`，判断永远通过。',
        fixCode: `role = "guest"
print(role == "admin" or role == "owner")`,
        fixNote: '两边各自写完整比较，或更简洁地写成 `role in ("admin", "owner")`。',
      },
      {
        title: '短路守卫写反顺序',
        wrongCode: `count = 0
print(10 / count > 1 and count > 0)`,
        errorOrResult: 'ZeroDivisionError: division by zero',
        why: 'Python 从左向右求值，还没检查 `count > 0`，左侧就先执行了 `10 / 0`。',
        fixCode: `count = 0
print(count > 0 and 10 / count > 1)`,
        fixNote: '把 `count > 0` 放到 `and` 左边，利用短路挡住后面的除零操作。',
      },
    ],
    checks: [
      {
        id: 'py-b-logic-1',
        kind: 'choice',
        prompt: '表达式 `"" or 0 or "ok" or 99` 的结果是什么？',
        options: ['"ok"', 'True', '99', '0'],
        answer: '"ok"',
        explain: '`or` 从左向右找第一个真值原样返回；`""` 与 `0` 都是假值，遇到 `"ok"` 立即短路返回。',
      },
      {
        id: 'py-b-logic-2',
        kind: 'predict',
        prompt: '写出下面代码的输出：',
        code: `print(True or False and False, not "" and bool("0"))`,
        answer: 'True True',
        explain: '`and` 优先级高于 `or`，左式等价 `True or (False and False)` 得 `True`；`not ""` 与 `bool("0")` 同为 `True`。',
      },
    ],
    video: videoPart('python', 15, '条件语句'),
    watchFor: '如需补充听讲，可对照视频看布尔条件如何驱动分支判断。',
    exercise: '先预测 `0 or "" or []` 和 `[] and 1 / 0` 的返回值，再说明各自是否执行到了最后一项。',
    answer: '前者全部为假，走到最后一项返回 `[]`；后者左侧 `[]` 为假直接短路返回 `[]`，没有执行 `1 / 0`。',
    practices: [
      {
        level: '读码预测',
        prompt: '预测下面三项输出，写清每个 `and`/`or` 返回的原值。',
        starterCode: `print("" or "默认", "A" and "B", 0 and 1 / 0)`,
        answer: '`默认 B 0`。最后一个表达式在 `0` 处短路，不会触发除零。',
        verifyCriteria: ['正确给出 `默认`、`B`、`0`'],
      },
      {
        level: '改错调试',
        prompt: '下面条件想检查 `status` 是否为 `"ok"` 或 `"done"`，修复它的逻辑漏洞。',
        starterCode: `status = "fail"
print(status == "ok" or "done")`,
        hint: '`"done"` 作为独立表达式永远是真值。',
        solutionCode: `status = "fail"
print(status in ("ok", "done"))`,
        answer: '写成 `status == "ok" or status == "done"` 或 `status in ("ok", "done")`。',
        verifyCriteria: ['`status = "fail"` 时输出 `False`', '`status = "done"` 时输出 `True`'],
      },
      {
        level: '动手编写',
        prompt: '给定 `raw_name = "  "` 和 `limit = 0`，分别生成：`name`（去空格后为空则用 `"匿名"`）与 `size`（仅在 `limit is None` 时用 `20`）。',
        solutionCode: `raw_name = "  "
limit = 0
name = raw_name.strip() or "匿名"
size = 20 if limit is None else limit
print(name, size)`,
        answer: '文本空值适合 `.strip() or "匿名"`，数值 `0` 必须用 `is None` 避免误覆盖。',
        verifyCriteria: ['输出 `匿名 0`', '区分了 `or` 与 `is None` 的适用边界'],
      },
    ],
  },
];

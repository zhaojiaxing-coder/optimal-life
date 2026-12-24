import type { BasicLesson } from '../types';
import { videoPart } from '../videos';
import { program } from './helpers';

export const goBasicsPart1: readonly BasicLesson[] = [
  {
    id: 'print',
    title: '第一个程序与输出',
    question: '买了两杯茶，每杯 12 元。怎样打印品名和总价？',
    goal: '看懂 Go 可执行程序的最小骨架，并按需选择 `Println` 与 `Printf`。',
    code: program(`fmt.Println("茶")
fmt.Println(12 * 2)`),
    output: '茶\n24',
    mentalModel: [
      '可执行 Go 文件只有三件套：包声明、导入工具包、`main` 入口函数。',
      '双引号包住文字原样输出；不加引号的表达式先算值，再转成文本打印。',
    ],
    explanation: [
      '第 1 行 `package main` 声明这是可直接运行的程序包；第 3 行 `import "fmt"` 引入格式化输出包。后续课程默认保留这两行，不再逐课重复解释。',
      '第 5 行 `func main()` 是程序唯一入口，执行流从第 6 行按顺序走到第 8 行结束。一个包内只能有一个 `main` 函数，防止入口产生歧义。',
      '第 6–7 行调用 `fmt.Println`，自动在参数间补空格并在末尾换行；需要控小数位、拼模板或排查类型时，改用 `fmt.Printf` 并显式写 `\\n`。',
    ],
    syntaxNotes: [
      { label: '导出规则', detail: 'Go 用首字母大小写控制可见性：`Println` 大写才能被包外调用，小写 `println` 会被当作未定义名称直接拦截。' },
      { label: '三函数选型', detail: '`Println` 适合快速查看结果；`Print` 适合分段拼接同一行；`Printf` 适合账单模板、小数精度（`%.2f`）与调试类型（`%T`）。' },
      { label: '引号与导入', detail: '字符串必须用英文双引号 `""`，单引号 `\'\'` 只装单个字符（`rune`）。导入了包却没使用同样会编译失败，保持依赖干净。' },
    ],
    variants: [
      {
        title: '快递账单模板输出',
        scenario: '生成单行发货凭条，固定金额两位小数。',
        code: program(`fmt.Printf("收件人：%s，件数：%d，运费：%.2f 元\\n", "林岚", 3, 12.5)
fmt.Print("已出单")
fmt.Println("，请查收")`),
        output: '收件人：林岚，件数：3，运费：12.50 元\n已出单，请查收',
        explanation: [
          '第 6 行 `%s`、`%d`、`%.2f` 依次对应字符串、整数与保留两位小数的浮点数，末尾 `\\n` 负责换行。',
          '第 7 行 `fmt.Print` 不换行，第 8 行内容紧接在同一行末尾。',
        ],
        takeaway: '`Printf` 和 `Print` 都不会自动换行，漏写 `\\n` 会把下一段输出粘在一起。',
      },
      {
        title: '排查隐藏空白与类型',
        scenario: '调试时肉眼看不出 `" 2026 "` 和 `2026` 的差别，常导致查表失败或比较异常。',
        code: program(`fmt.Printf("值=%v 类型=%T 原始=%q\\n", " 2026 ", " 2026 ", " 2026 ")
fmt.Printf("值=%v 类型=%T\\n", 2026, 2026)`),
        output: '值= 2026  类型=string 原始=" 2026 "\n值=2026 类型=int',
        explanation: [
          '第 6 行 `%v` 按默认格式打印值，`%T` 打印真实类型，`%q` 给字符串加上引号以暴露首尾空格、换行或制表符。',
          '第 7 行证明没有引号的 `2026` 是 `int`；线上排查“看着一样却匹配不上”的 bug，先打 `%T` 和 `%q` 最省时间。',
        ],
        takeaway: '定位数据异常时优先用 `%q` 与 `%T`，比裸 `Println` 更早暴露格式与类型差异。',
      },
    ],
    commonErrors: [
      {
        title: '把 Println 首字母写成小写',
        wrongCode: program(`fmt.println("茶")`),
        errorOrResult: '# command-line-arguments\nmain.go:6:9: undefined: fmt.println (but have Println)',
        why: 'Go 规定首字母大写才对包外导出，`fmt` 包公开的是 `Println`，不是 `println`。',
        fixCode: program(`fmt.Println("茶")`),
        fixNote: '把第 6 行改成大写 `P` 的 `fmt.Println`。',
      },
      {
        title: '用单引号包多字中文',
        wrongCode: program(`fmt.Println('你好')`),
        errorOrResult: '# command-line-arguments\nmain.go:6:17: more than one character in rune literal',
        why: '单引号表示单个 Unicode 码点（`rune`），放入两个字会被编译器直接拒绝。',
        fixCode: program(`fmt.Println("你好")`),
        fixNote: '凡是字符串文本，一律改用英文双引号 `""`。',
      },
    ],
    checks: [
      {
        id: 'go-b-print-1',
        kind: 'choice',
        prompt: '要把“单价 12.50 元”按两位小数打印并换行，应选哪一行？',
        options: [
          'fmt.Println("单价 %.2f 元", 12.5)',
          'fmt.Printf("单价 %.2f 元\\n", 12.5)',
          'fmt.Print("单价 %.2f 元\\n", 12.5)',
        ],
        answer: 'fmt.Printf("单价 %.2f 元\\n", 12.5)',
        explain: '只有 `Printf` 会解析 `%.2f` 等格式动词，且需要手动加 `\\n` 换行。',
      },
      {
        id: 'go-b-print-2',
        kind: 'predict',
        prompt: '运行下方代码，两行输出分别是什么？',
        code: program(`fmt.Print("A")
fmt.Println("B", 3+4)`),
        answer: 'AB 7',
        explain: '`Print("A")` 不换行，`Println("B", 3+4)` 紧跟其后输出 `B`，用空格隔开再打印计算结果 `7`。',
      },
    ],
    video: videoPart('goDetail', 4, '从 main 开始读 Go'),
    watchFor: '如需补充听讲，可对照视频看 `main` 的启动位置与运行命令。',
    exercise: '只给 `12 * 2` 加上英文双引号，第二行会显示什么？如果把 `fmt.Println` 改成 `fmt.Print` 会怎样？',
    answer: '加双引号后显示原样的 `12 * 2`，因为 Go 把引号内当作普通文字。改成 `Print` 后两段输出会粘在同一行，且末尾不自动换行。',
    practices: [
      {
        level: '读码预测',
        prompt: '判断 `fmt.Printf("%T %v", "9", 9)` 的输出（不含换行）。',
        answer: 'string 9',
        verifyCriteria: ['能区分 `%T` 输出类型名、`%v` 输出值'],
      },
      {
        level: '改错调试',
        prompt: '修复下方代码，使其打印 `订单号：A01`。',
        starterCode: program(`fmt.println('订单号：A01')`),
        hint: '检查函数首字母大小写和引号种类。',
        solutionCode: program(`fmt.Println("订单号：A01")`),
        answer: '将 `println` 改为 `Println`，单引号改为双引号。',
        verifyCriteria: ['`go run` 零报错', '输出严格为 `订单号：A01`'],
      },
      {
        level: '动手编写',
        prompt: '用 `Printf` 一行打印：商品“书签”、数量 4、总价 18.00 元（含换行）。',
        solutionCode: program(`fmt.Printf("商品：%s，数量：%d，总价：%.2f 元\\n", "书签", 4, 18.0)`),
        answer: '使用 `%s`、`%d`、`%.2f` 与末尾 `\\n`。',
        verifyCriteria: ['金额显示 `18.00` 而非 `18`', '末尾有换行'],
      },
    ],
  },
  {
    id: 'variables',
    title: '声明变量与赋值',
    question: '怎样给单价、杯数和优惠券起名，并在加单后重算总价？',
    goal: '掌握 `:=` 与 `var` 的分工、零值规则，以及 Go 禁止未使用变量的原因。',
    code: program(`price := 12
cups := 2
var coupon int
fmt.Println(price*cups - coupon)
cups = 3
fmt.Println(price*cups - coupon)`),
    output: '24\n36',
    mentalModel: [
      '第一次引入名字用 `:=` 或 `var`，改写已有变量只用 `=`。',
      'Go 给所有 `var` 变量自动填确定的零值（数值 `0`、布尔 `false`、字符串 `""`），不会出现随机垃圾值。',
    ],
    explanation: [
      '第 6–7 行用 `:=` 在函数内短声明并按右侧推断为 `int`；第 8 行用 `var coupon int` 仅声明不赋初值，Go 自动将其初始化为 `0`，省去冗余的 `= 0`。',
      '第 9 行读到 `cups` 为 `2`，扣除零值 `coupon` 得到 `24`；第 10 行用单等号 `=` 更新 `cups` 为 `3`，第 11 行重算得到 `36`。',
      '函数内声明的变量若从未读取，编译直接失败——Go 用这条硬规则防止拼错变量名或遗留无人维护的死状态。',
    ],
    syntaxNotes: [
      { label: ':= vs var', detail: '函数内已知初值且默认类型合适时用 `:=`；需要显式零值、指定窄宽类型（如 `int64`）或写在包级作用域时必须用 `var`。' },
      { label: '零值安全', detail: '依赖零值让计数器、开关和缓冲区开箱即用，从源头减少“忘了初始化读到垃圾内存”的故障。' },
      { label: '作用域与遮蔽', detail: '变量只在声明它的花括号 `{}` 内可见；内层块再写同名 `:=` 会创建新变量遮蔽外层，改值请用 `=`。' },
      { label: '空白标识符 _', detail: '确实暂时不需要某个多返回值时，可用 `_` 显式丢弃，向编译器和队友表明“是有意忽略而非遗漏”。' },
    ],
    variants: [
      {
        title: '四种基础类型的默认零值',
        scenario: '初始化空表单前确认各字段未赋值时的安全状态。',
        code: program(`var count int
var rate float64
var paid bool
var note string
fmt.Printf("%d %.1f %t %q\\n", count, rate, paid, note)`),
        output: '0 0.0 false ""',
        explanation: [
          '第 6–9 行都没写 `=`，编译器依然保证它们各就其位，不存在“未定义”状态。',
          '第 10 行 `%q` 打印 `""`，证明字符串零值是空串而不是 `null`。',
        ],
        takeaway: '声明字段或计数变量时，先用 `var` 吃零值比硬塞魔法初始值更清爽。',
      },
      {
        title: '包级常量与并行交换',
        scenario: '全程序复用税率，并在不建临时变量的情况下对调班次。',
        code: program(
          `subtotal := 100.0
a, b := "早班", "晚班"
a, b = b, a
fmt.Printf("含税：%.2f，班次：%s/%s\\n", subtotal*(1+taxRate), a, b)`,
          'const taxRate = 0.06',
        ),
        output: '含税：106.00，班次：晚班/早班',
        explanation: [
          '第 5 行 `const` 定义编译期锁死的包级常量（包级不能使用 `:=`）；第 10 行 `a, b = b, a` 先同时读取右侧两个值再写回左侧，直接完成交换且无需临时变量。',
        ],
        takeaway: '固定业务系数用 `const` 锁死，对调两个变量优先用 Go 的并行赋值。',
      },
    ],
    commonErrors: [
      {
        title: '声明局部变量却没有使用',
        wrongCode: program(`price := 12
tip := 3
fmt.Println(price)`),
        errorOrResult: '# command-line-arguments\nmain.go:7:5: declared and not used: tip',
        why: 'Go 把未使用局部变量视为编译错误而非警告，避免死代码掩盖逻辑遗漏或拼写错误。',
        fixCode: program(`price := 12
tip := 3
fmt.Println(price + tip)`),
        fixNote: '真正使用 `tip`，或者直接删掉第 7 行多余声明。',
      },
      {
        title: '给已有变量重复使用 :=',
        wrongCode: program(`cups := 2
cups := 3
fmt.Println(cups)`),
        errorOrResult: '# command-line-arguments\nmain.go:7:10: no new variables on left side of :=',
        why: '在同一作用域内，`:=` 左侧必须至少包含一个新变量；单纯改值只能用 `=`。',
        fixCode: program(`cups := 2
cups = 3
fmt.Println(cups)`),
        fixNote: '把第 7 行改成 `cups = 3`。',
      },
    ],
    checks: [
      {
        id: 'go-b-variables-1',
        kind: 'choice',
        prompt: '哪种写法最适合“在函数里先声明一个初始为 0 的重试次数变量”？',
        options: ['retries := int', 'var retries int', 'retries = 0'],
        answer: 'var retries int',
        explain: '`var` 不赋初值时自动取 `int` 零值 `0`，语义直白；`=` 不能声明新变量，`:=` 右侧必须是值而不是类型。',
      },
      {
        id: 'go-b-variables-2',
        kind: 'predict',
        prompt: '下面代码输出什么？',
        code: program(`x := 5
y := x
x = 9
fmt.Println(x, y)`),
        answer: '9 5',
        explain: '`y := x` 拷贝的是当时 `x` 的值 `5`，之后修改 `x` 不会连带改变 `y`。',
      },
    ],
    video: videoPart('go', 3, '变量和常量'),
    watchFor: '如需补充听讲，可对照视频看 `:=` 与 `var` 的作用域差异。',
    exercise: '把原例中的 `cups = 3` 换成 `cups = cups + 2`，第二次打印多少？',
    answer: '48。先读取旧的 `cups`（2）加 2 得 4，再存回 `cups`，`12*4 - 0 = 48`。',
    practices: [
      {
        level: '读码预测',
        prompt: '预测 `var ok bool; var n int; fmt.Println(ok, n)` 的输出。',
        answer: 'false 0',
        verifyCriteria: ['答对 `bool` 零值为 `false`、`int` 零值为 `0`'],
      },
      {
        level: '改错调试',
        prompt: '修复下方代码的声明冲突。',
        starterCode: program(`score := 60
score := score + 10
fmt.Println(score)`),
        hint: '第二行没有新变量。',
        solutionCode: program(`score := 60
score = score + 10
fmt.Println(score)`),
        answer: '把第 7 行 `:=` 改为 `=`。',
        verifyCriteria: ['输出 `70`', '无编译错误'],
      },
      {
        level: '动手编写',
        prompt: '声明两个字符串变量 `first`、`second`，值分别为 `"甲"`、`"乙"`，交换后打印。',
        solutionCode: program(`first, second := "甲", "乙"
first, second = second, first
fmt.Println(first, second)`),
        answer: '使用并行赋值 `first, second = second, first`。',
        verifyCriteria: ['输出 `乙 甲`', '未使用多余临时变量'],
      },
    ],
  },
  {
    id: 'types',
    title: '数字、字符串与类型',
    question: '金额是整数、折扣是小数、标签是文字，Go 为什么不让它们直接相加？',
    goal: '认清四大基础类型，掌握显式转型与 `strconv` 的转换边界。',
    code: program(
      `price := 12
discount := 1.5
label := strconv.Itoa(price)
fmt.Println(float64(price) - discount)
fmt.Println(label + "元")`,
      '',
      ['fmt', 'strconv'],
    ),
    output: '10.5\n12元',
    mentalModel: [
      'Go 是强静态类型语言：不存在隐式数值升级，也不存在数字和字符串的自动拼接。',
      '数值之间用 `T(x)` 显式转换；数字与十进制字符串之间必须走 `strconv`。',
    ],
    explanation: [
      '第 4–5 行同时引入 `fmt` 和 `strconv`；多包导入用圆括号成组写，按字母序排列，避免合并代码时冲突。',
      '第 9–11 行分别得到 `int`、`float64`、`string`。若直接写 `price - discount`，编译器立刻拒绝，逼你在精度丢失或字符串误拼发生前明确意图。',
      '第 12 行用 `float64(price)` 显式转成浮点再减 `1.5`；第 13 行 `strconv.Itoa` 把十进制整数转成 `"12"`，再与 `"元"` 拼接。',
    ],
    syntaxNotes: [
      { label: '四大基础类型', detail: '整数 `int`（平台位宽，64 位机上是 64 位）、浮点 `float64`、UTF-8 文本 `string`、布尔 `bool`；另有 `byte` 和 `rune` 分别表示字节与 Unicode 码点。' },
      { label: 'Itoa vs string(n)', detail: '`strconv.Itoa(65)` 得到文本 `"65"`；而 `string(65)` 会把它当码点转成 `"A"`，两者截然不同，初学最容易误用。' },
      { label: 'Itoa vs Atoi', detail: '`Itoa`（整数→文本）不会失败只返回一个值；`Atoi`（文本→整数）可能碰到非数字输入，会返回 `(int, error)`，必须检查 `err`。' },
      { label: '为何禁用隐式转换', detail: '隐式转换会让 `"1" + 2` 变成 `"12"` 还是 `3` 全靠猜，也容易掩盖大数转小数截断；Go 选择把这类风险全部拦在编译期。' },
    ],
    variants: [
      {
        title: '解析文本输入并处理错误',
        scenario: '表单提交的数量字段是字符串 `"42"`，必须转成整数后才能相加。',
        code: program(
          `raw := "42"
n, err := strconv.Atoi(raw)
if err != nil {
    fmt.Println("不是有效整数：", raw)
    return
}
fmt.Println(n + 8)`,
          '',
          ['fmt', 'strconv'],
        ),
        output: '50',
        explanation: [
          '第 10 行接收转换结果 `n` 和错误 `err`；第 11–14 行先判错，避免脏输入被静默当成 `0`。',
          '输入改成 `"abc"` 时程序会走错误分支安全退出，不会算出假结果。',
        ],
        takeaway: '凡是从文本解析数字，永远处理 `err`，别用 `_` 吞掉。',
      },
      {
        title: '整数除法截断 vs 浮点占比',
        scenario: '统计 4 个任务里完成 3 个的进度比率，并判断是否全部完工。',
        code: program(`done, total := 3, 4
exact := float64(done) / float64(total)
finished := done == total
fmt.Printf("整除=%d 占比=%.2f 完成=%t\\n", done/total, exact, finished)`),
        output: '整除=0 占比=0.75 完成=false',
        explanation: [
          '第 9 行 `done/total` 两侧都是 `int`，小数部分向零截断成 `0`；第 7 行先各自转成 `float64` 才保留完整比率 `0.75`。',
          '第 8 行 `finished` 推断为 `bool`，配合 `%t` 打印真假状态；注意先写 `float64(done/total)` 毫无作用，因为整除已经先丢失小数了。',
        ],
        takeaway: '做除法前先决定要商（整数截断）还是比率（提前把操作数转成 `float64`）。',
      },
    ],
    commonErrors: [
      {
        title: 'int 和 float64 直接相减',
        wrongCode: program(`price := 12
discount := 1.5
fmt.Println(price - discount)`),
        errorOrResult: '# command-line-arguments\nmain.go:8:17: invalid operation: price - discount (mismatched types int and float64)',
        why: 'Go 不会替你把 `int` 暗中提升成 `float64`，要求两边类型完全一致。',
        fixCode: program(`price := 12
discount := 1.5
fmt.Println(float64(price) - discount)`),
        fixNote: '显式写 `float64(price)`，让浮点运算意图一目了然。',
      },
      {
        title: '用 + 拼接 int 和 string',
        wrongCode: program(`price := 12
label := "元"
fmt.Println(price + label)`),
        errorOrResult: '# command-line-arguments\nmain.go:8:17: invalid operation: price + label (mismatched types int and string)',
        why: '`+` 不会把数字隐式转成文字；混用会把“算账”和“拼文”缠在一起。',
        fixCode: program(
          `price := 12
label := "元"
fmt.Println(strconv.Itoa(price) + label)`,
          '',
          ['fmt', 'strconv'],
        ),
        fixNote: '引入 `strconv` 包，用 `strconv.Itoa(price)` 转成字符串后再拼接。',
      },
    ],
    checks: [
      {
        id: 'go-b-types-1',
        kind: 'choice',
        prompt: '要把 `int` 变量 `n := 65` 变成字符串 `"65"`，最标准的做法是？',
        options: ['string(n)', 'strconv.Itoa(n)', 'fmt.Println(n + "")'],
        answer: 'strconv.Itoa(n)',
        explain: '注意陷阱：`string(65)` 得到的是 ASCII 字符 `"A"` 而非 `"65"`！十进制整数转文字要用 `strconv.Itoa`。',
      },
      {
        id: 'go-b-types-2',
        kind: 'predict',
        prompt: '运行 `fmt.Println(7 / 2, 7.0 / 2)` 会输出什么？',
        answer: '3 3.5',
        explain: '`7 / 2` 是整数除法截断为 `3`；`7.0 / 2` 中无类型常量 `2` 自动配合 `float64` 得 `3.5`。',
      },
    ],
    video: videoPart('go', 4, '基本数据类型'),
    watchFor: '如需补充听讲，可对照视频看整数、浮点、字符串的存储差异。',
    exercise: '把原例中的 `label` 改为 `strconv.Itoa(price + 3)`，两行分别输出什么？',
    answer: '第一行仍是 `10.5`；第二行变为 `15元`，因为先在括号内做了整数加法再转字符串。',
    practices: [
      {
        level: '读码预测',
        prompt: '预测 `fmt.Println(int(3.9), float64(5)/2)` 的结果。',
        answer: '3 2.5',
        verifyCriteria: ['知道 `int(3.9)` 向零截断而非四舍五入'],
      },
      {
        level: '改错调试',
        prompt: '修好这段计算均价的代码，让结果输出 `2.5`。',
        starterCode: program(`sum := 5
count := 2
fmt.Println(sum / count)`),
        hint: '至少把一个整数显式转成 `float64`。',
        solutionCode: program(`sum := 5
count := 2
fmt.Println(float64(sum) / float64(count))`),
        answer: '转换操作数为 `float64` 后再除。',
        verifyCriteria: ['输出 `2.5`'],
      },
      {
        level: '动手编写',
        prompt: '把字符串 `"19"` 用 `strconv.Atoi` 转成整数，判错后打印乘以 2 的结果。',
        solutionCode: program(
          `n, err := strconv.Atoi("19")
if err != nil {
    fmt.Println("转换失败:", err)
    return
}
fmt.Println(n * 2)`,
          '',
          ['fmt', 'strconv'],
        ),
        answer: '检查 `err != nil` 后输出 `38`。',
        verifyCriteria: ['包含错误判断', '输出 `38`'],
      },
    ],
  },
  {
    id: 'compare',
    title: '比较与真假值',
    question: '规则是满 30 元免配送费，刚好 30 元这一单怎么用代码表达？',
    goal: '分清比较运算符与赋值符号，避免类型混比与浮点直比陷阱。',
    code: program(`total := 30
free := total >= 30
fmt.Println(free)
fmt.Println(total != 30)
fmt.Println(total < 30)
fmt.Println(total == 30)`),
    output: 'true\nfalse\nfalse\ntrue',
    mentalModel: [
      '比较运算只回答“是或否”，结果永远是 `bool`，绝不修改两侧变量。',
      '等号数量决定含义：`=` 改值、`==` 比较；两侧类型必须兼容。',
    ],
    explanation: [
      '第 7 行 `total >= 30` 得到布尔值并存进 `free`（边界 30 算达标，故为 `true`）。把常用判断存成语义变量名，后续分支更易读。',
      '第 9 行 `!=` 判断不相等，第 10 行 `<` 判断严格小于；两者对 30 都返回 `false`，边界是否含等号最容易写反，需重点核对需求措辞。',
      '第 11 行 `==` 判等得 `true`；Go 拒绝隐式真值转换，整数 `0`、空字符串 `""` 都不能当作 `false` 参加条件判断。',
    ],
    trace: {
      columns: ['表达式', '含义', '结果'],
      rows: [
        ['`total >= 30`', '达到或超过门槛', '`true`'],
        ['`total != 30`', '不等于 30', '`false`'],
        ['`total < 30`', '严格小于 30', '`false`'],
        ['`total == 30`', '恰好等于 30', '`true`'],
      ],
    },
    syntaxNotes: [
      { label: '可比 vs 有序', detail: '相等 `==` 与不等 `!=` 适用于数字、字符串、布尔等可比类型；`<`、`<=`、`>`、`>=` 仅适用于数字与字符串等有序类型。' },
      { label: '= vs ==', detail: 'Go 把赋值当作语句而非表达式，误写 `if a = 30` 会在编译期直接报错，彻底杜绝把比较手滑写成改值的隐蔽事故。' },
      { label: '禁止链式比较', detail: 'Go 不支持数学式的 `1 <= x <= 10`，必须拆成 `x >= 1 && x <= 10`，否则会把布尔值与整数比较而报错。' },
      { label: '字符串字典序', detail: '字符串按 UTF-8 字节逐位比较，数字文本 `"v2" > "v10"` 会得出反直觉的 `true`。' },
    ],
    variants: [
      {
        title: '字符串比较与版本号陷阱',
        scenario: '比对订单状态码，同时演示为何不能直接用字符串比较版本号 `"v2"` 与 `"v10"`。',
        code: program(`v1, v2 := "v2", "v10"
status := "paid"
fmt.Println("status==paid:", status == "paid")
fmt.Println("v2 > v10:", v1 > v2)`),
        output: 'status==paid: true\nv2 > v10: true',
        explanation: [
          '第 8 行精确判等最适合固定状态码；第 9 行前两位 `"v"` 相同，比较第三位时字符 `\'2\'` 字典序大于 `\'1\'`，所以 `"v2"` 被判成大于 `"v10"`。',
          '只要比较涉及排序或数值门槛，先解析成整数再比，切勿依赖字符串大小。',
        ],
        takeaway: '编号、版本号和金额不要用字符串比大小，先拆成数字字段再比较。',
      },
      {
        title: '浮点数等值比较陷阱',
        scenario: '用运行时 `float64` 变量校验 `0.1 + 0.2 == 0.3`，并对比整数“分”写法。',
        code: program(`a, b := 0.1, 0.2
fmt.Println("浮点直比:", a+b == 0.3)
centsA, centsB := 10, 20
fmt.Println("按分比较:", centsA+centsB == 30)`),
        output: '浮点直比: false\n按分比较: true',
        explanation: [
          '第 6–7 行先把数值存进 `float64` 变量，二进制浮点无法精确表示 `0.1` 和 `0.2`，相加出现微小误差导致 `==` 返回 `false`。',
          '有趣的是：若直接写常量表达式 `0.1+0.2 == 0.3`，Go 会在编译期用高精度常量折叠成 `true`，容易掩盖运行时误差；第 8–9 行改成整数“分”最稳妥。',
        ],
        takeaway: '涉及金额结算和校验一律存整数“分”；确实需要比浮点时改用差值小于容差阈值。',
      },
    ],
    commonErrors: [
      {
        title: '在条件里把 == 误写成 =',
        wrongCode: program(`total := 30
if total = 30 {
    fmt.Println("ok")
}`),
        errorOrResult: '# command-line-arguments\nmain.go:7:14: syntax error: cannot use assignment total = 30 as value',
        why: 'Go 的赋值是语句，不返回任何值，不能放进 `if` 条件位置。',
        fixCode: program(`total := 30
if total == 30 {
    fmt.Println("ok")
}`),
        fixNote: '把第 7 行的 `=` 改成比较运算符 `==`。',
      },
      {
        title: '直接比较 int 和 string',
        wrongCode: program(`price := 12
label := "12"
fmt.Println(price == label)`),
        errorOrResult: '# command-line-arguments\nmain.go:8:26: invalid operation: price == label (mismatched types int and string)',
        why: '强类型规则同样适用于比较运算符，Go 拒绝把数字和文字直接判等。',
        fixCode: program(
          `price := 12
label := "12"
fmt.Println(strconv.Itoa(price) == label)`,
          '',
          ['fmt', 'strconv'],
        ),
        fixNote: '先统一为同一种类型（比如用 `strconv.Itoa`）再比较。',
      },
    ],
    checks: [
      {
        id: 'go-b-compare-1',
        kind: 'choice',
        prompt: '当 `score := 60` 时，以下哪个表达式结果为 `false`？',
        options: ['score >= 60', 'score == 60', 'score > 60'],
        answer: 'score > 60',
        explain: '`>` 不包含边界值 60；`>=` 和 `==` 都包含相等情况。',
      },
      {
        id: 'go-b-compare-2',
        kind: 'predict',
        prompt: '运行 `fmt.Println("9" > "10")` 输出什么？',
        answer: 'true',
        explain: '字符串按字典序逐字节对比，首字符 `\'9\'` 大于 `\'1\'`，所以结果为 `true`。',
      },
    ],
    video: videoPart('go', 5, '运算符'),
    watchFor: '如需补充听讲，可对照视频看关系运算符的边界案例。',
    exercise: '把原例中的 `total` 改成 `29`，四行分别输出什么？',
    answer: '`false`、`true`、`true`、`false`。29 不等于且小于 30。',
    practices: [
      {
        level: '读码预测',
        prompt: '判断 `a := 10; b := 10; fmt.Println(a != b, a <= b)` 的输出。',
        answer: 'false true',
        verifyCriteria: ['正确区分 `!=` 与 `<=`'],
      },
      {
        level: '改错调试',
        prompt: '修好下方比较语句，使 `n` 等于 `5` 时打印 `命中`。',
        starterCode: program(`n := 5
if n = 5 {
    fmt.Println("命中")
}`),
        hint: '区分赋值与判等。',
        solutionCode: program(`n := 5
if n == 5 {
    fmt.Println("命中")
}`),
        answer: '把 `=` 改为 `==`。',
        verifyCriteria: ['输出 `命中`'],
      },
      {
        level: '动手编写',
        prompt: '用整数“分”表达 19.90 元和 0.10 元相加，比较是否等于 20.00 元并打印布尔结果。',
        solutionCode: program(`a, b, target := 1990, 10, 2000
fmt.Println(a+b == target)`),
        answer: '统一用分比较，输出 `true`。',
        verifyCriteria: ['未使用浮点 `==`', '输出 `true`'],
      },
    ],
  },
  {
    id: 'logic',
    title: '逻辑运算与短路保护',
    question: '订单数为 0 时怎样安全判断“客单价是否满 50”，而不触发除零崩溃？',
    goal: '掌握 `&&`、`||`、`!` 的真假规则、优先级和短路守卫写法。',
    code: program(`total := 0
count := 0
canAvg := count > 0 && total/count >= 50
vip := true
needAlert := !vip && total < 20
fmt.Println(canAvg, needAlert, vip || canAvg)`),
    output: 'false false true',
    mentalModel: [
      '短路求值：从左到右算，`&&` 遇 `false` 立即停，`||` 遇 `true` 立即停，右侧根本不执行。',
      '安全条件永远放左边：先验除数非零或索引未越界，再访问右侧危险表达式。',
    ],
    explanation: [
      '第 8 行 `count > 0` 为 `false`，`&&` 立刻短路返回 `false`，右侧 `total/count` 完全不会求值，直接规避运行时除零崩溃。',
      '第 10 行 `!` 优先级最高，先把 `vip`（`true`）取反成 `false`，再触发 `&&` 短路得 `false`。',
      '第 11 行 `vip || canAvg` 左侧已是 `true`，直接短路返回 `true`；牢记优先级从高到低为 `!` > `&&` > `||`，复杂条件优先用括号明示。',
    ],
    trace: {
      columns: ['表达式', '短路决策', '结果'],
      rows: [
        ['`count > 0 && total/count >= 50`', '左为 `false`，跳过除法', '`false`'],
        ['`!vip && total < 20`', '`!true` 为 `false`，跳过右侧', '`false`'],
        ['`vip || canAvg`', '左为 `true`，直接返回', '`true`'],
      ],
    },
    syntaxNotes: [
      { label: '纯布尔约束', detail: '`&&`、`||`、`!` 两侧操作数都必须是 `bool`，Go 禁止写 `!count` 或把空串当假值，消除了隐式语义歧义。' },
      { label: '优先级与括号', detail: '`&&` 绑定紧于 `||`（类似先乘除后加减）。只要同时出现两种符号，就加圆括号把业务分组写透，不依赖阅读者死记优先级。' },
      { label: '守卫与开销顺序', detail: '用 `&&` 保护后续操作时，廉价且安全的校验放左侧，除零、切片下标、查表或外部请求放右侧；`||` 同理，命中概率高且便宜的放前面。' },
      { label: '何时拆成变量', detail: '当一行超过两个逻辑运算符时，拆成带语义名的布尔变量（如 `isEligible := ...`），排错和评审效率翻倍。' },
    ],
    variants: [
      {
        title: '切片取值前的越界守卫',
        scenario: '任务队列可能为空，先确认至少有一个元素再读取第一单状态，避免服务直接崩溃。',
        code: program(`items := []string{}
isUrgent := len(items) > 0 && items[0] == "urgent"
fmt.Println("首单加急:", isUrgent)`),
        output: '首单加急: false',
        explanation: [
          '第 7 行先用 `len(items) > 0` 守门；切片为空时直接短路返回 `false`，右侧 `items[0]` 根本不会执行，杜绝索引越界 panic。',
          '注意这是运行时保护，写反顺序编译器不会帮你拦下来，必须养成固定肌记忆。',
        ],
        takeaway: '读 `items[i]` 前习惯性先挂 `i >= 0 && i < len(items)`，把越界挡在访问之前。',
      },
      {
        title: '&& 高于 || 的折扣资格漏洞',
        scenario: '业务规则：“会员或有券，且金额满 100”才享折扣，验证漏括号会造成资损。',
        code: program(`isMember, hasCoupon, amount := true, false, 60
wrong := isMember || hasCoupon && amount >= 100
right := (isMember || hasCoupon) && amount >= 100
fmt.Println("无括号:", wrong, "加括号:", right)`),
        output: '无括号: true 加括号: false',
        explanation: [
          '第 7 行实际被解析成 `isMember || (hasCoupon && amount >= 100)`，金额仅 60 的会员绕过门槛白拿了折扣。',
          '第 8 行加括号把“或”关在一起，先算身份资格再卡金额门槛，正确得出 `false`。',
        ],
        takeaway: '凡是同时出现 `&&` 与 `||`，一律用括号明确分组，避免悄悄放行错误请求。',
      },
    ],
    commonErrors: [
      {
        title: '短路守卫写反顺序触发除零',
        wrongCode: program(`total := 0
count := 0
canAvg := total/count >= 50 && count > 0
fmt.Println(canAvg)`),
        errorOrResult: 'panic: runtime error: integer divide by zero\n\ngoroutine 1 [running]:\nmain.main()\n\tmain.go:8 +0x1c\nexit status 2',
        why: '这段能通过编译，但运行时先执行左侧 `total/count`，`count` 为 `0` 直接崩溃，右侧检查根本来不及生效。',
        fixCode: program(`total := 0
count := 0
canAvg := count > 0 && total/count >= 50
fmt.Println(canAvg)`),
        fixNote: '把 `count > 0` 挪到 `&&` 左侧，确保除零前已短路退出。',
      },
      {
        title: '对整数直接使用 ! 取反',
        wrongCode: program(`count := 0
fmt.Println(!count)`),
        errorOrResult: '# command-line-arguments\nmain.go:7:18: invalid operation: operator ! not defined on count (variable of type int)',
        why: 'Go 没有“0 为假、非 0 为真”的隐式规则，`!` 只接受 `bool`。',
        fixCode: program(`count := 0
fmt.Println(count == 0)`),
        fixNote: '把 `!count` 写成意图更直白的 `count == 0`。',
      },
    ],
    checks: [
      {
        id: 'go-b-logic-1',
        kind: 'choice',
        prompt: '当 `a=true, b=false, c=false` 时，`a || b && c` 的结果是？',
        options: ['false', 'true', '编译报错'],
        answer: 'true',
        explain: '`&&` 优先级高于 `||`，先算 `b && c` 得 `false`，再算 `true || false` 得 `true`。',
      },
      {
        id: 'go-b-logic-2',
        kind: 'predict',
        prompt: '当 `n := 0` 时，`n == 0 || 10/n > 1` 的结果是 `true` 还是除零 panic？',
        answer: 'true',
        explain: '左侧 `n == 0` 已为 `true`，`||` 短路立即返回 `true`，右侧 `10/n` 不会执行。',
      },
    ],
    video: videoPart('go', 5, '逻辑运算符'),
    watchFor: '如需补充听讲，可对照视频看 `&&`、`||`、`!` 的真值表。',
    exercise: '把原例中的 `count` 改为 `2`、`total` 改为 `90`，三个输出值分别是什么？',
    answer: '`false false true`。`count` 为 2 时 `90/2` 得 `45` 不满 50，`canAvg` 为 `false`；`vip` 为 `true` 使 `needAlert` 为 `false`，且 `vip || canAvg` 短路返回 `true`。',
    practices: [
      {
        level: '读码预测',
        prompt: '判断 `fmt.Println(!(3 > 5), true && false || true)` 的输出。',
        answer: 'true true',
        verifyCriteria: ['算对取反与 `&&` 优先于 `||`'],
      },
      {
        level: '改错调试',
        prompt: '把可能越界的判断改写成短路安全形式。',
        starterCode: program(`tags := []string{}
hasHot := tags[0] == "hot" && len(tags) > 0
fmt.Println(hasHot)`),
        hint: '长度检查必须放左边。',
        solutionCode: program(`tags := []string{}
hasHot := len(tags) > 0 && tags[0] == "hot"
fmt.Println(hasHot)`),
        answer: '将 `len(tags) > 0` 移至 `&&` 左侧。',
        verifyCriteria: ['运行不 panic', '输出 `false`'],
      },
      {
        level: '动手编写',
        prompt: '写出“非黑名单用户，且（余额 >= 50 或持有免单券）”的布尔表达式并打印结果。',
        solutionCode: program(`blocked, balance, hasPass := false, 20, true
allowed := !blocked && (balance >= 50 || hasPass)
fmt.Println(allowed)`),
        answer: '加括号包住 `||` 条件，输出 `true`。',
        verifyCriteria: ['含括号保护优先级', '输出 `true`'],
      },
    ],
  },
  {
    id: 'if',
    title: '条件判断 if 与 else',
    question: '商品满 30 元免运费，否则收 5 元并提示差额。怎样写出清晰又紧凑的分支？',
    goal: '掌握 Go 的 `if/else` 排版硬规则、短语句作用域，以及为何没有三元运算符。',
    code: program(`total := 24
if extra := 30 - total; extra > 0 {
    fmt.Println("差额:", extra, "应付:", total+5)
} else {
    fmt.Println("已免运费，应付:", total)
}`),
    output: '差额: 6 应付: 29',
    mentalModel: [
      'Go 的 `if` 条件不加圆括号，但花括号 `{}` 必须写，且 `{` 和 `else` 都不能单独换行。',
      '可以在 `if` 条件前放一条短语句（分号隔开），把临时变量锁死在这组 `if/else` 内部。',
    ],
    explanation: [
      '第 7 行先执行短语句 `extra := 30 - total`，再判断 `extra > 0`；`extra` 的作用域被精确锁在第 7–11 行，不会污染函数后续代码。',
      '第 9 行 `else` 紧跟第 8 行分支的右花括号 `}` 同一行，这是 Go 词法分析器自动插分号规则的硬要求，不是个人风格偏好。',
      '第 7–11 行只走其中一条路：24 元时 `extra` 为 `6`，打印差额和 29 元；若改成 30 元则跳过前分支进入 `else`。',
    ],
    trace: {
      columns: ['total', 'extra 与条件', '分支输出'],
      rows: [
        ['`24`', '`6 > 0` 为 `true`', '差额: 6 应付: 29'],
        ['`30`', '`0 > 0` 为 `false`', '已免运费，应付: 30'],
      ],
    },
    syntaxNotes: [
      { label: '没有三元运算符', detail: 'Go 故意不提供 `cond ? a : b`，避免多层嵌套变成难读谜题；需要二选一时直接写默认值加单分支 `if` 或简短 `if/else`。' },
      { label: '省略括号与强制 {}', detail: '条件外不用圆括号，减少视觉噪音；但哪怕分支只有一行也必须写 `{}`，防止后期加行时忘缩进导致逻辑悄悄跑偏。' },
      { label: '短语句与遮蔽', detail: '只在分支里用一次的临时值（如 `err`、`extra`）放进 `if init; cond`；若外层已有同名变量，`init` 中的 `:=` 会遮蔽外层，需格外留意。' },
      { label: '卫语句优先', detail: '函数里碰到非法参数或异常先 `if bad { return }` 早返回，主干逻辑贴着左边界平铺，不必层层右缩进。' },
    ],
    variants: [
      {
        title: '用 if/else 代替三元取值',
        scenario: '根据是否免邮给 `fee` 赋 `0` 或 `5`，保持代码扁平易读。',
        code: program(`total := 35
fee := 5
if total >= 30 {
    fee = 0
}
fmt.Println("运费:", fee, "应付:", total+fee)`),
        output: '运费: 0 应付: 35',
        explanation: [
          '第 7 行先设默认运费 `5`，第 8–10 行命中条件再覆写成 `0`，连 `else` 都省了，比嵌套三元更直白。',
        ],
        takeaway: '“默认值 + 单分支覆盖”是 Go 里最常用的干净 `if` 模板。',
      },
      {
        title: '早返回（卫语句）减少嵌套',
        scenario: '下单前依次校验库存和余额，不合格立刻结束当前函数。',
        code: program(`stock, balance, price := 0, 100, 20
if stock <= 0 {
    fmt.Println("已售罄")
    return
}
if balance < price {
    fmt.Println("余额不足")
    return
}
fmt.Println("下单成功")`),
        output: '已售罄',
        explanation: [
          '第 7–14 行每条校验各自平铺，失败立刻 `return`；走到第 15 行说明所有前置条件都已满足。',
        ],
        takeaway: '超过两层 `if` 嵌套时，优先翻成卫语句早返回。',
      },
    ],
    commonErrors: [
      {
        title: 'else 另起一行导致语法错误',
        wrongCode: program(`total := 24
if total >= 30 {
    fmt.Println(total)
}
else {
    fmt.Println(total + 5)
}`),
        errorOrResult: '# command-line-arguments\nmain.go:10:5: syntax error: unexpected keyword else, expected }',
        why: 'Go 在换行后的右花括号 `}` 末尾自动插入分号，导致 `if` 语句提前结束，下一行的 `else` 变成孤立关键字。',
        fixCode: program(`total := 24
if total >= 30 {
    fmt.Println(total)
} else {
    fmt.Println(total + 5)
}`),
        fixNote: '把 `else {` 贴到第 9 行 `}` 同一行，即 `} else {`。',
      },
      {
        title: '误用三元运算符 ? :',
        wrongCode: program(`total := 24
fee := total >= 30 ? 0 : 5
fmt.Println(fee)`),
        errorOrResult: '# command-line-arguments\nmain.go:7:24: invalid character U+003F \'?\'\nmain.go:7:26: syntax error: unexpected literal 0 at end of statement',
        why: 'Go 语法中没有 `?:` 三元运算符，编译器连 `?` 符号都不识别。',
        fixCode: program(`total := 24
fee := 5
if total >= 30 {
    fee = 0
}
fmt.Println(fee)`),
        fixNote: '先赋默认值，再用 3 行 `if` 按条件覆盖。',
      },
    ],
    checks: [
      {
        id: 'go-b-if-1',
        kind: 'choice',
        prompt: '在 `if x := get(); x > 0 { ... } else { ... }` 中，`x` 在哪里可见？',
        options: ['只在 if 分支内', 'if 和 else 分支内都可见，离开 } 后失效', '整个 main 函数内'],
        answer: 'if 和 else 分支内都可见，离开 } 后失效',
        explain: '`if` 初始化语句声明的变量作用域覆盖整组 `if / else if / else`，不会泄漏到外层。',
      },
      {
        id: 'go-b-if-2',
        kind: 'predict',
        prompt: '把原例的 `total` 改成 `30`，程序会打印什么？',
        answer: '已免运费，应付: 30',
        explain: '`extra` 计算为 `0`，`0 > 0` 为 `false`，程序进入 `else` 分支。',
      },
    ],
    video: videoPart('go', 6, '流程控制语句'),
    watchFor: '如需补充听讲，可对照视频看 `if` 短语句与花括号格式。',
    exercise: '如果在原例第 11 行 `}` 之后加一句 `fmt.Println(extra)`，能通过编译吗？为什么？',
    answer: '不能，会报 `undefined: extra`。`if` 初始化语句声明的 `extra` 仅在整组 `if/else` 块内部有效，离开第 11 行 `}` 即销毁。',
    practices: [
      {
        level: '读码预测',
        prompt: '预测 `n := 8; tag := "小"; if n >= 10 { tag = "大" }; fmt.Println(tag)` 的输出。',
        answer: '小',
        verifyCriteria: ['正确判断默认值未被覆写'],
      },
      {
        level: '改错调试',
        prompt: '修复这段 `if/else` 的排版与语法问题。',
        starterCode: program(`temp := 15
if temp < 10
    fmt.Println("冷")
else
    fmt.Println("舒适")`),
        hint: 'Go 强制花括号，且 `else` 与 `}` 同行。',
        solutionCode: program(`temp := 15
if temp < 10 {
    fmt.Println("冷")
} else {
    fmt.Println("舒适")
}`),
        answer: '补全 `{}` 并让 `} else {` 位于同一行。',
        verifyCriteria: ['输出 `舒适`', '符合 `gofmt` 花括号位置'],
      },
      {
        level: '动手编写',
        prompt: '用 `if` 短语句判断 `diff := 100 - spent`；若大于 0 打印还差多少，否则打印已达标。',
        solutionCode: program(`spent := 72
if diff := 100 - spent; diff > 0 {
    fmt.Println("还差:", diff)
} else {
    fmt.Println("已达标")
}`),
        answer: '输出 `还差: 28`。',
        verifyCriteria: ['使用 `if diff := ...; diff > 0`', '覆盖两条分支'],
      },
    ],
  },
  {
    id: 'switch',
    title: '多分支 switch 与隐式 break',
    question: '星期一到星期天各有开店时间，怎么比长串 `else if` 更清晰地分流？',
    goal: '掌握 `switch` 的隐式 `break`、多值 `case`、无表达式 `switch` 与短语句用法。',
    code: program(`day := "周六"
switch day {
case "周六", "周日":
    fmt.Println("休息日：10 点开店")
case "周一":
    fmt.Println("盘点日：9 点半开店")
default:
    fmt.Println("工作日：8 点开店")
}`),
    output: '休息日：10 点开店',
    mentalModel: [
      'Go 的 `switch` 每个 `case` 结束后自动 `break`，默认绝不会意外穿透到下一个分支。',
      '等值枚举用带表达式的 `switch x`；区间条件用无表达式的 `switch { case cond: }` 替代长 `else if` 阶梯。',
    ],
    explanation: [
      '第 8 行逗号合并 `"周六", "周日"` 共用同一段逻辑，比重复写 `day == "周六" || day == "周日"` 清爽且不易漏改。',
      '第 9 行执行完立即跳出整个 `switch`，无需手写 `break`；Go 用隐式 `break` 根除了“漏写 break 引发连环穿透事故”。',
      '第 12 行 `default` 兜底其余未列出的值；语法允许放在任意位置，但工程惯例放末尾，一眼就能看清主次。',
    ],
    trace: {
      columns: ['day', '匹配的分支', '是否继续往下执行'],
      rows: [
        ['`"周六"`', '`case "周六", "周日"`', '否（隐式 `break`）'],
        ['`"周一"`', '`case "周一"`', '否（隐式 `break`）'],
        ['`"周三"`', '`default`', '否（结束）'],
      ],
    },
    syntaxNotes: [
      { label: 'if/else vs switch', detail: '只有 2 条分支或做早返回校验时用 `if/else`；同一值 ≥3 路等值分流用 `switch x`，多段区间分档优先无表达式 `switch {}`。' },
      { label: '类型必须匹配', detail: '带表达式的 `switch x` 要求每个 `case` 常量都能与 `x` 比较，类型不一致同样在编译期拦截。' },
      { label: '无表达式分号', detail: '短语句配合无表达式 `switch` 时必须保留分号：`switch score := 86; { ... }`，否则会把短声明误当成比较目标。' },
      { label: '慎用 fallthrough', detail: '`fallthrough` 会无条件跳过下一分支的条件判断直接执行其代码，只在极少数叠加语义下使用，共享逻辑优先用多值 `case`。' },
    ],
    variants: [
      {
        title: '无表达式 switch 替代 else if 阶梯',
        scenario: '把分数按区间映射到 A/B/C/D 等级，并限制 `score` 作用域。',
        code: program(`switch score := 86; {
case score >= 90:
    fmt.Println("A：优秀")
case score >= 80:
    fmt.Println("B：良好")
case score >= 60:
    fmt.Println("C：及格")
default:
    fmt.Println("D：需复盘")
}`),
        output: 'B：良好',
        explanation: [
          '第 6 行分号后省略表达式，等价于 `switch true`。',
          'Go 从上到下匹配第一个为 `true` 的 `case`（`score >= 80`）并立刻结束，不会再落进 `score >= 60`。',
        ],
        takeaway: '区间判断从大到小排，配合无表达式 `switch` 可读性完胜长 `else if`。',
      },
      {
        title: '显式 fallthrough 叠加会员权益',
        scenario: '黑卡同时享有金卡的免配送费权益，但不落入 `default`。',
        code: program(`level := "黑卡"
switch level {
case "黑卡":
    fmt.Println("机场贵宾厅")
    fallthrough
case "金卡":
    fmt.Println("免配送费")
default:
    fmt.Println("积分累积")
}`),
        output: '机场贵宾厅\n免配送费',
        explanation: [
          '第 10 行显式 `fallthrough` 只向下穿透一级到 `case "金卡"`；`金卡` 没有 `fallthrough`，因此不会执行 `default`。',
        ],
        takeaway: '平时用多值 `case` 共享代码；确需穿透时才写 `fallthrough`，并留意它无条件进入下一分支。',
      },
    ],
    commonErrors: [
      {
        title: '无表达式 switch 漏写分号',
        wrongCode: program(`switch score := 86 {
case score >= 90:
    fmt.Println("A")
case score >= 80:
    fmt.Println("B")
}`),
        errorOrResult: '# command-line-arguments\nmain.go:6:18: syntax error: cannot use score := 86 as value',
        why: '没有分号时，Go 把 `score := 86` 当成待比较的表达式，而短声明不是值，直接报语法错。',
        fixCode: program(`switch score := 86; {
case score >= 90:
    fmt.Println("A")
case score >= 80:
    fmt.Println("B")
}`),
        fixNote: '在 `score := 86` 后补上 `;`，告诉编译器这是初始化语句、右侧无比较目标。',
      },
      {
        title: '出现重复的常量 case',
        wrongCode: program(`day := "周一"
switch day {
case "周一":
    fmt.Println("盘点")
case "周一":
    fmt.Println("例会")
}`),
        errorOrResult: '# command-line-arguments\nmain.go:10:10: duplicate case "周一" (constant of type string) in expression switch\n\tmain.go:8:10: previous case',
        why: '同一个常量值在两个分支出现会造成歧义，编译器直接报错并指出前后两处行号。',
        fixCode: program(`day := "周一"
switch day {
case "周一":
    fmt.Println("盘点并开例会")
case "周二":
    fmt.Println("例会")
}`),
        fixNote: '合并同一条件的逻辑，或修正重复的 `case` 常量。',
      },
    ],
    checks: [
      {
        id: 'go-b-switch-1',
        kind: 'choice',
        prompt: 'Go 的 `switch` 命中某个 `case`（不含 `fallthrough`）后，默认行为是？',
        options: ['自动继续执行下一个 case', '立即结束整个 switch', '报错要求必须写 break'],
        answer: '立即结束整个 switch',
        explain: 'Go 内置隐式 `break`，每个 `case` 执行完就会退出 `switch`，无需手动补写。',
      },
      {
        id: 'go-b-switch-2',
        kind: 'predict',
        prompt: '在 `switch x := 2; x { case 1: fmt.Print("一") case 2, 3: fmt.Print("二三") default: fmt.Print("他") }` 中输出什么？',
        answer: '二三',
        explain: '多值 `case 2, 3` 命中 `2`，打印 `"二三"` 后自动退出，不进 `default`。',
      },
    ],
    video: videoPart('go', 6, 'switch 多分支'),
    watchFor: '如需补充听讲，可对照视频看 `switch` 多值分支与无表达式写法。',
    exercise: '把原例中的 `day` 改成 `"周四"`，程序走哪个分支并输出什么？若把 `case "周六", "周日":` 拆成上下两行且不写 `fallthrough` 会怎样？',
    answer: '`"周四"` 走 `default` 分支，输出 `工作日：8 点开店`。拆开后若 `"周六"` 分支体留空，Go 不会自动穿透到 `"周日"`，会直接匹配为空并退出 `switch`——所以合并同类必须用逗号。',
    practices: [
      {
        level: '读码预测',
        prompt: '判断 `n := 1; switch n { case 1: fmt.Print("A"); fallthrough; case 2: fmt.Print("B"); default: fmt.Print("C") }` 输出。',
        answer: 'AB',
        verifyCriteria: ['知道 `fallthrough` 只穿透一层'],
      },
      {
        level: '改错调试',
        prompt: '修复无表达式 `switch` 的语法错误。',
        starterCode: program(`switch hour := 14 {
case hour < 12:
    fmt.Println("上午")
default:
    fmt.Println("下午")
}`),
        hint: '初始化语句和省略的表达式之间缺一个符号。',
        solutionCode: program(`switch hour := 14; {
case hour < 12:
    fmt.Println("上午")
default:
    fmt.Println("下午")
}`),
        answer: '在 `14` 后补上分号 `;`。',
        verifyCriteria: ['输出 `下午`'],
      },
      {
        level: '动手编写',
        prompt: '用带多值 `case` 的 `switch` 把 HTTP 状态码 `200/201` 映射到“成功”、`401/403` 映射到“无权”、其他映射到“异常”。',
        solutionCode: program(`code := 403
switch code {
case 200, 201:
    fmt.Println("成功")
case 401, 403:
    fmt.Println("无权")
default:
    fmt.Println("异常")
}`),
        answer: '合并同类状态码，输出 `无权`。',
        verifyCriteria: ['使用多值 `case`', '无多余 `break`'],
      },
    ],
  },
];

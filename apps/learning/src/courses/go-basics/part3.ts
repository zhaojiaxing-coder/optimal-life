import type { BasicLesson } from '../types';
import { videoPart } from '../videos';
import { program } from './helpers';

export const goBasicsPart3: readonly BasicLesson[] = [
  {
    id: 'struct',
    title: '结构体与一条记录',
    question: '一行订单同时包含品名、杯数和备注。怎样把相关字段打包在一起，还不怕以后加字段或填错顺序？',
    goal: '掌握具名初始化、零值可用性、字段导出大小写与结构体嵌入。',
    code: program(
      `tea := Item{
    Cups: 2,
    Name: "茶",
}
var empty Item
fmt.Println(tea.Name, tea.Cups*12)
fmt.Printf("%+v\\n", empty)`,
      `type Item struct {
    Name string
    Cups int
    note string
}`,
    ),
    output: '茶 24\n{Name: Cups:0 note:}',
    mentalModel: [
      '结构体把多种类型的字段收束成一条业务记录，点号 `.` 读取或改写字段。',
      '默认写具名字段 `Item{Name: "茶", Cups: 2}`：省略的字段自动取零值，调换顺序也不出错。',
    ],
    explanation: [
      '第 5–9 行定义 `Item`：`Name`、`Cups` 首字母大写，其他包也能读写；第 8 行 `note` 小写，仅限当前包访问（例如跨包序列化 JSON 会忽略它）。',
      '第 12–15 行故意先写 `Cups` 再写 `Name`，因具名匹配仍完全正确；未写的 `note` 自动成为空串 `""`。',
      '第 16 行 `var empty Item` 无需构造函数即可直接使用，各字段均为确定零值。第 18 行 `%+v` 会同时打出字段名和零值，排查字段漏填最直观。',
    ],
    syntaxNotes: [
      {
        label: '具名 vs 位置字面量',
        detail: '位置写法 `Item{"茶", 2, ""}` 一旦增删字段或调换顺序就会编译报错甚至串位；业务代码默认只用具名字段。',
      },
      {
        label: '零值可用',
        detail: 'Go 鼓励让结构体零值即合法状态（如空字串、0 杯），调用方只填关心字段就能安全工作，省去大量样板构造器。',
      },
      {
        label: '导出与可见性',
        detail: '首字母大写才对包外导出，小写字段同包内仍可读写，但跨包（如 `encoding/json`）看不见。',
      },
      {
        label: '嵌套嵌入预览',
        detail: '把 `Address` 直接作为匿名字段写进 `Parcel`，就能直接用 `p.City` 读取，Go 用组合替代传统继承。',
      },
    ],
    variants: [
      {
        title: '包裹地址嵌入（组合复用）',
        scenario: '快递单复用收货地址字段，不必把省市区重复抄一遍。',
        code: program(
          `p := Parcel{
    OrderID: "SF108",
    Address: Address{City: "杭州", Zip: "310000"},
}
fmt.Println(p.OrderID, p.City, p.Zip)`,
          `type Address struct {
    City string
    Zip  string
}

type Parcel struct {
    OrderID string
    Address
}`,
        ),
        output: 'SF108 杭州 310000',
        explanation: [
          '第 12 行只写类型名 `Address` 不起字段名，即匿名嵌入。',
          '第 20 行可直接读 `p.City` 与 `p.Zip`，字段从内层自动提升到外层。',
        ],
        takeaway: '需要复用公共字段时优先用嵌入组合，少建深层层级。',
      },
      {
        title: '配置只覆盖关心项',
        scenario: 'HTTP 客户端配置项很多，调用方只想改超时时间，其余走零值。',
        code: program(
          `cfg := ClientConfig{TimeoutSec: 5}
fmt.Printf("timeout=%d retry=%d debug=%t\\n", cfg.TimeoutSec, cfg.Retry, cfg.Debug)`,
          `type ClientConfig struct {
    TimeoutSec int
    Retry      int
    Debug      bool
}`,
        ),
        output: 'timeout=5 retry=0 debug=false',
        explanation: [
          '第 12 行只指定 `TimeoutSec`，未列出的 `Retry` 和 `Debug` 分别是 `0` 与 `false`。',
          '第 13 行证明即使将来新增字段，原有具名初始化代码也无需跟着改。',
        ],
        takeaway: '选项较多的结构体配合具名字段和零值，向后扩展最稳。',
      },
    ],
    commonErrors: [
      {
        title: '位置字面量少填字段或顺序写反',
        wrongCode: program(
          `tea := Item{2, "茶"}
fmt.Println(tea.Name)`,
          `type Item struct {
    Name string
    Cups int
    note string
}`,
        ),
        errorOrResult:
          '# command-line-arguments\nmain.go:12:17: cannot use 2 (untyped int constant) as string value in struct literal\nmain.go:12:20: cannot use "茶" (untyped string constant) as int value in struct literal\nmain.go:12:25: too few values in struct literal of type Item',
        why: '不写字段名时，编译器按声明顺序逐一强配，且必须填满包括小写 `note` 在内的全部字段。',
        fixCode: program(
          `tea := Item{Name: "茶", Cups: 2}
fmt.Println(tea.Name)`,
          `type Item struct {
    Name string
    Cups int
    note string
}`,
        ),
        fixNote: '改用具名字段，顺序自由且允许省略零值字段。',
      },
      {
        title: '混用或误写字段大小写',
        wrongCode: program(
          `tea := Item{Name: "茶", Cups: 2}
fmt.Println(tea.name)`,
          `type Item struct {
    Name string
    Cups int
}`,
        ),
        errorOrResult:
          '# command-line-arguments\nmain.go:12:21: tea.name undefined (type Item has no field or method name, but does have field Name)',
        why: 'Go 严格区分字段大小写，`Name` 和 `name` 是两个完全不同的标识。',
        fixCode: program(
          `tea := Item{Name: "茶", Cups: 2}
fmt.Println(tea.Name)`,
          `type Item struct {
    Name string
    Cups int
}`,
        ),
        fixNote: '统一按结构体定义处的大小写读取字段。',
      },
    ],
    checks: [
      {
        id: 'go-b-struct-1',
        kind: 'choice',
        prompt: '给已有的 `Item` 新增字段 `Tag string` 后，哪一种既有写法仍能直接编译？',
        options: [
          'Item{"茶", 2}',
          'Item{Name: "茶", Cups: 2}',
          'Item{"茶", 2, ""}',
        ],
        answer: 'Item{Name: "茶", Cups: 2}',
        explain: '具名字段按名称匹配，新字段 `Tag` 自动取零值 `""`，不受字段个数变化影响。',
      },
      {
        id: 'go-b-struct-2',
        kind: 'predict',
        prompt: '运行下方代码，输出是什么？',
        code: program(
          `var book Book
fmt.Printf("%q %d", book.Title, book.Pages)`,
          `type Book struct {
    Title string
    Pages int
}`,
        ),
        answer: '"" 0',
        explain: '零值 `Book` 的字符串字段是空串 `""`（`%q` 打出引号），整数字段是 `0`。',
      },
    ],
    video: videoPart('goDetail', 17, 'struct 的定义与使用'),
    watchFor: '如需补充听讲，可对照视频看结构体类型定义与具名实例化的写法。',
    exercise: '把示例的 `tea.Cups = 3` 放在打印前，并尝试给 `Item` 加一个 `Sugar string` 字段不改创建语句，预测结果。',
    answer: '第一行输出 `茶 36`；`Sugar` 保持零值 `""`，因为创建时使用了具名字段。',
    practices: [
      {
        level: '读码预测',
        prompt: '匿名嵌入时，`var u User`（嵌入 `Profile{Name string}`），`fmt.Printf("%q", u.Name)` 输出什么？',
        answer: '""',
        verifyCriteria: ['知道嵌入字段也会初始化为各自零值并提升到外层'],
      },
      {
        level: '改错调试',
        prompt: '修复位置字面量，让下方代码打印 `书签 4`。',
        starterCode: program(
          `g := Gift{4, "书签"}
fmt.Println(g.Name, g.Count)`,
          `type Gift struct {
    Name  string
    Count int
}`,
        ),
        hint: '显式写出 `Name:` 与 `Count:`。',
        solutionCode: program(
          `g := Gift{Name: "书签", Count: 4}
fmt.Println(g.Name, g.Count)`,
          `type Gift struct {
    Name  string
    Count int
}`,
        ),
        answer: '改为具名字段 `Gift{Name: "书签", Count: 4}`。',
        verifyCriteria: ['`go run` 零报错', '输出严格为 `书签 4`'],
      },
      {
        level: '动手编写',
        prompt: '定义 `Task`（`Title string`、`Done bool`），创建已完成任务 `"买牛奶"` 并打印。',
        solutionCode: program(
          `t := Task{Title: "买牛奶", Done: true}
fmt.Println(t.Title, t.Done)`,
          `type Task struct {
    Title string
    Done  bool
}`,
        ),
        answer: '用具名字段初始化并打印两个字段。',
        verifyCriteria: ['输出为 `买牛奶 true`'],
      },
    ],
  },
  {
    id: 'function',
    title: '函数、多返回值与函数值',
    question: '装盒时既要算满盒数又要算零散杯数，怎样一次返回两个结果并把规则当值传递？',
    goal: '写清参数与多返回值签名，区分命名返回值的适用边界，并把函数当成一等值复用。',
    code: program(
      `boxes, left := packCups(14, 4)
fmt.Println(boxes, left)
fn := packCups
_, onlyLeft := fn(10, 4)
fmt.Println(onlyLeft)`,
      `func packCups(total, boxSize int) (int, int) {
    return total / boxSize, total % boxSize
}`,
    ),
    output: '3 2\n2',
    mentalModel: [
      '函数签名从左到右读：输入什么类型，交回什么类型；多个返回值用圆括号包成 `(T1, T2)`。',
      '函数在 Go 里是普通值，可以赋给变量、放进 map 或当参数传给别的策略函数。',
    ],
    explanation: [
      '第 5 行 `total, boxSize int` 是相邻同类型参数的简写；括号外 `(int, int)` 声明一次交回两个整数。',
      '第 10 行用两个变量同时接住满盒数 `3` 与余数 `2`；第 13 行用空白标识符 `_` 明确丢弃不需要的盒数，否则未读变量会编译报错。',
      '第 12 行 `fn := packCups` 没有括号，表示把函数本身赋给 `fn`；加括号才是调用。',
    ],
    syntaxNotes: [
      {
        label: '多返回值与 _',
        detail: 'Go 没有元组解包语法，只支持原生多返回值，常见形态是 `(结果, error)` 或 `(值, ok)`；不用的项必须写 `_`。',
      },
      {
        label: '命名返回值简注',
        detail: '签名可写成 `(each int, rest int)` 并在末尾裸 `return`，但仅适合 5 行以内的短函数；长函数用显式 `return` 更易追值。',
      },
      {
        label: '函数也是一等值',
        detail: '签名写成 `rule func(int) int` 就能把折扣、排序、校验等策略从外部传入，无需先定义接口。',
      },
    ],
    variants: [
      {
        title: '把折扣规则当参数传入',
        scenario: '结算主流程固定，只需按活动切换不同折扣策略函数。',
        code: program(
          `fmt.Println(apply(100, minusTen))
fmt.Println(apply(100, func(p int) int { return p * 9 / 10 }))`,
          `func minusTen(price int) int {
    return price - 10
}

func apply(price int, rule func(int) int) int {
    return rule(price)
}`,
        ),
        output: '90\n90',
        explanation: [
          '第 9 行 `rule func(int) int` 接收任意“吃一个 `int` 还一个 `int`”的函数。',
          '第 14–15 行证明既可以传具名函数 `minusTen`，也可以当场写匿名函数。',
        ],
        takeaway: '需要可插拔小规则时，直接传 `func(...)` 参数最轻便。',
      },
      {
        title: '命名返回值分摊账单',
        scenario: '极短的计算函数可用命名返回值顺带说明每个整数的含义。',
        code: program(
          `each, rest := splitBill(100, 3)
fmt.Printf("每人 %d 元，零头 %d 元\\n", each, rest)`,
          `func splitBill(cents, people int) (each int, rest int) {
    each = cents / people
    rest = cents % people
    return
}`,
        ),
        output: '每人 33 元，零头 1 元',
        explanation: [
          '第 5 行声明的 `each`、`rest` 自动成为函数内已初始化的变量。',
          '第 8 行裸 `return` 会交回两者的当前值；函数一旦超过十行，建议显式写出 `return each, rest`。',
        ],
        takeaway: '命名返回值主要用来给多返回值起自文档名字，慎用裸 `return`。',
      },
    ],
    commonErrors: [
      {
        title: '只用一个变量接收多返回值',
        wrongCode: program(
          `boxes := packCups(14, 4)
fmt.Println(boxes)`,
          `func packCups(total, boxSize int) (int, int) {
    return total / boxSize, total % boxSize
}`,
        ),
        errorOrResult:
          '# command-line-arguments\nmain.go:10:14: assignment mismatch: 1 variable but packCups returns 2 values',
        why: 'Go 不允许把两个返回值静默压进一个变量，个数必须严格相等。',
        fixCode: program(
          `boxes, _ := packCups(14, 4)
fmt.Println(boxes)`,
          `func packCups(total, boxSize int) (int, int) {
    return total / boxSize, total % boxSize
}`,
        ),
        fixNote: '补齐第二个接收变量，不要的值写成 `_`。',
      },
      {
        title: '某个分支漏写 return',
        wrongCode: program(
          `fmt.Println(shipping(24))`,
          `func shipping(total int) int {
    if total >= 30 {
        return 0
    }
}`,
        ),
        errorOrResult: '# command-line-arguments\nmain.go:9:1: missing return',
        why: '只要声明了返回值，函数每一条可能的结束路径都必须显式返回对应类型。',
        fixCode: program(
          `fmt.Println(shipping(24))`,
          `func shipping(total int) int {
    if total >= 30 {
        return 0
    }
    return 5
}`,
        ),
        fixNote: '在 `if` 之外补上默认返回 `return 5`。',
      },
    ],
    checks: [
      {
        id: 'go-b-function-1',
        kind: 'choice',
        prompt: '函数 `packCups` 返回 `(int, int)`，只想打印余数（第二个值），应怎么写？',
        options: [
          'left := packCups(14, 4)',
          '_, left := packCups(14, 4)',
          'boxes, left := packCups(14, 4) // 不使用 boxes',
        ],
        answer: '_, left := packCups(14, 4)',
        explain: '个数组合必须匹配两个返回值，用 `_` 忽略第一个值，避免未使用变量报错。',
      },
      {
        id: 'go-b-function-2',
        kind: 'predict',
        prompt: '运行下方代码，输出是什么？',
        code: program(
          `double := func(x int) int { return x * 2 }
fmt.Println(apply(7, double))`,
          `func apply(n int, fn func(int) int) int {
    return fn(n) + 1
}`,
        ),
        answer: '15',
        explain: '`fn(7)` 返回 `14`，再加 `1` 得到 `15`。',
      },
    ],
    video: videoPart('go', 10, '函数'),
    watchFor: '如需补充听讲，可对照视频看参数类型、多返回值与函数调用顺序。',
    exercise: '写一个 `calcFee(total int) (int, bool)`：满 30 返回 `(0, true)`，否则返回 `(5, false)`，并分别测试 28 和 30。',
    answer: '28 输出 `5 false`，30 输出 `0 true`。',
    practices: [
      {
        level: '读码预测',
        prompt: '执行 `_, r := divMod(17, 5)` 后，`r` 的值是多少？',
        answer: '2',
        verifyCriteria: ['能识别第一个商 `3` 被 `_` 丢弃，第二个余数 `2` 赋给 `r`'],
      },
      {
        level: '改错调试',
        prompt: '补全下方函数，使其在 `n < 0` 时返回 `0`、否则返回 `n`。',
        starterCode: program(
          `fmt.Println(clampZero(-3))`,
          `func clampZero(n int) int {
    if n < 0 {
        return 0
    }
}`,
        ),
        hint: '末尾还少一条默认 `return`。',
        solutionCode: program(
          `fmt.Println(clampZero(-3))`,
          `func clampZero(n int) int {
    if n < 0 {
        return 0
    }
    return n
}`,
        ),
        answer: '在 `if` 后补上 `return n`。',
        verifyCriteria: ['`go run` 零报错', '输出 `0`'],
      },
      {
        level: '动手编写',
        prompt: '编写 `calcFee(total int) (int, bool)`：满 30 免邮，否则运费 5 元，在 `main` 中打印 `calcFee(30)`。',
        solutionCode: program(
          `fee, free := calcFee(30)
fmt.Println(fee, free)`,
          `func calcFee(total int) (int, bool) {
    if total >= 30 {
        return 0, true
    }
    return 5, false
}`,
        ),
        answer: '返回 `(fee, free)` 两个值并在调用点接住打印。',
        verifyCriteria: ['输出为 `0 true`'],
      },
    ],
  },
  {
    id: 'errors',
    title: '显式 error 返回值（替代异常）',
    question: '扣库存失败时，Go 没有 `try/catch` 怎么办？怎样让每一处失败都能被调用方明确看见？',
    goal: '掌握 `errors.New`、`fmt.Errorf("...: %w", err)` 包装与 `if err != nil` 早返回惯用法。',
    code: program(
      `if _, err := reserve(3, 5); err != nil {
    fmt.Println("失败:", err)
    fmt.Println("是缺货吗:", errors.Is(err, ErrOutOfStock))
}
left, err := reserve(3, 2)
if err != nil {
    fmt.Println("失败:", err)
    return
}
fmt.Println("剩余库存:", left)`,
      `var ErrOutOfStock = errors.New("库存不足")

func reserve(stock, qty int) (int, error) {
    if qty <= 0 {
        return 0, errors.New("数量必须大于 0")
    }
    if qty > stock {
        return 0, fmt.Errorf("申请 %d 件: %w", qty, ErrOutOfStock)
    }
    return stock - qty, nil
}`,
      ['errors', 'fmt'],
    ),
    output: '失败: 申请 5 件: 库存不足\n是缺货吗: true\n剩余库存: 1',
    mentalModel: [
      'Go 把失败当作普通返回值 `(result, error)` 交还，彻底抛弃会隐式跨层跳转的 `try/catch`。',
      '遇错立刻早返回（`if err != nil { return ... }`），把异常挡在左边，主路径保持平直易读。',
    ],
    explanation: [
      '第 8 行用 `errors.New` 定义哨兵错误 `ErrOutOfStock`；第 12 行适合静态报错。',
      '第 15 行 `fmt.Errorf("申请 %d 件: %w", qty, ErrOutOfStock)` 补上数量，并用 `%w` 保留错误链。',
      '第 21–24 行当场检查 `err != nil`，`errors.Is` 可穿透包装识别根因；第 30 行仅在 `err == nil` 后使用 `left`。',
    ],
    trace: {
      columns: ['调用与分支', '返回的 (int, error)', '调用方动作'],
      rows: [
        ['reserve(3, 5)', '(0, "申请 5 件: 库存不足")', '进入 err != nil，Is 为 true'],
        ['reserve(3, 2)', '(1, nil)', '跳过错误处理，打印剩余 1'],
      ],
    },
    syntaxNotes: [
      {
        label: '为何不用 try/catch',
        detail: '异常让任意一行都可能暗中中断跳转，读代码难看清失败路径；显式返回迫使调用点决定是处理、包装上抛还是显式 `_` 忽略。',
      },
      {
        label: '%w vs %v',
        detail: '想让上层用 `errors.Is` 识别根因时必须写 `%w`；写 `%v` 只拼进文本，会丢掉底层错误关系。',
      },
      {
        label: '早返回护栏',
        detail: '出错分支直接在 `if err != nil` 里 `return`，省去大片 `else` 缩进，正常业务流从头顺读到尾。',
      },
    ],
    variants: [
      {
        title: '多层调用包装订单上下文',
        scenario: '下单函数调用库存函数，用 `%w` 叠加订单号，顶层仍能识别缺货原因。',
        code: program(
          `if err := checkout("ORD-9", 1, 3); err != nil {
    fmt.Println(err)
    if errors.Is(err, ErrOutOfStock) {
        fmt.Println("引导用户调小数量")
    }
}`,
          `var ErrOutOfStock = errors.New("库存不足")

func reserve(stock, qty int) error {
    if qty > stock {
        return ErrOutOfStock
    }
    return nil
}

func checkout(id string, stock, qty int) error {
    if err := reserve(stock, qty); err != nil {
        return fmt.Errorf("下单 %s: %w", id, err)
    }
    return nil
}`,
          ['errors', 'fmt'],
        ),
        output: '下单 ORD-9: 库存不足\n引导用户调小数量',
        explanation: [
          '第 19 行在失败时加上 `id` 上下文并用 `%w` 继续保留原错误。',
          '第 27 行 `errors.Is` 依然能认出最底层的 `ErrOutOfStock`，方便给用户提示而非只打印冷冰冰报错。',
        ],
        takeaway: '每一层只补自己掌握的上下文（订单号、参数），不要重复打日志。',
      },
      {
        title: '解析端口参数并返回错误',
        scenario: '把字符串配置转成端口数字，非法字符直接带字段名上报。',
        code: program(
          `port, err := parsePort("80a")
if err != nil {
    fmt.Println("配置错误:", err)
    return
}
fmt.Println("监听端口:", port)`,
          `func parsePort(raw string) (int, error) {
    n, err := strconv.Atoi(raw)
    if err != nil {
        return 0, fmt.Errorf("PORT=%q 非法: %w", raw, err)
    }
    if n < 1 || n > 65535 {
        return 0, fmt.Errorf("PORT=%d 超出范围", n)
    }
    return n, nil
}`,
          ['fmt', 'strconv'],
        ),
        output: '配置错误: PORT="80a" 非法: strconv.Atoi: parsing "80a": invalid syntax',
        explanation: [
          '第 11 行 `%q` 把脏输入加引号暴露，`%w` 挂住标准库解析错误。',
          '第 13–15 行紧接校验端口范围，两条 `if` 各自早返回。',
        ],
        takeaway: '把外部输入解析成合法内部值时，语法错误与业务边界都用 `error` 表达。',
      },
    ],
    commonErrors: [
      {
        title: '把普通字符串直接当 error 返回',
        wrongCode: program(
          `fmt.Println(checkAge(-1))`,
          `func checkAge(age int) error {
    if age < 0 {
        return "年龄不能为负"
    }
    return nil
}`,
        ),
        errorOrResult:
          '# command-line-arguments\nmain.go:7:16: cannot use "年龄不能为负" (constant of type string) as error value in return statement: string does not implement error (missing method Error)',
        why: '`error` 是需要实现 `Error() string` 方法的接口，裸字符串不能替代错误值。',
        fixCode: program(
          `fmt.Println(checkAge(-1))`,
          `func checkAge(age int) error {
    if age < 0 {
        return errors.New("年龄不能为负")
    }
    return nil
}`,
          ['errors', 'fmt'],
        ),
        fixNote: '导入 `errors`，改用 `errors.New(...)` 或 `fmt.Errorf(...)` 构造错误。',
      },
      {
        title: '用 == 判断被 %w 包装过的错误',
        wrongCode: program(
          `err := fmt.Errorf("读取失败: %w", ErrNotFound)
fmt.Println(err == ErrNotFound)`,
          `var ErrNotFound = errors.New("未找到")`,
          ['errors', 'fmt'],
        ),
        errorOrResult: 'false（静默误判，未能进入补救分支）',
        why: '包装后外层已经是新错误对象，直接 `==` 只比较最外层，不会展开错误链。',
        fixCode: program(
          `err := fmt.Errorf("读取失败: %w", ErrNotFound)
fmt.Println(errors.Is(err, ErrNotFound))`,
          `var ErrNotFound = errors.New("未找到")`,
          ['errors', 'fmt'],
        ),
        fixNote: '改用 `errors.Is(err, ErrNotFound)` 逐层匹配。',
      },
    ],
    checks: [
      {
        id: 'go-b-errors-1',
        kind: 'choice',
        prompt: '希望上层既能看到订单号又能用 `errors.Is(err, ErrNotFound)` 识别根因，应选哪行？',
        options: [
          'return fmt.Errorf("order %s: %v", id, err)',
          'return fmt.Errorf("order %s: %w", id, err)',
          'return errors.New("order " + id)',
        ],
        answer: 'return fmt.Errorf("order %s: %w", id, err)',
        explain: '只有 `%w` 会保留底层错误供 `errors.Is` 穿透识别，`%v` 与 `errors.New` 都会截断错误链。',
      },
      {
        id: 'go-b-errors-2',
        kind: 'predict',
        prompt: '运行下方代码，输出是什么？',
        code: program(
          `v, err := parsePos(-2)
fmt.Println(v, err != nil)`,
          `func parsePos(n int) (int, error) {
    if n <= 0 {
        return 0, errors.New("需为正数")
    }
    return n, nil
}`,
          ['errors', 'fmt'],
        ),
        answer: '0 true',
        explain: '`-2 <= 0` 命中早返回，交回零值 `0` 和非 `nil` 错误，因此 `err != nil` 为 `true`。',
      },
    ],
    video: videoPart('go', 10, '函数与返回值'),
    watchFor: '如需补充听讲，可对照视频看函数多返回值与提前返回写法；错误处理核心规则已由正文完整覆盖。',
    exercise: '把示例中 `reserve(3, 5)` 改成 `reserve(3, 0)`，两次 `Println` 分别打印什么？',
    answer: '第一行 `失败: 数量必须大于 0`，第二行 `是缺货吗: false`，因为没有包装 `ErrOutOfStock`。',
    practices: [
      {
        level: '读码预测',
        prompt: '若 `err := fmt.Errorf("wrap: %v", ErrNoStock)`，`errors.Is(err, ErrNoStock)` 返回什么？',
        answer: 'false',
        verifyCriteria: ['能区分 `%v` 只拼字符串，`%w` 才保留错误链'],
      },
      {
        level: '改错调试',
        prompt: '修复函数返回类型和错误构造方式，使其打印 `金额需大于 0`。',
        starterCode: program(
          `fmt.Println(checkAmount(0))`,
          `func checkAmount(n int) error {
    if n <= 0 {
        return "金额需大于 0"
    }
    return nil
}`,
        ),
        hint: '用 `fmt.Errorf` 或 `errors.New` 返回 `error`。',
        solutionCode: program(
          `fmt.Println(checkAmount(0))`,
          `func checkAmount(n int) error {
    if n <= 0 {
        return fmt.Errorf("金额需大于 0")
    }
    return nil
}`,
        ),
        answer: '将裸字符串改成 `fmt.Errorf("金额需大于 0")` 或 `errors.New(...)`。',
        verifyCriteria: ['`go run` 零报错', '输出 `金额需大于 0`'],
      },
      {
        level: '动手编写',
        prompt: '写 `withdraw(bal, amt int) (int, error)`，金额大于余额时返回错误，在 `main` 调用 `withdraw(50, 80)` 并打印 `err`。',
        solutionCode: program(
          `_, err := withdraw(50, 80)
if err != nil {
    fmt.Println(err)
}`,
          `func withdraw(bal, amt int) (int, error) {
    if amt > bal {
        return 0, fmt.Errorf("余额不足: 余额 %d，取款 %d", bal, amt)
    }
    return bal - amt, nil
}`,
        ),
        answer: '余额不足分支返回 `0, fmt.Errorf(...)`，成功返回新余额和 `nil`。',
        verifyCriteria: ['输出含余额不足提示'],
      },
    ],
  },
  {
    id: 'pointers',
    title: '指针：取址、解引用与传值边界',
    question: '为什么把变量传进函数加 10 后，外面读到的还是原值？什么时候才该传地址 `*T`？',
    goal: '分清 `&` 与 `*`、值拷贝与原地修改，防住 `nil` 指针 panic，并知道何时不要用指针。',
    code: program(
      `score := 50
addWrong(score)
fmt.Println("值传递后:", score)
addRight(&score)
fmt.Println("指针传递后:", score)`,
      `func addWrong(n int) {
    n = n + 10
}

func addRight(n *int) {
    *n = *n + 10
}`,
    ),
    output: '值传递后: 50\n指针传递后: 60',
    mentalModel: [
      '`&x` 取出变量 `x` 的内存地址（类型为 `*T`）；`*p` 沿着地址读写那块格子里的原值。',
      'Go 全程值传递：传 `int` 复制数值本身，传 `*int` 复制地址副本，但副本仍指向同一份内存。',
    ],
    explanation: [
      '第 5–7 行 `addWrong` 收到的是 `score` 的副本，改 `n` 不会影响第 14 行的原变量，所以第 16 行仍打印 `50`。',
      '第 9–11 行 `addRight` 接收 `*int` 指针；第 17 行用 `&score` 传入地址，第 10 行 `*n = *n + 10` 直接改写原内存，第 18 行变为 `60`。',
      '指针不是越少拷贝越快：对 `int`、`bool` 等小值，传指针反而增加间址与 `nil` 风险，需要修改调用方状态时再用。',
    ],
    trace: {
      columns: ['执行语句', '函数内操作', '外部 score'],
      rows: [
        ['score := 50', '—', '50'],
        ['addWrong(score)', '副本 n: 50 -> 60（结束丢弃）', '50'],
        ['addRight(&score)', '*n 直接改原地址: 50 -> 60', '60'],
      ],
    },
    syntaxNotes: [
      {
        label: '& 与 * 的双重身份',
        detail: '在类型位置 `*int` 表示“指向整数的指针”；在表达式位置 `&x` 是取地址，`*p` 是解引用读写目标值。',
      },
      {
        label: '何时不要用指针',
        detail: '纯计算函数、小值类型（`int`、`bool`、`string`、小结构体）以及切片/map 本身已带底层引用，默认直接传值更安全清晰。',
      },
      {
        label: 'nil 指针守卫',
        detail: '声明 `var p *int` 的零值是 `nil`，解引用前若不确定来源必须判 `if p != nil`，否则直接崩溃。',
      },
    ],
    variants: [
      {
        title: '用 *int 区分“未配置”与“0”',
        scenario: '重试次数传 `0` 表示关闭重试，不传（`nil`）表示沿用默认 3 次。',
        code: program(
          `zero := 0
fmt.Println(retryLimit(nil), retryLimit(&zero))`,
          `func retryLimit(custom *int) int {
    if custom == nil {
        return 3
    }
    return *custom
}`,
        ),
        output: '3 0',
        explanation: [
          '第 6 行先判 `custom == nil` 再走默认值，防止第 9 行解引用崩溃。',
          '第 14 行分别传入 `nil` 与指向 `0` 的地址，准确区分了“缺省”和“明确禁用”。',
        ],
        takeaway: '需要区分“未设置”和“显式零值”的字段或参数，适合使用指针。',
      },
      {
        title: '函数原地清零计数器',
        scenario: '结构体字段在函数内被直接更新，Go 自动帮指针解引用点号。',
        code: program(
          `c := Counter{Hits: 9}
reset(&c)
fmt.Println(c.Hits)`,
          `type Counter struct {
    Hits int
}

func reset(c *Counter) {
    c.Hits = 0
}`,
        ),
        output: '0',
        explanation: [
          '第 10 行 `c.Hits = 0` 是语法糖，等价于 `(*c).Hits = 0`，读写结构体字段不必手写括号和星号。',
          '第 15 行传 `&c` 后，外部 `c.Hits` 成功被清零。',
        ],
        takeaway: '结构体指针直接用点号访问字段，但若 `c` 可能为 `nil` 仍要先判空。',
      },
    ],
    commonErrors: [
      {
        title: '解引用 nil 指针触发 panic',
        wrongCode: program(`var p *int
fmt.Println(*p)`),
        errorOrResult:
          'panic: runtime error: invalid memory address or nil pointer dereference\n[signal SIGSEGV: segmentation violation code=0x2 addr=0x0 pc=0x...]\n\ngoroutine 1 [running]:\nmain.main()\n\tmain.go:7 +0x...',
        why: '编译期无法拦住 `var p *int` 的零值 `nil`，运行时读取 `*p` 立即触发崩溃。',
        fixCode: program(`var p *int
if p != nil {
    fmt.Println(*p)
} else {
    fmt.Println("指针为空，跳过读取")
}`),
        fixNote: '对来自外部或可能未初始化的指针，解引用前先做 `if p != nil` 守卫。',
      },
      {
        title: '漏写 & 直接把值传给 *int',
        wrongCode: program(
          `score := 50
addRight(score)
fmt.Println(score)`,
          `func addRight(n *int) {
    *n = *n + 10
}`,
        ),
        errorOrResult:
          '# command-line-arguments\nmain.go:11:14: cannot use score (variable of type int) as *int value in argument to addRight',
        why: '`int` 与 `*int` 是两种完全不同的类型，编译器不会替你自动取地址。',
        fixCode: program(
          `score := 50
addRight(&score)
fmt.Println(score)`,
          `func addRight(n *int) {
    *n = *n + 10
}`,
        ),
        fixNote: '调用时显式加上 `&`，传递 `score` 的地址。',
      },
    ],
    checks: [
      {
        id: 'go-b-pointers-1',
        kind: 'choice',
        prompt: '以下哪种需求最不适合改用指针参数？',
        options: [
          '函数需原地把 Counter.Hits 清零',
          '函数需区分重试次数是“未填写”还是“显式填 0”',
          '纯计算函数 double(n int) int 把整数翻倍并返回',
        ],
        answer: '纯计算函数 double(n int) int 把整数翻倍并返回',
        explain: '单个 `int` 传值更安全也更快，纯计算无需修改调用方状态，也不应引入 `nil` 风险。',
      },
      {
        id: 'go-b-pointers-2',
        kind: 'predict',
        prompt: '运行下方代码，输出是什么？',
        code: program(`a := 3
p := &a
*p = 8
fmt.Println(a, *p)`),
        answer: '8 8',
        explain: '`p` 保存 `a` 的地址，`*p = 8` 直接改写 `a` 所在内存，因此 `a` 与 `*p` 都是 `8`。',
      },
    ],
    video: videoPart('go', 15, '方法和接收者'),
    watchFor: '如需补充听讲，可对照视频看值传递与指针修改的差异，并预热下一课接收者写法。',
    exercise: '把 `addRight` 里的 `*n = *n + 10` 改成接收 `n *int` 但内部不做 `nil` 检查，若传入 `nil` 会发生什么？',
    answer: '编译能通过，但运行时会在 `*n = ...` 触发 `nil pointer dereference` panic 崩溃。',
    practices: [
      {
        level: '读码预测',
        prompt: '`x := 10; p := &x; y := *p; *p = 20`，最终 `x` 和 `y` 分别是多少？',
        answer: 'x=20, y=10',
        verifyCriteria: ['知道 `y := *p` 拷贝了当时的值 10，后续改 `*p` 只影响 `x`'],
      },
      {
        level: '改错调试',
        prompt: '保护下方函数，使其在传入 `nil` 时安全返回 `0` 而不 panic。',
        starterCode: program(
          `fmt.Println(safeRead(nil))`,
          `func safeRead(p *int) int {
    return *p
}`,
        ),
        hint: '在 `return *p` 之前加 `if p == nil`。',
        solutionCode: program(
          `fmt.Println(safeRead(nil))`,
          `func safeRead(p *int) int {
    if p == nil {
        return 0
    }
    return *p
}`,
        ),
        answer: '先判断 `p == nil` 返回 `0`，再解引用 `*p`。',
        verifyCriteria: ['`go run` 无 panic', '输出 `0`'],
      },
      {
        level: '动手编写',
        prompt: '编写 `swap(a, b *int)` 交换两个整数的值，在 `main` 中交换 `x=1, y=2` 并打印。',
        solutionCode: program(
          `x, y := 1, 2
swap(&x, &y)
fmt.Println(x, y)`,
          `func swap(a, b *int) {
    *a, *b = *b, *a
}`,
        ),
        answer: '利用多重赋值 `*a, *b = *b, *a` 原地交换。',
        verifyCriteria: ['输出为 `2 1`'],
      },
    ],
  },
  {
    id: 'methods',
    title: '方法、接收者与 Stringer 接口',
    question: '怎样把计算总价、追加杯数、打印摘要直接挂到 `Order` 类型上，让 `fmt.Println(o)` 自动输出中文小票？',
    goal: '掌握值接收者与指针接收者的决策规则，并体验 `String() string` 对 `fmt.Stringer` 的隐式实现。',
    code: program(
      `o := Order{ID: "A01", Cups: 2, Price: 12}
o.AddCups(1)
fmt.Println(o)`,
      `type Order struct {
    ID    string
    Cups  int
    Price int
}

func (o Order) Total() int {
    return o.Cups * o.Price
}

func (o *Order) AddCups(n int) {
    o.Cups += n
}

func (o Order) String() string {
    return fmt.Sprintf("订单 %s：%d 杯，共 %d 元", o.ID, o.Cups, o.Total())
}`,
    ),
    output: '订单 A01：3 杯，共 36 元',
    mentalModel: [
      '方法就是把接收者参数挪到函数名前面：`func (o Order) Total() int` 把行为绑到 `Order`。',
      'Go 没有 `implements` 关键字：只要定义了 `String() string`，就自动实现 `fmt.Stringer` 接口。',
    ],
    explanation: [
      '第 11–13 行 `Total` 只读字段不修改原数据，用值接收者 `(o Order)` 即可，值与指针都能调用它。',
      '第 15–17 行 `AddCups` 要改写 `Cups`，必须用指针接收者 `(o *Order)`。第 25 行变量 `o` 可寻址，编译器自动把 `o.AddCups(1)` 转成 `(&o).AddCups(1)`。',
      '第 19–21 行实现 `String() string` 后，第 26 行 `fmt.Println(o)` 自动触发自定义格式化输出。',
    ],
    trace: {
      columns: ['步骤', '接收者形态', '结果与状态'],
      rows: [
        ['o := Order{...}', '值变量', 'Cups=2, Price=12'],
        ['o.AddCups(1)', '自动取址 (*Order)', 'o.Cups 原地变为 3'],
        ['fmt.Println(o)', '值接收者 String()', '调用 Total()=36 并打印'],
      ],
    },
    syntaxNotes: [
      {
        label: '值 vs 指针接收者',
        detail: '需要修改字段、结构体很大，或同类型已有指针接收者（保持整组一致）时选 `*T`；只读且小巧不可变的值类型选 `T`。',
      },
      {
        label: '隐式接口威力',
        detail: '实现 `String() string` 无需显式声明实现了 `fmt.Stringer`；但若把 `String()` 写成指针接收者，传值 `fmt.Println(o)` 就不会触发它！',
      },
      {
        label: '字面量无法取址',
        detail: '指针接收者方法只能对可寻址变量调用，直接写 `Order{ID: "A"}.AddCups(1)` 会编译报错。',
      },
    ],
    variants: [
      {
        title: '账户扣款统一指针接收者',
        scenario: '账户既要改余额又要在不足时报错，整组方法保持 `*Account` 一致。',
        code: program(
          `acc := &Account{Balance: 100}
if err := acc.Withdraw(120); err != nil {
    fmt.Println(err)
}
_ = acc.Withdraw(40)
fmt.Println("当前余额:", acc.Balance)`,
          `type Account struct {
    Balance int
}

func (a *Account) Withdraw(n int) error {
    if n > a.Balance {
        return fmt.Errorf("余额不足: 剩 %d，欲取 %d", a.Balance, n)
    }
    a.Balance -= n
    return nil
}`,
        ),
        output: '余额不足: 剩 100，欲取 120\n当前余额: 60',
        explanation: [
          '第 9 行 `Withdraw` 结合指针接收者与 `error` 返回，失败时不扣款直接返回。',
          '第 18 行先用 `&Account{...}` 得到指针，与后续整组方法约定一致。',
        ],
        takeaway: '一旦类型需要修改状态的方法，通常让该类型的大多数方法统一使用指针接收者。',
      },
      {
        title: '不可变小值类型格式化温度',
        scenario: '摄氏温度是单一浮点值，全部采用值接收者并实现 `String()`。',
        code: program(
          `t := Celsius(36.5)
fmt.Println("体温:", t)`,
          `type Celsius float64

func (c Celsius) String() string {
    return fmt.Sprintf("%.1f°C", c)
}`,
        ),
        output: '体温: 36.5°C',
        explanation: [
          '第 5 行证明自定义基础类型（不只是 `struct`）也能挂方法。',
          '第 7 行的值接收者 `String()` 确保无论传值还是传指针给 `fmt.Println` 都能生效。',
        ],
        takeaway: '自定义小数值类型用值接收者实现 `String()`，日志输出自带单位且无空指针风险。',
      },
    ],
    commonErrors: [
      {
        title: '用值接收者改字段，原数据纹丝不动',
        wrongCode: program(
          `o := Order{Cups: 2}
o.AddCups(1)
fmt.Println(o.Cups)`,
          `type Order struct {
    Cups int
}

func (o Order) AddCups(n int) {
    o.Cups += n
}`,
        ),
        errorOrResult: '2（编译无报错，但修改只落在副本上）',
        why: '值接收者 `(o Order)` 拿到的是拷贝，对 `o.Cups` 的改动在方法返回后立刻丢弃。',
        fixCode: program(
          `o := Order{Cups: 2}
o.AddCups(1)
fmt.Println(o.Cups)`,
          `type Order struct {
    Cups int
}

func (o *Order) AddCups(n int) {
    o.Cups += n
}`,
        ),
        fixNote: '把接收者改成 `(o *Order)`，才会原地更新调用方变量。',
      },
      {
        title: '在结构体字面量上直接调指针方法',
        wrongCode: program(
          `Order{Cups: 2}.AddCups(1)`,
          `type Order struct {
    Cups int
}

func (o *Order) AddCups(n int) {
    o.Cups += n
}`,
          [],
        ),
        errorOrResult:
          '# command-line-arguments\nmain.go:12:20: cannot call pointer method AddCups on Order',
        why: '临时字面量没有固定变量地址，编译器无法自动生成 `&` 调用指针接收者。',
        fixCode: program(
          `o := Order{Cups: 2}
o.AddCups(1)
fmt.Println(o.Cups)`,
          `type Order struct {
    Cups int
}

func (o *Order) AddCups(n int) {
    o.Cups += n
}`,
        ),
        fixNote: '先存进局部变量 `o`，再调用 `o.AddCups(1)`。',
      },
    ],
    checks: [
      {
        id: 'go-b-methods-1',
        kind: 'choice',
        prompt: '方法 `Withdraw` 需要扣减 `Account.Balance` 并在余额不足时返回 `error`，应选哪种签名？',
        options: [
          'func (a Account) Withdraw(n int) error',
          'func (a *Account) Withdraw(n int) error',
          'func Withdraw(a Account, n int) error',
        ],
        answer: 'func (a *Account) Withdraw(n int) error',
        explain: '只有指针接收者 `*Account` 才能真正改写调用方账户的 `Balance` 字段。',
      },
      {
        id: 'go-b-methods-2',
        kind: 'predict',
        prompt: '运行下方代码，输出是什么？',
        code: program(
          `c := Counter{N: 1}
c.Bump()
fmt.Println(c.N)`,
          `type Counter struct { N int }
func (c Counter) Bump() { c.N++ }`,
        ),
        answer: '1',
        explain: '`Bump` 使用了值接收者，`c.N++` 只修改了临时副本，原变量 `c.N` 仍是 `1`。',
      },
    ],
    video: videoPart('go', 15, '方法和接收者'),
    watchFor: '如需补充听讲，可对照视频看值接收者与指针接收者的签名对比。',
    exercise: '把示例中 `Order.String()` 的接收者改为 `(o *Order)`，直接 `fmt.Println(o)` 和 `fmt.Println(&o)` 有何区别？',
    answer: '`fmt.Println(o)` 退回默认打印 `{A01 3 12}`，只有 `&o` 才命中指针接收者版 `String()`。',
    practices: [
      {
        level: '读码预测',
        prompt: '若 `type Tag string` 定义了 `func (t Tag) String() string { return "[" + string(t) + "]" }`，`fmt.Println(Tag("go"))` 输出什么？',
        answer: '[go]',
        verifyCriteria: ['知道 `Tag` 自动满足 `fmt.Stringer`'],
      },
      {
        level: '改错调试',
        prompt: '修复接收者类型，让 `s.Sell(2)` 后打印 `3`。',
        starterCode: program(
          `s := Stock{Count: 5}
s.Sell(2)
fmt.Println(s.Count)`,
          `type Stock struct {
    Count int
}

func (s Stock) Sell(n int) {
    s.Count -= n
}`,
        ),
        hint: '修改 `Stock` 字段需要指针接收者。',
        solutionCode: program(
          `s := Stock{Count: 5}
s.Sell(2)
fmt.Println(s.Count)`,
          `type Stock struct {
    Count int
}

func (s *Stock) Sell(n int) {
    s.Count -= n
}`,
        ),
        answer: '将 `(s Stock)` 改为 `(s *Stock)`。',
        verifyCriteria: ['`go run` 零报错', '输出 `3`'],
      },
      {
        level: '动手编写',
        prompt: '定义 `Rect{W, H int}`，实现指针接收者 `Scale(k int)` 放大宽高，以及值接收者 `String() string` 输出 `WxH`。',
        solutionCode: program(
          `r := Rect{W: 3, H: 4}
r.Scale(2)
fmt.Println(r)`,
          `type Rect struct {
    W int
    H int
}

func (r *Rect) Scale(k int) {
    r.W *= k
    r.H *= k
}

func (r Rect) String() string {
    return fmt.Sprintf("%dx%d", r.W, r.H)
}`,
        ),
        answer: '`Scale` 用 `*Rect` 原地乘 `k`，`String` 用 `Rect` 返回 `%dx%d`。',
        verifyCriteria: ['输出为 `6x8`'],
      },
    ],
  },
  {
    id: 'receipt',
    title: '综合练习 · 打印小票',
    question: '把结构体订单、菜单查价、缺货报错与运费规则串成一条完整结算流，怎样防止点错品名被当成 0 元？',
    goal: '综合运用 `struct`、`map` 的 comma-ok、`error` 早返回与函数拆分，产出整洁小票。',
    code: program(
      `menu := map[string]int{
    "茶":  12,
    "牛奶": 8,
}
order := []Item{
    {Name: "茶", Cups: 2},
    {Name: "牛奶", Cups: 1},
}
subtotal, err := calcSubtotal(order, menu)
if err != nil {
    fmt.Println("出单失败:", err)
    return
}
fee := shipping(subtotal)
fmt.Printf("商品小计：%d 元\\n运费：%d 元\\n应付：%d 元\\n", subtotal, fee, subtotal+fee)`,
      `type Item struct {
    Name string
    Cups int
}

func shipping(total int) int {
    if total >= 30 {
        return 0
    }
    return 5
}

func calcSubtotal(order []Item, menu map[string]int) (int, error) {
    total := 0
    for _, item := range order {
        price, ok := menu[item.Name]
        if !ok {
            return 0, fmt.Errorf("菜单不存在: %s", item.Name)
        }
        total += price * item.Cups
    }
    return total, nil
}`,
    ),
    output: '商品小计：32 元\n运费：0 元\n应付：32 元',
    mentalModel: [
      '把数据（`Item` + `menu`）、业务规则（`calcSubtotal` + `shipping`）与展示（`Printf`）分三段组织。',
      '凡是外部输入的查表操作，必须配 comma-ok 返回 `error`，绝不让缺失键静默变成 `0`。',
    ],
    explanation: [
      '第 17–27 行遍历订单，`price, ok := menu[item.Name]` 查单价并判存在；缺货于第 22 行早返回。',
      '第 38–42 行先判 `err != nil` 提前结束，避免打印误导性的应付金额。',
      '第 43–44 行再调 `shipping`，32 元免邮并格式化输出三行小票。',
    ],
    trace: {
      columns: ['轮次与品名', '查表 (price, ok)', '累计 total'],
      rows: [
        ['第 1 项：茶 × 2', '(12, true)', '0 + 24 = 24'],
        ['第 2 项：牛奶 × 1', '(8, true)', '24 + 8 = 32'],
        ['shipping(32)', '满 30 免邮', '运费 0，应付 32'],
      ],
    },
    syntaxNotes: [
      {
        label: '为何必须 comma-ok',
        detail: '`menu["不存在"]` 静默返 `0`；少了 `, ok` 会把错单算成免费。',
      },
      {
        label: '早返回护住展示层',
        detail: '计算返 `(int, error)`，展示层 `if err != nil { return }`，成功与失败分离。',
      },
      {
        label: '职责拆分好改规则',
        detail: '改免邮只动 `shipping`，加折扣另加规则函数，不污染打印逻辑。',
      },
    ],
    variants: [
      {
        title: '烘焙坊会员结算（含错误拦截与折扣）',
        scenario: '会员享 9 折再判断满 30 包邮；遇到菜单不存在的商品直接拒绝出单。',
        code: program(
          `menu := map[string]int{"牛角包": 15, "拿铁": 22}
printBill([]OrderLine{{Name: "牛角包", Qty: 1}, {Name: "拿铁", Qty: 1}}, menu, true)
printBill([]OrderLine{{Name: "贝果", Qty: 2}}, menu, false)`,
          `type OrderLine struct {
    Name string
    Qty  int
}

func settle(lines []OrderLine, menu map[string]int, vip bool) (int, int, error) {
    sum := 0
    for _, line := range lines {
        if line.Qty <= 0 {
            return 0, 0, fmt.Errorf("数量非法: %s", line.Name)
        }
        price, ok := menu[line.Name]
        if !ok {
            return 0, 0, fmt.Errorf("未知商品: %s", line.Name)
        }
        sum += price * line.Qty
    }
    if vip {
        sum = sum * 9 / 10
    }
    fee := 5
    if sum >= 30 {
        fee = 0
    }
    return sum, fee, nil
}

func printBill(lines []OrderLine, menu map[string]int, vip bool) {
    sum, fee, err := settle(lines, menu, vip)
    if err != nil {
        fmt.Println("拒单:", err)
        return
    }
    fmt.Printf("折后 %d 元，运费 %d 元，实付 %d 元\\n", sum, fee, sum+fee)
}`,
        ),
        output: '折后 33 元，运费 0 元，实付 33 元\n拒单: 未知商品: 贝果',
        explanation: [
          '第 13–19 行把数量与菜单存在性校验并排早返回，出错即停。',
          '第 22–24 行先打 9 折得 `33`，再按折后价判包邮。',
        ],
        takeaway: '结算流应按校验、折扣、运费排序，展示层统一接错。',
      },
      {
        title: '文具采购单（结合 String() 输出）',
        scenario: '给结算结果定义 `Receipt` 结构体并实现 `String()`，打印逻辑一行搞定。',
        code: program(
          `menu := map[string]int{"笔记本": 18, "钢笔": 35}
r, err := buildReceipt([]Item{{Name: "笔记本", Cups: 1}}, menu)
if err != nil {
    fmt.Println(err)
    return
}
fmt.Println(r)`,
          `type Item struct {
    Name string
    Cups int
}

type Receipt struct {
    Subtotal int
    Shipping int
}

func (r Receipt) String() string {
    return fmt.Sprintf("小计 %d + 运费 %d = %d 元", r.Subtotal, r.Shipping, r.Subtotal+r.Shipping)
}

func buildReceipt(items []Item, menu map[string]int) (Receipt, error) {
    sub := 0
    for _, it := range items {
        p, ok := menu[it.Name]
        if !ok {
            return Receipt{}, fmt.Errorf("缺货: %s", it.Name)
        }
        sub += p * it.Cups
    }
    fee := 5
    if sub >= 30 {
        fee = 0
    }
    return Receipt{Subtotal: sub, Shipping: fee}, nil
}`,
        ),
        output: '小计 18 + 运费 5 = 23 元',
        explanation: [
          '第 15–17 行把小票渲染交给 `Receipt.String()`，主流程只剩调用与错误处理。',
          '第 24 行出错时返回零值 `Receipt{}` 与错误，符合 Go 惯用法。',
        ],
        takeaway: '结构体 + 方法 + 多返回值 `error` 是 Go 业务模块最常用的组合模板。',
      },
    ],
    commonErrors: [
      {
        title: '省略 comma-ok 把缺货静默算成 0 元',
        wrongCode: program(
          `menu := map[string]int{"茶": 12, "牛奶": 8}
order := []Item{{Name: "奶茶", Cups: 2}, {Name: "牛奶", Cups: 1}}
total := 0
for _, item := range order {
    total += menu[item.Name] * item.Cups
}
fmt.Println("小计:", total)`,
          `type Item struct {
    Name string
    Cups int
}`,
        ),
        errorOrResult: '小计: 8（编译与运行均无报错，但“奶茶”被当成 0 元）',
        why: '`map` 查不到键时会返回价值类型的零值 `0`，程序不会自动告警。',
        fixCode: program(
          `menu := map[string]int{"茶": 12, "牛奶": 8}
order := []Item{{Name: "奶茶", Cups: 2}, {Name: "牛奶", Cups: 1}}
total := 0
for _, item := range order {
    price, ok := menu[item.Name]
    if !ok {
        fmt.Println("菜单不存在:", item.Name)
        return
    }
    total += price * item.Cups
}
fmt.Println("小计:", total)`,
          `type Item struct {
    Name string
    Cups int
}`,
        ),
        fixNote: '始终用 `price, ok := menu[item.Name]` 校验键是否存在。',
      },
      {
        title: '误把 fmt.Printf 当成 error 返回',
        wrongCode: program(
          `fmt.Println(lookup("拿铁", map[string]int{"茶": 12}))`,
          `func lookup(name string, menu map[string]int) (int, error) {
    price, ok := menu[name]
    if !ok {
        return 0, fmt.Printf("缺少: %s", name)
    }
    return price, nil
}`,
        ),
        errorOrResult:
          '# command-line-arguments\nmain.go:8:19: multiple-value fmt.Printf("缺少: %s", name) (value of type (n int, err error)) in single-value context',
        why: '`fmt.Printf` 会直接打印并返回 `(int, error)`，构造错误对象必须用 `fmt.Errorf`。',
        fixCode: program(
          `fmt.Println(lookup("拿铁", map[string]int{"茶": 12}))`,
          `func lookup(name string, menu map[string]int) (int, error) {
    price, ok := menu[name]
    if !ok {
        return 0, fmt.Errorf("缺少: %s", name)
    }
    return price, nil
}`,
        ),
        fixNote: '把 `fmt.Printf` 改为 `fmt.Errorf`，由调用方决定何时打印。',
      },
    ],
    checks: [
      {
        id: 'go-b-receipt-1',
        kind: 'choice',
        prompt: '订单里出现了菜单中不存在的 `"拿铁"`，为何不能只写 `price := menu[item.Name]`？',
        options: [
          '会触发编译错误',
          '会静默返回 0，无法区分缺货与免费',
          '会触发运行时 panic',
        ],
        answer: '会静默返回 0，无法区分缺货与免费',
        explain: 'Go 读取不存在的 map 键会返回零值，只有搭配 `, ok` 才能识别缺失。',
      },
      {
        id: 'go-b-receipt-2',
        kind: 'predict',
        prompt: '把订单改为 1 杯茶（12 元）和 2 杯牛奶（8 元），小计、运费、应付分别是多少？',
        answer: '小计 28，运费 5，应付 33',
        explain: '12 + 8 × 2 = 28，未满 30 元门槛，加收 5 元运费后应付 33 元。',
      },
    ],
    video: videoPart('go', 18, '复习结构体实战'),
    watchFor: '如需补充听讲，可对照视频看结构体与切片、函数串联成小票的完整流程。',
    exercise: '在 `calcSubtotal` 里再加一条护栏：如果 `item.Cups <= 0` 也返回错误，避免负杯数冲抵总价。',
    answer: '在查表前写 `if item.Cups <= 0 { return 0, fmt.Errorf("杯数必须大于 0: %s", item.Name) }` 即可。',
    practices: [
      {
        level: '读码预测',
        prompt: '把示例 `order` 第二项改成 `{Name: "乌龙", Cups: 1}` 后，输出什么？',
        answer: '出单失败: 菜单不存在: 乌龙',
        verifyCriteria: ['知道查表缺失后立即返回错误，不会打印小计与应付'],
      },
      {
        level: '改错调试',
        prompt: '给下方循环补上 comma-ok 校验，遇到未知品名打印 `未知: 拿铁` 并返回。',
        starterCode: program(
          `menu := map[string]int{"茶": 12}
order := []Item{{Name: "拿铁", Cups: 1}}
total := 0
for _, it := range order {
    total += menu[it.Name] * it.Cups
}
fmt.Println(total)`,
          `type Item struct {
    Name string
    Cups int
}`,
        ),
        hint: '先 `price, ok := menu[it.Name]` 再判断 `!ok`。',
        solutionCode: program(
          `menu := map[string]int{"茶": 12}
order := []Item{{Name: "拿铁", Cups: 1}}
total := 0
for _, it := range order {
    price, ok := menu[it.Name]
    if !ok {
        fmt.Println("未知:", it.Name)
        return
    }
    total += price * it.Cups
}
fmt.Println(total)`,
          `type Item struct {
    Name string
    Cups int
}`,
        ),
        answer: '加入 `price, ok := menu[it.Name]` 和 `if !ok` 早返回。',
        verifyCriteria: ['输出严格为 `未知: 拿铁`'],
      },
      {
        level: '动手编写',
        prompt: '在 `calcSubtotal` 中新增 `item.Cups <= 0` 校验并测试 `{Name: "茶", Cups: 0}`。',
        solutionCode: program(
          `menu := map[string]int{"茶": 12}
_, err := calcSubtotal([]Item{{Name: "茶", Cups: 0}}, menu)
if err != nil {
    fmt.Println(err)
}`,
          `type Item struct {
    Name string
    Cups int
}

func calcSubtotal(order []Item, menu map[string]int) (int, error) {
    total := 0
    for _, item := range order {
        if item.Cups <= 0 {
            return 0, fmt.Errorf("杯数必须大于 0: %s", item.Name)
        }
        price, ok := menu[item.Name]
        if !ok {
            return 0, fmt.Errorf("菜单不存在: %s", item.Name)
        }
        total += price * item.Cups
    }
    return total, nil
}`,
        ),
        answer: '在查表前拦截 `item.Cups <= 0` 并返回错误。',
        verifyCriteria: ['输出为 `杯数必须大于 0: 茶`'],
      },
    ],
  },
];

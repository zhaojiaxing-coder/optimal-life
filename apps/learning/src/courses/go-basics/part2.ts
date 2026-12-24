import type { BasicLesson } from '../types';
import { videoPart } from '../videos';
import { program } from './helpers';

export const goBasicsPart2: readonly BasicLesson[] = [
  {
    id: 'for',
    title: 'for 循环与终止条件',
    question: '还剩 3 杯茶要做。怎样重复同一行输出，直到一杯也不剩？',
    goal: '用 Go 唯一的循环关键字 `for` 写条件循环与无限循环，并先想清终止不变量。',
    code: program(`left := 3
for left > 0 {
    fmt.Println(left)
    left--
}
fmt.Println("完成")`),
    output: '3\n2\n1\n完成',
    mentalModel: [
      'Go 没有 `while`：条件版 `for cond {}` 就是“只要成立就继续”，无条件 `for {}` 就是死循环加显式退出。',
      '每次写循环前先答一句不变量：什么始终成立、哪一行让状态单调逼近结束。',
    ],
    explanation: [
      '第 7 行 `for left > 0` 在每轮开始前检查一次布尔条件；条件为假时直接跳到第 11 行，一次也不会进入循环体。',
      '第 9 行 `left--` 等价于 `left = left - 1`，把剩余杯数稳定减 1；不变量是每轮检查前 `left >= 0` 且严格递减。',
      '当终止条件取决于函数返回或内部重试时，改写无条件 `for {}` 并在合适位置执行 `break`，比硬塞布尔标志更直白。',
    ],
    trace: {
      columns: ['检查时的 left', '本轮输出', '执行 left-- 后'],
      rows: [
        ['3', '3', '2'],
        ['2', '2', '1'],
        ['1', '1', '0'],
      ],
    },
    syntaxNotes: [
      { label: '选型规则', detail: '条件事先可写成布尔式用 `for cond {}`；需先执行一次再决定退出用 `for { ... if ok { break } }`。' },
      { label: '无括号与花括号', detail: '条件两侧不加小括号，且左花括号 `{` 必须紧跟条件同一行，否则 Go 自动插分号导致编译报错。' },
      { label: '防止死循环', detail: '循环体内必须至少有一条路径修改条件变量或触发 `break`，否则程序会一直占用 CPU。' },
    ],
    variants: [
      {
        title: '账户日租扣费',
        scenario: '余额按日扣除固定费用，直到不足以支付下一天。',
        code: program(`balance := 50
dailyFee := 18
days := 0
for balance >= dailyFee {
    balance -= dailyFee
    days++
}
fmt.Println(days, balance)`),
        output: '2 14',
        explanation: [
          '第 9 行用 `balance >= dailyFee` 保护不变量：余额绝不会被扣成负数。',
          '第 10–11 行同时更新余额与已扣天数，两轮后剩 14 元并自然退出。',
        ],
        takeaway: '涉及金额或库存时，用 `>=` 判断“够不够做下一次”比事后回滚安全。',
      },
      {
        title: '带上限的重试循环',
        scenario: '调用外部服务时，用 `for {}` 最多尝试 3 次并在成功时立刻退出。',
        code: program(`attempt := 0
for {
    attempt++
    fmt.Println("尝试", attempt)
    if attempt == 2 {
        fmt.Println("成功")
        break
    }
    if attempt >= 3 {
        fmt.Println("放弃")
        break
    }
}`),
        output: '尝试 1\n尝试 2\n成功',
        explanation: [
          '第 7 行省略条件构成无限循环，把“先尝试、再按结果分支”的顺序直白表达出来。',
          '第 10–17 行用两个 `break` 兜底：成功即退，达到 3 次上限也强制退出。',
        ],
        takeaway: '使用 `for {}` 时，务必给所有失败路径配上限或超时退出。',
      },
    ],
    commonErrors: [
      {
        title: '沿用其他语言写 while',
        wrongCode: program(`left := 3
while left > 0 {
    left--
}
fmt.Println(left)`),
        errorOrResult: '# command-line-arguments\nmain.go:7:11: syntax error: unexpected name left at end of statement\nmain.go:10:5: syntax error: non-declaration statement outside function body',
        why: 'Go 语言刻意只保留 `for` 一种循环关键字，`while` 会被解析为语法错误。',
        fixCode: program(`left := 3
for left > 0 {
    left--
}
fmt.Println(left)`),
        fixNote: '把第 7 行的 `while` 直接换成 `for`。',
      },
      {
        title: '把左花括号换到下一行',
        wrongCode: program(`left := 3
for left > 0
{
    left--
}
fmt.Println(left)`),
        errorOrResult: '# command-line-arguments\nmain.go:8:5: syntax error: unexpected {, expected for loop condition',
        why: 'Go 词法分析会在行尾自动插入分号，第 7 行被拆成缺循环体的 `for` 语句。',
        fixCode: program(`left := 3
for left > 0 {
    left--
}
fmt.Println(left)`),
        fixNote: '左花括号 `{` 必须与 `for left > 0` 留在同一行。',
      },
    ],
    checks: [
      {
        id: 'go-b-for-1',
        kind: 'choice',
        prompt: '在 Go 中想写“先执行一次探测，成功或满 3 次再停止”，最简洁的结构是？',
        options: [
          'do { ... } while count < 3',
          'for { ... if ok || count >= 3 { break } }',
          'while true { ... }',
        ],
        answer: 'for { ... if ok || count >= 3 { break } }',
        explain: 'Go 没有 `do...while` 也没有 `while`，统一使用无条件 `for {}` 搭配 `break`。',
      },
      {
        id: 'go-b-for-2',
        kind: 'predict',
        prompt: '运行下方代码，输出是什么？',
        code: program(`n := 0
for n > 0 {
    fmt.Println(n)
    n--
}
fmt.Println("结束")`),
        answer: '结束',
        explain: '进入前 `n > 0` 已经为假，循环体执行 0 次，直接打印“结束”。',
      },
    ],
    video: videoPart('go', 6, '流程控制语句'),
    watchFor: '如需补充听讲，可对照视频看 `for` 每轮检查条件的位置。',
    exercise: '把主例子的 `left := 3` 改成 `left := 0`，会打印 `0` 吗？如果把 `left--` 删掉会怎样？',
    answer: '改成 0 不会打印 0，只打印“完成”。删掉 `left--` 后条件永远为真，程序会无限打印 `3`。',
    practices: [
      {
        level: '读码预测',
        prompt: '不运行，写出下面代码的完整输出。',
        starterCode: program(`x := 1
for x < 10 {
    fmt.Println(x)
    x *= 3
}`),
        answer: '1\n3\n9',
        verifyCriteria: ['按顺序写出三行输出', '说明 x=27 时终止'],
      },
      {
        level: '改错调试',
        prompt: '这段代码无法通过编译，请修正它并打印 `0`。',
        starterCode: program(`retry := 3
while retry > 0 {
    retry--
}
fmt.Println(retry)`),
        hint: 'Go 只有哪一个循环关键字？',
        solutionCode: program(`retry := 3
for retry > 0 {
    retry--
}
fmt.Println(retry)`),
        answer: '把 `while` 改成 `for`，运行后输出 `0`。',
        verifyCriteria: ['删除 while 关键字', '输出 0'],
      },
      {
        level: '动手编写',
        prompt: '用 `for` 计算最少要翻倍几次，`val`（初值 5）才能达到或超过 40，打印次数和最终 `val`。',
        solutionCode: program(`val := 5
steps := 0
for val < 40 {
    val *= 2
    steps++
}
fmt.Println(steps, val)`),
        answer: '循环 3 次后 `val` 变为 40，输出 `3 40`。',
        verifyCriteria: ['使用 val < 40 作为条件', '输出 3 40'],
      },
    ],
  },
  {
    id: 'loops-control',
    title: '计数循环与 break、continue',
    question: '已知一批订单有 5 条，怎样跳过作废单、遇异常大额立刻停下，并在双层查找时一次跳出外层？',
    goal: '掌握三段式 `for`、`for range n`、`break`/`continue` 以及带标签 `break` 的选型。',
    code: program(`orders := []int{15, -1, 20, 99, 10}
for i := 0; i < len(orders); i++ {
    if orders[i] < 0 {
        continue
    }
    if orders[i] > 50 {
        fmt.Println("触发风控:", i)
        break
    }
    fmt.Println(i, orders[i])
}`),
    output: '0 15\n2 20\n触发风控: 3',
    mentalModel: [
      '三段式 `for 初始化; 条件; 步进` 把计数器的起点、边界和递增收拢在一行，读起来最集中。',
      '`continue` 跳过本轮剩余语句并照常执行步进；`break` 默认只终止最内层循环，要跳外层就给外层贴标签。',
    ],
    explanation: [
      '第 7 行先运行一次 `i := 0`，每轮先判 `i < len(orders)`，循环体结束后再运行 `i++`。三部分各司其职，且 `i` 只在这个循环内部可见。',
      '第 9 行 `continue` 遇到 `-1` 会跳过后面打印，但第 7 行的 `i++` 仍然照常执行，不会像手写条件循环那样漏掉步进而卡死在下标 1。',
      '第 13 行 `break` 遇到 `99` 立即终止整条循环，末尾的 `10` 不会被访问到；当业务规则明确“命中即止”时，尽早 `break` 可减少无效开销。',
      '只需“重复 N 次且不改步长”时，Go 1.22 起可直接写 `for i := range 3`，由编译器保证从 `0` 走到 `n-1`，更不易写错边界。',
    ],
    trace: {
      columns: ['下标 i', 'orders[i]', '本轮动作'],
      rows: [
        ['0', '15', '打印 0 15'],
        ['1', '-1', 'continue 跳过'],
        ['2', '20', '打印 2 20'],
        ['3', '99', '打印风控并 break'],
      ],
    },
    syntaxNotes: [
      { label: '选型规则', detail: '需自定义步长（如 `i += 2` 或倒序）用三段式；只跑 `0..n-1` 用 `for i := range n`。' },
      { label: 'i++ 是语句', detail: 'Go 中 `i++` 不能嵌进表达式，也没有前置 `++i`，必须单独占一行或放在步进位。' },
      { label: '标签 break', detail: '标签只写在外层 `for` 上一行（如 `outer:`），内层 `break outer` 可一次退出多层循环。' },
    ],
    variants: [
      {
        title: 'Go 1.22+ 整数 range',
        scenario: '生成 3 次固定退避等待秒数，无需手动写 `i < 3; i++`。',
        code: program(`for i := range 3 {
    fmt.Println("等待秒数:", (i+1)*2)
}`),
        output: '等待秒数: 2\n等待秒数: 4\n等待秒数: 6',
        explanation: [
          '第 6 行 `range 3` 依次产生 `0`、`1`、`2`，与 `for i := 0; i < 3; i++` 效果等价。',
          '只需要次数而不用 `i` 时，还能写成 `for range 3` 省掉变量名。',
        ],
        takeaway: '简单计数优先 `for i := range n`，减少把 `<` 误写成 `<=` 的越界 bug。',
      },
      {
        title: '标签 break 跳出网格搜索',
        scenario: '在二维座位表中找到首个空位（`0`）后立刻结束全部搜索。',
        code: program(`seats := [][]int{{1, 1}, {1, 0}, {0, 0}}
search:
for r := 0; r < len(seats); r++ {
    for c := 0; c < len(seats[r]); c++ {
        if seats[r][c] == 0 {
            fmt.Println("找到空位:", r, c)
            break search
        }
    }
}`),
        output: '找到空位: 1 1',
        explanation: [
          '第 7 行 `search:` 标记外层循环；若只写普通 `break`，第 3 排（下标 2）仍会继续扫描。',
          '第 12 行 `break search` 直接离开两层循环，首次命中 `(1, 1)` 即停，也可搭配 `continue search` 直接切到下一排。',
        ],
        takeaway: '嵌套循环需要早退时，用标签 `break` 比额外维护 `found` 布尔量更清晰。',
      },
    ],
    commonErrors: [
      {
        title: '把 i++ 当成表达式打印',
        wrongCode: program(`for i := 0; i < 3; i++ {
    fmt.Println(i++)
}`),
        errorOrResult: '# command-line-arguments\nmain.go:7:22: syntax error: unexpected ++ in argument list; possibly missing comma or )',
        why: 'Go 把自增规定为独立语句，不允许嵌在函数参数或赋值右侧，避免求值顺序争议。',
        fixCode: program(`for i := 0; i < 3; i++ {
    fmt.Println(i)
}`),
        fixNote: '不要在打印语句里自增，留给步进子句处理即可。',
      },
      {
        title: '引用未定义的 break 标签',
        wrongCode: program(`outer:
for i := range 2 {
    for j := range 2 {
        fmt.Println(i, j)
        break out
    }
}`),
        errorOrResult: '# command-line-arguments\nmain.go:6:5: label outer defined and not used\nmain.go:10:19: break label not defined: out',
        why: '标签名拼写不一致，编译器找不到 `out` 对应的外层循环，会直接拒绝编译。',
        fixCode: program(`outer:
for i := range 2 {
    for j := range 2 {
        fmt.Println(i, j)
        break outer
    }
}`),
        fixNote: '确保 `break` 后的名字与外层标签 `outer` 完全一致。',
      },
    ],
    checks: [
      {
        id: 'go-b-loops-control-1',
        kind: 'choice',
        prompt: '在双层 `for` 里只写了 `break`（无标签），会发生什么？',
        options: [
          '同时跳出内外两层循环',
          '只跳出当前最内层循环，外层继续执行下一轮',
          '直接触发编译错误',
        ],
        answer: '只跳出当前最内层循环，外层继续执行下一轮',
        explain: '不带标签的 `break` 永远只作用于最近的一层循环；跳外层需配合标签。',
      },
      {
        id: 'go-b-loops-control-2',
        kind: 'predict',
        prompt: '写出下面代码的输出（空格分隔写在同一行）。',
        code: program(`for i := range 4 {
    if i == 1 {
        continue
    }
    if i == 3 {
        break
    }
    fmt.Print(i, " ")
}`),
        answer: '0 2 ',
        explain: 'i=0 打印 `0 `，i=1 被 `continue` 跳过，i=2 打印 `2 `，i=3 触发 `break` 结束。',
      },
    ],
    video: videoPart('go', 6, '流程控制与循环'),
    watchFor: '如需补充听讲，可对照视频看三段式 `for` 与 `continue` 的跳转路径。',
    exercise: '把主例子的 `orders` 改成 `{15, 60, -1}`，运行后会打印几行？',
    answer: '打印两行：`0 15` 和 `触发风控: 1`。遇到 `60` 直接 `break`，后面的 `-1` 不会执行。',
    practices: [
      {
        level: '读码预测',
        prompt: '写出下面倒序循环的输出。',
        starterCode: program(`for i := 4; i >= 0; i -= 2 {
    fmt.Println(i)
}`),
        answer: '4\n2\n0',
        verifyCriteria: ['包含 4、2、0 三行', '判断 i=-2 时停止'],
      },
      {
        level: '改错调试',
        prompt: '下面想打印 `0 2`，但编译失败，请修复。',
        starterCode: program(`for i := 0; i < 4; ++i {
    if i%2 == 0 {
        fmt.Println(i)
    }
}`),
        hint: 'Go 不支持前置自增 `++i`。',
        solutionCode: program(`for i := 0; i < 4; i++ {
    if i%2 == 0 {
        fmt.Println(i)
    }
}`),
        answer: '将 `++i` 改为 `i++`，输出 `0` 和 `2`。',
        verifyCriteria: ['改为 i++', '输出 0 和 2'],
      },
      {
        level: '动手编写',
        prompt: '用 `for i := range 6` 跳过偶数，只打印奇数之和（应为 9）。',
        solutionCode: program(`sum := 0
for i := range 6 {
    if i%2 == 0 {
        continue
    }
    sum += i
}
fmt.Println(sum)`),
        answer: '偶数被 `continue` 跳过，1+3+5 得到 `9`。',
        verifyCriteria: ['使用 continue 跳过偶数', '输出 9'],
      },
    ],
  },
  {
    id: 'strings-runes',
    title: 'UTF-8 字节、rune 与字符串处理',
    question: '中文“茶”明明只有一个字，为什么 `len("茶")` 却返回 3？怎样正确计数并清洗用户输入？',
    goal: '分清 UTF-8 字节与 `rune` 字符，掌握 `range` 解码和 `strings` 四大清洗函数。',
    code: program(`s := "  茶,拿铁  "
clean := strings.TrimSpace(s)
fmt.Println(len("茶"), utf8.RuneCountInString("茶"))
for i, r := range clean {
    fmt.Printf("%d:%c ", i, r)
}
fmt.Println()
items := strings.Split(clean, ",")
fmt.Println(strings.HasPrefix(items[0], "茶"), strings.Join(items, " / "))`, '', ['fmt', 'strings', 'unicode/utf8']),
    output: '3 1\n0:茶 3:, 4:拿 7:铁 \ntrue 茶 / 拿铁',
    mentalModel: [
      'Go 字符串本质是只读的 UTF-8 字节序列：`len(s)` 数的是字节，不是肉眼看到的字数。',
      '单个 Unicode 码点叫 `rune`（`int32` 别名），中文通常占 3 字节；按字遍历用 `for range`，按字计数用 `utf8.RuneCountInString`。',
    ],
    explanation: [
      '第 11 行 `strings.TrimSpace` 去掉首尾空白并返回新字符串，原变量 `s` 保持不变，适合先清洗用户粘贴的脏输入。',
      '第 12 行对比很直观：`"茶"` 的 UTF-8 字节数是 `3`，真实字符数是 `1`；若按字节做长度限制，中文会被放大三倍。',
      '第 13 行 `for i, r := range clean` 自动按 UTF-8 解码，下标 `i` 从 `0` 跳到 `3` 再到 `4`、`7`，正是每个字符的起始字节位置。',
      '第 17–18 行演示最常用文本管道：`Split` 按分隔符切出切片，`HasPrefix` 判前缀（另有 `HasSuffix` 判后缀），`Join` 用新分隔符重组。',
    ],
    trace: {
      columns: ['起始字节 i', '解码出的 rune', '占字节数'],
      rows: [
        ['0', '茶', '3'],
        ['3', ',', '1'],
        ['4', '拿', '3'],
        ['7', '铁', '3'],
      ],
    },
    syntaxNotes: [
      { label: '计数选型', detail: '校验接口字节上限用 `len(s)`；校验昵称/摘要字数用 `utf8.RuneCountInString(s)`。' },
      { label: '不可变性', detail: '字符串内容不可原地修改；需改单个字时先转 `rs := []rune(s)`，改完再转回 `string(rs)`。' },
      { label: 'Split 空串细节', detail: '`strings.Split("", ",")` 返回长度为 1 的切片 `[""]`，并非空切片，判空前先 `TrimSpace`。' },
    ],
    variants: [
      {
        title: '昵称字数校验',
        scenario: '规则限制昵称不超过 4 个字符，若误用 `len` 会把“清风明月”判成 12 字节拒收。',
        code: program(`name := "清风明月"
fmt.Println("字节:", len(name), "字数:", utf8.RuneCountInString(name))
fmt.Println("通过:", utf8.RuneCountInString(name) <= 4)`, '', ['fmt', 'unicode/utf8']),
        output: '字节: 12 字数: 4\n通过: true',
        explanation: [
          '第 10 行证明 4 个中文在 UTF-8 下占 12 字节。',
          '第 11 行改用 `utf8.RuneCountInString` 判断，准确放行 4 字昵称。',
        ],
        takeaway: '涉及中文的输入框限长，统一用 `utf8.RuneCountInString` 而不是 `len`。',
      },
      {
        title: '清洗标签并判前缀',
        scenario: '把用户提交的原始路径或标签串整理成标准格式。',
        code: program(`raw := " /api/orders , /api/users "
parts := strings.Split(strings.TrimSpace(raw), ",")
for i, p := range parts {
    p = strings.TrimSpace(p)
    parts[i] = p
    fmt.Println(p, strings.HasPrefix(p, "/api/"))
}
fmt.Println(strings.Join(parts, "|"))`, '', ['fmt', 'strings']),
        output: '/api/orders true\n/api/users true\n/api/orders|/api/users',
        explanation: [
          '第 10–13 行先去外层空白、拆分后再逐项去内层空格，并显式写回 `parts[i]`（改副本 `p` 不会影响切片）。',
          '第 14 行用 `HasPrefix` 校验路由前缀，第 16 行用 `Join` 拼回统一格式。',
        ],
        takeaway: '清洗外部文本的稳定顺序是：先 `TrimSpace`，再 `Split` 或判断前缀。',
      },
    ],
    commonErrors: [
      {
        title: '试图直接修改字符串下标',
        wrongCode: program(`s := "go"
s[0] = 'G'
fmt.Println(s)`),
        errorOrResult: '# command-line-arguments\nmain.go:7:5: cannot assign to s[0] (neither addressable nor a map index expression)',
        why: 'Go 字符串是不可变字节序列，不允许对 `s[i]` 直接赋值，这样才能安全地在多处共享底层数据。',
        fixCode: program(`s := "go"
rs := []rune(s)
rs[0] = 'G'
fmt.Println(string(rs))`),
        fixNote: '先转成可变的 `[]rune` 修改，再通过 `string(rs)` 生成新字符串。',
      },
      {
        title: '按字节切片截断中文',
        wrongCode: program(`title := "茶拿铁"
fmt.Printf("%q\\n", title[:2])`),
        errorOrResult: '无报错，输出："\\xe8\\x8c"（被劈开的 UTF-8 字节，直接 Println 会乱码）',
        why: '一个中文占 3 字节，按字节取 `[:2]` 会把“茶”劈成不完整的 UTF-8 字节，运行时无报错但内容损坏。',
        fixCode: program(`title := "茶拿铁"
rs := []rune(title)
fmt.Println(string(rs[:2]))`),
        fixNote: '按字符截断先转 `[]rune(title)` 再切片，保证不会劈开多字节字符。',
      },
    ],
    checks: [
      {
        id: 'go-b-strings-runes-1',
        kind: 'choice',
        prompt: '统计 `"Go茶"` 一共有几个字符（非字节数），应该调用哪个表达式？',
        options: [
          'len("Go茶")',
          'utf8.RuneCountInString("Go茶")',
          'strings.Count("Go茶", "") - 2',
        ],
        answer: 'utf8.RuneCountInString("Go茶")',
        explain: '`len("Go茶")` 返回字节数 `5`；`utf8.RuneCountInString("Go茶")` 才返回真实字符数 `3`。',
      },
      {
        id: 'go-b-strings-runes-2',
        kind: 'predict',
        prompt: '在 `for i, r := range "茶A"` 中，两轮打印的 `i` 依次是哪两个数字（用空格隔开）？',
        code: program(`for i, r := range "茶A" {
    fmt.Printf("%d:%c ", i, r)
}`),
        answer: '0 3',
        explain: '`"茶"` 占字节 0、1、2，所以 `\'A\'` 的起始字节下标 `i` 是 `3`。',
      },
    ],
    video: videoPart('go', 4, '基本数据类型'),
    watchFor: '如需补充听讲，可对照视频看字符串与 `rune` 的区别。',
    exercise: '把主例子的 `"茶"` 换成 `"Go"`，第 12 行会打印哪两个数字？',
    answer: '打印 `2 2`。英文字母在 UTF-8 中各占 1 字节，所以字节数与字符数相等。',
    practices: [
      {
        level: '读码预测',
        prompt: '写出下面代码的输出。',
        starterCode: program(`s := "你好Go"
fmt.Println(len(s), utf8.RuneCountInString(s))`, '', ['fmt', 'unicode/utf8']),
        answer: '8 4',
        verifyCriteria: ['字节数 3+3+1+1=8', '字符数 4'],
      },
      {
        level: '改错调试',
        prompt: '修复下方代码，使其稳定输出前 2 个中文字符 `编程`。',
        starterCode: program(`word := "编程课"
fmt.Println(word[:2])`),
        hint: '中文按字节切会截断，先转成 `[]rune`。',
        solutionCode: program(`word := "编程课"
fmt.Println(string([]rune(word)[:2]))`),
        answer: '转为 `[]rune` 后取 `[:2]` 再转回字符串，输出 `编程`。',
        verifyCriteria: ['使用 []rune 切片', '输出 编程'],
      },
      {
        level: '动手编写',
        prompt: '清洗 `"  a,b,c  "`，去掉空白后用 `"-"` 连接并打印（输出 `a-b-c`）。',
        solutionCode: program(`raw := "  a,b,c  "
parts := strings.Split(strings.TrimSpace(raw), ",")
fmt.Println(strings.Join(parts, "-"))`, '', ['fmt', 'strings']),
        answer: '组合 `TrimSpace`、`Split`、`Join`，输出 `a-b-c`。',
        verifyCriteria: ['去掉首尾空白', '输出 a-b-c'],
      },
    ],
  },
  {
    id: 'array',
    title: '定长数组与值拷贝',
    question: '一份套餐固定有三件商品。怎样按顺序存价格，并确保备份变量不被后续修改影响？',
    goal: '理解数组长度属于类型的一部分，以及赋值时的整份值拷贝语义。',
    code: program(`prices := [3]int{12, 8, 15}
backup := prices
prices[1] = 10
fmt.Println(prices[0], prices)
fmt.Println(backup)`),
    output: '12 [12 10 15]\n[12 8 15]',
    mentalModel: [
      '数组 `[N]T` 把长度 `N` 焊死在类型里：`[3]int` 和 `[4]int` 是完全不同的两种类型，不能互赋。',
      '数组是值类型：`backup := prices` 会把三个整数完整复制一份，此后改谁都不影响对方。',
    ],
    explanation: [
      '第 6 行 `[3]int{12, 8, 15}` 声明固定 3 槽位的整数数组；若想让编译器自动数元素个数，可写 `[...]int{12, 8, 15}`，改初值时无需手动同步长度。',
      '第 7 行把 `prices` 整份拷贝给 `backup`，内存中出现两份互不相干的 3 个整数；把数组传给函数同样会整份复制。',
      '第 8 行只把 `prices` 下标 1（第二件）改成 `10`，因此第 10 行 `backup` 仍保留 `[12 8 15]`。若需要原地改大数据，日常更常直接用切片。',
    ],
    trace: {
      columns: ['执行语句', 'prices', 'backup'],
      rows: [
        ['backup := prices', '[12 8 15]', '[12 8 15]'],
        ['prices[1] = 10', '[12 10 15]', '[12 8 15]'],
      ],
    },
    syntaxNotes: [
      { label: '选型规则', detail: '尺寸编译期永不变（如 RGB 三通道、IPv4 四字节）用数组；绝大多数动态列表和函数参数一律用切片 `[]T`。' },
      { label: '零值初始化', detail: '`var a [3]int` 不写初值也会自动填满 `[0 0 0]`，开箱可用且不存在空数组风险。' },
      { label: '值比较特性', detail: '相同类型且元素可比的数组能直接用 `==` 判断所有位置是否相等；切片则只能和 `nil` 比较。' },
    ],
    variants: [
      {
        title: 'RGB 像素颜色快照',
        scenario: '固定三通道颜色值，拷贝出副本调亮后原色保持不变。',
        code: program(`base := [3]int{120, 80, 60}
highlight := base
highlight[0] = 200
fmt.Println("原色:", base, "高亮:", highlight)`),
        output: '原色: [120 80 60] 高亮: [200 80 60]',
        explanation: [
          '第 6–7 行用定长 `[3]int` 表达 R、G、B 通道，天然防止误多塞第四项。',
          '第 8 行改写 `highlight` 不影响 `base`，非常适合保存值快照。',
        ],
        takeaway: '小而定长的结构用数组，自带“复制即隔离”的安全属性。',
      },
      {
        title: '自动推断长度与比较',
        scenario: '季度达标状态固定为 4 项，用 `[...]` 自动计数并用 `==` 直接比对。',
        code: program(`actual := [...]int{10, 12, 15, 18}
target := [4]int{10, 12, 15, 18}
fmt.Println(len(actual), actual == target)`),
        output: '4 true',
        explanation: [
          '第 6 行 `[...]` 在编译期推出类型就是 `[4]int`，与第 7 行类型完全一致。',
          '第 8 行可直接比较两个 `[4]int` 是否逐项相等，无需手写循环。',
        ],
        takeaway: '改初始元素个数不想手动同步数字时，用 `[...]` 交给编译器。',
      },
    ],
    commonErrors: [
      {
        title: '不同长度的数组相互赋值',
        wrongCode: program(`a := [3]int{1, 2, 3}
var b [4]int = a
fmt.Println(b)`),
        errorOrResult: '# command-line-arguments\nmain.go:7:20: cannot use a (variable of type [3]int) as [4]int value in variable declaration',
        why: '在 Go 里长度是数组类型的一部分，`[3]int` 不能当作 `[4]int` 使用。',
        fixCode: program(`a := [3]int{1, 2, 3}
var b [3]int = a
fmt.Println(b)`),
        fixNote: '统一两侧长度，或改用切片 `[]int` 处理可变长度数据。',
      },
      {
        title: '常量下标越界',
        wrongCode: program(`prices := [3]int{12, 8, 15}
fmt.Println(prices[3])`),
        errorOrResult: '# command-line-arguments\nmain.go:7:24: invalid argument: index 3 out of bounds [0:3]',
        why: '长度为 3 的数组有效下标只有 `0`、`1`、`2`，`3` 已经越界。',
        fixCode: program(`prices := [3]int{12, 8, 15}
fmt.Println(prices[2])`),
        fixNote: '最后一项的下标始终是 `len(prices) - 1`。',
      },
    ],
    checks: [
      {
        id: 'go-b-array-1',
        kind: 'choice',
        prompt: '下面哪一种说法准确描述了 Go 数组的赋值行为 `b := a`？',
        options: [
          'b 和 a 共享同一块底层元素，改 b 会同时改 a',
          'b 得到 a 所有元素的一份完整拷贝，互不影响',
          '编译报错，数组必须用 clone 复制',
        ],
        answer: 'b 得到 a 所有元素的一份完整拷贝，互不影响',
        explain: '数组是值类型，赋值和函数传参都会复制全部元素。',
      },
      {
        id: 'go-b-array-2',
        kind: 'predict',
        prompt: '运行下方代码，最后打印的 `a` 是什么？',
        code: program(`a := [2]int{5, 9}
b := a
b[0] = 99
fmt.Println(a)`),
        answer: '[5 9]',
        explain: '修改 `b[0]` 只改了副本，`a` 依然保持 `[5 9]`。',
      },
    ],
    video: videoPart('go', 7, '数组'),
    watchFor: '如需补充听讲，可对照视频看数组声明长度与读取下标的区别。',
    exercise: '如果把主例子第 8 行改成 `backup[2] = 6`，最终打印的 `prices` 和 `backup` 分别是什么？',
    answer: '`prices` 为 `[12 8 15]`，`backup` 为 `[12 8 6]`。两者是独立拷贝。',
    practices: [
      {
        level: '读码预测',
        prompt: '写出下面代码的输出。',
        starterCode: program(`var a [3]int
a[2] = 7
fmt.Println(a)`),
        answer: '[0 0 7]',
        verifyCriteria: ['知道未赋值槽位为零值 0', '格式 [0 0 7]'],
      },
      {
        level: '改错调试',
        prompt: '修复类型不匹配错误，让代码成功打印 `[1 2]`。',
        starterCode: program(`a := [2]int{1, 2}
var b [3]int = a
fmt.Println(b)`),
        hint: '把 `b` 的类型改为与 `a` 一致。',
        solutionCode: program(`a := [2]int{1, 2}
var b [2]int = a
fmt.Println(b)`),
        answer: '将 `[3]int` 改为 `[2]int`，输出 `[1 2]`。',
        verifyCriteria: ['统一类型为 [2]int', '输出 [1 2]'],
      },
      {
        level: '动手编写',
        prompt: '用 `[...]` 声明 `{4, 8, 12}` 的数组，复制一份并把副本第一项改为 `0`，依次打印原数组与副本。',
        solutionCode: program(`orig := [...]int{4, 8, 12}
cp := orig
cp[0] = 0
fmt.Println(orig, cp)`),
        answer: '输出 `[4 8 12] [0 8 12]`。',
        verifyCriteria: ['使用 [...]int', '原数组未变'],
      },
    ],
  },
  {
    id: 'slice',
    title: '切片、len/cap 与共享底层数组',
    question: '小票行数随时增长，怎样动态追加元素，同时避免切出子切片后误改原数据？',
    goal: '分清切片的 `len` 与 `cap`，记住接住 `append` 返回值以及用 `slices.Clone` 隔离数据。',
    code: program(`prices := make([]int, 0, 2)
prices = append(prices, 12, 8)
fmt.Println(len(prices), cap(prices), prices)
prices = append(prices, 15)
fmt.Println(len(prices), cap(prices), prices)
copyPrices := slices.Clone(prices[1:])
copyPrices[0] = 99
fmt.Println(prices, copyPrices)`, '', ['fmt', 'slices']),
    output: '2 2 [12 8]\n3 4 [12 8 15]\n[12 8 15] [99 15]',
    mentalModel: [
      '切片不是数据本身，而是三字段小表头：底层数组指针、`len`（当前元素数）、`cap`（不用搬家还能装多少）。',
      '子切片 `s[a:b]` 在未扩容前与原切片共享同一块底层数组；想彻底断开联系就用 `slices.Clone`。',
    ],
    explanation: [
      '第 9 行 `make([]int, 0, 2)` 创建一个长度为 `0`、容量为 `2` 的空切片，提前预留 2 个连续槽位以减少扩容次数。',
      '第 10–12 行追加到第 3 个元素时超过容量 `2`，Go 分配容量 `4` 的新底层数组并搬迁数据，必须用 `prices =` 接住更新后的新表头。',
      '第 14–16 行 `slices.Clone(prices[1:])` 先复制出独立底层数组，再改 `copyPrices[0]` 就不会污染原切片 `prices`，也不会把旧大数组留在内存里。',
    ],
    trace: {
      columns: ['执行动作', 'len / cap', 'prices 内容'],
      rows: [
        ['make([]int, 0, 2)', '0 / 2', '[]'],
        ['append(12, 8)', '2 / 2', '[12 8]'],
        ['append(15)', '3 / 4', '[12 8 15]'],
      ],
    },
    syntaxNotes: [
      { label: 'make 选型', detail: '`make([]T, 0, n)` 留空等 `append`；`make([]T, n)` 直接填 `n` 个零值用于按索引赋值，二者不要混用。' },
      { label: '接收 append', detail: '即便没扩容，`append` 也返回更新了 `len` 的新表头，忽略返回值会被编译器直接报错拦下。' },
      { label: '断开共享', detail: '把子切片返回给调用方或长期保存时，用 `slices.Clone` 防止意外改坏原数组，也避免小视图拖住整块大内存。' },
      { label: 'nil 与空切片', detail: '未初始化的 `var s []int` 是 `nil`，但 `len(s)` 为 `0` 且可以直接 `append`，不必像 `map` 那样先 `make`。' },
    ],
    variants: [
      {
        title: '子切片共享底层数组现象',
        scenario: '截取最近两条日志作为视图，原地改写视图却意外改动原列表。',
        code: program(`logs := []string{"启动", "登录", "下单"}
window := logs[1:3]
window[0] = "重登"
fmt.Println(logs)
fmt.Println(window)`),
        output: '[启动 重登 下单]\n[重登 下单]',
        explanation: [
          '第 7 行 `logs[1:3]` 只挪动表头指针到下标 1，没有复制字符串数据。',
          '第 8 行修改 `window[0]` 直接写入了 `logs[1]` 所在的同一格内存。',
        ],
        takeaway: '需要独立修改子区间时，别直接用 `logs[a:b]`，改用 `slices.Clone(logs[a:b])`。',
      },
      {
        title: '按已知条数预分配',
        scenario: '过滤偶数前预先按原切片长度留足容量，避免反复扩容拷贝。',
        code: program(`nums := []int{3, 4, 7, 8, 10}
evens := make([]int, 0, len(nums))
for _, n := range nums {
    if n%2 == 0 {
        evens = append(evens, n)
    }
}
fmt.Println(len(evens), cap(evens), evens)`),
        output: '3 5 [4 8 10]',
        explanation: [
          '第 7 行第 2 参数写 `0` 是关键；若误写成 `len(nums)`，`append` 会把偶数接到 5 个 `0` 后面。',
          '第 13 行输出 `len=3, cap=5`，证明全程没有触发额外的内存搬迁。',
        ],
        takeaway: '配合 `append` 预分配时，几乎总是写 `make([]T, 0, capHint)`。',
      },
    ],
    commonErrors: [
      {
        title: '忘记接收 append 返回值',
        wrongCode: program(`prices := []int{12, 8}
append(prices, 15)
fmt.Println(prices)`),
        errorOrResult: '# command-line-arguments\nmain.go:7:5: append(prices, 15) (value of type []int) is not used',
        why: '`append` 不会修改调用方的表头结构，丢弃返回值会被 Go 编译器当作错误直接拦截。',
        fixCode: program(`prices := []int{12, 8}
prices = append(prices, 15)
fmt.Println(prices)`),
        fixNote: '把 `append` 的结果重新赋回 `prices`。',
      },
      {
        title: '按 cap 而非 len 直接下标赋值',
        wrongCode: program(`prices := make([]int, 2, 4)
prices[2] = 15
fmt.Println(prices)`),
        errorOrResult: 'panic: runtime error: index out of range [2] with length 2\nmain.main()\n\tmain.go:7 +0x30',
        why: '索引检查只看 `len`（当前为 2），不看 `cap`（4），因此 `prices[2]` 会在运行时触发 panic。',
        fixCode: program(`prices := make([]int, 2, 4)
prices = append(prices, 15)
fmt.Println(prices)`),
        fixNote: '扩展长度必须用 `append`，不能越过当前 `len` 直接赋值。',
      },
    ],
    checks: [
      {
        id: 'go-b-slice-1',
        kind: 'choice',
        prompt: '准备用 `append` 往切片里追加最多 10 个元素，哪种创建方式不会先塞进 10 个零值？',
        options: [
          'make([]int, 10)',
          'make([]int, 0, 10)',
          'make([]int, 10, 10)',
        ],
        answer: 'make([]int, 0, 10)',
        explain: '第二个参数是初始 `len`，第三个才是 `cap`；`len=0, cap=10` 才能从第 0 位干净追加。',
      },
      {
        id: 'go-b-slice-2',
        kind: 'predict',
        prompt: '写出下面代码打印的 `a`（含方括号）。',
        code: program(`a := []int{1, 2, 3}
b := a[1:]
b[0] = 20
fmt.Println(a)`),
        answer: '[1 20 3]',
        explain: '`b` 是 `a` 的子切片，两者共享底层数组，改 `b[0]` 即改 `a[1]`。',
      },
    ],
    video: videoPart('goDetail', 14, '切片的追加与截取'),
    watchFor: '如需补充听讲，可对照视频看 `append` 扩容与底层数组共享的图示。',
    exercise: '把主例子的 `slices.Clone(prices[1:])` 改成 `prices[1:]`，最后一行 `prices` 会变成什么？',
    answer: '变成 `[12 99 15]`，因为 `copyPrices` 和 `prices` 共享了底层数组。',
    practices: [
      {
        level: '读码预测',
        prompt: '写出下面代码的输出。',
        starterCode: program(`s := make([]int, 2, 4)
s = append(s, 7)
fmt.Println(len(s), cap(s), s)`),
        answer: '3 4 [0 0 7]',
        verifyCriteria: ['前两位是零值 0', '容量仍为 4'],
      },
      {
        level: '改错调试',
        prompt: '这段代码会 panic，修复后应输出 `[10 20 30]`。',
        starterCode: program(`s := make([]int, 2, 4)
s[0] = 10
s[1] = 20
s[2] = 30
fmt.Println(s)`),
        hint: '把最后一个元素用 `append` 追加。',
        solutionCode: program(`s := make([]int, 2, 4)
s[0] = 10
s[1] = 20
s = append(s, 30)
fmt.Println(s)`),
        answer: '改为 `s = append(s, 30)`，输出 `[10 20 30]`。',
        verifyCriteria: ['使用 append 扩展长度', '输出 [10 20 30]'],
      },
      {
        level: '动手编写',
        prompt: '从 `raw := []int{5, 6, 7, 8}` 克隆后两位，把克隆首项改成 `60`，打印 `raw` 与克隆。',
        solutionCode: program(`raw := []int{5, 6, 7, 8}
sub := slices.Clone(raw[2:])
sub[0] = 60
fmt.Println(raw, sub)`, '', ['fmt', 'slices']),
        answer: '输出 `[5 6 7 8] [60 8]`，原切片未被改动。',
        verifyCriteria: ['使用 slices.Clone', 'raw 保持不变'],
      },
    ],
  },
  {
    id: 'range',
    title: 'range 遍历与值拷贝',
    question: '清单长度随时会变，怎样安全累加每一笔，又避开“改了循环变量却没改到原切片”的坑？',
    goal: '熟练使用 `for i, v := range` 与 `_` 忽略位，牢记 `v` 只是原元素的副本。',
    code: program(`prices := []int{12, 8, 15}
total := 0
for _, price := range prices {
    total += price
    price = 0
}
fmt.Println(total, prices)`),
    output: '35 [12 8 15]',
    mentalModel: [
      '`for i, v := range s` 每轮都把下标给 `i`，把元素值复制一份给 `v`。',
      '读值计算用 `v` 最省心；想要原地修改切片里的元素，必须通过下标 `s[i]` 写回。',
    ],
    explanation: [
      '第 8 行用空白标识符 `_` 丢弃不需要的下标，避免触发“变量声明未使用”编译报错；这样读者一眼就知道循环体只关心元素值。',
      '第 9 行把本轮副本 `price` 累加到 `total`；即使清单变长，这段逻辑也不用改动边界条件，天然避免越界。',
      '第 10 行把 `price` 清零只改了循环副本，第 12 行打印 `prices` 仍然是 `[12 8 15]`。若业务确实要改原切片，必须写 `prices[i] = 0`。',
    ],
    trace: {
      columns: ['下标与值拷贝', '累加后的 total', '原切片 prices'],
      rows: [
        ['0, price=12', '12', '[12 8 15]'],
        ['1, price=8', '20', '[12 8 15]'],
        ['2, price=15', '35', '[12 8 15]'],
      ],
    },
    syntaxNotes: [
      { label: '三种写法', detail: '`for i := range s` 只拿下标；`for _, v := range s` 只拿值拷贝；`for i, v := range s` 都要。按最小需求选用即可。' },
      { label: '何时改原值', detail: '想修改切片元素必须写 `s[i] = ...`，给 `v` 赋值永远不会回写到切片；元素是大结构体时也建议只取下标避免拷贝。' },
      { label: '空白标识符', detail: '`_` 专门吸收不想使用的返回值或下标，不占名字也不会触发未使用变量报错。' },
      { label: '循环范围固定', detail: '开始遍历切片时 `range` 会先记下原长度，循环体内 `append` 新元素不会被本轮遍历顺带扫到。' },
    ],
    variants: [
      {
        title: '用下标原地调整分数',
        scenario: '给每位学员的分数统一加 5 分，必须写回原切片。',
        code: program(`scores := []int{70, 82, 90}
for i := range scores {
    scores[i] += 5
}
fmt.Println(scores)`),
        output: '[75 87 95]',
        explanation: [
          '第 7 行只接下标 `i`，连值拷贝也省掉了。',
          '第 8 行直接通过 `scores[i]` 更新切片元素，修改真实生效。',
        ],
        takeaway: '需要原地修改切片时，默认写 `for i := range s` 并操作 `s[i]`。',
      },
      {
        title: '同时读取下标与标签值',
        scenario: '查找首个标记为 `"urgent"` 的任务位置，命中后立刻停止。',
        code: program(`tags := []string{"normal", "urgent", "low"}
found := -1
for i, tag := range tags {
    if tag == "urgent" {
        found = i
        break
    }
}
fmt.Println("位置:", found)`),
        output: '位置: 1',
        explanation: [
          '第 8 行同时用到下标 `i` 和值 `tag`，不需要再手写 `tags[i]`。',
          '第 10–11 行记下位置并提前 `break`，避免扫描剩余无用元素。',
        ],
        takeaway: '查找场景先设哨兵值 `-1`，区分“命中下标 0”与“没找到”。',
      },
    ],
    commonErrors: [
      {
        title: '接收下标 i 却未使用',
        wrongCode: program(`prices := []int{12, 8}
for i, p := range prices {
    fmt.Println(p)
}`),
        errorOrResult: '# command-line-arguments\nmain.go:7:9: declared and not used: i',
        why: 'Go 要求所有声明的局部变量都必须被读取，防止冗余变量悄悄留在代码里。',
        fixCode: program(`prices := []int{12, 8}
for _, p := range prices {
    fmt.Println(p)
}`),
        fixNote: '不需要下标时，把 `i` 换成空白标识符 `_`。',
      },
      {
        title: '改写循环变量想更新原切片',
        wrongCode: program(`nums := []int{10, 20, 30}
for _, n := range nums {
    n *= 2
}
fmt.Println(nums)`),
        errorOrResult: '无报错，输出：[10 20 30]（原切片未被修改）',
        why: '`n` 只是元素的值拷贝，虽然能通过编译，但修改 `n` 丝毫不会影响 `nums`。',
        fixCode: program(`nums := []int{10, 20, 30}
for i := range nums {
    nums[i] *= 2
}
fmt.Println(nums)`),
        fixNote: '改成按索引访问 `nums[i]`，才能把翻倍结果写回原切片。',
      },
    ],
    checks: [
      {
        id: 'go-b-range-1',
        kind: 'choice',
        prompt: '要把切片 `s` 里的每个整数都加 1，下面哪段循环会真正改动 `s`？',
        options: [
          'for _, v := range s { v++ }',
          'for i := range s { s[i]++ }',
          'for _, v := range s { v = v + 1 }',
        ],
        answer: 'for i := range s { s[i]++ }',
        explain: '只有通过下标 `s[i]` 写入才会修改原切片；`v` 只是拷贝。',
      },
      {
        id: 'go-b-range-2',
        kind: 'predict',
        prompt: '写出下面代码打印的结果。',
        code: program(`xs := []int{2, 4}
for i, v := range xs {
    v += i
}
fmt.Println(xs)`),
        answer: '[2 4]',
        explain: '循环只改了局部副本 `v`，`xs` 原封不动仍是 `[2 4]`。',
      },
    ],
    video: videoPart('go', 8, '切片'),
    watchFor: '如需补充听讲，可对照视频看 `range` 返回的两个变量各自含义。',
    exercise: '如果想让主例子把 `prices` 每一项都清零，第 8–10 行该怎么改？',
    answer: '改为 `for i, price := range prices { total += price; prices[i] = 0 }`，输出 `35 [0 0 0]`。',
    practices: [
      {
        level: '读码预测',
        prompt: '写出下面代码的输出。',
        starterCode: program(`vals := []int{3, 5, 7}
sum := 0
for i, v := range vals {
    sum += i + v
}
fmt.Println(sum)`),
        answer: '18',
        verifyCriteria: ['算对 (0+3)+(1+5)+(2+7)=18'],
      },
      {
        level: '改错调试',
        prompt: '下面循环想把所有负数归零，但没生效，请修复。',
        starterCode: program(`temps := []int{-3, 5, -1}
for _, t := range temps {
    if t < 0 {
        t = 0
    }
}
fmt.Println(temps)`),
        hint: '改写原切片需要用下标赋值。',
        solutionCode: program(`temps := []int{-3, 5, -1}
for i, t := range temps {
    if t < 0 {
        temps[i] = 0
    }
}
fmt.Println(temps)`),
        answer: '改写为 `temps[i] = 0`，输出 `[0 5 0]`。',
        verifyCriteria: ['通过 temps[i] 赋值', '输出 [0 5 0]'],
      },
      {
        level: '动手编写',
        prompt: '遍历 `items := []string{"甲", "乙", "丙"}`，按 `1:甲` 的格式逐行打印（序号从 1 开始）。',
        solutionCode: program(`items := []string{"甲", "乙", "丙"}
for i, item := range items {
    fmt.Printf("%d:%s\\n", i+1, item)
}`),
        answer: '输出三行：`1:甲`、`2:乙`、`3:丙`。',
        verifyCriteria: ['使用 for i, item := range', '序号从 1 开始'],
      },
    ],
  },
  {
    id: 'map',
    title: 'map 查表、comma-ok 与 nil 陷阱',
    question: '知道商品名时，怎样直接查单价、区分“免费”和“不存在”，并避免写入 `nil` map 崩溃？',
    goal: '掌握 `map` 初始化、comma-ok 查键、`delete` 以及随机遍历顺序与 `nil` 写入陷阱。',
    code: program(`menu := map[string]int{
    "茶":  12,
    "牛奶": 8,
}
menu["豆浆"] = 0
price, ok := menu["咖啡"]
fmt.Println(price, ok)
fmt.Println(menu["豆浆"], len(menu))
delete(menu, "牛奶")
fmt.Println(len(menu))`),
    output: '0 false\n0 3\n2',
    mentalModel: [
      '`map[K]V` 是按哈希查表的引用类型：读不存在的键安全返回零值，但向未初始化的 `nil` map 写入会立刻 panic。',
      '要区分“存的值恰好是零值”和“键根本不存在”，必须用双返回值 `v, ok := m[k]`；遍历顺序有意随机化，不可依赖。',
    ],
    explanation: [
      '第 6–9 行用字面量创建并填充映射；空映射准备后续写入时，必须用 `make(map[string]int)` 或 `map[string]int{}` 初始化，两者效果等价。',
      '第 10 行写入新键 `"豆浆": 0`；第 11 行用 comma-ok 查询 `"咖啡"`，得到 `0 false`，不会把缺失键和免费豆浆混淆。',
      '第 14 行 `delete(menu, "牛奶")` 移除条目；即使键不存在或 `menu` 是 `nil`，`delete` 也不会报错，可直接安全调用。',
    ],
    trace: {
      columns: ['操作语句', '查询或长度', '表内状态'],
      rows: [
        ['menu["豆浆"] = 0', 'len = 3', '含 茶/牛奶/豆浆'],
        ['menu["咖啡"]', '0, ok=false', '键不存在返回零值'],
        ['delete(menu, "牛奶")', 'len = 2', '仅剩 茶/豆浆'],
      ],
    },
    syntaxNotes: [
      { label: '零值差异', detail: '`var m map[string]int` 可安全读取和 `len(m)`，但一旦赋值 `m[k] = v` 就会运行时 panic。' },
      { label: '遍历无序', detail: '`for k, v := range m` 每次顺序随机；需要稳定输出时，先把键放切片再 `slices.Sort`。' },
      { label: '不可取地址', detail: 'map 扩容会搬迁槽位，所以 Go 禁止写 `&m[k]`，也不能直接修改 map 里的结构体字段。' },
    ],
    variants: [
      {
        title: '用 make 统计状态码次数',
        scenario: '统计一组 HTTP 状态码出现频率，利用缺失键默认零值直接 `++`。',
        code: program(`codes := []int{200, 404, 200, 500, 200}
counts := make(map[int]int)
for _, c := range codes {
    counts[c]++
}
fmt.Println(counts[200], counts[404], counts[403])`),
        output: '3 1 0',
        explanation: [
          '第 7 行先 `make` 初始化，防止第 9 行首次写入时 panic。',
          '第 9 行 `counts[c]++` 充分利用零值 `0`，不用先判存在就能安全累加。',
        ],
        takeaway: '计数场景是 Go `map` 零值语义最顺手的用法，但前提是先 `make`。',
      },
      {
        title: '按排序后的键稳定输出',
        scenario: '导出报表时避免 map 遍历每次顺序都变。',
        code: program(`stock := map[string]int{"pear": 4, "apple": 9, "tea": 6}
keys := make([]string, 0, len(stock))
for k := range stock {
    keys = append(keys, k)
}
slices.Sort(keys)
for _, k := range keys {
    fmt.Printf("%s=%d ", k, stock[k])
}`, '', ['fmt', 'slices']),
        output: 'apple=9 pear=4 tea=6 ',
        explanation: [
          '第 10–14 行先收集全部键，再通过标准库 `slices.Sort` 排序。',
          '第 15–17 行按键切片顺序读表，输出顺序永远确定，不受哈希随机种子影响。',
        ],
        takeaway: '凡是对顺序敏感（报表、快照、测试对比），一律先排序键再遍历 `map`。',
      },
    ],
    commonErrors: [
      {
        title: '向 nil map 直接写入',
        wrongCode: program(`var stock map[string]int
stock["茶"] = 5
fmt.Println(stock)`),
        errorOrResult: 'panic: assignment to entry in nil map\nmain.main()\n\tmain.go:7 +0x34',
        why: '仅用 `var` 声明的 map 是 `nil`，没有分配底层哈希桶，任何写入都会立刻 panic。',
        fixCode: program(`stock := make(map[string]int)
stock["茶"] = 5
fmt.Println(stock)`),
        fixNote: '写入前先用 `make(map[string]int)` 或 `map[string]int{}` 初始化。',
      },
      {
        title: '对 map 元素取地址',
        wrongCode: program(`menu := map[string]int{"茶": 12}
p := &menu["茶"]
fmt.Println(*p)`),
        errorOrResult: '# command-line-arguments\nmain.go:7:11: invalid operation: cannot take address of menu["茶"] (map index expression of type int)',
        why: '哈希表扩容时会迁移元素位置，取出的指针会失效，因此编译器禁止 `&menu["茶"]`。',
        fixCode: program(`menu := map[string]int{"茶": 12}
price := menu["茶"]
fmt.Println(price)`),
        fixNote: '直接读取值，或需要取址修改时让值类型存指针 `map[string]*Item`。',
      },
    ],
    checks: [
      {
        id: 'go-b-map-1',
        kind: 'choice',
        prompt: '已知 `var m map[string]int`（未调用 `make`），执行哪一行会直接 panic？',
        options: [
          'fmt.Println(m["茶"])',
          'fmt.Println(len(m))',
          'm["茶"] = 12',
        ],
        answer: 'm["茶"] = 12',
        explain: '`nil` map 支持读取（返回零值）与求 `len`（返回 0），但写入会立刻触发 panic。',
      },
      {
        id: 'go-b-map-2',
        kind: 'predict',
        prompt: '运行下方代码，打印哪两个值（空格隔开）？',
        code: program(`m := map[string]int{"a": 0}
va, oka := m["a"]
vb, okb := m["b"]
fmt.Println(va == vb, oka == okb)`),
        answer: 'true false',
        explain: '`va` 和 `vb` 都是 `0`，但 `oka` 为 `true`、`okb` 为 `false`，这就是必须用 comma-ok 的原因。',
      },
    ],
    video: videoPart('go', 9, 'map'),
    watchFor: '如需补充听讲，可对照视频看 `map` 的键类型限制与 comma-ok 写法。',
    exercise: '把主例子的 `price, ok := menu["咖啡"]` 换成 `menu["豆浆"]`，打印结果会是什么？',
    answer: '打印 `0 true`。虽然价格同样是 `0`，但 `ok` 为 `true` 说明豆浆确实在菜单里。',
    practices: [
      {
        level: '读码预测',
        prompt: '写出下面代码的输出。',
        starterCode: program(`m := map[string]int{"x": 2}
delete(m, "y")
v, ok := m["x"]
fmt.Println(len(m), v, ok)`),
        answer: '1 2 true',
        verifyCriteria: ['知道 delete 不存在的键不会报错', '输出 1 2 true'],
      },
      {
        level: '改错调试',
        prompt: '修复运行时 panic，让代码输出 `map[go:1]`。',
        starterCode: program(`var freq map[string]int
freq["go"]++
fmt.Println(freq)`),
        hint: '给 `freq` 分配底层映射空间。',
        solutionCode: program(`freq := make(map[string]int)
freq["go"]++
fmt.Println(freq)`),
        answer: '改用 `make(map[string]int)` 初始化后再自增。',
        verifyCriteria: ['先初始化 map', '输出 map[go:1]'],
      },
      {
        level: '动手编写',
        prompt: '统计 `[]string{"a", "b", "a"}` 中每个词的次数，并按 `a`、`b` 顺序打印 `a=2 b=1`。',
        solutionCode: program(`words := []string{"a", "b", "a"}
counts := make(map[string]int)
for _, w := range words {
    counts[w]++
}
keys := make([]string, 0, len(counts))
for k := range counts {
    keys = append(keys, k)
}
slices.Sort(keys)
for _, k := range keys {
    fmt.Printf("%s=%d ", k, counts[k])
}`, '', ['fmt', 'slices']),
        answer: '通过 `make` 计数、收集键并排序后打印 `a=2 b=1 `。',
        verifyCriteria: ['使用 make 初始化 map', '使用 slices.Sort 稳定顺序'],
      },
    ],
  },
];

import type { BasicLesson } from '../types';
import { videoPart } from '../videos';

export const pythonBasicsPart2: readonly BasicLesson[] = [
  {
    id: 'if',
    title: '条件判断 if 与 else',
    question: '满 30 元免配送费，否则收 5 元。程序怎样只执行适用的那条规则？',
    goal: '掌握缩进代码块、if/else 二选一、默认值配合单 if，以及条件表达式的选用规则。',
    code: `total = 24
if total >= 30:
    fee = 0
else:
    fee = 5
print(total + fee)`,
    output: '29',
    mentalModel: [
      'Python 用**冒号 + 缩进**划分代码块，没有花括号。同一级缩进（约定 4 个空格）属于同一个分支，退回左侧代表分支结束并重新汇合。',
      '二选一怎么写：两种情况地位对等时用 `if/else`；绝大多数情况取默认值、只有例外要改写时，可先赋默认值再用单个 `if` 覆盖，减少嵌套。',
    ],
    explanation: [
      '第 1 行绑定 `total = 24`。第 2 行先计算 `total >= 30`，结果为 `False`，因此跳过第 3 行的 `fee = 0`。',
      '第 4 行的 `else:` 接住条件不成立的情况，执行第 5 行把 `fee` 设为 `5`。两条缩进块严格互斥，每次只会执行其中一条。',
      '第 6 行退回最左侧，不再受 `if/else` 控制。无论走哪条分支，都会汇合到这里计算并打印 `total + fee`。',
      '若只根据条件选一个值，可写成条件表达式 `fee = 0 if total >= 30 else 5`。它适合简短赋值，一旦逻辑含多步动作或嵌套判断，仍应拆回标准 `if/else`。',
    ],
    trace: {
      columns: ['商品金额', '执行的分支', '最终付款'],
      rows: [
        ['24', 'else → fee = 5', '29'],
        ['30', 'if → fee = 0', '30'],
        ['36', 'if → fee = 0', '36'],
      ],
    },
    syntaxNotes: [
      {
        label: '缩进即语法',
        detail: '冒号后必须换行并向右缩进，同一块内缩进宽度须一致。混用 Tab 与空格会直接报错。',
      },
      {
        label: '默认值 + 单 if',
        detail: '先写 `fee = 5`，再写 `if total >= 30: fee = 0`，等价于 `if/else`，适合例外极少的规则。',
      },
      {
        label: '条件表达式',
        detail: '`a if cond else b` 先判中间的 `cond`：为真求值 `a`，否则求值 `b`；它本身是一个值而非语句。',
      },
    ],
    variants: [
      {
        title: '报销单默认值与例外升级',
        scenario: '默认走普通审批，金额超过 1000 元才改为财务复核。',
        code: `amount = 1280
reviewer = "部门主管"
if amount > 1000:
    reviewer = "财务复核"
print(reviewer)`,
        output: '财务复核',
        explanation: [
          '第 2 行先给出最常见结果，避免在 `else` 里重复赋值。',
          '第 3 行仅处理例外阈值；若 `amount` 为 `600`，跳过第 4 行保留默认值。',
        ],
        takeaway: '默认值清晰、例外分支只有一两处时，单 `if` 比 `if/else` 更省层级。',
      },
      {
        title: '库存状态角标',
        scenario: '在单行赋值里根据库存数生成页面标签文字。',
        code: `stock = 0
badge = "售罄" if stock == 0 else f"余 {stock} 件"
print(badge)`,
        output: '售罄',
        explanation: [
          '第 2 行先判断 `stock == 0` 为 `True`，直接取左侧 `"售罄"`，不会再拼接右侧 f-string。',
          '只有短表达式才放进这行；需要打印日志或多步计算时请改用常规 `if/else`。',
        ],
      },
    ],
    commonErrors: [
      {
        title: '冒号后忘记缩进',
        wrongCode: `total = 24
if total >= 30:
fee = 0`,
        errorOrResult: "IndentationError: expected an indented block after 'if' statement on line 2",
        why: 'Python 依赖缩进识别分支体，第 3 行与 `if` 左对齐，解释器认为分支为空。',
        fixCode: `total = 24
if total >= 30:
    fee = 0`,
        fixNote: '在 `if` 语句下一行统一缩进 4 个空格。',
      },
      {
        title: '把比较 == 写成赋值 =',
        wrongCode: `status = "ok"
if status = "ok":
    print("通过")`,
        errorOrResult: "SyntaxError: invalid syntax. Maybe you meant '==' or ':=' instead of '='?",
        why: '单个 `=` 是绑定变量，不能直接放在 `if` 条件中充当相等比较。',
        fixCode: `status = "ok"
if status == "ok":
    print("通过")`,
        fixNote: '判断是否相等一律用双等号 `==`。',
      },
    ],
    checks: [
      {
        id: 'py-b-if-1',
        kind: 'choice',
        prompt: '下面代码输出什么？',
        code: `score = 60
tag = "及格" if score >= 60 else "重修"
print(tag)`,
        options: ['及格', '重修', 'True', '报错'],
        answer: '及格',
        explain: '中间条件 `60 >= 60` 为 `True`，条件表达式取左侧的 `"及格"`。',
      },
      {
        id: 'py-b-if-2',
        kind: 'predict',
        prompt: '写出下面代码的准确输出：',
        code: `temp = 18
if temp < 20:
    print("加衣")
print("出门")`,
        answer: '加衣\n出门',
        explain: '`18 < 20` 成立会打印 `"加衣"`；末行没有缩进，始终打印 `"出门"`。',
      },
    ],
    video: videoPart('python', 15, '条件语句'),
    watchFor: '如需补充听讲，可对照视频看缩进对齐与两条分支的汇合点。',
    exercise: '把第 2 行改成 `if total > 30:`，再把 `total` 改成 `30`。应付总额是多少？',
    answer: '35 元。`30 > 30` 为假，会落入 `else` 收 5 元运费。',
    practices: [
      {
        level: '读码预测',
        prompt: '推演 `level = 2` 时的输出。',
        starterCode: `level = 2
note = "常规"
if level >= 3:
    note = "加急"
print(note)`,
        answer: '`常规`。条件不成立，保留默认值。',
        verifyCriteria: ['正确识别单 `if` 未命中时保留默认值'],
      },
      {
        level: '改错调试',
        prompt: '修复代码，让 `x = 10` 时打印 `"等于十"`。',
        starterCode: `x = 10
if x = 10:
print("等于十")`,
        hint: '同时检查比较符与下一行缩进。',
        solutionCode: `x = 10
if x == 10:
    print("等于十")`,
        answer: '把 `=` 改成 `==`，并给 `print` 加 4 格缩进。',
        verifyCriteria: ['使用 `==` 且输出 `等于十`'],
      },
      {
        level: '动手编写',
        prompt: '已知 `age = 17`，用条件表达式生成 `ticket`（未满 18 岁为 `"半价"`，否则 `"全价"`）并打印。',
        solutionCode: `age = 17
ticket = "半价" if age < 18 else "全价"
print(ticket)`,
        answer: '`age < 18` 成立时取 `"半价"`，输出 `半价`。',
        verifyCriteria: ['使用 `a if cond else b` 写法', '输出 `半价`'],
      },
    ],
  },
  {
    id: 'elif',
    title: '多个条件与 elif',
    question: '满 50 元免运费，满 30 元收 2 元，其余收 5 元。60 元同时满足两条条件，按哪条算？',
    goal: '写对互斥阶梯分支，避免条件顺序倒置与多写独立 if，了解 match/case 的适用场景。',
    code: `total = 60
if total >= 50:
    fee = 0
elif total >= 30:
    fee = 2
else:
    fee = 5
print(fee)`,
    output: '0',
    mentalModel: [
      '`if / elif / else` 是一架**互斥阶梯**：从上往下逐条检查，命中第一条后立即执行并跳过其余分支，不会继续往下试。',
      '为什么顺序致命：当条件存在包含关系（如 `>= 50` 包含在 `>= 30` 内），必须把**更严格的条件放在前面**，否则宽松分支会提前截胡。',
    ],
    explanation: [
      '第 1 行设 `total = 60`。第 2 行先判断 `60 >= 50` 为 `True`，执行第 3 行 `fee = 0`。',
      '命中第 2 行后，第 4 行 `elif` 与第 6 行 `else` 全部跳过，哪怕 `60 >= 30` 也成立。',
      '若 `total` 为 `40`，第 2 行不成立，程序才检查第 4 行并给 `fee` 赋 `2`；`else` 仅负责兜底所有前面未命中的值。',
      'Python 3.10+ 还提供 `match / case`：按固定字面量或数据结构模式分派时（如状态码、命令名），`match / case` 比长串 `elif x == ...` 更直观；涉及区间大小比较（如 `>= 50`）仍优先用 `if / elif`。',
    ],
    trace: {
      columns: ['商品金额', '检查过程', '最终 fee'],
      rows: [
        ['60', '命中 >= 50（跳过后两支）', '0'],
        ['40', '跳过 >= 50 → 命中 >= 30', '2'],
        ['20', '前两支均假 → 进入 else', '5'],
      ],
    },
    syntaxNotes: [
      {
        label: 'elif 与多个 if',
        detail: '连续写两个独立 `if` 会各自检查一次，可能两条都执行或后者覆盖前者；互斥规则必须用 `elif`。',
      },
      {
        label: '顺序原则',
        detail: '区间条件按从严到宽排列（如 `>= 90` → `>= 80` → `>= 60`），或写明上下界。',
      },
      {
        label: 'match/case 选型',
        detail: 'Python 3.10+ 可按精确值或结构拆包分派，用 `case _:` 兜底；数值范围判断仍更适合 `elif`。',
      },
    ],
    variants: [
      {
        title: '线上工单响应分级',
        scenario: '按影响面把告警归类到 P0、P1 或常规队列。',
        code: `affected = 1200
if affected >= 1000:
    level = "P0"
elif affected >= 100:
    level = "P1"
else:
    level = "P2"
print(level)`,
        output: 'P0',
        explanation: [
          '第 2 行先拦截影响千人以上的严重告警，避免被 `>= 100` 提前归为 `P1`。',
          '第 6 行 `else` 收拢其余小范围问题，保证 `level` 一定有值。',
        ],
      },
      {
        title: '命令行动作分派（match/case）',
        scenario: 'Python 3.10+ 根据固定指令词选择操作，语义比一串等值比较更清晰。',
        code: `cmd = "start"
match cmd:
    case "start":
        print("启动服务")
    case "stop":
        print("停止服务")
    case _:
        print("未知指令")`,
        output: '启动服务',
        explanation: [
          '第 3 行匹配精确字符串 `"start"` 后直接结束整个 `match` 块，不会穿透到下一个 `case`。',
          '第 7 行 `case _:` 作用同 `else`，接收所有未列出的指令。',
        ],
        takeaway: '等值/结构匹配选 `match / case`，区间比较选 `if / elif`。',
      },
    ],
    commonErrors: [
      {
        title: '宽松条件写在严格条件前面',
        wrongCode: `total = 60
if total >= 30:
    fee = 2
elif total >= 50:
    fee = 0
print(fee)`,
        errorOrResult: '2',
        why: '不报错但算错钱。`60 >= 30` 率先成立，后面的 `>= 50` 成了永远执行不到的死分支。',
        fixCode: `total = 60
if total >= 50:
    fee = 0
elif total >= 30:
    fee = 2
print(fee)`,
        fixNote: '把更严格的 `>= 50` 移到前面。',
      },
      {
        title: '把互斥 elif 写成独立 if',
        wrongCode: `total = 60
if total >= 50:
    fee = 0
if total >= 30:
    fee = 2
print(fee)`,
        errorOrResult: '2',
        why: '两条 `if` 彼此独立，第 4 行仍会被执行，把刚才免掉的 `0` 覆盖成 `2`。',
        fixCode: `total = 60
if total >= 50:
    fee = 0
elif total >= 30:
    fee = 2
print(fee)`,
        fixNote: '把第二个 `if` 改为 `elif`，确保只走一支。',
      },
    ],
    checks: [
      {
        id: 'py-b-elif-1',
        kind: 'choice',
        prompt: '若 `score = 85`，下面代码最终打印什么？',
        code: `score = 85
if score >= 60:
    grade = "C"
elif score >= 80:
    grade = "B"
else:
    grade = "D"
print(grade)`,
        options: ['C', 'B', 'D', 'CB'],
        answer: 'C',
        explain: '条件顺序写反了，`85 >= 60` 先成立，直接赋值 `"C"` 并跳过后面的 `elif`。',
      },
      {
        id: 'py-b-elif-2',
        kind: 'predict',
        prompt: '写出 `n = 15` 时的准确输出：',
        code: `n = 15
if n % 3 == 0:
    print("三")
if n % 5 == 0:
    print("五")`,
        answer: '三\n五',
        explain: '这里是两个独立的 `if`，`15` 同时被 3 和 5 整除，两条都会执行。',
      },
    ],
    video: videoPart('python', 16, '多条件判断'),
    watchFor: '如需补充听讲，可对照视频看第二条条件在什么情况下才会被检查。',
    exercise: '把金额改成 `49` 再改成 `50`，配送费各是多少？',
    answer: '`49` 走第二条得 `2`；`50` 满足第一条得 `0`。',
    practices: [
      {
        level: '读码预测',
        prompt: '当 `code = 404` 时，下面的 `match` 语句输出什么？',
        starterCode: `code = 404
match code:
    case 200:
        print("成功")
    case 404:
        print("未找到")
    case _:
        print("其他")`,
        answer: '`未找到`。直接命中第二个 `case` 后退出。',
        verifyCriteria: ['知道 `match` 命中后不继续向下穿透'],
      },
      {
        level: '改错调试',
        prompt: '修复阶梯顺序，使 `age = 8` 输出 `"免票"`、`age = 15` 输出 `"半价"`。',
        starterCode: `age = 8
if age < 18:
    ticket = "半价"
elif age < 10:
    ticket = "免票"
else:
    ticket = "全价"
print(ticket)`,
        hint: '把范围更小的条件挪到第一条。',
        solutionCode: `age = 8
if age < 10:
    ticket = "免票"
elif age < 18:
    ticket = "半价"
else:
    ticket = "全价"
print(ticket)`,
        answer: '先判 `age < 10`，再判 `age < 18`。',
        verifyCriteria: ['`age = 8` 输出 `免票`', '`age = 15` 输出 `半价`'],
      },
      {
        level: '动手编写',
        prompt: '按分数 `score = 72` 输出等级：`>= 90` 为 `"A"`，`>= 75` 为 `"B"`，`>= 60` 为 `"C"`，其余 `"D"`。',
        solutionCode: `score = 72
if score >= 90:
    print("A")
elif score >= 75:
    print("B")
elif score >= 60:
    print("C")
else:
    print("D")`,
        answer: '从高到低依次判断，72 输出 `C`。',
        verifyCriteria: ['使用 `if/elif/else` 互斥阶梯', '按严格到宽松顺序排列'],
      },
    ],
  },
  {
    id: 'list',
    title: '列表、切片与原地修改',
    question: '一张小票有三笔金额。顾客换了第二件商品，怎么只改这一笔或截取其中几笔？',
    goal: '掌握下标与负下标、左闭右开切片、append/extend/insert 差异，并警惕共享别名改动。',
    code: `prices = [12, 8, 15]
print(prices[0])
prices[1] = 10
print(prices)`,
    output: '12\n[12, 10, 15]',
    mentalModel: [
      '列表是**有序且可变**的容器：元素按放入顺序编号，允许原地替换、追加、插入或删除，适合队列、账单行等会增删的数据。',
      '为什么容易误改别处：两个变量若直接 `b = a`，它们指向**同一个列表对象**。对 `b` 原地增删或改值时，`a` 也会跟着变；需要独立副本时显式写 `a.copy()` 或 `a[:]`。',
    ],
    explanation: [
      '第 1 行用方括号建立含 3 项的列表，正下标从 `0` 开始（`0, 1, 2`），负下标从末尾倒数（`-1` 是 `15`）。',
      '第 2 行读取第一项 `12`。若访问越界的 `prices[3]` 会抛出 `IndexError`。',
      '第 3 行原地把第二项从 `8` 换成 `10`，第 4 行打印新列表。要截取连续一段用切片 `prices[1:3]`，遵守左闭右开，结果不含下标 `3`，且切片返回**新列表**。',
      '追加元素有三种常见方法：`append(x)` 把 `x` 整体塞到末尾；`extend(seq)` 把另一个序列逐项拆开并入末尾；`insert(i, x)` 在位置 `i` 前插入并顺移后续项。',
    ],
    trace: {
      columns: ['执行语句', '操作类型', 'prices 当前值'],
      rows: [
        ['prices = [12, 8, 15]', '创建列表', '[12, 8, 15]'],
        ['prices[0]', '读取首项（值 12）', '[12, 8, 15]'],
        ['prices[1] = 10', '原地替换下标 1', '[12, 10, 15]'],
        ['prices[1:3]', '切片得新列表 [10, 15]', '[12, 10, 15]'],
      ],
    },
    syntaxNotes: [
      {
        label: '负下标与切片',
        detail: '`a[-1]` 取最后一项；`a[1:4]` 取下标 1、2、3（不含 4）。切片越界不会报错，只会截到尽头。',
      },
      {
        label: 'append vs extend',
        detail: '`a.append([4, 5])` 会多出一个嵌套列表；`a.extend([4, 5])` 会平铺追加两项。',
      },
      {
        label: 'insert 的代价',
        detail: '`a.insert(0, x)` 需把后面所有元素整体右移，数据大时远慢于末尾 `append`。',
      },
      {
        label: '别名副作用',
        detail: '`b = a` 只复制了标签，改 `b` 会改到 `a`；独立修改请用 `b = a.copy()`。',
      },
    ],
    variants: [
      {
        title: '日志窗口截取与最新一条',
        scenario: '从 5 条服务日志里取第 2 到第 4 条（下标 1~3），再查看最后一条。',
        code: `logs = ["启动", "连库", "迁移", "就绪", "请求"]
print(logs[1:4])
print(logs[-1])`,
        output: "['连库', '迁移', '就绪']\n请求",
        explanation: [
          '第 2 行切片 `1:4` 遵守左闭右开，取到下标 1、2、3，原列表 `logs` 保持不变。',
          '第 3 行 `logs[-1]` 直接定位末项，无需先写 `len(logs) - 1`。',
        ],
      },
      {
        title: '任务队列：append、extend 与 insert',
        scenario: '对比单个任务追加、批量并入与头部插队的结果差异。',
        code: `tasks = ["写文档"]
tasks.append("写测试")
tasks.extend(["联调", "上线"])
tasks.insert(0, "需求评审")
print(tasks)`,
        output: "['需求评审', '写文档', '写测试', '联调', '上线']",
        explanation: [
          '第 2 行 `append` 追加单个字符串，第 3 行 `extend` 展开两项逐个加入，第 4 行 `insert(0, ...)` 把评审插到最前面。',
          '三者都是**原地修改**并返回 `None`，不要写成 `tasks = tasks.append(...)`。',
        ],
        takeaway: '批量拼接优先 `extend`，且切勿用返回值覆盖原列表。',
      },
    ],
    commonErrors: [
      {
        title: '下标越界访问',
        wrongCode: `prices = [12, 8, 15]
print(prices[3])`,
        errorOrResult: 'IndexError: list index out of range',
        why: '长度为 3 的列表合法下标只有 `0`、`1`、`2`，`3` 已经超出末尾。',
        fixCode: `prices = [12, 8, 15]
print(prices[-1])`,
        fixNote: '末项用 `prices[-1]` 或 `prices[len(prices) - 1]`。',
      },
      {
        title: '以为 b = a 创建了独立副本',
        wrongCode: `a = [1, 2]
b = a
b.append(3)
print(a)`,
        errorOrResult: '[1, 2, 3]',
        why: '`b = a` 让两个名字贴在同一个列表上，对 `b` 调用 `append` 直接改写了原列表。',
        fixCode: `a = [1, 2]
b = a.copy()
b.append(3)
print(a, b)`,
        fixNote: '想独立修改就先 `.copy()` 或 `a[:]`（嵌套列表后续需用深拷贝）。',
      },
    ],
    checks: [
      {
        id: 'py-b-list-1',
        kind: 'choice',
        prompt: '下面代码打印的结果是？',
        code: `nums = [1, 2]
nums.append([3, 4])
print(len(nums))`,
        options: ['3', '4', '2', '报错'],
        answer: '3',
        explain: '`append` 把 `[3, 4]` 作为一个整体元素塞进末尾，列表变成 `[1, 2, [3, 4]]`，长度是 3。',
      },
      {
        id: 'py-b-list-2',
        kind: 'predict',
        prompt: '写出切片结果：',
        code: `letters = ["a", "b", "c", "d", "e"]
print(letters[1:4])`,
        answer: "['b', 'c', 'd']",
        explain: '切片左闭右开，从下标 1 取到下标 3（不含 4）。',
      },
    ],
    video: videoPart('python', 18, '列表与购物清单'),
    watchFor: '如需补充听讲，可对照视频看下标从 0 编号与原地替换元素的方式。',
    exercise: '把 `prices = [12, 8, 15]` 改成用 `extend` 追加 `[6, 9]`，并打印 `prices[1:4]`。',
    answer: '列表变为 `[12, 8, 15, 6, 9]`，`prices[1:4]` 输出 `[8, 15, 6]`。',
    practices: [
      {
        level: '读码预测',
        prompt: '预测最后打印的列表内容。',
        starterCode: `a = [10, 20, 30]
b = a
b[0] = 99
print(a, a[-1])`,
        answer: '`[99, 20, 30] 30`。`b` 与 `a` 指向同一列表。',
        verifyCriteria: ['正确预判 `a[0]` 变成 `99`'],
      },
      {
        level: '改错调试',
        prompt: '下面代码想得到 `[1, 2, 3, 4]`，但结果变成了 `None`，请修正。',
        starterCode: `nums = [1, 2]
nums = nums.extend([3, 4])
print(nums)`,
        hint: '`extend` 原地修改原列表，不返回新列表。',
        solutionCode: `nums = [1, 2]
nums.extend([3, 4])
print(nums)`,
        answer: '直接调用 `nums.extend([3, 4])`，不要赋值给 `nums`。',
        verifyCriteria: ['输出 `[1, 2, 3, 4]`'],
      },
      {
        level: '动手编写',
        prompt: '给定 `q = ["a", "b", "c", "d"]`，在不改动 `q` 的前提下生成一份包含前 3 项的独立副本并追加 `"z"`，最后分别打印两者。',
        solutionCode: `q = ["a", "b", "c", "d"]
sub = q[:3]
sub.append("z")
print(q)
print(sub)`,
        answer: '切片 `q[:3]` 创建了新列表，追加 `"z"` 不会影响 `q`。',
        verifyCriteria: ['`q` 仍为 `[\'a\', \'b\', \'c\', \'d\']`', '`sub` 为 `[\'a\', \'b\', \'c\', \'z\']`'],
      },
    ],
  },
  {
    id: 'tuple',
    title: '元组与拆包',
    question: '想把商品名和单价记成一条固定格式的记录，读出来时又能分别使用，怎么写？',
    goal: '掌握元组不可变语义、位置拆包、单元素逗号规则，以及 list 与 tuple 的选用边界。',
    code: `item = ("茶", 12)
print(item[0])
name, price = item
print(name, price * 2)`,
    output: '茶\n茶 24',
    mentalModel: [
      '选 `list` 还是 `tuple`：元素个数会增删、含义相同（如一列价格）时用 `list`；位置代表固定字段、记录本身不应被误改（如坐标 `(lat, lon)`、`(品名, 单价)`）时用 `tuple`。',
      '元组冻结的是**容器里每个槽位指向的对象引用**：槽位本身不能换成别的对象，但如果某个槽位装的是可变列表，那个列表内部依然可以被修改。',
    ],
    explanation: [
      '第 1 行用圆括号创建含两项的元组，顺序固定、同样从下标 `0` 开始读取。第 2 行打印首项 `"茶"`。',
      '第 3 行执行拆包：按位置把两项分别绑给 `name` 和 `price`。两侧个数必须一致，否则会报 `ValueError`。',
      '第 4 行直接使用拆出的 `name` 与 `price`，不必反复写 `item[0]`、`item[1]`，可读性更高。',
      '单元素元组必须补末尾逗号，例如 `("茶",)`；不加逗号的 `("茶")` 只是普通字符串。修改元组价格时不能写 `item[1] = 15`，须创建新元组再重新绑定 `item`。',
    ],
    trace: {
      columns: ['语句', '结果 / 绑定', 'item 状态'],
      rows: [
        ['item = ("茶", 12)', '建立 2 元组', "('茶', 12)"],
        ['name, price = item', 'name="茶", price=12', "('茶', 12)"],
        ['item = ("茶", 15)', '重绑到新元组', "('茶', 15)"],
      ],
    },
    syntaxNotes: [
      {
        label: '单元素逗号',
        detail: '`("茶",)` 的类型是 `tuple`；`("茶")` 里的括号只起分组作用，类型仍是 `str`。',
      },
      {
        label: '位置拆包',
        detail: '函数返回多值、交换变量 `a, b = b, a` 都依赖元组打包与拆包，无需临时变量。',
      },
      {
        label: '嵌套可变对象',
        detail: '若 `t = ("标签", [1, 2])`，`t[1].append(3)` 会成功——元组不阻止内部可变对象自改。',
      },
    ],
    variants: [
      {
        title: '服务地址与端口拆包',
        scenario: '把固定的 `(host, port)` 配置记录解构出来，直接传给拼接逻辑。',
        code: `endpoint = ("127.0.0.1", 8080)
host, port = endpoint
print(f"http://{host}:{port}")`,
        output: 'http://127.0.0.1:8080',
        explanation: [
          '第 1 行用元组表达“固定两字段的服务端点”，向读者表明这两项不应被 `append`。',
          '第 2 行一次拆出 `host` 与 `port`，第 3 行直接用字段名排版 URL。',
        ],
      },
      {
        title: '单元素元组与嵌套列表陷阱',
        scenario: '验证加逗号与否的类型差异，以及元组内列表被原地改动的现象。',
        code: `not_tuple = ("WARN")
one_tuple = ("WARN",)
record = ("标签", [1, 2])
record[1].append(3)
print(type(not_tuple).__name__, type(one_tuple).__name__)
print(record)`,
        output: "str tuple\n('标签', [1, 2, 3])",
        explanation: [
          '前两行说明**决定元组的是逗号**而非圆括号；缺逗号会变成普通 `str`。',
          '第 4 行没有替换 `record[1]` 这个槽位，而是修改槽位指向的列表，因此不会报 `TypeError`。',
        ],
        takeaway: '需要真正不可改的嵌套记录时，内层也要换成元组。',
      },
    ],
    commonErrors: [
      {
        title: '直接修改元组某一项',
        wrongCode: `item = ("茶", 12)
item[1] = 15`,
        errorOrResult: "TypeError: 'tuple' object does not support item assignment",
        why: '元组的槽位一旦创建就不能重新赋值，防止固定记录被意外改动。',
        fixCode: `item = ("茶", 12)
item = (item[0], 15)
print(item)`,
        fixNote: '构造新元组并重新绑定变量名 `item`。',
      },
      {
        title: '拆包变量个数不匹配',
        wrongCode: `record = ("茶", 12, "大杯")
name, price = record`,
        errorOrResult: 'ValueError: too many values to unpack (expected 2)',
        why: '右侧有 3 项，左侧只有 2 个接收变量，Python 不知道该丢掉哪一项。',
        fixCode: `record = ("茶", 12, "大杯")
name, price, _ = record
print(name, price)`,
        fixNote: '补齐接收变量；不需要的占位字段约定用 `_` 接住。',
      },
    ],
    checks: [
      {
        id: 'py-b-tuple-1',
        kind: 'choice',
        prompt: '`type(("ok"))` 的结果是什么？',
        options: ["<class 'str'>", "<class 'tuple'>", "<class 'list'>", '报错'],
        answer: "<class 'str'>",
        explain: '缺少末尾逗号时圆括号只用于分组，`("ok")` 等价于普通字符串 `"ok"`。',
      },
      {
        id: 'py-b-tuple-2',
        kind: 'predict',
        prompt: '写出下面代码的准确输出：',
        code: `t = ("配置", [10])
t[1].append(20)
print(t)`,
        answer: "('配置', [10, 20])",
        explain: '元组禁止改槽位本身，但不禁止原地修改槽位里的列表对象。',
      },
    ],
    video: videoPart('pythonDetail', 68, '元组的定义和操作'),
    watchFor: '如需补充听讲，可对照视频比较列表与元组在下标改写上的差异。',
    exercise: '把第一行换成 `item = ("牛奶", 8)`，其余不动，预测两行输出。',
    answer: '先输出 `牛奶`，再输出 `牛奶 16`。拆包只看位置，不关心内容文字。',
    practices: [
      {
        level: '读码预测',
        prompt: '预测交换后的输出。',
        starterCode: `a, b = 3, 7
a, b = b, a
print(a, b)`,
        answer: '`7 3`。右侧先打包成 `(7, 3)`，再按位置拆给 `a`、`b`。',
        verifyCriteria: ['理解右侧整体先求值打包'],
      },
      {
        level: '改错调试',
        prompt: '想创建只含一个端口号的元组 `ports`，却输出了 `8080`。修复它。',
        starterCode: `ports = (8080)
print(type(ports).__name__)`,
        hint: '元组的关键记号是逗号。',
        solutionCode: `ports = (8080,)
print(type(ports).__name__)`,
        answer: '写成 `(8080,)`，输出 `tuple`。',
        verifyCriteria: ['输出 `tuple`'],
      },
      {
        level: '动手编写',
        prompt: '把 `row = ("订单1", 2, 15)` 拆包为 `order_id, qty, unit_price`，打印 `订单1 30`。',
        solutionCode: `row = ("订单1", 2, 15)
order_id, qty, unit_price = row
print(order_id, qty * unit_price)`,
        answer: '按顺序拆出三个字段后相乘输出。',
        verifyCriteria: ['使用拆包而非下标访问', '输出 `订单1 30`'],
      },
    ],
  },
  {
    id: 'for',
    title: 'for 循环与累加',
    question: '小票可能有三笔，也可能有三十笔。怎样只写一次加法，就能把每一笔都算进去？',
    goal: '掌握直接迭代元素的写法、累加/计数/求最值模板，并注意循环变量会泄漏到循环外。',
    code: `prices = [12, 8, 15]
total = 0
for price in prices:
    total = total + price
print(total)`,
    output: '35',
    mentalModel: [
      'Python 的 `for` **直接按顺序取出元素值**，而不是逼你先数下标再 `items[i]`。只有确实需要修改原列表位置或显示编号时，才引入索引。',
      '累加模式的三件事：循环**外**初始化（`total = 0`），循环**内**每轮更新，循环**外**汇总打印。初始化写错位置是最常见漏洞。',
    ],
    explanation: [
      '第 1 行准备列表，第 2 行在循环外把 `total` 归零。若把 `total = 0` 缩进进循环，每轮都会清空上次的结果。',
      '第 3 行 `for price in prices:` 依次从 `prices` 取出一个元素，贴上临时名字 `price`。',
      '第 4 行读取上一轮的 `total` 加上当前 `price` 再存回 `total`；没有下一项时自动退出。',
      '第 5 行回到最左侧，所以只打印一次最终合计 `35`。注意 Python 的 `for` **不创建独立作用域**：循环结束后 `price` 仍等于最后一项 `15`；若 `prices` 是空列表，循环体一次没执行，之后读取 `price` 反而会报 `NameError`。',
    ],
    trace: {
      columns: ['本轮 price', '旧 total + price', '新的 total'],
      rows: [
        ['12', '0 + 12', '12'],
        ['8', '12 + 8', '20'],
        ['15', '20 + 15', '35'],
      ],
    },
    syntaxNotes: [
      {
        label: '直接遍历优先',
        detail: '读数据优先 `for x in items:`，比 `for i in range(len(items)):` 更短也更不易越界。',
      },
      {
        label: '计数与求最大值',
        detail: '计数初始化为 `0`；求非空序列最大值优先用首项 `best = nums[0]` 而非写死 `0`（防全负数出错）。',
      },
      {
        label: '循环变量泄漏',
        detail: '`for` 结束时变量保留末项值；避免在循环外继续依赖它，以防空输入引发 `NameError`。',
      },
    ],
    variants: [
      {
        title: '接口耗时最大值与慢请求计数',
        scenario: '一次遍历同时找出最高耗时并统计超过 200ms 的请求数。',
        code: `latencies = [85, 240, 120, 310, 95]
slow_count = 0
peak = latencies[0]
for ms in latencies:
    if ms > 200:
        slow_count += 1
    if ms > peak:
        peak = ms
print(slow_count, peak)`,
        output: '2 310',
        explanation: [
          '第 3 行用首项初始化 `peak`，即便数据全是负数也能得到真实最大值。',
          '第 4–8 行一次遍历维护两个汇总状态，避免重复扫描列表。',
        ],
      },
      {
        title: '循环结束后的变量残留',
        scenario: '观察非空列表遍历后 `price` 仍可访问的现象。',
        code: `prices = [12, 8, 15]
for price in prices:
    pass
print("末项仍留着:", price)`,
        output: '末项仍留着: 15',
        explanation: [
          'Python 只有函数、类等少数结构开辟新作用域，`for` 不会。',
          '若 `prices` 变成 `[]`，第 4 行会直接报 `NameError`。',
        ],
        takeaway: '需保留匹配项时，先在循环前设 `found = None`。',
      },
    ],
    commonErrors: [
      {
        title: '累加器放在循环内部初始化',
        wrongCode: `prices = [12, 8, 15]
for price in prices:
    total = 0
    total = total + price
print(total)`,
        errorOrResult: '15',
        why: '每轮开始都把 `total` 重置成 `0`，前面的金额全丢了，只留下最后一笔。',
        fixCode: `prices = [12, 8, 15]
total = 0
for price in prices:
    total = total + price
print(total)`,
        fixNote: '把 `total = 0` 移到 `for` 上方、与 `for` 左对齐。',
      },
      {
        title: '空列表后读取循环变量',
        wrongCode: `items = []
for item in items:
    pass
print(item)`,
        errorOrResult: "NameError: name 'item' is not defined. Did you mean: 'items'?",
        why: '空列表让循环体零次执行，`item` 从未绑定过任何对象。',
        fixCode: `items = []
last = None
for item in items:
    last = item
print(last)`,
        fixNote: '在循环外先给汇总变量一个明确默认值（如 `None`）。',
      },
    ],
    checks: [
      {
        id: 'py-b-for-1',
        kind: 'choice',
        prompt: '下面代码打印什么？',
        code: `nums = [4, 7, 2]
count = 0
for n in nums:
    if n >= 4:
        count += 1
print(count)`,
        options: ['2', '3', '11', '7'],
        answer: '2',
        explain: '只有 `4` 和 `7` 满足 `n >= 4`，计数变量各加 1 后得到 `2`。',
      },
      {
        id: 'py-b-for-2',
        kind: 'predict',
        prompt: '写出下面代码的准确输出：',
        code: `total = 0
for x in [2, 5]:
    total += x
    print(total)`,
        answer: '2\n7',
        explain: '`print(total)` 缩进在循环内，每轮累加后都会立即打印一次。',
      },
    ],
    video: videoPart('python', 20, 'for 循环'),
    watchFor: '如需补充听讲，可对照视频分辨哪个变量每轮更新、哪个变量保留累计结果。',
    exercise: '把第 5 行 `print(total)` 缩进 4 格进循环内，屏幕会输出哪三行？',
    answer: '依次输出 `12`、`20`、`35`，展示每轮累加过程。',
    practices: [
      {
        level: '读码预测',
        prompt: '判断下面求最大值代码在负数列表上的输出结果。',
        starterCode: `nums = [-8, -3, -10]
best = 0
for n in nums:
    if n > best:
        best = n
print(best)`,
        answer: '`0`（错误结果！列表中根本没有 `0`）。初值应改为 `nums[0]`。',
        verifyCriteria: ['指出写死 `0` 导致全负数时结果错误'],
      },
      {
        level: '改错调试',
        prompt: '修复下方代码，让 `scores = [70, 85, 90]` 输出总分 `245`。',
        starterCode: `scores = [70, 85, 90]
for s in scores:
    total = 0
    total += s
print(total)`,
        hint: '把清零语句挪到循环外面。',
        solutionCode: `scores = [70, 85, 90]
total = 0
for s in scores:
    total += s
print(total)`,
        answer: '在 `for` 之前初始化 `total = 0`，输出 `245`。',
        verifyCriteria: ['输出 `245`'],
      },
      {
        level: '动手编写',
        prompt: '遍历 `nums = [3, 12, 7, 15, 2]`，统计大于 `10` 的元素个数并打印。',
        solutionCode: `nums = [3, 12, 7, 15, 2]
count = 0
for n in nums:
    if n > 10:
        count += 1
print(count)`,
        answer: '大于 10 的有 `12` 和 `15`，输出 `2`。',
        verifyCriteria: ['直接遍历元素', '输出 `2`'],
      },
    ],
  },
  {
    id: 'loops-control',
    title: 'range、enumerate 与循环控制',
    question: '既想拿序号又想跳过空行、遇到终止标记立刻停下，怎样把循环控制写得清楚不绕？',
    goal: '掌握 range、enumerate、break 与 continue，避开 for...else 的常见误读。',
    code: `steps = ["检查", "", "打包", "停止", "发货"]
for idx, step in enumerate(steps, start=1):
    if step == "":
        continue
    if step == "停止":
        break
    print(idx, step)`,
    output: '1 检查\n3 打包',
    mentalModel: [
      '`continue` 只跳过**本轮剩余语句**并进入下一轮；`break` 直接终结**整个当前循环**（嵌套循环时只跳出最内层）。',
      '为什么尽量少写 `for...else`：它的 `else` 实际含义是“**循环没有被 break 打断**”，而不是“循环一次没执行”。放在函数里查找目标时，改用命中后立刻 `return` 更直观，别人一眼能看懂。',
    ],
    explanation: [
      '第 1 行定义带空字符串与终止标记的步骤列表。第 2 行 `enumerate(steps, start=1)` 同步产出人类习惯的编号 `idx`（从 1 开始）和元素 `step`。',
      '第 3–4 行遇到 `""` 时执行 `continue`，跳过后面的判断与打印，直接去取第 3 项，因此序号 `2` 被跳过但没有停下。',
      '第 5–6 行遇到 `"停止"` 时执行 `break`，整轮循环立刻结束，`"发货"` 不会被处理。',
      '第 7 行只对既非空、也未触发终止的步骤执行，最终打印 `1 检查` 与 `3 打包`。需要生成等差整数序列时用 `range(start, stop, step)`，同样左闭右开。',
    ],
    trace: {
      columns: ['idx 与 step', '命中的控制语句', '打印输出'],
      rows: [
        ['1, "检查"', '无，正常执行末行', '1 检查'],
        ['2, ""', 'continue（跳过本轮）', '（无）'],
        ['3, "打包"', '无，正常执行末行', '3 打包'],
        ['4, "停止"', 'break（终止整个循环）', '（循环结束）'],
      ],
    },
    syntaxNotes: [
      {
        label: 'range(start, stop, step)',
        detail: '`range(1, 5)` 产出 `1, 2, 3, 4`（不含 `stop`）；负步长 `range(3, 0, -1)` 产出 `3, 2, 1`。',
      },
      {
        label: 'enumerate 优于 range(len)',
        detail: '既要序号又要值时，用 `enumerate(items, start=1)` 替代 `range(len(items))`，减少下标出错。',
      },
      {
        label: 'for...else 替代方案',
        detail: '`for...else` 仅在未执行 `break` 时进入 `else`（空列表也会进）。查找函数优先用早 `return` 取代它。',
      },
    ],
    variants: [
      {
        title: 'range 生成批量编号与倒计时',
        scenario: '生成偶数批号并做一次 3 到 1 的倒数提示。',
        code: `print(list(range(2, 10, 2)))
print(list(range(3, 0, -1)))`,
        output: '[2, 4, 6, 8]\n[3, 2, 1]',
        explanation: [
          '第 1 行步长为 `2`，从 `2` 递增到小于 `10` 的最大值 `8`。',
          '第 2 行步长为 `-1`，`start` 须大于 `stop`，停在 `1`（不含 `0`）。',
        ],
      },
      {
        title: '用早 return 取代 for...else 查找',
        scenario: '从日志列表中找第一条含 `ERROR` 的记录，没找到则返回默认提示。',
        code: `def find_error(lines):
    for line in lines:
        if "ERROR" in line:
            return line
    return "无错误"

print(find_error(["INFO ok", "ERROR db", "INFO end"]))
print(find_error(["INFO ok"]))`,
        output: 'ERROR db\n无错误',
        explanation: [
          '第 4 行命中后立即 `return`，既省了 `break` 也省了标记变量 `found`。',
          '只有全部遍历完仍未命中，才会走到第 5 行兜底，阅读门槛远低于 `for...else`。',
        ],
        takeaway: '查找逻辑尽量封装成短函数，用早 `return` 代替 `for...else`。',
      },
    ],
    commonErrors: [
      {
        title: 'range 上界少算一位',
        wrongCode: `for n in range(1, 5):
    print(n, end=" ")`,
        errorOrResult: '1 2 3 4 ',
        why: '`range(start, stop)` 是左闭右开，不包含 `stop` 本身的 `5`。',
        fixCode: `for n in range(1, 6):
    print(n, end=" ")`,
        fixNote: '想包含 `5`，把 `stop` 写成 `6`（即 `target + 1`）。',
      },
      {
        title: '误解 for...else 的触发时机',
        wrongCode: `for x in [1, 2, 3]:
    if x == 2:
        print("找到")
else:
    print("没找到")`,
        errorOrResult: '找到\n没找到',
        why: '因为漏写了 `break`，循环正常跑完，所以 `else` 依然执行，打印出矛盾结果。',
        fixCode: `for x in [1, 2, 3]:
    if x == 2:
        print("找到")
        break
else:
    print("没找到")`,
        fixNote: '若坚持用 `for...else`，命中分支必须配 `break`；更推荐抽成函数早 `return`。',
      },
    ],
    checks: [
      {
        id: 'py-b-loops-control-1',
        kind: 'choice',
        prompt: '`list(range(0, 7, 2))` 的结果是什么？',
        options: ['[0, 2, 4, 6]', '[0, 2, 4, 6, 8]', '[2, 4, 6]', '[0, 2, 4]'],
        answer: '[0, 2, 4, 6]',
        explain: '从 `0` 开始每次加 `2`，严格小于 `7` 的最后一个数是 `6`。',
      },
      {
        id: 'py-b-loops-control-2',
        kind: 'predict',
        prompt: '写出下面代码的准确输出：',
        code: `for i in range(4):
    if i == 1:
        continue
    if i == 3:
        break
    print(i)`,
        answer: '0\n2',
        explain: '`i = 1` 被 `continue` 跳过，`i = 3` 触发 `break` 结束循环，仅打印 `0` 和 `2`。',
      },
    ],
    video: videoPart('python', 20, 'for 循环'),
    watchFor: '如需补充听讲，可对照视频回顾 for 循环结构，本节 range、enumerate 与早 return 均以文字为准。',
    exercise: '把主例中的 `continue` 改成 `break`，预测最终输出。',
    answer: '只输出 `1 检查`。遇到第二个元素 `""` 时直接终止了整个循环。',
    practices: [
      {
        level: '读码预测',
        prompt: '预测下面 `for...else` 片段的输出。',
        starterCode: `for n in [2, 4, 6]:
    if n % 2 == 1:
        print("有奇数")
        break
else:
    print("全偶数")`,
        answer: '`全偶数`。没有任何奇数触发 `break`，循环正常结束进入 `else`。',
        verifyCriteria: ['分清 `else` 对应的是“未执行 `break`”'],
      },
      {
        level: '改错调试',
        prompt: '代码想跳过 `"#"` 并打印 `1:甲` 和 `3:乙`，但现在直接停在了 `"#"`，请修正。',
        starterCode: `rows = ["甲", "#", "乙"]
for i, r in enumerate(rows, start=1):
    if r == "#":
        break
    print(f"{i}:{r}")`,
        hint: '只是跳过这一行，而不是终止整个循环。',
        solutionCode: `rows = ["甲", "#", "乙"]
for i, r in enumerate(rows, start=1):
    if r == "#":
        continue
    print(f"{i}:{r}")`,
        answer: '把 `break` 换成 `continue`，输出 `1:甲` 与 `3:乙`。',
        verifyCriteria: ['将 `break` 替换为 `continue`', '不再遗漏 `"乙"`'],
      },
      {
        level: '动手编写',
        prompt: '写一个函数 `first_negative(nums)`：遇到第一个负数立即返回它，全是非负数则返回 `None`。用 `[3, -2, -5]` 测试。',
        solutionCode: `def first_negative(nums):
    for n in nums:
        if n < 0:
            return n
    return None

print(first_negative([3, -2, -5]))`,
        answer: '在循环里早 `return -2`，避免用 `for...else`。',
        verifyCriteria: ['使用早 `return`', '输出 `-2`'],
      },
    ],
  },
  {
    id: 'while',
    title: 'while 循环与停止条件',
    question: '三杯茶做好一杯就少一杯。怎么让程序在没有待做的茶时停下来？',
    goal: '掌握条件驱动循环、终止不变量、while True + break 哨兵模式，分清 for 与 while 的边界。',
    code: `left = 3
while left > 0:
    print(left)
    left = left - 1
print("完成")`,
    output: '3\n2\n1\n完成',
    mentalModel: [
      '`for` vs `while` 怎么选：**遍历已知集合或固定次数**一律选 `for`；**结束时机取决于运行时状态变化**（如重试到成功、读到退出指令、余额扣完）才选 `while`。',
      '每个 `while` 都要守住**终止不变量**：循环体里必须至少有一条语句让条件稳步逼近“假”，并且建议加上上限保护（如最大重试次数），避免外部异常导致死循环。',
    ],
    explanation: [
      '第 1 行设初始状态 `left = 3`。第 2 行每次进循环前先检查 `left > 0`；第一次为 `True`，进入循环体。',
      '第 3 行打印当前剩余数 `3`，第 4 行把 `left` 减 `1`，这是推动循环走向停止的关键变更。',
      '第 4 行后回到第 2 行重查条件，依次打印 `2`、`1`。当 `left` 变成 `0` 时 `0 > 0` 为假，跳出循环。',
      '第 5 行左对齐，收尾打印 `"完成"`。若初始 `left` 为 `0`，第 2 行首次就为假，循环体一次都不跑，但仍会打印 `"完成"`。',
    ],
    trace: {
      columns: ['轮次开始 left', '条件 left > 0', '本轮动作后 left'],
      rows: [
        ['3', 'True', '打印 3 → 2'],
        ['2', 'True', '打印 2 → 1'],
        ['1', 'True', '打印 1 → 0'],
        ['0', 'False（退出）', '打印 "完成"'],
      ],
    },
    syntaxNotes: [
      {
        label: '先检查后执行',
        detail: '条件在首轮之前就检查；一旦初始值为假，循环体执行 0 次。',
      },
      {
        label: 'while True + break',
        detail: '适合“必须先读一次输入再决定要不要停”的哨兵循环，避免在循环外重复写一次读取代码。',
      },
      {
        label: '用不等式守边界',
        detail: '停止条件优先写 `<`、`<=`、`>`、`>=`，少写 `!=`，防止步长跨过目标值酿成死循环。',
      },
    ],
    variants: [
      {
        title: '网络请求重试与上限保护',
        scenario: '最多重试 3 次，只要有一次成功就提前结束。',
        code: `results = [False, False, True]
attempt = 0
ok = False
while attempt < 3 and not ok:
    ok = results[attempt]
    attempt += 1
    print(f"第 {attempt} 次:", ok)`,
        output: '第 1 次: False\n第 2 次: False\n第 3 次: True',
        explanation: [
          '第 4 行同时约束重试上限 `attempt < 3` 与业务目标 `not ok`，即使永远失败也必定停止。',
          '第 6 行每轮递增 `attempt`，保证终止不变量始终成立。',
        ],
        takeaway: '涉及外部条件的 `while` 最好加一个硬上限计数器。',
      },
      {
        title: '哨兵值命令循环（while True + break）',
        scenario: '持续读取用户输入的指令，读到 `"quit"` 立刻退出。',
        input: 'status\nreload\nquit',
        code: `while True:
    cmd = input().strip()
    if cmd == "quit":
        print("已退出")
        break
    print("执行:", cmd)`,
        output: '执行: status\n执行: reload\n已退出',
        explanation: [
          '第 1 行先无条件进入，第 2 行只写一次 `input()` 读取，消除循环前预读的重复。',
          '第 3–5 行识别哨兵值 `"quit"` 后用 `break` 收口退出；交互运行时若改接键盘输入，行为完全一致。',
        ],
      },
    ],
    commonErrors: [
      {
        title: '步长跨过目标导致死循环',
        wrongCode: `count = 1
while count != 10:
    count += 2`,
        errorOrResult: '死循环（count 经 9 直接跳到 11，跳过 10，需 Ctrl+C 触发 KeyboardInterrupt 终止）',
        why: '奇数加 `2` 永远是奇数，永远不会恰好等于 `10`，条件始终为 `True`。',
        fixCode: `count = 1
while count < 10:
    count += 2
print(count)`,
        fixNote: '把 `!=` 改成不等式 `<`，即使越过目标也能可靠退出。',
      },
      {
        title: '忘记更新条件变量',
        wrongCode: `left = 3
while left > 0:
    print(left)`,
        errorOrResult: '死循环（无限打印 3，需 Ctrl+C 触发 KeyboardInterrupt 终止）',
        why: '循环体没有改变 `left`，条件 `3 > 0` 永远成立。',
        fixCode: `left = 3
while left > 0:
    print(left)
    left -= 1`,
        fixNote: '在循环体内确保更新 `left`，让它朝 `0` 收敛。',
      },
    ],
    checks: [
      {
        id: 'py-b-while-1',
        kind: 'choice',
        prompt: '把主例中的初始值改成 `left = 0`，最终输出是什么？',
        code: `left = 0
while left > 0:
    print(left)
    left = left - 1
print("完成")`,
        options: ['完成', '0\n完成', '什么都不输出', '死循环'],
        answer: '完成',
        explain: '首轮检查 `0 > 0` 就为假，跳过循环体，直接执行最后的 `print("完成")`。',
      },
      {
        id: 'py-b-while-2',
        kind: 'predict',
        prompt: '写出下面代码的准确输出：',
        code: `n = 1
while n < 10:
    n *= 2
print(n)`,
        answer: '16',
        explain: '`n` 依次变为 `2`、`4`、`8`、`16`；`16 < 10` 为假时退出循环并打印 `16`。',
      },
    ],
    video: videoPart('python', 21, 'while 循环'),
    watchFor: '如需补充听讲，可对照视频留意每次重新检查条件前是哪一行改写了状态。',
    exercise: '如果把主例 `left = 3`、`left = left - 1` 改成 `left = 5`、`left = left - 2`，会打印哪些数字？',
    answer: '依次打印 `5`、`3`、`1`，然后打印 `完成`（下一轮 `left` 为 `-1`，退出）。',
    practices: [
      {
        level: '读码预测',
        prompt: '判断下面循环共打印几次 `"Hi"`。',
        starterCode: `x = 10
while x > 10:
    print("Hi")
    x -= 1
print("done")`,
        answer: '0 次，只输出 `done`。初始条件 `10 > 10` 就为假。',
        verifyCriteria: ['知道 `while` 先检查后执行'],
      },
      {
        level: '改错调试',
        prompt: '下方代码会陷入死循环，请修改停止条件并让它在 `n >= 10` 时停止打印。',
        starterCode: `n = 1
while n != 10:
    n += 2
print(n)`,
        hint: '把精确不等 `!=` 改成范围比较。',
        solutionCode: `n = 1
while n < 10:
    n += 2
print(n)`,
        answer: '改为 `while n < 10:`，最终输出 `11`。',
        verifyCriteria: ['使用 `<` 替代 `!=`', '正常退出并输出 `11`'],
      },
      {
        level: '动手编写',
        prompt: '用 `while` 模拟存钱：余额 `balance = 0`，每天存 `15` 元，存够 `50` 元停下，打印最终余额和天数。',
        solutionCode: `balance = 0
days = 0
while balance < 50:
    balance += 15
    days += 1
print(balance, days)`,
        answer: '4 次后达到 `60` 元，输出 `60 4`。',
        verifyCriteria: ['用 `while balance < 50:` 控制停止', '输出 `60 4`'],
      },
    ],
  },
];

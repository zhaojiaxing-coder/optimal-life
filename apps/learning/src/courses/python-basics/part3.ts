import type { BasicLesson } from '../types';
import { videoPart } from '../videos';

export const pythonBasicsPart3: readonly BasicLesson[] = [
  {
    id: 'dict',
    title: '字典与按名字查找',
    question: '菜单经常换顺序。只知道商品名“茶”，怎样直接查出价格，查不到时又怎样安全给出默认值？',
    goal: '掌握键值对增改查、d[key] 与 d.get(key, default) 的取舍、三种遍历视图与频次统计写法。',
    code: `menu = {"茶": 12, "牛奶": 8}
print(menu["茶"])
menu["茶"] = 10
menu["咖啡"] = 15
print(menu.get("绿茶", 0))
for name, price in menu.items():
    print(f"{name}:{price}")`,
    output: '12\n0\n茶:10\n牛奶:8\n咖啡:15',
    mentalModel: [
      '列表按整数位置排队取值，字典按“键（名字）”直达对应的值。键在字典内部经过哈希计算，数据量增大后查找仍接近常数时间。',
      '`d[key]` 与 `d.get(key, default)` 的选择取决于语义：键按契约必须存在时用 `d[key]`，缺失就该立即报错暴露拼写问题；键本来就可能缺席时用 `.get()` 给出明确回退值。',
    ],
    explanation: [
      '第 1 行用花括号创建字典，冒号左边是键，右边是值。第 2 行用 `menu["茶"]` 按键查价，打印 `12`。',
      '第 3 行对已有键 `"茶"` 重新赋值，原地把价格改成 `10`；第 4 行对新键 `"咖啡"` 赋值，自动新增一条记录。字典里同一个键只能保留一份值。',
      '第 5 行改用 `menu.get("绿茶", 0)`。`"绿茶"` 不在菜单里，它不会崩溃，而是返回第二个参数 `0`；若省略第二个参数，默认返回 `None`。',
      '第 6–7 行调用 `.items()` 按插入顺序逐对取出 `(键, 值)`，解包给 `name` 和 `price`。只想要商品名用 `.keys()`，只汇总价格用 `.values()`。',
    ],
    trace: {
      columns: ['行号与操作', 'menu 当前状态', '终端输出'],
      rows: [
        ['第 1–2 行：建表并查“茶”', '{"茶": 12, "牛奶": 8}', '12'],
        ['第 3–4 行：改价与新增', '{"茶": 10, "牛奶": 8, "咖啡": 15}', '（无输出）'],
        ['第 5 行：.get("绿茶", 0)', '字典不变，未写入“绿茶”', '0'],
        ['第 6–7 行：遍历 .items()', '依次解包 3 组键值对', '茶:10 / 牛奶:8 / 咖啡:15'],
      ],
    },
    syntaxNotes: [
      {
        label: 'd[key] 与 .get()',
        detail: '必选配置项用 `d[key]`，缺键时直接抛出 `KeyError` 方便排错；可选字段或计数累加用 `d.get(key, 默认值)`。',
      },
      {
        label: '三大遍历视图',
        detail: '`.keys()` 只看键，`.values()` 只看值（如 `sum(menu.values())`），`.items()` 同时拿键和值。',
      },
      {
        label: '频次统计惯用法',
        detail: '`counts[k] = counts.get(k, 0) + 1` 把“首次记 1、再次加 1”合并成一行，无需提前写 `if/else`。',
      },
      {
        label: '键必须是可哈希对象',
        detail: '字符串、整数、只含不可变元素的元组都能作键；列表可变，放进键位会触发 `TypeError`。',
      },
    ],
    variants: [
      {
        title: '日志级别频次统计',
        scenario: '扫描一批运行日志等级，统计每种级别各出现多少次。',
        code: `levels = ["INFO", "WARN", "INFO", "ERROR", "INFO"]
counts = {}
for level in levels:
    counts[level] = counts.get(level, 0) + 1
print(counts)
print("ERROR:", counts.get("ERROR", 0))`,
        output: "{'INFO': 3, 'WARN': 1, 'ERROR': 1}\nERROR: 1",
        explanation: [
          '第 4 行先用 `.get(level, 0)` 取当前次数，未出现过的等级从 `0` 起算，加 1 后写回字典。',
          '第 6 行查结果时同样用 `.get()`，即使某批日志零报错也不会因缺键崩溃。',
        ],
        takeaway: '凡是“按类别计数或分组累加”，字典都是最直接的结构。',
      },
      {
        title: '仓储库存安全查询',
        scenario: '查看仓库现有品类数量，安全查询未录入商品并计算总件数。',
        code: `stock = {"键盘": 12, "鼠标": 25, "显示器": 4}
print("网线:", stock.get("网线", 0))
print("品类:", list(stock.keys()))
print("总件数:", sum(stock.values()))`,
        output: "网线: 0\n品类: ['键盘', '鼠标', '显示器']\n总件数: 41",
        explanation: [
          '第 2 行用 `.get("网线", 0)` 表示未登记库存视为 0，不会改动原字典。',
          '第 3–4 行分别用 `.keys()` 和 `.values()` 提取键与值，避免写多余的循环。',
        ],
        takeaway: '只需汇总数值时，`sum(d.values())` 比手动循环累加更简洁。',
      },
    ],
    commonErrors: [
      {
        title: '直接查不存在的键',
        wrongCode: `menu = {"茶": 12}
print(menu["乌龙茶"])`,
        errorOrResult: "KeyError: '乌龙茶'",
        why: '方括号语法要求键必须存在，找不到时会立刻抛出 `KeyError` 中断程序。',
        fixCode: `menu = {"茶": 12}
print(menu.get("乌龙茶", 0))`,
        fixNote: '若缺键是正常业务情形，改用 `.get(key, default)` 并写清默认含义。',
      },
      {
        title: '漏写 .items() 却拆解两个变量',
        wrongCode: `menu = {"茶": 12, "牛奶": 8}
for name, price in menu:
    print(name, price)`,
        errorOrResult: 'ValueError: not enough values to unpack (expected 2, got 1)',
        why: '直接遍历字典只会拿到键字符串 `"茶"`；单字字符串拆不出两个变量。若键恰好是两字词如 `"牛奶"`，还会静默拆成 `"牛"` 和 `"奶"`，比报错更危险。',
        fixCode: `menu = {"茶": 12, "牛奶": 8}
for name, price in menu.items():
    print(name, price)`,
        fixNote: '同时需要键和值时，务必显式写出 `.items()`。',
      },
    ],
    checks: [
      {
        id: 'py-b-dict-1',
        kind: 'choice',
        prompt: '下面代码执行后输出什么？',
        code: `scores = {"甲": 80, "乙": 90}
print(scores.get("丙", 0) + scores["甲"])`,
        options: ['80', '90', 'KeyError', 'None'],
        answer: '80',
        explain: '`"丙"` 不在字典里，`.get("丙", 0)` 返回 `0`；加上 `scores["甲"]` 的 `80` 得到 `80`。',
      },
      {
        id: 'py-b-dict-2',
        kind: 'predict',
        prompt: '写出下面代码的准确输出：',
        code: `tags = ["a", "b", "a", "c"]
stat = {}
for t in tags:
    stat[t] = stat.get(t, 0) + 1
print(stat["a"], len(stat))`,
        answer: '2 3',
        explain: '`"a"` 出现 2 次，不同键共有 `"a"`、`"b"`、`"c"` 3 个。',
      },
    ],
    video: videoPart('python', 19, '字典'),
    watchFor: '如需补充听讲，可对照视频看键值对的增删改写法。',
    exercise: '给主例 `menu` 再加一个 `print(sum(menu.values()))`，输出是多少？',
    answer: '输出 `33`。茶已改价为 `10`，加上牛奶 `8` 和新增咖啡 `15`，合计 `33`。',
    practices: [
      {
        level: '读码预测',
        prompt: '先推断下面代码是否会改变 `cfg` 的键数量，以及输出内容。',
        starterCode: `cfg = {"host": "localhost"}
port = cfg.get("port", 8080)
print(port, "port" in cfg)`,
        answer: '输出 `8080 False`。`.get()` 只读取并返回默认值，不会向字典里插入新键。',
      },
      {
        level: '改错调试',
        prompt: '下面统计函数会报 `KeyError`，请用最简改法修复。',
        starterCode: `words = ["go", "py", "go"]
counts = {}
for w in words:
    counts[w] = counts[w] + 1
print(counts)`,
        hint: '第一次遇到 `"go"` 时，`counts` 里还没有这个键。',
        solutionCode: `words = ["go", "py", "go"]
counts = {}
for w in words:
    counts[w] = counts.get(w, 0) + 1
print(counts)`,
        answer: '改为 `counts.get(w, 0) + 1`，输出 `{\'go\': 2, \'py\': 1}`。',
      },
      {
        level: '动手编写',
        prompt: '编写代码把 `sales = [("面包", 3), ("牛奶", 2), ("面包", 4)]` 合并为按商品累计销量的字典并打印。',
        solutionCode: `sales = [("面包", 3), ("牛奶", 2), ("面包", 4)]
totals = {}
for item, qty in sales:
    totals[item] = totals.get(item, 0) + qty
print(totals)`,
        answer: '输出 `{\'面包\': 7, \'牛奶\': 2}`。',
        verifyCriteria: ['同名商品数量正确累加', '未硬编码商品名', '使用 .get() 处理首次出现的键'],
      },
    ],
  },
  {
    id: 'set',
    title: '集合、去重与四类容器选型',
    question: '订单里重复出现了好几种商品。怎样只留不同品名、快速核对存在性，并在四种基础容器里一次选对？',
    goal: '掌握集合去重、O(1) 哈希查重与并交差运算，熟记 list/tuple/set/dict 四选一决策表。',
    code: `today = ["茶", "牛奶", "茶"]
kinds = set(today)
print(len(today), len(kinds))
print("茶" in kinds)
stocked = {"茶", "咖啡"}
print(sorted(kinds & stocked))
print(sorted(kinds - stocked))`,
    output: "3 2\nTrue\n['茶']\n['牛奶']",
    mentalModel: [
      '集合（`set`）内部靠哈希表存放元素，因此天生自动去重且不记录先后顺序。问 `"茶" in kinds` 时它直接算出哈希位置命中，平均耗时 `O(1)`；而在列表里做 `in` 要从头逐个比对，数据量越大越慢（`O(n)`）。',
      '四类容器没有谁更高级，选型只看三个问题：要不要保留顺序、会不会修改内容、是不是按名字查值或去重。',
    ],
    explanation: [
      '第 1–2 行把含重复项的列表转成集合，两个 `"茶"` 自动合并为一份。第 3 行对比两者长度：总杯数是 `3`，不同品类数是 `2`。',
      '第 4 行用 `in` 判断成员存在性，返回布尔值 `True`。若需要重复查重几万次，先转成 `set` 再查比在 `list` 里查快得多。',
      '第 5 行用花括号字面量定义另一个集合 `stocked`。第 6 行 `kinds & stocked` 求交集（两边都有），第 7 行 `kinds - stocked` 求差集（今天点单里有、库存里却没有）。',
      '注意第 6–7 行外层包了 `sorted(...)`：因为集合无序，直接打印集合时元素顺序可能随运行环境变化；展示或比对时先排序更稳定。',
    ],
    trace: {
      columns: ['容器类型', '有序 / 可变 / 去重', '首选场景与查询特征'],
      rows: [
        ['list 列表', '有序 / 可变 / 允许重复', '保留小票明细、按位置增删；x in lst 需逐项扫描 O(n)'],
        ['tuple 元组', '有序 / 不可变 / 允许重复', '固定记录如坐标或 (品名, 杯数)；可作字典键'],
        ['set 集合', '无序 / 可变 / 自动去重', '去重、并交差运算 (| & -)；x in s 哈希直达 O(1)'],
        ['dict 字典', '插入有序 / 可变 / 键唯一', '按名字查值、统计频次；key in d 同样为 O(1)'],
      ],
    },
    syntaxNotes: [
      {
        label: '并集 |、交集 &、差集 -',
        detail: '`a | b` 合并两边全部元素，`a & b` 取共同元素，`a - b` 取只在 `a` 中出现的元素。',
      },
      {
        label: '空集合必须写 set()',
        detail: '`{}` 创建的是空字典而不是空集合；要初始化空集合再逐个 `.add()`，必须写 `s = set()`。',
      },
      {
        label: '无序不可按位置取',
        detail: '集合不支持 `kinds[0]`，也没有“第一项”的概念；想按原顺序去重时可用 `list(dict.fromkeys(seq))`。',
      },
      {
        label: '元素须可哈希',
        detail: '集合元素和字典键规则相同，列表不能放进集合；需要固定组合时改放元组。',
      },
    ],
    variants: [
      {
        title: '活动名单跨期比对',
        scenario: '比对上周和本周的签到邮箱，找出新增用户与连续签到用户。',
        code: `last_week = {"a@x.com", "b@x.com", "c@x.com"}
this_week = {"b@x.com", "d@x.com"}
print("新增:", sorted(this_week - last_week))
print("连签:", sorted(last_week & this_week))
print("覆盖:", len(last_week | this_week))`,
        output: "新增: ['d@x.com']\n连签: ['b@x.com']\n覆盖: 4",
        explanation: [
          '差集 `this_week - last_week` 直接得到新来的用户，注意减法左右顺序有意义。',
          '并集去重后的长度 `4` 就是两周累计触达的独立人数。',
        ],
        takeaway: '凡是“名单比对、差额核销”，先转 `set` 用运算符比双层循环更不易出错。',
      },
      {
        title: '接口权限校验',
        scenario: '判断用户拥有的权限集合是否覆盖操作要求的全部权限，若缺项则列出。',
        code: `required = {"read", "export"}
user_perms = {"read", "comment"}
missing = required - user_perms
print("放行:", not missing)
print("缺失:", sorted(missing))`,
        output: "放行: False\n缺失: ['export']",
        explanation: [
          '空集合在布尔语境下为 `False`，所以 `not missing` 刚好表达“没有缺少任何权限”。',
          '出错时还能直接报出具体缺失项，比只返回 `False` 更好排查。',
        ],
        takeaway: '集合差集天然能同时回答“够不够”和“差哪些”。',
      },
    ],
    commonErrors: [
      {
        title: '误用 {} 初始化空集合',
        wrongCode: `seen = {}
seen.add("茶")`,
        errorOrResult: "AttributeError: 'dict' object has no attribute 'add'",
        why: '花括号空字面量 `{}` 被解释为字典，字典没有 `.add()` 方法。',
        fixCode: `seen = set()
seen.add("茶")
print(seen)`,
        fixNote: '初始化空集合一律写 `set()`，只有至少含一个元素时才能写 `{"茶"}`。',
      },
      {
        title: '尝试按位置索引集合',
        wrongCode: `kinds = {"茶", "牛奶"}
print(kinds[0])`,
        errorOrResult: "TypeError: 'set' object is not subscriptable",
        why: '集合没有固定顺序，自然不存在下标 0 对应的元素。',
        fixCode: `kinds = {"茶", "牛奶"}
print(sorted(kinds)[0])`,
        fixNote: '确实要取某一项且要求结果稳定时，先 `sorted(kinds)` 转成有序列表再取下标。',
      },
    ],
    checks: [
      {
        id: 'py-b-set-1',
        kind: 'choice',
        prompt: '下面代码输出什么？',
        code: `a = {1, 2, 3}
b = {2, 4}
print(sorted(a - b))`,
        options: ['[1, 3]', '[4]', '[2]', '[1, 2, 3, 4]'],
        answer: '[1, 3]',
        explain: '`a - b` 保留只在 `a` 中出现、不在 `b` 中出现的元素，即 `1` 和 `3`。',
      },
      {
        id: 'py-b-set-2',
        kind: 'predict',
        prompt: '写出下面代码的准确输出：',
        code: `raw = ["x", "y", "x", "z"]
s = set(raw)
print(len(s), len(s & {"y", "w"}))`,
        answer: '3 1',
        explain: '`s` 去重后有 3 个元素，与 `{"y", "w"}` 的交集只有 `"y"` 这 1 项。',
      },
    ],
    video: videoPart('pythonDetail', 73, '集合的定义和操作'),
    watchFor: '如需补充听讲，可对照视频看去重和交并差演示。',
    exercise: '把主例 `today` 改成 `["茶", "牛奶", "茶", "茶", "咖啡"]`，第 3、6、7 行分别打印什么？',
    answer: '第 3 行 `5 3`，第 6 行 `[\'咖啡\', \'茶\']`，第 7 行 `[\'牛奶\']`。',
    practices: [
      {
        level: '读码预测',
        prompt: '判断下面表达式的布尔结果，并说明为什么适合用集合。',
        starterCode: `allowed = {"pdf", "txt", "md"}
print("exe" in allowed, len(allowed | {"md", "csv"}))`,
        answer: '输出 `False 4`。`"exe"` 不在集合内；`"md"` 已存在，合并后共 4 种格式。',
      },
      {
        level: '改错调试',
        prompt: '下面去重代码报错，请修复并输出排序后的唯一标签。',
        starterCode: `seen = {}
for tag in ["py", "sql", "py"]:
    seen.add(tag)
print(sorted(seen))`,
        hint: '空花括号创建的是哪种类型？',
        solutionCode: `seen = set()
for tag in ["py", "sql", "py"]:
    seen.add(tag)
print(sorted(seen))`,
        answer: '把 `seen = {}` 改成 `seen = set()`，输出 `[\'py\', \'sql\']`。',
      },
      {
        level: '动手编写',
        prompt: '已知 `old_tags = ["news", "tech", "life"]` 和 `new_tags = ["tech", "ai", "life"]`，打印删除的标签与新增的标签（均排序）。',
        solutionCode: `old_tags = ["news", "tech", "life"]
new_tags = ["tech", "ai", "life"]
old_set, new_set = set(old_tags), set(new_tags)
print("删除:", sorted(old_set - new_set))
print("新增:", sorted(new_set - old_set))`,
        answer: '输出 `删除: [\'news\']` 与 `新增: [\'ai\']`。',
        verifyCriteria: ['转成集合后再做差集', '输出前用 sorted() 保证顺序稳定'],
      },
    ],
  },
  {
    id: 'function',
    title: '函数、参数与返回值',
    question: '每张小票都要算运费。怎样把规则只写一次，分清“交回结果”和“打印到屏幕”，并让调用方一眼看懂参数？',
    goal: '掌握 def、return 与 print 的区别、隐式返回 None、提前返回，以及文档字符串与类型注解入门。',
    code: `def shipping(total: int) -> int:
    """满 30 免运费，否则收 5 元。"""
    if total <= 0:
        return 0
    if total >= 30:
        return 0
    return 5

print(shipping(24))
print(24 + shipping(24))
print(shipping(35))`,
    output: '5\n29\n0',
    mentalModel: [
      '函数是一份可复用的契约：参数说明“需要喂什么”，`return` 说明“算完交回什么”。调用时才真正执行函数体，每次调用相互独立。',
      '`return` 和 `print` 不是一回事：`return` 把值交给外层代码继续计算或测试，`print` 只把文字写给屏幕上的肉眼看，不交回可用数据。',
    ],
    explanation: [
      '第 1 行用 `def` 定义函数 `shipping`。括号里的 `total: int` 与末尾 `-> int` 是类型注解，用来帮助阅读者和静态检查工具理解契约，Python 运行时不会自动拒绝传错的类型。',
      '第 2 行三引号是文档字符串（docstring），用一句话写清规则与边界。第 3–6 行采用“提前返回”：先处理 `<= 0` 和 `>= 30` 的特殊情况，立刻交回 `0` 并结束本次调用，避免嵌套多层 `else`。',
      '第 7 行是默认分支：前两个条件都没命中时返回 `5`。如果函数结尾没有任何 `return` 或只写裸 `return`，Python 会隐式返回 `None`。',
      '第 9–11 行演示复用价值：第 10 行能写 `24 + shipping(24)`，正是因为 `shipping(24)` 交回了整数 `5`；若函数内部只写了 `print(5)`，这里就会报错。',
    ],
    trace: {
      columns: ['调用表达式', '命中的分支', '返回值与打印'],
      rows: [
        ['shipping(24)', '跳过 3、5 行，命中第 7 行', '返回 5，打印 5'],
        ['24 + shipping(24)', '命中第 7 行返回 5', '外层相加得 29，打印 29'],
        ['shipping(35)', '命中第 5–6 行提前结束', '返回 0，打印 0'],
      ],
    },
    syntaxNotes: [
      {
        label: 'return 与 print 对比',
        detail: '需要把结果存变量、继续加减或写自动断言时用 `return`；只有在最终展示层才用 `print()`。',
      },
      {
        label: '隐式返回 None',
        detail: '函数一路执行到末尾还没遇到 `return`，返回值就是 `None`，拿它做四则运算会立刻报 `TypeError`。',
      },
      {
        label: '提前返回（Guard Clause）',
        detail: '先把空值、越界或特例挡在函数开头直接返回，主干逻辑就能贴在最外层缩进，读起来更平直。',
      },
      {
        label: '类型注解与文档字符串',
        detail: '写明参数和返回类型后，编辑器提示更准，配合一句话 docstring，隔几个月回来也能立刻看懂。',
      },
    ],
    variants: [
      {
        title: '阶梯会员折扣计算',
        scenario: '根据会员等级计算折后价，非会员或无效等级按原价处理。',
        code: `def apply_discount(price: float, level: str) -> float:
    """金卡 85 折，银卡 95 折，其余原价。"""
    if level == "gold":
        return round(price * 0.85, 2)
    if level == "silver":
        return round(price * 0.95, 2)
    return price

print(apply_discount(200, "gold"))
print(apply_discount(200, "guest"))`,
        output: '170.0\n200',
        explanation: [
          '每个分支命中后直接 `return`，不再需要维护临时变量 `discount` 再统一返回。',
          '兜底返回原价 `price`，保证任何未知等级都有确定输出。',
        ],
        takeaway: '短小的策略规则用提前返回表达，比长串 `if/elif/else` 更好修改。',
      },
      {
        title: '密码基础强度检查',
        scenario: '逐条检查长度与数字要求，任何一条不满足就立刻返回 False。',
        code: `def is_strong(pwd: str) -> bool:
    if len(pwd) < 8:
        return False
    if not any(ch.isdigit() for ch in pwd):
        return False
    return True

print(is_strong("abc12"))
print(is_strong("safePass9"))`,
        output: 'False\nTrue',
        explanation: [
          '先淘汰长度不足的密码，再检查是否至少包含一位数字，两关都过才返回 `True`。',
          '返回布尔值的函数通常用 `is_`、`has_` 开头，调用处像读句子一样清楚。',
        ],
        takeaway: '多重校验函数靠“失败先返回”消除金字塔式缩进。',
      },
    ],
    commonErrors: [
      {
        title: '用 print 代替 return 后再参与计算',
        wrongCode: `def fee(total):
    print(5 if total < 30 else 0)

print(24 + fee(24))`,
        errorOrResult: "TypeError: unsupported operand type(s) for +: 'int' and 'NoneType'",
        why: '`fee` 只是在屏幕打印了 `5`，函数本身没有 `return`，隐式返回 `None`；整数无法和 `None` 相加。',
        fixCode: `def fee(total):
    return 5 if total < 30 else 0

print(24 + fee(24))`,
        fixNote: '把函数里的 `print(...)` 改为 `return ...`，把打印留给外层调用方。',
      },
      {
        title: '循环里的 return 缩进过早',
        wrongCode: `def has_even(nums):
    for n in nums:
        if n % 2 == 0:
            return True
        return False

print(has_even([1, 4]))`,
        errorOrResult: 'False',
        why: '`return False` 被缩进在 `for` 循环内部，检查完第一个奇数 `1` 就提前结束，根本没看后面的 `4`。',
        fixCode: `def has_even(nums):
    for n in nums:
        if n % 2 == 0:
            return True
    return False

print(has_even([1, 4]))`,
        fixNote: '“全部没找到才返回 False”必须退到 `for` 循环外面。',
      },
    ],
    checks: [
      {
        id: 'py-b-function-1',
        kind: 'choice',
        prompt: '下面代码执行后打印什么？',
        code: `def show_double(x):
    print(x * 2)

res = show_double(3)
print(res)`,
        options: ['6\\nNone', '6\\n6', 'None\\n6', '报错 TypeError'],
        answer: '6\\nNone',
        explain: '函数体内打印一次 `6`，但缺少 `return`，所以 `res` 接到的是 `None`。（选项中 `\\n` 表示换行）',
      },
      {
        id: 'py-b-function-2',
        kind: 'predict',
        prompt: '写出下面代码的准确输出：',
        code: `def clamp(n: int) -> int:
    if n < 0:
        return 0
    if n > 10:
        return 10
    return n

print(clamp(-3), clamp(7), clamp(99))`,
        answer: '0 7 10',
        explain: '`-3` 命中下界提前返回 `0`，`7` 走默认返回 `7`，`99` 命中上界提前返回 `10`。',
      },
    ],
    video: videoPart('python', 23, '定义和调用函数'),
    watchFor: '如需补充听讲，可对照视频看参数传递与 return 返回流程。',
    exercise: '把主例第 9–11 行改为 `print(shipping(0), shipping(30))`，分别返回什么？',
    answer: '输出 `0 0`。`0` 命中 `total <= 0`，`30` 命中 `total >= 30`，两者都免运费。',
    practices: [
      {
        level: '读码预测',
        prompt: '判断下面函数调用 `pick(2)` 和 `pick(5)` 各输出什么。',
        starterCode: `def pick(x: int) -> str:
    if x >= 5:
        return "高"
    return "低"

print(pick(2), pick(5))`,
        answer: '输出 `低 高`。',
      },
      {
        level: '改错调试',
        prompt: '下面代码想判断列表中是否全为正数，但遇到 `[2, -1]` 却误判为 `True`，请修复缩进。',
        starterCode: `def all_positive(nums: list[int]) -> bool:
    for n in nums:
        if n <= 0:
            return False
        return True

print(all_positive([2, -1]))`,
        hint: '只有完整遍历完列表都没有非正数，才能下结论返回 `True`。',
        solutionCode: `def all_positive(nums: list[int]) -> bool:
    for n in nums:
        if n <= 0:
            return False
    return True

print(all_positive([2, -1]))`,
        answer: '将 `return True` 取消一层缩进移出循环，输出 `False`。',
      },
      {
        level: '动手编写',
        prompt: '写一个带类型注解与 docstring 的函数 `unit_price(total: float, count: int) -> float`，`count <= 0` 时返回 `0.0`，否则返回保留两位小数的单价。',
        solutionCode: `def unit_price(total: float, count: int) -> float:
    """计算单价，数量非正时返回 0.0。"""
    if count <= 0:
        return 0.0
    return round(total / count, 2)

print(unit_price(50, 4), unit_price(50, 0))`,
        answer: '输出 `12.5 0.0`。',
        verifyCriteria: ['包含参数和返回类型注解', '包含 docstring', '先处理 count <= 0 边界'],
      },
    ],
  },
  {
    id: 'scope',
    title: '作用域、默认参数与多值返回',
    question: '为什么函数里能读外面的变量，一改它却报错？默认参数写成 [] 又为什么会把两次调用的数据混在一起？',
    goal: '理解 LEGB 查找顺序、规避 UnboundLocalError 与可变默认参数陷阱，掌握元组解包多值返回。',
    code: `TAX_RATE = 0.1

def add_item(item, tags=None):
    if tags is None:
        tags = []
    tags.append(item)
    return tags, len(tags)

first, n1 = add_item("茶")
second, n2 = add_item("咖啡")
print(first, n1)
print(second, n2)
print(TAX_RATE)`,
    output: "['茶'] 1\n['咖啡'] 1\n0.1",
    mentalModel: [
      'Python 按 **LEGB** 顺序找名字：Local（当前函数局部）→ Enclosing（外层嵌套函数）→ Global（模块全局）→ Built-in（内置如 `len`）。',
      '默认参数只在 `def` 执行**那一次**被求值并存下来，不是每次调用重新生成。因此默认值只要放了可变对象（如 `[]`、`{}`），所有省略该参数的调用就会共用同一份容器。',
    ],
    explanation: [
      '第 1 行在模块顶层定义了常量 `TAX_RATE`，它属于 Global 全局作用域；函数内部可以只读它，不会污染全局状态。',
      '第 3–5 行是避开可变默认参数的标准写法：签名里写 `tags=None`，函数体内检测到 `is None` 时才新建空列表 `[]`。',
      '第 7 行 `return tags, len(tags)` 实际上把两个值打包成一个二元组返回。第 9–10 行用 `first, n1 = ...` 自动解包，一次拿回新列表和长度。',
      '第 11–12 行打印出各自独立的单元素列表，证明两次调用互不串单；若第 3 行误写成 `tags=[]`，第二次输出就会变成 `[\'茶\', \'咖啡\'] 2`。',
    ],
    trace: {
      columns: ['位置 / 调用', '所属作用域', '绑定结果'],
      rows: [
        ['第 1 行 TAX_RATE', 'Global 全局', '0.1（函数内只读可见）'],
        ['第 9 行 add_item("茶")', 'Local 局部新建列表', "first=['茶'], n1=1"],
        ['第 10 行 add_item("咖啡")', 'Local 再次新建列表', "second=['咖啡'], n2=1"],
      ],
    },
    syntaxNotes: [
      {
        label: 'LEGB 查找顺序',
        detail: '读变量由内向外找：局部 → 外层函数 → 全局 → 内置。不要把变量取名为 `list`、`sum`、`str`，否则会遮蔽内置函数。',
      },
      {
        label: '为何出现 UnboundLocalError',
        detail: '只要函数体内任何一行给某名字赋值（包括 `x += 1`），Python 就会把 `x` 编译成局部变量；赋值前先读它立刻报错。',
      },
      {
        label: '可变默认参数标准修法',
        detail: '参数默认值只用不可变值（`None`、数字、字符串、元组），列表或字典统一在函数体里 `if x is None: x = []` 新建。',
      },
      {
        label: '元组解包多值返回',
        detail: '返回值超过两项且语义易混时，也可考虑返回字典或数据类；两三项紧凑结果用元组解包最利落。',
      },
    ],
    variants: [
      {
        title: '订单账单多值汇总',
        scenario: '传入单价、数量和税率，一次返回小计、税额与应付总额，不依赖全局变量。',
        code: `def calc_bill(price: float, qty: int, rate: float = 0.06):
    subtotal = round(price * qty, 2)
    tax = round(subtotal * rate, 2)
    return subtotal, tax, round(subtotal + tax, 2)

sub, tax, due = calc_bill(50, 3)
print(f"小计={sub} 税={tax} 应付={due}")`,
        output: '小计=150 税=9.0 应付=159.0',
        explanation: [
          '税率 `rate` 用不可变浮点数作默认值，既省去每次传参又不会引发共享污染。',
          '外层用 `sub, tax, due` 接收三个返回值，含义直观，也方便后续单独取用税额。',
        ],
        takeaway: '把外部依赖尽量变成参数传入，通过 `return` 交回新值，函数就容易测试和复用。',
      },
      {
        title: '安全合并用户配置',
        scenario: '为新用户生成配置字典，允许传入额外项且不污染默认值。',
        code: `def make_profile(name: str, extra: dict[str, str] | None = None):
    profile = {"name": name, "role": "reader"}
    if extra is not None:
        profile.update(extra)
    return profile

u1 = make_profile("林")
u2 = make_profile("周", {"role": "editor"})
print(u1)
print(u2)`,
        output: "{'name': '林', 'role': 'reader'}\n{'name': '周', 'role': 'editor'}",
        explanation: [
          '每次调用都在第 2 行新建 `profile`，默认参数 `extra` 使用 `None` 占位。',
          '修改 `u2` 的角色不会波及 `u1`，避免多用户之间配置互串。',
        ],
        takeaway: '不仅列表不能做默认参数，字典和集合也一样。',
      },
    ],
    commonErrors: [
      {
        title: '在函数内直接累加全局变量',
        wrongCode: `count = 0
def bump():
    count += 1
bump()`,
        errorOrResult: "UnboundLocalError: cannot access local variable 'count' where it is not associated with a value",
        why: '`count += 1` 等价于读旧值再赋值。因为有赋值动作，Python 认定 `count` 是局部变量，导致读取时它尚未初始化。',
        fixCode: `def bump(count: int) -> int:
    return count + 1

count = bump(0)
print(count)`,
        fixNote: '优先改为传参并返回新值，避免靠 `global` 到处制造隐式修改。',
      },
      {
        title: '把可变列表写成默认参数',
        wrongCode: `def add(item, tags=[]):
    tags.append(item)
    return tags

print(add("茶"))
print(add("咖啡"))`,
        errorOrResult: "['茶']\n['茶', '咖啡']",
        why: '程序不报错，但两次调用共用了函数定义时创建的同一个 `[]`，第二次结果悄悄带着上一次的 `"茶"`。',
        fixCode: `def add(item, tags=None):
    if tags is None:
        tags = []
    tags.append(item)
    return tags

print(add("茶"))
print(add("咖啡"))`,
        fixNote: '一律改用 `tags=None`，并在函数内新建列表。',
      },
    ],
    checks: [
      {
        id: 'py-b-scope-1',
        kind: 'choice',
        prompt: '下面代码第二次调用 `print` 输出什么？',
        code: `def f(x, buf=[]):
    buf.append(x)
    return buf

f(1)
print(f(2))`,
        options: ['[1, 2]', '[2]', '报错 UnboundLocalError', '[1]'],
        answer: '[1, 2]',
        explain: '默认列表 `buf` 只在定义 `f` 时创建一次，两次调用都向同一列表追加。',
      },
      {
        id: 'py-b-scope-2',
        kind: 'predict',
        prompt: '写出下面代码的准确输出：',
        code: `rate = 10
def show():
    rate = 5
    print(rate, end=" ")

show()
print(rate)`,
        answer: '5 10',
        explain: '函数里的 `rate = 5` 创建了局部变量，只遮蔽了外层，不会改写全局 `rate`。',
      },
    ],
    video: videoPart('python', 24, '变量作用域与 LEGB'),
    watchFor: '如需补充听讲，可对照视频看函数内外变量的查找顺序。',
    exercise: '把主例第 9 行改为 `first, n1 = add_item("茶", ["热饮"])`，`first` 和 `n1` 分别是什么？',
    answer: '`first` 是 `[\'热饮\', \'茶\']`，`n1` 是 `2`。因为显式传入了列表，跳过了 `if tags is None`。',
    practices: [
      {
        level: '读码预测',
        prompt: '判断函数结束后外层 `x` 的值，以及两行打印的结果。',
        starterCode: `x = "外"
def test():
    x = "内"
    print(x)
test()
print(x)`,
        answer: '先输出 `内`，再输出 `外`。函数内赋值不会修改外层同名变量。',
      },
      {
        level: '改错调试',
        prompt: '下面代码有两个经典作用域/默认参数问题，请一并改造成纯函数写法。',
        starterCode: `total = 0
def add_log(msg, logs=[]):
    total += 1
    logs.append(msg)
    return logs

print(add_log("ok"))`,
        hint: '把 `total` 改为参数并返回 `(logs, total)`，把 `logs=[]` 改为 `logs=None`。',
        solutionCode: `def add_log(msg: str, total: int, logs: list[str] | None = None):
    if logs is None:
        logs = []
    logs.append(msg)
    return logs, total + 1

logs, total = add_log("ok", 0)
print(logs, total)`,
        answer: '输出 `[\'ok\'] 1`，无 `UnboundLocalError` 且不串数据。',
      },
      {
        level: '动手编写',
        prompt: '写函数 `stats(nums: list[int]) -> tuple[int, int, float]`，一次返回最小值、最大值与平均值（保留 1 位小数），并在外层解包打印。',
        solutionCode: `def stats(nums: list[int]) -> tuple[int, int, float]:
    return min(nums), max(nums), round(sum(nums) / len(nums), 1)

lo, hi, avg = stats([12, 18, 15])
print(lo, hi, avg)`,
        answer: '输出 `12 18 15.0`。',
        verifyCriteria: ['使用元组返回三项统计值', '调用处解包为三个变量'],
      },
    ],
  },
  {
    id: 'exceptions',
    title: '读懂报错与异常处理',
    question: '程序崩溃吐出一大段英文 Traceback，怎样三秒定位根因，又怎样拦住坏输入而不吞掉真正的 bug？',
    goal: '学会自下而上读 Traceback，掌握 try/except/else/finally、raise 主动报错，严禁裸 except。',
    code: `def parse_cups(text: str) -> int:
    cups = int(text)
    if cups <= 0:
        raise ValueError("杯数必须大于 0")
    return cups

for raw in ["2", "abc", "0"]:
    try:
        count = parse_cups(raw)
    except ValueError as err:
        print(f"跳过 {raw!r}: {err}")
    else:
        print(f"受理 {count} 杯")
    finally:
        print("---")`,
    output: "受理 2 杯\n---\n跳过 'abc': invalid literal for int() with base 10: 'abc'\n---\n跳过 '0': 杯数必须大于 0\n---",
    mentalModel: [
      '读 Traceback 的正确顺序是**自下而上**：先看最后一行确认异常类型和原因（如 `ValueError`），再往上看最靠近你自己文件与行号的那一帧，不必被顶层的库调用吓到。',
      '异常处理不是“让所有报错消失”，而是只接住你**预料得到且能妥善应对**的具体异常；对拼写错误、逻辑 bug 应放行让它第一时间暴露。',
    ],
    explanation: [
      '第 1–5 行把“解析与校验”收拢成函数：`"abc"` 在第 2 行由 `int()` 自动抛出 `ValueError`；`"0"` 虽然是合法整数，但违反业务规则，第 4 行用 `raise ValueError(...)` 主动报错。',
      '第 8–9 行把可能失败的调用放进 `try`，范围尽量最小。第 10–11 行只捕获 `ValueError`，并保留错误对象 `err` 打印真实原因。',
      '第 12–13 行的 `else` 只在 `try` **没有抛异常**时执行，适合放后续依赖成功结果的代码，避免把无关语句也塞进 `try` 误被捕获。',
      '第 14–15 行的 `finally` 无论成功还是失败都会运行，常用于记录收尾或释放资源。',
    ],
    trace: {
      columns: ['输入 raw', '经过的子句', '输出要点'],
      rows: [
        ['"2"', 'try → else → finally', '受理 2 杯 / ---'],
        ['"abc"', 'try(int报错) → except → finally', "跳过 'abc': invalid literal..."],
        ['"0"', 'try(raise报错) → except → finally', "跳过 '0': 杯数必须大于 0"],
      ],
    },
    syntaxNotes: [
      {
        label: '严禁裸 except:',
        detail: '`except:` 会把拼写错误 `NameError` 甚至手动按 Ctrl+C 的 `KeyboardInterrupt` 全部吞掉，导致程序悄无声息出错。',
      },
      {
        label: '先校验边界再 raise',
        detail: '发现非法参数时立即 `raise ValueError("具体原因")`，比返回一个 `-1` 或 `0` 假装正常更容易定位问题。',
      },
      {
        label: 'else 的价值',
        detail: '把“成功后才做”的操作放进 `else`，既能缩小 `try` 的覆盖面，也让人一眼分清哪一行才是真正的风险点。',
      },
      {
        label: '多个 except 分别处理',
        detail: '不同异常需要不同应对时可并列写 `except ValueError:` 和 `except ZeroDivisionError:`，也可合并为 `except (ValueError, TypeError):`。',
      },
    ],
    variants: [
      {
        title: '双异常分类处理均价计算',
        scenario: '同时防范非数字输入和人数为零，给出各自清晰的提示。',
        code: `def split_bill(amount_s: str, people_s: str) -> str:
    try:
        amount = float(amount_s)
        people = int(people_s)
        share = round(amount / people, 2)
    except ValueError:
        return "格式错误：请输入数字"
    except ZeroDivisionError:
        return "人数不能为 0"
    return f"人均 {share}"

print(split_bill("100", "4"))
print(split_bill("100", "0"))
print(split_bill("百元", "4"))`,
        output: '人均 25.0\n人数不能为 0\n格式错误：请输入数字',
        explanation: [
          '第 6 行和第 8 行分别捕获解析失败与除零错误，各自返回可操作的用户提示。',
          '没有写笼统的 `except Exception:`，代码意图清晰。',
        ],
        takeaway: '针对不同失败原因给不同恢复提示，是分类 `except` 的核心用途。',
      },
      {
        title: '批量清洗不中断整批任务',
        scenario: '从表单收集成绩，跳过脏数据并同时保留成功列表与失败记录。',
        code: `raw_scores = ["88", "缺考", "95", "105"]
ok, bad = [], []
for item in raw_scores:
    try:
        val = int(item)
        if not 0 <= val <= 100:
            raise ValueError("超出 0-100")
    except ValueError as err:
        bad.append((item, str(err)))
    else:
        ok.append(val)
print("有效:", ok)
print("异常条数:", len(bad))`,
        output: '有效: [88, 95]\n异常条数: 2',
        explanation: [
          '单条脏数据不会让整批导入中途崩溃；所有异常都被收进 `bad` 留待人工复核。',
          '越界数字 `"105"` 也被主动转为 `ValueError`，统一走同一个收集出口。',
        ],
        takeaway: '批处理里“单条容错 + 记录失败明细”，比整批崩溃或静默丢弃都更可靠。',
      },
    ],
    commonErrors: [
      {
        title: '用裸 except: 吞掉拼写错误',
        wrongCode: `def get_price(text):
    try:
        value = int(text)
        return valeu * 2
    except:
        return 0

print(get_price("10"))`,
        errorOrResult: '0',
        why: '第 4 行把 `value` 拼成了 `valeu`，本该报 `NameError`，却被裸 `except:` 静默吞掉并返回假值 `0`，排查极难。',
        fixCode: `def get_price(text: str) -> int:
    try:
        value = int(text)
    except ValueError:
        return 0
    return value * 2

print(get_price("10"))`,
        fixNote: '明确只捕获 `ValueError`，并把计算放进 `try` 之外，拼写错误立刻无处藏身。',
      },
      {
        title: '把非预期异常也放进 try 掩盖真因',
        wrongCode: `try:
    n = int("2")
    print(10 // (n - 2))
except ZeroDivisionError:
    print("解析失败")`,
        errorOrResult: '解析失败',
        why: '报错提示和实际原因不符：解析 `"2"` 其实成功了，真正出错的是后面的除零运算。',
        fixCode: `try:
    n = int("2")
except ValueError:
    print("解析失败")
else:
    if n == 2:
        print("分母为 0，跳过")
    else:
        print(10 // (n - 2))`,
        fixNote: '`try` 只包住会解析的那一行，后续逻辑放 `else` 并按实际原因处理。',
      },
    ],
    checks: [
      {
        id: 'py-b-exceptions-1',
        kind: 'choice',
        prompt: '`try` 块没有发生任何异常时，下面哪些子句会执行？',
        code: `try:
    x = int("5")
except ValueError:
    print("E")
else:
    print("O")
finally:
    print("F")`,
        options: ['else 和 finally', '只有 else', 'except 和 finally', '只有 finally'],
        answer: 'else 和 finally',
        explain: '无异常时跳过 `except`，进入 `else` 打印 `O`，最后无论成败都进 `finally` 打印 `F`。',
      },
      {
        id: 'py-b-exceptions-2',
        kind: 'predict',
        prompt: '写出下面代码的准确输出：',
        code: `out = []
for s in ["10", "0", "x"]:
    try:
        out.append(str(100 // int(s)))
    except ZeroDivisionError:
        out.append("Z")
    except ValueError:
        out.append("V")
print(" ".join(out))`,
        answer: '10 Z V',
        explain: '`"10"` 得 `10`；`"0"` 触发除零记 `Z`；`"x"` 转整数失败记 `V`，最后用空格拼成一行。',
      },
    ],
    video: videoPart('python', 33, '捕获和处理异常'),
    watchFor: '如需补充听讲，可对照视频看 try/except 捕获流程。',
    exercise: '若主例输入列表中多了一个 `"-2"`，走哪个分支，打印什么？',
    answer: '命中第 3–4 行主动抛出 `ValueError("杯数必须大于 0")`，随后被 `except` 捕获，打印 `跳过 \'-2\': 杯数必须大于 0` 和 `---`。',
    practices: [
      {
        level: '读码预测',
        prompt: '写出下面代码执行后的两行输出。',
        starterCode: `try:
    val = int("3.5")
except ValueError:
    print("格式不对")
finally:
    print("结束")`,
        answer: '先输出 `格式不对`（`int()` 不能直接转小数字符串），再输出 `结束`。',
      },
      {
        level: '改错调试',
        prompt: '去掉裸 `except:`，改为只捕获 `ValueError`，并把乘法移到 `else` 分支。',
        starterCode: `def parse_double(s):
    try:
        return int(s) * 2
    except:
        return None

print(parse_double("7"), parse_double("hi"))`,
        hint: '`try` 中只保留 `n = int(s)`。',
        solutionCode: `def parse_double(s: str) -> int | None:
    try:
        n = int(s)
    except ValueError:
        return None
    else:
        return n * 2

print(parse_double("7"), parse_double("hi"))`,
        answer: '输出 `14 None`，既容错合法格式失败，也不再吞掉编程错误。',
      },
      {
        level: '动手编写',
        prompt: '写函数 `parse_percent(text: str) -> int`，仅接受 `0` 到 `100` 的整数字符串，否则抛出带中文提示的 `ValueError`。',
        solutionCode: `def parse_percent(text: str) -> int:
    value = int(text)
    if not 0 <= value <= 100:
        raise ValueError(f"百分比超出范围: {value}")
    return value

for sample in ["85", "120"]:
    try:
        print(parse_percent(sample))
    except ValueError as err:
        print("拦截:", err)`,
        answer: '输出 `85` 与 `拦截: 百分比超出范围: 120`。',
        verifyCriteria: ['越界值主动 raise ValueError', '错误消息包含具体越界数值', '未使用裸 except:'],
      },
    ],
  },
  {
    id: 'files',
    title: '安全读写文件与 CSV 解析',
    question: '数据不可能每次都手写进代码里。怎样安全打开文本文件、不撑爆内存地逐行处理，并可靠拆解 CSV？',
    goal: '掌握 with open(..., encoding="utf-8") 上下文管理、流式逐行读取，以及用 csv 模块安全解析表格行。',
    code: `import csv
import tempfile
from pathlib import Path

with tempfile.TemporaryDirectory() as tmp:
    path = Path(tmp) / "orders.csv"
    with open(path, "w", encoding="utf-8", newline="") as f:
        f.write("品名,杯数\\n茶,2\\n牛奶,1\\n")
    with open(path, "r", encoding="utf-8", newline="") as f:
        reader = csv.DictReader(f)
        for row in reader:
            print(row["品名"], int(row["杯数"]))`,
    output: '茶 2\n牛奶 1',
    mentalModel: [
      '打开文件相当于向操作系统借用一份句柄资源。`with open(...) as f:` 保证无论代码正常结束还是中途抛异常，离开缩进块时都会自动关闭文件并刷写缓冲。',
      '主例借用 `tempfile.TemporaryDirectory()` 在系统临时目录中演练真实的 `open()` 读写并在结束时自动清理，直接运行即可复现且不留垃圾文件。',
    ],
    explanation: [
      '第 5–6 行创建临时目录并用 `pathlib.Path` 拼出 `orders.csv` 路径，避免手拼斜杠造成跨平台兼容问题。',
      '第 7–8 行以写入模式 `"w"` 打开文件，显式指定 `encoding="utf-8"` 防止中文乱码；`newline=""` 是标准库 `csv` 文档推荐写法，避免在不同系统下出现多余空行。',
      '第 9–10 行重新以只读模式 `"r"` 打开，并交给 `csv.DictReader(f)`：它会自动把第一行 `"品名,杯数"` 当作表头，后面的每一行变成按列名访问的字典。',
      '第 11–12 行逐行迭代，一次只占一行的内存；注意从文件读出的一切内容都是字符串，所以参与计算前必须用 `int(row["杯数"])` 显式转换。',
    ],
    trace: {
      columns: ['阶段与行号', '关键参数', '状态变化'],
      rows: [
        ['第 5–6 行：准备路径', 'TemporaryDirectory()', '生成临时目录与 orders.csv 路径'],
        ['第 7–8 行：写入阶段', 'mode="w", encoding="utf-8"', '写入表头与 2 行订单并自动关闭'],
        ['第 9–12 行：流式读取', 'mode="r", csv.DictReader', '逐行转字典输出，退出后临时目录自动删除'],
      ],
    },
    syntaxNotes: [
      {
        label: 'with + encoding="utf-8"',
        detail: '永远不要手写 `f = open(...)` 再指望末尾 `f.close()`；只要中间报错就会漏关句柄。文本读写建议显式写 `encoding="utf-8"`。',
      },
      {
        label: 'for line in f 逐行流式读',
        detail: '读几百兆日志时禁止一口气 `f.read()` 全塞进内存；直接 `for line in f:` 逐行处理，并用 `line.strip()` 去掉末尾换行符。',
      },
      {
        label: '模式 "r" / "w" / "a"',
        detail: '`"r"` 只读（文件不存在报 `FileNotFoundError`）；`"w"` 覆盖清空原有内容；`"a"` 在末尾追加，适合记录日志。',
      },
      {
        label: '为何用 csv 而不是 split(",")',
        detail: '一旦单元格里带引号和逗号（如 `"算法, 第4版"`），`split(",")` 会把一列误拆成两列；`csv` 模块能按标准转义规则正确切分。',
      },
    ],
    variants: [
      {
        title: '流式过滤日志错误行',
        scenario: '用 io.StringIO 模拟文件流，逐行筛选含 ERROR 的记录且不落地临时文件。',
        code: `import io

log_stream = io.StringIO("INFO 启动\\nERROR 磁盘满\\nINFO 重试\\nERROR 超时\\n")
errors = [line.strip() for line in log_stream if line.startswith("ERROR")]
print("错误数:", len(errors))
print(errors)`,
        output: "错误数: 2\n['ERROR 磁盘满', 'ERROR 超时']",
        explanation: [
          '`io.StringIO` 拥有和文件对象相同的迭代接口，非常适合在学习或单元测试时验证解析函数。',
          '第 4 行逐行过滤并 `strip()` 去掉末尾 `\\n`，换成真实 `open(...)` 句柄后代码一行都不用改。',
        ],
        takeaway: '把解析逻辑写成接收“可迭代行对象”，既能吃真实文件，也能用 `StringIO` 毫秒级自测。',
      },
      {
        title: '解析带引号内嵌逗号的书目 CSV',
        scenario: '书名本身包含逗号时，验证 csv.DictReader 不会拆错价格列。',
        code: `import csv
import io

data = 'title,price\\n"算法, 第4版",89\\n"Python基础",59\\n'
rows = list(csv.DictReader(io.StringIO(data)))
total = sum(int(r["price"]) for r in rows)
print(rows[0]["title"], "总价:", total)`,
        output: '算法, 第4版 总价: 148',
        explanation: [
          '第一行书名 `"算法, 第4版"` 内部自带逗号，但被双引号包裹；`csv.DictReader` 准确把它保留为完整的 `title` 字段。',
          '价格列没有错位，求和准确得到 `148`。',
        ],
        takeaway: '处理 CSV 一律优先用标准库 `csv`，别用脆弱的 `split(",")` 硬切。',
      },
    ],
    commonErrors: [
      {
        title: '读取不存在的文件路径',
        wrongCode: `import tempfile
from pathlib import Path

with tempfile.TemporaryDirectory() as tmp:
    missing = Path(tmp) / "nope.csv"
    with open(missing, "r", encoding="utf-8") as f:
        print(f.read())`,
        errorOrResult: "FileNotFoundError: [Errno 2] No such file or directory: '.../nope.csv'",
        why: '以 `"r"` 模式打开文件时，若目标文件不存在，Python 会直接抛出 `FileNotFoundError`。',
        fixCode: `import tempfile
from pathlib import Path

with tempfile.TemporaryDirectory() as tmp:
    missing = Path(tmp) / "nope.csv"
    if missing.exists():
        text = missing.read_text(encoding="utf-8")
    else:
        text = "（文件缺失，使用默认空内容）"
    print(text)`,
        fixNote: '可选文件先用 `path.exists()` 检查，或用 `try / except FileNotFoundError` 给出明确提示与回退。',
      },
      {
        title: '用 split(",") 硬拆含逗号字段的 CSV',
        wrongCode: `line = '"算法, 第4版",89'
title, price = line.split(",")
print(title, price)`,
        errorOrResult: 'ValueError: too many values to unpack (expected 2)',
        why: '引号里面的逗号也被切开，这一行变成了 3 段，解包到 2 个变量直接崩掉。',
        fixCode: `import csv
import io

line = '"算法, 第4版",89'
title, price = next(csv.reader(io.StringIO(line)))
print(title, int(price))`,
        fixNote: '交给标准库 `csv.reader`，它会自动识别双引号内的逗号属于内容而非分隔符。',
      },
    ],
    checks: [
      {
        id: 'py-b-files-1',
        kind: 'choice',
        prompt: '希望在已有日志末尾追加一行记录而不覆盖旧内容，`open()` 的模式参数应选哪个？',
        options: ['"a"', '"w"', '"r"', '"x"'],
        answer: '"a"',
        explain: '`"a"`（append）在末尾追加；`"w"` 会清空重写；`"r"` 只读；`"x"` 在文件已存在时报错。',
      },
      {
        id: 'py-b-files-2',
        kind: 'predict',
        prompt: '写出下面代码的准确输出：',
        code: `import csv, io
text = "item,qty\\n笔,3\\n本,2\\n"
total = sum(int(r["qty"]) for r in csv.DictReader(io.StringIO(text)))
print(total)`,
        answer: '5',
        explain: '表头被 `DictReader` 自动消费，两行数量分别是 `3` 和 `2`，求和得 `5`。',
      },
    ],
    video: videoPart('python', 31, '读写文本文件'),
    watchFor: '如需补充听讲，可对照视频看 open() 参数与 with 缩进块。',
    exercise: '在主例 `f.write(...)` 中再加一行 `咖啡,3\\n`，运行后输出共有几行？最后一行的数字是多少？',
    answer: '共 3 行，最后一行输出 `咖啡 3`。',
    practices: [
      {
        level: '读码预测',
        prompt: '推断下面代码打印的结果列表。',
        starterCode: `import io
f = io.StringIO("  a \\n\\nb\\n")
items = [line.strip() for line in f if line.strip()]
print(items)`,
        answer: '输出 `[\'a\', \'b\']`。`strip()` 去掉空白与换行，`if line.strip()` 跳过空行。',
      },
      {
        level: '改错调试',
        prompt: '下面解析函数遇到 `"茶, 无糖",12` 会崩溃，请改用 `csv.reader` 修复。',
        starterCode: `def parse_row(line: str) -> tuple[str, int]:
    name, price = line.split(",")
    return name, int(price)

print(parse_row('"茶, 无糖",12'))`,
        hint: '导入 `csv` 和 `io`，用 `next(csv.reader(io.StringIO(line)))`。',
        solutionCode: `import csv
import io

def parse_row(line: str) -> tuple[str, int]:
    name, price = next(csv.reader(io.StringIO(line)))
    return name, int(price)

print(parse_row('"茶, 无糖",12'))`,
        answer: '输出 `(\'茶, 无糖\', 12)`，保留完整商品名并正确转整数。',
      },
      {
        level: '动手编写',
        prompt: '编写函数 `count_level(stream, target: str) -> int`，逐行读取可迭代流并返回以 `target` 开头的行数，用 `io.StringIO` 测试 `"WARN"`。',
        solutionCode: `import io

def count_level(stream, target: str) -> int:
    total = 0
    for line in stream:
        if line.strip().startswith(target):
            total += 1
    return total

sample = io.StringIO("INFO ok\\nWARN slow\\nERROR fail\\nWARN retry\\n")
print(count_level(sample, "WARN"))`,
        answer: '输出 `2`。',
        verifyCriteria: ['逐行迭代而非 read() 全读', '去掉行首尾空白后再匹配'],
      },
    ],
  },
  {
    id: 'receipt',
    title: '综合练习 · 可校验的收银小票',
    question: '把字典、列表元组、函数、异常防护和文本拼装串起来：怎样写出一张能拒收坏订单、算清运费并便于导出测试的小票程序？',
    goal: '综合运用 dict 菜单、list[tuple] 订单、纯函数、ValueError 校验与字符串 join 拼装完成小型业务程序。',
    code: `def shipping(total: int) -> int:
    if total >= 30:
        return 0
    return 5

def build_receipt(menu: dict[str, int], order: list[tuple[str, int]]) -> str:
    subtotal = 0
    lines = []
    for name, cups in order:
        if name not in menu:
            raise ValueError(f"未知商品: {name}")
        if cups <= 0:
            raise ValueError(f"杯数必须大于 0: {name}")
        amount = menu[name] * cups
        subtotal += amount
        lines.append(f"{name} x{cups} = {amount}")
    fee = shipping(subtotal)
    lines.append(f"商品 {subtotal}")
    lines.append(f"运费 {fee}")
    lines.append(f"应付 {subtotal + fee}")
    return "\\n".join(lines)

menu = {"茶": 12, "牛奶": 8}
order = [("茶", 2), ("牛奶", 1)]
print(build_receipt(menu, order))`,
    output: '茶 x2 = 24\n牛奶 x1 = 8\n商品 32\n运费 0\n应付 32',
    mentalModel: [
      '一张干净的业务程序通常分三层：静态规则（`menu` 与 `shipping`）、带边界防护的计算与拼装（`build_receipt` 只返回文本不直接打印）、最外层调用与展示。',
      '把小票文本 `return` 出来而不是在循环里一路 `print`，同一份函数就能同时用于终端展示、写入文件和自动核对答案。',
    ],
    explanation: [
      '第 1–4 行复用独立运费函数；第 6 行定义 `build_receipt`，显式接收 `menu` 字典和保留顺序的 `order` 列表元组，不依赖隐式全局变量。',
      '第 7–8 行在循环外初始化 `subtotal` 和 `lines`。第 10–13 行先做两道防护：未知商品与非正杯数都立刻 `raise ValueError` 并附商品名，避免悄悄算错账或抛出模糊错误。',
      '第 14–16 行查单价算小计、累加 `subtotal` 并收集单行文本；第 17 行等循环全部结束后才调用 `shipping(subtotal)`，确保满减运费按整单计算。',
      '第 18–21 行补齐汇总行并用 `"\\n".join(lines)` 拼成多行小票。第 23–25 行传入示例订单，最终 `32` 满 `30` 免运费，应付 `32`。',
    ],
    trace: {
      columns: ['步骤 / 订单行', '校验与计算', '累计 subtotal'],
      rows: [
        ['("茶", 2)', '在菜单且 2 > 0；12 × 2 = 24', '24'],
        ['("牛奶", 1)', '在菜单且 1 > 0；8 × 1 = 8', '32'],
        ['整单汇总', 'shipping(32) → 0；应付 32', '拼成 5 行小票文本'],
      ],
    },
    syntaxNotes: [
      {
        label: '计算与输出分离',
        detail: '核心函数 `return` 字符串或数据结构，外层再决定是 `print()` 还是写入文件，测试和复用成本最低。',
      },
      {
        label: '入口校验给出清晰原因',
        detail: '`if name not in menu: raise ValueError(...)` 比让底层报 `KeyError` 更直白，也拦住了负数数量抵扣总额的漏洞。',
      },
      {
        label: '先攒列表再 join',
        detail: '用 `lines.append(...)` 收集各行再 `"\\n".join(lines)` 拼接，比反复 `text +=` 更清晰，也便于随时插入抬头或脚注。',
      },
      {
        label: '累加器与运费位置',
        detail: '`subtotal = 0` 必须在循环外，否则每轮被清零；`shipping(subtotal)` 也必须在循环外，否则按单件误判运费。',
      },
    ],
    variants: [
      {
        title: '会员折扣与 CSV 明细导出',
        scenario: '在收银计算上增加会员 9 折优惠，并输出可直接导入表格的 CSV 文本。',
        code: `import csv
import io

def export_order_csv(menu: dict[str, int], order: list[tuple[str, int]], is_member: bool = False) -> str:
    buf = io.StringIO()
    writer = csv.writer(buf, lineterminator="\\n")
    writer.writerow(["品名", "数量", "金额"])
    subtotal = 0
    for name, cups in order:
        amount = menu[name] * cups
        subtotal += amount
        writer.writerow([name, cups, amount])
    final_amt = round(subtotal * 0.9, 2) if is_member else subtotal
    writer.writerow(["应付", "", final_amt])
    return buf.getvalue().strip()

print(export_order_csv({"茶": 12, "牛奶": 8}, [("茶", 2), ("牛奶", 1)], is_member=True))`,
        output: '品名,数量,金额\n茶,2,24\n牛奶,1,8\n应付,,28.8',
        explanation: [
          '用 `io.StringIO` 承接 `csv.writer` 输出，无需落盘就能生成标准 CSV 文本；`lineterminator="\\n"` 保证行尾统一。',
          '第 13 行用可选参数 `is_member=False` 控制是否打 9 折，应付金额从 `32` 变为 `28.8`。',
        ],
        takeaway: '把本课学的字典、函数和 `csv` 组合起来，就能写出可对接表格软件的小工具。',
      },
      {
        title: '合并重复下单的书店采购单',
        scenario: '订单里同一本书出现两次时，先用字典聚合数量再校验并计算总额。',
        code: `catalog = {"算法导论": 128, "编程珠玑": 59}
raw_items = [("编程珠玑", 1), ("算法导论", 2), ("编程珠玑", 1)]
merged = {}
for title, qty in raw_items:
    merged[title] = merged.get(title, 0) + qty

total = 0
for title, qty in merged.items():
    sub = catalog[title] * qty
    total += sub
    print(f"{title} x{qty} = {sub}")
print("合计:", total)`,
        output: '编程珠玑 x2 = 118\n算法导论 x2 = 256\n合计: 374',
        explanation: [
          '先走一遍字典累加，把两次 `"编程珠玑"` 合并为 `2` 本，让最终明细更紧凑。',
          '因为 `merged` 保持插入顺序，汇总输出顺序仍可预测。',
        ],
        takeaway: '真实订单常含重复条目，先“字典聚合”再“渲染汇总”是最稳妥的两步法。',
      },
    ],
    commonErrors: [
      {
        title: '把清零语句放进循环内部',
        wrongCode: `menu = {"茶": 12, "牛奶": 8}
order = [("茶", 2), ("牛奶", 1)]
for name, cups in order:
    subtotal = 0
    subtotal += menu[name] * cups
print(subtotal)`,
        errorOrResult: '8',
        why: '程序不报错，但第二轮循环开头把 `subtotal` 重新清零，前面 24 元茶钱直接丢失，只剩牛奶 `8` 元。',
        fixCode: `menu = {"茶": 12, "牛奶": 8}
order = [("茶", 2), ("牛奶", 1)]
subtotal = 0
for name, cups in order:
    subtotal += menu[name] * cups
print(subtotal)`,
        fixNote: '累计变量初始化一定要放在循环开始之前。',
      },
      {
        title: '未校验负数数量导致少收钱',
        wrongCode: `menu = {"茶": 12, "牛奶": 8}
order = [("茶", 2), ("牛奶", -1)]
print(sum(menu[n] * c for n, c in order))`,
        errorOrResult: '16',
        why: '没有拦截 `cups <= 0`，负数 `-1` 直接把小计从 24 扣成了 16，出现静默账务错误。',
        fixCode: `menu = {"茶": 12, "牛奶": 8}
order = [("茶", 2), ("牛奶", -1)]
try:
    subtotal = 0
    for name, cups in order:
        if cups <= 0:
            raise ValueError(f"杯数必须大于 0: {name}")
        subtotal += menu[name] * cups
except ValueError as err:
    print("拦截:", err)`,
        fixNote: '在累加前先显式检查业务合法性，宁可报错中断也不算假账。',
      },
    ],
    checks: [
      {
        id: 'py-b-receipt-1',
        kind: 'choice',
        prompt: '使用主例函数计算 `order = [("茶", 1), ("牛奶", 2)]` 时，小计、运费、应付分别是多少？',
        options: ['28 / 5 / 33', '28 / 0 / 28', '32 / 0 / 32', '20 / 5 / 25'],
        answer: '28 / 5 / 33',
        explain: '1 杯茶 12 元加 2 杯牛奶 16 元共 28 元，未满 30 元需加 5 元运费，应付 33 元。',
      },
      {
        id: 'py-b-receipt-2',
        kind: 'predict',
        prompt: '如果有人不小心把 `subtotal = 0` 写进循环里，对 `[("茶", 2), ("牛奶", 1)]` 最后得到的 `subtotal` 是多少？',
        code: `menu = {"茶": 12, "牛奶": 8}
for name, cups in [("茶", 2), ("牛奶", 1)]:
    subtotal = 0
    subtotal += menu[name] * cups
print(subtotal)`,
        answer: '8',
        explain: '第二轮循环重置 `subtotal = 0`，只保留最后一行牛奶的金额 `8`。',
      },
    ],
    video: videoPart('pythonDetail', 67, '复习列表的循环遍历'),
    watchFor: '如需补充听讲，可对照视频看遍历明细与累加变量的位置。',
    exercise: '把订单改为 `[("茶", 1), ("牛奶", 2)]`，若把牛奶单价改为多少能让这单刚好免运费？',
    answer: '把牛奶单价从 `8` 改成 `9`。两杯多 `2` 元，商品小计正好 `30` 元，运费变为 `0`，应付 `30`。',
    practices: [
      {
        level: '读码预测',
        prompt: '判断下面代码传入未知商品时的表现。',
        starterCode: `menu = {"茶": 12}
def price_of(name: str) -> int:
    if name not in menu:
        raise ValueError(f"未知商品: {name}")
    return menu[name]

try:
    print(price_of("可乐"))
except ValueError as err:
    print("拦截:", err)`,
        answer: '输出 `拦截: 未知商品: 可乐`。',
      },
      {
        level: '改错调试',
        prompt: '下面函数误把运费计算放进了循环里，导致每买一件都被加收 5 元，请修复。',
        starterCode: `menu = {"茶": 12, "牛奶": 8}
order = [("茶", 2), ("牛奶", 1)]
total = 0
for name, cups in order:
    total += menu[name] * cups
    if total < 30:
        total += 5
print(total)`,
        hint: '先算完所有商品的小计，退出循环后再决定是否加 5 元运费。',
        solutionCode: `menu = {"茶": 12, "牛奶": 8}
order = [("茶", 2), ("牛奶", 1)]
total = 0
for name, cups in order:
    total += menu[name] * cups
if total < 30:
    total += 5
print(total)`,
        answer: '输出 `32`。原来第一轮 `24 < 30` 就提前加了运费变成 `29`，修复后整单 `32` 正确免运费。',
      },
      {
        level: '动手编写',
        prompt: '写函数 `final_due(subtotal: int, coupon: int = 0) -> int`：先减券（应付不低于 0），再按折后金额是否满 30 决定加 5 元运费。',
        solutionCode: `def final_due(subtotal: int, coupon: int = 0) -> int:
    if coupon < 0:
        raise ValueError("优惠券金额不能为负")
    after_coupon = max(0, subtotal - coupon)
    fee = 0 if after_coupon >= 30 else 5
    return after_coupon + fee

print(final_due(32, 5), final_due(10, 20))`,
        answer: '输出 `32 5`。第一单用券后 27 元未满 30 加 5 元运费得 32；第二单商品归零仍收 5 元运费。',
        verifyCriteria: ['用 max(0, ...) 防止折后金额变负', '按用券后金额判断免运费', '拦截负数优惠券'],
      },
    ],
  },
];

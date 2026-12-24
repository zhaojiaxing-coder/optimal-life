import type { TopicEnrichment } from '../enrich';
import type { ModuleProjectLab } from '../types';

export const pyMod1Lab: ModuleProjectLab = {
  title: '实验：编写订单解析与打标 CLI 脚本',
  scenario:
    '把本模块的别名与复制、筛选与切片、零值判断、安全默认参数以及异常返回顺序合进本地脚本 `order_tool.py`，完成文本行解析、安全打标和核查日志，并用 `python3` 与 `assert` 验收全部边界。',
  steps: [
    '新建本地文件 `order_tool.py`，准备一组含已付款、未付款、0 分优惠、缺失优惠和非法金额字段的订单列表。',
    '实现 `parse_discount(raw: str | None) -> int | None`：把空值检查放进 `try`，遇到 `None` 或空串返回 `None`，`"0"` 返回 `0`，非法字符串用 `except ValueError` 返回 `None`，`else` 返回整数，且只在 `finally` 记录核查日志而不写 `return`。',
    '实现 `with_tag(tag: str, tags: list[str] | None = None) -> list[str]`：默认值固定为 `None`，未传时建新列表，已传时用 `list(tags)` 复制后再追加，保证不修改调用方列表。',
    '用列表推导式筛出已付款订单编号，通过 `[:1]` 安全取首笔（空结果返回 `[]` 而非抛 `IndexError`），再对原订单字典做浅复制对比并确认内层列表是否共享。',
    '在 `if __name__ == "__main__":` 入口里支持从命令行读取参数或运行内置 `assert` 用例，覆盖 `is None` vs `0`、独立默认标签、空切片、`==` vs `is` 与 `finally` 日志顺序。',
  ],
  verify:
    '运行 `python3 order_tool.py` 退出码为 0 且无异常堆栈；`parse_discount("0") == 0`、`parse_discount(None) is None`、`parse_discount("bad") is None`；连续调用 `with_tag("vip")` 与 `with_tag("rush")` 互不污染；空已付款列表 `[:1] == []`；每笔解析都在返回前打印核查记录。',
};

export const pyMod1Enrich: Readonly<Record<string, TopicEnrichment>> = {
  'day-1': {
    goal: '分清名字绑定、值相等 `==` 与对象同一性 `is`，并避开小整数驻留误区。',
    deepExplanation: [
      'Python 变量不是装数据的盒子，而是贴在对象上的名字标签。执行 `alias = order` 不会复制字典，只是多贴一个标签；原地修改 `alias["status"] = "paid"` 后，`order` 读到的自然是新状态。如果改成 `alias = {"id": 42, "status": "pending"}`，则是把标签改贴到新对象，原字典不受影响。',
      '`==` 比较两个对象的值是否相等（调用 `__eq__`），`is` 比较两者是否为同一个对象（等价于 `id(a) == id(b)`）。两个独立创建的同内容字典 `order == other` 为 `True`，`order is other` 却为 `False`。实际代码里，`is` 只建议用于 `None`、`True` 和 `False` 等单例。',
      '不要用 `is` 比较整数或字符串。CPython 会驻留 `-5` 到 `256` 的小整数以及部分短字符串，让 `int("100") is int("100")` 碰巧为 `True`；换成运行时构造的大整数 `int("1000")`，`is` 就会返回 `False`。驻留属于实现细节，值比较一律写 `==`。',
    ],
    syntaxNotes: [
      {
        label: '`=` 名字绑定',
        detail: '把右侧对象的引用绑定到左侧名字；原地改元素会影响别名，重新赋值不会。',
      },
      {
        label: '`==` 与 `is`',
        detail: '`==` 比较值是否相等，`is` 比较内存身份是否相同。',
      },
      {
        label: '`dict.copy()`',
        detail: '只复制最外层字典，内层列表或子字典仍与原对象共享引用。',
      },
    ],
    variants: [
      {
        title: '原地修改 vs 重新绑定',
        scenario: '同一个列表有两个名字，分别演示 `append` 与重新赋值对原列表的影响。',
        code: `items = ["book"]
alias = items
alias.append("pen")
print(items)

alias = ["lamp"]
print(items, alias)`,
        output: `['book', 'pen']\n['book', 'pen'] ['lamp']`,
        explanation: [
          '`append` 修改的是原列表对象，所以 `items` 同步变成两项；`alias = ["lamp"]` 只是重新绑定标签。',
        ],
        takeaway: '判断会不会影响原变量，先问操作是原地修改还是重新绑定。',
      },
      {
        title: '小整数驻留与大整数身份差异',
        scenario: '用 `int()` 在运行时构造相同数值，对比 `==` 与 `is` 的表现。',
        code: `small_a = int("100")
small_b = int("100")
big_a = int("1000")
big_b = int("1000")
print(small_a == small_b, small_a is small_b)
print(big_a == big_b, big_a is big_b)`,
        output: `True True\nTrue False`,
        explanation: [
          '小整数命中 CPython 驻留池所以碰巧 `is` 为真，超出范围的大整数各自独立分配内存。',
        ],
      },
    ],
    commonErrors: [
      {
        title: '用 `is` 比较数值相等',
        wrongCode: `a = int("1000")
b = int("1000")
print(a is b)`,
        errorOrResult: '输出 `False`（两个数值明明相等，却因不是同一对象而判断失败）。',
        why: '`is` 检查对象身份而非值相等，大整数不保证命中驻留池。',
        fixCode: `a = int("1000")
b = int("1000")
print(a == b)`,
        fixNote: '比较数字、字符串或容器内容时统一使用 `==`。',
      },
      {
        title: '误以为 `copy()` 会隔离嵌套列表',
        wrongCode: `order = {"id": 42, "items": ["book"]}
cloned = order.copy()
cloned["items"].append("pen")
print(order["items"])`,
        errorOrResult: "输出 `['book', 'pen']`，原订单的商品列表被意外改动。",
        why: '`dict.copy()` 只是浅复制，外层换了字典，但 `"items"` 仍指向同一份列表。',
        fixCode: `import copy
order = {"id": 42, "items": ["book"]}
cloned = copy.deepcopy(order)
cloned["items"].append("pen")
print(order["items"], cloned["items"])`,
        fixNote: '只需隔离一层列表时也可用 `cloned["items"] = order["items"].copy()`，性能更轻。',
      },
    ],
    checks: [
      {
        id: 'py-adv-01-1',
        kind: 'choice',
        prompt: '有两个内容相同的独立字典 `a = {"id": 42}` 与 `b = {"id": 42}`，表达式 `(a == b, a is b)` 的结果是？',
        options: ['(True, True)', '(True, False)', '(False, True)', '(False, False)'],
        answer: '(True, False)',
        explain: '两者键值完全相等所以 `==` 为真，但各自独立创建所以 `is` 为假。',
      },
      {
        id: 'py-adv-01-2',
        kind: 'predict',
        prompt: '执行下面代码后输出什么？',
        code: `order = {"status": "pending"}
alias = order
alias = {"status": "paid"}
print(order["status"])`,
        answer: 'pending',
        explain: '第三行是重新绑定，把 `alias` 指向了新字典，未改动原字典。',
      },
    ],
    practices: [
      {
        level: '读码预测',
        prompt: '预测 `order["tags"]` 和 `cloned["tags"]` 的输出，并说明理由。',
        starterCode: `order = {"tags": ["vip"]}
cloned = order.copy()
cloned["tags"].append("rush")
print(order["tags"], cloned["tags"])`,
        answer: "`['vip', 'rush'] ['vip', 'rush']`。`copy()` 仅复制外层字典，内层列表仍是同一个对象。",
      },
      {
        level: '改错调试',
        prompt: '修复下方代码，使其正确判断大整数相等，并且追加副本标签时不改动 `order`。',
        starterCode: `a = int("2048")
b = int("2048")
same = a is b
order = {"tags": ["vip"]}
cloned = order.copy()
cloned["tags"].append("rush")`,
        hint: '值比较改用 `==`，内层列表也需独立复制。',
        solutionCode: `a = int("2048")
b = int("2048")
same = a == b
order = {"tags": ["vip"]}
cloned = {**order, "tags": order["tags"].copy()}
cloned["tags"].append("rush")
assert same is True
assert order["tags"] == ["vip"] and cloned["tags"] == ["vip", "rush"]`,
        answer: '把 `is` 改为 `==`，并为 `cloned["tags"]` 复制新列表。',
      },
    ],
    verifyCommand: `python3 -c 'a = int("1000"); b = int("1000"); assert a == b and a is not b'`,
  },

  'day-2': {
    goal: '掌握列表推导式与普通循环的可读性边界，并理解切片浅复制语义。',
    deepExplanation: [
      '列表推导式把遍历、筛选和取值收拢在一对方括号里，适合逻辑单一的转换，如 `[o["id"] for o in orders if o["paid"]]`。一旦出现多层嵌套、多个 `if/elif` 分支或打印日志等副作用，强行挤进一行会损害可读性，这时改回显式 `for` 循环更清晰，也方便逐步排查。',
      '切片 `seq[start:stop]` 采用左闭右开区间，边界越界时自动截断而不抛 `IndexError`。因此 `paid_ids[:1]` 在列表为空时安全返回 `[]`，而 `paid_ids[0]` 要求至少存在一个元素，空列表会直接报错。只想安全拿到“最多第一笔”时，切片能减少脆弱的下标访问。',
      '对列表做切片（包括 `nums[:]`）会生成一个新的列表对象，但只做浅复制：往新列表 `append` 不影响原列表，可若元素是字典或子列表，两边仍共享同一批内层对象。需要去重且保持原有顺序时，用 `dict.fromkeys(seq)` 替代 `set(seq)`，可保留首次出现顺序。',
    ],
    syntaxNotes: [
      {
        label: '推导式 vs `for` 循环',
        detail: '单层筛选映射优先推导式；含多分支或副作用时退回 `for` 循环。',
      },
      {
        label: '`seq[start:stop]`',
        detail: '左闭右开，越界安全截断，对列表返回浅复制的新列表。',
      },
      {
        label: '`dict.fromkeys(seq)`',
        detail: '利用字典保留插入顺序的特性实现保序去重，避免 `set` 打乱顺序。',
      },
    ],
    variants: [
      {
        title: '切片副本与原列表长度隔离',
        scenario: '生成列表快照后追加新编号，观察原列表是否受影响。',
        code: `paid_ids = [42, 43]
snapshot = paid_ids[:]
snapshot.append(44)
print(paid_ids)
print(snapshot)`,
        output: `[42, 43]\n[42, 43, 44]`,
        explanation: [
          '`paid_ids[:]` 创建了一个新列表对象，因此 `snapshot.append(44)` 不会改变 `paid_ids`。',
        ],
        takeaway: '完整切片 `[:]` 对纯值列表足够独立，对嵌套对象仍是浅复制。',
      },
      {
        title: '保序去重',
        scenario: '清理重复订单标签，同时保留第一次出现的顺序。',
        code: `tags = ["vip", "rush", "vip", "new"]
unique_tags = list(dict.fromkeys(tags))
print(unique_tags)`,
        output: `['vip', 'rush', 'new']`,
        explanation: [
          'Python 3.7 起字典保证插入顺序，`dict.fromkeys` 只保留每个键第一次出现的位置。',
        ],
      },
    ],
    commonErrors: [
      {
        title: '对可能为空的筛选结果直接 `[0]`',
        wrongCode: `orders = [{"id": 41, "paid": False}]
paid_ids = [o["id"] for o in orders if o["paid"]]
print(paid_ids[0])`,
        errorOrResult: '抛出 `IndexError: list index out of range`。',
        why: '筛选结果为空列表时，下标 `0` 不存在，直接索引会崩溃。',
        fixCode: `orders = [{"id": 41, "paid": False}]
paid_ids = [o["id"] for o in orders if o["paid"]]
print(paid_ids[:1])`,
        fixNote: '切片越界自动返回 `[]`，也可用 `paid_ids[0] if paid_ids else None` 返回单值或 `None`。',
      },
      {
        title: '误以为 `orders[:]` 会深复制字典元素',
        wrongCode: `orders = [{"id": 42, "paid": False}]
snap = orders[:]
snap[0]["paid"] = True
print(orders[0]["paid"])`,
        errorOrResult: '输出 `True`，原订单列表里的字典被一起改写。',
        why: '切片只复制外层列表容器，内部字典仍是同一组对象引用。',
        fixCode: `orders = [{"id": 42, "paid": False}]
snap = [o.copy() for o in orders]
snap[0]["paid"] = True
print(orders[0]["paid"], snap[0]["paid"])`,
        fixNote: '列表元素是可变字典时，在推导式里显式调用 `o.copy()` 隔离外层字段。',
      },
    ],
    checks: [
      {
        id: 'py-adv-02-1',
        kind: 'choice',
        prompt: '当 `paid_ids = []` 时，`paid_ids[:1]` 的返回值是什么？',
        options: ['None', '[]', '抛出 IndexError', '0'],
        answer: '[]',
        explain: '切片不会因下标越界报错，空列表切片仍返回空列表。',
      },
      {
        id: 'py-adv-02-2',
        kind: 'predict',
        prompt: '下面代码的输出是什么？',
        code: `nums = [1, 2]
clone = nums[:]
clone.append(3)
print(nums)`,
        answer: '[1, 2]',
        explain: '切片创建了新列表，向 `clone` 追加元素不会影响 `nums`。',
      },
    ],
    practices: [
      {
        level: '读码预测',
        prompt: '判断下方两行输出分别是什么，并说明 `snap` 改了哪一层。',
        starterCode: `orders = [{"id": 42, "paid": False}]
snap = orders[:]
snap.append({"id": 43, "paid": True})
snap[0]["paid"] = True
print(len(orders), orders[0]["paid"])`,
        answer: '`1 True`。外层列表已复制所以长度仍为 1，但第 0 项字典仍共享引用所以 `paid` 变成 `True`。',
      },
      {
        level: '动手编写',
        prompt: '编写函数 `unique_paid_ids(orders)`，筛出已付款编号并保序去重；再安全返回首笔编号列表 `[:1]`。',
        starterCode: `def unique_paid_ids(orders):
    # TODO: 筛选、保序去重
    ...`,
        hint: '先用列表推导式提取 `o["id"]`，再用 `list(dict.fromkeys(...))` 去重。',
        solutionCode: `def unique_paid_ids(orders):
    ids = [o["id"] for o in orders if o["paid"]]
    return list(dict.fromkeys(ids))

sample = [
    {"id": 42, "paid": True},
    {"id": 41, "paid": False},
    {"id": 42, "paid": True},
    {"id": 43, "paid": True},
]
res = unique_paid_ids(sample)
assert res == [42, 43] and res[:1] == [42]
assert unique_paid_ids([])[:1] == []`,
        answer: '推导式筛选后配合 `dict.fromkeys` 保序去重，调用方用 `[:1]` 即可安全取首项。',
      },
    ],
    verifyCommand: `python3 -c 'xs = []; assert xs[:1] == []; assert list(dict.fromkeys(["b", "a", "b"])) == ["b", "a"]'`,
  },

  'day-3': {
    goal: '分清 `is None` 身份判断与布尔真假值，避免误吞合法的 `0` 和 `""`。',
    deepExplanation: [
      'Python 在 `if x:` 里会隐式调用 `__bool__` 或 `__len__` 求真假值。除 `None` 和 `False` 外，数值 `0`、`0.0`、空字符串 `""`、空列表 `[]` 与空字典 `{}` 都算假。这个简写用来判断“列表是否为空”很自然，但用于金额、页码或筛选词时，容易把合法零值误判为未填写。',
      '检查参数是否缺省应写 `is None` 或 `is not None`。`None` 是全进程唯一单例，`is` 既精准又符合 PEP 8 规范，不会像 `== None` 那样受到自定义 `__eq__` 方法的干扰，从而清楚区分“优惠是 `0` 分”与“没有提供优惠”。',
      '同样的边界也常出现在接口字段和 `value or default` 短路表达式里：`0 or 10` 会算出 `10`，`"" or "all"` 会算出 `"all"`。当搜索词 `""` 表示用户主动清空、而 `None` 表示字段缺省时，必须写成 `default if value is None else value`，只在真正缺失时回退。',
    ],
    syntaxNotes: [
      {
        label: '`is None` / `is not None`',
        detail: '只识别单例 `None`，完整保留 `0`、`0.0`、`""`、`False`。',
      },
      {
        label: '`is None` vs `== None`',
        detail: '`is` 比较对象身份且不受 `__eq__` 重载影响，是 PEP 8 推荐写法。',
      },
      {
        label: '真假值陷阱',
        detail: '`if not x:` 和 `x or default` 都会把 `0` 和 `""` 一并判为缺省。',
      },
    ],
    variants: [
      {
        title: '对比 `bool(v)` 与 `v is None`',
        scenario: '对同一批边界值同时输出真假值判断和空值身份判断。',
        code: `for v in [0, "", None, 5]:
    print(repr(v), bool(v), v is None)`,
        output: `0 False False\n'' False False\nNone False True\n5 True False`,
        explanation: [
          '`0`、`""` 与 `None` 的 `bool(v)` 全为 `False`，只有 `None` 的 `v is None` 为 `True`。',
        ],
        takeaway: '需要保留零值或空串时，判断条件必须写成 `is None`。',
      },
      {
        title: '用显式 `is None` 替代 `or` 回退',
        scenario: '当搜索词为 `""` 时保留清空语义，只有为 `None` 时才回退为 `"all"`。',
        code: `for kw in ["", None, "book"]:
    bad = kw or "all"
    good = "all" if kw is None else kw
    print(repr(kw), "->", repr(bad), repr(good))`,
        output: `'' -> 'all' ''\nNone -> 'all' 'all'\n'book' -> 'book' 'book'`,
        explanation: [
          '只有在 `kw` 是 `""` 时两者结果不同：`or` 吞掉了空串，条件表达式精准保留了它，而 `None` 仍正常触发回退。',
        ],
        takeaway: '涉及数字、页码或筛选词的默认值时，优先写显式 `is None` 条件表达式，避免 `or` 误伤合法假值。',
      },
    ],
    commonErrors: [
      {
        title: '用 `if not cents:` 误吞 0 分优惠',
        wrongCode: `def format_discount(cents):
    if not cents:
        return "none"
    return f"{cents}c"
print(format_discount(0))`,
        errorOrResult: '输出 `none`，把合法的 0 分优惠显示成未填写。',
        why: '`0` 的布尔值为 `False`，`if not cents:` 无法区分 `0` 与 `None`。',
        fixCode: `def format_discount(cents):
    if cents is None:
        return "none"
    return f"{cents}c"
print(format_discount(0), format_discount(None))`,
        fixNote: '改为 `is None` 后，`0` 显示 `0c`，只有真正的缺省值 `None` 才显示 `none`，业务含义与接口字段保持一致。',
      },
      {
        title: '用 `or` 填数字默认值覆盖了 `0`',
        wrongCode: `discount = 0
applied = discount or 10
print(applied)`,
        errorOrResult: '输出 `10`，本意关闭折扣的 `0` 被默认值替换。',
        why: '`or` 返回第一个真值操作数，遇到 `0` 会继续向右取 `10`。',
        fixCode: `discount = 0
applied = 10 if discount is None else discount
print(applied)`,
        fixNote: '仅在 `discount is None` 时才回退到默认值 `10`，明确传 `0` 的关闭语义不会被静默改写。',
      },
    ],
    checks: [
      {
        id: 'py-adv-03-1',
        kind: 'choice',
        prompt: '当 `keyword = ""` 时，表达式 `keyword or "all"` 的结果是什么？',
        options: ['""', '"all"', 'None', 'False'],
        answer: '"all"',
        explain: '空字符串在布尔判断中为假，`or` 会短路并继续返回右侧的 `"all"`。',
      },
      {
        id: 'py-adv-03-2',
        kind: 'predict',
        prompt: '执行 `[x for x in [None, 0, "", 5] if x is not None]` 会得到什么列表？',
        answer: "[0, '', 5]",
        explain: '`is not None` 只剔除单例 `None`，不会过滤数值 `0`、空字符串或 `False` 等其他合法假值。',
      },
    ],
    practices: [
      {
        level: '读码预测',
        prompt: '预测下面函数分别传入 `0`、`""`、`None` 时的返回结果。',
        starterCode: `def label(val):
    if val is None:
        return "missing"
    return f"value={val!r}"`,
        answer: '依次返回 `"value=0"`、`"value=\'\'"` 和 `"missing"`。',
      },
      {
        level: '改错调试',
        prompt: '修复配置函数，使 `timeout=0` 和 `prefix=""` 都被保留，只有 `None` 使用默认值。',
        starterCode: `def build_cfg(timeout=None, prefix=None):
    return {"timeout": timeout or 30, "prefix": prefix or "app"}`,
        hint: '把两处 `or` 改成基于 `is None` 的条件表达式。',
        solutionCode: `def build_cfg(timeout=None, prefix=None):
    return {
        "timeout": 30 if timeout is None else timeout,
        "prefix": "app" if prefix is None else prefix,
    }

assert build_cfg(0, "") == {"timeout": 0, "prefix": ""}
assert build_cfg() == {"timeout": 30, "prefix": "app"}`,
        answer: '用 `is None` 替代 `or` 判断缺省，确保合法零值 `0` 与空串 `""` 完整保留，只有未提供字段时才使用默认配置。',
      },
    ],
    verifyCommand: `python3 -c 'f = lambda x: "none" if x is None else f"{x}"; assert f(0) == "0" and f("") == "" and f(None) == "none"'`,
  },

  'day-4': {
    goal: '理解默认参数只在定义时求值一次，掌握 `None` 哨兵与保护入参的写法。',
    deepExplanation: [
      '在 Python 中，`def` 是可执行语句。参数表里的默认值只在定义函数时计算一次，并保存在函数对象的 `__defaults__` 元组中。如果把 `tags=[]` 或 `cache={}` 写成默认值，之后每次省略该参数的调用都会拿到同一个对象，前一次写入会悄悄带进下一次调用。',
      '通用写法是用不可变单例 `None` 当哨兵（`tags=None`），在函数体里写 `if tags is None: tags = []`。这样每次缺省调用都会创建独立新列表；同时，若调用方显式传入一个空列表 `[]`，也能和“没传参数”区分开，不会被 `or []` 错误替换成新列表。',
      '还要分清“保护默认状态”与“保护调用方数据”：即便用了 `tags=None`，只要函数直接 `tags.append(tag)`，显式传入的外部列表仍会被原地修改。若函数承诺无副作用，应先写成 `result = [] if tags is None else list(tags)`，追加到副本后再返回。',
    ],
    syntaxNotes: [
      {
        label: '`func.__defaults__`',
        detail: '存放定义阶段算好的位置默认参数元组，解释为何可变默认值跨调用共享。',
      },
      {
        label: '`tags=None` 哨兵',
        detail: '默认值保持不可变，进入函数体后按 `is None` 创建新容器。',
      },
      {
        label: '`list(tags)` 保护入参',
        detail: '需要不改动调用方列表时先复制一份，再向新列表追加。',
      },
    ],
    variants: [
      {
        title: '观测 `__defaults__` 被原地改写',
        scenario: '直观看到坏写法两次调用后，函数对象自身保存的默认列表已经积累了两项。',
        code: `def bad_add(tag, tags=[]):
    tags.append(tag)
    return tags

print(bad_add("vip"))
print(bad_add("rush"))
print(bad_add.__defaults__)`,
        output: `['vip']\n['vip', 'rush']\n(['vip', 'rush'],)`,
        explanation: [
          '默认值列表在 `def` 执行时只创建了一次，两次缺省调用一直在往 `bad_add.__defaults__[0]` 追加。',
        ],
        takeaway: '默认参数只写不可变值；可变容器一律在函数体内新建。',
      },
      {
        title: '保护调用方传入的列表',
        scenario: '在 `tags=None` 基础上先做复制，确保原列表不被追加污染。',
        code: `def with_tag(tag, tags=None):
    result = [] if tags is None else list(tags)
    result.append(tag)
    return result

base = ["member"]
print(with_tag("vip", base))
print(base)`,
        output: `['member', 'vip']\n['member']`,
        explanation: [
          '`list(tags)` 创建了副本，返回新列表的同时完整保留了 `base` 原样。',
        ],
      },
    ],
    commonErrors: [
      {
        title: '可变列表作为默认参数导致串单',
        wrongCode: `def add_tag(tag, tags=[]):
    tags.append(tag)
    return tags

print(add_tag("vip"))
print(add_tag("rush"))`,
        errorOrResult: "第二次输出 `['vip', 'rush']`，上一笔订单的标签泄漏到了下一笔。",
        why: '`tags=[]` 只在函数定义时求值一次，后续缺省调用共用同一个列表对象。',
        fixCode: `def add_tag(tag, tags=None):
    if tags is None:
        tags = []
    tags.append(tag)
    return tags

print(add_tag("vip"))
print(add_tag("rush"))`,
        fixNote: '改用 `None` 哨兵后，每次省略 `tags` 都会创建全新的列表。',
      },
      {
        title: '用 `tags = tags or []` 误断开显式空列表',
        wrongCode: `def append_inplace(tag, tags=None):
    tags = tags or []
    tags.append(tag)
    return tags

existing = []
append_inplace("vip", existing)
print(existing)`,
        errorOrResult: '输出 `[]`，本想原地追加的 `existing` 没有收到 `"vip"`。',
        why: '空列表 `[]` 真假值为假，`existing or []` 创建了新列表，断开了对 `existing` 的引用。',
        fixCode: `def append_inplace(tag, tags=None):
    if tags is None:
        tags = []
    tags.append(tag)
    return tags

existing = []
append_inplace("vip", existing)
print(existing)`,
        fixNote: '若契约是原地追加，`is None` 才会精准保留调用方传入的空列表。',
      },
    ],
    checks: [
      {
        id: 'py-adv-04-1',
        kind: 'predict',
        prompt: '下面代码第二次 `print` 会输出什么？',
        code: `def push(x, acc=[]):
    acc.append(x)
    return acc
print(push(1))
print(push(2))`,
        answer: '[1, 2]',
        explain: '默认列表在定义时只生成一次，两次调用共用同一份 `acc`。',
      },
      {
        id: 'py-adv-04-2',
        kind: 'choice',
        prompt: '函数希望在 `tags` 缺省时新建列表、在显式传入 `existing = []` 时原地追加，应使用哪种判断？',
        options: ['tags = tags or []', 'if not tags: tags = []', 'if tags is None: tags = []', 'def f(tag, tags=[])'],
        answer: 'if tags is None: tags = []',
        explain: '只有 `is None` 能把“未传参”和“显式传空列表”区分开。',
      },
    ],
    practices: [
      {
        level: '读码预测',
        prompt: '说明调用完下方代码后 `shared` 和返回值分别是什么。',
        starterCode: `def append_safe(tag, tags=None):
    tags = tags or []
    tags.append(tag)
    return tags

shared = []
out = append_safe("vip", shared)
print(shared, out)`,
        answer: "`[] ['vip']`。因为 `shared` 是空列表，被 `or []` 替换成了新建列表。",
      },
      {
        level: '动手编写',
        prompt: '编写无副作用函数 `with_tag(tag, tags=None)`：省略参数返回新单元素列表，传入列表时不改动原列表。',
        starterCode: `def with_tag(tag, tags=None):
    # TODO
    ...`,
        hint: '用 `[] if tags is None else list(tags)` 先拿到独立副本。',
        solutionCode: `def with_tag(tag, tags=None):
    result = [] if tags is None else list(tags)
    result.append(tag)
    return result

orig = ["a"]
assert with_tag("b") == ["b"]
assert with_tag("c") == ["c"]
assert with_tag("b", orig) == ["a", "b"]
assert orig == ["a"]`,
        answer: '先按 `is None` 决定新建或复制副本，再 `append` 返回，既隔离缺省调用也保护入参。',
      },
    ],
    verifyCommand: `python3 -c 'def add(t, ts=None): out = [] if ts is None else list(ts); out.append(t); return out; s = ["a"]; assert add("b", s) == ["a", "b"] and s == ["a"] and add("c") == ["c"]'`,
  },

  'day-5': {
    goal: '理清 `try/except/else/finally` 执行顺序，并避开 `finally` 中 `return` 掩盖结果的陷阱。',
    deepExplanation: [
      '四段结构各有明确分工：`try` 只放可能抛异常的最小语句（如字典取值或类型转换），避免扩大捕获面；`except` 精确指名预期异常（如 `KeyError`、`ValueError`）；`else` 仅在 `try` 没抛异常时运行，承载正常后续逻辑；`finally` 无论正常返回、捕获异常还是异常继续冒泡，都保证执行，用于释放资源或记录收尾日志。',
      '在执行顺序上，当 `try`、`except` 或 `else` 遇到 `return` 时，Python 会先把待返回值暂存起来，接着跑完 `finally` 块，最后才真正交回结果。所以把收尾日志写在 `return` 之后永远执行不到，只有放在 `finally` 里才会先打印再返回。',
      '绝对不要在 `finally` 里写 `return`、`break` 或 `continue`。一旦 `finally` 执行了 `return`，前面暂存的返回值乃至尚未捕获的异常都会被静默覆盖，排查故障时连堆栈都消失。此外，脚本演示逻辑应放进 `if __name__ == "__main__":`，防止模块被导入时触发顶层副作用。',
    ],
    syntaxNotes: [
      {
        label: '`try / except / else / finally`',
        detail: '`else` 仅在无异常时执行；`finally` 在所有退出路径返回前必执行。',
      },
      {
        label: '精准捕获异常类型',
        detail: '指名 `KeyError`、`ValueError`，不用裸 `except:` 吞掉编程错误或中断。',
      },
      {
        label: '`if __name__ == "__main__":`',
        detail: '区分直接运行脚本与被其他模块 `import`，避免导入时产生副作用。',
      },
    ],
    variants: [
      {
        title: '跟踪成功与异常两条路径的执行顺序',
        scenario: '清晰打印进入 `try`、`else`/`except`、`finally` 与最终返回值的先后次序。',
        code: `orders = {42: "paid"}

def load(order_id):
    try:
        print(f"try {order_id}")
        status = orders[order_id]
    except KeyError:
        print("except")
        return None
    else:
        print("else")
        return status
    finally:
        print("finally")

print("result:", load(42))
print("result:", load(99))`,
        output: `try 42\nelse\nfinally\nresult: paid\ntry 99\nexcept\nfinally\nresult: None`,
        explanation: [
          '查到 42 走 `try -> else -> finally`，查不到 99 走 `try -> except -> finally`，返回值都在 `finally` 跑完后才交给调用方。',
        ],
        takeaway: '`finally` 总是在真正返回之前执行，适合收尾日志与资源清理。',
      },
      {
        title: '同时精准捕获多种预期异常',
        scenario: '查单并转换折扣金额，只捕获缺键和格式错误，放行其他意外异常。',
        code: `def parse_cents(raw_map, key):
    try:
        return int(raw_map[key])
    except (KeyError, ValueError) as err:
        return f"invalid:{type(err).__name__}"

data = {"a": "0", "b": "oops"}
print(parse_cents(data, "a"), parse_cents(data, "b"), parse_cents(data, "c"))`,
        output: `0 invalid:ValueError invalid:KeyError`,
        explanation: [
          '用异常元组列出所有可预期错误，既避免吞掉意外故障，也方便按类型给出明确反馈。',
        ],
      },
    ],
    commonErrors: [
      {
        title: '在 `finally` 中写 `return` 吞掉返回值与异常',
        wrongCode: `def risky():
    try:
        return 1 / 0
    finally:
        return "ok"

print(risky())`,
        errorOrResult: '输出 `ok`，原本的 `ZeroDivisionError` 被静默吞掉，无任何报错。',
        why: '`finally` 中的 `return` 会强行覆盖此前暂存的返回值或正在传播的异常。',
        fixCode: `def risky():
    try:
        return 1 / 0
    finally:
        print("cleanup")

try:
    risky()
except ZeroDivisionError:
    print("caught ZeroDivisionError")`,
        fixNote: '`finally` 只做清理和记录，把 `return` 留在 `try`/`except`/`else` 里。',
      },
      {
        title: '裸 `except:` 掩盖真正的拼写错误',
        wrongCode: `def parse(text):
    try:
        return int(txet)
    except:
        return 0

print(parse("42"))`,
        errorOrResult: '输出 `0`——参数名拼错成 `txet` 触发 `NameError`，却被静默吞掉。',
        why: '裸 `except:` 会捕获几乎所有异常（含 `NameError`、`KeyboardInterrupt`），严重阻碍排障。',
        fixCode: `def parse(text):
    try:
        return int(text)
    except ValueError:
        return 0

print(parse("42"), parse("bad"))`,
        fixNote: '精准写出 `except ValueError:`，真正的代码缺陷才能立刻暴露。',
      },
    ],
    checks: [
      {
        id: 'py-adv-05-1',
        kind: 'predict',
        prompt: '下面代码两行输出分别是什么？',
        code: `def f():
    try:
        return "paid"
    finally:
        print("checked")
print(f())`,
        answer: '先输出 `checked`，再输出 `paid`。',
        explain: '返回值 `"paid"` 会先暂存，等 `finally` 执行完打印后才真正返回给外层 `print`。',
      },
      {
        id: 'py-adv-05-2',
        kind: 'choice',
        prompt: '当 `try` 抛出未捕获的 `ZeroDivisionError`，但 `finally` 里执行了 `return "ok"`，调用方会看到什么？',
        options: ['抛出 ZeroDivisionError', '返回 "ok"，异常被静默吞掉', '先返回 "ok" 再抛异常', '语法报错'],
        answer: '返回 "ok"，异常被静默吞掉',
        explain: '`finally` 中的 `return` 会丢弃待传播的异常并直接返回自身的值。',
      },
    ],
    practices: [
      {
        level: '读码预测',
        prompt: '写下下方调用 `probe(0)` 的完整输出顺序。',
        starterCode: `def probe(n):
    try:
        val = 10 // n
    except ZeroDivisionError:
        print("err")
        return -1
    else:
        print("ok")
        return val
    finally:
        print("done")
print(probe(0))`,
        answer: '依次打印 `err`、`done`、`-1`。先捕获异常，返回前执行 `finally`，最后打印返回值。',
      },
      {
        level: '改错调试',
        prompt: '修复下方函数：去掉 `finally` 里的 `return` 并收窄宽泛的异常捕获类型。',
        starterCode: `def get_price(prices, sku):
    try:
        return int(prices[sku])
    except:
        return None
    finally:
        return -1`,
        hint: '保留预期异常 `(KeyError, ValueError)`，并让 `finally` 只负责清理或日志。',
        solutionCode: `def get_price(prices, sku, logs=None):
    try:
        val = int(prices[sku])
    except (KeyError, ValueError):
        return None
    else:
        return val
    finally:
        if logs is not None:
            logs.append(sku)

seen = []
assert get_price({"a": "12"}, "a", seen) == 12
assert get_price({"a": "x"}, "a", seen) is None
assert get_price({"a": "12"}, "b", seen) is None
assert seen == ["a", "a", "b"]`,
        answer: '收窄异常元组并删除 `finally` 中的 `return`，确保正常值、缺省值和异常语义各自清晰。',
      },
    ],
    verifyCommand: `python3 -c 'def f(d, k):
    try:
        return d[k]
    except KeyError:
        return None
    finally:
        print("checked", k)
assert f({42: "paid"}, 42) == "paid" and f({42: "paid"}, 99) is None'`,
  },
};

import type { TopicEnrichment } from '../enrich';
import type { ModuleProjectLab } from '../types';

export const pyMod2Lab: ModuleProjectLab = {
  title: '实验：流式日志过滤、订单模型与自动化测试',
  scenario:
    '把本模块的拷贝隔离、生成器按行过滤、`@dataclass` 订单模型、保留元信息的计时装饰器与自动化测试串进同一个本地目录，完成从日志读取到断言核对的闭环。',
  steps: [
    '新建目录 `order_log_lab/` 与样本文件 `orders.log`，写入 4 行测试记录（如 `41,1200,茶`、`bad_line`、`42,1500,牛奶`、`43,800,面包`）。',
    '新建 `models.py`，定义 `@dataclass class Order`，字段含 `id: int`、`amount_cents: int` 与 `items: list[str] = field(default_factory=list)`，并提供只读 `@property def amount_yuan(self) -> float`。',
    '在 `pipeline.py` 中编写生成器 `iter_orders(path: str)`，在 `with open(path, encoding="utf-8") as f:` 内逐行解析、跳过坏行并 `yield Order(...)`；编写 `clone_with_item(order: Order, item: str) -> Order`，用 `deepcopy` 隔离原订单后再追加商品。',
    '编写 `@timed` 装饰器并用 `@wraps(fn)` 保留函数名与文档字符串，用 `time.perf_counter()` 统计耗时并挂在汇总函数 `summarize(path: str) -> tuple[int, float]` 上。',
    '新建 `test_pipeline.py`，用 `@pytest.fixture` 准备临时日志（配合 `tmp_path`），用 `@pytest.mark.parametrize` 覆盖多组金额换算，断言深拷贝不污染原订单、同一生成器读两遍第二次为空、坏行被跳过且 `summarize.__name__ == "summarize"`。',
    '运行 `pytest -q` 与 `mypy models.py pipeline.py`；若本机未安装第三方工具，可用 `python3` 执行同逻辑 `assert` 脚本核对全部行为。',
  ],
  verify:
    '坏行被跳过且不中断读取；两张订单的 `items` 互不串改；副本追加商品后原订单保持原样；同一生成器第二次 `list()` 返回 `[]`；`summarize.__name__` 仍为 `"summarize"`；`pytest -q` 或 `python3` 断言脚本退出码为 0。',
};

export const pyMod2Enrich: Readonly<Record<string, TopicEnrichment>> = {
  'day-8': {
    goal: '分清引用赋值、浅拷贝与深拷贝的复制边界，并避开循环闭包延迟绑定带来的共享陷阱。',
    deepExplanation: [
      'Python 变量与容器槽位存的都是对象引用。`draft = order.copy()` 只新建外层字典，内层 `items` 仍与原订单指向同一个列表：调用 `draft["items"].append("奶")` 会原地改动共享列表，双方同时变化；而 `draft["note"] = "冰"` 仅替换草稿字典的键值指向，不会波及原订单。',
      '`copy.deepcopy()` 递归克隆嵌套可变对象，并用内部 `memo` 表记录已复制对象以防止循环引用死锁。它的内存与耗时高于浅拷贝，且无法克隆文件句柄或锁等外部资源，因此只应对需要隔离快照的嵌套数据使用。',
      '另一种隐蔽共享发生在循环创建闭包时。`[lambda: i for i in range(3)]` 让三个函数共同引用同一个变量槽位 `i`，而非保存当轮数值；循环结束时 `i` 停在 `2`，之后调用每个函数都读到 `2`。将当前值写成默认参数 `lambda i=i: i` 可在定义当轮冻结绑定。',
    ],
    syntaxNotes: [
      {
        label: 'dict.copy() / lst[:]',
        detail: '仅复制最外层容器，嵌套列表或字典仍与原对象共享引用。',
      },
      {
        label: 'copy.deepcopy(obj)',
        detail: '递归复制可变子对象并借助 memo 表防环，适合生成独立备份。',
      },
      {
        label: 'lambda i=i: i',
        detail: '默认参数在函数定义当轮求值，可消除循环闭包的延迟绑定。',
      },
    ],
    variants: [
      {
        title: '浅拷贝、深拷贝与键重新绑定',
        scenario: '同时对比原地修改内层列表、替换外层键与深拷贝备份的差异。',
        code: `from copy import deepcopy

order = {"items": ["茶"], "note": "热"}
shallow = order.copy()
deep = deepcopy(order)

shallow["items"].append("奶")
shallow["note"] = "冰"
deep["items"].append("糖")

print(order)
print(shallow)
print(deep)
print(shallow["items"] is order["items"], deep["items"] is order["items"])`,
        output:
          "{'items': ['茶', '奶'], 'note': '热'}\n{'items': ['茶', '奶'], 'note': '冰'}\n{'items': ['茶', '糖'], 'note': '热'}\nTrue False",
        explanation: [
          '`is` 比较对象身份：浅拷贝的 `items` 与原订单同一身份，深拷贝则完全独立。',
        ],
        takeaway: '判断会不会串改，先问这行代码是在改对象本身，还是在改容器槽位指向。',
      },
      {
        title: '循环闭包延迟绑定 vs 默认参数冻结',
        scenario: '在循环里批量生成回调，核对两种写法调用时的返回值。',
        code: `late = [lambda: i for i in range(3)]
bound = [lambda i=i: i for i in range(3)]

print([fn() for fn in late])
print([fn() for fn in bound])`,
        output: '[2, 2, 2]\n[0, 1, 2]',
        explanation: [
          '延迟绑定函数在调用时才查外层 `i`；`i=i` 把每轮整数提前固定成局部默认参数。',
        ],
      },
    ],
    commonErrors: [
      {
        title: '用乘号复制嵌套列表',
        wrongCode: `grid = [[0] * 2] * 3
grid[0][1] = 9
print(grid)`,
        errorOrResult: '[[0, 9], [0, 9], [0, 9]]',
        why: '`* 3` 只复制同一内层列表的引用三次，改动任一行都会同步反映到三行。',
        fixCode: `grid = [[0] * 2 for _ in range(3)]
grid[0][1] = 9
print(grid)`,
        fixNote: '列表推导式每轮都新建一个独立列表，互不影响（输出 `[[0, 9], [0, 0], [0, 0]]`）。',
      },
      {
        title: '循环中创建无默认参数的 lambda',
        wrongCode: `fns = [lambda: i for i in range(3)]
print([fn() for fn in fns])`,
        errorOrResult: '[2, 2, 2]',
        why: '三个回调共享循环变量 `i`，执行时循环早已结束，`i` 固定为 `2`。',
        fixCode: `fns = [lambda i=i: i for i in range(3)]
print([fn() for fn in fns])`,
        fixNote: '通过默认参数 `i=i` 捕获每轮值，调用结果恢复为 `[0, 1, 2]`。',
      },
    ],
    checks: [
      {
        id: 'py-adv-06-1',
        kind: 'choice',
        prompt: '执行 `b = a.copy()`（`a = {"items": ["茶"]}`）后，哪种操作会影响 `a["items"]`？',
        options: ['b["items"] = ["奶"]', 'b["items"].append("奶")', 'b["note"] = "冰"', 'del b["items"]'],
        answer: 'b["items"].append("奶")',
        explain: '只有原地修改共享列表会波及原订单；其余操作只改 `b` 字典自身的键映射。',
      },
      {
        id: 'py-adv-06-2',
        kind: 'predict',
        prompt: '执行 `fns = [lambda: n for n in (10, 20)]` 后，`[f() for f in fns]` 输出什么？',
        answer: '[20, 20]',
        explain: '两个闭包共享变量 `n`，调用时循环已结束，统一读到末值 `20`。',
      },
    ],
    practices: [
      {
        level: '读码预测',
        prompt: '说明 `d1 = {"x": [1]}; d2 = d1.copy(); d2["x"] = [2]; d2["x"].append(3)` 后 `d1` 的值。',
        answer: "`{'x': [1]}`。`d2[\"x\"] = [2]` 先断开了引用共享，随后的 `append(3)` 只改新列表。",
      },
      {
        level: '动手编写',
        prompt: '写函数 `add_gift(order, gift)`，在不修改原订单任何嵌套列表的前提下返回追加赠品后的新订单。',
        starterCode: `from copy import deepcopy

def add_gift(order: dict, gift: str) -> dict:
    # TODO: 返回独立副本并追加赠品
    ...`,
        hint: '先对 `order` 调用 `deepcopy`，再向副本的 `items` 列表追加 `gift`。',
        solutionCode: `from copy import deepcopy

def add_gift(order: dict, gift: str) -> dict:
    copied = deepcopy(order)
    copied["items"].append(gift)
    return copied`,
        answer: '先深拷贝再修改副本列表并返回，确保原订单嵌套结构保持不变。',
        verifyCriteria: ['`add_gift(o, "奶")["items"]` 含 `"奶"`', '原订单 `o["items"]` 未变'],
      },
    ],
    verifyCommand: `python3 -c 'from copy import deepcopy; o={"items":["茶"]}; d=deepcopy(o); d["items"].append("奶"); assert o["items"]==["茶"] and d["items"]==["茶","奶"]; fns=[lambda i=i: i for i in range(3)]; assert [f() for f in fns]==[0,1,2]; print("OK")'`,
  },

  'day-9': {
    goal: '理解迭代器协议与生成器惰性求值，掌握流式读取的内存优势与单次遍历限制。',
    deepExplanation: [
      '实现 `__iter__` 的对象是可迭代对象；同时实现 `__iter__`（返回自身）和 `__next__` 的则是迭代器。`for` 循环底层先调用 `iter()` 获取迭代器，再反复执行 `next()` 直到捕获 `StopIteration`。',
      '函数体只要出现 `yield` 就会变成生成器函数。调用它只返回一个暂停在入口处的生成器对象，每次 `next()` 运行到 `yield` 即产出当前项并保存栈帧现场。处理大日志时只需常驻当前一行，内存占用远低于先拼好整个列表。',
      '生成器只能单向前进，不能倒带也没有长度。一旦被 `list()`、`sum()` 或 `for` 消耗殆尽，再次遍历只会立刻触发 `StopIteration` 返回空结果。需要多遍扫描或随机下标访问时，应先转为元组或列表，或重新调用生成器函数。',
    ],
    syntaxNotes: [
      {
        label: '__iter__ / __next__',
        detail: '迭代器双方法契约：前者返回自身，后者产出下一项或抛出 `StopIteration`。',
      },
      {
        label: '(x for x in src)',
        detail: '生成器表达式采用圆括号语法，按需惰性计算而非一次性分配整张列表。',
      },
      {
        label: 'next(gen, default)',
        detail: '提供默认值可在耗尽时返回兜底结果，避免直接触发 `StopIteration`。',
      },
    ],
    variants: [
      {
        title: '手工推进与重新创建生成器',
        scenario: '验证生成器是自身的迭代器，并演示耗尽后的默认值与重新遍历。',
        code: `def order_ids():
    yield 41
    yield 42

gen = order_ids()
print(iter(gen) is gen)
print(next(gen))
print(next(gen))
print(next(gen, "已耗尽"))
print(list(order_ids()))`,
        output: 'True\n41\n42\n已耗尽\n[41, 42]',
        explanation: [
          '`iter(gen) is gen` 为 `True` 说明生成器直接实现了迭代器协议；重调 `order_ids()` 才会得到新流。',
        ],
      },
      {
        title: '流式过滤与内存体积对比',
        scenario: '对比相同数据规模下生成器与列表对象本身占用的内存，并流式汇总金额。',
        code: `import sys

nums_list = [n for n in range(1000)]
nums_gen = (n for n in range(1000))
print(sys.getsizeof(nums_gen) < sys.getsizeof(nums_list))

lines = ["41,1200", "bad", "42,800"]
amounts = (int(line.split(",")[1]) for line in lines if "," in line)
print(sum(amounts))`,
        output: 'True\n2000',
        explanation: [
          '生成器只存执行帧和游标，不会把全部元素同时留在内存里。',
        ],
        takeaway: '只读一遍的大数据管道优先用生成器表达式或 `yield` 函数串联。',
      },
    ],
    commonErrors: [
      {
        title: '同一生成器连续做两次聚合',
        wrongCode: `nums = (n for n in (10, 20, 30))
print(sum(nums))
print(max(nums))`,
        errorOrResult: 'ValueError: max() iterable argument is empty',
        why: '`sum(nums)` 已把生成器消耗为空，随后的 `max(nums)` 拿不到任何元素。',
        fixCode: `nums = tuple(n for n in (10, 20, 30))
print(sum(nums))
print(max(nums))`,
        fixNote: '数据量可控且要多遍聚合时，先落成不可变 `tuple` 再依次计算。',
      },
      {
        title: '对生成器直接调用 len()',
        wrongCode: `gen = (n for n in range(3))
print(len(gen))`,
        errorOrResult: "TypeError: object of type 'generator' has no len()",
        why: '惰性流尚未算出全部元素，也不提前保存总个数。',
        fixCode: `gen = (n for n in range(3))
print(sum(1 for _ in gen))`,
        fixNote: '需要计数可用 `sum(1 for _ in gen)`；注意这同样会耗尽该生成器。',
      },
    ],
    checks: [
      {
        id: 'py-adv-07-1',
        kind: 'choice',
        prompt: '迭代器耗尽后再次调用 `next(it)`（未传默认值）会发生什么？',
        options: ['返回 None', '自动从头开始', '抛出 StopIteration', '返回空列表 []'],
        answer: '抛出 StopIteration',
        explain: 'Python 用 `StopIteration` 协议信号通知 `for` 循环遍历已结束。',
      },
      {
        id: 'py-adv-07-2',
        kind: 'predict',
        prompt: '执行 `g = (x for x in [1, 2, 3]); next(g); print(list(g))` 输出什么？',
        answer: '[2, 3]',
        explain: '先执行的 `next(g)` 已取走 `1`，`list(g)` 从停住的位置继续消费剩余元素。',
      },
    ],
    practices: [
      {
        level: '读码预测',
        prompt: '若 `g = (x for x in [5, 6])`，连续执行 `print(sum(g))` 与 `print(list(g))` 会打印什么？',
        answer: '先打印 `11`，再打印 `[]`。第一次 `sum(g)` 已将生成器耗尽。',
      },
      {
        level: '动手编写',
        prompt: '写生成器 `parse_amounts(lines)`：逐行过滤含逗号的合法行，产出逗号后转成整数的金额，忽略坏行。',
        starterCode: `def parse_amounts(lines):
    # TODO: 逐行 yield 整数金额
    ...`,
        hint: '用 `for line in lines:` 拆分成两部分并配合 `try/except ValueError` 跳过非数字。',
        solutionCode: `def parse_amounts(lines):
    for line in lines:
        if "," not in line:
            continue
        _, raw = line.split(",", 1)
        try:
            yield int(raw.strip())
        except ValueError:
            continue`,
        answer: '逐行解析并仅对合法数字执行 `yield`，异常行直接跳过。',
        verifyCriteria: ['`list(parse_amounts(["a,10", "bad", "b,x", "c,20"])) == [10, 20]`', '返回值为生成器对象'],
      },
    ],
    verifyCommand: `python3 -c 'g=(x*2 for x in range(3)); assert list(g)==[0,2,4] and list(g)==[]; print("OK")'`,
  },

  'day-10': {
    goal: '用 `@dataclass` 正确隔离实例可变字段，并分清 `@property` 计算属性与普通方法的适用边界。',
    deepExplanation: [
      '`@dataclass` 依据类体注解自动生成 `__init__`、`__repr__` 与按字段值比较的 `__eq__`，减少样板代码。加上 `frozen=True` 可拦截字段直接重赋值，但仍不阻止修改嵌套列表内部元素；字段类型注解同样不在运行时自动强校验。',
      '普通类里把 `items = []` 写在类体下会导致所有实例共享同一个列表。`@dataclass` 会提前拦下这种错误，直接抛出 `ValueError`；正确做法是使用 `field(default_factory=list)`，保证每次创建订单都新建独立列表。',
      '`@property` 把零参、廉价且无副作用的换算伪装成属性读取，既减少调用括号又避免存两份可能失步的金额字段。一旦操作需要传参、涉及文件或网络 I/O、耗时较长或改变对象状态，就应写成普通方法，显式提示调用成本。',
    ],
    syntaxNotes: [
      {
        label: 'field(default_factory=list)',
        detail: '每次实例化时调用工厂函数，为可变字段分配彼此独立的容器。',
      },
      {
        label: '@dataclass(frozen=True)',
        detail: '阻止直接重赋值字段并保留值相等比较，但不深层冻结可变容器内部。',
      },
      {
        label: '@property',
        detail: '把零参计算包装为只读属性；未定义 setter 时赋值会抛 `AttributeError`。',
      },
    ],
    variants: [
      {
        title: '用 default_factory 隔离两张订单',
        scenario: '创建两张订单并只给第一张加商品，验证列表独立且计算属性随字段更新。',
        code: `from dataclasses import dataclass, field

@dataclass
class Order:
    id: int
    amount_cents: int
    items: list[str] = field(default_factory=list)

    @property
    def amount_yuan(self) -> float:
        return self.amount_cents / 100

a = Order(1, 1200)
b = Order(2, 500)
a.items.append("茶")
print(a.items, b.items)
print(a.amount_yuan)`,
        output: "['茶'] []\n12.0",
        explanation: [
          '每次 `Order(...)` 都会重新执行 `list()`，因此 `a.items` 与 `b.items` 互不串改。',
        ],
      },
      {
        title: '只读数据类：属性 vs 方法',
        scenario: '无参换算用 `@property`，带折扣参数的计算用普通方法。',
        code: `from dataclasses import dataclass

@dataclass(frozen=True)
class Receipt:
    id: int
    amount_cents: int

    @property
    def amount_yuan(self) -> float:
        return self.amount_cents / 100

    def after_discount(self, off_cents: int) -> int:
        return max(0, self.amount_cents - off_cents)

r1 = Receipt(42, 1200)
r2 = Receipt(42, 1200)
print(r1 == r2, r1.amount_yuan, r1.after_discount(200))`,
        output: 'True 12.0 1000',
        explanation: [
          '`@dataclass` 自动按字段生成值相等比较，因此内容相同的两张小票 `r1 == r2` 为 `True`。',
        ],
        takeaway: '零参廉价派生值用 `@property`，带参数或有副作用的动作写成方法。',
      },
    ],
    commonErrors: [
      {
        title: '在 dataclass 里直接写可变默认列表',
        wrongCode: `from dataclasses import dataclass

@dataclass
class Order:
    id: int
    items: list[str] = []`,
        errorOrResult:
          "ValueError: mutable default <class 'list'> for field items is not allowed: use default_factory",
        why: '`@dataclass` 拒绝在类属性上直接挂可变默认值，防止所有订单共用同一列表。',
        fixCode: `from dataclasses import dataclass, field

@dataclass
class Order:
    id: int
    items: list[str] = field(default_factory=list)

print(Order(1).items is Order(2).items)`,
        fixNote: '改用 `field(default_factory=list)`，输出 `False` 证明两张订单各有独立列表。',
      },
      {
        title: '直接给只读 @property 赋值',
        wrongCode: `from dataclasses import dataclass

@dataclass
class Order:
    amount_cents: int

    @property
    def amount_yuan(self) -> float:
        return self.amount_cents / 100

Order(1200).amount_yuan = 20.0`,
        errorOrResult: "AttributeError: property 'amount_yuan' of 'Order' object has no setter",
        why: '只读 `@property` 没有配置 setter，不允许反向覆写派生结果。',
        fixCode: `from dataclasses import dataclass

@dataclass
class Order:
    amount_cents: int

    @property
    def amount_yuan(self) -> float:
        return self.amount_cents / 100

order = Order(1200)
order.amount_cents = 2000
print(order.amount_yuan)`,
        fixNote: '应修改源字段 `amount_cents`，再读取派生属性得到 `20.0`。',
      },
    ],
    checks: [
      {
        id: 'py-adv-08-1',
        kind: 'choice',
        prompt: '哪种场景最适合写成普通方法而非 `@property`？',
        options: ['把 `amount_cents` 除以 100', '拼接姓和名', '发 HTTP 请求校验库存', '判断 `items` 是否为空'],
        answer: '发 HTTP 请求校验库存',
        explain: '网络 I/O 耗时长且可能失败，写成普通方法能提醒调用者它不是廉价字段读取。',
      },
      {
        id: 'py-adv-08-2',
        kind: 'predict',
        prompt: '在 `@dataclass` 字段里写 `tags: set[str] = set()`，类定义阶段会怎样？',
        answer: '立即抛出 `ValueError`，提示可变默认值须改用 `default_factory`。',
        explain: '不仅 `list`，`dict` 和 `set` 等可变容器默认值都会被 `@dataclass` 拒绝。',
      },
    ],
    practices: [
      {
        level: '改错调试',
        prompt: '修正下面数据类定义，使每张订单拥有独立 `items` 列表并提供总价（元）只读属性。',
        starterCode: `from dataclasses import dataclass

@dataclass
class Order:
    id: int
    unit_cents: int
    items: list[str] = []`,
        hint: '导入 `field`，改用 `field(default_factory=list)`，再新增 `@property def total_yuan`。',
        solutionCode: `from dataclasses import dataclass, field

@dataclass
class Order:
    id: int
    unit_cents: int
    items: list[str] = field(default_factory=list)

    @property
    def total_yuan(self) -> float:
        return (self.unit_cents * len(self.items)) / 100`,
        answer: '用 `default_factory` 隔离列表，用 `@property` 动态计算总价。',
        verifyCriteria: ['类定义不抛 `ValueError`', '空订单 `total_yuan == 0.0`'],
      },
      {
        level: '动手编写',
        prompt: '编写 `frozen=True` 的 `LineItem(name, price_cents, qty)` 数据类，提供 `subtotal_cents` 只读属性和 `with_qty(new_qty)` 方法返回新实例。',
        answer: '`subtotal_cents` 返回 `self.price_cents * self.qty`；`with_qty` 返回新的 `LineItem` 实例而不改原对象。',
        verifyCriteria: ['不可直接修改 `item.qty`', '`with_qty` 保留原对象不变'],
      },
    ],
    verifyCommand: `python3 -c 'from dataclasses import field, make_dataclass; O=make_dataclass("O",[("id",int),("items",list[str],field(default_factory=list))]); a,b=O(1),O(2); a.items.append("茶"); assert b.items==[]; print("OK")'`,
  },

  'day-11': {
    goal: '掌握 `@functools.wraps` 装饰器叠放顺序，以及上下文管理器 `__enter__`/`__exit__` 的异常安全清理。',
    deepExplanation: [
      '装饰器是接收函数并返回包装函数的可调用对象。多层叠放时，定义阶段自下而上依次包裹（`@outer` 在 `@inner` 上方等价于 `outer(inner(fn))`）；调用阶段则先进入外层包装、再进内层和原函数，最后逆序退出。加上 `@functools.wraps(fn)` 会复制 `__name__`、`__doc__` 与 `__wrapped__`，防止日志和框架反射丢失元数据。',
      '上下文管理器用 `__enter__` 和 `__exit__(exc_type, exc_val, exc_tb)` 约定资源生命周期。进入 `with` 时执行 `__enter__`，其返回值绑定给 `as` 目标；离开代码块时无论正常返回还是抛错，`__exit__` 都会执行，可靠关闭文件、锁或数据库连接。',
      '必须留意 `__exit__` 的返回值：返回假值（含默认的 `None`）时异常继续向外抛出，调用方能及时发现错误；一旦返回 `True` 就会吞掉当前异常，极易让故障悄无声息。简单成对清理也可用 `contextlib.contextmanager` 配 `try ... yield ... finally` 实现。',
    ],
    syntaxNotes: [
      {
        label: '@wraps(fn)',
        detail: '将原函数名、文档、注解及 `__wrapped__` 复制到包装函数，保护调试与反射。',
      },
      {
        label: '__enter__ / __exit__',
        detail: '进入 `with` 时借出资源，退出时无论是否发生异常都保证执行释放。',
      },
      {
        label: '__exit__ 返回值',
        detail: '返回 `False`/`None` 保留异常传播；返回 `True` 会抑制异常，务必慎用。',
      },
    ],
    variants: [
      {
        title: '双层装饰器调用顺序与元数据保留',
        scenario: '验证 `@outer` 与 `@inner` 的进出顺序，以及 `@wraps` 对 `__name__` 和 `__doc__` 的保护。',
        code: `from functools import wraps

def outer(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        print("outer:before")
        res = fn(*args, **kwargs)
        print("outer:after")
        return res
    return wrapper

def inner(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        print("inner:before")
        res = fn(*args, **kwargs)
        print("inner:after")
        return res
    return wrapper

@outer
@inner
def greet(name: str) -> str:
    """返回问候语。"""
    return f"你好，{name}"

print(greet("小茶"))
print(greet.__name__, greet.__doc__)`,
        output:
          'outer:before\ninner:before\ninner:after\nouter:after\n你好，小茶\ngreet 返回问候语。',
        explanation: [
          '执行像剥洋葱：先 `outer:before`、`inner:before`，原函数返回后再先 `inner:after`、`outer:after`。',
        ],
      },
      {
        title: '自定义上下文管理器的异常清理',
        scenario: '`with` 内部抛错时仍执行 `__exit__`，返回 `False` 让异常继续向外传播。',
        code: `class Guard:
    def __enter__(self):
        print("enter")
        return self

    def __exit__(self, exc_type, exc_val, exc_tb):
        print("exit:", exc_type.__name__ if exc_type else None)
        return False

try:
    with Guard():
        print("work")
        raise ValueError("bad input")
except ValueError as err:
    print("caught:", err)`,
        output: 'enter\nwork\nexit: ValueError\ncaught: bad input',
        explanation: [
          '`__exit__` 先收到异常类型并完成收尾，随后才进入外层 `except` 分支。',
        ],
        takeaway: '资源释放放在 `__exit__` 或 `finally` 中，并避免无意吞掉异常。',
      },
    ],
    commonErrors: [
      {
        title: '手写装饰器漏加 @wraps(fn)',
        wrongCode: `def log_call(fn):
    def wrapper(*args, **kwargs):
        return fn(*args, **kwargs)
    return wrapper

@log_call
def read_note():
    """读取备注。"""
    return "少糖"

print(read_note.__name__, read_note.__doc__)`,
        errorOrResult: 'wrapper None',
        why: '返回的新函数覆盖了原函数的名字和文档字符串，排错与框架自省都会失真。',
        fixCode: `from functools import wraps

def log_call(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        return fn(*args, **kwargs)
    return wrapper

@log_call
def read_note():
    """读取备注。"""
    return "少糖"

print(read_note.__name__, read_note.__doc__)`,
        fixNote: '补上 `@wraps(fn)` 后恢复为 `read_note 读取备注。`。',
      },
      {
        title: '在 __exit__ 中返回 True 静默吞异常',
        wrongCode: `class SilentGuard:
    def __enter__(self):
        return self
    def __exit__(self, exc_type, exc_val, exc_tb):
        return True

with SilentGuard():
    raise RuntimeError("写入失败")
print("程序假装正常继续")`,
        errorOrResult: '程序假装正常继续',
        why: '返回真值会拦截 `with` 块内抛出的所有异常，故障被直接掩盖。',
        fixCode: `class SafeGuard:
    def __enter__(self):
        return self
    def __exit__(self, exc_type, exc_val, exc_tb):
        return False

with SafeGuard():
    raise RuntimeError("写入失败")`,
        fixNote: '默认返回 `False` 或省略返回值，让异常正常上报给调用层处理。',
      },
    ],
    checks: [
      {
        id: 'py-adv-09-1',
        kind: 'choice',
        prompt: '`@a` 写在 `@b` 上方并修饰 `f`，等价于哪种写法？',
        options: ['f = b(a(f))', 'f = a(b(f))', 'f = a(f) + b(f)', '只执行 @a 忽略 @b'],
        answer: 'f = a(b(f))',
        explain: '靠近 `def` 的装饰器先包裹原函数，外层装饰器再包裹内层返回的新函数。',
      },
      {
        id: 'py-adv-09-2',
        kind: 'predict',
        prompt: '若 `__exit__` 在打印 `"closed"` 后返回 `True`，`with` 块内抛出的 `KeyError` 会中断程序吗？',
        answer: '不会。`KeyError` 会被上下文管理器抑制，程序继续执行 `with` 之后的语句。',
        explain: '只有明确只吞掉预期异常时才应返回 `True`，常规清理应返回 `False`。',
      },
    ],
    practices: [
      {
        level: '读码预测',
        prompt: '在 `with` 块内先执行 `return 42`（无异常），`__exit__` 还会运行吗？三个参数是什么？',
        answer: '仍会运行。正常退出时 `exc_type`、`exc_val`、`exc_tb` 全部为 `None`。',
      },
      {
        level: '动手编写',
        prompt: '编写装饰器 `count_calls(fn)`，保留原函数元数据，并在 `wrapper.calls` 属性上累计调用次数。',
        starterCode: `from functools import wraps

def count_calls(fn):
    # TODO: 统计并暴露 calls 计数
    ...`,
        hint: '在 `@wraps(fn)` 定义的 `wrapper` 上初始化 `wrapper.calls = 0`，每次调用前自增 1。',
        solutionCode: `from functools import wraps

def count_calls(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        wrapper.calls += 1
        return fn(*args, **kwargs)
    wrapper.calls = 0
    return wrapper`,
        answer: '使用 `@wraps(fn)` 并在包装函数属性上累加调用次数。',
        verifyCriteria: ['`fn.__name__` 保持原名', '调用 3 次后 `fn.calls == 3`'],
      },
    ],
    verifyCommand: `python3 -c 'from functools import wraps; d=lambda f: wraps(f)(lambda *a,**k: f(*a,**k)); f=d(lambda: 1); assert f.__name__=="<lambda>"; print("OK")'`,
  },

  'day-12': {
    goal: '分清运行时类型擦除与静态检查器的分工，并掌握 `pytest` 的 fixture 与参数化测试写法。',
    deepExplanation: [
      'Python 的类型注解默认遵循运行时擦除：`price: int -> int` 只会被记录进 `__annotations__` 元数据，解释器不会自动拦截 `subtotal("12")`，反而按字符串规则重复两次得到 `"1212"`。要提前发现错配，需要把静态检查器 `mypy` 或 `pyright` 接进开发与 CI 流程，或用 Pydantic 在数据入口做显式校验。',
      '单靠裸 `assert` 很难定位复杂失败，切忌把它当作业务校验——以 `python -O` 运行时解释器会跳过所有 `assert` 语句。自动化测试应交给 `pytest`，它自动发现 `test_*` 用例，并在断言失败时展开左右两侧实际值。',
      '`@pytest.fixture` 用于集中准备临时文件、数据库会话或样本对象，搭配 `yield` 即可在每条用例结束后自动清理。`@pytest.mark.parametrize` 把多组输入和预期收拢到同一个测试函数中，每组独立统计结果，新增边界值只需补一行参数。',
    ],
    syntaxNotes: [
      {
        label: 'mypy / pyright',
        detail: '离线静态分析注解一致性，在代码执行前就能捕获参数与返回类型错配。',
      },
      {
        label: '@pytest.fixture',
        detail: '注入可复用的前置数据或临时资源；配合 `yield` 自动执行收尾清理。',
      },
      {
        label: '@pytest.mark.parametrize',
        detail: '用多组输入与预期驱动同一测试函数，报错时会精确标注失败的用例组。',
      },
    ],
    variants: [
      {
        title: '查看注解元数据与运行时边界转换',
        scenario: '确认函数注解只存放在 `__annotations__`，运行时不阻止字符串进入。',
        code: `def subtotal(price: int) -> int:
    return price * 2

print(subtotal.__annotations__)
print(subtotal(12))
print(subtotal("12"))
assert subtotal(int("12")) == 24`,
        output: "{'price': <class 'int'>, 'return': <class 'int'>}\n24\n1212",
        explanation: [
          '只有在输入边界显式 `int("12")` 转换后，业务函数才能按整数契约工作。',
        ],
        takeaway: '注解负责静态协作与编辑器提示，边界转换和校验须由代码显式完成。',
      },
      {
        title: 'pytest fixture 与参数化测试骨架',
        scenario: '展示如何把重复断言收拢成可维护的单元测试（需本机安装 `pytest` 后运行）。',
        code: `import pytest

def subtotal(price: int) -> int:
    return price * 2

@pytest.fixture
def base_price() -> int:
    return 12

@pytest.mark.parametrize("price, expected", [(0, 0), (12, 24), (50, 100)])
def test_subtotal(price: int, expected: int) -> None:
    assert subtotal(price) == expected

def test_with_fixture(base_price: int) -> None:
    assert subtotal(base_price) == 24`,
        effect: '运行 `pytest -q` 会分别执行 4 条独立测试：3 组参数化输入与 1 条 fixture 用例。',
        explanation: [
          '任何一组参数失败时，其余组合仍会照常跑完并分别给出差异报告。',
        ],
      },
    ],
    commonErrors: [
      {
        title: '用 assert 代替业务参数校验',
        wrongCode: `def charge(cents: int) -> int:
    assert cents > 0, "金额必须大于 0"
    return cents

print(charge(-100))`,
        errorOrResult: '在 `python3 -O` 下直接输出 `-100`，断言被静默跳过',
        why: '优化模式 `-O` 会移除全部 `assert` 字节码，不能承担生产输入防御。',
        fixCode: `def charge(cents: int) -> int:
    if cents <= 0:
        raise ValueError("金额必须大于 0")
    return cents

charge(-100)`,
        fixNote: '业务边界一律用 `if ... raise ValueError(...)`，在 `-O` 模式下同样生效。',
      },
      {
        title: '误以为类型注解会触发运行报错',
        wrongCode: `def subtotal(price: int) -> int:
    return price * 2

print(subtotal("12"))`,
        errorOrResult: '1212',
        why: 'CPython 运行时不强制检查函数注解，字符串乘 2 会静默重复文本。',
        fixCode: `def subtotal(price: int) -> int:
    return price * 2

raw = "12"
print(subtotal(int(raw)))`,
        fixNote: '在解析入口显式做 `int(raw)` 转换，同时配 `mypy`/`pyright` 做静态拦截。',
      },
    ],
    checks: [
      {
        id: 'py-adv-10-1',
        kind: 'choice',
        prompt: '哪种工具能在不执行业务函数的情况下拦截 `subtotal("12")` 的类型错配？',
        options: ['assert', 'mypy / pyright', 'print(type(x))', 'python3 -O'],
        answer: 'mypy / pyright',
        explain: '静态类型检查器只分析源码注解与调用关系，可在提交或 CI 阶段提前报警。',
      },
      {
        id: 'py-adv-10-2',
        kind: 'predict',
        prompt: '使用 `python3 -O` 运行含 `assert x > 0`（`x = -1`）的脚本会报错吗？',
        answer: '不会。`-O` 优化模式会跳过所有 `assert` 语句，不会抛出 `AssertionError`。',
        explain: '因此 `assert` 只适合测试和开发期不变量检查，不适合正式参数校验。',
      },
    ],
    practices: [
      {
        level: '读码预测',
        prompt: '如果参数化测试有 4 组元组，第 2 组失败，第 3 和第 4 组还会继续执行吗？',
        answer: '会继续执行。`pytest` 把每组参数展开为独立测试项，分别汇报通过或失败。',
      },
      {
        level: '动手编写',
        prompt: '给函数 `to_yuan(cents: int) -> float` 写出带 `@pytest.mark.parametrize` 的测试，覆盖 `0`、`50`、`1200` 及负数抛 `ValueError`。',
        answer: '用 `@pytest.mark.parametrize` 验证非负输入结果，另写用例配 `with pytest.raises(ValueError):` 检查负数输入。',
        verifyCriteria: ['覆盖零值与正数换算', '用 `pytest.raises(ValueError)` 覆盖非法负数'],
      },
    ],
    verifyCommand: `python3 -c 'ns={}; exec("def f(x:int)->int: return x*2",ns); f=ns["f"]; assert f(12)==24 and f("12")=="1212" and f.__annotations__["x"] is int; print("OK")'`,
  },
};

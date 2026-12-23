import type { LearningCourse } from './types';

export const PYTHON_PROGRESS_STORAGE_KEY = 'ol:learn:python:v1';
export const PYTHON_MAIN_VIDEO_URL = 'https://www.bilibili.com/video/BV1Jgf6YvE8e/';
export const PYTHON_BACKUP_VIDEO_URL = 'https://www.bilibili.com/video/BV1qW4y1a7fU/';
export const PYTHON_FASTAPI_VIDEO_URL = 'https://www.bilibili.com/video/BV1zV2QBtE39/';

export const pythonCourse: LearningCourse = {
  slug: 'python',
  languageLabel: 'Python',
  storageKey: PYTHON_PROGRESS_STORAGE_KEY,
  pageTitle: 'Python 学习与自测 · 编程学习',
  pageDescription:
    '面向 Java 开发者的 Python 语言核心、FastAPI 企业项目阅读与同页自测题库，按专题自主推进，进度保存在本机。',
  overview: {
    kickerLabel: '课程与题库',
    title: 'Python 核心语义、FastAPI 阅读与自测',
    deck: '从一份订单被两个变量同时引用开始，学会读 Python 的容器和函数。再追踪一次 FastAPI 请求，看参数在哪里校验、数据从哪里来、会话何时关闭。',
    background: 'Java 背景切入 · 核心语言 + FastAPI',
    studyNote: '按专题顺序自主推进，按需选看与自测',
    goal: '能够顺畅读懂常见 Python / FastAPI 后端项目结构，识别动态类型与并发陷阱，并用“结论—机制—例子—限制”回答基础到场景自测题。',
    answerFramework: ['先结论', '再机制', '给例子', '讲限制', '回应追问'],
    boundaries: [
      '视频链接按具体知识点直达对应分 P，只作辅助速览；遇到旧版工具/工程配置差异，请以官方文档和当前项目配置为准。',
      'Python 3.13+ 起提供的 free-threaded 是可选构建，默认 CPython 构建仍存在 GIL；回答并发问题时需注明构建版本与扩展兼容性。',
      '在 `async def` 协程中执行 `time.sleep` 或同步 HTTP/数据库阻塞调用会阻塞当前事件循环，导致其他协程无法及时调度。',
      '本页题库为结合官方文档与公开题单整理改编和补充的自测要点，供口答自测核对，不代表任何特定公司的真题或频率统计。',
    ],
  },
  mainVideoLabel: 'Bilibili 视频参考 · 辅助速览',
  mainVideoAriaPrefix: '打开 Bilibili Python 参考视频',
  backupVideoLabel: 'Bilibili 备用入口 · 按需查漏',
  resourcesHeading: '视频与参考资料',
  resourcesMeta: '按主题查漏，不要求通看长课程',
  resources: [
    {
      category: 'main-video',
      tag: '主选 · 变量 / 列表 / 函数 / 模块',
      title: '林粒粒呀 · Python 快速入门（Bilibili）',
      url: PYTHON_MAIN_VIDEO_URL,
      note: '按专题直达 P8 变量、P18 列表、P23 函数、P25 模块，熟悉部分可跳过；视频里涉及的旧版编辑器或环境安装方式仅作参考。',
    },
    {
      category: 'backup-video',
      tag: '选看 · 切片查漏',
      title: '黑马程序员 · Python 教程合集（Bilibili）',
      url: PYTHON_BACKUP_VIDEO_URL,
      note: '建议只选看 P71 切片等卡点主题；早期工程配置与依赖管理请结合当前项目 `pyproject.toml` 理解。',
    },
    {
      category: 'backup-video',
      tag: '专题 · FastAPI 路由 / 请求体 / 异常 / 依赖',
      title: '黑马程序员 · FastAPI 教程（Bilibili）',
      url: PYTHON_FASTAPI_VIDEO_URL,
      note: '选看 P4 路由、P8 请求体、P14 异常、P16 依赖注入；Pydantic 与 FastAPI 新旧版本写法差异请以官方中文文档为准。',
    },
    {
      category: 'official',
      title: 'FastAPI 官方中文教程',
      url: 'https://fastapi.tiangolo.com/zh/tutorial/',
      note: '优先查证路径/查询参数、请求体校验、`response_model` 与异常处理写法。',
    },
    {
      category: 'official',
      title: 'FastAPI 含 yield 的依赖项（中文）',
      url: 'https://fastapi.tiangolo.com/zh/tutorial/dependencies/dependencies-with-yield/',
      note: '核对数据库会话等请求级资源在正常返回与异常分支下的清理时机。',
    },
    {
      category: 'official',
      title: 'FastAPI 官方文档（异步与并发）',
      url: 'https://fastapi.tiangolo.com/async/',
      note: '区分 `async def` 与普通 `def` 路由在事件循环与线程池上的行为。',
    },
    {
      category: 'official',
      title: 'Python Tutorial 官方教程',
      url: 'https://docs.python.org/3/tutorial/',
      note: '核验基础语法、数据结构、模块、文件、异常、类、迭代器与标准库行为。',
    },
    {
      category: 'official',
      title: 'Python 数据模型参考',
      url: 'https://docs.python.org/3/reference/datamodel.html',
      note: '查证对象身份、可变性、可迭代/迭代器协议与上下文管理器约定。',
    },
    {
      category: 'official',
      title: 'Python typing 文档',
      url: 'https://docs.python.org/3/library/typing.html',
      note: '类型注解默认不负责运行时校验，运行时校验需依赖显式逻辑或验证库。',
    },
    {
      category: 'official',
      title: 'Python asyncio 文档',
      url: 'https://docs.python.org/3/library/asyncio.html',
      note: '核对 coroutine、task、事件循环与取消传播语义。',
    },
    {
      category: 'official',
      title: 'CPython free-threading HOWTO',
      url: 'https://docs.python.org/3/howto/free-threading-python.html',
      note: '了解 Python 3.13+ 可选 free-threaded 构建及第三方扩展兼容性前提。',
    },
    {
      category: 'official',
      title: 'Python Packaging User Guide',
      url: 'https://packaging.python.org/en/latest/',
      note: '理解虚拟环境、`pyproject.toml` 依赖声明与打包结构。',
    },
    {
      category: 'official',
      title: 'pytest 官方指南',
      url: 'https://docs.pytest.org/en/stable/',
      note: '掌握 fixture、参数化测试与断言写法。',
    },
    {
      category: 'community',
      title: '牛客公开讨论：Python 基础问答整理',
      url: 'https://www.nowcoder.com/discuss/402102118625148928',
      note: '参考交集主题：容器语义与可变默认参数（对应本地 Q4、Q5、Q6、Q12）。题面与答案已结合官方文档自行改编并补充，并非企业真题或频率统计。',
    },
    {
      category: 'community',
      title: 'SegmentFault：Python 常见问题整理',
      url: 'https://segmentfault.com/a/1190000046116752',
      note: '参考交集主题：列表与元组差异、装饰器等（对应本地 Q4、Q24）。题面与答案已结合官方文档自行改编并补充，并非企业真题或频率统计。',
    },
  ],
  roadmapHeading: '专题阅读路线',
  roadmapMeta: '勾选完成状态自动保存在本机浏览器',
  modules: [
    {
      id: 'py-mod-1',
      title: '模块一 · 动态对象模型、容器与模块边界',
      focus: '建立“名字绑定到对象”的直觉，看懂可变性、容器语义、函数参数与导入副作用。',
      checkpoint: {
        title: '语言直觉自检',
        criteria: [
          '不依赖参考资料写出文本统计脚本，读取文件并输出行数、词频与 JSON 结果。',
          '能向 Java 开发者讲清可变性、浅拷贝、字典键可哈希约束、`==` 与 `is` 以及模块导入副作用。',
          '能使用 `python -m` 运行模块并说明启动路径与 `sys.path` 模块搜索顺序。',
        ],
      },
      topics: [
        {
          // id 对应本机已经保存的勾选记录，页面的专题编号由 code 决定。
          id: 'day-1',
          code: 'PY-01',
          title: '名字绑定、对象身份与可变性',
          summary: '理解缩进划分代码块与“赋值只是把名字绑定到对象”，区分值相等 `==` 与对象身份 `is`，分清可变对象与不可变对象。',
          proficiency: '必会',
          contexts: ['面试常问', '项目常见'],
          javaContrast: 'Java 和 Python 都可能让两个变量指向同一个对象。Python 用缩进表示代码块，同一个名字还可以重新绑定到不同类型的对象。',
          pitfall: '用 `==` 判断 `None` 或用 `is` 比较数值/字符串相等；把 `b = a` 当成拷贝导致原地修改相互影响。',
          codeExample: {
            language: 'python',
            caption: '缩进分块与名称绑定（可独立运行的短例）',
            code: `order = {"id": 42, "status": "pending"}
alias = order                 # 绑定到同一 dict，未复制对象
if alias["id"] == 42:         # 冒号后缩进，惯例为 4 个空格
    alias["status"] = "paid"  # 原地修改：order 也随之变化
print(order["status"], order is alias)  # paid True
other = {"id": 42, "status": "paid"}
print(order == other, order is other)   # True False`,
          },
          videoLinks: [
            { label: '林粒粒呀 P8 · 变量', url: 'https://www.bilibili.com/video/BV1Jgf6YvE8e/?p=8' },
          ],
          tasks: ['用两个变量引用同一列表并分别演示原地修改与重新赋值', '对比 `is None` 与真假值判断的语义差异'],
          questions: ['Q1', 'Q2', 'Q3'],
        },
        {
          id: 'day-2',
          code: 'PY-02',
          title: '四种常用容器、切片与推导式',
          summary: '掌握 `list`、`tuple`、`dict`、`set` 的语义差异、负索引、左闭右开切片、解包以及列表/字典推导式。',
          proficiency: '必会',
          contexts: ['面试常问', '项目常见'],
          javaContrast: '可粗略对照 `ArrayList`、`List.of`/不可变记录、`HashMap`、`HashSet`，但 Python 容器默认异构，靠约定和类型注解约束元素类型。',
          pitfall: '推导式嵌套过深或混入副作用会大幅降低可读性；`a[:]` 只是浅拷贝，嵌套容器仍共享引用。',
          codeExample: {
            language: 'python',
            caption: '解包一行订单数据，筛出已付款订单再切片',
            code: `row = (42, "paid", 120)
order_id, status, amount = row       # 元组解包：依次绑定三个名字
orders = [
    {"id": 41, "paid": False},
    {"id": 42, "paid": True},
    {"id": 43, "paid": True},
]
paid_ids = [o["id"] for o in orders if o["paid"]]
print(order_id, paid_ids, paid_ids[:1])  # 42 [42, 43] [42]`,
          },
          videoLinks: [
            { label: '林粒粒呀 P18 · 列表', url: 'https://www.bilibili.com/video/BV1Jgf6YvE8e/?p=18' },
            { label: '黑马Python P71 · 切片', url: 'https://www.bilibili.com/video/BV1qW4y1a7fU/?p=71' },
          ],
          tasks: ['整理 Python 容器与 Java 集合对照表', '实现简单词频统计并识别 `append` 与 `extend` 差异'],
          questions: ['Q4', 'Q5', 'Q6', 'Q7'],
        },
        {
          id: 'day-3',
          code: 'PY-03',
          title: '控制流、迭代协议与真假值',
          summary: '熟悉 `for` 直接遍历可迭代对象、`enumerate`/`zip` 配对遍历，以及容器/空值在布尔上下文中的 truthiness 规则。',
          proficiency: '必会',
          contexts: ['面试常问', '项目常见'],
          javaContrast: '类似 Java 增强 `for` 与 `Iterable`/`Iterator`，但 Python 允许 `if x:` 隐式把空列表、空串、`0`、`None` 当假值。',
          pitfall: '用 `if not value:` 过滤可选参数时，容易误伤合法的 `0` 或空字符串 `""`。',
          codeExample: {
            language: 'python',
            caption: '判空与真假值差异（可独立运行）',
            code: `def format_discount(cents: int | None) -> str:
    if cents is None:               # 不要写 if not cents:（会把 0 当缺省）
        return "none"
    return f"{cents}c"

print(format_discount(0))           # 0c
print(format_discount(None))        # none`,
          },
          tasks: ['用 `enumerate` 和 `zip` 重写一段带索引遍历逻辑', '标出代码中 `if x:` 与 `if x is not None:` 的边界'],
          questions: ['Q8', 'Q9', 'Q10'],
        },
        {
          id: 'day-4',
          code: 'PY-04',
          title: '函数签名、参数传递与可变默认参数',
          summary: '读懂位置参数、关键字参数、默认参数、`*args`、`**kwargs` 以及 `/` 和 `*` 参数限定符。',
          proficiency: '必会',
          contexts: ['面试常问', '项目常见', '深入追问'],
          javaContrast: 'Java 靠方法重载表达不同参数组合；Python 没有同名重载，大量依赖默认参数和关键字参数。',
          pitfall: '默认参数在函数定义时求值一次，`def f(items=[]):` 会在多次调用间共享同一个列表。',
          codeExample: {
            language: 'python',
            caption: '关键字参数与安全默认值（避免跨调用共享可变列表）',
            code: `def add_tag(tag: str, tags: list[str] | None = None, *, upper: bool = False) -> list[str]:
    target = [] if tags is None else tags
    target.append(tag.upper() if upper else tag)
    return target

print(add_tag("vip"))               # ['vip']
print(add_tag("rush", upper=True))  # ['RUSH']（不会混入 'vip'）`,
          },
          videoLinks: [
            { label: '林粒粒呀 P23 · 函数', url: 'https://www.bilibili.com/video/BV1Jgf6YvE8e/?p=23' },
          ],
          tasks: ['复现并修复可变默认参数共享状态的问题', '阅读一段带 `*args` / `**kwargs` 透传的封装函数'],
          questions: ['Q11', 'Q12', 'Q13'],
        },
        {
          id: 'day-5',
          code: 'PY-05',
          title: '作用域、模块导入副作用与异常传播',
          summary: '理解 LEGB 词法作用域、`global`/`nonlocal`、`try`/`except`/`else`/`finally` 以及模块首次导入时的执行缓存。',
          proficiency: '必会',
          contexts: ['面试常问', '项目常见'],
          javaContrast: 'Python 没有 Java 的受检异常。Java 类加载与初始化是两个阶段，Python 在首次导入模块时就会执行模块顶层语句，读启动代码时要检查这些副作用。',
          pitfall: '在模块顶层直接建立数据库连接或读配置会导致测试难隔离；裸 `except:` 会吞掉系统级异常。',
          codeExample: {
            language: 'python',
            caption: '异常四分支追踪（查询订单 42 与不存在的 99）',
            code: `ORDERS = {42: {"id": 42, "status": "paid"}}

def load_order(order_id: int) -> dict | None:
    try:
        order = ORDERS[order_id]     # 42 命中；99 抛 KeyError
    except KeyError:
        return None                  # 失败分支：显式返回 None
    else:
        return order                 # 仅 try 无异常时执行
    finally:
        print(f"checked {order_id}") # 正常/异常返回前都会执行

# load_order(42) -> 打印 checked 42，返回 {'id': 42, 'status': 'paid'}
# load_order(99) -> 打印 checked 99，返回 None`,
          },
          videoLinks: [
            { label: '林粒粒呀 P25 · 模块', url: 'https://www.bilibili.com/video/BV1Jgf6YvE8e/?p=25' },
          ],
          tasks: ['画出多文件项目的 `import` 依赖与顶层副作用', '检查一段异常处理代码是否捕获了过宽的异常类型'],
          questions: ['Q14', 'Q15', 'Q16'],
        },
      ],
    },
    {
      id: 'py-mod-2',
      title: '模块二 · 核心惯用法、对象模型与工程基础',
      focus: '看懂企业项目里最常见的闭包、生成器、装饰器、上下文管理器、类型注解与测试结构。',
      checkpoint: {
        title: '惯用法与工程自检',
        criteria: [
          '能从空目录搭建含虚拟环境、`pyproject.toml`、日志、异常处理和 `pytest` 用例的小包。',
          '看到 `@decorator`、`with`、`yield` 和类型注解时，能立刻还原其真实运行时行为。',
        ],
      },
      topics: [
        {
          id: 'day-8',
          code: 'PY-06',
          title: '浅拷贝、深拷贝与闭包延迟绑定',
          summary: '区分容器浅复制与对象图深复制，理解闭包捕获的是变量绑定而非定义瞬间的快照值。',
          proficiency: '熟悉',
          contexts: ['面试常问', '深入追问'],
          javaContrast: 'Java Lambda 要求捕获局部变量 effectively final，天然规避了循环变量被后续修改的问题；Python 闭包允许读取外层可变绑定。',
          pitfall: '在循环里构造回调函数或 `lambda` 时，多个函数可能全部读取循环结束后的最后一个值。',
          tasks: ['对比 `list.copy()`、`copy.deepcopy()` 对嵌套字典的影响', '修复循环创建 `lambda` 的延迟绑定问题'],
          questions: ['Q17', 'Q18', 'Q44'],
        },
        {
          id: 'day-9',
          code: 'PY-07',
          title: '迭代器与生成器（`yield`）',
          summary: '掌握生成器按需产出、保留帧状态的机制，以及流式处理与一次性消费的权衡。',
          proficiency: '熟悉',
          contexts: ['面试常问', '项目常见'],
          javaContrast: '接近 Java `Stream` / 自定义 `Iterator` 的惰性求值思路，但 `yield` 写法直接通过挂起函数栈保留状态。',
          pitfall: '对生成器做第二次遍历会直接为空，因为状态已耗尽；也无法直接用下标随机访问。',
          codeExample: {
            language: 'python',
            caption: '生成器按需产出（第二次遍历为空）',
            code: `def order_ids():
    for oid in (41, 42, 43):
        yield oid

gen = order_ids()
print(list(gen))  # [41, 42, 43]
print(list(gen))  # []（已耗尽）`,
          },
          tasks: ['用生成器按行流式过滤大文本', '辨认项目里用于资源清理的 `yield`（如 FastAPI 依赖）与数据流 `yield` 的区别'],
          questions: ['Q19', 'Q20'],
        },
        {
          id: 'day-10',
          code: 'PY-08',
          title: '类属性、实例属性、鸭子类型与方法装饰器',
          summary: '区分共享类属性与实例自身属性，理解 `@property`、`@classmethod`、`@staticmethod` 以及继承/组合/鸭子类型。',
          proficiency: '熟悉',
          contexts: ['项目常见', '面试常问'],
          javaContrast: 'Python 默认所有属性和方法公开，靠单下划线约定“内部使用”；不要求显式 `implements` 接口，只要具备所需方法就能调用。',
          pitfall: '把可变列表/字典写成类属性，会导致所有实例共享同一份可变状态。',
          codeExample: {
            language: 'python',
            caption: '用 @dataclass 与 @property 表达 DTO（省略 import dataclass）',
            code: `@dataclass
class Order:
    id: int
    amount_cents: int

    @property
    def amount_yuan(self) -> float:
        return self.amount_cents / 100

o = Order(id=42, amount_cents=1200)
print(o.amount_yuan)  # 12.0`,
          },
          tasks: ['把一个简单 Java DTO 对照改写为 Python `@dataclass` 或普通类', '追踪代码里隐式契约（鸭子类型）依赖了哪些方法'],
          questions: ['Q21', 'Q22', 'Q23'],
        },
        {
          id: 'day-11',
          code: 'PY-09',
          title: '装饰器与上下文管理器（`with`）',
          summary: '理解函数装饰器如何包装路由、日志与权限校验，以及 `with` 如何等价于可靠的资源进入/退出清理协议。',
          proficiency: '必会',
          contexts: ['项目常见', '面试常问'],
          javaContrast: '装饰器在读感上类似 Java 注解 + AOP 代理，但它在导入/定义期直接替换可调用对象；`with` 对照 Java 的 `try-with-resources`。',
          pitfall: '自定义装饰器忘记 `@functools.wraps` 会丢失原函数名和签名元数据，干扰 FastAPI 反射或调试日志。',
          codeExample: {
            language: 'python',
            caption: '装饰器包装与 with 自动清理（省略 import functools / 文件存在前提）',
            code: `def log_call(fn):
    @functools.wraps(fn)
    def wrapper(*args, **kwargs):
        print(f"call {fn.__name__}")
        return fn(*args, **kwargs)
    return wrapper

@log_call
def read_order_note(path: str) -> str:
    with open(path, encoding="utf-8") as f:  # 异常退出也会关闭 f
        return f.read()`,
          },
          tasks: ['阅读一个日志或路由注册装饰器的调用链路', '检查文件、锁、数据库会话是否放在 `with` 或 `finally` 中释放'],
          questions: ['Q24', 'Q25'],
        },
        {
          id: 'day-12',
          code: 'PY-10',
          title: '类型注解、`pyproject.toml` 与 `pytest`',
          summary: '分清静态类型提示与运行时校验，熟悉虚拟环境隔离、`pyproject.toml` 项目声明，以及 `pytest` 的 fixture 与参数化测试。',
          proficiency: '必会',
          contexts: ['项目常见', '面试常问'],
          javaContrast: 'Java 编译器会检查声明的类型。Python 的类型注解主要供 IDE 和 mypy、Pyright 等静态检查器使用，Pydantic 可根据声明在运行时解析和校验输入。',
          pitfall: '看到函数写了 `user_id: int` 就误以为非法字符串参数一定会在函数入口抛异常。',
          tasks: ['确认项目使用的虚拟环境工具与 `pyproject.toml` 依赖段', '读懂一段带 `@pytest.fixture` 和 `@pytest.mark.parametrize` 的测试'],
          questions: ['Q26', 'Q27', 'Q28'],
        },
      ],
    },
    {
      id: 'py-mod-3',
      title: '模块三 · FastAPI、异步事件循环与并发模型',
      focus: '以 FastAPI 为 Web 主线，读懂依赖注入与资源生命周期，掌握 `asyncio` 阻塞风险与 GIL 边界。',
      checkpoint: {
        title: 'Web 与并发自检',
        criteria: [
          '能在小型 FastAPI 项目中定位应用入口、路由注册、`Depends` 依赖、业务函数、数据访问、异常处理和测试。',
          '能准确解释 `async def` 路由内出现同步阻塞调用的后果，以及默认 CPython 与可选 free-threaded 构建的区别。',
        ],
      },
      topics: [
        {
          id: 'day-15',
          code: 'PY-11',
          title: 'FastAPI 项目分层与路由/校验模型',
          summary: '认识 FastAPI 如何基于路径参数、查询参数、Pydantic 请求体和 `response_model` 完成运行时解析、校验与响应裁剪。',
          proficiency: '必会',
          contexts: ['项目常见'],
          javaContrast: '整体可读作轻量版 Spring MVC：路由装饰器对照 `@GetMapping`，Pydantic 模型承担了 DTO + Bean Validation + JSON 序列化角色。',
          pitfall: '误把普通 Python 类型注解当成 Pydantic 运行时校验，或在 `response_model` 中意外泄露敏感字段。',
          codeExample: {
            language: 'python',
            caption: '追踪一次 FastAPI 查询，假设依赖提供数据库会话，响应只保留 id 和 status（省略导入和类型定义）',
            code: `@app.get("/orders/{order_id}", response_model=OrderOut)
def get_order(
    order_id: int,                       # 路径参数，非法如 "abc" 自动返回 422
    include_items: bool = False,         # 查询参数 ?include_items=true
    db: Session = Depends(get_session),  # 请求级依赖注入
) -> OrderOut:
    order = db.find_order(order_id, with_items=include_items)
    if order is None:
        raise HTTPException(status_code=404, detail="order not found")
    return order

# GET /orders/42   -> 200 {"id": 42, "status": "paid"}
# GET /orders/99   -> 404 {"detail": "order not found"}
# GET /orders/abc  -> 422 (FastAPI 校验失败响应)`,
          },
          videoLinks: [
            { label: '黑马FastAPI P4 · 路由', url: 'https://www.bilibili.com/video/BV1zV2QBtE39/?p=4' },
            { label: '黑马FastAPI P8 · 请求体', url: 'https://www.bilibili.com/video/BV1zV2QBtE39/?p=8' },
          ],
          tasks: ['画出一个 FastAPI 项目的路由、Service、Repository、配置与测试依赖图', '区分接口边界的 Pydantic 校验与内部函数的纯类型提示'],
          questions: ['Q29'],
        },
        {
          id: 'day-16',
          code: 'PY-12',
          title: '依赖注入（`Depends`）与 `yield` 生命周期',
          summary: '追踪 `Depends(...)` 的依赖树、默认请求级缓存、以及用 `yield` 提供数据库会话或连接时的正常/异常清理路径。',
          proficiency: '必会',
          contexts: ['项目常见', '深入追问'],
          javaContrast: 'Spring 默认 Bean 通常是单例。FastAPI 在处理请求时解析 `Depends`，同一请求里重复使用的依赖一般会复用结果。顺着依赖函数往下看，才能知道实际对象活多久。',
          pitfall: '把需要事务回滚的 `db.commit()` / `db.rollback()` 归属写模糊，或异常分支漏掉会话关闭。',
          codeExample: {
            language: 'python',
            caption: 'FastAPI 请求级资源生命周期（省略 SessionLocal 定义）',
            code: `def get_session():
    session = SessionLocal()
    try:
        yield session       # 注入给路由；路由返回或抛 HTTPException 后继续向下
    finally:
        session.close()     # 无论成功或 404/500 都会释放连接`,
          },
          videoLinks: [
            { label: '黑马FastAPI P16 · 依赖注入', url: 'https://www.bilibili.com/video/BV1zV2QBtE39/?p=16' },
          ],
          tasks: ['追踪一个带鉴权与 DB 会话依赖的接口执行顺序', '画出异常抛出时 `yield` 后半段 `finally` 的清理路径'],
          questions: ['Q30', 'Q31'],
        },
        {
          id: 'day-17',
          code: 'PY-13',
          title: '`asyncio` 事件循环与阻塞调用风险',
          summary: '理解 coroutine、task、event loop、`await`、`gather` 和 `create_task`，重点识别 `async def` 中的同步阻塞陷阱。',
          proficiency: '必会',
          contexts: ['面试常问', '项目常见', '深入追问'],
          javaContrast: '不同于 Java 传统一请求一线程的阻塞模型，`asyncio` 在单线程事件循环上协作式切换；任一协程不让出控制权就会拖住同 loop 上的所有请求。',
          pitfall: '在 `async def` 路由中调用 `time.sleep`、`requests.get` 或同步 ORM 查询；或者无界 `create_task` 却不保留引用与异常处理。',
          codeExample: {
            language: 'python',
            caption: '两种 async def 写法对照，观察哪一个会阻塞事件循环（省略导入和 app 初始化）',
            code: `@app.get("/bad-async")
async def bad():
    time.sleep(2)                # 阻塞事件循环：同一循环的其他任务需要等待
    return {"ok": True}

@app.get("/good-async")
async def good():
    await asyncio.sleep(2)       # 挂起并让出事件循环，可并发处理其他请求
    return {"ok": True}`,
          },
          tasks: ['对比 `time.sleep` 与 `asyncio.sleep` 在并发任务下的调度行为', '审查 FastAPI 路由：区分 `async def`（跑在事件循环）与普通 `def`（FastAPI 放到线程池）'],
          questions: ['Q32', 'Q33', 'Q34'],
        },
        {
          id: 'day-18',
          code: 'PY-14',
          title: '线程、进程与 GIL（含 free-threaded 边界）',
          summary: '掌握默认 CPython 的 GIL 语义、I/O 密集与 CPU 密集任务的并发选型，并了解 Python 3.13+ 可选 free-threaded 构建的前提。',
          proficiency: '熟悉',
          contexts: ['面试常问', '深入追问'],
          javaContrast: 'Java 多线程可直接利用多核并行执行字节码；默认 CPython 构建受 GIL 限制，纯 Python CPU 密集任务无法靠多线程提速。',
          pitfall: '笼统回答“Python 没有多线程能力”或误以为所有 Python 3.13+ 安装默认都移除了 GIL。',
          tasks: ['为 HTTP 聚合、图片压缩、数据库批处理分别写出合理的并发模型选择', '核验目标部署环境的 Python 版本与是否启用 free-threaded 构建'],
          questions: ['Q35', 'Q36'],
        },
        {
          id: 'day-19',
          code: 'PY-15',
          title: '错误处理、日志与数据库连接池',
          summary: '追踪请求失败时的异常处理器、日志上下文字段、超时设置与连接池边界估算。',
          proficiency: '熟悉',
          contexts: ['项目常见', '深入追问'],
          javaContrast: '排查维度与 HikariCP/Spring Boot 高度相似，但要注意多进程 worker（如 Uvicorn/Gunicorn）会让总连接数按进程数成倍放大。',
          pitfall: '只看到单个 worker 池大小合理，忽略了多副本 × 多 worker × 池上限直接打满数据库。',
          videoLinks: [
            { label: '黑马FastAPI P14 · 异常', url: 'https://www.bilibili.com/video/BV1zV2QBtE39/?p=14' },
          ],
          tasks: ['找出项目中的全局异常处理器与外部调用超时配置', '核对日志字段能否把单次慢请求串起来'],
          questions: ['Q37'],
        },
      ],
    },
    {
      id: 'py-mod-4',
      title: '模块四 · 企业项目通读与综合场景诊断',
      focus: '把单点语法串成端到端调用链，并练习限时排查、任务可靠性、幂等与代码段诊断。',
      checkpoint: {
        title: '企业项目阅读自检',
        criteria: [
          '能从 README 和 `pyproject.toml` 出发，画清一个真实项目从启动到 CRUD 响应的完整链路。',
          '面对异步慢响应、同步 SDK、连接池耗尽、后台任务丢失等场景，能给出观测点、假设、验证与缓解方案。',
        ],
      },
      topics: [
        {
          id: 'day-21',
          code: 'PY-16',
          title: '快速建立项目结构地图',
          summary: '按“入口与配置 → 依赖与数据层 → 路由与业务 → 异常/日志/测试”四步拆解陌生 Python 仓库。',
          proficiency: '必会',
          contexts: ['项目常见'],
          tasks: ['记录 Python 版本、依赖来源、环境变量和启动命令', '标记未确认的隐式约定（如导入注册副作用）'],
          questions: ['Q43'],
        },
        {
          id: 'day-22',
          code: 'PY-17',
          title: '追踪完整 CRUD 调用链与边界转换',
          summary: '顺着一条写接口跟踪入参校验、鉴权依赖、事务边界、领域错误到 HTTP 响应的转换。',
          proficiency: '必会',
          contexts: ['项目常见', '深入追问'],
          pitfall: '忽略后台任务（`BackgroundTasks`）或事件钩子在进程重启/崩溃时可能丢失，误以为接口返回 200 就一定持久化完成。',
          tasks: ['标注一条写入请求的校验、事务、重试与幂等边界', '判断异步或后台任务失败后的恢复方式'],
          questions: ['Q38', 'Q41', 'Q42'],
        },
        {
          id: 'day-23',
          code: 'PY-18',
          title: '并发隐患与代码阅读诊断',
          summary: '练习在真实片段中识别同步阻塞混入协程、连接池泄漏、隐式返回 `None` 和闭包绑定错误。',
          proficiency: '熟悉',
          contexts: ['项目常见', '面试常问', '深入追问'],
          tasks: ['分析同步 SDK 在异步路由中的受控隔离方案', '审查函数缺失分支是否隐式返回 `None` 导致下游 `AttributeError`'],
          questions: ['Q39', 'Q40', 'Q44', 'Q45'],
        },
        {
          id: 'day-25',
          code: 'PY-19',
          title: '综合口答与自测复盘',
          summary: '按“先结论 → 再机制 → 给例子 → 讲限制 → 回应追问”练习同页题库中的薄弱项。',
          proficiency: '了解',
          contexts: ['面试常问'],
          tasks: ['筛出“必会 + 面试常问”且待复习的题目集中口答', '把易混淆点整理成个人对照笔记'],
          questions: [],
        },
      ],
    },
  ],
  questionBankHeading: '自测与面试题库',
  questionBankMeta: '结合官方文档与公开题单整理改编，非企业真题或频率统计',
  questionSections: [
    {
      id: 'py-sec-a',
      code: 'A',
      title: '语言直觉与基础语法',
      description: '面向初接触 Python 的开发者，覆盖名字绑定、可变性、容器、控制流、参数、作用域、异常与模块导入（Q1–Q16）。',
      questionIds: ['Q1', 'Q2', 'Q3', 'Q4', 'Q5', 'Q6', 'Q7', 'Q8', 'Q9', 'Q10', 'Q11', 'Q12', 'Q13', 'Q14', 'Q15', 'Q16'],
    },
    {
      id: 'py-sec-b',
      code: 'B',
      title: '核心惯用法与运行机制',
      description: '覆盖浅/深拷贝、闭包、生成器、类与属性、装饰器、上下文管理器、类型注解、环境与测试（Q17–Q28）。',
      questionIds: ['Q17', 'Q18', 'Q19', 'Q20', 'Q21', 'Q22', 'Q23', 'Q24', 'Q25', 'Q26', 'Q27', 'Q28'],
    },
    {
      id: 'py-sec-c',
      code: 'C',
      title: 'FastAPI、异步与并发',
      description: '覆盖 FastAPI 边界校验与依赖生命周期、`asyncio` 阻塞风险、GIL 与连接池（Q29–Q37）。',
      questionIds: ['Q29', 'Q30', 'Q31', 'Q32', 'Q33', 'Q34', 'Q35', 'Q36', 'Q37'],
    },
    {
      id: 'py-sec-d',
      code: 'D',
      title: '项目场景与代码阅读',
      description: '覆盖慢接口定位、同步 SDK 隔离、连接池耗尽、任务可靠性、幂等与代码段诊断（Q38–Q45）。',
      questionIds: ['Q38', 'Q39', 'Q40', 'Q41', 'Q42', 'Q43', 'Q44', 'Q45'],
    },
  ],
  questions: [
    {
      id: 'Q1',
      proficiency: '必会',
      contexts: ['面试常问', '项目常见'],
      category: '对象模型',
      prompt: 'Python 中变量保存的是值还是对象？执行 `b = a` 后发生了什么？',
      answer: '名字绑定到对象。赋值让 `b` 也绑定到同一个对象，不会自动复制对象。是否能通过 `b` 观察到对 `a` 对象的修改，取决于对象是否可变。',
      followUp: '为什么把 Python 参数传递描述为“按对象引用传递”或“按赋值传递”，比简单说按引用/按值更准确？',
    },
    {
      id: 'Q2',
      proficiency: '必会',
      contexts: ['面试常问', '项目常见'],
      category: '对象模型',
      prompt: '哪些常见内置对象可变，哪些不可变？各举例。',
      answer: '`list`、`dict`、`set` 通常可变。`int`、`float`、`bool`、`str`、`tuple` 通常不可变。`tuple` 内部若包含可变对象，那个内部对象本身仍能改变。',
      followUp: '字符串执行拼接后，原字符串对象是否被原地修改？',
    },
    {
      id: 'Q3',
      proficiency: '必会',
      contexts: ['面试常问', '项目常见'],
      category: '对象模型',
      prompt: '`==` 和 `is` 有什么区别？',
      answer: '`==` 比较值是否相等，`is` 比较是否为同一个对象。判断空值用 `is None`。不要依赖小整数或字符串驻留来推断对象身份。',
      followUp: '为什么 `x is 1000` 不适合判断数值相等？',
    },
    {
      id: 'Q4',
      proficiency: '必会',
      contexts: ['面试常问', '项目常见'],
      category: '容器',
      prompt: '`list`、`tuple`、`set`、`dict` 分别适合什么场景？',
      answer: '`list` 有序且可变，适合顺序集合；`tuple` 有序且不可变，适合固定记录；`set` 存唯一元素并支持集合运算；`dict` 存键值映射。哈希容器平均查找接近 O(1)，但不意味着所有情况下都是常数时间。',
      followUp: '为什么 `dict` 的键通常必须可哈希？',
    },
    {
      id: 'Q5',
      proficiency: '必会',
      contexts: ['项目常见'],
      category: '容器',
      prompt: 'Python 的负索引和切片如何工作？`a[1:4]` 包含哪些位置？',
      answer: '负索引从末尾计数。切片左闭右开，因此 `a[1:4]` 包含索引 1、2、3，不含 4。切片通常创建新容器，但元素对象仍可能是共享引用。',
      followUp: '`a[:]` 是深拷贝吗？',
    },
    {
      id: 'Q6',
      proficiency: '必会',
      contexts: ['面试常问'],
      category: '容器',
      prompt: '`append` 和 `extend` 有什么区别？',
      answer: '`append(x)` 把 `x` 作为一个元素加入列表。`extend(iterable)` 把可迭代对象中的元素逐个加入。',
      followUp: '将字符串传给 `extend` 会发生什么？',
    },
    {
      id: 'Q7',
      proficiency: '熟悉',
      contexts: ['项目常见'],
      category: '容器',
      prompt: '什么是列表推导式？什么时候不应使用它？',
      answer: '用紧凑语法从可迭代对象构造列表，可带过滤条件。嵌套过深或含复杂副作用时可读性变差，应改用普通循环或独立函数。',
      followUp: '比较 `[x * 2 for x in [1, 2, 3] if x > 1]` 和改成多行循环后，在调试报错行号与中途打断点上有什么差别？',
    },
    {
      id: 'Q8',
      proficiency: '必会',
      contexts: ['面试常问', '深入追问'],
      category: '迭代协议',
      prompt: '可迭代对象和迭代器有什么区别？',
      answer: '可迭代对象能让 `iter(obj)` 返回迭代器。迭代器实现 `__next__`，还会让 `iter(it)` 返回自身。`next(it)` 每次取得下一个值，耗尽时抛出 `StopIteration`。同一个列表可以反复遍历，一次性迭代器耗尽后需要重新创建。',
      followUp: '`list` 和文件对象在迭代上有什么不同？',
    },
    {
      id: 'Q9',
      proficiency: '熟悉',
      contexts: ['项目常见'],
      category: '控制流',
      prompt: '`for` 循环与 Java 的增强 `for` 有哪些可见差别？',
      answer: '两者都能直接遍历元素。Java 的增强 `for` 遍历数组或 `Iterable`，循环变量只在循环体内有效。Python 使用迭代协议，循环若执行过，目标名字通常仍保留最后一次赋值。`enumerate` 给出序号，`zip` 配对遍历。',
      followUp: '假设此前没有定义 `x`，分别对 `[]` 和 `[10, 20]` 执行 `for x in nums: pass`。循环后再读 `x`，两种情况有什么不同？',
    },
    {
      id: 'Q10',
      proficiency: '必会',
      contexts: ['项目常见'],
      category: '控制流',
      prompt: '`None`、`False`、空列表和空字符串都能作为假值吗？判断时要注意什么？',
      answer: '它们在布尔上下文中都为假，但语义不同。检查空值用 `is None`，不要用一般的真假判断代替精确状态判断（尤其涉及 `0` 或空字符串）。',
      followUp: '如果函数参数 `limit = 0` 是合法业务值，用 `if not limit:` 处理默认值会出什么问题？应该改成什么条件判断？',
    },
    {
      id: 'Q11',
      proficiency: '必会',
      contexts: ['面试常问', '项目常见'],
      category: '函数',
      prompt: 'Python 函数参数中的位置参数、关键字参数、默认参数和可变参数分别是什么？',
      answer: '位置参数按位置传入，关键字参数按名称传入，默认参数可省略，`*args` 收集额外位置参数，`**kwargs` 收集额外关键字参数。参数还可用 `/` 和 `*` 限定调用方式。',
      followUp: '为什么默认列表或字典容易出 bug？',
    },
    {
      id: 'Q12',
      proficiency: '必会',
      contexts: ['面试常问', '项目常见', '深入追问'],
      category: '函数',
      prompt: '为什么 `def f(items=[]):` 可能导致多次调用共享数据？如何修复？',
      answer: '默认表达式在函数定义时求值，只创建一次列表。应改用 `None` 作默认值，并在函数体内创建新列表。',
      followUp: '如果把默认值改成 `items=()`，或在函数内用 `items = items or []`，分别在“需要追加元素”和“调用方故意传空列表 `[]`”这两种情形下会有什么隐患？',
    },
    {
      id: 'Q13',
      proficiency: '了解',
      contexts: [],
      category: '函数',
      prompt: '`return` 没有返回表达式时返回什么？',
      answer: '返回 `None`。Python 函数都可以有返回值或执行副作用，工程上应通过命名、类型提示和文档说明意图。',
      followUp: '如果一个函数结尾什么都不写，执行 `result = log_msg("hi")` 后再比较 `result is None`，结果是什么？',
    },
    {
      id: 'Q14',
      proficiency: '熟悉',
      contexts: ['面试常问'],
      category: '作用域',
      prompt: 'Python 的局部、全局和闭包变量如何区分？`global` 与 `nonlocal` 做什么？',
      answer: '名称按词法作用域（LEGB）查找。`global` 指向模块全局名称，`nonlocal` 指向最近的外层函数作用域绑定。能用参数和返回值表达时，避免不必要的可变外部状态。',
      followUp: '在函数内部写了 `count = count + 1` 却没加 `nonlocal` 或 `global`，直接调用时会抛出什么异常，为什么不是先去读外层的 `count`？',
    },
    {
      id: 'Q15',
      proficiency: '必会',
      contexts: ['面试常问', '项目常见'],
      category: '异常',
      prompt: '`try`、`except`、`else`、`finally` 各在什么情况下执行？',
      answer: '`try` 放可能失败的操作，`except` 匹配异常。只有 `try` 正常走到结尾才执行 `else`，提前 `return`、`break` 或 `continue` 都会跳过它。`finally` 在离开时执行，包括返回或传播异常之前。',
      followUp: '`return` 写在 `finally` 中会有什么风险？',
    },
    {
      id: 'Q16',
      proficiency: '必会',
      contexts: ['项目常见', '深入追问'],
      category: '模块',
      prompt: 'Python 模块和包是什么？导入模块会执行模块顶层代码吗？',
      answer: '模块通常对应一个 `.py` 文件，包用于组织模块。首次导入模块时会执行其顶层代码并缓存模块对象。应避免导入时做重型或不可逆副作用。',
      followUp: '两个模块在顶层互相导入，又立刻访问对方的变量，为什么可能遇到尚未初始化的名字？改由两个调用方依次导入同一个模块会怎样？',
    },
    {
      id: 'Q17',
      proficiency: '必会',
      contexts: ['面试常问', '项目常见'],
      category: '对象模型',
      prompt: '什么是浅拷贝和深拷贝？',
      answer: '浅拷贝创建外层新容器，内部元素引用通常共享；深拷贝递归复制对象图，但循环引用、自定义对象和资源对象需要谨慎处理。优先明确数据所有权，避免无必要的深拷贝。',
      followUp: '`list.copy()` 会复制嵌套列表吗？',
    },
    {
      id: 'Q18',
      proficiency: '熟悉',
      contexts: ['面试常问', '深入追问'],
      category: '闭包',
      prompt: '闭包是什么？循环中创建 `lambda` 为什么可能得到相同结果？',
      answer: '闭包函数可以引用外层作用域变量。闭包通常捕获变量绑定，调用时读取当前值，因此循环结束后多个 `lambda` 可能读到最终值。可用默认参数绑定当前值，或创建独立函数作用域。',
      followUp: '如果改成在循环里用普通 `def make_fn(n): return lambda: n` 包装一层再返回，结果会怎样？和直接写 `lambda i=i: i` 相比，两种写法在可读性与默认值暴露上各有什么差别？',
    },
    {
      id: 'Q19',
      proficiency: '必会',
      contexts: ['面试常问', '项目常见'],
      category: '生成器',
      prompt: '生成器是什么？`yield` 与 `return` 有什么不同？',
      answer: '生成器按需产出值并保留执行状态。`yield` 暂停并产出一个值，后续迭代可继续；`return` 结束生成器。适合流式处理，减少一次性构造大集合的内存占用。',
      followUp: '把 `gen = (x for x in [1, 2])` 连续执行三次 `next(gen)`（或用 `list(gen)` 调用两次），每一步分别会得到什么？',
    },
    {
      id: 'Q20',
      proficiency: '熟悉',
      contexts: ['深入追问'],
      category: '生成器',
      prompt: '生成器一定比列表更好吗？',
      answer: '生成器按需计算，适合只消费一次的大数据流。列表能随机访问、反复遍历。如果需要多次排序或按下标取元素，先生成列表反而更直接。',
      followUp: '如果一个函数需要同时返回总条数 `len(data)` 和遍历 `data` 生成报表，直接传生成器进去会在哪个环节失败或产生静默空结果？',
    },
    {
      id: 'Q21',
      proficiency: '熟悉',
      contexts: ['面试常问', '项目常见'],
      category: '面向对象',
      prompt: 'Python 类变量和实例变量有什么区别？',
      answer: '类变量由类对象持有，可被实例查找；实例变量通常存放在实例自身。可变类变量会被所有实例共享，常见陷阱是把列表作为类级可变状态。',
      followUp: '假设类里定义了 `tags = []`，实例 `a` 执行 `a.tags.append("vip")` 与执行 `a.tags = ["vip"]`，分别会对另一个实例 `b.tags` 产生什么影响？',
    },
    {
      id: 'Q22',
      proficiency: '熟悉',
      contexts: ['项目常见'],
      category: '面向对象',
      prompt: 'Python 中继承、组合和鸭子类型分别表达什么？',
      answer: '继承复用或扩展行为，组合通过持有其他对象协作，鸭子类型关注对象是否提供所需行为。企业代码应优先看调用契约，避免仅凭类名推断能力。',
      followUp: '若函数只需调用 `obj.read()`，传入一个没继承任何基类但定义了 `read()` 的自定义类对象会怎样？和 Java 里要求实现接口才能传参相比有什么利弊？',
    },
    {
      id: 'Q23',
      proficiency: '熟悉',
      contexts: ['面试常问', '项目常见'],
      category: '面向对象',
      prompt: '`@property`、`@classmethod` 和 `@staticmethod` 有何区别？',
      answer: '`property` 提供属性式访问并可封装计算或校验；`classmethod` 接收类作为首个参数，适合备用构造方式；`staticmethod` 不自动接收实例或类，适合与类相关但不依赖它们的函数。',
      followUp: '如果有个子类 `Sub` 继承了父类的 `@classmethod from_json`，调用 `Sub.from_json(raw)` 时首参数 `cls` 指向谁？换成 `@staticmethod` 会失去什么能力？',
    },
    {
      id: 'Q24',
      proficiency: '必会',
      contexts: ['面试常问', '项目常见', '深入追问'],
      category: '惯用法',
      prompt: '装饰器是什么？为什么通常使用 `functools.wraps`？',
      answer: '装饰器接收可调用对象并返回替代或包装后的可调用对象。`wraps` 保留被包装对象的名称、文档和元数据，减少调试和框架反射问题。',
      followUp: '如果不加 `@functools.wraps`，对 FastAPI 路由函数或依赖函数套一层只接收 `*args, **kwargs` 的装饰器，在接口参数解析和 OpenAPI 文档生成时会出什么问题？',
    },
    {
      id: 'Q25',
      proficiency: '必会',
      contexts: ['面试常问', '项目常见'],
      category: '惯用法',
      prompt: '`with` 和上下文管理器解决什么问题？',
      answer: '用统一协议（`__enter__`/`__exit__`）管理进入和退出动作，常用于文件、锁和事务等资源。即使代码块异常退出，也能执行清理逻辑。',
      followUp: '当 `with` 代码块内部抛出 `ValueError` 时，`__exit__` 的三个参数会收到什么？如果 `__exit__` 返回了 `True`，外层还能看到这个异常吗？',
    },
    {
      id: 'Q26',
      proficiency: '必会',
      contexts: ['面试常问', '项目常见', '深入追问'],
      category: '类型系统',
      prompt: '类型注解会在 Python 运行时强制参数类型吗？',
      answer: '通常不会。注解提供静态分析、IDE 和文档信息，运行时校验需要显式逻辑或验证库（如 Pydantic）。运行环境和工具配置决定静态检查覆盖程度。',
      followUp: '`list[str]` 与运行时校验是什么关系？',
    },
    {
      id: 'Q27',
      proficiency: '熟悉',
      contexts: ['项目常见'],
      category: '工程基础',
      prompt: '什么是虚拟环境？为什么项目不应随意依赖系统 Python？',
      answer: '虚拟环境隔离项目安装的解释器包，减少项目间版本冲突。项目还应记录依赖和 Python 版本约束，使开发、测试和部署能重建环境。',
      followUp: '在终端里同时装有系统 `python3` 和虚拟环境 `.venv`，为什么有时执行 `pip install fastapi` 后运行 `python3 main.py` 仍提示 `ModuleNotFoundError`？怎么确认装到了哪？',
    },
    {
      id: 'Q28',
      proficiency: '熟悉',
      contexts: ['项目常见'],
      category: '测试',
      prompt: '`pytest` fixture 和参数化测试分别解决什么问题？',
      answer: 'fixture 复用测试所需的准备、依赖和清理；参数化用多组输入重复运行同一测试逻辑。测试应覆盖正常、边界和失败情况。',
      followUp: '如果用 `@pytest.mark.parametrize` 测试除法函数的 `(6, 2, 3)` 和 `(1, 0, ...)` 两组输入，其中一组失败时其余组还会跑吗？怎样顺便断言预期抛出的 `ZeroDivisionError`？',
    },
    {
      id: 'Q29',
      proficiency: '必会',
      contexts: ['项目常见'],
      category: 'FastAPI',
      prompt: 'FastAPI 中的路径参数、查询参数、请求体和响应模型分别是什么？',
      answer: '`GET /orders/42?include_items=true` 中的 `42` 匹配路径占位符，`include_items` 来自查询字符串。创建订单时，声明为 Pydantic 模型的参数通常从 JSON 请求体解析。`response_model` 约束返回数据并过滤未声明字段。',
      followUp: '如果路由写成 `@app.get("/orders/{order_id}")` 且 `order_id: int`，客户端请求 `/orders/abc` 时框架会直接返回什么状态码？若响应字典里多塞了 `password_hash` 字段，`response_model` 会怎么处理它？',
    },
    {
      id: 'Q30',
      proficiency: '必会',
      contexts: ['项目常见', '深入追问'],
      category: 'FastAPI',
      prompt: '依赖注入解决什么问题？阅读 `Depends(...)` 时应追踪什么？',
      answer: '把共享能力或请求级依赖提供给处理函数，便于复用、替换和测试。要追踪依赖创建时机、作用域、单请求内缓存、清理和异常路径。',
      followUp: '如果同一个请求里的路由和它的子依赖都写了 `Depends(get_current_user)`，默认情况下 `get_current_user` 会被调用几次？什么时候会故意传 `use_cache=False`？',
    },
    {
      id: 'Q31',
      proficiency: '必会',
      contexts: ['项目常见', '深入追问'],
      category: 'FastAPI',
      prompt: '使用 `yield` 提供数据库依赖时，资源生命周期如何管理？',
      answer: '`yield` 前创建会话，生成的值作为依赖传给路由，在 `finally` 中释放。默认请求作用域通常在发完响应后清理，支持 `scope="function"` 的版本允许在发送响应前清理。若提交失败需要改变响应，应在成功响应发出前完成提交。',
      followUp: '如果路由函数里抛了未捕获异常，或响应体是流式返回（`StreamingResponse`），`yield` 之后 `finally` 里的关闭动作分别在什么时候执行？如果提交数据库出错，此时响应头可能已经发出去了吗？',
    },
    {
      id: 'Q32',
      proficiency: '必会',
      contexts: ['面试常问', '项目常见'],
      category: '异步',
      prompt: 'coroutine、task 和 event loop 是什么？',
      answer: 'coroutine 是可暂停和恢复的异步计算；task 把 coroutine 纳入事件循环调度；event loop 驱动可等待操作并切换任务。并发不代表 CPU 代码自动并行。',
      followUp: '只写 `coro = fetch_user()` 而不 `await` 也不 `create_task`，`fetch_user` 函数体里的第一行代码会不会执行？之后会产生什么警告？',
    },
    {
      id: 'Q33',
      proficiency: '必会',
      contexts: ['面试常问', '项目常见', '深入追问'],
      category: '异步',
      prompt: '在 `async def` 里调用 `time.sleep()` 或同步 HTTP 客户端会怎样？',
      answer: '阻塞当前线程和事件循环，使该 loop 上其他协程无法及时运行。优先改用异步库，必要时将阻塞函数隔离到受控线程池。',
      followUp: '如果两个并发请求同时打到同一个 FastAPI 进程，一个调了 `async def` 里的 `time.sleep(5)`，另一个是只返回 `{"ok": True}` 的健康检查接口，健康检查的耗时会受到什么影响？改用普通 `def` 路由又会有何不同？',
    },
    {
      id: 'Q34',
      proficiency: '熟悉',
      contexts: ['项目常见', '深入追问'],
      category: '异步',
      prompt: '`asyncio.gather()` 和 `asyncio.create_task()` 分别常用于什么场景？',
      answer: '`create_task` 将一个协程交给事件循环调度，便于稍后等待或取消。`gather` 并发等待多个可等待对象，按输入顺序收集结果。默认情况下首个异常会向调用者传播，其余任务不会因此自动取消。',
      followUp: '给 `gather(t1, t2)` 传入两个任务，`t1` 在 0.1 秒后抛异常而 `t2` 需要 5 秒，默认行为下 `t2` 会立刻停止吗？若改成 `return_exceptions=True`，调用方拿到的结果列表该如何安全处理？',
    },
    {
      id: 'Q35',
      proficiency: '必会',
      contexts: ['面试常问', '深入追问'],
      category: '并发',
      prompt: '什么是 GIL？它是否意味着 Python 线程完全没用？',
      answer: '默认 CPython 构建中，同一解释器的 GIL 通常只允许一个线程执行 Python 字节码。阻塞 I/O 和一些原生扩展可以释放 GIL，线程依旧有用。纯 Python 的 CPU 密集任务可考虑多进程。Python 3.13 起提供可选 free-threaded 构建，判断并行行为前先核对构建及扩展支持。',
      followUp: '用 4 个线程分别跑纯 Python 循环累加 1 亿次，和 4 个线程分别请求外部 HTTP 接口，在默认 CPython 下两者的耗时对比趋势有什么区别？为什么不能默认认为升级到 Python 3.13 就自动没有 GIL 了？',
    },
    {
      id: 'Q36',
      proficiency: '熟悉',
      contexts: ['面试常问', '项目常见'],
      category: '并发',
      prompt: '线程、进程、`asyncio` 如何选择？',
      answer: 'I/O 并发可考虑 `asyncio` 或线程；CPU 密集型可考虑多进程或原生计算库。还要结合依赖是否异步、共享状态、取消语义、序列化成本和部署限制来判断。',
      followUp: '如果要同时处理 500 个外部 API 查询，其中一个依赖只提供同步 C 扩展且无法改写成异步，你会怎么权衡 `asyncio`、线程池和多进程？把大对象传给多进程时会多出哪一步开销？',
    },
    {
      id: 'Q37',
      proficiency: '熟悉',
      contexts: ['项目常见', '深入追问'],
      category: '工程实践',
      prompt: '连接池解决什么问题？池过小或过大分别可能怎样？',
      answer: '复用连接并限制并发连接数量。过小导致等待和排队，过大可能耗尽数据库连接。应结合进程数、实例数、数据库上限、请求时长和观测指标估算，并检查超时与连接回收。',
      followUp: '假设数据库上限是 100 连接，部署了 4 个 FastAPI 容器且每个容器起 4 个 worker 进程，单进程把连接池设成 10 时会发生什么？除调小池大小外，还要查哪一项超时配置避免请求无限挂起？',
    },
    {
      id: 'Q38',
      proficiency: '熟悉',
      contexts: ['项目常见', '深入追问'],
      category: '场景分析',
      prompt: 'FastAPI 接口响应突然变慢，你怎样定位？',
      answer: '先确认影响范围与时间点，再分段看入口排队、事件循环延迟、线程池、数据库连接池、慢查询、外部调用、序列化和资源耗尽。结合日志、指标、trace 与近期变更逐一验证，不要先把原因归结为 GIL。',
      followUp: '如何区分应用排队和数据库慢查询？',
    },
    {
      id: 'Q39',
      proficiency: '熟悉',
      contexts: ['项目常见', '深入追问'],
      category: '场景分析',
      prompt: '异步路由中有同步 SDK，短期不能替换，怎么办？',
      answer: '先验证调用是否阻塞及其耗时分布。可使用受控线程池隔离，并设置超时、并发上限和错误处理。长期评估异步客户端或独立任务队列，防止线程池被耗尽。',
      followUp: '如果用 `asyncio.to_thread` 把慢同步 SDK 丢进默认线程池，突发流量下该 SDK 卡住 30 秒，会连带拖慢同一进程里哪些其他操作？怎么防止线程被全部占满？',
    },
    {
      id: 'Q40',
      proficiency: '熟悉',
      contexts: ['项目常见', '深入追问'],
      category: '场景分析',
      prompt: '数据库连接池耗尽，排查顺序是什么？',
      answer: '查池等待时间、活动/空闲连接数、连接持有时长、事务未结束、异常路径泄漏、慢查询、并发峰值和进程实例数。先止损再定位，避免只盲目增大池。',
      followUp: '假设你在代码里先借出数据库连接开启事务，再发了一个没有超时的外部 HTTP 请求，这和“慢 SQL”都会占满连接池，你会在监控或日志里先看哪类证据来区分？',
    },
    {
      id: 'Q41',
      proficiency: '了解',
      contexts: ['项目常见'],
      category: '场景分析',
      prompt: '接口成功返回后，进程内后台任务偶尔丢失，如何提高可靠性？',
      answer: '进程内 task 不保证进程崩溃或重启后的持久性。重要任务应持久化到队列或任务表，设计确认、重试、幂等、死信/人工补偿和可观测状态。',
      followUp: '如果用 FastAPI 的 `BackgroundTasks` 发通知，请求返回 200 后容器刚好滚动发布重启，这条通知会怎样？如果改成外部队列投递，又得补上哪一个失败分支以防“订单落库了但消息没发出去”？',
    },
    {
      id: 'Q42',
      proficiency: '熟悉',
      contexts: ['面试常问', '项目常见'],
      category: '场景分析',
      prompt: '如何设计一个幂等的创建订单接口？',
      answer: '定义幂等键和作用域，在持久化边界建立唯一约束或原子状态转换，重复请求返回既有结果。处理并发竞争、超时重试、部分失败和键过期策略。',
      followUp: '如果同一个客户端带相同 `Idempotency-Key` 在 10 毫秒内并发发出两次请求，只在代码里先 `SELECT` 再 `INSERT` 为什么会失败？当第一次请求还在处理中或已经超时失败时，第二次请求该返回什么？',
    },
    {
      id: 'Q43',
      proficiency: '必会',
      contexts: ['项目常见'],
      category: '代码阅读',
      prompt: '阅读一个陌生 Python 项目时，如何快速建立结构地图？',
      answer: '先看 README、`pyproject.toml`、启动命令和目录；找到应用创建与路由注册；挑一条请求追踪到业务和数据访问；找配置、异常、日志、测试及外部依赖；记录未确认假设。',
      followUp: '打开一个 FastAPI 仓库后，如果找不到显式的路由清单，你会优先搜哪些关键字（如 `APIRouter`、`include_router` 或装饰器）来串起一次 `GET /orders/42` 的完整执行路径？',
    },
    {
      id: 'Q44',
      proficiency: '必会',
      contexts: ['面试常问', '深入追问'],
      category: '代码阅读',
      prompt: '下面代码输出什么，如何修复？\n\n```python\nfuncs = [lambda: i for i in range(3)]\nprint([f() for f in funcs])\n```',
      answer: '输出 `[2, 2, 2]`，调用时闭包读取循环结束后的 `i`。可以写成 `[lambda i=i: i for i in range(3)]`，输出 `[0, 1, 2]`。',
      followUp: '如果改成生成器表达式 `funcs = ((lambda: i) for i in range(3))` 再直接执行 `print([f() for f in funcs])`，输出会是 `[2, 2, 2]` 还是 `[0, 1, 2]`？若先执行 `fs = list(funcs)` 呢？',
    },
    {
      id: 'Q45',
      proficiency: '熟悉',
      contexts: ['项目常见'],
      category: '代码阅读',
      prompt: '判断下面逻辑的问题，并给出更安全的写法。\n\n```python\ndef find_user(users, user_id):\n    for user in users:\n        if user.id == user_id:\n            return user\n```',
      answer: '未找到时隐式返回 `None`，调用方可能把缺失情况当成对象使用。应明确返回类型和缺失语义，例如返回 `User | None` 并由调用方处理，或抛领域异常，取决于接口契约。',
      followUp: '如果调用方写 `user = find_user(users, 999); print(user.name)`，报错位置在函数内部还是调用方？若改为抛自定义 `NotFoundError`，FastAPI 路由层或异常处理器应如何区分“查无此人”和系统 bug？',
    },
  ],
  sidebarVideoLinks: [
    { label: '林粒粒呀：Python 快速入门 ↗', url: PYTHON_MAIN_VIDEO_URL },
    { label: '黑马：Python 教程合集 ↗', url: PYTHON_BACKUP_VIDEO_URL },
    { label: '黑马：FastAPI 教程 ↗', url: PYTHON_FASTAPI_VIDEO_URL },
    { label: 'FastAPI 中文教程 ↗', url: 'https://fastapi.tiangolo.com/zh/tutorial/' },
  ],
  sidebarVideoNote: '按专题直达分 P 选看，遇到旧工程配置请以官方文档与当前项目为准。',
};

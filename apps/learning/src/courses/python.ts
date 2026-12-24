import { applyCourseEnrichment } from './enrich';
import { pythonBasics } from './python-basics';
import { pyMod1Enrich, pyMod1Lab } from './python-enrich/mod1';
import { pyMod2Enrich, pyMod2Lab } from './python-enrich/mod2';
import { pyMod3Enrich, pyMod3Lab } from './python-enrich/mod3';
import { pyMod4Enrich, pyMod4Lab, pySetup } from './python-enrich/mod4';
import { DEFAULT_OVERVIEW_META, type LearningCourse } from './types';
import { videoPart, videoUrl } from './videos';

export const PYTHON_PROGRESS_STORAGE_KEY = 'ol:learn:python:v1';
export const PYTHON_MAIN_VIDEO_URL = videoUrl('python');
export const PYTHON_BACKUP_VIDEO_URL = videoUrl('pythonDetail');
export const PYTHON_FASTAPI_VIDEO_URL = videoUrl('fastapi');

const basePythonCourse: LearningCourse = {
  slug: 'python',
  codeLanguage: 'python',
  languageLabel: 'Python',
  storageKey: PYTHON_PROGRESS_STORAGE_KEY,
  basics: pythonBasics,
  pageTitle: 'Python 零基础入门与进阶 · 编程学习',
  pageDescription:
    '从第一行输出开始，跟着一张小票学习变量、判断、列表、元组、循环、字典和函数。进阶阅读包括 Python 核心语义与 FastAPI。',
  overview: {
    ...DEFAULT_OVERVIEW_META,
    title: 'Python 核心语义、FastAPI 阅读与自测',
    deck: '从一份订单被两个变量同时引用开始，学会读 Python 的容器和函数。再追踪一次 FastAPI 请求，看参数在哪里校验、数据从哪里来、会话何时关闭。',
    background: '核心语言 + FastAPI',
    goal: '能够顺畅读懂常见 Python / FastAPI 后端项目结构，识别动态类型与并发陷阱，并用“结论—机制—例子—限制”回答基础到场景自测题。',
    boundaries: [
      '点击知识点下方的视频，可以在本页对照代码阅读。遇到旧版工具/工程配置差异，请以官方文档和当前项目配置为准。',
      'Python 3.13+ 起提供的 free-threaded 是可选构建，默认 CPython 构建仍存在 GIL；回答并发问题时需注明构建版本与扩展兼容性。',
      '在 `async def` 协程中执行 `time.sleep` 或同步 HTTP/数据库阻塞调用会阻塞当前事件循环，导致其他协程无法及时调度。',
      '本页题库为结合官方文档与公开题单整理改编和补充的自测要点，供口答自测核对，不代表任何特定公司的真题或频率统计。',
    ],
  },
  mainVideoLabel: 'Bilibili 视频 · Python 入门',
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
  roadmapHeading: '进阶课',
  roadmapMeta: '勾选完成状态自动保存在本机浏览器',
  modules: [
    {
      id: 'py-mod-1',
      title: '模块一 · 动态对象模型与订单数据',
      focus: '从一份订单开始，看清赋值后谁和谁共用数据，再试试查不到订单时函数该返回什么。',
      checkpoint: {
        title: '订单数据和函数返回值',
        criteria: [
          '能用同一份订单解释 `==` 和 `is` 的区别。',
          '能从已付款的订单列表里取出第一笔，并处理列表为空的情况。',
          '能解释为什么优惠 0 分要保留，以及为什么连续调用函数不应共用默认列表。',
        ],
      },
      topics: [
        {
          // id 对应本机已经保存的勾选记录，页面的专题编号由 code 决定。
          id: 'day-1',
          code: 'PY-01',
          title: '赋值、相等与同一个对象',
          problem: '只改了 `alias`，为什么原订单也变成已付款？',
          summary: '第一行创建一个字典。第二行给这个字典又取了一个名字 `alias`，两边用的仍是同一份订单。写入 `alias["status"]` 时，`order` 也就读到了新状态。最后新建的 `other` 内容相同，`==` 为真，但它是另一个字典，所以 `is` 为假。',
          proficiency: '必会',
          contexts: ['面试常问', '项目常见'],
          pitfall: '`copy()` 只复制最外层。如果字典里还有商品列表，两个字典可能仍然指向同一份列表。第 6 节会验证这一点。',
          codeExample: {
            language: 'python',
            caption: '用两个名字查看 42 号订单',
            code: `order = {"id": 42, "status": "pending"}
alias = order
alias["status"] = "paid"
print(order["status"], order is alias)

other = {"id": 42, "status": "paid"}
print(order == other, order is other)`,
            output: 'paid True\nTrue False',
          },
          videoLinks: [videoPart('python', 8, '变量')],
          exercise: '把第二行改成 `alias = order.copy()`，两行输出会怎么变？',
          answer: '先输出 `pending False`，再输出 `False False`。复制后两个字典各有自己的状态字段，原订单仍是待付款。',
          tasks: ['用两个变量引用同一列表并分别演示原地修改与重新赋值', '对比 `is None` 与真假值判断的语义差异'],
          questions: ['Q1', 'Q2', 'Q3'],
        },
        {
          id: 'day-2',
          code: 'PY-02',
          title: '从列表里筛选和切片',
          problem: '订单 41 还没付款，为什么取第一笔已付款订单会得到 42？',
          summary: '先读方括号里的 `for`，它让 `o` 依次代表每张订单。右边的 `if` 留下已付款的两张，左边的 `o["id"]` 只取编号。这样一行写完遍历、筛选和取值，叫列表推导式。最后的 `[:1]` 从下标 0 开始，在下标 1 前停下，结果仍是列表。',
          proficiency: '必会',
          contexts: ['面试常问', '项目常见'],
          pitfall: '如果还要保证先后顺序，就用列表保存结果。用集合去重会丢失原有的顺序约定。',
          codeExample: {
            language: 'python',
            caption: '筛出已付款编号，再取第一项',
            code: `orders = [
    {"id": 41, "paid": False},
    {"id": 42, "paid": True},
    {"id": 43, "paid": True},
]
paid_ids = [o["id"] for o in orders if o["paid"]]
print(paid_ids)
print(paid_ids[:1])`,
            output: '[42, 43]\n[42]',
          },
          videoLinks: [
            videoPart('python', 18, '列表'),
            videoPart('pythonDetail', 71, '切片'),
          ],
          exercise: '把三张订单的 `paid` 都改成 `False`。再把最后一行改用 `paid_ids[0]`，两次取值有什么区别？',
          answer: '没有已付款订单时，`[:1]` 安全地返回 `[]`。`[0]` 则要求第一个位置确实存在，空列表会报 `IndexError`。',
          tasks: ['用列表保存订单顺序、用集合去重，再用字典按编号查订单', '实现简单词频统计并识别 `append` 与 `extend` 差异'],
          questions: ['Q7', 'Q4', 'Q5', 'Q6', 'Q9'],
        },
        {
          id: 'day-3',
          code: 'PY-03',
          title: '零值与缺省值',
          problem: '优惠是 0 分，和没有填写优惠，应该显示成同一种结果吗？',
          summary: '`cents: int | None` 表示参数可以是整数，也可以是表示缺省的 `None`。箭头后的 `str` 表示函数预期返回文字。传入 0 时，`0 is None` 为假，走到最后一行，`f` 字符串把数字放进花括号所在的位置。传入 `None` 时，函数直接返回 `"none"`。',
          trace: {
            columns: ['传入的值', '是 None 吗', '返回文字'],
            rows: [
              ['0', '否，继续格式化', '0c'],
              ['None', '是，直接返回', 'none'],
              ['5', '否，继续格式化', '5c'],
            ],
          },
          proficiency: '必会',
          contexts: ['面试常问', '项目常见'],
          pitfall: '同样的区别也出现在搜索框里。空字符串可能表示用户主动清空，`None` 则可能表示这次没提供该字段。',
          codeExample: {
            language: 'python',
            caption: '格式化优惠金额 · Python 3.10 及以上',
            code: `def format_discount(cents: int | None) -> str:
    if cents is None:
        return "none"
    return f"{cents}c"

print(format_discount(0))
print(format_discount(None))`,
            output: '0c\nnone',
          },
          videoLinks: [videoPart('python', 15, '回顾条件判断')],
          exercise: '把判断改成 `if not cents:`。传入 0、`None` 和 5，各显示什么？',
          answer: '依次为 `none`、`none` 和 `5c`。0 和 `None` 在条件判断中都算假。业务上只有缺省值需要特殊处理，所以这里要用 `is None`。',
          tasks: ['对 `[None, 0, 5]` 逐个应用这个函数，打印三笔优惠的显示文字', '标出代码中 `if x:` 与 `if x is not None:` 的边界'],
          questions: ['Q10'],
        },
        {
          id: 'day-4',
          code: 'PY-04',
          title: '函数的默认参数',
          problem: '先给一张订单加 vip 标签，为什么下一张订单可能也带上它？',
          summary: 'Python 定义函数时就会计算一次默认值。如果把空列表直接写在参数里，后续省略这个参数的调用会共用它。这里把默认值设为 `None`，每次走进 `if` 都创建新的列表。传入已有列表时，`append` 仍会改动那份列表。',
          proficiency: '必会',
          contexts: ['面试常问', '项目常见', '深入追问'],
          pitfall: '如果函数承诺不改变调用方的数据，收到已有列表时也应先复制，再向副本追加。',
          codeExample: {
            language: 'python',
            caption: '每张订单各自保存标签',
            code: `def add_tag(tag, tags=None):
    if tags is None:
        tags = []
    tags.append(tag)
    return tags

print(add_tag("vip"))
print(add_tag("rush"))`,
            output: '[\'vip\']\n[\'rush\']',
          },
          videoLinks: [videoPart('python', 23, '函数')],
          exercise: '先创建 `shared = []`，然后两次调用都用第二个参数传入 `shared`。第二次会得到什么？',
          answer: '得到 `["vip", "rush"]`。显式传入同一个列表，两次调用都直接向它追加。',
          tasks: ['复现并修复可变默认参数共享状态的问题', '阅读一段带 `*args` / `**kwargs` 透传的封装函数'],
          questions: ['Q11', 'Q12', 'Q13'],
        },
        {
          id: 'day-5',
          code: 'PY-05',
          title: '异常处理与返回顺序',
          problem: '查不到 99 号订单，为什么返回之前仍然会打印一条记录？',
          summary: '先试着从字典查订单。42 存在，进入 `else` 准备返回状态。99 不存在，字典会抛出 `KeyError`，由 `except` 接住并准备返回 `None`。两条路真正离开函数之前，都要先执行 `finally`，因此记录总是先出现。',
          proficiency: '必会',
          contexts: ['面试常问', '项目常见'],
          pitfall: '不要在 `finally` 中再写 `return`，它可能覆盖先前的返回值或掩盖异常。模块被导入时也会执行顶层语句，演示调用可以放进 `if __name__ == "__main__":`。',
          codeExample: {
            language: 'python',
            caption: '一笔查到，一笔没查到',
            code: `orders = {42: "paid"}

def load_order(order_id):
    try:
        status = orders[order_id]
    except KeyError:
        return None
    else:
        return status
    finally:
        print(f"checked {order_id}")

print(load_order(42))
print(load_order(99))`,
            output: 'checked 42\npaid\nchecked 99\nNone',
          },
          videoLinks: [videoPart('python', 33, '捕获和处理异常')],
          exercise: '把 `finally` 换成普通的函数末尾语句，放在两个 `return` 后面。还会打印记录吗？',
          answer: '不会。两个分支都已经返回。只有放在 `finally` 里的清理语句才会在这两次返回前都执行。',
          tasks: ['画出多文件项目的 `import` 依赖与顶层副作用', '检查一段异常处理代码是否捕获了过宽的异常类型'],
          questions: ['Q15'],
        },
      ],
    },
    {
      id: 'py-mod-2',
      title: '模块二 · 复制订单与处理多笔数据',
      focus: '试着备份订单、逐条读取编号，再把合计金额和操作记录写成可复用的代码。',
      checkpoint: {
        title: '复制和遍历订单',
        criteria: [
          '能预测修改内层列表后，原订单、浅拷贝和深拷贝分别是什么。',
          '能说明生成器读完后，为什么再读一次会得到空列表。',
          '能找出类中计算金额的位置，并用一个断言核对结果。',
        ],
      },
      topics: [
        {
          id: 'day-8',
          code: 'PY-06',
          title: '浅拷贝与深拷贝',
          problem: '复制了订单再加一杯牛奶，原订单怎么也多了一杯？',
          summary: '原订单分两层，外面是字典，里面是商品列表。`copy()` 只新建外层字典，内层列表仍被两份订单共用。`deepcopy` 在追加牛奶之前已经复制了列表，所以那份备份只保留茶。',
          trace: {
            columns: ['查看哪一份', '是否共用内层列表', '追加后的商品'],
            rows: [
              ['原订单', '原有的列表', '茶、牛奶'],
              ['浅拷贝', '是', '茶、牛奶'],
              ['深拷贝', '否', '茶'],
            ],
          },
          proficiency: '熟悉',
          contexts: ['面试常问', '深入追问'],
          pitfall: '共享还会出现在循环创建的函数里。`lambda: i` 会在调用时才读 `i`。想记住每轮的编号，可用 `lambda i=i: i`，再用 Q44 检查。',
          codeExample: {
            language: 'python',
            caption: '同时观察原订单、浅拷贝和深拷贝',
            code: `from copy import deepcopy

order = {"items": ["茶"]}
draft = order.copy()
backup = deepcopy(order)
draft["items"].append("牛奶")

print(order["items"])
print(draft["items"])
print(backup["items"])`,
            output: '[\'茶\', \'牛奶\']\n[\'茶\', \'牛奶\']\n[\'茶\']',
          },
          videoLinks: [videoPart('pythonCopy', 77, '浅拷贝和深拷贝的内存分析')],
          exercise: '把追加语句换成 `draft["items"] = ["牛奶"]`。这次原订单会变吗？',
          answer: '原订单仍是 `["茶"]`。这次只替换了草稿字典里的引用，没有修改两边原先共享的列表。',
          tasks: ['对比 `list.copy()`、`copy.deepcopy()` 对嵌套字典的影响', '把第二种商品放进嵌套字典，比较浅拷贝和深拷贝后修改商品数量的影响'],
          questions: ['Q17'],
        },
        {
          id: 'day-9',
          code: 'PY-07',
          title: '生成器与一次性遍历',
          problem: '同一个生成器读两遍，第二遍为什么拿不到订单号？',
          summary: '调用 `order_ids()` 会得到一个生成器。每次读到 `yield`，它交出一个编号并停在原处，下次再接着往后走。第一次 `list(gen)` 一直取到结束。第二次仍在使用同一个生成器，已经没有下一项了。',
          proficiency: '熟悉',
          contexts: ['面试常问', '项目常见'],
          pitfall: '结果要反复访问时可以在第一次读取时存成列表。数据量大、只读一次时，边读边处理更节省内存。',
          codeExample: {
            language: 'python',
            caption: '连续读取两次同一批编号',
            code: `def order_ids():
    for oid in (41, 42, 43):
        yield oid

gen = order_ids()
print(list(gen))
print(list(gen))`,
            output: '[41, 42, 43]\n[]',
          },
          videoLinks: [videoPart('generator', 1, 'yield 与生成器')],
          exercise: '在第一次 `list(gen)` 之前插入 `print(next(gen))`，原来两行输出会变成什么？',
          answer: '新增的一行先取走 41。后面依次得到 `[42, 43]` 和 `[]`。如果要重新遍历，需要重新调用 `order_ids()`。',
          tasks: ['用生成器按行流式过滤大文本', '辨认项目里用于资源清理的 `yield`（如 FastAPI 依赖）与数据流 `yield` 的区别'],
          questions: ['Q8', 'Q19', 'Q20'],
        },
        {
          id: 'day-10',
          code: 'PY-08',
          title: '订单对象与计算属性',
          problem: '订单只保存了分，为什么可以直接读取以元为单位的金额？',
          summary: '`@dataclass` 根据声明的字段生成初始化方法。创建两张订单时，它们各自保存金额。`@property` 让你可以像读字段一样读 `amount_yuan`。每次读取都会把当前实例，也就是 `self`，保存的分数除以 100。',
          proficiency: '熟悉',
          contexts: ['项目常见', '面试常问'],
          pitfall: '如果把一份可变的商品列表直接写在普通类的类体里，不同订单可能共用它。每个实例都应有自己的商品列表。',
          codeExample: {
            language: 'python',
            caption: '从 1200 分换算到 12 元',
            code: `from dataclasses import dataclass

@dataclass
class Order:
    id: int
    amount_cents: int

    @property
    def amount_yuan(self):
        return self.amount_cents / 100

order = Order(42, 1200)
print(order.amount_yuan)
order.amount_cents = 1500
print(order.amount_yuan)`,
            output: '12.0\n15.0',
          },
          videoLinks: [videoPart('python', 27, '创建类与实例')],
          exercise: '在最后再写 `print(order.amount_cents)`。换算过程会把原字段改成元吗？',
          answer: '显示 1500。计算属性返回的是换算结果，原字段依旧以分为单位。',
          tasks: ['给订单定义 `@dataclass`，用只读属性计算以元为单位的金额', '追踪代码里隐式契约（鸭子类型）依赖了哪些方法'],
          questions: ['Q21', 'Q22', 'Q23'],
        },
        {
          id: 'day-11',
          code: 'PY-09',
          title: '装饰器与自动清理',
          problem: '读取备注的函数只有一行返回语句，为什么调用前有日志，返回后文件也关了？',
          summary: '`@log_call` 把读取函数交给外层的 `wrapper`。调用时先打印名字，再把参数交给原函数。`StringIO` 在内存里模拟一份文件，`with` 负责在离开代码块时关闭它。最后读取 `closed` 就能检查是否已经关闭。',
          proficiency: '必会',
          contexts: ['项目常见', '面试常问'],
          pitfall: '自定义装饰器忘记 `@functools.wraps` 会丢失原函数名和签名元数据，干扰 FastAPI 反射或调试日志。',
          codeExample: {
            language: 'python',
            caption: '用内存里的备注演示打开和关闭',
            code: `from functools import wraps
from io import StringIO

def log_call(fn):
    @wraps(fn)
    def wrapper(*args, **kwargs):
        print("call", fn.__name__)
        return fn(*args, **kwargs)
    return wrapper

@log_call
def read_note(file):
    return file.read()

with StringIO("少糖") as note:
    print(read_note(note))
print(note.closed)`,
            output: 'call read_note\n少糖\nTrue',
          },
          videoLinks: [videoPart('pythonDetail', 155, '装饰器')],
          exercise: '把 `print(note.closed)` 移到 `with` 内部并缩进，它会打印什么？',
          answer: '此时仍在代码块内，打印 `False`。离开代码块之后才关闭，即使读取时发生异常也会执行退出处理。',
          tasks: ['阅读一个日志或路由注册装饰器的调用链路', '检查文件、锁、数据库会话是否放在 `with` 或 `finally` 中释放'],
          questions: ['Q24', 'Q25', 'Q14', 'Q18', 'Q44'],
        },
        {
          id: 'day-12',
          code: 'PY-10',
          title: '类型注解与测试',
          problem: '参数明明标成了整数，传入文字为什么还能跑完？',
          summary: '`price: int` 为编辑器和类型检查器提供提示。直接运行时，乘号仍按收到的值工作，数字乘 2 得到两倍，文字乘 2 就重复两遍。这里的 `assert` 用已知输入核对结果，条件不成立时会抛出 `AssertionError`。',
          proficiency: '必会',
          contexts: ['项目常见', '面试常问'],
          pitfall: '项目里可以把不同输入和预期结果写成 `pytest` 参数化测试。先看 `pyproject.toml` 确认测试依赖与运行环境。',
          codeExample: {
            language: 'python',
            caption: '同一段乘法，传入两种类型',
            code: `def subtotal(price: int) -> int:
    return price * 2

print(subtotal(12))
print(subtotal("12"))
assert subtotal(12) == 24`,
            output: '24\n1212',
          },
          videoLinks: [videoPart('python', 34, '测试与断言')],
          exercise: '把断言改为 `assert subtotal("12") == 24`，会发生什么？',
          answer: '函数返回字符串 `"1212"`，和整数 24 不相等，断言失败。先在读取数据处把合法数字文字转换为整数，再调用这个函数。',
          tasks: ['确认项目使用的虚拟环境工具与 `pyproject.toml` 依赖段', '读懂一段带 `@pytest.fixture` 和 `@pytest.mark.parametrize` 的测试'],
          questions: ['Q26', 'Q27', 'Q28'],
        },
      ],
    },
    {
      id: 'py-mod-3',
      title: '模块三 · 用 FastAPI 查订单',
      focus: '沿着请求的先后顺序，找出参数在哪里校验、连接何时归还，以及一次查询慢在哪里。',
      checkpoint: {
        title: '一次查单请求',
        criteria: [
          '能用 42、99 和 abc 解释成功、查无订单和参数错误的区别。',
          '能找到会话的创建与关闭位置，说明发生异常时如何清理。',
          '能从日志区分等待连接和真正执行查询花费的时间。',
        ],
      },
      topics: [
        {
          id: 'day-15',
          code: 'PY-11',
          title: '读懂一条 FastAPI 路由',
          problem: '同一个查询地址，把订单号从 42 改成 99 或 abc，为什么会得到三种响应？',
          summary: '路径里的 `{order_id}` 对应函数参数。FastAPI 先尝试把它转成整数，`abc` 在这里就不合格。42 和 99 都能进入函数，接下来才查订单。查不到时主动抛出 404，查到后由 `OrderOut` 决定返回哪些字段。',
          trace: {
            columns: ['请求路径', '在哪一步决定结果', '状态码'],
            rows: [
              ['/orders/42', '找到订单', '200'],
              ['/orders/99', '查找后发现不存在', '404'],
              ['/orders/abc', '整数校验未通过', '422'],
            ],
          },
          proficiency: '必会',
          contexts: ['项目常见'],
          pitfall: '误把普通 Python 类型注解当成 Pydantic 运行时校验，或在 `response_model` 中意外泄露敏感字段。',
          codeExample: {
            language: 'python',
            caption: '订单查询路由 · 依赖项目中的应用、响应模型和会话',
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
            effect: '查询 42 返回 200 和已付款订单。查询 99 返回 404。输入 abc 时，默认参数校验返回 422。',
          },
          videoLinks: [
            videoPart('fastapi', 4, '路由'),
            videoPart('fastapi', 5, '路径参数'),
          ],
          exercise: '给 `/orders/42` 加上 `?include_items=true`。这一项会传到哪里？',
          answer: '查询参数会解析成布尔值 `True`，再以 `with_items` 传给查询函数。响应中最终是否有明细，还要看 `OrderOut` 的字段定义。',
          tasks: ['画出一个 FastAPI 项目的路由、Service、Repository、配置与测试依赖图', '区分接口边界的 Pydantic 校验与内部函数的纯类型提示'],
          questions: ['Q29'],
        },
        {
          id: 'day-16',
          code: 'PY-12',
          title: '依赖注入与会话关闭',
          problem: '查不到订单时，路由会提前退出。已经借出的会话由谁关掉？',
          summary: '上一节的 `Depends(get_session)` 让框架先运行这个函数。执行到 `yield` 时，会话交给路由，函数暂时停下。到了依赖退出阶段，成功和异常两条路径都会进入 `finally`，所以关闭操作只需写在一处。',
          proficiency: '必会',
          contexts: ['项目常见', '深入追问'],
          pitfall: '把需要事务回滚的 `db.commit()` / `db.rollback()` 归属写模糊，或异常分支漏掉会话关闭。',
          codeExample: {
            language: 'python',
            caption: '会话依赖 · SessionLocal 由项目提供',
            code: `def get_session():
    session = SessionLocal()
    try:
        yield session       # 注入给路由；路由返回或抛 HTTPException 后继续向下
    finally:
        session.close()     # 无论成功或 404/500 都会释放连接`,
            effect: '每次创建的会话在该依赖退出时关闭。路由返回 404 也会经过清理。',
          },
          videoLinks: [videoPart('fastapi', 16, '依赖注入')],
          exercise: '如果把 `session.close()` 改成紧跟在 `yield` 后面的普通语句，并移除 `try/finally`，还可靠吗？',
          answer: '不可靠。异常可能从 `yield` 处重新抛出，后续普通语句就不会执行。把必须执行的清理放回 `finally`。',
          tasks: ['追踪一个带鉴权与 DB 会话依赖的接口执行顺序', '画出异常抛出时 `yield` 后半段 `finally` 的清理路径'],
          questions: ['Q30', 'Q31'],
        },
        {
          id: 'day-17',
          code: 'PY-13',
          title: '协程什么时候让出执行机会',
          problem: '两个接口都要等两秒，为什么其中一个会让其他请求也跟着等？',
          summary: '同一个事件循环在不同任务之间切换。`time.sleep` 让执行循环的线程停住，两秒内其他任务也没机会运行。`await asyncio.sleep` 会先挂起当前任务，等计时结束再继续，期间循环可以处理其他请求。',
          proficiency: '必会',
          contexts: ['面试常问', '项目常见', '深入追问'],
          pitfall: '在 `async def` 路由中调用 `time.sleep`、`requests.get` 或同步 ORM 查询；或者无界 `create_task` 却不保留引用与异常处理。',
          codeExample: {
            language: 'python',
            caption: '两条路由 · 依赖 FastAPI 应用和相应导入',
            code: `@app.get("/bad-async")
async def bad():
    time.sleep(2)                # 阻塞事件循环：同一循环的其他任务需要等待
    return {"ok": True}

@app.get("/good-async")
async def good():
    await asyncio.sleep(2)       # 挂起并让出事件循环，可并发处理其他请求
    return {"ok": True}`,
            effect: '单独访问时两条路由都约等两秒。并发访问同一个事件循环时，第一条路由会拖慢其他任务。',
          },
          videoLinks: [videoPart('asyncio', 1, 'asyncio 与协程')],
          exercise: '将第一条路由改成 `async def` 就足够了吗？应该改哪一行？',
          answer: '它已经是 `async def`。真正卡住线程的是 `time.sleep(2)`，应当换成能让出执行机会的等待方式。',
          tasks: ['对比 `time.sleep` 与 `asyncio.sleep` 在并发任务下的调度行为', '审查 FastAPI 路由：区分 `async def`（跑在事件循环）与普通 `def`（FastAPI 放到线程池）'],
          questions: ['Q32', 'Q33', 'Q34', 'Q39'],
        },
        {
          id: 'day-18',
          code: 'PY-14',
          title: '线程、进程与 GIL',
          problem: '三笔订单可以分给不同线程处理，为什么不能据此断定计算快了三倍？',
          summary: '`max_workers=2` 允许线程池最多使用两个工作线程，`map` 按输入顺序交回结果。等待网络时，一个线程可以把执行机会留给另一个。默认启用 GIL 的 CPython 中，多个线程对纯 Python 计算通常无法同时执行字节码。',
          proficiency: '熟悉',
          contexts: ['面试常问', '深入追问'],
          pitfall: '纯计算还可以评估多进程，但会增加通信和启动成本。讨论 GIL 时先确认当前构建是否启用了它，不能只看 Python 版本号。',
          codeExample: {
            language: 'python',
            caption: '把三笔金额交给两个工作线程',
            code: `from concurrent.futures import ThreadPoolExecutor

def subtotal(price):
    return price * 2

with ThreadPoolExecutor(max_workers=2) as pool:
    print(list(pool.map(subtotal, [12, 8, 15])))`,
            output: '[24, 16, 30]',
          },
          videoLinks: [videoPart('pythonDetail', 158, '多线程与并行')],
          exercise: '把工作线程数改成 1，列表的值或顺序会变吗？',
          answer: '都不会变。结果只由输入决定。要判断并发是否有帮助，需要用真实工作量分别测耗时，再区分等待时间和计算时间。',
          tasks: ['为 HTTP 聚合、图片压缩、数据库批处理分别写出合理的并发模型选择', '核验目标部署环境的 Python 版本与是否启用 free-threaded 构建'],
          questions: ['Q35', 'Q36'],
        },
        {
          id: 'day-19',
          code: 'PY-15',
          title: '用日志定位慢请求',
          problem: '查一笔订单用了 910 毫秒，究竟是查得慢，还是等连接太久？',
          summary: '示例日志中有两笔请求穿插出现。沿着相同的请求编号 `r7` 读，先等了 860 毫秒才借到连接，真正执行查询只用了 50 毫秒。先排查连接是否及时归还，以及同时有多少请求在等待。',
          proficiency: '熟悉',
          contexts: ['项目常见', '深入追问'],
          pitfall: '只看到单个 worker 池大小合理，忽略了多副本 × 多 worker × 池上限直接打满数据库。',
          codeExample: {
            language: 'text',
            caption: '两笔请求交错出现的示例日志',
            code: `r7  GET /orders/42  pool_wait=860ms
r8  GET /orders/99  pool_wait=5ms
r8  GET /orders/99  query=13ms  status=404
r7  GET /orders/42  query=50ms  status=200`,
            effect: '请求 r7 的两段耗时相加为 910 毫秒，其中等待连接约占 95%。',
          },
          videoLinks: [videoPart('pool', 21, '数据库连接池的工作方式')],
          exercise: '有 3 个副本，每个副本有 2 个工作进程，每个进程的连接池最多开 10 个连接。最大总连接数是多少？',
          answer: '独立连接池且没有额外溢出连接时，理论上限是 3 × 2 × 10 = 60。实际还要为其他服务和维护任务留出空间。',
          tasks: ['找出项目中的全局异常处理器与外部调用超时配置', '核对日志字段能否把单次慢请求串起来'],
          questions: ['Q37', 'Q40'],
        },
      ],
    },
    {
      id: 'py-mod-4',
      title: '模块四 · 跟着订单读项目',
      focus: '从项目入口找到订单代码，跟踪重复付款、遗漏返回值和副本被改动这三个问题。',
      checkpoint: {
        title: '从入口定位问题',
        criteria: [
          '能沿着入口、路由、业务逻辑和数据读写找到处理一笔订单的代码。',
          '能解释同一请求重试时，怎样确认付款状态只改变一次。',
          '能给查询失败和修改订单副本各写一个小测试。',
        ],
      },
      topics: [
        {
          id: 'day-21',
          code: 'PY-16',
          title: '从入口找到业务代码',
          problem: '拿到一个陌生项目，怎样找到“已付款”这个状态从哪里来？',
          summary: '先定位启动文件 `main.py`，确认它注册了哪些路由。再顺着 `/orders/{id}` 找处理函数，看它调用哪个业务函数。最后在存储层找到状态的来源，用对应测试确认预期。目录名只是线索，实际调用关系更可靠。',
          proficiency: '必会',
          contexts: ['项目常见'],
          codeExample: {
            language: 'text',
            caption: '订单服务的目录和职责',
            code: `app/
  main.py             注册路由
  routes/orders.py    解析订单号
  service/orders.py   判断支付状态
  store/orders.py     读取订单
tests/
  test_orders.py      核对响应`,
            effect: '入口注册路由，路由处理请求，业务层判断状态，存储层读取数据。测试记录了预期行为。',
          },
          videoLinks: [videoPart('fastapi', 31, '工程结构')],
          exercise: '产品要求增加“已退款”状态。先看哪两处才能确定改动是否正确？',
          answer: '先看业务层如何解释状态，再看测试如何断言返回结果。如果存储层或响应模型限定了可用状态，还需同步核对这些边界。',
          tasks: ['记录 Python 版本、依赖来源、环境变量和启动命令', '标记未确认的隐式约定（如导入注册副作用）'],
          questions: ['Q43', 'Q16'],
        },
        {
          id: 'day-22',
          code: 'PY-17',
          title: '从请求追到订单写入',
          problem: '顾客重复点了两次付款确认，订单状态会被更新两次吗？',
          summary: '先用请求编号找到处理记录，再判断订单当前状态。示例用同一请求编号识别重复操作，第二次直接取第一次的处理结果。这种重复执行仍保持一次业务效果的性质叫幂等性。',
          proficiency: '必会',
          contexts: ['项目常见', '深入追问'],
          pitfall: '忽略后台任务（`BackgroundTasks`）或事件钩子在进程重启/崩溃时可能丢失，误以为接口返回 200 就一定持久化完成。',
          codeExample: {
            language: 'text',
            caption: '订单状态变更的示例记录',
            code: `订单 42   状态 pending
请求 A    首次处理，状态改为 paid，保存结果
请求 A    已有记录，返回上次结果
订单 42   状态 paid`,
            effect: '两次请求都成功拿到了结果，但只有第一次把订单状态从 pending 改成 paid。',
          },
          videoLinks: [videoPart('fastapi', 27, '更新数据的处理路径')],
          exercise: '如果第一次已经改了订单，回复前进程退出，重试时仅看内存记录能避免重复操作吗？',
          answer: '不能。内存记录可能已经丢失。需要让业务变更和去重记录可靠地一起保存，并处理并发的重复请求。',
          tasks: ['标注一条写入请求的校验、事务、重试与幂等边界', '判断异步或后台任务失败后的恢复方式'],
          questions: ['Q38', 'Q41', 'Q42'],
        },
        {
          id: 'day-23',
          code: 'PY-18',
          title: '排查没有返回值的分支',
          problem: '查 42 能拿到状态，查 99 却在调用方出错。问题从哪一行开始？',
          summary: '循环找到匹配项时才执行 `return`。找不到 99 时，循环结束，函数走到末尾，Python 自动返回 `None`。打印它可以正常运行，但直接对它用 `["status"]` 就会出错。',
          proficiency: '熟悉',
          contexts: ['项目常见', '面试常问', '深入追问'],
          codeExample: {
            language: 'python',
            caption: '分别走过查到和未查到两条路径',
            code: `orders = [{"id": 42, "status": "paid"}]

def find_order(order_id):
    for order in orders:
        if order["id"] == order_id:
            return order

print(find_order(42)["status"])
print(find_order(99))`,
            output: 'paid\nNone',
          },
          videoLinks: [videoPart('python', 33, '识别和处理异常')],
          exercise: '怎样让调用方在查不到时显示“未找到”，并保留其他异常？',
          answer: '先用 `order = find_order(99)` 保存结果。若 `order is None` 就输出“未找到”，否则再取状态。这样不会把其他程序错误一起吞掉。',
          tasks: ['分析同步 SDK 在异步路由中的受控隔离方案', '审查函数缺失分支是否隐式返回 `None` 导致下游 `AttributeError`'],
          questions: ['Q13', 'Q15', 'Q45'],
        },
        {
          id: 'day-25',
          code: 'PY-19',
          title: '综合复盘 · 修改订单副本',
          problem: '给预览单加了一行商品，还把它标成已支付。原单会跟着改变哪些内容？',
          summary: '先分别看两次修改。`preview["status"]` 给副本换了一个字段，原单的状态没有变。`append` 操作的是两份订单共享的列表，所以原单也多了一项。用这两行解释清楚自己复制了哪一层，比背定义更容易判断真实代码。',
          proficiency: '了解',
          contexts: ['面试常问'],
          codeExample: {
            language: 'python',
            caption: '先预测，再运行复盘案例',
            code: `order = {"status": "pending", "items": ["茶"]}
preview = order.copy()
preview["status"] = "paid"
preview["items"].append("牛奶")

print(order["status"])
print(order["items"])`,
            output: 'pending\n[\'茶\', \'牛奶\']',
          },
          videoLinks: [videoPart('pythonCopy', 77, '复习嵌套对象的复制')],
          exercise: '只改追加商品这一行，让原单保持原样，同时保留预览单里的两样商品。',
          answer: '改成 `preview["items"] = preview["items"] + ["牛奶"]`。加法创建新列表，只把它交给预览单。原单保留一杯茶。',
          tasks: ['筛出“必会 + 面试常问”且待复习的题目集中口答', '把易混淆点整理成个人对照笔记'],
          questions: ['Q1', 'Q17'],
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
      prompt: 'Python 的 `for` 循环结束后，还能读到循环变量吗？',
      answer: '普通 `for` 循环不会单独创建作用域。每轮取出一个元素并赋给变量，循环结束后最后一次赋值仍在。若一次也没执行，循环不会给变量赋值，此前有旧值就保留旧值。',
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
      followUp: '若函数只需调用 `obj.read()`，传入一个没继承任何基类但定义了 `read()` 的自定义类对象会怎样？换成没有 `read` 方法的对象时，错误会发生在哪一行？',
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
    { label: '▶ 林粒粒呀：Python 快速入门', url: PYTHON_MAIN_VIDEO_URL },
    { label: '▶ 黑马：Python 教程合集', url: PYTHON_BACKUP_VIDEO_URL },
    { label: '▶ 黑马：FastAPI 教程', url: PYTHON_FASTAPI_VIDEO_URL },
    { label: 'FastAPI 中文教程 ↗', url: 'https://fastapi.tiangolo.com/zh/tutorial/' },
  ],
  sidebarVideoNote: '点击视频在本页播放。旧版工程配置请以官方文档和当前项目为准。',
};

export const pythonCourse: LearningCourse = applyCourseEnrichment(basePythonCourse, {
  setup: pySetup,
  moduleLabs: {
    'py-mod-1': pyMod1Lab,
    'py-mod-2': pyMod2Lab,
    'py-mod-3': pyMod3Lab,
    'py-mod-4': pyMod4Lab,
  },
  topics: {
    ...pyMod1Enrich,
    ...pyMod2Enrich,
    ...pyMod3Enrich,
    ...pyMod4Enrich,
  },
});

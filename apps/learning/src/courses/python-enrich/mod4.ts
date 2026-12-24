import type { TopicEnrichment } from '../enrich';
import type { ModuleProjectLab, SetupGuide } from '../types';

export const pySetup: SetupGuide = {
  title: '本机 Python 环境与验证命令',
  runtimeNote:
    '课程示例基于 Python 3.11+ 标准库编写，单文件案例可直接运行；涉及 Web 接口或自动化测试时，在隔离虚拟环境中按需安装依赖。',
  commands: [
    { label: '检查解释器版本', command: 'python3 --version' },
    { label: '运行单文件脚本', command: 'python3 app.py' },
    { label: '创建并激活虚拟环境', command: 'python3 -m venv .venv && source .venv/bin/activate' },
    { label: '运行测试并打印详情', command: 'pytest -v' },
  ],
  tip: 'Windows PowerShell 激活虚拟环境请改用 .venv\\Scripts\\Activate.ps1；遇到命令找不到依赖时，改用 python3 -m pytest -v 确保调用同一解释器。',
};

export const pyMod4Lab: ModuleProjectLab = {
  title: '实验：订单服务分层排查与缺陷回归验收',
  scenario:
    '在本地小型订单服务中，沿“入口 → 路由 → 业务层 → 存储层”追踪已支付状态的来龙去脉，并为重复提交、隐式返回 None 和浅拷贝串改补齐三条回归测试。',
  steps: [
    '从启动命令定位 `main.py` 与 `include_router` 注册行，依次打开 `routes/orders.py`、`service/orders.py` 与 `store/orders.py`，记录环境变量来源及模块顶层是否存在导入副作用（如建连或修改全局表）。',
    '在笔记中画出 `pending -> paid` 的状态修改路径；若新增 `refunded` 状态，列出所有需要同步核对的枚举、响应模型、路由和断言位置。',
    '编写幂等键回归测试：使用同一 `idempotency_key` 连续两次调用订单 `42` 的支付函数，断言状态仅切换一次、写入记录只有一条且第二次返回首次结果。',
    '模拟“状态已写入但响应未发出前进程退出”：验证内存 `dict` 无法防重，说明为何需要把业务更新、幂等键唯一约束和待投递事件放进同一数据库事务。',
    '编写隐式 `None` 回归测试：调用 `find_order(99)` 确认业务层返回明确未找到分支或抛出专属异常，不再出现 `TypeError`；同时构造缺字段记录确认其他异常未被吞掉。',
    '编写副本隔离回归测试：基于 `{"status": "pending", "items": ["茶"]}` 生成预览单并追加 `"牛奶"`，断言预览单含两项而原单仍为 `pending` 与 `["茶"]`。',
  ],
  verify:
    '运行 `pytest -v` 全部通过；能指出路由挂载与导入副作用所在行；幂等测试证明重复请求仅产生一条写入与事件记录；查无订单返回明确分支且不吞掉无关异常；预览单修改后原单顶层字段与嵌套列表均保持不变。',
};

export const pyMod4Enrich: Readonly<Record<string, TopicEnrichment>> = {
  'day-21': {
    goal: '沿真实调用链定位订单状态变更位置，并识别模块导入时的隐式副作用。',
    deepExplanation: [
      '接手陌生仓库时，目录名只是线索，启动命令和导入链才是事实。先从 `uvicorn app.main:app` 或 `python3 main.py` 确认入口文件，顺着 `include_router` 找到 `/orders/{order_id}` 的处理函数，再跟进它调用的业务函数和存储读写，最后用测试文件核对预期状态。',
      '阅读 Python 代码要额外留意导入副作用：`import` 会立刻执行模块顶层语句。如果 `db.py`、`config.py` 或 `__init__.py` 在顶层直接建连、读取环境变量或往全局注册表塞路由，测试刚导入一个辅助函数就可能触发外部连接或污染全局状态。',
      '分层清晰时，路由层只管参数与状态码，业务层守住支付规则，存储层负责读写。当需求增加 `refunded` 状态时，沿着完整纵切面核对枚举、`Literal`、响应模型与测试断言，比直接搜索字符串改一处可靠得多。',
    ],
    syntaxNotes: [
      {
        label: 'include_router 挂载点',
        detail: '子路由文件只写相对路径，真正的 URL 前缀、标签与依赖项常在 `main.py` 挂载时才确定。',
      },
      {
        label: 'if __name__ == "__main__":',
        detail: '把启动逻辑关在这个守卫内，模块被导入或单测加载时不会自动拉起服务或执行脚本。',
      },
      {
        label: '顶层副作用与懒加载',
        detail: '模块顶层避免直接建连数据库或修改全局状态；优先用函数工厂或依赖注入按需获取资源。',
      },
    ],
    variants: [
      {
        title: '分层调用链与副作用自检清单',
        scenario: '排查“已付款状态从哪来”时，按执行顺序逐层记录职责与风险点。',
        language: 'text',
        code: `启动入口  app/main.py          -> 确认路由前缀与启动钩子
路由层    app/routes/orders.py -> 解析 order_id，调用业务函数，映射状态码
业务层    app/service/orders.py-> 校验 pending -> paid 规则与边界状态
存储层    app/store/orders.py  -> 读写数据库或文件，不含 HTTP 语义
回归测试  tests/test_orders.py -> 锁定正常、未找到与非法状态输出`,
        effect: '顺着调用链核对五层边界，可快速分辨规则缺陷、参数解析问题和存储约束冲突。',
        explanation: [
          '同时记录 Python 版本、依赖锁定文件、必需环境变量与导入期是否读写磁盘或网络。',
        ],
        takeaway: '先跟真实调用链走通一笔订单，再决定改哪一层。',
      },
      {
        title: '用入口守卫隔离导入与运行',
        scenario: '对比直接运行脚本与被其他模块导入时的执行边界。',
        language: 'python',
        code: `STORE = {42: {"id": 42, "status": "paid"}}

def load_order(order_id: int) -> dict[str, object] | None:
    return STORE.get(order_id)

def get_status(order_id: int) -> str:
    order = load_order(order_id)
    return str(order["status"]) if order is not None else "missing"

def main() -> None:
    print("status:", get_status(42))

if __name__ == "__main__":
    main()`,
        output: 'status: paid',
        explanation: [
          '模块被测试导入时只定义函数，不会自动执行 `main()`；直接运行时才输出状态。',
        ],
        takeaway: '导入应尽量无副作用，执行入口收口到 `main()`。',
      },
    ],
    commonErrors: [
      {
        title: '在模块顶层直接执行连接或脚本逻辑',
        language: 'python',
        wrongCode: `print("connecting db...")
ORDERS = {42: "paid"}

def get_order(order_id: int) -> str | None:
    return ORDERS.get(order_id)`,
        errorOrResult: '单测仅执行 `from app.store import get_order` 也会立刻触发建连和副作用。',
        why: 'Python 在首次导入模块时按顺序执行全部顶层语句，不区分导入方是服务还是测试。',
        fixCode: `def build_orders() -> dict[int, str]:
    return {42: "paid"}

def get_order(orders: dict[int, str], order_id: int) -> str | None:
    return orders.get(order_id)`,
        fixNote: '把初始化动作放进工厂函数，导入阶段只定义结构，测试也能传入独立假数据。',
      },
      {
        title: '在路由函数里直接写存储与状态判断',
        language: 'python',
        wrongCode: `def handle_pay(order_id: int, db: dict[int, str]) -> str:
    if db[order_id] == "pending":
        db[order_id] = "paid"
    return db[order_id]`,
        errorOrResult: 'HTTP 解析、状态机和存储耦合在一起，换接口或补单测都得启动整条路由链路。',
        why: '缺少独立业务函数时，支付规则会在多条入口间复制并逐渐分叉。',
        fixCode: `def mark_paid(status: str) -> str:
    if status != "pending":
        raise ValueError(f"cannot pay order in state {status}")
    return "paid"`,
        fixNote: '把状态转移抽成纯函数放在业务层，路由只负责取数、调用和转换响应。',
      },
    ],
    checks: [
      {
        id: 'py-adv-16-1',
        kind: 'choice',
        prompt: '产品要求新增“已退款”状态，在分层订单服务中先看哪两处最能确定改动边界？',
        options: [
          '静态模板和 README',
          '业务层状态规则与测试断言（并核对存储/模型约束）',
          '启动日志格式和环境变量文件',
          '仅修改路由 URL 前缀',
        ],
        answer: '业务层状态规则与测试断言（并核对存储/模型约束）',
        explain: '业务层决定合法状态转移，测试记录预期响应；存储约束和响应模型决定新值能否通过校验。',
      },
      {
        id: 'py-adv-16-2',
        kind: 'predict',
        prompt: '若模块包含顶层 `print("loaded")` 和 `if __name__ == "__main__": print("run")`，被测试文件 `import` 时会打印什么？',
        options: ['什么都不打印', 'loaded', 'run', 'loaded 和 run'],
        answer: 'loaded',
        explain: '导入时 `__name__` 等于模块名而非 `"__main__"`，顶层语句照常执行，守卫内代码跳过。',
      },
    ],
    practices: [
      {
        level: '读码预测',
        prompt: '读下面路由到存储的三行调用，判断若 `ALLOWED = {"pending", "paid"}`，新增 `"refunded"` 漏改哪一层会报 `ValueError`？',
        starterCode: `ALLOWED = {"pending", "paid"}

def parse_status(raw: str) -> str:
    if raw not in ALLOWED:
        raise ValueError(f"unsupported: {raw}")
    return raw`,
        language: 'python',
        hint: '对照业务状态集合与存储层/模型层校验条件。',
        answer: '若只改了业务层转移分支却漏改 `ALLOWED` 校验集合，传入 `"refunded"` 会在边界校验层抛出 `ValueError`。',
        verifyCriteria: ['明确指出漏改的校验集合名称', '说明报错发生在状态解析边界'],
      },
      {
        level: '动手编写',
        prompt: '把一段混在顶层的脚本改写为带 `if __name__ == "__main__":` 守卫的入口，并抽离纯函数 `can_refund(status: str) -> bool`。',
        hint: '仅当状态为 `"paid"` 时允许退款，导入模块时不打印输出。',
        language: 'python',
        solutionCode: `def can_refund(status: str) -> bool:
    return status == "paid"

def main() -> None:
    print(can_refund("paid"), can_refund("pending"))

if __name__ == "__main__":
    main()`,
        answer: '导入时无副作用；直接运行输出 `True False`。',
        verifyCriteria: ['模块导入无输出', '`can_refund("paid")` 为 `True` 且 `"pending"` 为 `False`'],
      },
    ],
    verifyCommand: 'python3 -m pytest -v tests/test_orders.py',
  },

  'day-22': {
    goal: '用幂等键、原子事务和可恢复重试机制保证重复支付请求只改变一次订单状态。',
    deepExplanation: [
      '网络抖动、超时重试与用户连点都会让同一笔付款请求到达多次，因此“仅靠前端禁用按钮”无法保证正确性。客户端需为同一次支付意图带上唯一幂等键（如 `Idempotency-Key`），服务端在改单前先查该键是否已有结果，命中就直接回放首次响应。',
      '只用内存 `dict` 记键，或把“查键 → 改单 → 记键”拆成多步独立操作，都会在进程重启和并发重试时失守：两个请求可能同时看到“未处理”并各扣一次款。必须把订单状态更新和幂等键唯一约束放进同一数据库事务，依靠原子提交与冲突处理守住一次效果。',
      '还要警惕 `BackgroundTasks` 或进程内钩子的丢失窗口：接口返回 `200` 只代表主线程结束，若进程在发通知或对账前崩溃、发布重启，内存里的后台任务会悄无声息消失。可靠做法是在同一事务写入待投递记录（Outbox 表），再由独立工作进程按幂等方式轮询和退避重试。',
    ],
    syntaxNotes: [
      {
        label: 'Idempotency-Key',
        detail: '由调用方按业务意图生成的唯一编号；超时重试沿用同一编号，服务端据此识别重复请求。',
      },
      {
        label: '原子事务 + 唯一约束',
        detail: '订单更新与幂等键插入放在同一 `with conn:` 事务并设 `UNIQUE` 主键，防崩溃丢记录与并发穿透。',
      },
      {
        label: 'Outbox vs BackgroundTasks',
        detail: '`BackgroundTasks` 存在内存里，重启即失；同事务落库的 Outbox 行可恢复并支持安全重试。',
      },
    ],
    variants: [
      {
        title: '用 sqlite3 事务演示幂等键与 Outbox',
        scenario: '两次提交同一请求编号 `req-A`，验证状态仅变更一次且待投递事件只有一条。',
        language: 'python',
        code: `import sqlite3

conn = sqlite3.connect(":memory:")
conn.executescript("""
CREATE TABLE orders (id INTEGER PRIMARY KEY, status TEXT NOT NULL);
CREATE TABLE idem_keys (req_key TEXT PRIMARY KEY, result TEXT NOT NULL);
CREATE TABLE outbox (id INTEGER PRIMARY KEY AUTOINCREMENT, order_id INTEGER, event TEXT);
INSERT INTO orders (id, status) VALUES (42, 'pending');
""")

def pay_order(c: sqlite3.Connection, order_id: int, req_key: str) -> tuple[str, bool]:
    with c:
        row = c.execute("SELECT result FROM idem_keys WHERE req_key = ?", (req_key,)).fetchone()
        if row is not None:
            return str(row[0]), True
        cur = c.execute("UPDATE orders SET status = 'paid' WHERE id = ? AND status = 'pending'", (order_id,))
        result = "paid" if cur.rowcount == 1 else "ignored"
        c.execute("INSERT INTO idem_keys (req_key, result) VALUES (?, ?)", (req_key, result))
        if cur.rowcount == 1:
            c.execute("INSERT INTO outbox (order_id, event) VALUES (?, 'order.paid')", (order_id,))
        return result, False

print("1st:", pay_order(conn, 42, "req-A"))
print("2nd:", pay_order(conn, 42, "req-A"))
print("3rd:", pay_order(conn, 42, "req-B"))
print("outbox:", conn.execute("SELECT COUNT(*) FROM outbox").fetchone()[0])`,
        output: "1st: ('paid', False)\n2nd: ('paid', True)\n3rd: ('ignored', False)\noutbox: 1",
        explanation: [
          '重复的 `req-A` 命中幂等记录直接回放；新的 `req-B` 遇状态已不是 `pending`，更新行数为 0。',
          '订单变更、幂等键与 Outbox 事件共享同一事务，任何一步异常都会整体回滚。',
        ],
        takeaway: '幂等记录、状态流转条件和后续事件必须一起落库。',
      },
      {
        title: '后台钩子与 Outbox 失败恢复对比',
        scenario: '付款接口返回 200 后进程立刻重启，两种方案的结果差异。',
        language: 'text',
        code: `BackgroundTasks:  COMMIT 订单 -> 返回 200 -> [进程重启] -> 内存任务丢失，无对账事件
Transactional Outbox: COMMIT(订单 + outbox 行) -> 返回 200 -> [进程重启] -> Worker 扫出未发送行并重试`,
        effect: 'Outbox 把“必须发生的下游动作”转化为可持久化、可重试、可监控的数据行。',
        explanation: [
          '下游消费者同样需按 `event_id` 去重，保证重试至少一次投递不会造成重复记账。',
        ],
      },
    ],
    commonErrors: [
      {
        title: '用内存集合记录已处理的请求编号',
        language: 'python',
        wrongCode: `seen_keys: set[str] = set()

def pay(order: dict[str, str], key: str) -> str:
    if key in seen_keys:
        return "replayed"
    order["status"] = "paid"
    seen_keys.add(key)
    return "paid"`,
        errorOrResult: '进程重启或多进程部署后 `seen_keys` 为空/不共享，重试请求会再次执行扣款逻辑。',
        why: '内存变量与订单持久化介质分离，无法在故障恢复或水平扩容时保持一致。',
        fixCode: `def pay_once(conn: sqlite3.Connection, order_id: int, key: str) -> str:
    with conn:
        row = conn.execute("SELECT result FROM idem_keys WHERE req_key = ?", (key,)).fetchone()
        if row is not None:
            return str(row[0])
        conn.execute("UPDATE orders SET status = 'paid' WHERE id = ? AND status = 'pending'", (order_id,))
        conn.execute("INSERT INTO idem_keys (req_key, result) VALUES (?, 'paid')", (key,))
        return "paid"`,
        fixNote: '把幂等表放进同一数据库并在单个事务内提交，配合主键约束抵御并发重复提交。',
      },
      {
        title: '把关键履约动作丢给进程内 BackgroundTasks',
        language: 'python',
        wrongCode: `def checkout(order_id: int, bg_tasks) -> dict[str, str]:
    mark_paid_in_db(order_id)
    bg_tasks.add_task(send_receipt_and_sync_ledger, order_id)
    return {"status": "paid"}`,
        errorOrResult: '返回 200 后若进程被杀死，收据与账务同步静默丢失，订单处于不一致状态。',
        why: '进程内后台任务没有持久化队列与重启补偿机制。',
        fixCode: `def checkout(conn: sqlite3.Connection, order_id: int) -> dict[str, str]:
    with conn:
        conn.execute("UPDATE orders SET status = 'paid' WHERE id = ?", (order_id,))
        conn.execute("INSERT INTO outbox (order_id, event) VALUES (?, 'sync_ledger')", (order_id,))
    return {"status": "paid"}`,
        fixNote: '关键后置动作先写入 Outbox 表，由独立 worker 扫描投递并在失败时退避重试。',
      },
    ],
    checks: [
      {
        id: 'py-adv-17-1',
        kind: 'choice',
        prompt: '首次请求已把订单改成 `paid`，但在返回响应前服务崩溃退出。重试时只看内存 `seen_keys` 为什么不够？',
        options: [
          '因为 `set` 查找太慢',
          '因为进程重启后内存去重记录已丢失，且无法跨实例共享',
          '因为 HTTP 不允许重试 POST 请求',
          '因为 `paid` 状态不能保存在数据库里',
        ],
        answer: '因为进程重启后内存去重记录已丢失，且无法跨实例共享',
        explain: '必须将幂等记录与业务更新放在同一持久化事务中，才能抗住崩溃与多实例重试。',
      },
      {
        id: 'py-adv-17-2',
        kind: 'predict',
        prompt: '对同一笔 `pending` 订单先后调用 `pay_order(conn, 42, "req-A")`、`pay_order(conn, 42, "req-A")`、`pay_order(conn, 42, "req-B")`，`outbox` 表里最终有几条记录？',
        code: `pay_order(conn, 42, "req-A")
pay_order(conn, 42, "req-A")
pay_order(conn, 42, "req-B")`,
        language: 'python',
        options: ['3 条', '2 条', '1 条', '0 条'],
        answer: '1 条',
        explain: '第二次被幂等键拦截，第三次被 `AND status = \'pending\'` 条件拦下，仅首次写入一条事件。',
      },
    ],
    practices: [
      {
        level: '改错调试',
        prompt: '指出下面支付函数在并发与重放场景下的两处漏洞，并写出带状态守卫的修复思路。',
        starterCode: `def pay(orders: dict[int, str], order_id: int, key: str, done: set[str]) -> str:
    orders[order_id] = "paid"
    done.add(key)
    return "paid"`,
        language: 'python',
        hint: '检查是否先查重、是否校验原状态、以及 `done` 是否持久化。',
        answer: '函数既没有在改单前检查 `key in done`（并发下仍会重复执行），也未校验原状态是否为 `"pending"`，且 `done` 仅为内存集合。',
        verifyCriteria: ['指出先改后判漏洞', '指出缺少原状态条件与持久化原子事务'],
      },
      {
        level: '动手编写',
        prompt: '补全使用 `sqlite3` 的幂等写入逻辑：仅当 `req_key` 不存在且订单仍为 `pending` 时改状态并插 `outbox`，否则按情况返回 `replayed` 或 `ignored`。',
        hint: '利用 `sqlite3.IntegrityError` 或先查后插，并确保全部操作处于同一 `with conn:` 事务内。',
        language: 'python',
        solutionCode: `import sqlite3

def pay_once(conn: sqlite3.Connection, order_id: int, req_key: str) -> str:
    with conn:
        found = conn.execute("SELECT result FROM idem_keys WHERE req_key = ?", (req_key,)).fetchone()
        if found is not None:
            return "replayed"
        cur = conn.execute(
            "UPDATE orders SET status = 'paid' WHERE id = ? AND status = 'pending'",
            (order_id,),
        )
        result = "paid" if cur.rowcount == 1 else "ignored"
        conn.execute("INSERT INTO idem_keys (req_key, result) VALUES (?, ?)", (req_key, result))
        if cur.rowcount == 1:
            conn.execute("INSERT INTO outbox (order_id, event) VALUES (?, 'order.paid')", (order_id,))
        return result`,
        answer: '同一事务提交状态、幂等键与 Outbox 记录，保证重放与非 `pending` 状态都不会产生多余事件。',
        verifyCriteria: ['所有写操作位于同一事务', '重复键不重复改单并返回 `replayed`', '仅 `rowcount == 1` 时插入 Outbox'],
      },
    ],
    verifyCommand: 'python3 -m pytest -v tests/test_payment_idempotency.py',
  },

  'day-23': {
    goal: '消除缺失分支导致的隐式 None，用卫语句、Optional 注解和窄异常把错误留在准确边界。',
    deepExplanation: [
      'Python 函数走到末尾还没遇到 `return` 时，不会报错，而是静默返回 `None`。在循环查找函数里，命中 `42` 时走了提前返回，查 `99` 时自然落出循环拿到 `None`。结果打印返回值看似正常，直到下游写 `order["status"]` 或 `order.status` 才抛 `TypeError` 或 `AttributeError`，报错位置已经远离根因。',
      '修复的第一步是把“查不到”写进契约。若未命中属于正常分支，返回类型明确标注 `dict[str, str] | None`（或 `Optional[...]`），迫使阅读者和类型检查器留意空值；调用方使用卫语句 `if order is None: return "未找到"` 提前退出，主干逻辑保持扁平。',
      '如果业务决定“查不到属于异常”，则抛出窄定义异常（如 `OrderNotFoundError`）并只在边界层捕获它。切忌用裸 `except:` 或宽泛的 `except Exception:` 兜底“未找到”，那会把字段拼写错误、除零或断连故障一并吞掉，让排查更困难。',
    ],
    syntaxNotes: [
      {
        label: '隐式返回 None',
        detail: '函数漏写兜底 `return` 或写了空 `return` 都会返回 `None`；判断缺失应使用 `is None` 而非模糊的真假值判断。',
      },
      {
        label: 'T | None 与卫语句',
        detail: '返回注解 `dict[str, str] | None` 显式提醒空值分支；先写 `if order is None: return ...` 可缩短嵌套层级。',
      },
      {
        label: '窄异常捕获',
        detail: '只捕获预期中的特定异常（如自定义 `OrderNotFoundError`），让拼错键名等真实缺陷继续暴露。',
      },
    ],
    variants: [
      {
        title: 'Optional 注解配合卫语句判空',
        scenario: '未查到订单时返回“未找到”，同时保留字段拼错等真实 `KeyError`。',
        code: `orders: list[dict[str, object]] = [{"id": 42, "status": "paid"}]

def find_order(order_id: int) -> dict[str, object] | None:
    for order in orders:
        if order["id"] == order_id:
            return order
    return None

def format_status(order_id: int) -> str:
    order = find_order(order_id)
    if order is None:
        return "未找到"
    return str(order["status"])

print(format_status(42))
print(format_status(99))`,
        output: 'paid\n未找到',
        explanation: [
          '显式写出 `return None` 和 `| None` 类型注解后，读代码无需猜循环结束后的返回值。',
          '`if order is None:` 提前返回后，后续行可安全读取 `order["status"]`。',
        ],
        takeaway: '缺失是正常结果就返 `None` 并用卫语句拦住。',
      },
      {
        title: '用窄自定义异常代替宽泛捕获',
        scenario: '当未找到必须中断当前业务步骤时，抛出专属异常并精准捕获。',
        code: `class OrderNotFoundError(LookupError):
    pass

def get_order(orders: dict[int, dict[str, str]], order_id: int) -> dict[str, str]:
    if order_id not in orders:
        raise OrderNotFoundError(f"order {order_id} missing")
    return orders[order_id]

def handle_query(orders: dict[int, dict[str, str]], order_id: int) -> str:
    try:
        return get_order(orders, order_id)["status"]
    except OrderNotFoundError:
        return "未找到"

print(handle_query({42: {"status": "paid"}}, 99))`,
        output: '未找到',
        explanation: [
          '仅捕获 `OrderNotFoundError`，若字典里意外少了 `"status"` 键，`KeyError` 会照常暴露给日志与测试。',
        ],
        takeaway: '宁可让未知错误当场失败，也不要用宽异常把它伪装成业务提示。',
      },
    ],
    commonErrors: [
      {
        title: '宽泛 except Exception 吞掉拼写错误',
        wrongCode: `def read_status(order: dict[str, str] | None) -> str:
    try:
        return order["stauts"]  # type: ignore[index]
    except Exception:
        return "未找到"`,
        errorOrResult: '哪怕传入存在的订单，也会因为 `"stauts"` 拼写错误被静默报成“未找到”。',
        why: '`except Exception` 同时抓住了 `TypeError`、`KeyError` 等程序错误，混淆业务缺失与代码缺陷。',
        fixCode: `def read_status(order: dict[str, str] | None) -> str:
    if order is None:
        return "未找到"
    return order["status"]`,
        fixNote: '先用 `is None` 处理预期缺失；字段读取放在保护块之外，让拼写问题立刻抛出 `KeyError`。',
      },
      {
        title: '漏写兜底分支或用 if not 误伤空值',
        wrongCode: `def find_name(items: dict[int, str], key: int) -> str:
    if key in items:
        return items[key]
    # 忘写 else 分支，隐式返回 None`,
        errorOrResult: '查询不存在键时返回 `None`，调用 `.strip()` 触发 `AttributeError`。',
        why: '返回值类型承诺 `str`，实际路径却存在隐式 `None`。',
        fixCode: `def find_name(items: dict[int, str], key: int) -> str | None:
    return items.get(key)`,
        fixNote: '若允许缺失，诚实标明 `str | None` 并让调用方使用 `is None` 判断，避免用真假值误伤空串 `""`。',
      },
    ],
    checks: [
      {
        id: 'py-adv-18-1',
        kind: 'predict',
        prompt: '若 `find_order(99)` 在循环后未写 `return`，执行 `print(find_order(99))` 后再执行 `find_order(99)["status"]` 会发生什么？',
        options: [
          '打印空字典并抛出 KeyError',
          '打印 None 并抛出 TypeError',
          '直接打印 未找到',
          '打印 False 并抛出 AttributeError',
        ],
        answer: '打印 None 并抛出 TypeError',
        explain: '隐式返回 `None` 可正常打印，但对 `None` 做下标访问会触发 `TypeError: \'NoneType\' object is not subscriptable`。',
      },
      {
        id: 'py-adv-18-2',
        kind: 'choice',
        prompt: '为什么 `if order is None:` 比 `try: return order["status"] except Exception: return "未找到"` 更安全？',
        options: [
          '执行速度慢一点但语法更短',
          '只拦截缺失情况，不会吞掉字段拼错或类型异常等真实错误',
          '因为 Python 不允许在函数里写 try',
          '因为 `is None` 会自动重试查询',
        ],
        answer: '只拦截缺失情况，不会吞掉字段拼错或类型异常等真实错误',
        explain: '显式判空把正常缺失与程序缺陷彻底拆开，测试与监控都能看到真正故障。',
      },
    ],
    practices: [
      {
        level: '改错调试',
        prompt: '修复下面函数里的两个问题：隐式返回 `None` 与宽异常吞掉 `"stauts"` 拼写错误。',
        starterCode: `def get_status(orders: list[dict[str, str]], oid: str) -> str:
    try:
        for o in orders:
            if o["id"] == oid:
                return o["stauts"]
    except Exception:
        return "未找到"`,
        hint: '删去宽泛 `try/except`，补齐未命中返回值，并修正字段名。',
        answer: '应将 `"stauts"` 改为 `"status"`，删除宽泛 `except Exception:`，在循环结束后显式 `return "未找到"`。',
        verifyCriteria: ['修正字段拼写 `"status"`', '移除宽异常捕获', '循环后显式处理未命中分支'],
      },
      {
        level: '动手编写',
        prompt: '编写 `find_order`（返回 `dict[str, str] | None`）与 `get_order_status`，要求 `42` 返回 `"paid"`，`99` 返回 `"未找到"`，若命中订单却缺 `"status"` 键则正常抛 `KeyError`。',
        hint: '查找到 `None` 用卫语句提前返回，直接访问 `order["status"]`。',
        solutionCode: `def find_order(orders: list[dict[str, str]], order_id: str) -> dict[str, str] | None:
    for order in orders:
        if order["id"] == order_id:
            return order
    return None

def get_order_status(orders: list[dict[str, str]], order_id: str) -> str:
    order = find_order(orders, order_id)
    if order is None:
        return "未找到"
    return order["status"]`,
        answer: '缺失路径显式返回“未找到”，而损坏的订单记录依然按预期抛出 `KeyError`。',
        verifyCriteria: ['包含 `| None` 显式注解', '使用 `is None` 卫语句', '缺少 `"status"` 时抛出 `KeyError`'],
      },
    ],
    verifyCommand: 'python3 -m pytest -v tests/test_find_order.py',
  },

  'day-25': {
    goal: '判断复制操作隔开了哪一层引用，用非破坏性更新或深拷贝避免预览逻辑串改原订单。',
    deepExplanation: [
      'Python 字典和列表存的是对象引用，而不是独立副本。调用 `order.copy()` 只会新建最外层字典：给 `preview["status"] = "paid"` 赋值是重新绑定外层槽位，因此原单状态不变；但 `preview["items"]` 仍指向同一个列表对象，调用 `.append()` 会直接原地改写原单里的商品。',
      '隔离深度要匹配实际改动层级。若只是多加一件商品，用 `preview["items"] = [*preview["items"], "牛奶"]` 或列表相加创建新列表即可，开销小且意图清楚；若数据结构多层嵌套且改动点分散，可使用 `copy.deepcopy(order)`，但要留意它更慢，且遇到文件句柄、锁或数据库连接会失败。',
      '代码评审时重点盯着 `.append`、`.extend`、`.pop`、`.sort`、`.update` 等原地修改方法：只要目标来自函数参数、缓存或浅拷贝，就极可能产生隐蔽副作用。优先写返回新容器的表达式，并补一条“操作后断言原对象未变”的小测试，比死背定义更能防回归。',
    ],
    syntaxNotes: [
      {
        label: 'order.copy() 浅拷贝',
        detail: '仅复制最外层容器，`dict(order)` 与 `{**order}` 同样是浅拷贝；嵌套列表与子字典仍共享引用。',
      },
      {
        label: '非破坏性更新',
        detail: '`[*items, "牛奶"]`、`items + ["牛奶"]` 与 `{**order, "status": "paid"}` 生成新对象，原容器不受影响。',
      },
      {
        label: 'copy.deepcopy(obj)',
        detail: '递归复制全部嵌套可变容器；使用前确认对象中不含连接、锁或超大只读缓冲。',
      },
    ],
    variants: [
      {
        title: '用 is 检查浅拷贝与重新绑定',
        scenario: '分别在浅拷贝和重新绑定新列表后，观察原单与预览单是否仍共享同一列表对象。',
        code: `order = {"status": "pending", "items": ["茶"]}
preview = order.copy()
print("shared before:", preview["items"] is order["items"])

preview["status"] = "paid"
preview["items"] = [*preview["items"], "牛奶"]
print("shared after:", preview["items"] is order["items"])
print("order:", order)
print("preview:", preview)`,
        output: "shared before: True\nshared after: False\norder: {'status': 'pending', 'items': ['茶']}\npreview: {'status': 'paid', 'items': ['茶', '牛奶']}",
        explanation: [
          '刚 `copy()` 完时 `is` 为 `True`；重新赋值新列表后变为 `False`，原单丝毫未变。',
        ],
        takeaway: '看“新绑定还是原地修改”，一眼就能判断原对象安不安全。',
      },
      {
        title: '多层嵌套字典对比 copy.deepcopy',
        scenario: '修改两层嵌套的 `meta["tags"]` 时，深拷贝彻底隔离原订单。',
        code: `import copy

order = {"status": "pending", "meta": {"tags": ["urgent"]}}
deep_preview = copy.deepcopy(order)
deep_preview["meta"]["tags"].append("vip")

print("order tags:", order["meta"]["tags"])
print("preview tags:", deep_preview["meta"]["tags"])`,
        output: "order tags: ['urgent']\npreview tags: ['urgent', 'vip']",
        explanation: [
          '即便对深拷贝内部调用 `.append()`，由于 `meta` 与 `tags` 都已递归复制，原单保持不变。',
        ],
        takeaway: '浅改用新容器重绑，深改且对象纯数据时用 `deepcopy`。',
      },
    ],
    commonErrors: [
      {
        title: '误以为 {**order} 或 dict(order) 是深拷贝',
        wrongCode: `order = {"status": "pending", "items": ["茶"]}
preview = {**order, "status": "paid"}
preview["items"].append("牛奶")`,
        errorOrResult: '`order["items"]` 被意外改成了 `[\'茶\', \'牛奶\']`。',
        why: '字典解包 `{**order}` 与 `dict(order)` 都只复制外层键引用，嵌套列表仍为同一对象。',
        fixCode: `order = {"status": "pending", "items": ["茶"]}
preview = {**order, "status": "paid", "items": [*order["items"], "牛奶"]}`,
        fixNote: '把需要修改的那一层嵌套列表一并展开成新列表，零副作用且性能优于深拷贝。',
      },
      {
        title: '把 items.sort() 的返回值赋给新变量',
        wrongCode: `def preview_sorted(items: list[str]) -> list[str]:
    copied = items
    return copied.sort()  # type: ignore[return-value]`,
        errorOrResult: '原列表被原地重排，且函数返回了 `None`。',
        why: '`copied = items` 未做复制，`list.sort()` 原地排序并返回 `None`。',
        fixCode: `def preview_sorted(items: list[str]) -> list[str]:
    return sorted(items)`,
        fixNote: '内置 `sorted()` 总是返回排序后的新列表，不改动调用方传入的数据。',
      },
    ],
    checks: [
      {
        id: 'py-adv-19-1',
        kind: 'predict',
        prompt: '执行 `order = {"status": "pending", "items": ["茶"]}`、`p = order.copy()`、`p["status"] = "paid"`、`p["items"].append("牛奶")` 后，`order["status"]`、`order["items"]` 和 `p["items"] is order["items"]` 分别是什么？',
        options: [
          'paid、["茶", "牛奶"]、True',
          'pending、["茶"]、False',
          'pending、["茶", "牛奶"]、True',
          'paid、["茶"]、False',
        ],
        answer: 'pending、["茶", "牛奶"]、True',
        explain: '外层键重新绑定只改 `p`，而 `.append` 原地改动了双方共享的列表对象。',
      },
      {
        id: 'py-adv-19-2',
        kind: 'choice',
        prompt: '只改动追加商品这一行，哪种写法能让 `order["items"]` 保持为 `["茶"]` 且 `preview["items"]` 包含两样商品？',
        options: [
          'preview["items"].extend(["牛奶"])',
          'preview["items"] = preview["items"] + ["牛奶"]',
          'preview = dict(order)',
          'order["items"].append("牛奶")',
        ],
        answer: 'preview["items"] = preview["items"] + ["牛奶"]',
        explain: '列表相加会生成新列表并仅重绑给 `preview["items"]`，不会影响原单引用的列表。',
      },
    ],
    practices: [
      {
        level: '读码预测',
        prompt: '阅读下列解包代码，预测打印出的 `order` 与 `preview` 各自内容。',
        starterCode: `order = {"amount": 80, "tags": ["new"]}
preview = {**order, "amount": 120}
preview["tags"].append("vip")
print(order)
print(preview)`,
        hint: '逐个字段检查是新对象绑定还是原地修改。',
        answer: '`order` 为 `{\'amount\': 80, \'tags\': [\'new\', \'vip\']}`，`preview` 为 `{\'amount\': 120, \'tags\': [\'new\', \'vip\']}`。',
        verifyCriteria: ['正确区分 `amount` 未串改', '指出 `tags` 因共享引用而同时变化'],
      },
      {
        level: '动手编写',
        prompt: '不使用 `copy.deepcopy`，编写纯函数 `build_preview(order, extra_item)` 返回状态为 `"paid"`、商品列表多一项的新字典，并确保 `order` 完全不变。',
        hint: '组合使用字典解包 `{**order, ...}` 和列表展开 `[*order["items"], extra_item]`。',
        solutionCode: `def build_preview(order: dict[str, object], extra_item: str) -> dict[str, object]:
    raw_items = order["items"]
    assert isinstance(raw_items, list)
    return {**order, "status": "paid", "items": [*raw_items, extra_item]}`,
        answer: '返回全新外层字典与全新 `items` 列表，原单 `status` 和 `items` 均不受影响。',
        verifyCriteria: ['未使用 `deepcopy`', '不修改传入的 `order` 或 `order["items"]`', '预览单包含新状态与新增商品'],
      },
    ],
    verifyCommand: 'python3 -m pytest -v tests/test_order_copy.py',
  },
};

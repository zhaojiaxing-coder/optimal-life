import type { TopicEnrichment } from '../enrich';
import type { ModuleProjectLab } from '../types';

export const pyMod3Lab: ModuleProjectLab = {
  title: '模块三小项目 · 可观测的 FastAPI 订单查询服务',
  scenario: '在独立目录安装 `fastapi` 与 `uvicorn`，写单文件 `orders_app.py`，串起参数校验、`Depends` 会话清理、异步等待对比与 `request_id` 耗时日志。',
  steps: [
    '定义内存订单数据（含 `cost_price`）、公开模型 `OrderOut` 与 `get_session()` 依赖，在 `yield` 前记 `open`，`finally` 里记 `close`。',
    '编写 `GET /orders/{order_id}`（`order_id: int`、`include_items: bool = False`、`response_model=OrderOut`），查无记录抛 404。',
    '加 HTTP 中间件生成 `X-Request-Id` 并记录整次耗时，在查询函数内打印 `pool_wait` 与 `query` 毫秒数。',
    '补充 `/slow-async`（`await asyncio.sleep(1)`）与 `/slow-block`（`time.sleep(1)`）两条 `async def` 路由，并发压测对比排队现象。',
  ],
  verify: '启动 `uvicorn orders_app:app --port 8000`：`/orders/42` 返回 200 且不含 `cost_price`，`/orders/99` 返回 404，`/orders/abc` 返回 422；200 与 404 日志成对出现 `open`/`close` 及同一 `req_id`；并发两条 `/slow-async` 约 1 秒返回，`/slow-block` 约 2 秒。',
};

export const pyMod3Enrich: Readonly<Record<string, TopicEnrichment>> = {
  'day-15': {
    goal: '分清路径、查询参数、请求体与 `response_model`，准确判断 200、404、422 分别在哪一步产生。',
    deepExplanation: [
      'FastAPI 按签名拆解请求：占位符 `{order_id}` 取自路径，其余基础类型参数取自查询串，Pydantic 模型通常解析自 JSON 请求体。`order_id: int` 收到 `abc` 时会在进函数前返回 422。',
      '普通 Python 函数的类型注解只供编辑器和静态检查参考，运行时不拦截错型。真正做边界校验的是 FastAPI 与 Pydantic；数据过关后查 `99` 没结果，才由代码主动抛 404。',
      '出口同样有边界：`response_model=OrderOut` 会按白名单校验并剔除未声明字段。即使字典或 ORM 对象带了 `cost_price`、`password_hash`，也不会发给客户端。',
    ],
    syntaxNotes: [
      { label: '参数来源', detail: '路径占位符取 URL；基础类型默认取查询串；Pydantic 模型通常取请求体。' },
      { label: '422 vs 404', detail: '422 是格式校验失败未进函数；404 是参数合法但业务查无记录。' },
      { label: 'response_model', detail: '按模型字段过滤输出，避免内部属性或敏感字段随对象外泄。' },
    ],
    variants: [
      {
        title: '请求体校验与输出字段过滤',
        scenario: '创建订单时校验数量范围，并屏蔽返回值里的内部成本。',
        code: `from fastapi import FastAPI
from pydantic import BaseModel, Field

app = FastAPI()

class OrderIn(BaseModel):
    sku: str = Field(min_length=1)
    qty: int = Field(ge=1, le=99)

class OrderOut(BaseModel):
    id: int
    sku: str
    qty: int

@app.post("/orders", response_model=OrderOut, status_code=201)
def create_order(payload: OrderIn) -> dict:
    return {"id": 101, "sku": payload.sku, "qty": payload.qty, "cost_price": 35}`,
        effect: '合法请求返回 201 且不含 `cost_price`；`qty=0` 直接返回 422。',
        explanation: ['`Field(ge=1, le=99)` 在入口挡住非法范围；`OrderOut` 在出口裁剪多余字段。'],
        takeaway: '输入模型收紧边界，输出模型守住对外契约。',
      },
      {
        title: '纯函数模拟路由三分支',
        scenario: '不启服务，验证 200、404、422 与字段裁剪顺序。',
        code: `ORDERS = {42: {"id": 42, "status": "paid", "cost_price": 18}}
PUBLIC_FIELDS = ("id", "status")

def handle_get_order(raw_id: str) -> tuple[int, dict]:
    try:
        order_id = int(raw_id)
    except ValueError:
        return 422, {"detail": "order_id must be int"}
    row = ORDERS.get(order_id)
    if row is None:
        return 404, {"detail": "order not found"}
    return 200, {k: row[k] for k in PUBLIC_FIELDS}

for sample in ("42", "99", "abc"):
    print(sample, "->", handle_get_order(sample))`,
        output: `42 -> (200, {'id': 42, 'status': 'paid'})
99 -> (404, {'detail': 'order not found'})
abc -> (422, {'detail': 'order_id must be int'})`,
        explanation: ['先转整数失败即返 422，通过后才查库，最后按 `PUBLIC_FIELDS` 白名单投影。'],
      },
    ],
    commonErrors: [
      {
        title: '省略 response_model 透传内部字段',
        wrongCode: `@app.get("/orders/{order_id}")
def get_order(order_id: int):
    return {"id": 42, "status": "paid", "cost_price": 18}`,
        errorOrResult: '响应直接暴露内部字段 cost_price。',
        why: '未声明 `response_model` 时，返回字典会被原样序列化。',
        fixCode: `@app.get("/orders/{order_id}", response_model=OrderOut)
def get_order(order_id: int):
    return {"id": 42, "status": "paid", "cost_price": 18}`,
        fixNote: '补上 `OrderOut` 白名单即可自动剔除未声明字段。',
      },
      {
        title: '把普通类型提示当运行时校验',
        wrongCode: `def parse_qty(qty: int) -> int:
    return qty * 2

print(parse_qty("ab"))  # 返回 "abab"`,
        errorOrResult: '不会报错，直接返回字符串 "abab"。',
        why: '解释器默认不检查普通函数注解，运行时校验由 Pydantic 执行。',
        fixCode: `from pydantic import BaseModel

class Item(BaseModel):
    qty: int

Item(qty="ab")  # 抛出 ValidationError`,
        fixNote: '外部输入统一在 Pydantic 边界完成解析校验。',
      },
    ],
    checks: [
      {
        id: 'py-adv-11-1',
        kind: 'choice',
        prompt: '请求 `GET /orders/abc` 时发生什么？',
        options: [
          '查库返回 `None`，触发 404',
          '进入函数前整数校验失败，返回 422',
          '被 `response_model` 过滤为空对象',
          '以字符串 `"abc"` 执行查询',
        ],
        answer: '进入函数前整数校验失败，返回 422',
        explain: '路径参数 `int` 解析失败会直接拦截并返回 422，不会进入路由体。',
      },
      {
        id: 'py-adv-11-2',
        kind: 'predict',
        prompt: '`OrderOut` 只有 `id`、`status`，返回字典多带 `password_hash`，最终响应还会有它吗？',
        answer: '不会，只保留 `id` 与 `status`。',
        explain: '`response_model` 在序列化前按模型字段做白名单过滤。',
      },
    ],
    practices: [
      {
        level: '读码预测',
        prompt: '路由 `@app.get("/orders/{order_id}") def read(order_id: int, detail: bool = False)` 收到 `/orders/7?detail=true`，两参数值与类型是什么？',
        answer: '`order_id = 7`（`int`，路径参数），`detail = True`（`bool`，查询参数）。',
        verifyCriteria: ['区分路径与查询来源', '说明 `"true"` 会转为布尔 `True`'],
      },
      {
        level: '动手编写',
        prompt: '写出 `OrderOut` 与 `GET /orders/{order_id}`，要求 `order_id >= 1` 且响应过滤 `cost_price`。',
        starterCode: `from fastapi import FastAPI, Path
from pydantic import BaseModel

app = FastAPI()`,
        hint: '用 `Path(ge=1)` 限制范围，用 `response_model=OrderOut` 裁剪字段。',
        solutionCode: `from fastapi import FastAPI, HTTPException, Path
from pydantic import BaseModel

app = FastAPI()

class OrderOut(BaseModel):
    id: int
    status: str

@app.get("/orders/{order_id}", response_model=OrderOut)
def get_order(order_id: int = Path(ge=1)):
    if order_id == 99:
        raise HTTPException(status_code=404, detail="order not found")
    return {"id": order_id, "status": "paid", "cost_price": 18}`,
        answer: '`0` 触发 422，`99` 返回 404，`42` 返回 200 且不含 `cost_price`。',
        verifyCriteria: ['包含 `Path(ge=1)`', '包含 `response_model=OrderOut`'],
      },
    ],
    verifyCommand: 'curl -i http://127.0.0.1:8000/orders/42 && curl -i http://127.0.0.1:8000/orders/99 && curl -i http://127.0.0.1:8000/orders/abc',
  },

  'day-16': {
    goal: '追踪 `Depends` 与 `yield` 的创建、缓存、回滚和关闭时机，确保异常路径不泄漏连接。',
    deepExplanation: [
      'FastAPI 在进路由前运行 `get_session()` 到 `yield` 并暂停；路由结束或抛错后再继续执行收尾。同请求内若多处依赖同一函数，默认启用 `use_cache=True`，只创建一次会话。',
      '路由抛 404 或未捕获异常时，框架会把异常重新抛进 `yield` 点。若去掉 `try / finally`，后续 `close()` 会被跳过造成连接泄漏；在 `except` 里回滚并重抛、`finally` 里关闭才可靠。',
      '默认作用域下，`yield` 后半段常在响应发完后才运行（新版本亦支持 `scope="function"` 提前清理）。把 `commit()` 放在那里一旦失败，客户端可能已收到 200；因此写操作应在路由内提交。',
    ],
    syntaxNotes: [
      { label: 'yield 恢复', detail: '路由返回或抛错都会回到 `yield` 处，由 `try / finally` 兜底清理。' },
      { label: 'use_cache', detail: '同请求默认复用依赖结果；需要独立新实例时显式传 `use_cache=False`。' },
      { label: 'commit 边界', detail: '`commit()` 在响应发出前完成；`yield` 后只留回滚兜底和 `close()`。' },
    ],
    variants: [
      {
        title: '用纯 Python 模拟 yield 正常与异常退出',
        scenario: '观察 `try / yield / except / finally` 在两条路径上的日志顺序。',
        code: `def get_session():
    print("open")
    try:
        yield "db-conn"
    except RuntimeError as exc:
        print(f"rollback: {exc}")
        raise
    finally:
        print("close")

def run_request(should_fail: bool):
    gen = get_session()
    conn = next(gen)
    print(f"route using {conn}")
    try:
        if should_fail:
            gen.throw(RuntimeError("not found"))
        next(gen, None)
    except RuntimeError:
        print("framework handled error")

run_request(False)
print("---")
run_request(True)`,
        output: `open
route using db-conn
close
---
open
route using db-conn
rollback: not found
close
framework handled error`,
        explanation: ['异常经 `gen.throw` 进 `yield` 点，依次触发 `rollback`、`close` 并继续上抛。'],
      },
      {
        title: '路由内提交与依赖兜底清理',
        scenario: '写订单接口确保提交失败不会返回假 200。',
        code: `def get_session():
    db = SessionLocal()
    try:
        yield db
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()

@app.post("/orders")
def create_order(payload: OrderIn, db=Depends(get_session)):
    order = Order(sku=payload.sku)
    db.add(order)
    db.commit()
    return {"id": order.id}`,
        effect: '`commit()` 失败时依赖先回滚再重抛，客户端收到错误码且连接正常归还。',
        explanation: ['提交留在路由，依赖只管异常回滚兜底与 `finally` 关闭。'],
        takeaway: '捕获异常回滚后务必 `raise`，别把报错吞掉。',
      },
    ],
    commonErrors: [
      {
        title: '移除 try/finally 导致异常泄漏连接',
        wrongCode: `def get_session():
    session = SessionLocal()
    yield session
    session.close()`,
        errorOrResult: '抛 404 或 500 时跳过 session.close()，连接池耗尽。',
        why: '异常在 `yield` 处直接向外冒泡，不会执行后续普通语句。',
        fixCode: `def get_session():
    session = SessionLocal()
    try:
        yield session
    finally:
        session.close()`,
        fixNote: '始终用 `finally` 包裹 `close()`。',
      },
      {
        title: 'rollback 后忘记重新 raise',
        wrongCode: `def get_session():
    db = SessionLocal()
    try:
        yield db
    except Exception:
        db.rollback()
    finally:
        db.close()`,
        errorOrResult: '真实异常被静默吞掉，日志和监控缺失报错。',
        why: '只捕获不重抛会让框架误以为清理已处理异常。',
        fixCode: `def get_session():
    db = SessionLocal()
    try:
        yield db
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()`,
        fixNote: '回滚事务后立刻 `raise` 交给外层处理。',
      },
    ],
    checks: [
      {
        id: 'py-adv-12-1',
        kind: 'choice',
        prompt: '同一请求里路由和子依赖都写了 `Depends(get_session)`，默认执行几次？',
        options: ['2 次，各开新会话', '1 次，默认请求内缓存', '0 次，全局单例', '取决于 HTTP 方法'],
        answer: '1 次，默认请求内缓存',
        explain: '`use_cache=True` 为默认值，仅显式传 `use_cache=False` 才重复创建。',
      },
      {
        id: 'py-adv-12-2',
        kind: 'predict',
        prompt: '为何不宜把 `db.commit()` 放在 `yield` 之后？',
        answer: '默认作用域下它在响应发送后执行，提交失败时无法再改写 200 状态码。',
        explain: '影响响应结果的持久化动作必须在返回前完成。',
      },
    ],
    practices: [
      {
        level: '改错调试',
        prompt: '修复下面依赖在 404 漏连接、响应后提交和吞异常三处问题。',
        starterCode: `def get_session():
    db = SessionLocal()
    yield db
    try:
        db.commit()
    except Exception:
        db.rollback()
    db.close()`,
        hint: '把 `yield` 包进 `try`，删掉 `commit()`，补 `raise` 与 `finally`。',
        solutionCode: `def get_session():
    db = SessionLocal()
    try:
        yield db
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()`,
        answer: '异常时先回滚再重抛，任何退出路径都会执行 `finally` 中的 `close()`。',
        verifyCriteria: ['`yield` 在 `try` 内', '`close()` 在 `finally` 内', '无吞异常'],
      },
      {
        level: '动手编写',
        prompt: '给小项目的 `get_session()` 加 `session_id` 日志，对比 200 与 404 是否都有成对的 `open` 和 `close`。',
        answer: '在 `yield` 前生成 `uuid4().hex[:6]`，分别在 `open`/`rollback`/`close` 打印；200 与 404 都会成对输出。',
        verifyCriteria: ['200 与 404 均出现同编号的 `open`/`close`'],
      },
    ],
    verifyCommand: 'curl -i http://127.0.0.1:8000/orders/99',
  },

  'day-17': {
    goal: '分清事件循环协作调度与线程阻塞，会选用 `async def`、普通 `def` 及 `asyncio.gather`。',
    deepExplanation: [
      '调用 `async def` 只返回协程对象（coroutine），必须经过 `await` 或 `create_task()` 交给事件循环才会运行。单线程循环靠任务在 `await` 等待 I/O 时挂起，切给其他请求。',
      '`time.sleep` 或同步 HTTP 直接睡死事件循环线程，连健康检查都会排队。遇到同步 SDK 可改用普通 `def` 路由（FastAPI 派到线程池），或 `asyncio.to_thread` 加超时与并发上限隔离。',
      '`asyncio.gather` 并发等待并按传入顺序返回。默认首错立刻上抛，但其他任务不会自动取消；降级聚合可用 `return_exceptions=True`，后台 `create_task` 须保留引用并接住异常。',
    ],
    syntaxNotes: [
      { label: 'coroutine vs task', detail: '只调函数不会执行函数体；`await` 或 `create_task` 才会纳入调度。' },
      { label: 'async def vs def', detail: '`async def` 跑在事件循环线程；普通 `def` 路由由 FastAPI 分发至线程池。' },
      { label: 'gather 语义', detail: '保序返回；默认首错不自动取消其余任务，`return_exceptions=True` 会返回异常对象。' },
    ],
    variants: [
      {
        title: 'gather 并发等待与保序返回',
        scenario: '慢任务先传、快任务后传，结果顺序仍与参数一致。',
        code: `import asyncio

async def fetch(name: str, delay: float) -> str:
    await asyncio.sleep(delay)
    return name

async def main() -> None:
    res = await asyncio.gather(
        fetch("order", 0.06),
        fetch("shipping", 0.01),
    )
    print("result:", res)

asyncio.run(main())`,
        output: `result: ['order', 'shipping']`,
        explanation: ['总耗时接近较慢的 0.06s，列表顺序严格对齐传入顺序。'],
      },
      {
        title: 'return_exceptions 保留部分成功结果',
        scenario: '并行拉积分与评论，单项故障时仍返回可用数据。',
        code: `import asyncio

async def ok() -> str:
    await asyncio.sleep(0.01)
    return "points=120"

async def boom() -> str:
    await asyncio.sleep(0.01)
    raise ValueError("review timeout")

async def main() -> None:
    results = await asyncio.gather(ok(), boom(), return_exceptions=True)
    for item in results:
        if isinstance(item, Exception):
            print("err:", type(item).__name__)
        else:
            print("ok:", item)

asyncio.run(main())`,
        output: `ok: points=120
err: ValueError`,
        explanation: ['须显式检查 `isinstance(item, Exception)`，防止异常对象混进业务结果。'],
      },
    ],
    commonErrors: [
      {
        title: '在 async def 里调用阻塞函数',
        wrongCode: `@app.get("/slow")
async def slow():
    time.sleep(2)
    return {"ok": True}`,
        errorOrResult: '并发访问时同循环的健康检查等接口也被拖慢 2 秒。',
        why: '`time.sleep` 不让出事件循环，直接阻塞线程。',
        fixCode: `@app.get("/slow")
async def slow():
    await asyncio.sleep(2)
    return {"ok": True}`,
        fixNote: '换用异步等待；同步 SDK 改放普通 `def` 路由或受控线程池。',
      },
      {
        title: '忘记 await 协程对象',
        wrongCode: `async def fetch_status() -> str:
    return "paid"

status = fetch_status()
print(status)`,
        errorOrResult: '打印 <coroutine object fetch_status at 0x...>，函数未执行。',
        why: '协程调用只产出对象，需被事件循环驱动。',
        fixCode: `import asyncio

async def fetch_status() -> str:
    return "paid"

print(asyncio.run(fetch_status()))`,
        fixNote: '异步内用 `await`，脚本入口用 `asyncio.run(...)`。',
      },
    ],
    checks: [
      {
        id: 'py-adv-13-1',
        kind: 'predict',
        prompt: '同进程并发收到 `async def` 调 `time.sleep(5)` 与 `async def /health`，`/health` 约多久返回？',
        answer: '约 5 秒，因为事件循环线程被 `time.sleep(5)` 阻塞。',
        explain: '即使 `/health` 逻辑极轻，也必须等当前循环线程空出来才能调度。',
      },
      {
        id: 'py-adv-13-2',
        kind: 'choice',
        prompt: '默认 `gather(t1, t2)` 中 `t1` 在 0.1s 抛错、`t2` 需 5s，哪句正确？',
        options: [
          '`t2` 立刻自动取消',
          '调用方收到 `t1` 异常，但 `t2` 不会自动取消',
          '等 5s 后返回元组',
          '`t1` 异常被忽略',
        ],
        answer: '调用方收到 `t1` 异常，但 `t2` 不会自动取消',
        explain: '需要联动取消时，应手动取消任务或使用 `asyncio.TaskGroup`。',
      },
    ],
    practices: [
      {
        level: '改错调试',
        prompt: '同步 SDK 在 `async def` 内耗时 300ms 拖垮全站，给出两种短期隔离方案及风险。',
        answer: '方案一：改为普通 `def` 路由交 FastAPI 线程池；方案二：用 `asyncio.to_thread` 加信号量与超时。都要防慢调用占满线程池。',
        verifyCriteria: ['移除事件循环上的同步阻塞', '提到超时或线程池上限'],
      },
      {
        level: '动手编写',
        prompt: '补全 `fetch_both()` 并发调用 `get_user()` 与 `get_orders()`，失败项降级为 `None`。',
        starterCode: `import asyncio

async def get_user() -> str:
    await asyncio.sleep(0.01)
    return "alice"

async def get_orders() -> list[int]:
    await asyncio.sleep(0.01)
    raise RuntimeError("db down")

async def fetch_both() -> dict:
    ...`,
        hint: '传 `return_exceptions=True` 后逐项判型。',
        solutionCode: `import asyncio

async def get_user() -> str:
    await asyncio.sleep(0.01)
    return "alice"

async def get_orders() -> list[int]:
    await asyncio.sleep(0.01)
    raise RuntimeError("db down")

async def fetch_both() -> dict:
    user, orders = await asyncio.gather(
        get_user(), get_orders(), return_exceptions=True
    )
    return {
        "user": None if isinstance(user, Exception) else user,
        "orders": None if isinstance(orders, Exception) else orders,
    }`,
        answer: '并发执行并安全捕获单项异常，返回 `{"user": "alice", "orders": None}`。',
        verifyCriteria: ['并发调用而非串行', '输出符合降级结构'],
      },
    ],
    verifyCommand: 'python3 -c "import asyncio; asyncio.run(asyncio.sleep(0.01)); print(\'loop ok\')"',
  },

  'day-18': {
    goal: '结合 I/O 等待、CPU 计算与 GIL 行为选择 `asyncio`、线程池或多进程，并核验当前构建。',
    deepExplanation: [
      '默认启用 GIL 的 CPython 同一时刻通常只有一个线程执行 Python 字节码，纯 Python 循环加多线程难以提速。但网络 I/O 和部分原生 C 扩展会释放 GIL，因此线程池仍适合同步 I/O 并发。',
      '纯 Python CPU 密集任务可考虑 `ProcessPoolExecutor` 开启多进程绕开 GIL。代价是进程启动慢、内存独立，且参数与结果必须能被 pickle 序列化，大对象搬运可能抵消收益。',
      '选型先看瓶颈：异步 I/O 用 `asyncio`，同步 I/O 用受控线程池，重计算用多进程或原生库。Python 3.13 起提供可选 free-threaded 构建，判断并行行为前必须实测构建而非只看版本号。',
    ],
    syntaxNotes: [
      { label: 'GIL 释放', detail: '阻塞 I/O 与部分 C 扩展会释放 GIL；纯 Python 字节码计算受其串行制约。' },
      { label: 'map vs as_completed', detail: '`map` 按输入保序返回；`as_completed` 按任务完成先后产出。' },
      { label: '多进程成本', detail: '注意进程启动、独立内存与 pickle 序列化开销。' },
    ],
    variants: [
      {
        title: 'map 保序 vs as_completed 按完成顺序',
        scenario: '用 `Event` 控制第二个任务先完成，对比两种结果顺序。',
        code: `import threading
from concurrent.futures import ThreadPoolExecutor, as_completed

release_first = threading.Event()

def job(item: str) -> str:
    if item == "first":
        release_first.wait(timeout=1.0)
    else:
        release_first.set()
    return item

with ThreadPoolExecutor(max_workers=2) as pool:
    done_order = [
        f.result() for f in as_completed([pool.submit(job, "first"), pool.submit(job, "second")])
    ]
    release_first.clear()
    map_order = list(pool.map(job, ["first", "second"]))

print("as_completed:", done_order)
print("map:", map_order)`,
        output: `as_completed: ['second', 'first']
map: ['first', 'second']`,
        explanation: ['`second` 先完成，`as_completed` 先产出它；`map` 仍严格按输入顺序返回。'],
      },
      {
        title: '兼容检测当前解释器 GIL 状态',
        scenario: '讨论多线程收益前，先确认运行环境的版本与构建。',
        code: `import sys

is_gil_enabled = getattr(sys, "_is_gil_enabled", lambda: True)()
print("version:", sys.version.split()[0])
print("gil_enabled:", is_gil_enabled)`,
        effect: '常规 CPython 3.12/3.13 输出 `gil_enabled: True`；仅 free-threaded 构建且未被扩展重新启用时为 `False`。',
        explanation: ['`getattr` 兼容 3.13 之前的版本，避免 `AttributeError`。'],
      },
    ],
    commonErrors: [
      {
        title: '用线程池硬刚纯 Python CPU 计算',
        wrongCode: `from concurrent.futures import ThreadPoolExecutor

def heavy(n: int) -> int:
    return sum(i * i for i in range(n))

with ThreadPoolExecutor(max_workers=4) as pool:
    results = list(pool.map(heavy, [500_000] * 4))`,
        errorOrResult: '默认 CPython 下不比单线程快，甚至因抢锁略慢。',
        why: '纯 Python 字节码持续持有 GIL。',
        fixCode: `from concurrent.futures import ProcessPoolExecutor

def heavy(n: int) -> int:
    return sum(i * i for i in range(n))

if __name__ == "__main__":
    with ProcessPoolExecutor(max_workers=4) as pool:
        results = list(pool.map(heavy, [500_000] * 4))`,
        fixNote: '改用多进程（保留 `__main__` 保护）或原生计算库。',
      },
      {
        title: '向 ProcessPoolExecutor 传局部 lambda',
        wrongCode: `from concurrent.futures import ProcessPoolExecutor

if __name__ == "__main__":
    with ProcessPoolExecutor() as pool:
        print(list(pool.map(lambda x: x * 2, [1, 2, 3])))`,
        errorOrResult: 'spawn 模式下报错 PicklingError / AttributeError。',
        why: '匿名 `lambda` 无法跨进程 pickle 序列化。',
        fixCode: `from concurrent.futures import ProcessPoolExecutor

def double(x: int) -> int:
    return x * 2

if __name__ == "__main__":
    with ProcessPoolExecutor() as pool:
        print(list(pool.map(double, [1, 2, 3])))`,
        fixNote: '把任务写成模块顶层函数，仅传可序列化轻量参数。',
      },
    ],
    checks: [
      {
        id: 'py-adv-14-1',
        kind: 'choice',
        prompt: '默认 GIL 下，哪种任务最适合优先选线程池而非多进程？',
        options: [
          '纯 Python 循环做 1 亿次哈希',
          '并发调 20 个同步 HTTP 接口',
          '对 2GB 嵌套字典做纯 Python 排序',
          '多线程累加同一个普通计数器',
        ],
        answer: '并发调 20 个同步 HTTP 接口',
        explain: '等待网络会释放 GIL，线程更省内存且无 pickle 开销。',
      },
      {
        id: 'py-adv-14-2',
        kind: 'choice',
        prompt: '升级到 Python 3.13 后，能默认多线程纯 Python 计算已无 GIL 吗？',
        options: [
          '能，3.13 默认关闭 GIL',
          '不能，free-threaded 是可选构建，还需看扩展支持',
          '能，调大 `max_workers` 即可',
          '不能，GIL 只影响 `asyncio`',
        ],
        answer: '不能，free-threaded 是可选构建，还需看扩展支持',
        explain: '常规安装包仍默认带 GIL，须以目标解释器实测结果为准。',
      },
    ],
    practices: [
      {
        level: '读码预测',
        prompt: '为“HTTP 聚合”“图片压缩”“纯 Python 批量打分”各选并发方案并附一句理由。',
        answer: 'HTTP 聚合用 `asyncio`（异步 I/O）；图片压缩用线程池或工作进程（C 库常释放 GIL）；纯 Python 打分用多进程（避开 GIL，留意序列化成本）。',
        verifyCriteria: ['区分 I/O 与 CPU', '说明依赖与序列化开销'],
      },
      {
        level: '动手编写',
        prompt: '用 `ThreadPoolExecutor` 对比 `max_workers=2` 和 `max_workers=1` 的 `map` 输出，断言一致。',
        starterCode: `from concurrent.futures import ThreadPoolExecutor

def subtotal(price: int) -> int:
    return price * 2

prices = [12, 8, 15]`,
        solutionCode: `from concurrent.futures import ThreadPoolExecutor

def subtotal(price: int) -> int:
    return price * 2

prices = [12, 8, 15]
with ThreadPoolExecutor(max_workers=2) as p2:
    r2 = list(p2.map(subtotal, prices))
with ThreadPoolExecutor(max_workers=1) as p1:
    r1 = list(p1.map(subtotal, prices))

assert r1 == r2 == [24, 16, 30]
print(r2)`,
        answer: '`map` 保证按输入保序返回，线程数不改变结果值与顺序。',
        verifyCriteria: ['两次均得 `[24, 16, 30]`'],
      },
    ],
    verifyCommand: 'python3 -c "import sys; print(sys.version.split()[0], getattr(sys, \'_is_gil_enabled\', lambda: True)())"',
  },

  'day-19': {
    goal: '用 `request_id` 串起交错日志、区分等待连接与查询耗时，并会估算多副本总连接上限。',
    deepExplanation: [
      '线上日志是并发交错的，入口中间件生成或透传唯一的 `request_id` 并一路打印，才能拼回单笔请求时间线。如 `r7` 总耗时 910ms 中 `pool_wait=860ms` 占 95%，瓶颈在等连接而非 SQL。',
      '单看单个 worker 的池配置会误判压力。总上限须按部署相乘：副本数 × worker 数 × (pool_size + max_overflow)，再给迁移、定时任务和维护预留余量。',
      '池耗尽别先盲目扩容，应按序排查：池等待与活跃连接数止损 → 漏关连接、未结束事务或事务内无超时外部 HTTP → 慢查询与借连接超时（防止无限挂死）。',
    ],
    syntaxNotes: [
      { label: 'request_id 关联', detail: '贯穿中间件、借连接、SQL 与异常日志，还原完整耗时分布。' },
      { label: '总上限公式', detail: '`副本数 × worker数 × (pool_size + max_overflow)`，另留运维余量。' },
      { label: 'pool_wait vs query', detail: '`pool_wait` 高先查泄漏与长事务；`query` 高再查 SQL 与索引。' },
    ],
    variants: [
      {
        title: '按请求编号统计等待占比',
        scenario: '从交错日志里按 `req_id` 汇总 `pool_wait` 与 `query`。',
        language: 'python',
        code: `LINES = [
    "r7  GET /orders/42  pool_wait=860ms",
    "r8  GET /orders/99  pool_wait=5ms",
    "r8  GET /orders/99  query=13ms  status=404",
    "r7  GET /orders/42  query=50ms  status=200",
]

stats: dict[str, dict[str, int]] = {}
for line in LINES:
    parts = line.split()
    req_id = parts[0]
    bucket = stats.setdefault(req_id, {"pool_wait": 0, "query": 0})
    for token in parts[3:]:
        if token.startswith(("pool_wait=", "query=")):
            key, val = token.split("=")
            bucket[key] += int(val.removesuffix("ms"))

for req_id, d in stats.items():
    total = d["pool_wait"] + d["query"]
    ratio = round(d["pool_wait"] * 100 / total)
    print(f"{req_id}: total={total}ms pool_wait={d['pool_wait']}ms ({ratio}%)")`,
        output: `r7: total=910ms pool_wait=860ms (95%)
r8: total=18ms pool_wait=5ms (28%)`,
        explanation: ['聚合后立即可见 `r7` 有 95% 耗时耗在排队等连接。'],
      },
      {
        title: '核算多副本连接池预算',
        scenario: '检查 4 副本 × 4 worker 是否击穿数据库上限。',
        language: 'python',
        code: `def check_budget(replicas: int, workers: int, pool: int, overflow: int, db_max: int, reserve: int = 10) -> None:
    base = replicas * workers * pool
    peak = replicas * workers * (pool + overflow)
    usable = db_max - reserve
    print(f"base={base} peak={peak} usable={usable} ok={peak <= usable}")

check_budget(replicas=3, workers=2, pool=10, overflow=0, db_max=100)
check_budget(replicas=4, workers=4, pool=10, overflow=0, db_max=100)`,
        output: `base=60 peak=60 usable=90 ok=True
base=160 peak=160 usable=90 ok=False`,
        explanation: ['单看 `pool=10` 看似温和，乘上 16 个进程后直接超出可用上限 90。'],
      },
    ],
    commonErrors: [
      {
        title: '忽略副本数与 worker 数乘积',
        wrongCode: `# db max_connections=100，4 副本 x 4 worker
POOL_SIZE = 10
MAX_OVERFLOW = 5`,
        language: 'python',
        errorOrResult: '理论峰值 240，高峰直接报 too many connections。',
        why: '各 worker 独立持池，总连接数按实例规模相乘。',
        fixCode: `# 预留 20 连接 -> 可用 80 / 16 进程 <= 5
POOL_SIZE = 3
MAX_OVERFLOW = 2
POOL_TIMEOUT = 5`,
        fixNote: '按总预算反推单进程上限，并设 `POOL_TIMEOUT` 快速失败。',
      },
      {
        title: '事务内调用无超时的外部 HTTP',
        wrongCode: `def pay_order(order_id: int, db):
    order = db.get_for_update(order_id)
    resp = httpx.post("https://pay.example/charge")
    order.status = "paid"
    db.commit()`,
        language: 'python',
        errorOrResult: '外部慢响应长期占住连接，连带拖垮无关查询。',
        why: '事务结束前连接无法归还给池。',
        fixCode: `def pay_order(order_id: int, db):
    resp = httpx.post("https://pay.example/charge", timeout=3.0)
    resp.raise_for_status()
    db.mark_paid(order_id)
    db.commit()`,
        fixNote: '外部请求移出事务并加显式超时（配合幂等键防重）。',
      },
    ],
    checks: [
      {
        id: 'py-adv-15-1',
        kind: 'predict',
        prompt: '3 副本 × 2 worker，单进程 `pool_size=10`、`max_overflow=5`，理论峰值连接数是多少？',
        answer: '90（`3 × 2 × (10 + 5)`；基础池为 60）。',
        explain: '溢出连接同样占数据库槽位，估算时必须计入。',
      },
      {
        id: 'py-adv-15-2',
        kind: 'choice',
        prompt: '`pool_wait=860ms` 且 `query=50ms`，第一步优先排查什么？',
        options: [
          '立刻将 `pool_size` 扩大 5 倍',
          '排查连接持有时长、异常泄漏与排队',
          '改为多进程绕开 GIL',
          '把 SQL 结果全塞本地字典',
        ],
        answer: '排查连接持有时长、异常泄漏与排队',
        explain: '先找出为何连接没及时归还，避免盲目扩容打爆数据库。',
      },
    ],
    practices: [
      {
        level: '读码预测',
        prompt: '监控出现大量 `idle in transaction` 且 `pool_wait=1200ms`，通常指向哪类问题？',
        answer: '连接开了事务却未及时提交或回滚（如异常漏关或在事务内发慢外部请求），可按 `request_id` 串联检查事务边界与超时。',
        verifyCriteria: ['指出长事务/未结束事务', '给出按 `request_id` 验证思路'],
      },
      {
        level: '动手编写',
        prompt: '编写 `summarize_wait(logs)`，返回 `pool_wait` 占比超过 50% 的请求编号列表。',
        starterCode: `def summarize_wait(logs: list[str]) -> list[str]:
    ...

sample = [
    "r1 GET /a pool_wait=200ms",
    "r2 GET /b pool_wait=10ms",
    "r1 GET /a query=40ms",
    "r2 GET /b query=90ms",
]
print(summarize_wait(sample))  # 期望 ['r1']`,
        language: 'python',
        hint: '累计每个 `req_id` 的两段耗时，筛 `pool_wait > query`。',
        solutionCode: `def summarize_wait(logs: list[str]) -> list[str]:
    totals: dict[str, dict[str, int]] = {}
    for line in logs:
        parts = line.split()
        bucket = totals.setdefault(parts[0], {"pool_wait": 0, "query": 0})
        for token in parts[1:]:
            if token.startswith(("pool_wait=", "query=")):
                key, val = token.split("=", 1)
                bucket[key] += int(val.removesuffix("ms"))
    return [rid for rid, d in totals.items() if d["pool_wait"] > d["query"]]`,
        answer: '`r1` 的等待占比约 83%，`r2` 为 10%，返回 `["r1"]`。',
        verifyCriteria: ['正确聚合跨行日志并输出 `["r1"]`'],
      },
    ],
    verifyCommand: 'python3 -c "replicas, workers, pool, overflow = 3, 2, 10, 5; print(\'base:\', replicas*workers*pool, \'peak:\', replicas*workers*(pool+overflow))"',
  },
};

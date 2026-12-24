import type { TopicEnrichment } from '../enrich';
import type { ModuleProjectLab, SetupGuide } from '../types';

export const goSetup: SetupGuide = {
  title: '本机跑通 Go 与 Gin 最小实验',
  runtimeNote: '建议使用 Go 1.22 或更高版本（模块三、四依赖标准库路由 `GET /orders/{id}` 与 `r.PathValue`）。拉取 Gin 仅需在独立目录执行 `go get github.com/gin-gonic/gin`。',
  commands: [
    { label: '确认 Go 版本', command: 'go version' },
    { label: '初始化最小模块', command: 'go mod init demo' },
    { label: '运行单个实验文件', command: 'go run main.go' },
    { label: '静态检查可疑写法', command: 'go vet ./...' },
    { label: '带竞态检测运行测试', command: 'go test -race ./...' },
  ],
  tip: '排查 Gin 异步 `c *gin.Context` 复用或并发计数时务必加 `-race`；若暂不拉取第三方依赖，可先用标准库 `net/http` 跑完对照实验。',
};

export const goMod4Lab: ModuleProjectLab = {
  title: '模块四小项目 · Gin 与 net/http 订单接口审查与耗时拆解',
  scenario: '在独立目录用 `go mod init demo` 建立最小工程，把 `/api/v1/orders/:id` 与 `/api/v1/orders/preview` 串成可验证的服务，依次演练中间件中断、异步审计安全、指针字段校验与分层耗时拆解。',
  steps: [
    '分别用 `http.NewServeMux()` 注册 `GET /orders/{id}` 与 `gin.New()` 挂载 `Logger`、`Recovery` 注册路由组 `r.Group("/api/v1")`，给组加上请求 ID 与令牌校验中间件。',
    '在鉴权失败分支成对写出 `c.AbortWithStatusJSON(http.StatusUnauthorized, ...)` 和 `return`；对照临时去掉 `return` 时的日志，确认当前函数剩余语句仍会执行。',
    '在查单成功分支提前提取 `path := c.Request.URL.Path` 与 `orderID` 传入后台审计 goroutine（并与 `c.Copy()` 只读副本对照），使用带超时的独立 `context.Background()` 执行异步记录。',
    '新增 `POST /api/v1/orders/preview`，用 `Quantity *int` + `ShouldBindJSON` 区分字段缺失与值为 `0`，统一脱敏返回 JSON 错误；最后在 handler、service、repository 三层打印带 `request_id` 的耗时日志，并对比并行子查询与串行相减的区别。',
  ],
  verify: '执行 `go vet ./... && go test -race ./...` 零告警零竞态；依次请求 `42`、`99`、`abc`、无鉴权头、`{}` 与 `{"quantity":0}`，确认状态码为 `200`、`404`、`400`、`401`、`400`、`400`，并能从日志算出各层净增量。',
};

export const goMod4Enrich: Readonly<Record<string, TopicEnrichment>> = {
  'go-15': {
    goal: '能把 `net/http` 路由与中间件一一对应到 Gin，并说清路由组与 `c.Abort()` + `return` 的控制流边界。',
    deepExplanation: [
      'Gin 不是替代标准库 `net/http`，而是叠加在它之上的薄层：`*gin.Engine` 实现了 `http.Handler`，底层监听、连接复用与 HTTP/2 调度仍交给 `net/http.Server`。所以工程里常把引擎挂到自定义的 `&http.Server{Handler: r, ReadHeaderTimeout: 5 * time.Second}` 上，借此掌握超时和优雅关停。路由写法上，`r.GET("/orders/:id", ...)` 对应 Go 1.22 的 `GET /orders/{id}`，`c.Param("id")` 对应 `r.PathValue("id")`，取到的都是原始字符串，都要先转数字判 400、再查订单判 404。',
      '业务代码通常通过 `r.Group("/api/v1")` 把公共前缀与组级中间件集中注册，避免逐条重复挂载。`gin.Default()` 默认附带 Logger（记录请求状态与耗时）和 Recovery（捕获 panic 返回 500）；需要自定义结构化日志时改用 `gin.New()` 显式组装。中间件里的 `c.Next()` 构成洋葱模型：调用前是入站逻辑（生成请求 ID、开始计时），调用后是出站逻辑（读取响应状态码、输出总耗时）。',
      '最常见的误区是以为 `c.Abort()` 会立刻终止当前 Go 函数。Gin 内部用下标游标遍历处理器切片，`c.Abort()` 只是把游标拨到末尾，从而跳过尚未执行的后续中间件与业务 handler；当前函数里写在它后面的代码仍会继续执行。相反，只写 `return` 不调用 `Abort` 只退出当前函数，框架仍会推进到下一个处理器。拒绝请求时必须同时写出 `c.AbortWithStatusJSON(...)` 与 `return`。',
    ],
    syntaxNotes: [
      { label: '*gin.Engine 实现了 http.Handler', detail: '可传给自定义 `http.Server`，保留 `ReadHeaderTimeout` 与 `Shutdown` 控制能力。' },
      { label: 'r.Group("/api/v1")', detail: '共享路径前缀与中间件切片，组外健康检查路由不受鉴权中间件影响。' },
      { label: 'c.Abort() ≠ return', detail: '`Abort` 阻止后续处理器，`return` 终止当前函数；拦截分支两者缺一不可。' },
    ],
    variants: [
      {
        title: 'net/http 与 Gin 同路由并排对照',
        scenario: '对比 Go 1.22+ 标准库与 Gin 注册参数化路由及挂入自定义 `http.Server` 的写法。',
        code: `// 标准库 net/http（Go 1.22+）
mux := http.NewServeMux()
mux.HandleFunc("GET /orders/{id}", func(w http.ResponseWriter, r *http.Request) {
    id := r.PathValue("id")
    w.Header().Set("Content-Type", "application/json")
    _ = json.NewEncoder(w).Encode(map[string]string{"id": id})
})

// Gin（底层仍由 net/http.Server 托管）
r := gin.New()
r.Use(gin.Logger(), gin.Recovery())
r.GET("/orders/:id", func(c *gin.Context) {
    c.JSON(http.StatusOK, gin.H{"id": c.Param("id")})
})
srv := &http.Server{Addr: ":8080", Handler: r, ReadHeaderTimeout: 5 * time.Second}
_ = srv`,
        effect: '两者对外路径与取参语义一致，Gin 省去了手动设响应头与编码 JSON 的样板代码。',
        explanation: [
          '`:id` 与 `{id}` 都是路径占位符，`c.Param("id")` 与 `r.PathValue("id")` 名字写错时都会得到空字符串。',
          '显式创建 `http.Server` 相比 `r.Run(":8080")` 多了超时控制与配合 `signal` 的优雅关停入口。',
        ],
        takeaway: '先把 Gin 还原成 `http.Handler`，排查超时、关停与并发问题时思路不会断层。',
      },
      {
        title: '路由组中间件与洋葱耗时统计',
        scenario: '给 `/api/v1` 挂上请求计时与鉴权中间件，同时让 `/healthz` 保持免鉴权。',
        code: `r := gin.New()
r.Use(gin.Recovery())
r.GET("/healthz", func(c *gin.Context) { c.Status(http.StatusOK) })

v1 := r.Group("/api/v1")
v1.Use(func(c *gin.Context) {
    start := time.Now()
    c.Next()
    log.Printf("%s %d %s", c.Request.URL.Path, c.Writer.Status(), time.Since(start))
}, func(c *gin.Context) {
    if c.GetHeader("Authorization") == "" {
        c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
        return
    }
    c.Next()
})
v1.GET("/orders/:id", showOrder)`,
        effect: '无头请求 `/api/v1/orders/42` 返回 401 且不进入 `showOrder`；`/healthz` 返回 200。',
        explanation: [
          '外层计时中间件在 `c.Next()` 返回后仍能执行，从而准确记录被鉴权拦截请求的耗时和 `401` 状态码。',
        ],
      },
    ],
    commonErrors: [
      {
        title: '调用 Abort 后忘记写 return',
        wrongCode: `func auth(c *gin.Context) {
    if c.GetHeader("Authorization") == "" {
        c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
    }
    user := loadUser(c) // 依然会执行
    c.Set("user", user)
}`,
        errorOrResult: '客户端收到 401，但当前函数仍继续调用 `loadUser(c)`，甚至可能因空令牌 panic。',
        why: '`AbortWithStatusJSON` 只把内部索引拨到末尾跳过后续处理器，不会替当前函数执行 `return`。',
        fixCode: `func auth(c *gin.Context) {
    if c.GetHeader("Authorization") == "" {
        c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "unauthorized"})
        return
    }
    c.Set("user", loadUser(c))
}`,
        fixNote: '所有拦截分支都把 `Abort*` 和 `return` 成对写在相邻两行。',
      },
    ],
    checks: [
      {
        id: 'go-adv-15-1',
        kind: 'choice',
        prompt: '鉴权中间件只写了 `c.JSON(401, gin.H{"error": "no auth"})` 和 `return`，没调用 `c.Abort()`，接下来会发生什么？',
        options: [
          '后续业务 handler 会被自动跳过',
          'Gin 仍会继续执行后续中间件与路由 handler',
          '编译期会直接报错',
          '连接会被立即 RST 断开',
        ],
        answer: 'Gin 仍会继续执行后续中间件与路由 handler',
        explain: '普通 `return` 只退出当前中间件函数；没有调用 `Abort` 时处理器游标仍会继续前进。',
      },
      {
        id: 'go-adv-15-2',
        kind: 'predict',
        prompt: '中间件里写了 `c.AbortWithStatus(401)` 后漏了 `return`，紧跟其后有一句 `log.Println("after abort")`，后面还有业务 handler `showOrder`。分别会执行吗？',
        answer: '`after abort` 会打印（当前函数继续执行）；`showOrder` 不会执行（已被 `Abort` 跳过）。',
        explain: '`Abort` 作用于处理器链游标，不打断当前函数的顺序执行。',
      },
    ],
    practices: [
      {
        level: '读码预测',
        prompt: '路由注册为 `r.GET("/orders/:orderID", handler)`，但 handler 里写了 `c.Param("id")`。请求 `/orders/42` 时 `strconv.Atoi` 收到什么，最终返回什么状态码？',
        answer: '收到空字符串 `""`，`strconv.Atoi` 返回转换错误，分支返回 `400`。',
        verifyCriteria: ['能指出参数名必须与注册时完全一致', '能区分 400（格式错误）与 404（不存在）'],
      },
      {
        level: '改错调试',
        prompt: '下面中间件既没有跳过后续 handler，又在拦截后继续执行了查库。补齐最少改动让它安全返回 401。',
        starterCode: `func requireToken(c *gin.Context) {
    if c.GetHeader("X-Token") == "" {
        c.JSON(http.StatusUnauthorized, gin.H{"error": "missing token"})
    }
    log.Println("hit db")
}`,
        solutionCode: `func requireToken(c *gin.Context) {
    if c.GetHeader("X-Token") == "" {
        c.AbortWithStatusJSON(http.StatusUnauthorized, gin.H{"error": "missing token"})
        return
    }
    log.Println("hit db")
}`,
        answer: '把 `c.JSON` 改为 `c.AbortWithStatusJSON` 并在下一行补上 `return`。',
        verifyCriteria: ['无 `X-Token` 请求返回 `401`', '日志不再打印 `hit db` 且后续 handler 不执行'],
      },
    ],
    verifyCommand: 'go test -race -run TestOrderRoute ./...',
  },

  'go-16': {
    goal: '能解释 Gin 的 `sync.Pool` 复用为何引发竞态，并会用值提取或 `c.Copy()` 配合独立上下文编写安全的后台日志。',
    deepExplanation: [
      '为了减少高并发下的对象分配与 GC 压力，Gin 使用 `sync.Pool` 回收并复用 `*gin.Context`。只要当前 handler 返回，这个指针就会被重置并交给下一笔请求。若你在里面写了 `go func() { log.Println(c.Request.URL.Path) }()`，后台 goroutine 的调度时机不可控，不仅在 `go test -race` 下触发数据竞态，线上还会把另一位用户的路径、参数或 `Keys` 串进当前审计日志。',
      '向后台任务传数据有两条安全途径。只需少数几个标量时，优先在启动协程**之前**把它们提取成普通值（如 `path := c.Request.URL.Path`）并作为参数传入，彻底断开对 Gin 类型的依赖。若确实要读取完整的路径、参数或 `Keys` 快照，则在原 handler 返回前同步调用 `cCp := c.Copy()`；切忌把 `c.Copy()` 放进 `go func()` 内部延迟执行，否则依然会撞上对象回收。',
      '即便拿到 `c.Copy()`，它也只是一份**只读快照**。副本的 `Writer` 无法继续向客户端补写状态码或响应体，在后台调 `cCp.JSON` 会失败或引发异常。同时 `cCp.Request` 仍指向原请求，`cCp.Request.Context()` 会在响应发出后被标准库取消；若后台任务需要写库或发通知，应新建带超时的独立上下文（如 `context.WithTimeout(context.Background(), 2*time.Second)`），并避免无界启动 goroutine 导致堆积。',
    ],
    syntaxNotes: [
      { label: 'sync.Pool 复用', detail: 'handler 返回瞬间 `c` 即被回收重置，跨 goroutine 共享原始指针必有竞态。' },
      { label: '值提取 vs c.Copy()', detail: '字段少时提前取字符串/ID 最干净；字段多时必须在启动协程前同步执行 `c.Copy()`。' },
      { label: '异步独立 ctx', detail: '`cCp.Request.Context()` 会随 HTTP 结束而取消，后台 I/O 应换用带超时的根上下文。' },
    ],
    variants: [
      {
        title: '只传纯值，彻底摆脱 Gin 上下文',
        scenario: '审计日志只需要路径与订单编号，不需要整个请求副本。',
        code: `func showOrder(c *gin.Context) {
    orderID := c.Param("id")
    path := c.Request.URL.Path
    go func(id, p string) {
        log.Printf("audit id=%s path=%s", id, p)
    }(orderID, path)
    c.JSON(http.StatusOK, gin.H{"id": orderID})
}`,
        effect: '后台协程只读取拷贝好的不可变字符串，零 Gin 依赖且通过 `-race` 检测。',
        explanation: [
          '通过函数参数显式传入 `id` 与 `p`，在启动 `go func` 时即完成值拷贝，杜绝闭包意外捕获 `c`。',
        ],
        takeaway: '需要什么就只传什么，比整份拷贝 `gin.Context` 更轻也更难用错。',
      },
      {
        title: 'c.Copy() 配独立超时上下文',
        scenario: '后台审计既要读取多个路由元数据，又要异步写入数据库。',
        code: `func showOrder(c *gin.Context) {
    cCp := c.Copy() // 必须在 handler 返回前完成
    go func() {
        ctx, cancel := context.WithTimeout(context.Background(), 2*time.Second)
        defer cancel()
        _ = writeAudit(ctx, cCp.FullPath(), cCp.GetString("userID"))
    }()
    c.JSON(http.StatusOK, gin.H{"status": "paid"})
}`,
        effect: '即便 HTTP 响应立刻返回，审计写入仍有最长 2 秒的独立超时预算且不会因原请求取消而中断。',
        explanation: [
          '注意 `defer cancel()` 必须写在后台协程内及时释放定时器资源，且禁止在其中调用 `cCp.JSON` 或读取 `cCp.Request.Body`。',
        ],
      },
    ],
    commonErrors: [
      {
        title: '在 goroutine 内部捕获原始 c 或延迟 Copy',
        wrongCode: `go func() {
    cCp := c.Copy() // 晚了：外层 handler 可能已返回并归还 c
    log.Println(cCp.Request.URL.Path)
}()`,
        errorOrResult: '并发压测触发 `WARNING: DATA RACE`，或记录到空路径与其他请求数据。',
        why: '`go func` 启动后才调度执行，执行时原 `c` 可能已被重置并分配给别的请求。',
        fixCode: `cCp := c.Copy()
go func() {
    log.Println(cCp.Request.URL.Path)
}()`,
        fixNote: '任何对 `c` 的读取或 `Copy()` 都必须在 handler 返回之前同步完成。',
      },
      {
        title: '用 cCp.Request.Context() 跑异步写库',
        wrongCode: `cCp := c.Copy()
go func() {
    _ = writeAudit(cCp.Request.Context(), cCp.Request.URL.Path)
}()`,
        errorOrResult: '响应发出后异步写库频繁报 `context canceled` 导致审计丢失。',
        why: '复制上下文不会延长原 HTTP 请求的生命周期，响应返回后底层请求 `ctx` 即被取消。',
        fixCode: `path := c.Request.URL.Path
go func(p string) {
    ctx, cancel := context.WithTimeout(context.Background(), 2*time.Second)
    defer cancel()
    _ = writeAudit(ctx, p)
}(path)`,
        fixNote: '脱离请求响应周期的后台任务必须使用独立的超时上下文。',
      },
    ],
    checks: [
      {
        id: 'go-adv-16-1',
        kind: 'choice',
        prompt: '为什么 Gin 文档要求不要把原始 `c *gin.Context` 传给后台 goroutine？',
        options: [
          'Gin 禁止在非主线程打印日志',
          '请求结束后 `c` 会被 `sync.Pool` 回收复用，后续读取会串数据或引发竞态',
          'goroutine 不能访问指针类型参数',
          '`c.Request.URL` 在函数返回后会自动加密',
        ],
        answer: '请求结束后 `c` 会被 `sync.Pool` 回收复用，后续读取会串数据或引发竞态',
        explain: '复用池中的 `*gin.Context` 会被重置并交给新请求，跨协程持有原始指针必然不安全。',
      },
      {
        id: 'go-adv-16-2',
        kind: 'predict',
        prompt: '如果后台协程拿到 `cCp := c.Copy()` 后，试图调用 `cCp.JSON(202, gin.H{"ok": true})` 补写响应，能成功吗？',
        answer: '不能。`c.Copy()` 只是只读副本，没有可继续写入的响应流，不能用来补写 HTTP 响应。',
        explain: '原响应已经或即将由主 handler 完成，后台任务应只做记录、通知等异步副作用。',
      },
    ],
    practices: [
      {
        level: '读码预测',
        prompt: '指出 `go func() { time.Sleep(10*time.Millisecond); log.Println(c.Param("id")) }()` 在单人串行测试与并发压测下的表现差异。',
        answer: '单人慢速测试下池中对象可能恰好未被覆写而“看起来正常”；并发压测时会读取到其他请求的 `id` 或空值，且 `-race` 直接报错。',
        verifyCriteria: ['能解释为何手测不一定会立刻复现', '知道用 `-race` 加并发请求暴露问题'],
      },
      {
        level: '动手编写',
        prompt: '编写一个安全的 Gin handler：响应返回 `200 {"ok":true}`，同时异步把订单 ID 和路径传给 `saveAudit(ctx, id, path)`，超时设为 2 秒。',
        starterCode: `func auditOrder(c *gin.Context) {
    // 补全：安全提取字段 + 独立超时上下文 + 立即返回 JSON
}`,
        solutionCode: `func auditOrder(c *gin.Context) {
    id := c.Param("id")
    path := c.Request.URL.Path
    go func(orderID, reqPath string) {
        ctx, cancel := context.WithTimeout(context.Background(), 2*time.Second)
        defer cancel()
        _ = saveAudit(ctx, orderID, reqPath)
    }(id, path)
    c.JSON(http.StatusOK, gin.H{"ok": true})
}`,
        answer: '在返回前同步提取 `id` 与 `path` 作为 goroutine 参数，并在协程内部创建 `context.WithTimeout(context.Background(), 2*time.Second)` 配 `defer cancel()`。',
        verifyCriteria: ['后台函数不捕获原始 `c`', '包含 `defer cancel()` 与显式超时'],
      },
    ],
    verifyCommand: 'go test -race -run TestAuditAsync ./...',
  },

  'go-17': {
    goal: '能区分 `ShouldBindJSON` 与 `BindJSON`，会用指针字段分辨“缺字段”与“传 0”，并避免把内部错误原文返回给客户端。',
    deepExplanation: [
      'Gin 的 JSON 绑定分成 `ShouldBindJSON` 与 `BindJSON` 两组。`ShouldBindJSON` 在解析或校验失败时只返回 `error`，由业务代码统一决定状态码和错误信封；`BindJSON` 则会自作主张先写 `400` 状态码并调用 `c.Abort()`，之后若代码里再写 `c.JSON(422, ...)` 或统一包装逻辑，容易引发重复写响应头告警或前后不一致的响应格式。团队工程普遍统一使用 `ShouldBind*`，把 HTTP 响应出口收口在一处。',
      'Go 的零值机制会模糊“没传”和“传了 0”。结构体若写成 `Quantity int`，请求体 `{}` 和 `{"quantity":0}` 解码后都是 `0`，无法给出精准提示。改用指针 `Quantity *int` 后，未传字段保持 `nil`，显式传入 `0` 则指针非 `nil` 且 `*Quantity == 0`。这样既可以在标签上写 `binding:"required,min=1"`，也可以手写分支分别告诉调用方“缺少 quantity”或“quantity 必须大于等于 1”。',
      '另外需要注意两个边界细节。一是 `c.Request.Body` 是单次读取的流，在同一 handler 里连续调用两次 `ShouldBindJSON`，第二次通常会读到 `EOF`；若确实要多结构体复用，应改用单次边界 DTO 或 `ShouldBindBodyWith`。二是校验出错或 Service 返回数据库错误时，**禁止**直接把 `err.Error()`、SQL 片段或内部堆栈透出到 JSON 响应，应把详细错误写进服务端日志，对客户端只返回稳定错误码和可读文案。',
    ],
    syntaxNotes: [
      { label: 'ShouldBindJSON vs BindJSON', detail: '前者只返回 `error` 交由业务处理；后者失败自动写 400 并 `Abort`。' },
      { label: 'Quantity *int', detail: '`nil` 代表字段缺失，`*Quantity == 0` 代表客户端明确传了 0。' },
      { label: 'Body 单次消费', detail: '普通 `ShouldBindJSON` 会读空 `Request.Body`，二次调用通常返回 `EOF`。' },
    ],
    variants: [
      {
        title: '指针字段区分“缺失”与“值为 0”',
        scenario: '前端需要把未填数量与填成 0 区分成两条不同的表单提示。',
        code: `type PreviewInput struct {
    Quantity *int \`json:"quantity"\`
}

func preview(c *gin.Context) {
    var in PreviewInput
    if err := c.ShouldBindJSON(&in); err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": "invalid json payload"})
        return
    }
    if in.Quantity == nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": "quantity is required"})
        return
    }
    if *in.Quantity < 1 {
        c.JSON(http.StatusBadRequest, gin.H{"error": "quantity must be >= 1"})
        return
    }
    c.JSON(http.StatusOK, gin.H{"quantity": *in.Quantity})
}`,
        effect: '请求 `{}` 返回 `quantity is required`；请求 `{"quantity":0}` 返回 `quantity must be >= 1`。',
        explanation: [
          '不加 `required` 标签、改为手动判 `nil` 与下限，可直接掌控提示文案且不依赖校验器标签版本细节。',
        ],
        takeaway: '需要区分“未提供”与“零值”的更新/校验接口，优先用指针字段。',
      },
      {
        title: '错误脱敏收敛，屏蔽内部细节',
        scenario: '下游返回校验错误或数据库异常，只向客户端输出安全提示。',
        code: `if err := service.CreateOrder(c.Request.Context(), in); err != nil {
    var ve validator.ValidationErrors
    if errors.As(err, &ve) {
        c.JSON(http.StatusBadRequest, gin.H{"error": "invalid request fields"})
        return
    }
    slog.ErrorContext(c.Request.Context(), "create order failed", "err", err)
    c.JSON(http.StatusInternalServerError, gin.H{"error": "internal error"})
}`,
        effect: '客户端只收到脱敏错误提示，详细异常保留在服务端结构化日志里。',
        explanation: [
          '避免把 Go 结构体名、字段标签、SQL 语法或表名直接暴露给外部调用方。',
        ],
      },
    ],
    commonErrors: [
      {
        title: '用 BindJSON 后又自定义错误响应',
        wrongCode: `if err := c.BindJSON(&in); err != nil {
    c.JSON(http.StatusUnprocessableEntity, gin.H{"code": "BAD_INPUT"})
    return
}`,
        errorOrResult: '客户端收到 400（而非预期的 422），日志出现重复写状态码提示或响应体拼接异常。',
        why: '`BindJSON` 在失败分支已经先行写入了 400 响应头并调用了 `Abort()`。',
        fixCode: `if err := c.ShouldBindJSON(&in); err != nil {
    c.JSON(http.StatusUnprocessableEntity, gin.H{"code": "BAD_INPUT"})
    return
}`,
        fixNote: '统一用 `ShouldBindJSON`，把状态码与 JSON 格式决定权留给自己的分支。',
      },
      {
        title: '同一 handler 连续调用两次 ShouldBindJSON',
        wrongCode: `var a MetaInput
var b OrderInput
_ = c.ShouldBindJSON(&a)
if err := c.ShouldBindJSON(&b); err != nil {
    c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
}`,
        errorOrResult: '第二次绑定报错 `EOF`，并把底层错误原文直接漏给了客户端。',
        why: '第一次 `ShouldBindJSON` 已把 `c.Request.Body` 流读到末尾。',
        fixCode: `type CombinedInput struct {
    MetaInput
    OrderInput
}
var in CombinedInput
if err := c.ShouldBindJSON(&in); err != nil {
    c.JSON(http.StatusBadRequest, gin.H{"error": "invalid request body"})
    return
}`,
        fixNote: '合并为单一边界 DTO 一次读取；确需重复绑定时才使用 `ShouldBindBodyWith`。',
      },
    ],
    checks: [
      {
        id: 'go-adv-17-1',
        kind: 'choice',
        prompt: '使用 `ShouldBindJSON` 而非 `BindJSON` 的主要原因是什么？',
        options: [
          '`ShouldBindJSON` 支持 XML，而 `BindJSON` 不支持',
          '`ShouldBindJSON` 失败只返回 `error`，便于统一控制状态码与错误 JSON 格式',
          '`BindJSON` 不会校验 `binding` 标签',
          '`ShouldBindJSON` 可以无限次重复读取 `Request.Body`',
        ],
        answer: '`ShouldBindJSON` 失败只返回 `error`，便于统一控制状态码与错误 JSON 格式',
        explain: '`BindJSON` 失败会自动写 400 并调用 `Abort`，容易与项目的自定义错误信封冲突。',
      },
      {
        id: 'go-adv-17-2',
        kind: 'predict',
        prompt: '结构体定义为 `type Input struct { Quantity int \`json:"quantity" binding:"min=1"\` }`。请求体为 `{}` 时 `ShouldBindJSON` 会通过还是报错？',
        answer: '报错并进入 400 分支。未传字段时 `Quantity` 保持整数零值 `0`，不满足 `min=1`。',
        explain: '普通 `int` 无法区分“未传”与“传 0”；需要区分时请改用指针 `*int`。',
      },
    ],
    practices: [
      {
        level: '读码预测',
        prompt: '若把字段改成下面这样，分别提交 `{}` 和 `{"quantity":0}` 时校验结果有何不同？',
        starterCode: 'Quantity *int `json:"quantity" binding:"omitempty,min=1"`',
        answer: '提交 `{}` 时指针为 `nil`，`omitempty` 会跳过 `min=1` 并通过校验；提交 `{"quantity":0}` 时指针非 `nil`，触发 `min=1` 校验失败。',
        verifyCriteria: ['分清 `nil` 指针与指向 `0` 的指针', '说明 `omitempty` 在指针字段上的行为'],
      },
      {
        level: '改错调试',
        prompt: '修复下方代码，使其用统一错误格式返回 400、不泄露原始 SQL/校验错误，并避免两次读取 `Body`。',
        starterCode: `func create(c *gin.Context) {
    var head HeaderDTO
    var item ItemDTO
    _ = c.BindJSON(&head)
    if err := c.ShouldBindJSON(&item); err != nil {
        c.JSON(400, gin.H{"error": err.Error()})
        return
    }
    c.JSON(200, gin.H{"ok": true})
}`,
        solutionCode: `type CreateDTO struct {
    HeaderDTO
    ItemDTO
}

func create(c *gin.Context) {
    var dto CreateDTO
    if err := c.ShouldBindJSON(&dto); err != nil {
        slog.WarnContext(c.Request.Context(), "invalid payload", "err", err)
        c.JSON(http.StatusBadRequest, gin.H{"error": "invalid request payload"})
        return
    }
    c.JSON(http.StatusOK, gin.H{"ok": true})
}`,
        answer: '合并 DTO 并只调用一次 `ShouldBindJSON`，日志记录详情，响应只输出固定安全提示。',
        verifyCriteria: ['只读一次请求体', '不混用 `BindJSON`', '错误响应脱敏'],
      },
    ],
    verifyCommand: 'go test -race -run TestOrderPreview ./...',
  },

  'go-18': {
    goal: '能从带 `request_id` 的分层日志拆解串行净开销、识别并行重叠误区，并结合 `pprof` 与结构化日志定位线上慢点。',
    deepExplanation: [
      '排查一笔慢请求时，外层日志的耗时已经包含内层，绝不能把三行数字直接相加。在严格串行的调用链中，`handler.Show`（96 ms）包着 `service.Get`（90 ms），`service.Get` 又包着 `repository.Find`（82 ms）。正确的拆解是逐层相减：数据层占 82 ms，业务层自身多花 90 - 82 = 8 ms，入口层序列化与中间件多花 96 - 90 = 6 ms，总等待时间就是 96 ms。前提是用同一个 `request_id` 把跨层日志串起来，否则高并发下日志交错，根本看不出哪三行属于同一次请求。',
      '相减法只适用于确认**串行**的路径。如果 `service.Get` 并发调用了库存服务（60 ms）和优惠券服务（55 ms），两个子任务在时间轴上重叠，外层可能只耗时 65 ms；此时如果拿 65 减去 60 再减 55 就会得到负数。遇到并行拓扑，应给每个子任务独立打点记录起止耗时与状态，沿关键路径（最长分支）找瓶颈，并顺着 `main.go` 的依赖装配检查是否有下游 HTTP/DB 忘了传 `ctx` 或缺少超时。',
      '单请求日志回答“这一笔慢在哪层”，但当线上出现内存持续上涨、延迟长尾飙升或 goroutine 数量暴增时，就需要指标配合 `pprof` 排查。`goroutine` profile 能把堆积的调用栈聚合在一起，迅速暴露下游无超时、channel 读写失配、缺少 `ctx.Done()` 退出或 `resp.Body` 未关闭等问题；`heap` 与 `cpu` profile 则定位分配热点与计算开销。注意 `net/http/pprof` 必须隔离在内网管理端口（如 `127.0.0.1:6060`），绝不挂到公网业务路由上。',
    ],
    syntaxNotes: [
      { label: '串行包容关系', detail: '净开销 = 当前层耗时 - 直接子层耗时；只优化最慢内层时，省下的时间会同步反映在所有外层。' },
      { label: '并行关键路径', detail: '子任务重叠时不能累加后相减，应按最长并行分支评估整体延迟。' },
      { label: 'slog + pprof 隔离', detail: '`slog.InfoContext` 输出带 `request_id` 的结构化日志；`pprof` 仅绑定内网或本地回环端口。' },
    ],
    variants: [
      {
        title: '用 slog 串联 request_id 与分层计时',
        scenario: '在三层串行调用中统一透传请求上下文并记录结构化耗时字段。',
        code: `func (s *OrderService) Get(ctx context.Context, reqID string, id int) (Order, error) {
    start := time.Now()
    order, err := s.repo.Find(ctx, reqID, id)
    slog.InfoContext(ctx, "service.Get",
        "request_id", reqID,
        "duration_ms", time.Since(start).Milliseconds(),
        "ok", err == nil,
    )
    return order, err
}`,
        language: 'go',
        effect: '日志按 `request_id` 聚合后可直接过滤 `duration_ms` 做分层相减。',
        explanation: [
          '把 `ctx` 一路透传到 `s.repo.Find`，客户端断开连接时数据层才能及时取消查询，避免无用开销堆积。',
        ],
        takeaway: '先统一 `request_id` 与结构化字段，再谈延迟拆解。',
      },
      {
        title: '并行子查询不能直接相加相减',
        scenario: '服务层同时查库存（60 ms）与查优惠券（55 ms），外层总耗时 65 ms。',
        code: `var stock int
var coupon string
var wg sync.WaitGroup
wg.Add(2)
go func() { defer wg.Done(); stock = fetchStock(ctx, id) }()   // 60ms
go func() { defer wg.Done(); coupon = fetchCoupon(ctx, id) }() // 55ms
wg.Wait()
// 关键路径是 max(60, 55) = 60ms，服务层自身调度开销约 65 - 60 = 5ms`,
        language: 'go',
        effect: '优化 `coupon` 从 55 ms 降到 10 ms 时，总耗时仍受 `stock` 的 60 ms 约束，几乎不会下降。',
        explanation: [
          '在并行路径里，只有缩短关键路径（最慢子分支）才能真实降低外层延迟。',
        ],
      },
    ],
    commonErrors: [
      {
        title: '把外层减去全部并行子任务耗时',
        wrongCode: `// 日志：stock=60ms, coupon=55ms, service.Get=65ms
overhead := serviceMs - stockMs - couponMs`,
        language: 'go',
        errorOrResult: '算出 `-50ms` 的荒谬结果，误判监控打点出错。',
        why: '两个子调用同时运行，耗时区间互相重叠，不是首尾相接的串行耗时。',
        fixCode: `criticalPath := max(stockMs, couponMs)
overhead := serviceMs - criticalPath // 约 5ms`,
        fixNote: '先确认调用顺序再选公式；串行取差，并行取最长分支（或用 Trace span 时间轴）。',
      },
      {
        title: '数据层忽略请求 ctx 改传 context.Background()',
        wrongCode: `func showOrder(c *gin.Context) {
    order, err := svc.Get(context.Background(), 42)
    _, _ = order, err
}`,
        language: 'go',
        errorOrResult: '客户端超时断开后慢 SQL 仍在数据库空跑，高峰期堆积大量 goroutine。',
        why: '丢弃 `c.Request.Context()` 切断了取消与超时传播链路，下游无法感知上游已退出。',
        fixCode: `func showOrder(c *gin.Context) {
    order, err := svc.Get(c.Request.Context(), 42)
    _, _ = order, err
}`,
        fixNote: '同步查询链路默认透传 `c.Request.Context()`，只有需独立收尾的后台任务才换新上下文。',
      },
    ],
    checks: [
      {
        id: 'go-adv-18-1',
        kind: 'choice',
        prompt: '串行日志显示 `repo=82ms`、`service=90ms`、`handler=96ms`。把 `repo` 优化到 22ms（其余开销不变），用户感知的总耗时大约是多少？',
        options: ['约 16 ms', '约 36 ms', '约 96 ms', '约 208 ms'],
        answer: '约 36 ms',
        explain: '其余两层自身净开销为 8 ms + 6 ms = 14 ms，加上新 `repo` 的 22 ms，总计约 36 ms。',
      },
      {
        id: 'go-adv-18-2',
        kind: 'predict',
        prompt: '线上 goroutine 暴涨且 `pprof` 显示上千个协程都卡在 `chan send` 上，应该从哪两个方向排查？',
        answer: '一是接收方已提前退出导致无人消费，二是消费速度远低于生产速度把缓冲打满（同时检查是否缺少 `ctx.Done()` 退出分支）。',
        explain: '`pprof` 聚出的阻塞栈直接指出卡点，再结合上下文取消与队列消费速率即可定位根因。',
      },
    ],
    practices: [
      {
        level: '读码预测',
        prompt: '某接口并行调用用户服务（40 ms）、库存服务（110 ms）与风控服务（45 ms），总耗时 118 ms。只把风控降到 5 ms，总耗时大约变多少？',
        answer: '基本不变，仍在 118 ms 左右。因为关键路径由 110 ms 的库存服务决定。',
        verifyCriteria: ['能指出并行调用中的关键路径是库存服务', '说明应先优化最慢分支'],
      },
      {
        level: '动手编写',
        prompt: '写一段仅监听本机回环地址 `127.0.0.1:6060` 的 `pprof` 启动代码，避免将其暴露在业务公网端口 `:8080` 上。',
        starterCode: `// 在独立 goroutine 启动仅供内网排查的 pprof HTTP 服务`,
        language: 'go',
        solutionCode: `import _ "net/http/pprof"

func startAdminPprof() {
    srv := &http.Server{
        Addr:              "127.0.0.1:6060",
        Handler:           http.DefaultServeMux,
        ReadHeaderTimeout: 5 * time.Second,
    }
    go func() {
        if err := srv.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
            slog.Error("pprof server failed", "err", err)
        }
    }()
}`,
        answer: '通过 `import _ "net/http/pprof"` 注册到默认 Mux，并单独用监听 `127.0.0.1:6060` 的 `http.Server` 托管，业务 Gin 引擎使用独立的 `gin.New()`。',
        verifyCriteria: ['监听地址限定在 `127.0.0.1`', '未挂载到公网 `:8080` 业务引擎'],
      },
    ],
    verifyCommand: 'go test -race -run TestLatencyTrace ./...',
  },
};

import type { LearningCourse } from './types';

export const GO_PROGRESS_STORAGE_KEY = 'ol:learn:go:v1';
export const GO_MAIN_VIDEO_URL = 'https://www.bilibili.com/video/BV1gf4y1r79E/';
export const GO_GIN_VIDEO_URL = 'https://www.bilibili.com/video/BV1gJ411p7xC/';

export const goCourse: LearningCourse = {
  slug: 'go',
  languageLabel: 'Go',
  storageKey: GO_PROGRESS_STORAGE_KEY,
  pageTitle: 'Go 学习与自测 · 编程学习',
  pageDescription:
    '面向 Java 开发者的 Go 语言核心、标准库 net/http 与 Gin 项目阅读及同页自测题库，按专题自主推进，进度保存在本机。',
  overview: {
    kickerLabel: '课程与题库',
    title: 'Go 语言惯用法、net/http 与 Gin 阅读自测',
    deck: '先读切片、接口、错误返回和并发取消，再用标准库 net/http 与 Gin 分别读一遍订单查询。对照两种写法，找出路由匹配、参数转换和错误返回的位置。',
    background: 'Java 背景切入 · 语言核心 + net/http + Gin',
    studyNote: '按专题顺序自主推进，按需选看与自测',
    goal: '能够顺畅阅读常见 Go 后端服务（先读懂标准库 net/http，再读懂 Gin 路由与中间件链），并识别数据竞争、goroutine 泄漏和 typed-nil 接口陷阱。',
    answerFramework: ['先结论', '再机制', '给例子', '讲限制', '回应追问'],
    boundaries: [
      '先理解标准库 `net/http` 的 `Handler`、`ServeMux` 与请求上下文，再切入 Gin；Gin 本质上是建立在 `net/http` 之上的路由与中间件增强层。',
      '视频链接按具体知识点直达对应分 P，只作辅助速览；旧版 `GOPATH` 或早期工程配置请结合 Go Modules 与 `go.dev` / `pkg.go.dev` 官方文档理解。',
      '并发问题请结合 `-race` 竞争检测器与 `context.Context` 取消语义理解，不要套用 Java `synchronized` / 线程池思维硬译。',
      '本页题库为结合官方文档与公开题单整理改编和补充的自测要点，供口答自测核对，不代表任何特定公司的真题或频率统计。',
    ],
  },
  mainVideoLabel: 'Bilibili 课程 · Go 语言核心',
  mainVideoAriaPrefix: '打开 Bilibili Go 参考视频',
  backupVideoLabel: 'Bilibili 课程 · Web 与 Gin',
  resourcesHeading: '视频课程与官方文档',
  resourcesMeta: '按专题分 P 选看，语义以官方文档为准',
  resources: [
    {
      category: 'main-video',
      tag: '主选 · 变量 / defer / 切片 / 接口 / 通道',
      title: '刘丹冰 Aceld · Go 语言核心教程（Bilibili）',
      url: GO_MAIN_VIDEO_URL,
      note: '选看 P5 变量、P11 defer、P14 切片、P21 接口断言、P28 通道、P32 select；课程较早期的 `GOPATH` 等工程配置请以当前 Go Modules 为准。',
    },
    {
      category: 'backup-video',
      tag: '专题 · Web 本质 / 参数绑定 / 路由组 / 中间件',
      title: '七米老师 · Go Web 与 Gin 教程（Bilibili）',
      url: GO_GIN_VIDEO_URL,
      note: '选看 P2 Web 本质、P14 参数绑定、P17 路由和路由组、P18 中间件；建议先读懂标准库 `net/http` 再看 Gin。',
    },
    {
      category: 'official',
      title: 'A Tour of Go（官方交互教程）',
      url: 'https://go.dev/tour/',
      note: '快速建立语法、指针、切片、方法、接口与 goroutine/channel 的第一直觉。',
    },
    {
      category: 'official',
      title: 'Effective Go（惯用法指南）',
      url: 'https://go.dev/doc/effective_go',
      note: '理解 Go 命名、可见性、错误处理、接口与并发的官方惯用风格（较早成文，模块与泛型以新文档为准）。',
    },
    {
      category: 'official',
      title: 'Go 官方教程：使用 Gin 开发 Web 服务',
      url: 'https://go.dev/doc/tutorial/web-service-gin',
      note: '官方最小 RESTful Gin 路由与 JSON 绑定示例，便于与标准库 `net/http` 对照。',
    },
    {
      category: 'official',
      title: 'Go 官方教程索引',
      url: 'https://go.dev/doc/tutorial/',
      note: '涵盖 Go Modules、RESTful API（含 Gin）、数据库访问与泛型入门。',
    },
    {
      category: 'official',
      title: '标准库 net/http 文档',
      url: 'https://pkg.go.dev/net/http',
      note: '核对 `Handler`、`HandlerFunc`、`ServeMux`（含 Go 1.22+ 路由模式与 `PathValue`）、`Server` 超时与 `Client` 连接复用行为。',
    },
    {
      category: 'official',
      title: '标准库 context 文档',
      url: 'https://pkg.go.dev/context',
      note: '掌握请求取消、截止时间传播与 `WithValue` 的使用边界。',
    },
    {
      category: 'official',
      title: 'Gin 官方文档',
      url: 'https://gin-gonic.com/en/docs/',
      note: '核对路由分组、绑定校验、中间件链与 `gin.Context` 使用注意事项。',
    },
    {
      category: 'community',
      title: 'GitHub：acrowise/GolangGuide',
      url: 'https://github.com/acrowise/GolangGuide',
      note: '参考交集主题：切片、接口、通道（对应本地 Q5、Q9、Q10、Q19、Q20）。题面与答案已结合官方文档自行改编并补充，并非企业真题或频率统计。',
    },
    {
      category: 'community',
      title: '腾讯云开发者社区：Go 基础面试题整理',
      url: 'https://developer.cloud.tencent.com/article/1767995',
      note: '参考交集主题：slice、`make`、channel 等（对应本地 Q5、Q6、Q19）；旧资料仅取选题，具体行为以 Go 官方文档为准，并非企业真题或频率统计。',
    },
    {
      category: 'community',
      title: 'Go by Example（可运行示例索引）',
      url: 'https://gobyexample.com/',
      note: '用极短代码片段快速查阅切片、channel、`select`、HTTP 服务等惯用法。',
    },
  ],
  roadmapHeading: '专题阅读路线',
  roadmapMeta: '勾选完成状态自动保存在本机浏览器',
  modules: [
    {
      id: 'go-mod-1',
      title: '模块一 · 语言基础、内存语义与组合模型',
      focus: '理清包与导出规则、零值、值/指针接收者、切片底层数组、map 安全边界与隐式接口。',
      checkpoint: {
        title: '语言核心自检',
        criteria: [
          '不依赖框架写一个命令行文件统计工具，使用显式 `error` 返回与 `struct` 组织数据，并编写表驱动单元测试。',
          '能向 Java 开发者讲清 Go 切片扩容/共享底层数组、隐式接口、typed-nil 接口以及没有 `try/catch` 的错误处理哲学。',
        ],
      },
      topics: [
        {
          id: 'go-01',
          code: 'GO-01',
          title: '包结构、导出可见性与 Go Modules',
          summary: '理解 `go.mod`、`package`、`internal/` 目录以及“首字母大写即导出”的可见性规则。',
          proficiency: '必会',
          contexts: ['项目常见', '面试常问'],
          javaContrast: 'Java 通过访问修饰符控制可见性。Go 用标识符首字母的大小写控制导出，另由 Go 工具链限制哪些包可以导入 `internal/` 中的代码。',
          pitfall: '包之间不允许循环依赖；小写字段在 `encoding/json` 序列化时默认会被静默忽略。',
          tasks: ['打开一个 Go 仓库查看 `go.mod`、`cmd/` 与 `internal/` 划分', '识别结构体字段大写导出与 JSON tag 的关系'],
          questions: ['Q1', 'Q2'],
        },
        {
          id: 'go-02',
          code: 'GO-02',
          title: '零值、结构体与值/指针接收者',
          summary: '在函数里，`o := Order{ID: 42}` 声明变量并推导类型，`o = other` 给已有变量赋值。`&o` 取地址，`*p` 读取指针所指的值。未显式填入的结构体字段取各自的零值。',
          proficiency: '必会',
          contexts: ['面试常问', '项目常见'],
          javaContrast: 'Java 和 Go 都按值传参。Java 传对象时复制引用，Go 传结构体时复制整个结构体。传 `*Order` 时复制的是指针，双方仍指向同一份订单。',
          pitfall: '值接收者只拿到浅拷贝。重写 `o.Status` 不影响原结构体，但修改共享切片中的元素会被调用方看到。',
          codeExample: {
            language: 'go',
            caption: '短声明、零值与指针接收者（省略 package main 和 import "fmt"）',
            code: `type Order struct {
    ID     int
    Status string // 零值为 ""
}
func (o *Order) MarkPaid() { o.Status = "paid" } // 指针接收者可改原对象

func main() {
    o := Order{ID: 42} // := 在函数内声明变量并推导类型
    p := &o            // p 的类型是 *Order
    p.MarkPaid()
    fmt.Println(o.Status) // paid，改用值接收者则输出空行
}`,
          },
          videoLinks: [
            { label: '刘丹冰 P5 · 变量', url: 'https://www.bilibili.com/video/BV1gf4y1r79E/?p=5' },
          ],
          tasks: ['对比同一结构体上 `func (u User)` 与 `func (u *User)` 修改字段的行为', '检查常用标准库类型（如 `sync.Mutex`）的零值可用性'],
          questions: ['Q3', 'Q4'],
        },
        {
          id: 'go-03',
          code: 'GO-03',
          title: '切片（slice）结构、扩容与共享底层数组',
          summary: '掌握 slice 的三元头结构（指针、长度 `len`、容量 `cap`），理解子切片和 `append` 带来的别名副作用。',
          proficiency: '必会',
          contexts: ['面试常问', '项目常见', '深入追问'],
          javaContrast: '更像带视图窗口的动态数组指针，而非独立封装的 `ArrayList`；多个子切片可能指向同一块底层数组。',
          pitfall: '把子切片传给函数后做 `append` 或元素修改，在未触发扩容时会悄悄改写调用方的数据；大数组切片会阻止整块内存被 GC 回收。',
          codeExample: {
            language: 'go',
            caption: '切片共享底层数组风险（省略 package / func main）',
            code: `base := []int{1, 2, 3, 4}
sub := base[:2]          // len=2, cap=4，与 base 共享底层数组
sub = append(sub, 99)    // 未扩容，直接覆写 base[2]
// base 现在是 [1 2 99 4]。限制容量只能防止追加时覆盖后续元素。`,
          },
          videoLinks: [
            { label: '刘丹冰 P14 · 切片', url: 'https://www.bilibili.com/video/BV1gf4y1r79E/?p=14' },
          ],
          tasks: ['把 `sub` 改成 `base[:2:2]`，分别试验追加和改写 `sub[0]`。再用 `slices.Clone` 复制后对照结果', '理解 `nil` slice 与空 slice 在 JSON 序列化时的差异（`null` vs `[]`）'],
          questions: ['Q5', 'Q6', 'Q35'],
        },
        {
          id: 'go-04',
          code: 'GO-04',
          title: 'map、字符串/rune 与逗号 ok 惯用法',
          summary: '掌握 `for ... range`、`v, ok := m[k]`、写入 `nil` map panic、map 非并发安全以及 UTF-8 `string`/`byte`/`rune` 区分。',
          proficiency: '必会',
          contexts: ['面试常问', '项目常见'],
          javaContrast: '和 Java 的 `HashMap` 一样，Go 的普通 map 不保证遍历顺序。`orders[99]` 会在键缺失时给出值类型的零值，用第二个返回值 `ok` 区分键是否存在。',
          pitfall: '读取 `nil` map 会得到零值，直接写入会 panic。用 `make` 或字面量初始化。无同步的并发读写属于数据竞争，即使某次运行没有报错也不安全。',
          codeExample: {
            language: 'go',
            caption: '逗号 ok 查 map 与 range 遍历（省略 package / func main）',
            code: `orders := map[int]string{42: "paid"}
status, ok := orders[99]  // 缺失键不抛异常：status="", ok=false
for id, st := range orders {
    fmt.Println(id, st)   // 输出：42 paid（遍历顺序没有保证）
}
fmt.Printf("status=%q, ok=%t\\n", status, ok) // status="", ok=false`,
          },
          tasks: ['用 `for _, r := range s` 区分字节长度 `len(s)` 与字符数 `utf8.RuneCountInString(s)`', '检查代码里对共享 map 是否加了 `sync.RWMutex` 或 `sync.Map`'],
          questions: ['Q7', 'Q8'],
        },
        {
          id: 'go-05',
          code: 'GO-05',
          title: '结构体嵌入与隐式接口',
          summary: '理解 Go 用组合/嵌入代替类继承，接口由方法集合隐式满足，并掌握接口值 `(type, value)` 的内部模型。',
          proficiency: '必会',
          contexts: ['面试常问', '项目常见', '深入追问'],
          javaContrast: 'Java 类必须显式 `implements`；Go 在调用方定义小接口，任何实现了对应方法的类型自动满足该接口。',
          pitfall: '函数返回具体指针 `(*MyErr)(nil)` 赋值给 `error` 接口后，`err != nil` 为真（typed-nil 接口陷阱）。',
          codeExample: {
            language: 'go',
            caption: 'typed-nil 接口陷阱（省略 MyError 类型与 Error() 实现）',
            code: `var p *MyError = nil
var err error = p
// err != nil 为 true！因为接口内部持有 (type=*MyError, value=nil)
// 函数无错误时应显式 return nil`,
          },
          videoLinks: [
            { label: '刘丹冰 P21 · 接口断言', url: 'https://www.bilibili.com/video/BV1gf4y1r79E/?p=21' },
          ],
          tasks: ['读懂业务代码里“在消费方定义小接口”的做法', '排查函数返回自定义错误指针时是否可能触发 typed-nil'],
          questions: ['Q9', 'Q10', 'Q36'],
        },
        {
          id: 'go-06',
          code: 'GO-06',
          title: '显式 `error` 处理与 `defer` / `panic` / `recover`',
          summary: '掌握 `if err != nil`、`fmt.Errorf("%w", err)` 包装、`errors.Is`/`errors.As` 判定，以及 `defer` LIFO 执行顺序和参数求值时机。',
          proficiency: '必会',
          contexts: ['面试常问', '项目常见', '深入追问'],
          javaContrast: '常规业务错误走返回值而非异常栈；`panic` 类似不可恢复的系统级异常，不应替代正常的错误分支。',
          pitfall: '用 `==` 判断被包装过的错误会失败（应使用 `errors.Is`）；在循环体内直接 `defer f.Close()` 会延迟到整个外层函数返回才释放资源。',
          codeExample: {
            language: 'go',
            caption: '检查错误链与 defer 的执行顺序（省略 package main 和 errors、fmt 导入）',
            code: `var ErrNotFound = errors.New("order not found")

func loadOrder(id int) (string, error) {
    defer fmt.Println("done:", id)         // 函数返回前执行
    if id != 42 {
        return "", fmt.Errorf("id=%d: %w", id, ErrNotFound)
    }
    return "paid", nil
}
func main() {
    status, err := loadOrder(99) // 先打印 done: 99
    if errors.Is(err, ErrNotFound) {
        fmt.Println("not found")
        return
    }
    if err != nil {
        fmt.Println(err)
        return
    }
    fmt.Println(status)
}`,
          },
          videoLinks: [
            { label: '刘丹冰 P11 · defer', url: 'https://www.bilibili.com/video/BV1gf4y1r79E/?p=11' },
          ],
          tasks: ['追踪一条业务链路中错误如何用 `%w` 包装并在顶层转换为 HTTP 响应', '验证 `defer` 参数是在注册时求值而非执行时求值'],
          questions: ['Q11', 'Q12', 'Q13', 'Q14'],
        },
        {
          id: 'go-07',
          code: 'GO-07',
          title: '泛型基础与表驱动测试',
          summary: '认识 Go 类型参数与约束（`any`、`comparable`），熟悉 `testing` 包的表驱动测试、`t.Run` 和 `-race` 检测。',
          proficiency: '熟悉',
          contexts: ['项目常见'],
          javaContrast: 'Go 测试文件 `*_test.go` 与源码同包放置，常用表驱动测试代替大量重复 `@Test` 方法或参数化注解。',
          pitfall: '只跑 `go test ./...` 不加 `-race`，容易漏掉并发代码中的数据竞争。',
          tasks: ['读懂一个使用 `tests := []struct{...}` 的表驱动测试', '了解泛型仅用于减少真正重复的类型抽象，避免过度泛型化'],
          questions: ['Q15', 'Q16'],
        },
      ],
    },
    {
      id: 'go-mod-2',
      title: '模块二 · 并发模型与 `context.Context`',
      focus: '理解 goroutine、channel、`select`、`sync` 原语和 `context` 取消传播，识别泄漏与数据竞争风险。',
      checkpoint: {
        title: '并发与取消自检',
        criteria: [
          '能用 `sync.WaitGroup` 或 `channel` 控制子 goroutine 生命周期，确保不提前退出也不永久阻塞。',
          '能说明“通过通信共享内存”与 `Mutex` 的适用边界，并画出 HTTP 请求超时通过 `context` 传向下游的路径。',
        ],
      },
      topics: [
        {
          id: 'go-08',
          code: 'GO-08',
          title: 'goroutine 生命周期与并发开销',
          summary: '理解 goroutine 是由 Go 运行时调度的轻量协程，掌握它与操作系统线程的区别以及泄漏风险。',
          proficiency: '必会',
          contexts: ['面试常问', '项目常见', '深入追问'],
          javaContrast: '类似 Java 21+ 虚拟线程（Virtual Thread）的轻量并发直觉，但 Go 运行时从语言诞生起就内建 M:N 调度器。',
          pitfall: '随意 `go func(){...}()` 却没有取消信号或等待机制，请求结束后 goroutine 仍阻塞在 channel 或 I/O 上造成内存泄漏。',
          tasks: ['画出一个请求派生并发子任务后的正常返回与超时退出路径', '检查 goroutine 内部是否需要 `recover` 防止未捕获 panic 拖垮整个进程'],
          questions: ['Q17', 'Q18'],
        },
        {
          id: 'go-09',
          code: 'GO-09',
          title: 'channel、`select` 与关闭约定',
          summary: '区分无缓冲与有缓冲 channel 的同步/解耦语义，掌握 `select` 多路复用与“由发送方关闭 channel”的原则。',
          proficiency: '必会',
          contexts: ['面试常问', '项目常见', '深入追问'],
          javaContrast: '无缓冲 channel 像同步交接的 `SynchronousQueue`；有缓冲 channel 像定长 `BlockingQueue`。',
          pitfall: '重复关闭 channel 或向已关闭 channel 发送会 panic；向 `nil` channel 发送或接收会永久阻塞。',
          codeExample: {
            language: 'go',
            caption: 'channel 与 select 等待结果或取消（省略 ctx 初始化）',
            code: `ch := make(chan string, 1) // 有缓冲 1：发送方退出前不会阻塞泄漏
go func() { ch <- "order-42:paid" }()

select {
case res := <-ch:
    fmt.Println(res)        // 正常收到：order-42:paid
case <-ctx.Done():
    fmt.Println(ctx.Err())  // 超时/取消分支
}`,
          },
          videoLinks: [
            { label: '刘丹冰 P28 · 通道', url: 'https://www.bilibili.com/video/BV1gf4y1r79E/?p=28' },
            { label: '刘丹冰 P32 · select', url: 'https://www.bilibili.com/video/BV1gf4y1r79E/?p=32' },
          ],
          tasks: ['用 `select` 组合结果通道与 `ctx.Done()`', '依次读出已关闭 channel 的缓冲值，观察何时出现 `ok == false`。再对照打开且没有发送者的空 channel'],
          questions: ['Q19', 'Q20'],
        },
        {
          id: 'go-10',
          code: 'GO-10',
          title: '`sync.Mutex`、`WaitGroup` 与 `Once`',
          summary: '熟悉共享内存保护原语、禁止拷贝包含锁的结构体，以及 `-race` 竞争检测器的基本用法。',
          proficiency: '熟悉',
          contexts: ['面试常问', '项目常见'],
          javaContrast: '可以对照 `ReentrantLock` 和 `CountDownLatch` 来读互斥和等待逻辑。Go 的 `Mutex` 不可重入，`Mutex` 和 `WaitGroup` 首次使用后都不能复制。跨函数共享它们时常传指针。',
          pitfall: '把 `wg.Add(1)` 写在 goroutine 内部导致 `wg.Wait()` 抢先返回；持锁期间执行慢 HTTP 调用拖死吞吐。',
          tasks: ['确认 `defer mu.Unlock()` 与 `wg.Add(1)` 的正确放置位置', '在测试里理解 `go test -race` 能抓到什么、不能抓到什么（如未覆盖的分支）'],
          questions: ['Q21', 'Q22'],
        },
        {
          id: 'go-11',
          code: 'GO-11',
          title: '`context.Context` 传播、超时与取消',
          summary: '读懂 Go 函数首个参数 `ctx context.Context` 的约定，掌握 `WithCancel`/`WithTimeout`、`defer cancel()` 与 `WithValue` 边界。',
          proficiency: '必会',
          contexts: ['面试常问', '项目常见', '深入追问'],
          javaContrast: 'Java 常通过 `ThreadLocal` 隐式透传请求上下文；Go 显式把 `ctx` 作为第一参数层层传递，避免跨 goroutine 丢失。',
          pitfall: '忘记调用 `defer cancel()` 导致定时器/子节点泄漏；把业务必选参数塞进 `WithValue` 破坏类型安全。',
          tasks: ['追踪一个 HTTP 请求的 `r.Context()` 如何传入 Service、DB 与下游 HTTP Client', '识别什么时候不该直接透传请求 `ctx`（例如需独立收尾的异步审计写入）'],
          questions: ['Q23', 'Q24'],
        },
      ],
    },
    {
      id: 'go-mod-3',
      title: '模块三 · 标准库 `net/http`（先学基础）',
      focus: '先彻底看懂 Go 标准库 HTTP 模型，理解它如何支撑几乎所有 Go Web 框架。',
      checkpoint: {
        title: 'net/http 基础自检',
        criteria: [
          '不借助第三方框架，用 `net/http` 编写带路由、日志中间件、JSON 解析、超时和优雅关停的小服务。',
          '能解释 `http.Client` 响应体未关闭的后果，以及生产环境为什么不应直接依赖无超时的默认 `http.Server`/`http.Client`。',
        ],
      },
      topics: [
        {
          id: 'go-12',
          code: 'GO-12',
          title: '`http.Handler`、`HandlerFunc` 与 `ServeMux`',
          summary: '理解一切 Go HTTP 服务的最小契约 `ServeHTTP(ResponseWriter, *Request)` 以及路由分发机制。',
          proficiency: '必会',
          contexts: ['项目常见', '面试常问'],
          javaContrast: '像阅读 Java `HttpServlet` 一样，先找请求入口，再看哪些字段由多个请求共享。`net/http` 可并发调用同一个处理器。',
          pitfall: '因为请求并发跑在不同 goroutine 中，挂载在 Handler 结构体上的可变状态必须保证并发安全。',
          codeExample: {
            language: 'go',
            caption: '标准库 net/http 路由（Go 1.22+ 路由模式与 PathValue；省略 package/import/ListenAndServe）',
            code: `mux := http.NewServeMux()
mux.HandleFunc("GET /orders/{id}", func(w http.ResponseWriter, r *http.Request) {
    id, err := strconv.Atoi(r.PathValue("id")) // Go 1.22+ 路径参数
    if err != nil {
        http.Error(w, "invalid id", http.StatusBadRequest)
        return
    }
    if id != 42 {
        http.Error(w, "not found", http.StatusNotFound)
        return
    }
    w.Header().Set("Content-Type", "application/json")
    _ = json.NewEncoder(w).Encode(map[string]any{"id": id, "status": "paid"})
})
// GET /orders/42 -> 200 {"id":42,"status":"paid"} | /orders/99 -> 404 | /orders/abc -> 400`,
          },
          videoLinks: [
            { label: '七米老师 P2 · Web 本质', url: 'https://www.bilibili.com/video/BV1gJ411p7xC/?p=2' },
          ],
          tasks: ['写出一个最小 `http.Handler` 并注册到自定义 `http.NewServeMux()`', '了解 Go 1.22+ `ServeMux` 支持方法与路径参数模式（需留意项目 `go.mod` 版本）'],
          questions: ['Q25', 'Q26'],
        },
        {
          id: 'go-13',
          code: 'GO-13',
          title: '中间件包装模式（`func(http.Handler) http.Handler`）',
          summary: '掌握通过高阶函数嵌套实现日志、鉴权、超时和 panic recovery 的洋葱模型。',
          proficiency: '必会',
          contexts: ['项目常见'],
          javaContrast: '对照 Java Servlet `Filter` 或 Spring `HandlerInterceptor`，但完全用纯函数组合实现，执行顺序直观可见。',
          pitfall: '鉴权失败写入 401 响应后忘记 `return`，导致继续调用 `next.ServeHTTP` 产生重复写入或越权执行。',
          codeExample: {
            language: 'go',
            caption: '标准库 net/http 中间件组合骨架（省略 package / import log, net/http, time）',
            code: `func logging(next http.Handler) http.Handler {
    return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
        start := time.Now()
        next.ServeHTTP(w, r)
        log.Printf("%s %s %s", r.Method, r.URL.Path, time.Since(start))
    })
}`,
          },
          tasks: ['手动串联两个中间件并画出请求进出顺序', '检查 `w.WriteHeader` 调用顺序（响应头必须在写状态码之前设置）'],
          questions: ['Q26'],
        },
        {
          id: 'go-14',
          code: 'GO-14',
          title: 'JSON 编解码、`http.Client` 连接复用与服务端超时',
          summary: '掌握 `json.NewDecoder`/`Marshal`、显式配置 `http.Server` 读写超时、`http.Client` 关闭 `resp.Body` 以及优雅关停（`Shutdown`）。',
          proficiency: '必会',
          contexts: ['面试常问', '项目常见', '深入追问'],
          javaContrast: '类似 Spring Boot 内嵌容器超时配置 + `RestTemplate`/连接池治理，但 Go 标准库默认值往往偏宽松（如默认客户端无超时）。',
          pitfall: '使用 `http.Get` 默认客户端可能无限期挂起；忘记 `defer resp.Body.Close()` 会阻止底层 TCP 连接放回连接池。',
          tasks: ['排查项目是否显式设置了 `ReadHeaderTimeout`、`ReadTimeout`、`WriteTimeout`、`IdleTimeout`', '追踪进程收到 `SIGTERM` 后如何调用 `srv.Shutdown(ctx)`'],
          questions: ['Q27', 'Q28'],
        },
      ],
    },
    {
      id: 'go-mod-4',
      title: '模块四 · Gin Web 框架与企业项目阅读',
      focus: '在 `net/http` 基础上快速看懂 Gin 的路由、上下文生命周期、参数绑定与典型分层项目。',
      checkpoint: {
        title: 'Gin 与项目阅读自检',
        criteria: [
          '能把一个 Gin 接口还原为对应的 `net/http` 处理过程，定位路由组、中间件、绑定校验、Service、Repo 与错误响应。',
          '能识别 `gin.Context` 跨 goroutine 误用与 `c.Abort()` 后忘记 `return` 的真实隐患。',
        ],
      },
      topics: [
        {
          id: 'go-15',
          code: 'GO-15',
          title: 'Gin 与 `net/http` 的关系及路由分组',
          summary: '理解 `*gin.Engine` 本身实现了 `http.Handler`，熟悉 `gin.Default()` vs `gin.New()` 以及 `Group` 路由分组挂载中间件。',
          proficiency: '必会',
          contexts: ['项目常见', '面试常问'],
          javaContrast: 'Gin 路由分组和中间件像轻量版的 `@RequestMapping` + `Interceptor`，没有 IOC 容器和动态代理，依赖常通过构造函数手动装配。',
          pitfall: '`c.Abort()` 会跳过剩余处理器，当前函数仍继续执行。拒绝请求后若要立即退出，还要写 `return`。',
          codeExample: {
            language: 'go',
            caption: '与 GO-12 等价的 Gin 路由（省略 package / import gin, net/http, strconv / r.Run）',
            code: `r := gin.Default()
r.GET("/orders/:id", func(c *gin.Context) {
    id, err := strconv.Atoi(c.Param("id"))
    if err != nil {
        c.JSON(http.StatusBadRequest, gin.H{"error": "invalid id"})
        return
    }
    if id != 42 {
        c.JSON(http.StatusNotFound, gin.H{"error": "not found"})
        return
    }
    c.JSON(http.StatusOK, gin.H{"id": id, "status": "paid"})
})
// GET /orders/42 -> 200 {"id":42,"status":"paid"} | /orders/99 -> 404 | /orders/abc -> 400`,
          },
          videoLinks: [
            { label: '七米老师 P17 · 路由与路由组', url: 'https://www.bilibili.com/video/BV1gJ411p7xC/?p=17' },
            { label: '七米老师 P18 · 中间件', url: 'https://www.bilibili.com/video/BV1gJ411p7xC/?p=18' },
          ],
          tasks: ['在项目中查找 `r.Group("/api/v1")` 并列出该组挂载的全部中间件', '对比 `gin.Default()` 默认附带的 Logger 与 Recovery 中间件'],
          questions: ['Q29', 'Q30'],
        },
        {
          id: 'go-16',
          code: 'GO-16',
          title: '`gin.Context` 复用生命周期与并发陷阱',
          summary: '理解 Gin 使用 `sync.Pool` 复用 `*gin.Context`，以及在后台 goroutine 中安全使用请求副本的方法。',
          proficiency: '必会',
          contexts: ['面试常问', '项目常见', '深入追问'],
          javaContrast: '和 Servlet 请求对象一样，`*gin.Context` 只在当前请求内有效。处理结束后它可能被复用，异步日志最好只传需要的字段。',
          pitfall: '在 handler 中直接 `go func() { use(c) }()` 会读写到已被复用的上下文，引发难以复现的数据串扰或 panic。',
          codeExample: {
            language: 'go',
            caption: '异步使用 gin.Context 需先 Copy（省略路由注册与日志实现）',
            code: `cCp := c.Copy() // 只读副本，可在请求返回后安全读取
go func() {
    log.Println("audit path:", cCp.Request.URL.Path)
}()`,
          },
          tasks: ['检查项目中有无异步 goroutine 捕获原始 `c *gin.Context`（正确做法是 `c.Copy()` 或提前提取纯数据）', '查看 `c.Next()` 前后代码如何构成洋葱调用链'],
          questions: ['Q31'],
        },
        {
          id: 'go-17',
          code: 'GO-17',
          title: '参数绑定、校验与统一错误响应',
          summary: '区分 `ShouldBind*` 与 `Bind*` 行为差异，读懂结构体 `binding` tag、领域错误到 HTTP 状态码的映射以及 Recovery 边界。',
          proficiency: '熟悉',
          contexts: ['项目常见'],
          javaContrast: '对应 Spring 的 `@RequestBody @Valid` 与 `@ControllerAdvice`，但在 Go 里通常由工具函数或统一响应中间件显式处理 `err`。',
          pitfall: '`BindJSON` 失败会自动写 400 并 abort，混用自定义响应逻辑容易写出重复状态码或响应体。',
          videoLinks: [
            { label: '七米老师 P14 · 参数绑定', url: 'https://www.bilibili.com/video/BV1gJ411p7xC/?p=14' },
          ],
          tasks: ['追踪一条写请求从 `ShouldBindJSON` 校验到 Service 返回错误再转为 JSON 的全路径', '检查是否屏蔽了内部 SQL/堆栈细节避免泄露给客户端'],
          questions: ['Q32'],
        },
        {
          id: 'go-18',
          code: 'GO-18',
          title: '企业 Go 项目结构地图与故障排查',
          summary: '梳理常见目录约定（`cmd/`、`internal/handler`、`service`、`repo`、`pkg/`）以及服务慢、goroutine 泄漏、连接池问题的排查思路。',
          proficiency: '熟悉',
          contexts: ['项目常见', '深入追问'],
          tasks: ['用 `main.go` 作为起点画出依赖注入装配关系（构造函数传参或 wire）', '了解 `pprof`、指标与结构化日志在定位 goroutine 暴涨/CPU 热点时的作用'],
          questions: ['Q33', 'Q34'],
        },
      ],
    },
  ],
  questionBankHeading: '自测与面试题库',
  questionBankMeta: '结合官方文档与公开题单整理改编，非企业真题或频率统计',
  questionSections: [
    {
      id: 'go-sec-a',
      code: 'A',
      title: '语言基础、容器与接口陷阱',
      description: '覆盖可见性、零值、值/指针接收者、切片、map、UTF-8 字符串、隐式接口与 typed-nil（Q1–Q10）。',
      questionIds: ['Q1', 'Q2', 'Q3', 'Q4', 'Q5', 'Q6', 'Q7', 'Q8', 'Q9', 'Q10'],
    },
    {
      id: 'go-sec-b',
      code: 'B',
      title: '错误处理、生命周期与工程测试',
      description: '覆盖 `error` 包装、`defer`/`panic`/`recover`、泛型基础与表驱动测试（Q11–Q16）。',
      questionIds: ['Q11', 'Q12', 'Q13', 'Q14', 'Q15', 'Q16'],
    },
    {
      id: 'go-sec-c',
      code: 'C',
      title: '并发原语与 Context',
      description: '覆盖 goroutine 泄漏、channel、`select`、`sync` 原语与 `context.Context` 传播（Q17–Q24）。',
      questionIds: ['Q17', 'Q18', 'Q19', 'Q20', 'Q21', 'Q22', 'Q23', 'Q24'],
    },
    {
      id: 'go-sec-d',
      code: 'D',
      title: '标准库 net/http 与 Gin 实战',
      description: '先考 `net/http` 基础契约、中间件与超时，再考 Gin 路由、`gin.Context` 与参数绑定（Q25–Q32）。',
      questionIds: ['Q25', 'Q26', 'Q27', 'Q28', 'Q29', 'Q30', 'Q31', 'Q32'],
    },
    {
      id: 'go-sec-e',
      code: 'E',
      title: '项目场景与代码阅读',
      description: '覆盖陌生项目地图、泄漏排查以及切片/typed-nil 典型代码片段诊断（Q33–Q36）。',
      questionIds: ['Q33', 'Q34', 'Q35', 'Q36'],
    },
  ],
  questions: [
    {
      id: 'Q1',
      proficiency: '必会',
      contexts: ['面试常问', '项目常见'],
      category: '基础语法',
      prompt: 'Go 中如何控制符号的可见性？`internal/` 目录有什么特殊作用？',
      answer: '包级名字、结构体字段和方法名以大写字母开头即可导出，小写名字限包内使用。Go 工具链只允许 `internal` 的父目录树内的包导入它。例如 `shop/internal/order` 可供 `shop/api` 使用。',
      followUp: '假设有 `shop/internal/order/store.go`，那么 `shop/cmd/server` 和同级目录 `otherapp/api` 这两个包谁能导入它、谁会编译报错？这和 Java 的 package-private 相比有什么不同？',
    },
    {
      id: 'Q2',
      proficiency: '熟悉',
      contexts: ['项目常见'],
      category: '工程基础',
      prompt: '结构体字段首字母小写，使用 `encoding/json` 序列化时会发生什么？',
      answer: '默认的 `encoding/json` 编码会忽略普通未导出字段。写了 `json` 标签也不会导出它。把 `id` 改成 `ID` 并标上 `json:"id"` 就能保留小写的 JSON 键名。',
      followUp: '如果把结构体字段写成首字母小写并加上 `json:"id"` 标签，分别执行 `json.Marshal` 和 `json.Unmarshal` 时会报错，还是悄悄忽略该字段？',
    },
    {
      id: 'Q3',
      proficiency: '必会',
      contexts: ['面试常问', '项目常见'],
      category: '基础语法',
      prompt: 'Go 的“零值”是什么？有哪些类型零值是 `nil`？',
      answer: '变量声明未显式初始化时会被赋予确定零值：数值为 `0`，布尔为 `false`，字符串为 `""`，结构体各字段取各自零值；指针、slice、map、channel、func、interface 的零值是 `nil`。',
      followUp: '刚声明 `var m map[string]int`、`var s []int` 和 `var p *int` 还没赋值时，直接读 `m["k"]`、对 `s` 做 `append`、或解引用 `*p`，分别会成功还是 panic？',
    },
    {
      id: 'Q4',
      proficiency: '必会',
      contexts: ['面试常问', '项目常见', '深入追问'],
      category: '方法与类型',
      prompt: '方法使用值接收者和指针接收者有什么区别？怎么选？',
      answer: '值接收者拿到浅拷贝，指针接收者可重写原结构体的字段。对非嵌入方法，`T` 的方法集只含接收者为 `T` 的方法，`*T` 还包含接收者为 `*T` 的方法。可寻址的 `o` 能简写 `o.MarkPaid()`，编译器会替你取地址，这并不会让 `T` 自动满足要求该指针方法的接口。',
      followUp: '如果只有 `func (o *Order) MarkPaid()`，为什么直接写 `o.MarkPaid()` 可以编译，但把值变量 `o` 传给要求 `MarkPaid()` 的接口却会失败？若换成调用 `map` 里的元素 `m["a"].MarkPaid()` 呢？',
    },
    {
      id: 'Q5',
      proficiency: '必会',
      contexts: ['面试常问', '项目常见', '深入追问'],
      category: '切片',
      prompt: 'Go 切片（slice）的底层结构是什么？`len` 和 `cap` 有何区别？',
      answer: 'slice 头包含指向底层数组的指针、当前长度 `len` 和最大可用容量 `cap`。`append` 在未超出 `cap` 时复用底层数组；超出后通常分配新数组并复制数据。',
      followUp: '把 slice 作为参数传给函数后，函数内 `append` 是否一定能被调用方看到？',
    },
    {
      id: 'Q6',
      proficiency: '熟悉',
      contexts: ['项目常见', '深入追问'],
      category: '切片',
      prompt: '`var s []int` 和 `s := []int{}` 有何区别？JSON 序列化结果有何不同？',
      answer: '前者是 `nil` slice，后者是非 `nil` 的空 slice。两者 `len` 都为 `0` 且都支持 `append`，但在 `encoding/json` 中，`nil` slice 序列化为 `null`，空 slice 序列化为 `[]`。',
      followUp: '用 `reflect.DeepEqual([]int(nil), []int{})` 比较结果是什么？如果前端强依赖接口返回 `[]` 而不是 `null`，在 Go handler 返回前漏掉了哪一步初始化？',
    },
    {
      id: 'Q7',
      proficiency: '必会',
      contexts: ['面试常问', '项目常见'],
      category: '容器',
      prompt: 'Go 的 `map` 在读取缺失键、写入 `nil` map 和并发读写时分别会怎样？',
      answer: '缺失键返回值类型的零值，用 `v, ok := m[k]` 判断键是否存在。写入 `nil` map 会 panic。无同步的并发读写会产生数据竞争，运行时检测到冲突可能直接终止进程。用锁保护共享 map，或让单个 goroutine 负责修改。',
      followUp: '从 `map[string]int` 里读到 `0` 时，怎么区分“键不存在”和“键存在但值刚好是 `0`”？如果尝试对 map 元素取地址 `&m["k"]`，为什么编译器不允许？',
    },
    {
      id: 'Q8',
      proficiency: '熟悉',
      contexts: ['项目常见'],
      category: '字符串',
      prompt: 'Go 中 `string`、`byte`、`rune` 有什么区别？为什么 `len("中文")` 不是 2？',
      answer: '`string` 是只读字节序列（通常存 UTF-8）；`byte` 是 `uint8` 别名，`rune` 是 `int32` 别名表示一个 Unicode 码点。`len(s)` 返回字节数而非字符数，按字符计数应使用 `utf8.RuneCountInString(s)` 或 `for _, r := range s`。',
      followUp: '对 `s := "Go语言"` 分别执行 `len(s)`、`s[2]` 和 `for i, r := range s`，前两行各自代表什么含义，`range` 里的索引 `i` 会每次加 1 吗？',
    },
    {
      id: 'Q9',
      proficiency: '必会',
      contexts: ['面试常问', '项目常见'],
      category: '接口',
      prompt: 'Go 的隐式接口与 Java 接口有什么核心差异？',
      answer: 'Go 不需要 `implements` 声明，只要类型实现了接口要求的全部方法就自动满足。惯用法是在消费方定义尽量小的接口（如 `io.Reader`），降低耦合。',
      followUp: '如果某个类型不小心把方法签名写差了一点（比如漏了个 `error`），编译期什么时候才会暴露问题？常见写法 `var _ io.Reader = (*MyReader)(nil)` 是用来防什么的？',
    },
    {
      id: 'Q10',
      proficiency: '必会',
      contexts: ['面试常问', '项目常见', '深入追问'],
      category: '接口',
      prompt: '为什么有时候接口变量打印出来是 `<nil>`，但 `err != nil` 却为 `true`？',
      answer: '接口值内部由 `(动态类型, 动态值)` 两部分组成。只有两者都为 `nil` 时接口才等于 `nil`。把一个值为 `nil` 的具体指针赋给 `error` 后，动态类型非空，所以 `err != nil` 为真（typed-nil 陷阱）。',
      followUp: '如果一个函数把 `var p *bytes.Buffer = nil` 转成 `io.Writer(p)` 返回，调用方判 `w == nil` 得到什么？不改动返回函数的情况下，怎么检查底层指针是否为空，又有什么代价？',
    },
    {
      id: 'Q11',
      proficiency: '必会',
      contexts: ['面试常问', '项目常见'],
      category: '错误处理',
      prompt: 'Go 为什么推荐显式返回 `error` 而不是用 `panic` 做日常错误处理？',
      answer: '显式返回值让调用路径在代码中清晰可见，便于逐层补充上下文或决定重试/降级。`panic` 用于不可恢复的程序错误（如启动配置严重非法），不应作为正常业务分支。',
      followUp: '对比 Java 的受检异常，在 Go 里调用 `os.Open` 后把返回的 `err` 直接用 `_` 忽略，编译器会报错吗？若把 `defer f.Close()` 写在了 `if err != nil` 前面会有什么风险？',
    },
    {
      id: 'Q12',
      proficiency: '必会',
      contexts: ['项目常见', '深入追问'],
      category: '错误处理',
      prompt: '`fmt.Errorf("...: %w", err)`、`errors.Is` 和 `errors.As` 分别解决什么问题？',
      answer: '`%w` 保留底层错误链以供程序判断；`errors.Is` 沿错误链匹配特定哨兵错误；`errors.As` 沿错误链提取具体错误类型。被包装后直接用 `==` 会匹配失败。',
      followUp: '如果中间层用的是 `fmt.Errorf("load order: %v", err)` 而不是 `%w`，外层再用 `errors.Is(topErr, sql.ErrNoRows)` 会返回什么？什么时候反而应该故意不用 `%w`？',
    },
    {
      id: 'Q13',
      proficiency: '必会',
      contexts: ['面试常问', '项目常见'],
      category: '生命周期',
      prompt: '`defer` 的执行顺序和参数求值时机是什么？在循环里用 `defer` 有什么风险？',
      answer: '同一函数内多个 `defer` 按 LIFO（后进先出）执行；参数在 `defer` 语句注册时立即求值。循环内 `defer` 会等到整个外层函数结束才执行，可能积累未关闭文件或数据库连接。',
      followUp: '`defer` 能修改命名返回值吗？',
    },
    {
      id: 'Q14',
      proficiency: '熟悉',
      contexts: ['面试常问'],
      category: '错误处理',
      prompt: '`recover()` 必须在什么条件下才能捕获 `panic`？',
      answer: '必须在同一个 goroutine 的 `defer` 函数中直接调用 `recover()`。它无法捕获其他 goroutine 中发生的 `panic`，也无法捕获并发写 map 等 runtime fatal error。',
      followUp: '在 HTTP handler 里挂了 `defer recover()`，但 handler 内部新开了一个 `go func() { panic("boom") }()`，这个 `recover` 能接住崩溃吗？如果不能，会导致整个进程怎样？',
    },
    {
      id: 'Q15',
      proficiency: '了解',
      contexts: ['项目常见'],
      category: '泛型',
      prompt: 'Go 泛型的 `any` 和 `comparable` 约束分别代表什么？',
      answer: '`any` 是 `interface{}` 的别名，不限制类型；`comparable` 表示支持 `==` 和 `!=` 比较，常用于 map 键或通用查找函数。',
      followUp: '把 `[]int` 或含有切片字段的结构体传给约束为 `T comparable` 的泛型函数时，编译器会放行吗？为什么？',
    },
    {
      id: 'Q16',
      proficiency: '熟悉',
      contexts: ['项目常见'],
      category: '测试',
      prompt: '什么是表驱动测试（table-driven test）？`go test -race` 的作用是什么？',
      answer: '用切片列出多组输入与期望输出，通过循环配合 `t.Run` 运行同一断言逻辑，减少重复测试代码。`-race` 启用运行时数据竞争检测器，但只能报告实际执行路径中触发的竞争。',
      followUp: '如果代码里确实存在偶发的 map 并发读写竞争，但某次跑 `go test -race` 全绿了，能说明线上一定没有竞态吗？为什么测试里经常要配合并发 goroutine 才能暴露它？',
    },
    {
      id: 'Q17',
      proficiency: '必会',
      contexts: ['面试常问', '项目常见'],
      category: '并发',
      prompt: 'goroutine 和操作系统线程有哪些核心区别？',
      answer: 'goroutine 由 Go 运行时（M:N 调度器）管理，初始栈小且可动态扩缩，创建与切换开销远低于 OS 线程。因此一个服务可以轻松启动成千上万个 goroutine。',
      followUp: '如果在 goroutine 里执行一个纯计算死循环，现代 Go 的抢占式调度下同进程其他 goroutine 还能运行吗？如果改成阻塞的系统调用，调度器又是怎么应对的？',
    },
    {
      id: 'Q18',
      proficiency: '必会',
      contexts: ['面试常问', '项目常见', '深入追问'],
      category: '并发',
      prompt: '什么是 goroutine 泄漏？最常见的原因有哪些？',
      answer: 'goroutine 既未退出也无法被外部推进，长期占用栈和引用对象。常见原因包括：向无人接收的无缓冲 channel 发送、从永不关闭/无人发送的 channel 接收、阻塞在无超时的网络 I/O、或未监听 `ctx.Done()`。',
      followUp: '函数里用 `make(chan int)` 发起异步查询，外层用 `select` 监听 `ctx.Done()` 超时返回了，后台那个 goroutine 会卡在哪一行？只改成缓冲大小为 `1` 的 channel 能否覆盖所有超时场景？',
    },
    {
      id: 'Q19',
      proficiency: '必会',
      contexts: ['面试常问', '项目常见'],
      category: '并发',
      prompt: '无缓冲 channel 和有缓冲 channel 有什么区别？',
      answer: '无缓冲 channel 要求发送和接收方同时就绪才能交接，起到强同步作用；有缓冲 channel 在缓冲区未满/未空时允许异步暂存，用于解耦和有限背压。',
      followUp: '在同一个 goroutine 里依次写 `ch := make(chan int); ch <- 1; <-ch`，运行会发生什么？把第一行改成 `make(chan int, 1)` 后结果又怎样？',
    },
    {
      id: 'Q20',
      proficiency: '熟悉',
      contexts: ['面试常问', '深入追问'],
      category: '并发',
      prompt: '向已关闭、未关闭或 `nil` 的 channel 执行发送/接收/关闭分别会怎样？',
      answer: '打开的 channel 在发送与接收能配对，或缓冲区有相应空间和数据时可以传值，否则操作阻塞。发送方确认不会再写后可关闭一次。关闭后，先读完已缓冲的值，再读得到零值和 `ok == false`。向已关闭的 channel 发送、重复关闭或关闭值为 `nil` 的 channel 都会 panic。对值为 `nil` 的 channel 单独收发会一直阻塞，在 `select` 中对应的分支不会就绪。',
      followUp: '如果一个 `select` 循环同时监听两个已经 `close` 的 channel，或监听一个被置为 `nil` 的 channel，分别会发生什么？为什么通常由发送方而不是接收方负责关闭 channel？',
    },
    {
      id: 'Q21',
      proficiency: '熟悉',
      contexts: ['面试常问', '项目常见'],
      category: '并发',
      prompt: '什么时候优先用 `sync.Mutex`，什么时候优先用 `channel`？',
      answer: '保护内部共享状态/缓存计数器等简单临界区通常用 `sync.Mutex`/`RWMutex` 更直观；涉及任务分发、所有权转移、结果收集或取消信号协调时更适合用 `channel`。',
      followUp: '用 `sync.Mutex` 保护简单 map 读写时，为什么常配合 `defer mu.Unlock()`？在持锁期间如果误做了重复加锁或慢网络请求，分别会导致什么后果？',
    },
    {
      id: 'Q22',
      proficiency: '熟悉',
      contexts: ['项目常见'],
      category: '并发',
      prompt: '使用 `sync.WaitGroup` 时最常见的错误是什么？',
      answer: '把 `wg.Add(1)` 放进新启动的 goroutine 内部，导致主协程先执行到 `wg.Wait()` 时计数器仍为 0 而提前返回；以及把 `WaitGroup` 按值传入函数导致操作了副本。',
      followUp: '如果把 `wg` 按值传给 `worker(wg sync.WaitGroup)`，在 `worker` 里调用 `wg.Done()` 后，主 goroutine 的 `wg.Wait()` 会发生什么？如果 `Done` 调用次数超过了 `Add` 呢？',
    },
    {
      id: 'Q23',
      proficiency: '必会',
      contexts: ['面试常问', '项目常见', '深入追问'],
      category: 'Context',
      prompt: '`context.Context` 传递什么信息？为什么 `WithTimeout` 后常写 `defer cancel()`？',
      answer: '它把取消信号、截止时间和请求级信息传给下游。创建者要在工作结束时调用 `cancel`，释放相关计时器和父上下文的引用。函数级任务常用 `defer cancel()` 覆盖提前返回，循环中每次操作结束就应及时释放。取消是信号，接收者还要主动响应。',
      followUp: '如果父 `ctx` 只剩 200ms 过期，子函数再调用 `context.WithTimeout(ctx, 5*time.Second)`，实际截止时间按哪个算？为什么下游函数里写了一段长循环却不检查 `ctx.Err()`，超时依然不会打断它？',
    },
    {
      id: 'Q24',
      proficiency: '了解',
      contexts: ['项目常见'],
      category: 'Context',
      prompt: '`context.WithValue` 适合用来传递什么数据，不适合传递什么？',
      answer: '仅适合传递跨层的请求作用域元数据（如 trace ID、请求 ID）。不适合传递业务函数必需的参数或可选配置，否则会破坏函数签名可读性与编译期类型安全。',
      followUp: '如果两个包都写了 `context.WithValue(ctx, "userID", ...)`，用普通字符串作 key 会出什么问题？惯用写法为什么是定义未导出的自定义结构体类型作 key？',
    },
    {
      id: 'Q25',
      proficiency: '必会',
      contexts: ['项目常见', '面试常问'],
      category: 'net/http',
      prompt: '标准库 `net/http` 中的 `http.Handler` 和 `http.HandlerFunc` 是什么关系？',
      answer: '`http.Handler` 是只有一个方法 `ServeHTTP(http.ResponseWriter, *http.Request)` 的接口；`http.HandlerFunc` 是同签名的函数类型，并为自己实现了 `ServeHTTP`，让普通函数可以直接当作 `Handler` 使用。',
      followUp: '把普通函数 `func ping(w http.ResponseWriter, r *http.Request)` 直接传给 `mux.Handle("/ping", ping)` 会编译通过吗？要加什么类型转换才能满足 `http.Handler` 接口？',
    },
    {
      id: 'Q26',
      proficiency: '必会',
      contexts: ['项目常见'],
      category: 'net/http',
      prompt: '在 `net/http` 中如何实现中间件？为什么每个请求的处理代码要注意并发安全？',
      answer: '中间件接收一个 `http.Handler` 并返回新处理器，在 `next.ServeHTTP(w, r)` 前后加逻辑。标准库可以同时处理多个连接，HTTP/2 还支持同一连接的多个并发流。同一个 handler 可能被并发调用，应保护共享状态。',
      followUp: '在一个记录请求数的 `net/http` 中间件里，直接写普通变量 `count++` 并发压测时会出什么问题？如果先调了 `next.ServeHTTP` 再写 `w.WriteHeader(401)` 又会怎样？',
    },
    {
      id: 'Q27',
      proficiency: '必会',
      contexts: ['面试常问', '项目常见', '深入追问'],
      category: 'net/http',
      prompt: '用 `http.Client` 发请求，如何处理 `resp.Body` 和超时，才能兼顾连接复用与资源占用？',
      answer: '请求成功取得响应后要关闭 `resp.Body`。对体积可控的响应，读到 EOF 再关闭有利于复用 HTTP/1.x 连接。不要为复用而无限读取大响应。默认客户端没有整体请求超时，可设置 `Client.Timeout`，或给请求上下文加截止时间。',
      followUp: '如果 `client.Do(req)` 返回了非 `nil` 的 `err` 但 `resp` 恰好不是 `nil`，该如何处理关闭？如果服务端返回了 500MB 的响应体，无上限地 `io.Copy(io.Discard, resp.Body)` 再关闭会带来什么风险？',
    },
    {
      id: 'Q28',
      proficiency: '熟悉',
      contexts: ['项目常见'],
      category: 'net/http',
      prompt: '如何让 `net/http` 服务支持优雅关停（graceful shutdown）？',
      answer: '监听 `SIGINT`/`SIGTERM` 信号，调用 `server.Shutdown(ctx)`（带上超时上下文）。它会停止接收新连接并等待活跃请求完成，配合 `ReadHeaderTimeout` 等超时避免慢连接卡死。',
      followUp: '收到 `SIGTERM` 时若正有一个耗时 10 秒的请求，而传给 `server.Shutdown(ctx)` 的超时只有 3 秒，超时后 `Shutdown` 会强杀那个请求对应的 goroutine 吗，还是怎样返回？',
    },
    {
      id: 'Q29',
      proficiency: '必会',
      contexts: ['面试常问', '项目常见'],
      category: 'Gin',
      prompt: 'Gin 和标准库 `net/http` 是替代关系还是叠加关系？',
      answer: '叠加关系。`*gin.Engine` 实现了 `http.Handler`，底层仍由 `net/http.Server` 监听与调度请求；Gin 主要补足了参数化路由树、路由组、中间件链、参数绑定校验和响应辅助方法。',
      followUp: '既然 `*gin.Engine` 实现了 `http.Handler`，可以直接把它挂到自定义 `&http.Server{Handler: engine}` 上吗？这样做相比直接调用 `engine.Run(":8080")` 多了哪些控制能力？',
    },
    {
      id: 'Q30',
      proficiency: '必会',
      contexts: ['项目常见', '深入追问'],
      category: 'Gin',
      prompt: 'Gin 中间件里的 `c.Next()` 和 `c.Abort()` 各有什么作用？常见误区是什么？',
      answer: '`c.Next()` 先执行后面的处理器，再回到当前中间件继续执行，适合统计耗时。`c.Abort()` 跳过尚未执行的处理器，当前函数会继续。拒绝请求时常写 `c.AbortWithStatus(401)` 后接 `return`，只写 `return` 也不能保证后续处理器被跳过。',
      followUp: '鉴权中间件里写了 `c.AbortWithStatus(401)` 却忘了写 `return`，后面紧跟的一行查库代码还会执行吗？后面的第二个中间件和最终路由 handler 呢？',
    },
    {
      id: 'Q31',
      proficiency: '必会',
      contexts: ['面试常问', '项目常见', '深入追问'],
      category: 'Gin',
      prompt: '为什么不能在 Gin handler 里直接把原始 `c *gin.Context` 传给异步 goroutine？',
      answer: 'Gin 为了减少分配，通过 `sync.Pool` 在请求结束时回收并复用 `*gin.Context`。异步 goroutine 后续读取 `c` 可能会读到其他请求的数据或触发竞态。应提前提取所需值，或传递 `c.Copy()` 得到的只读副本。',
      followUp: '就算传了 `cCopy := c.Copy()` 给后台 goroutine，在异步逻辑里再向 `cCopy.Writer` 写响应数据，或依赖已随请求结束而取消的 `cCopy.Request.Context()`，各会发生什么问题？',
    },
    {
      id: 'Q32',
      proficiency: '熟悉',
      contexts: ['项目常见'],
      category: 'Gin',
      prompt: 'Gin 中 `ShouldBindJSON` 和 `BindJSON` 有什么区别？',
      answer: '`ShouldBindJSON` 失败只返回 `error`，由业务代码决定状态码和响应格式；`BindJSON` 失败会自动写入 400 状态码并调用 `Abort`，项目里更常统一使用 `ShouldBind*` 以保持错误输出格式一致。',
      followUp: '同一个 handler 里先后两次调用 `ShouldBindJSON` 读取请求体，第二次通常为什么读到 `EOF`？若 `BindJSON` 已失败并写了响应头，后面再补一句 `c.JSON(422, ...)` 会怎样？',
    },
    {
      id: 'Q33',
      proficiency: '必会',
      contexts: ['项目常见'],
      category: '代码阅读',
      prompt: '阅读一个陌生的 Go Web 项目时，怎样快速理清调用链？',
      answer: '先看 `go.mod` 确认 Go 版本和主要依赖，再找 `cmd/*/main.go` 看配置加载、依赖装配与服务启动/关停；定位路由注册与中间件列表，顺着一个 handler 追到 service、repo 和错误处理，检查 `ctx` 传递和外部客户端超时。',
      followUp: '顺着一个 Gin 或 `net/http` 路由往里读时，如果发现 handler 把 `context.Background()` 而不是请求上下文传给了数据库查询，客户端提前断开连接后会有什么后果？',
    },
    {
      id: 'Q34',
      proficiency: '熟悉',
      contexts: ['项目常见', '深入追问'],
      category: '场景分析',
      prompt: '线上 Go 服务内存持续上涨且 goroutine 数量暴增，排查思路是什么？',
      answer: '结合指标与 `pprof`（goroutine/heap profile）查看堆积的调用栈，重点排查：下游 HTTP/DB 缺少超时、channel 读写未成对、缺少 `ctx.Done()` 退出分支、`http.Body` 未关闭，以及定时任务/后台协程无界启动。',
      followUp: '用 `pprof` 抓到上千个 goroutine 都停在 `chan send` 上时，怎么顺着调用栈继续区分是“接收方提前退出”还是“缓冲满了但消费太慢”？若把 `pprof` 端口直接暴露在公网又有什么风险？',
    },
    {
      id: 'Q35',
      proficiency: '必会',
      contexts: ['面试常问', '项目常见', '深入追问'],
      category: '代码阅读',
      prompt: '判断下面代码的输出并解释原因。\n\n```go\na := []int{1, 2, 3, 4}\nb := a[:2]\nb = append(b, 99)\nfmt.Println(a, b)\n```',
      answer: '输出 `[1 2 99 4] [1 2 99]`。`b` 的容量仍为 4，追加复用了原数组，写进 `a[2]`。如果先写 `b := a[:2:2]`，追加会另分配数组，但追加前修改 `b[0]` 仍会影响 `a`。要让这两个整数从一开始就互不影响，可用 `slices.Clone(a[:2])`。',
      followUp: '若把第三行改成 `b = append(b, 99, 100, 101)`（超出原 `cap`），再执行 `b[0] = 777`，`a[0]` 会跟着变吗？如果 `b[0] = 777` 写在追加之前呢？',
    },
    {
      id: 'Q36',
      proficiency: '必会',
      contexts: ['面试常问', '项目常见', '深入追问'],
      category: '代码阅读',
      prompt: '判断下面代码的输出并说明修复方法。\n\n```go\ntype MyErr struct{}\nfunc (MyErr) Error() string { return "boom" }\nfunc run() error {\n    var e *MyErr = nil\n    return e\n}\nfunc main() { fmt.Println(run() == nil) }\n```',
      answer: '输出 `false`。`run()` 返回的 `error` 接口内部持有动态类型 `*MyErr` 和动态值 `nil`，并非真正的零值接口。修复方式是在没有错误时直接 `return nil`。',
      followUp: '如果把 `run()` 的返回签名改成 `*MyErr`（具体指针类型而非 `error` 接口），`main` 里执行 `run() == nil` 会打印 `true` 还是 `false`？为什么两种签名结果相反？',
    },
  ],
  sidebarVideoLinks: [
    { label: '刘丹冰：Go 核心教程 ↗', url: GO_MAIN_VIDEO_URL },
    { label: '七米老师：Go Web 与 Gin ↗', url: GO_GIN_VIDEO_URL },
    { label: 'Go 官方 Gin 教程 ↗', url: 'https://go.dev/doc/tutorial/web-service-gin' },
    { label: 'net/http 官方文档 ↗', url: 'https://pkg.go.dev/net/http' },
  ],
  sidebarVideoNote: '按“语言核心 → net/http → Gin”顺序阅读，旧版工程配置请以当前 Go Modules 与 `-race` 实测为准。',
};

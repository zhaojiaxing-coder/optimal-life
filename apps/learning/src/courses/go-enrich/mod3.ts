import type { TopicEnrichment } from '../enrich';
import type { ModuleProjectLab } from '../types';

export const goMod3Lab: ModuleProjectLab = {
  title: '模块三小项目 · 订单 HTTP 服务、中间件与优雅停机',
  scenario: '在独立目录 `order-http-lab` 初始化 `go mod init order-http-lab`（确认 `go.mod` 中 `go 1.22` 或更高），编写 `main.go` 与 `main_test.go`，用标准库实现带路由参数、鉴权与日志中间件、超时配置及优雅停机的订单查询服务。',
  steps: [
    '注册 `GET /orders/latest` 与 `GET /orders/{id}` 到自定义 `http.NewServeMux()`；订单数据放进带 `sync.RWMutex` 的结构体，避免并发读写 map 触发竞争。',
    '编写 `logging(auth(mux))` 洋葱模型中间件：用自定义 `statusRecorder` 拦截 `WriteHeader` 记录真实状态码；鉴权失败写 401 后立即 `return`，禁止继续调用 `next.ServeHTTP`。',
    '显式创建 `&http.Server{}`，配置 `ReadHeaderTimeout`（2s）、`ReadTimeout`（5s）、`WriteTimeout`（10s）、`IdleTimeout`（60s），并用 `signal.NotifyContext` 监听 `SIGINT`/`SIGTERM`，收到信号后调用带超时的 `srv.Shutdown(ctx)`，忽略 `http.ErrServerClosed`。',
    '编写 `main_test.go`，用 `httptest.NewRequest` + `httptest.NewRecorder` 覆盖无令牌 401、合法 `/orders/42` 200、不存在 `/orders/99` 404、非法 `/orders/abc` 400 与 `POST /orders/42` 405，再写一个带 `Timeout` 且检查状态码、排空并关闭 `resp.Body` 的客户端函数。',
  ],
  verify: '先运行 `go test -race ./...` 确认零竞态；再启动服务执行 `curl -i http://127.0.0.1:8080/orders/42`（预期 401）与附带 `Authorization: Bearer token-42` 的请求（预期 200 JSON），分别测试 `/99`（404）、`/abc`（400）与 `-X POST /orders/42`（405）；最后发送 `SIGTERM`，确认日志打印退出信息且无报错。',
};

export const goMod3Enrich: Readonly<Record<string, TopicEnrichment>> = {
  'go-12': {
    goal: '掌握 Go 1.22+ `ServeMux` 方法与路径参数路由规则，并能保证 `http.Handler` 的并发安全。',
    deepExplanation: [
      'Go 1.22 起，标准库 `http.ServeMux` 支持 `"GET /orders/{id}"` 这类含方法与通配符的模式，并可用 `r.PathValue("id")` 读取路径片段。匹配遵循“更具体优先”：静态路径 `GET /orders/latest` 会压过 `GET /orders/{id}`；若两条模式存在歧义冲突，注册时直接 panic。另外该行为受 `go.mod` 中 `go` 指令版本控制，旧项目若仍为 `go 1.21` 需留意升级或 `httpmuxgo121` 开关。',
      '限定方法后，路径命中但方法不符会自动返回 `405 Method Not Allowed`，并带上 `Allow` 响应头。参数取出后仍是字符串，用 `strconv.Atoi` 转为整数时 `"042"` 会按十进制变成 `42`；解析失败应返回 400（客户端语法错），转换成功但查无数据则返回 404（资源不存在），两种语义不要混用。',
      '标准库会为每个到达的 HTTP 请求分配独立 goroutine 并发调用 `ServeHTTP`。因此挂在 Handler 结构体上的可变状态（如内存 map、计数器）会被多请求同时读写，必须用 `sync.RWMutex`、`sync.Mutex` 或原子操作保护；单次请求的数据则应放在局部变量或 `r.Context()` 中，绝不能存进结构体字段。',
    ],
    syntaxNotes: [
      { label: '方法 + 路径通配', detail: '`mux.HandleFunc("GET /orders/{id}", fn)` 同时限定方法与路径；`r.PathValue("id")` 返回原始字符串。' },
      { label: '冲突与 405', detail: '静态路径优先于通配符；歧义模式在启动注册时 panic；方法不匹配自动回 405。' },
      { label: '并发隔离', detail: '多请求并发执行同一 Handler 实例，共享可变字段必须加锁，临时状态用局部变量。' },
    ],
    variants: [
      {
        title: '用 `httptest` 验证静态优先、参数解析与 405',
        scenario: '不绑定真实端口，直接验证五种请求路径与方法在 `ServeMux` 上的分支。',
        code: `package main

import (
	"fmt"
	"net/http"
	"net/http/httptest"
	"strconv"
	"strings"
)

func newMux() *http.ServeMux {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /orders/latest", func(w http.ResponseWriter, r *http.Request) {
		fmt.Fprint(w, \`{"id":42,"latest":true}\`)
	})
	mux.HandleFunc("GET /orders/{id}", func(w http.ResponseWriter, r *http.Request) {
		id, err := strconv.Atoi(r.PathValue("id"))
		if err != nil {
			http.Error(w, "invalid id", http.StatusBadRequest)
			return
		}
		if id != 42 {
			http.Error(w, "not found", http.StatusNotFound)
			return
		}
		w.Header().Set("Content-Type", "application/json")
		fmt.Fprintf(w, \`{"id":%d,"status":"paid"}\`, id)
	})
	return mux
}

func main() {
	mux := newMux()
	cases := [][2]string{
		{"GET", "/orders/latest"},
		{"GET", "/orders/042"},
		{"GET", "/orders/99"},
		{"GET", "/orders/abc"},
		{"POST", "/orders/42"},
	}
	for _, c := range cases {
		rec := httptest.NewRecorder()
		req := httptest.NewRequest(c[0], c[1], nil)
		mux.ServeHTTP(rec, req)
		fmt.Printf("%s %s -> %d %s\\n", c[0], c[1], rec.Code, strings.TrimSpace(rec.Body.String()))
	}
}`,
        output: `GET /orders/latest -> 200 {"id":42,"latest":true}
GET /orders/042 -> 200 {"id":42,"status":"paid"}
GET /orders/99 -> 404 not found
GET /orders/abc -> 400 invalid id
POST /orders/42 -> 405 Method Not Allowed`,
        explanation: [
          '`GET /orders/latest` 命中静态路由而未进入 `{id}` 分支；`POST /orders/42` 自动返回 405。',
          '`/orders/042` 经 `strconv.Atoi` 转为整数 `42` 后通过校验，输出 200。',
        ],
        takeaway: '用 `httptest.NewRecorder` 可在单元测试里零端口覆盖全部路由分支。',
      },
      {
        title: '带 `sync.RWMutex` 的并发安全 Handler',
        scenario: '模拟 8 个 goroutine 同时写入订单再读取，并通过 `-race` 检测。',
        code: `package main

import (
	"fmt"
	"net/http"
	"net/http/httptest"
	"sync"
)

type orderHandler struct {
	mu     sync.RWMutex
	orders map[string]string
}

func (h *orderHandler) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	switch r.Method {
	case http.MethodPost:
		h.mu.Lock()
		h.orders[id] = "paid"
		h.mu.Unlock()
		w.WriteHeader(http.StatusCreated)
	case http.MethodGet:
		h.mu.RLock()
		st, ok := h.orders[id]
		h.mu.RUnlock()
		if !ok {
			http.Error(w, "not found", http.StatusNotFound)
			return
		}
		fmt.Fprint(w, st)
	}
}

func main() {
	h := &orderHandler{orders: make(map[string]string)}
	mux := http.NewServeMux()
	mux.Handle("POST /orders/{id}", h)
	mux.Handle("GET /orders/{id}", h)

	var wg sync.WaitGroup
	for i := range 8 {
		wg.Add(1)
		go func(n int) {
			defer wg.Done()
			rec := httptest.NewRecorder()
			req := httptest.NewRequest(http.MethodPost, fmt.Sprintf("/orders/%d", n), nil)
			mux.ServeHTTP(rec, req)
		}(i)
	}
	wg.Wait()

	rec := httptest.NewRecorder()
	mux.ServeHTTP(rec, httptest.NewRequest(http.MethodGet, "/orders/5", nil))
	fmt.Printf("count=%d order5=%d:%s\\n", len(h.orders), rec.Code, rec.Body.String())
}`,
        output: `count=8 order5=200:paid`,
        explanation: [
          '写分支使用 `Lock/Unlock`，读分支使用 `RLock/RUnlock`，读多写少场景可并行读取。',
          '`go run -race` 运行下零数据竞争；若去掉互斥锁会直接崩溃或报 race。',
        ],
        takeaway: '实现 `http.Handler` 接口的结构体必须按多 goroutine 并发访问来设计。',
      },
    ],
    commonErrors: [
      {
        title: '在 Handler 结构体里直接并发读写 map',
        wrongCode: `type badHandler struct{ orders map[string]string }
func (h *badHandler) ServeHTTP(w http.ResponseWriter, r *http.Request) {
    h.orders[r.PathValue("id")] = "paid"
}`,
        errorOrResult: 'fatal error: concurrent map writes',
        why: 'Go 内置 `map` 非并发安全，多个请求在各自 goroutine 中同时写入会直接触发运行时崩溃。',
        fixCode: `h.mu.Lock()
h.orders[r.PathValue("id")] = "paid"
h.mu.Unlock()`,
        fixNote: '读写共享 map 时成对加锁，并用 `go test -race` 覆盖并发路径。',
      },
      {
        title: '用旧版 `go.mod` 注册方法与路径参数模式',
        wrongCode: `// go.mod 中声明 go 1.21
mux.HandleFunc("GET /orders/{id}", handler)`,
        errorOrResult: 'GET /orders/42 返回 404 page not found',
        why: '`ServeMux` 会检查 `go.mod` 的 `go` 版本，1.21 及以下会退回旧规则，把整串当字面路径匹配。',
        fixCode: `// go.mod 中升级为 go 1.22 或更高
mux.HandleFunc("GET /orders/{id}", handler)`,
        fixNote: '升级 `go.mod` 版本后重新构建，并确认未设置 `GODEBUG=httpmuxgo121=1`。',
      },
    ],
    checks: [
      {
        id: 'go-adv-12-1',
        kind: 'choice',
        prompt: '同一 `ServeMux` 同时注册了 `GET /orders/latest` 与 `GET /orders/{id}`，收到 `GET /orders/latest` 会如何处理？',
        options: ['注册时直接 panic', '优先命中 `GET /orders/latest`', '优先命中 `GET /orders/{id}`', '按注册先后顺序决定'],
        answer: '优先命中 `GET /orders/latest`',
        explain: 'Go 1.22+ `ServeMux` 按更具体的模式优先匹配，静态字面段胜过通配参数 `{id}`，与注册顺序无关。',
      },
      {
        id: 'go-adv-12-2',
        kind: 'predict',
        prompt: '只注册了 `GET /orders/{id}` 时，客户端发送 `POST /orders/42` 会得到什么 HTTP 状态码？',
        answer: '405',
        explain: '路径匹配但请求方法不匹配时，`ServeMux` 自动返回 `405 Method Not Allowed` 并附带 `Allow` 头。',
      },
    ],
    practices: [
      {
        level: '读码预测',
        prompt: '访问 `GET /orders/-42` 时，`strconv.Atoi(r.PathValue("id"))` 返回什么？在原示例里会进入哪个分支？',
        answer: '`Atoi` 成功返回 `-42, nil`，不会进 400 分支；随后 `id != 42` 成立，返回 `404 not found`。',
        verifyCriteria: ['明确 `Atoi` 允许负号', '若业务只认正整数需额外判断 `id <= 0`'],
      },
      {
        level: '动手编写',
        prompt: '给 `GET /orders/{id}` 补上“非正整数返回 400”的校验，并用 `httptest` 验证 `/orders/0` 与 `/orders/-1`。',
        hint: '在 `err != nil || id <= 0` 时调用 `http.Error(w, "invalid id", http.StatusBadRequest)` 并 `return`。',
        solutionCode: `id, err := strconv.Atoi(r.PathValue("id"))
if err != nil || id <= 0 {
    http.Error(w, "invalid id", http.StatusBadRequest)
    return
}`,
        answer: '合并判错 `err != nil || id <= 0` 后，`/orders/0`、`/orders/-1` 和 `/orders/abc` 统一返回 400。',
        verifyCriteria: ['`/orders/0` 返回 400', '`/orders/42` 仍返回 200'],
      },
    ],
    verifyCommand: 'go run -race .',
  },
  'go-13': {
    goal: '能用洋葱模型理解中间件进出顺序，掌握 `WriteHeader` 时机与鉴权早退。',
    deepExplanation: [
      'Go 标准库中间件的经典签名是 `func(http.Handler) http.Handler`，它把内层处理器包在闭包里。执行时以 `next.ServeHTTP(w, r)` 为分界：调用前的代码按从外到内进入（记录开始时间、校验身份、注入上下文），调用后的代码按从内到外展开（打印耗时、记录状态码）。例如 `logging(auth(mux))` 会先进入日志，再进鉴权，最后进业务路由。',
      '响应头与状态码的写入顺序有严格限制：所有 `w.Header().Set(...)` 都必须在首次调用 `w.WriteHeader(code)` 或 `w.Write(...)` 之前完成，因为第一次写正文会隐式发送 200 并锁死响应头。后续再调 `WriteHeader` 会被忽略并打印 `superfluous response.WriteHeader call`；若外层日志想获取真实状态码，需要嵌入 `http.ResponseWriter` 包一层 `statusRecorder`。',
      '鉴权或限流中间件最常出的事故是拦截后漏写 `return`。调用 `http.Error(w, "unauthorized", http.StatusUnauthorized)` 只是写完 401 响应，并不会自动中断函数；若没有紧接 `return`，控制流仍会跌入 `next.ServeHTTP`，导致未授权请求照常执行业务或造成重复写入。',
    ],
    syntaxNotes: [
      { label: '洋葱分界点', detail: '`next.ServeHTTP(w, r)` 之前是前置逻辑，之后是收尾逻辑；外层最先开始、最后结束。' },
      { label: 'Header 写入时机', detail: '`w.Header().Set` 必须在 `WriteHeader` 或首次 `Write` 前调用，之后修改无效。' },
      { label: '拦截即 return', detail: '写入 401/403 后立即 `return`，防止继续执行内层处理器。' },
    ],
    variants: [
      {
        title: '串联 `logging(auth(mux))` 并捕获状态码',
        scenario: '分别发送无令牌与带令牌请求，观察洋葱模型进出顺序和真实状态码记录。',
        code: `package main

import (
	"fmt"
	"net/http"
	"net/http/httptest"
)

type statusRecorder struct {
	http.ResponseWriter
	status int
}

func (s *statusRecorder) WriteHeader(code int) {
	s.status = code
	s.ResponseWriter.WriteHeader(code)
}

func logging(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		fmt.Println("logging:in")
		rec := &statusRecorder{ResponseWriter: w, status: http.StatusOK}
		next.ServeHTTP(rec, r)
		fmt.Printf("logging:out status=%d\\n", rec.status)
	})
}

func auth(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		fmt.Println("auth:in")
		if r.Header.Get("Authorization") != "Bearer token-42" {
			http.Error(w, "unauthorized", http.StatusUnauthorized)
			fmt.Println("auth:reject")
			return
		}
		next.ServeHTTP(w, r)
		fmt.Println("auth:out")
	})
}

func main() {
	mux := http.NewServeMux()
	mux.HandleFunc("GET /orders/{id}", func(w http.ResponseWriter, r *http.Request) {
		fmt.Println("handler:" + r.PathValue("id"))
		w.Header().Set("Content-Type", "application/json")
		fmt.Fprint(w, \`{"status":"paid"}\`)
	})
	handler := logging(auth(mux))

	for _, tok := range []string{"", "Bearer token-42"} {
		rec := httptest.NewRecorder()
		req := httptest.NewRequest(http.MethodGet, "/orders/42", nil)
		if tok != "" {
			req.Header.Set("Authorization", tok)
		}
		handler.ServeHTTP(rec, req)
		fmt.Println("---")
	}
}`,
        output: `logging:in
auth:in
auth:reject
logging:out status=401
---
logging:in
auth:in
handler:42
auth:out
logging:out status=200
---`,
        explanation: [
          '无令牌时 `auth` 写 401 后直接 `return`，跳过 `handler` 与 `auth:out`，但外层 `logging` 仍能记录 `status=401`。',
          '有令牌时 handler 未显式调用 `WriteHeader`，`statusRecorder` 保留默认初值 `200`。',
        ],
        takeaway: '日志放最外层，才能连同鉴权拒绝和异常响应一起统计。',
      },
    ],
    commonErrors: [
      {
        title: '鉴权失败写完 401 忘记 `return`',
        wrongCode: `if r.Header.Get("Authorization") == "" {
    http.Error(w, "unauthorized", http.StatusUnauthorized)
}
next.ServeHTTP(w, r)`,
        errorOrResult: '业务处理器仍被执行，并可能报 superfluous response.WriteHeader call',
        why: '`http.Error` 只负责写出状态码和文本，不会替函数提前返回。',
        fixCode: `if r.Header.Get("Authorization") == "" {
    http.Error(w, "unauthorized", http.StatusUnauthorized)
    return
}
next.ServeHTTP(w, r)`,
        fixNote: '任何提前终止请求的中间件分支，写响应后都必须紧跟 `return`。',
      },
      {
        title: '在 `WriteHeader` 之后才设置响应头',
        wrongCode: `w.WriteHeader(http.StatusCreated)
w.Header().Set("Content-Type", "application/json")
_, _ = w.Write([]byte(\`{"id":42}\`))`,
        errorOrResult: '客户端收不到 `Content-Type: application/json`',
        why: '`WriteHeader` 一旦调用，响应头就被冻结并准备发送，后续修改不会生效。',
        fixCode: `w.Header().Set("Content-Type", "application/json")
w.WriteHeader(http.StatusCreated)
_, _ = w.Write([]byte(\`{"id":42}\`))`,
        fixNote: '严格遵循“先设 Header、再写 Status、最后写 Body”的三步顺序。',
      },
    ],
    checks: [
      {
        id: 'go-adv-13-1',
        kind: 'choice',
        prompt: '在 `handler := auth(logging(mux))` 下，无令牌请求到达时会发生什么？',
        options: ['先打印 logging 日志再返回 401', '直接被 `auth` 拦截返回 401，`logging` 完全没执行', '返回 200 并打印日志', '编译报错'],
        answer: '直接被 `auth` 拦截返回 401，`logging` 完全没执行',
        explain: '最外层函数最先执行。`auth` 在外层拒绝请求并 `return` 后，内层的 `logging` 不会被调用。',
      },
      {
        id: 'go-adv-13-2',
        kind: 'predict',
        prompt: '若 `statusRecorder` 初始化时没把 `status` 设为 `http.StatusOK`（零值为 0），且 handler 只调了 `fmt.Fprint(w, "ok")`，日志会打印什么状态码？',
        answer: '0',
        explain: '只调用 `Write` 时 `net/http` 会隐式发送 200，不会经过重写的 `WriteHeader`，因此未设初值的字段保持 0。',
      },
    ],
    practices: [
      {
        level: '读码预测',
        prompt: '把 `logging(auth(mux))` 的外层改成先写 `fmt.Fprint(w, "pre")` 再调 `next.ServeHTTP`，handler 里的 `w.Header().Set("Content-Type", "application/json")` 还会生效吗？',
        answer: '不会。`fmt.Fprint` 已经触发首次 `Write` 并隐式提交了 200 与响应头，内层再改 `Header` 无效。',
        verifyCriteria: ['指出首次 `Write` 隐式提交响应头'],
      },
      {
        level: '改错调试',
        prompt: '修复下方中间件：确保即使业务 handler 两次调用 `WriteHeader`，`statusRecorder.status` 也保留第一次的真实状态码。',
        starterCode: `func (s *statusRecorder) WriteHeader(code int) {
    s.status = code
    s.ResponseWriter.WriteHeader(code)
}`,
        hint: '增加 `wroteHeader bool` 字段，已写入时直接 `return`。',
        solutionCode: `type statusRecorder struct {
    http.ResponseWriter
    status      int
    wroteHeader bool
}

func (s *statusRecorder) WriteHeader(code int) {
    if s.wroteHeader {
        return
    }
    s.wroteHeader = true
    s.status = code
    s.ResponseWriter.WriteHeader(code)
}`,
        answer: '用 `wroteHeader` 拦截重复调用，保证记录到的状态码与实际发给客户端的第一份响应头一致。',
        verifyCriteria: ['仅第一次 `WriteHeader` 更新 `s.status`', '初始化时默认 `status: http.StatusOK`'],
      },
    ],
    verifyCommand: 'go run .',
  },
  'go-14': {
    goal: '能为出站 `http.Client` 与入站 `http.Server` 补齐超时、连接复用和优雅停机边界。',
    deepExplanation: [
      '标准库默认的 `http.DefaultClient` 没有超时限制（`Timeout: 0`），下游一旦挂起就会一直占住 goroutine。工程里应全局复用同一个 `*http.Client` 并显式设置 `Timeout`，该值覆盖建连、TLS 握手、发请求、收响应头到读完响应体的全过程；复用客户端还能共享底层 `*http.Transport` 连接池，避免每次新建造成端口耗尽。',
      '调用返回后先判 `if err != nil`，仅在 `err == nil` 时才 `defer resp.Body.Close()`。注意 404 或 500 仍是一次完成的 HTTP 交换，`err` 为 `nil`，必须先检查 `resp.StatusCode` 再解码 JSON，否则会把错误页当作业务数据解析。此外，HTTP/1.x 要复用长连接，关闭前通常需用 `io.Copy(io.Discard, io.LimitReader(resp.Body, 4<<10))` 读完剩余小响应体（用 `LimitReader` 防止异常大包打爆流量）。',
      '服务端同样不能直接裸跑 `http.ListenAndServe`。显式构造 `&http.Server{}` 时，`ReadHeaderTimeout` 用于防御慢速发送请求头的 Slowloris 攻击，`ReadTimeout` 与 `WriteTimeout` 限制单次请求读写时长，`IdleTimeout` 回收空闲 keep-alive 连接。停机阶段配合 `signal.NotifyContext` 监听 `SIGINT`/`SIGTERM`，调用带截止时间的 `srv.Shutdown(ctx)` 等在途请求收尾，并把返回的 `http.ErrServerClosed` 视为正常退出。',
    ],
    syntaxNotes: [
      { label: 'Client.Timeout', detail: '覆盖整次请求到响应体读完；复用同一 `*http.Client` 才能复用连接池。' },
      { label: '排空再关闭', detail: '仅在 `err == nil` 时关闭 `resp.Body`；先限量排空再 `Close` 利于 HTTP/1.x 连接复用。' },
      { label: 'Server 四项超时', detail: '`ReadHeaderTimeout`、`ReadTimeout`、`WriteTimeout`、`IdleTimeout` 配合 `srv.Shutdown(ctx)` 护住服务边界。' },
    ],
    variants: [
      {
        title: '用自定义 `RoundTripper` 验证状态检查与响应体排空',
        scenario: '无网络无端口模拟 200 正常、404 错状态与 200 错误 JSON 类型三种响应。',
        code: `package main

import (
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strings"
	"time"
)

type stubTransport struct{}

func (stubTransport) RoundTrip(r *http.Request) (*http.Response, error) {
	code, body := http.StatusOK, \`{"status":"paid"}\`
	switch r.URL.Path {
	case "/orders/99":
		code, body = http.StatusNotFound, "not found"
	case "/orders/bad":
		code, body = http.StatusOK, \`{"status":123}\`
	}
	return &http.Response{
		StatusCode: code,
		Body:       io.NopCloser(strings.NewReader(body)),
		Header:     make(http.Header),
		Request:    r,
	}, nil
}

func fetchStatus(client *http.Client, url string) (string, error) {
	resp, err := client.Get(url)
	if err != nil {
		return "", err
	}
	defer func() {
		_, _ = io.Copy(io.Discard, io.LimitReader(resp.Body, 4<<10))
		_ = resp.Body.Close()
	}()
	if resp.StatusCode != http.StatusOK {
		return "", fmt.Errorf("HTTP %d", resp.StatusCode)
	}
	var order struct {
		Status string \`json:"status"\`
	}
	if err := json.NewDecoder(resp.Body).Decode(&order); err != nil {
		return "", err
	}
	return order.Status, nil
}

func main() {
	client := &http.Client{Timeout: 3 * time.Second, Transport: stubTransport{}}
	for _, p := range []string{"/orders/42", "/orders/99", "/orders/bad"} {
		st, err := fetchStatus(client, "http://orders.local"+p)
		if err != nil {
			fmt.Printf("%s -> err=%v\\n", p, err)
			continue
		}
		fmt.Printf("%s -> %s\\n", p, st)
	}
}`,
        output: `/orders/42 -> paid
/orders/99 -> err=HTTP 404
/orders/bad -> err=json: cannot unmarshal number into Go struct field .status of type string`,
        explanation: [
          '`/orders/99` 在状态码判断处提前返回错误，但 `defer` 仍会排空并关闭响应体。',
          '`/orders/bad` 虽是 200，但 JSON 字段类型不符，`Decode` 准确返回反序列化错误。',
        ],
        takeaway: '测试客户端逻辑时替换 `Transport` 比搭本地假端口更快更稳。',
      },
      {
        title: '`http.Server` 超时与优雅停机骨架',
        scenario: '在进程收到 `SIGINT` 或 `SIGTERM` 后停止接新连接并限时等待在途请求完成。',
        code: `func runServer(handler http.Handler) error {
	srv := &http.Server{
		Addr:              ":8080",
		Handler:           handler,
		ReadHeaderTimeout: 2 * time.Second,
		ReadTimeout:       5 * time.Second,
		WriteTimeout:      10 * time.Second,
		IdleTimeout:       60 * time.Second,
	}
	ctx, stop := signal.NotifyContext(context.Background(), syscall.SIGINT, syscall.SIGTERM)
	defer stop()

	go func() {
		<-ctx.Done()
		shutdownCtx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()
		_ = srv.Shutdown(shutdownCtx)
	}()

	err := srv.ListenAndServe()
	if errors.Is(err, http.ErrServerClosed) {
		return nil
	}
	return err
}`,
        effect: '启动监听 `:8080`；收到 `SIGTERM` 后最多等 5 秒处理完当前请求并正常返回 `nil`。',
        explanation: [
          '调用 `srv.Shutdown` 后，`ListenAndServe` 会立即返回 `http.ErrServerClosed`，需过滤掉避免误报故障。',
          '`ReadHeaderTimeout` 应小于 `ReadTimeout`，防止慢速请求头长期占用连接。',
        ],
        takeaway: '上线服务务必同时设置四项超时和带超时的优雅停机。',
      },
    ],
    commonErrors: [
      {
        title: '判错前就 `defer resp.Body.Close()` 或跳过状态码判断',
        wrongCode: `resp, err := client.Get(url)
defer resp.Body.Close()
if err != nil {
    return "", err
}
return decode(resp.Body)`,
        errorOrResult: '网络失败时触发 nil pointer dereference；收到 404 时误解析错误页',
        why: '请求出错时 `resp` 可能为 `nil`；而收到 404/500 时 `err` 为 `nil`，不检查状态码就会把错误文本喂给 JSON 解码器。',
        fixCode: `resp, err := client.Get(url)
if err != nil {
    return "", err
}
defer resp.Body.Close()
if resp.StatusCode != http.StatusOK {
    return "", fmt.Errorf("HTTP %d", resp.StatusCode)
}
return decode(resp.Body)`,
        fixNote: '顺序固定为“判 err -> defer 排空并 Close -> 判 StatusCode -> 解码 Body”。',
      },
      {
        title: '每次请求都新建 `http.Client`',
        wrongCode: `func get(url string) (*http.Response, error) {
    c := &http.Client{Timeout: 3 * time.Second}
    return c.Get(url)
}`,
        errorOrResult: '高并发下无法复用 keep-alive 连接，频繁建连且易堆积 TIME_WAIT',
        why: '连接池挂在 `http.Transport` 上，每次创建新客户端或新 Transport 都会丢弃可复用的连接。',
        fixCode: `var client = &http.Client{Timeout: 3 * time.Second}
func get(url string) (*http.Response, error) {
    return client.Get(url)
}`,
        fixNote: '`*http.Client` 是并发安全的，应在包或服务生命周期内复用。',
      },
    ],
    checks: [
      {
        id: 'go-adv-14-1',
        kind: 'choice',
        prompt: '使用 `http.Client.Get` 请求返回 500 Internal Server Error 时，`err` 的值是什么？',
        options: ['非 nil 的 HTTP 错误', '`nil`，必须自行检查 `resp.StatusCode`', '`io.EOF`', '`context.DeadlineExceeded`'],
        answer: '`nil`，必须自行检查 `resp.StatusCode`',
        explain: 'HTTP 层成功收到服务器响应即不算传输错误，4xx/5xx 均返回 `err == nil`，需由调用方判断状态码。',
      },
      {
        id: 'go-adv-14-2',
        kind: 'predict',
        prompt: '另一 goroutine 调用 `srv.Shutdown(ctx)` 后，主 goroutine 里阻塞的 `srv.ListenAndServe()` 会返回什么错误？',
        answer: 'http.ErrServerClosed',
        explain: '`Shutdown` 会立即让 `ListenAndServe` 返回 `http.ErrServerClosed`，应使用 `errors.Is` 判断并按正常退出处理。',
      },
    ],
    practices: [
      {
        level: '读码预测',
        prompt: '若 `client.Get` 返回 404 且直接 `resp.Body.Close()` 不做读取，会对 HTTP/1.x 连接复用造成什么影响？',
        answer: '底层 TCP 连接可能因响应体未读到 `EOF` 而无法放回连接池，只能关闭并重新建连。',
        verifyCriteria: ['说明需先排空到 EOF 再关闭才能复用 HTTP/1.x 连接'],
      },
      {
        level: '动手编写',
        prompt: '给 `fetchStatus` 加上每次调用独立的 `context.WithTimeout`（如 500ms），避免单个慢请求拖满整个客户端超时。',
        hint: '用 `http.NewRequestWithContext(ctx, http.MethodGet, url, nil)` 替代 `client.Get(url)`，再用 `client.Do(req)`。',
        solutionCode: `ctx, cancel := context.WithTimeout(parent, 500*time.Millisecond)
defer cancel()
req, err := http.NewRequestWithContext(ctx, http.MethodGet, url, nil)
if err != nil {
    return "", err
}
resp, err := client.Do(req)`,
        answer: '`NewRequestWithContext` 把单次超时和调用方取消信号传给 `client.Do`，并与 `client.Timeout` 共同生效（取较早截止时间）。',
        verifyCriteria: ['使用 `NewRequestWithContext` + `client.Do`', '在函数返回前调用 `defer cancel()`'],
      },
    ],
    verifyCommand: 'go run .',
  },
};

import type { TopicEnrichment } from '../enrich';
import type { ModuleProjectLab } from '../types';

export const goMod2Lab: ModuleProjectLab = {
  title: '并发订单聚合器（含超时与竞态验证）',
  scenario:
    '新建独立临时目录并执行 `go mod init orderfetch`，实现一个并发拉取多笔订单详情的函数 `FetchOrders(ctx context.Context, ids []string, fetch func(context.Context, string) (string, error)) (map[string]string, error)`，串起 goroutine 生命周期、`select` 取消、互斥聚合与竞态检测。',
  steps: [
    '定义 `FetchOrders`：对 `ctx` 派生带超时的子上下文并立即 `defer cancel()`；先为全部 `ids` 调用 `wg.Add(len(ids))`，再启动 goroutine，确保 `wg.Wait()` 不会抢在任务登记前返回。',
    '每个子任务内部用 `defer wg.Done()` 并在 `defer` 中调用 `recover()` 将意外 `panic` 转成错误写入缓冲通道 `errCh := make(chan error, 1)`，避免单笔失败拖垮整个进程或因无人接收而阻塞泄漏。',
    '子任务通过 `select` 同时监听 `fetch` 结果（或模拟耗时定时器）与 `<-ctx.Done()`；写结果 `map` 时只在更新那一行持有 `mu.Lock()` / `mu.Unlock()`，不在持锁期间执行慢调用。',
    '在 `orderfetch_test.go` 中用表驱动测试覆盖三种路径：正常全部成功、单笔超时触发 `context.DeadlineExceeded`、上游提前 `cancel()` 触发 `context.Canceled`；补一条并发 50 笔订单用例检验无数据竞争。',
  ],
  verify:
    '在临时目录执行 `go vet ./... && go test -race -count=1 ./...`，确认无 `copylocks` 告警、无 data race、超时与取消分支均能及时收敛且 `go test` 通过。',
};

export const goMod2Enrich: Readonly<Record<string, TopicEnrichment>> = {
  'go-08': {
    goal: '掌握 goroutine 的启动与退出边界，能通过完成通道杜绝提前退出与阻塞泄漏，并在子 goroutine 内兜住 `panic`。',
    deepExplanation: [
      'Go 运行时把 goroutine 调度到少量 OS 线程上（G-M-P 模型），创建开销远低于线程，但它没有“父子自动回收”机制：`main` 返回时进程会直接终止，仍在运行的 goroutine 会被强行截断；反过来，长期运行的服务里若派生了无人等待且永远阻塞在 channel 或 I/O 上的 goroutine，其栈内存与引用对象会持续累积，形成 goroutine 泄漏。因此每次 `go func()` 都必须回答两个问题：它靠什么信号结束，谁来等待它退出。',
      '用无缓冲 `done := make(chan struct{})` 做完成通知是最轻量的同步手段：`struct{}` 不占字节空间，`close(done)` 会一次性唤醒所有等待 `<-done` 的协程，比发送占位值更适合广播“任务已收尾”。若改用固定 `time.Sleep`，机器负载一变就会在“等太短丢结果”和“等太久拖吞吐”之间摇摆。',
      '`panic` 只会沿当前 goroutine 的调用栈向上展开，不会传回启动它的调用方。只要任意子 goroutine 发生未恢复的 `panic`，整个 Go 进程就会立刻崩溃；外层 `main` 里挂的 `defer recover()` 对子协程完全无效。工程里凡是自己起的后台任务，都需要在任务入口 `defer` 中就地 `recover()`，并把错误经带缓冲通道或日志系统交回主流程。',
    ],
    syntaxNotes: [
      {
        label: 'struct{} 信号通道',
        detail: '`make(chan struct{})` 零字节负载，只表达“发生/完成”事件；`close(done)` 可同时解除任意数量的 `<-done` 等待。',
      },
      {
        label: 'recover 作用范围',
        detail: '`recover()` 仅在被 `defer` 直接调用、且位于发生 `panic` 的同一个 goroutine 内才生效。',
      },
      {
        label: '泄漏排查信号',
        detail: '每次起 goroutine 都要核对退出路径：调用方超时放弃读取时，向无缓冲通道发送的子协程会永久挂起。',
      },
    ],
    variants: [
      {
        title: '在子 goroutine 内就地 recover 并回传错误',
        scenario: '后台解析脏数据时触发 `panic`，要求主流程继续存活并收到可处理的 `error`。',
        code: `package main

import "fmt"

func main() {
	errCh := make(chan error, 1)
	go func() {
		defer func() {
			if r := recover(); r != nil {
				errCh <- fmt.Errorf("recovered: %v", r)
			}
			close(errCh)
		}()
		panic("bad payload")
	}()

	if err := <-errCh; err != nil {
		fmt.Println(err)
	}
	fmt.Println("service alive")
}`,
        output: 'recovered: bad payload\nservice alive',
        explanation: [
          '`defer` 注册在子 goroutine 内部，因此在 `panic("bad payload")` 展开当前栈时能成功拦截。',
          '`errCh` 容量为 1，即使主协程提前退出也不会阻塞子协程；`close(errCh)` 保证正常路径下 `<-errCh` 立刻读到 `nil`。',
        ],
        takeaway: '涉及不可信输入或第三方回调的子协程，入口处就地 `recover` 并转 `error` 是进程存活底线。',
      },
      {
        title: '用 stop 与 done 双通道优雅停机',
        scenario: '通知后台任务停止后，必须等它清理完状态再退出主流程。',
        code: `package main

import "fmt"

func main() {
	stop := make(chan struct{})
	done := make(chan struct{})
	go func() {
		defer close(done)
		<-stop
		fmt.Println("worker stopped")
	}()

	close(stop)
	<-done
	fmt.Println("main exit")
}`,
        output: 'worker stopped\nmain exit',
        explanation: [
          '`stop` 负责从外向内发取消信号，`done` 负责从内向外确认已退出，两者方向分离。',
          '`defer close(done)` 确保无论正常返回还是提前 `return`，主协程的 `<-done` 都不会永久死锁。',
        ],
        takeaway: '优雅退出不是“发了停止信号就完事”，而是“发信号 + 等确认”成对出现。',
      },
    ],
    commonErrors: [
      {
        title: '在主协程里挂 recover 试图兜住子协程 panic',
        wrongCode: `defer func() { recover() }()
go func() {
	panic("boom")
}()`,
        errorOrResult: 'fatal / panic: boom（整个进程直接退出）',
        why: '每个 goroutine 拥有独立调用栈，`main` 的 `defer` 无法拦截另一条调用栈上的 `panic`。',
        fixCode: `done := make(chan struct{})
go func() {
	defer close(done)
	defer func() { _ = recover() }()
	panic("boom")
}()
<-done`,
        fixNote: '把 `defer recover()` 挪进子 goroutine 内部，并配合完成通道或错误通道收口。',
      },
      {
        title: '调用方不再接收导致无缓冲通道发送方泄漏',
        wrongCode: `ch := make(chan string)
go func() {
	ch <- "slow result" // 若调用方已返回，此处永久阻塞
}()`,
        errorOrResult: 'goroutine 永久停留在 chan send 状态，内存无法回收',
        why: '无缓冲通道的发送操作必须等到接收方配对；调用方一旦放弃接收，子协程再无唤醒机会。',
        fixCode: `ch := make(chan string, 1)
go func() {
	ch <- "slow result"
}()`,
        fixNote: '单结果回传给容量 1 的缓冲通道，或改用 `select { case ch <- v: case <-ctx.Done(): }`。',
      },
    ],
    checks: [
      {
        id: 'go-adv-08-1',
        kind: 'choice',
        prompt: '子 goroutine 内发生未恢复的 `panic`，而 `main` 开头已经注册了 `defer func() { recover() }()`，会发生什么？',
        options: [
          'main 的 recover 会接住异常并继续执行',
          '仅该子 goroutine 静默退出，其余协程不受影响',
          '整个进程直接崩溃退出',
          '编译器会报错提示跨协程 recover 无效',
        ],
        answer: '整个进程直接崩溃退出',
        explain: '`recover` 只能捕获同一 goroutine 调用栈内的 `panic`；子协程未捕获的 `panic` 会触发整个进程终止。',
      },
      {
        id: 'go-adv-08-2',
        kind: 'predict',
        prompt: '预测下面代码的输出（子协程先 `defer close(done)`，再在内部 `recover` 后打印）。',
        code: `done := make(chan struct{})
go func() {
	defer close(done)
	defer func() {
		if r := recover(); r != nil {
			fmt.Println("caught:", r)
		}
	}()
	panic("bad")
}()
<-done
fmt.Println("ok")`,
        answer: 'caught: bad\nok',
        explain: '`defer` 按后进先出执行，先 `recover` 并打印 `caught: bad`，再 `close(done)` 放行 `main` 打印 `ok`。',
      },
    ],
    practices: [
      {
        level: '读码预测',
        prompt: '一段后台轮询任务只监听 `<-stop` 后执行关闭连接操作，`main` 调用 `close(stop)` 后立即返回而没有等待 `<-done`。解释可能出现的两个线上后果。',
        answer: '① 连接关闭逻辑可能还没跑完进程就退出，造成远端连接或写入截断；② 若是测试函数提前返回，后台协程会继续在后续用例里执行并引发竞态或日志污染。',
        verifyCriteria: ['能区分“发出停止信号”和“确认收尾完成”', '能说明进程退出或测试残留的风险'],
      },
      {
        level: '动手编写',
        prompt: '编写 `runSafely(fn func()) error`：在子 goroutine 里运行 `fn`，把 `panic` 转成 `error` 经容量 1 的通道返回，分别用正常函数和 `panic("boom")` 函数验证。',
        hint: '利用 `defer` + `recover()`，并在 `defer` 末尾 `close(errCh)`。',
        answer: '函数内创建 `errCh := make(chan error, 1)`，子协程 `defer` 里先 `recover` 写入错误再 `close(errCh)`，主流程返回 `<-errCh`。',
        verifyCriteria: ['执行 `go run -race main.go` 零竞态', '正常路径返回 `<nil>`，panic 路径返回含原因的 error 且进程不崩'],
      },
    ],
    verifyCommand: 'go run -race main.go',
  },

  'go-09': {
    goal: '分清无缓冲与缓冲通道的阻塞语义，牢记关闭与 `nil` 通道的规则，并能用 `select` 正确处理多路就绪与已关闭分支。',
    deepExplanation: [
      '无缓冲通道（`make(chan T)`）要求发送方和接收方“面对面交接”，任一方未就绪就会阻塞，本质是同步握手；缓冲通道（`make(chan T, n)`）允许先存入最多 `n` 个元素再阻塞，用于削峰或让单次结果在接收者未到时也能先落袋。工程里切忌用“拍脑袋加大缓冲区”来掩盖消费过慢——缓冲一旦填满仍会阻塞，只会推迟背压出现的时间。',
      '通道的四种状态行为是并发排错的高频考点：① 向已关闭通道发送或重复 `close` 会直接 `panic`；② 从已关闭通道接收不会阻塞，会先按顺序吐出残留缓冲值，读空后立刻返回零值且第二个布尔值 `ok` 为 `false`；③ 向 `nil` 通道发送或接收都会永久阻塞，`close(nil)` 会 `panic`。因此必须明确唯一关闭权：通常由发送方（或多发送方收齐后的独立协调协程）执行 `close`。',
      '`select` 同时监听多个通道操作，若同时有多个分支就绪，运行时会伪随机挑选其一以防饥饿，绝不能假设先写的 `case` 优先级更高。在 `for { select { ... } }` 循环里，如果某个通道关闭后忘了处理 `!ok`，该分支每次都会瞬间返回零值并空转打满 CPU；把该通道变量置为 `nil` 即可动态禁用对应分支，直到所有通道都归为 `nil` 再退出循环。',
    ],
    syntaxNotes: [
      {
        label: '关闭与 nil 行为速查',
        detail: '已关闭：`send`/`close` 触发 panic，接收先读完缓冲再返回 `(zero, false)`；`nil`：`send`/`recv` 永久阻塞，`close` 触发 panic。',
      },
      {
        label: '单向通道约束',
        detail: '函数参数写 `ch chan<- string` 只许发送、`<-chan string` 只许接收，用编译期类型检查防止调用方误关或误读。',
      },
      {
        label: 'select 随机公平与 default',
        detail: '多分支同时就绪时伪随机选一；加 `default` 分支可把阻塞操作改为非阻塞尝试，避免卡住主流程。',
      },
    ],
    variants: [
      {
        title: '用 comma-ok 区分真实零值与通道关闭',
        scenario: '通道里的合法业务值可能恰好是 `0`，接收方需要判断何时真正结束。',
        code: `package main

import "fmt"

func main() {
	ch := make(chan int, 2)
	ch <- 0
	ch <- 42
	close(ch)

	for i := 0; i < 3; i++ {
		v, ok := <-ch
		fmt.Println(v, ok)
	}
}`,
        output: '0 true\n42 true\n0 false',
        explanation: [
          '第一条 `0 true` 说明通道未读空，零值是发送方写入的有效数据。',
          '第二条 `42 true` 读完剩余缓冲后，第三条立刻返回 `0 false`，此时才能确认通道已关闭且排空。',
        ],
        takeaway: '只要零值是合法数据，就绝不能用 `if v == 0` 判断通道是否关闭。',
      },
      {
        title: '将已关闭通道置为 nil 以动态禁用 select 分支',
        scenario: '同时汇集两个异步源的数据，一个先关闭时不能让 `select` 陷入死循环空转。',
        code: `package main

import "fmt"

func main() {
	a := make(chan int, 1)
	b := make(chan int, 1)
	a <- 10
	close(a)
	b <- 20
	close(b)

	sum, reads := 0, 0
	for a != nil || b != nil {
		select {
		case v, ok := <-a:
			if !ok {
				a = nil
				continue
			}
			sum += v
			reads++
		case v, ok := <-b:
			if !ok {
				b = nil
				continue
			}
			sum += v
			reads++
		}
	}
	fmt.Printf("reads=%d sum=%d\\n", reads, sum)
}`,
        output: 'reads=2 sum=30',
        explanation: [
          '两个分支都就绪时 `select` 会随机先读 `a` 或 `b`，因此汇总后的 `reads` 与 `sum` 始终确定。',
          '某路读到 `!ok` 后把局部引用置为 `nil`，利用 `nil` 通道永不就绪的特性自动屏蔽该分支。',
        ],
        takeaway: '多路扇入收尾的标准范式是“检测 `!ok` -> 置 `nil` -> 所有通道为 `nil` 时退出”。',
      },
    ],
    commonErrors: [
      {
        title: '在接收方关闭通道导致发送方 panic',
        wrongCode: `func consumer(ch chan int) {
	fmt.Println(<-ch)
	close(ch) // 发送方可能仍在写入
}`,
        errorOrResult: 'panic: send on closed channel',
        why: '接收方无法知道发送方是否还有数据待写，提前关闭会引爆仍在发送的协程。',
        fixCode: `func producer(ch chan<- int) {
	ch <- 42
	close(ch)
}`,
        fixNote: '把通道参数收窄为只写 `chan<- int`，由唯一发送方（或协调收尾协程）在写完后 `close`。',
      },
      {
        title: 'select 循环忽略 ok 导致 CPU 空转 100%',
        wrongCode: `for {
	select {
	case v := <-ch:
		handle(v) // ch 关闭后持续立刻返回零值
	}
}`,
        errorOrResult: '死循环高频执行 handle(0)，CPU 占满',
        why: '已关闭通道始终处于可读就绪态，`select` 会反复选中它并立刻返回元素零值。',
        fixCode: `for ch != nil {
	select {
	case v, ok := <-ch:
		if !ok {
			ch = nil
			continue
		}
		handle(v)
	}
}`,
        fixNote: '接收时必须解包 `ok`，一旦 `!ok` 就退出或将该通道引用置 `nil`。',
      },
    ],
    checks: [
      {
        id: 'go-adv-09-1',
        kind: 'choice',
        prompt: '对已关闭且缓冲已读空的 `chan int` 执行 `v, ok := <-ch`，以及向 `nil` 的 `chan int` 发送数据，结果分别是？',
        options: [
          '都永久阻塞',
          '前者立刻返回 `0, false`；后者永久阻塞',
          '前者触发 panic；后者立刻丢弃数据',
          '前者返回 `0, true`；后者触发 panic',
        ],
        answer: '前者立刻返回 `0, false`；后者永久阻塞',
        explain: '读空后的已关闭通道永不阻塞并返回 `(零值, false)`；而 `nil` 通道的发送和接收都会永久阻塞。',
      },
      {
        id: 'go-adv-09-2',
        kind: 'predict',
        prompt: '预测以下两行打印的输出结果。',
        code: `ch := make(chan int, 1)
ch <- 0
close(ch)
v1, ok1 := <-ch
v2, ok2 := <-ch
fmt.Println(v1, ok1)
fmt.Println(v2, ok2)`,
        answer: '0 true\n0 false',
        explain: '第一次取出缓冲里的有效值 `0`（`ok1` 为 `true`）；第二次通道已关闭且为空，返回零值 `0`（`ok2` 为 `false`）。',
      },
    ],
    practices: [
      {
        level: '改错调试',
        prompt: '两个生产者协程共用同一个结果通道 `ch`，每个生产者在退出时都执行了 `defer close(ch)`，运行时偶发 `panic: close of closed channel`。给出修复方案。',
        hint: '把关闭权上收到协调层，配合 `sync.WaitGroup` 在全部生产者结束后只关一次。',
        answer: '去掉生产者里的 `close(ch)`；启动前 `wg.Add(2)`，另起一个收尾协程 `go func() { wg.Wait(); close(ch) }()`，确保全量写完且只关闭一次。',
        verifyCriteria: ['多个生产者任意顺序结束都不会 panic', '消费者用 `for v := range ch` 能读完全部数据并正常退出'],
      },
      {
        level: '动手编写',
        prompt: '实现非阻塞投递函数 `trySend(ch chan<- string, msg string) bool`：通道有空位或有接收方时立刻写入并返回 `true`，否则不阻塞直接返回 `false`。',
        hint: '使用 `select` 搭配 `default` 分支，并用单向通道约束签名。',
        answer: '`select { case ch <- msg: return true; default: return false }`，向容量 0（无接收方）和已满缓冲通道调用时均立刻返回 `false`。',
        verifyCriteria: ['函数签名使用 `chan<- string`', '对已满通道调用不会阻塞且返回 `false`'],
      },
    ],
    verifyCommand: 'go run -race main.go',
  },

  'go-10': {
    goal: '正确摆放 `sync.WaitGroup.Add`，把 `sync.Mutex` 临界区收窄到纯内存操作，并认清 `go test -race` 的检测能力与盲区。',
    deepExplanation: [
      '`sync.WaitGroup` 解决“何时所有任务都结束”，`sync.Mutex` 解决“同一时刻谁能读写共享内存”，两者职责正交、不能互相替代。`wg.Add(n)` 必须写在 `go` 语句启动之前：如果放进 goroutine 内部，主协程可能抢在子协程执行 `Add(1)` 前就走到 `wg.Wait()`，此时计数仍是 0 会立刻放行，甚至和后续 `Add` 撞出并发竞态 panic。',
      '互斥锁的临界区越小越好：只包住对共享 `map`、切片或计数器的内存读写，严禁持锁做 HTTP 请求、数据库查询或磁盘写入，否则一条慢调用就会堵死整批协程的吞吐。读远多于写时可换用 `sync.RWMutex`，让多个读协程共享 `RLock()`，仅写操作独占 `Lock()`；同时含锁字段的结构体必须通过指针传递，按值拷贝会复制锁状态并彻底失效（`go vet` 会报 `copylocks`）。',
      'Go 自带的竞态检测器（`-race`）通过运行时插桩追踪真实发生过的内存读写与同步事件，一旦捕获无同步保护的并发冲突就给出详细栈轨迹。但它只对“这次测试实际执行到的代码路径”有效，未覆盖的分支或低并发偶发交错并不会被静态证明安全；因此 `-race` 通过代表“已测路径未见竞态”，而不是“程序在数学上绝对无竞态”。',
    ],
    syntaxNotes: [
      {
        label: 'defer 逆序释放原则',
        detail: '先 `defer wg.Done()` 再 `mu.Lock(); defer mu.Unlock()`，退出时后进先出，确保先解锁再通知任务完成。',
      },
      {
        label: '禁止值拷贝 sync 类型',
        detail: '`sync.Mutex`、`sync.RWMutex`、`sync.WaitGroup` 首次使用后都不可按值复制，应传指针并配合 `go vet` 检查 `copylocks`。',
      },
      {
        label: '-race 检测边界',
        detail: '`go test -race` 会显著增加内存与耗时，通常只在测试与 CI 中开启；它只抓运行到的冲突，不替代分支覆盖与设计审查。',
      },
    ],
    variants: [
      {
        title: '封装带锁计数器并缩短临界区',
        scenario: '多个任务并发累计订单状态计数，外部只通过指针方法读写内部 `map`。',
        code: `package main

import (
	"fmt"
	"sync"
)

type Counter struct {
	mu     sync.Mutex
	totals map[string]int
}

func (c *Counter) Add(key string, delta int) {
	c.mu.Lock()
	defer c.mu.Unlock()
	c.totals[key] += delta
}

func (c *Counter) Snapshot(key string) int {
	c.mu.Lock()
	defer c.mu.Unlock()
	return c.totals[key]
}

func main() {
	c := &Counter{totals: make(map[string]int)}
	var wg sync.WaitGroup
	for i := 0; i < 3; i++ {
		wg.Add(1)
		go func() {
			defer wg.Done()
			c.Add("paid", 10)
		}()
	}
	wg.Wait()
	fmt.Println("paid:", c.Snapshot("paid"))
}`,
        output: 'paid: 30',
        explanation: [
          '`wg.Add(1)` 在每次 `go` 启动之前完成，`wg.Wait()` 必然等满 3 次 `Done()`。',
          '`Counter` 的方法都使用指针接收者 `*Counter`，不会复制 `sync.Mutex`，且持锁只做单次 `map` 操作。',
        ],
        takeaway: '把锁和它保护的字段收进同一个私有结构体并只暴露指针方法，能大幅减少漏锁与误拷贝。',
      },
      {
        title: '用 sync.RWMutex 区分并发读与独占写',
        scenario: '订单状态偶发更新但被高频并发查询，希望读操作之间互不阻塞。',
        code: `package main

import (
	"fmt"
	"sync"
)

type OrderStatus struct {
	mu     sync.RWMutex
	status string
}

func (o *OrderStatus) Set(s string) {
	o.mu.Lock()
	defer o.mu.Unlock()
	o.status = s
}

func (o *OrderStatus) Get() string {
	o.mu.RLock()
	defer o.mu.RUnlock()
	return o.status
}

func main() {
	o := &OrderStatus{status: "pending"}
	o.Set("shipped")
	var wg sync.WaitGroup
	results := make([]string, 2)
	for i := 0; i < 2; i++ {
		wg.Add(1)
		go func(idx int) {
			defer wg.Done()
			results[idx] = o.Get()
		}(i)
	}
	wg.Wait()
	fmt.Println(results[0], results[1])
}`,
        output: 'shipped shipped',
        explanation: [
          '`Set` 获取独占写锁，`Get` 获取共享读锁，两个读协程可以同时进入临界区。',
          '结果按各自独立的下标 `results[idx]` 写入预分配切片，不同下标互不干扰，因此 `-race` 校验零冲突。',
        ],
        takeaway: '只有读远多于写、且临界区不是极短单整数操作时，`RWMutex` 才比普通 `Mutex` 更划算。',
      },
    ],
    commonErrors: [
      {
        title: '把 wg.Add(1) 写在 goroutine 内部',
        wrongCode: `var wg sync.WaitGroup
go func() {
	wg.Add(1)
	defer wg.Done()
	work()
}()
wg.Wait()`,
        errorOrResult: 'wg.Wait() 可能在 Add(1) 执行前就提前返回，甚至触发 WaitGroup 竞态 panic',
        why: '新协程被调度执行的时间晚于主协程继续向下走到 `wg.Wait()` 的时刻，计数尚未加一。',
        fixCode: `var wg sync.WaitGroup
wg.Add(1)
go func() {
	defer wg.Done()
	work()
}()
wg.Wait()`,
        fixNote: '始终在发起 `go` 语句的当前协程里先完成 `wg.Add`。',
      },
      {
        title: '按值传递包含 sync.Mutex 的结构体',
        wrongCode: `func inc(c Counter) {
	c.mu.Lock()
	defer c.mu.Unlock()
	c.totals["paid"]++
}`,
        errorOrResult: 'go vet 报告 copylocks；并发调用时各锁各的副本，失去互斥保护',
        why: '值传递会拷贝 `Mutex` 的内部状态，两个调用方实际在锁定两把不同的锁。',
        fixCode: `func inc(c *Counter) {
	c.mu.Lock()
	defer c.mu.Unlock()
	c.totals["paid"]++
}`,
        fixNote: '所有含锁对象一律传指针，每次改动后跑一遍 `go vet ./...`。',
      },
    ],
    checks: [
      {
        id: 'go-adv-10-1',
        kind: 'choice',
        prompt: '执行 `go test -race ./...` 全部通过后，最准确的结论是？',
        options: [
          '代码已在编译期被证明绝不存在任何数据竞争',
          '本次测试实际执行到的路径上未观察到数据竞争',
          '所有 `sync.Mutex` 都不会发生死锁',
          '即使未覆盖的异常分支也不会有竞态',
        ],
        answer: '本次测试实际执行到的路径上未观察到数据竞争',
        explain: '竞态检测器基于运行时插桩工作，无法发现未执行分支里的并发冲突，也不检测死锁。',
      },
      {
        id: 'go-adv-10-2',
        kind: 'predict',
        prompt: '函数里依次写下 `defer wg.Done()`、`mu.Lock()`、`defer mu.Unlock()`，返回时先执行哪一个？',
        code: `func update(wg *sync.WaitGroup, mu *sync.Mutex, n *int) {
	defer wg.Done()
	mu.Lock()
	defer mu.Unlock()
	*n++
}`,
        answer: '先执行 mu.Unlock()，再执行 wg.Done()',
        explain: '`defer` 遵循后进先出，先解锁再宣告完成，避免外部 `wg.Wait()` 唤醒后立刻争抢一把尚未释放的锁。',
      },
    ],
    practices: [
      {
        level: '改错调试',
        prompt: '一段代码把 `var wg sync.WaitGroup` 按值传给工作函数，同时在无锁保护下并发向 `map[string]int` 写入。使用 `go vet ./...` 与 `go run -race main.go` 定位问题并修复。',
        hint: '把 `wg` 改为 `*sync.WaitGroup`，并发写 `map` 外围加 `sync.Mutex`。',
        answer: '工作函数改为接收 `wg *sync.WaitGroup` 并在启动前 `wg.Add`；写 `map` 用 `mu.Lock()` / `defer mu.Unlock()` 保护，复跑 `go vet` 与 `-race` 应全部通过。',
        verifyCriteria: ['`go vet ./...` 无 `copylocks` 告警', '`go run -race main.go` 无 data race 或 fatal map write'],
      },
      {
        level: '动手编写',
        prompt: '给订单统计器实现 `Record(status string)` 和 `Count(status string) int`，编写测试启动 50 个并发 goroutine 写入不同状态并断言最终计数准确。',
        hint: '内部持有 `mu sync.Mutex` 和已初始化的 `counts map[string]int`，对外只提供指针方法。',
        answer: '使用 `mu.Lock()` / `defer mu.Unlock()` 隔离读写；测试用 `wg.Add(50)` + `wg.Wait()` 收齐后再校验各状态总和，执行 `go test -race -count=1 ./...`。',
        verifyCriteria: ['`go test -race -count=1 ./...` 通过', '断言总计数等于并发写入次数 50'],
      },
    ],
    verifyCommand: 'go vet ./... && go run -race main.go',
  },

  'go-11': {
    goal: '能沿调用链正确派生与传递 `context.Context`，养成 `defer cancel()` 防泄漏习惯，并能区分私有 `WithValue` 键与 `WithoutCancel` 收尾场景。',
    deepExplanation: [
      '`context.Context` 是 Go 里串联取消信号、截止时间和请求级元数据的树状结构。由 `WithCancel` 或 `WithTimeout` 派生的子上下文会挂在父节点下：一旦父节点取消，所有子节点会级联关闭各自的 `Done()` 通道，而子节点主动取消不会波及父节点。下游通过 `ctx.Err()` 区分主动取消（`context.Canceled`）与超时到期（`context.DeadlineExceeded`），判断时建议用 `errors.Is` 以兼容外层错误包装。',
      '每次调用 `WithCancel`、`WithTimeout` 或 `WithDeadline` 后都必须立即紧跟 `defer cancel()`。哪怕任务早已提前成功返回，只要父 `ctx` 仍存活且没有调用 `cancel()`，内部定时器与子节点引用就会一直挂在父节点上无法回收，形成内存与定时器泄漏。同时不要把 `context.Context` 塞进结构体长期保存，它应作为函数第一个参数显式沿调用链透传。',
      '`context.WithValue` 只适合传递跨层透传的请求元数据（如 `traceID`、鉴权主体），绝不能用来藏匿订单号等业务必选参数——那样会让函数签名失真并把编译期错误拖到运行时。定义键时应使用包内未导出的空结构体 `type traceKey struct{}`，防止与其他包同名字符串键相互覆盖。此外遇到请求返回后仍要独立收尾的任务（如异步审计写入），不应直接透传请求 `ctx`，可改用 `context.WithoutCancel(ctx)`（Go 1.21+）剥离取消信号同时保留元数据，并单独为它设定超时。',
    ],
    syntaxNotes: [
      {
        label: '三种常见派生方式',
        detail: '`WithCancel` 主动停机，`WithTimeout` / `WithDeadline` 限期收敛，`WithoutCancel` 保留 `Value` 但隔离父级取消信号。',
      },
      {
        label: 'defer cancel() 必写',
        detail: '即使业务提前成功返回，也必须调用 `cancel()` 摘除父树引用与释放底层定时器；重复调用 `cancel()` 是幂等且安全的。',
      },
      {
        label: 'WithValue 私有键约定',
        detail: '使用 `type traceKey struct{}` 作为键，避免裸字符串冲突；只放 trace/metadata，不放业务核心参数。',
      },
    ],
    variants: [
      {
        title: 'WithTimeout 触发超时并用 errors.Is 判定原因',
        scenario: '下游查单耗时超过 20ms 预算时及时退出，并把超时错误和主动取消区分开。',
        code: `package main

import (
	"context"
	"errors"
	"fmt"
	"time"
)

func main() {
	ctx, cancel := context.WithTimeout(context.Background(), 20*time.Millisecond)
	defer cancel()

	timer := time.NewTimer(500 * time.Millisecond)
	defer timer.Stop()

	select {
	case <-timer.C:
		fmt.Println("query finished")
	case <-ctx.Done():
		fmt.Println("deadline exceeded:", errors.Is(ctx.Err(), context.DeadlineExceeded))
		fmt.Println(ctx.Err())
	}
}`,
        output: 'deadline exceeded: true\ncontext deadline exceeded',
        explanation: [
          '预算 20ms 到期后 `ctx.Done()` 先关闭，`ctx.Err()` 返回 `context.DeadlineExceeded`。',
          '`defer timer.Stop()` 和 `defer cancel()` 成对收尾，避免模拟定时器或上下文节点在提前退出后残留。',
        ],
        takeaway: '对外请求必须挂超时边界，并在分支判断里用 `errors.Is` 识别具体取消原因。',
      },
      {
        title: '私有键隔离 WithValue 与 WithoutCancel 独立收尾',
        scenario: 'HTTP 请求被取消后，后台仍需记录带 `traceID` 的审计日志，不能随请求一并被截断。',
        code: `package main

import (
	"context"
	"fmt"
)

type traceKey struct{}

func main() {
	base := context.WithValue(context.Background(), traceKey{}, "req-7")
	ctx, cancel := context.WithCancel(base)
	cancel()

	auditCtx := context.WithoutCancel(ctx)
	fmt.Println("parent err:", ctx.Err())
	fmt.Println("audit err:", auditCtx.Err())
	fmt.Println("trace id:", auditCtx.Value(traceKey{}))
}`,
        output: 'parent err: context canceled\naudit err: <nil>\ntrace id: req-7',
        explanation: [
          '`type traceKey struct{}` 是未导出的零大小类型，其他包即使定义了同名字符串也无法覆盖它。',
          '`context.WithoutCancel(ctx)` 生成的新上下文不再跟随 `ctx` 取消（`Err()` 为 `<nil>`），但仍能沿链路读出 `traceKey{}` 对应的值。',
        ],
        takeaway: '异步审计等“收尾不能半途中断”的工作用 `WithoutCancel` 接力，再视需要单独套一层 `WithTimeout`。',
      },
    ],
    commonErrors: [
      {
        title: '创建 WithTimeout 后忘记调用 defer cancel()',
        wrongCode: `func query(parent context.Context) error {
	ctx, _ := context.WithTimeout(parent, 5*time.Second)
	return callDB(ctx) // 10ms 就成功返回，定时器仍挂在父 ctx 上
}`,
        errorOrResult: '高并发下父 ctx 子节点与定时器对象堆积，内存持续上涨',
        why: '忽略 `cancel` 函数会使子上下文一直挂载到 `5s` 到期或父上下文结束才释放。',
        fixCode: `func query(parent context.Context) error {
	ctx, cancel := context.WithTimeout(parent, 5*time.Second)
	defer cancel()
	return callDB(ctx)
}`,
        fixNote: '任何 `WithCancel` / `WithTimeout` / `WithDeadline` 返回后立刻写 `defer cancel()`，`go vet` 的 `lostcancel` 也能帮查。',
      },
      {
        title: '使用裸字符串作为 WithValue 的键',
        wrongCode: `ctx := context.WithValue(parent, "trace", "req-7")
// 其他包也写了 "trace"，静默覆盖原值`,
        errorOrResult: '日志链路 ID 莫名被篡改，难以定位冲突源头',
        why: '`context.WithValue` 按键的动态类型与值判等，不同包传相同的 `string` 字面量会命中同一个槽位。',
        fixCode: `type traceKey struct{}
ctx := context.WithValue(parent, traceKey{}, "req-7")`,
        fixNote: '改用包内私有结构体类型做键，并对外只暴露强类型的 `WithTraceID` / `TraceIDFrom` 辅助函数。',
      },
    ],
    checks: [
      {
        id: 'go-adv-11-1',
        kind: 'choice',
        prompt: '使用 `context.WithTimeout` 创建的子上下文，在超时到期之前被提前调用了 `cancel()`，此后 `ctx.Err()` 返回什么？',
        options: [
          '`context.DeadlineExceeded`',
          '`context.Canceled`',
          '`nil`（因为未到期）',
          '会触发 `panic`',
        ],
        answer: '`context.Canceled`',
        explain: '主动取消先于超时发生，`ctx.Err()` 固定记录最先触发的终止原因，即 `context.Canceled`。',
      },
      {
        id: 'go-adv-11-2',
        kind: 'predict',
        prompt: '父 `ctx` 携带着私有键 `traceKey{}` 的值 `"req-7"` 且已调用 `cancel()`，派生 `auditCtx := context.WithoutCancel(ctx)` 后，`auditCtx.Err()` 和 `auditCtx.Value(traceKey{})` 分别是？',
        answer: '<nil> 和 req-7',
        explain: '`context.WithoutCancel` 会切断取消与截止时间传播，同时保留上游的 `Value` 查询链。',
      },
    ],
    practices: [
      {
        level: '改错调试',
        prompt: '一段 HTTP Handler 用 `context.WithTimeout` 却没接 `cancel` 返回值，还把必选的 `orderID` 放进 `context.WithValue(ctx, "orderID", id)` 传给 Service。说明两处问题并给出改写要点。',
        hint: '对照 `lostcancel` 泄漏风险和函数签名可读性。',
        answer: '① 补上 `ctx, cancel := ...` 并紧跟 `defer cancel()`，避免超时节点泄漏；② 把 `orderID string` 挪回 `Service.GetOrder(ctx context.Context, orderID string)` 显式参数，仅在 `WithValue` 中保留 `traceID` 等元数据并使用私有键类型。',
        verifyCriteria: ['`go vet ./...` 无 `lostcancel` 告警', 'Service 方法显式声明必选业务参数'],
      },
      {
        level: '动手编写',
        prompt: '编写 `waitOrder(parent context.Context, work <-chan string, limit time.Duration) (string, error)`：在函数内叠加超时预算并用 `select` 监听 `work` 与 `ctx.Done()`，分别测出主动取消返回 `context.Canceled`、超时返回 `context.DeadlineExceeded`。',
        hint: '派生 `ctx, cancel := context.WithTimeout(parent, limit)` 并 `defer cancel()`。',
        answer: '`select` 命中 `res := <-work` 返回 `(res, nil)`，命中 `<-ctx.Done()` 返回 `("", ctx.Err())`；测试中用 `errors.Is` 分别断言两种错误。',
        verifyCriteria: ['执行 `go test -race -count=1 ./...` 通过', '覆盖正常返回、主动取消与超时三条分支'],
      },
    ],
    verifyCommand: 'go run -race main.go',
  },
};

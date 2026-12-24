import { applyCourseEnrichment } from './enrich';
import { goBasics } from './go-basics';
import { goMod1Enrich, goMod1Lab } from './go-enrich/mod1';
import { goMod2Enrich, goMod2Lab } from './go-enrich/mod2';
import { goMod3Enrich, goMod3Lab } from './go-enrich/mod3';
import { goMod4Enrich, goMod4Lab, goSetup } from './go-enrich/mod4';
import { DEFAULT_OVERVIEW_META, type LearningCourse } from './types';
import { videoPart, videoUrl } from './videos';

export const GO_PROGRESS_STORAGE_KEY = 'ol:learn:go:v1';
export const GO_MAIN_VIDEO_URL = videoUrl('goDetail');
export const GO_GIN_VIDEO_URL = videoUrl('gin');

const baseGoCourse: LearningCourse = {
  slug: 'go',
  codeLanguage: 'go',
  languageLabel: 'Go',
  storageKey: GO_PROGRESS_STORAGE_KEY,
  basics: goBasics,
  pageTitle: 'Go 零基础入门与进阶 · 编程学习',
  pageDescription:
    '从第一个 Go 程序开始，跟着一张小票学习变量、判断、循环、数组、切片、map、结构体和函数，再读 net/http 与 Gin 项目。',
  overview: {
    ...DEFAULT_OVERVIEW_META,
    title: 'Go 语言惯用法、net/http 与 Gin 阅读自测',
    deck: '先读切片、接口、错误返回和并发取消，再用标准库 net/http 与 Gin 分别读一遍订单查询。对照两种写法，找出路由匹配、参数转换和错误返回的位置。',
    background: '语言核心 + net/http + Gin',
    goal: '能够顺畅阅读常见 Go 后端服务（先读懂标准库 net/http，再读懂 Gin 路由与中间件链），并识别数据竞争、goroutine 泄漏和 typed-nil 接口陷阱。',
    boundaries: [
      '先理解标准库 `net/http` 的 `Handler`、`ServeMux` 与请求上下文，再切入 Gin；Gin 本质上是建立在 `net/http` 之上的路由与中间件增强层。',
      '点击知识点下方的视频，可以在本页对照代码阅读。旧版 `GOPATH` 或早期工程配置请结合 Go Modules 与 `go.dev` / `pkg.go.dev` 官方文档理解。',
      '并发代码先找谁启动任务、谁发出取消信号、谁等待结束。可用 `-race` 检查实际运行路径中的数据竞争。',
      '本页题库为结合官方文档与公开题单整理改编和补充的自测要点，供口答自测核对，不代表任何特定公司的真题或频率统计。',
    ],
  },
  mainVideoLabel: 'Bilibili 课程 · Go 语言核心',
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
  roadmapHeading: '进阶课',
  roadmapMeta: '勾选完成状态自动保存在本机浏览器',
  modules: [
    {
      id: 'go-mod-1',
      title: '模块一 · 读写订单和处理错误',
      focus: '先把订单转成 JSON，再追踪一次修改会影响哪些值，最后把容易出错的情况写成测试。',
      checkpoint: {
        title: '结构体、切片和错误',
        criteria: [
          '能解释订单里的字段为什么没有出现在 JSON 中。',
          '能预测追加元素会不会改动原切片，以及缺失的 map 键会返回什么。',
          '能检查一个接口是否真的为空，并识别包装后的错误。',
        ],
      },
      topics: [
        {
          id: 'go-01',
          code: 'GO-01',
          title: '包、导出字段与 JSON',
          problem: '订单里有两个字段，为什么转成 JSON 只剩一个？',
          summary: '一个 Go 包由同目录下对应的源文件组成。包外只能直接访问首字母大写的导出字段。`json.Marshal` 在另一个包里工作，能读到 `ID`，读不到 `note`。字段后的标签把导出名 `ID` 映射成 JSON 里的小写 `id`。读项目时再从 `go.mod` 找到模块路径，就能分清哪些导入来自本项目。',
          proficiency: '必会',
          contexts: ['项目常见', '面试常问'],
          pitfall: '给未导出的字段加标签也不能让它出现在 JSON 里。把字段改成大写前，确认这项信息可以给调用方看。',
          codeExample: {
            language: 'go',
            caption: '导出订单给客户端',
            code: `package main

import (
    "encoding/json"
    "fmt"
)

type Order struct {
    ID   int    \`json:"id"\`
    note string
}

func main() {
    o := Order{ID: 42, note: "gift"}
    data, err := json.Marshal(o)
    if err != nil {
        fmt.Println(err)
        return
    }
    fmt.Println(string(data))
}`,
            output: '{"id":42}',
          },
          videoLinks: [
            videoPart('go', 17, '结构体字段可见性和 JSON'),
            videoPart('go', 19, '包的组织方式'),
          ],
          exercise: '把两处 `note` 改为 `Note`。再运行会多出什么？',
          answer: '输出 `{"id":42,"Note":"gift"}`。没有标签时使用字段原名，想输出小写的 `note` 可以参照 `ID` 添加标签。',
          tasks: ['打开一个 Go 仓库查看 `go.mod`、`cmd/` 与 `internal/` 划分', '识别结构体字段大写导出与 JSON tag 的关系'],
          questions: ['Q1', 'Q2'],
        },
        {
          id: 'go-02',
          code: 'GO-02',
          title: '零值和指针接收者',
          problem: '调用一次方法，怎样让原订单保留新的付款状态？',
          summary: '没有显式赋值的 `Status` 从字符串的零值 `""` 开始。`&o` 取出这笔订单的地址，方法名左侧的 `(o *Order)` 表示方法通过地址操作原订单。调用结束后，在 `main` 里也能读到改过的值。',
          proficiency: '必会',
          contexts: ['面试常问', '项目常见'],
          pitfall: '值接收者只拿到浅拷贝。重写 `o.Status` 不影响原结构体，但修改共享切片中的元素会被调用方看到。',
          codeExample: {
            language: 'go',
            caption: '给同一笔订单标记付款',
            code: `package main

import "fmt"

type Order struct {
    ID     int
    Status string
}

func (o *Order) MarkPaid() { o.Status = "paid" }

func main() {
    o := Order{ID: 42}
    p := &o
    p.MarkPaid()
    fmt.Println(o.Status)
}`,
            output: 'paid',
          },
          videoLinks: [videoPart('go', 15, '方法和接收者')],
          exercise: '把 `(o *Order)` 改成 `(o Order)`，别改调用处。最后还能看到 `paid` 吗？',
          answer: '会打印空行。值接收者拿到一份结构体副本，写入的是副本的 `Status`。',
          tasks: ['对比同一结构体上 `func (u User)` 与 `func (u *User)` 修改字段的行为', '检查常用标准库类型（如 `sync.Mutex`）的零值可用性'],
          questions: ['Q3', 'Q4'],
        },
        {
          id: 'go-03',
          code: 'GO-03',
          title: '切片的长度、容量与共享',
          problem: '往子切片里追加 99，为什么原来的 3 消失了？',
          summary: '`base[:2]` 只让你看到前两个数，长度是 2。它仍能向后使用原数组的四个位置，所以容量是 4。追加第 3 个元素时还有空位，`append` 就把 99 写进了原数组的下标 2。两个切片的长度不同，但都能读到这次写入。',
          trace: {
            columns: ['操作', '子切片能看到的值', '原数组下标 2'],
            rows: [
              ['取前两项', '1、2', '3'],
              ['追加 99', '1、2、99', '99'],
            ],
          },
          proficiency: '必会',
          contexts: ['面试常问', '项目常见', '深入追问'],
          pitfall: '如果两个切片从一开始就要各自修改，先用 `slices.Clone` 复制元素。元素本身含指针时，指针指向的数据仍然共享。',
          codeExample: {
            language: 'go',
            caption: '先看长度和容量，再看两份数据',
            code: `package main

import "fmt"

func main() {
    base := []int{1, 2, 3, 4}
    sub := base[:2]
    fmt.Println(len(sub), cap(sub))
    sub = append(sub, 99)
    fmt.Println(sub)
    fmt.Println(base)
}`,
            output: '2 4\n[1 2 99]\n[1 2 99 4]',
          },
          videoLinks: [videoPart('goDetail', 14, '切片')],
          exercise: '把 `base[:2]` 换成 `base[:2:2]`。最后一行会打印什么？',
          answer: '`[1 2 3 4]`。最后一个 2 把容量也限制到 2，追加时必须换到新数组。追加前直接写 `sub[0]` 仍会改到原数组。',
          tasks: ['把 `sub` 改成 `base[:2:2]`，分别试验追加和改写 `sub[0]`。再用 `slices.Clone` 复制后对照结果', '理解 `nil` slice 与空 slice 在 JSON 序列化时的差异（`null` vs `[]`）'],
          questions: ['Q5', 'Q6', 'Q35'],
        },
        {
          id: 'go-04',
          code: 'GO-04',
          title: '用两个返回值检查 map',
          problem: '订单状态是空字符串，还是根本没有这张订单？',
          summary: '`orders[id]` 查不到键时会给出值类型的零值，这里就是空字符串。等号左边多写一个变量 `ok`，就能同时知道键是否存在。先看第二列的真假，再决定第一列的内容有没有意义。',
          proficiency: '必会',
          contexts: ['面试常问', '项目常见'],
          pitfall: '读取 `nil` map 会得到零值，直接写入会 panic。用 `make` 或字面量初始化。无同步的并发读写属于数据竞争，即使某次运行没有报错也不安全。',
          codeExample: {
            language: 'go',
            caption: '分别查找 42 和 99 号订单',
            code: `package main

import "fmt"

func main() {
    orders := map[int]string{42: ""}
    for _, id := range []int{42, 99} {
        status, ok := orders[id]
        fmt.Printf("%q %t\\n", status, ok)
    }
}`,
            output: '"" true\n"" false',
          },
          videoLinks: [videoPart('go', 9, 'map 的读写')],
          exercise: '加入 `orders[99] = "paid"` 后，第二行的两个值会怎样变？',
          answer: '会打印 `"paid" true`。如果写入空字符串，结果是 `"" true`，也能和原来的缺失状态区分开。',
          tasks: ['用 `for _, r := range s` 区分字节长度 `len(s)` 与字符数 `utf8.RuneCountInString(s)`', '检查代码里对共享 map 是否加了 `sync.RWMutex` 或 `sync.Map`'],
          questions: ['Q7', 'Q8'],
        },
        {
          id: 'go-05',
          code: 'GO-05',
          title: '接口里的类型和值',
          problem: '同一个空指针，装进 `error` 后为什么不等于 `nil`？',
          summary: '只要实现了 `Error() string` 方法，`*MyError` 就可以赋给 `error`。第一行变量 `p` 是空指针。赋值给接口时，接口记下了具体类型 `*MyError` 和指针值 `nil`。只有具体类型和值都为空，接口才等于 `nil`。',
          trace: {
            columns: ['变量', '接口里的动态类型', '等于 nil 吗'],
            rows: [
              ['指针 p', '还没有装进接口', '是'],
              ['err = p', '*MyError', '否'],
              ['err = nil', '无', '是'],
            ],
          },
          proficiency: '必会',
          contexts: ['面试常问', '项目常见', '深入追问'],
          pitfall: '排查时可以打印 `fmt.Printf("%T", err)` 查看动态类型。只看打印出的错误文本，很难确定接口里装了什么。',
          codeExample: {
            language: 'go',
            caption: '先比较指针，再比较接口',
            code: `package main

import "fmt"

type MyError struct{}

func (*MyError) Error() string { return "failed" }

func main() {
    var p *MyError
    var err error = p
    fmt.Println(p == nil, err == nil)
}`,
            output: 'true false',
          },
          videoLinks: [videoPart('goDetail', 22, '接口中的类型和值')],
          exercise: '保留 `p`，把第二个声明改成 `var err error`。结果会变成什么？',
          answer: '`true true`。没有给接口赋具体类型，它保留了零值。函数确认成功时，直接返回 `nil` 可以避免这个问题。',
          tasks: ['读懂业务代码里“在消费方定义小接口”的做法', '排查函数返回自定义错误指针时是否可能触发 typed-nil'],
          questions: ['Q9', 'Q10', 'Q36'],
        },
        {
          id: 'go-06',
          code: 'GO-06',
          title: '包装错误与延迟执行',
          problem: '错误信息加了订单号，上层还能认出“订单不存在”吗？',
          summary: '查 99 号订单时，`%w` 给原错误加上编号，同时保留原错误。函数离开前先执行 `defer` 登记的打印，回到 `main` 才轮到 `errors.Is` 沿着包装层找 `ErrNotFound`。所以你会先读到完成日志，再读到业务提示。',
          proficiency: '必会',
          contexts: ['面试常问', '项目常见', '深入追问'],
          pitfall: '用 `==` 判断被包装过的错误会失败（应使用 `errors.Is`）；在循环体内直接 `defer f.Close()` 会延迟到整个外层函数返回才释放资源。',
          codeExample: {
            language: 'go',
            caption: '给查单错误补上编号',
            code: `package main

import (
    "errors"
    "fmt"
)

var ErrNotFound = errors.New("order not found")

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
            output: 'done: 99\nnot found',
          },
          videoLinks: [videoPart('goDetail', 11, 'defer')],
          exercise: '把 `loadOrder(99)` 改成 `loadOrder(42)`，两行输出的先后会变吗？',
          answer: '先打印 `done: 42`，再打印 `paid`。成功返回也会执行已登记的 `defer`。',
          tasks: ['追踪一条业务链路中错误如何用 `%w` 包装并在顶层转换为 HTTP 响应', '验证 `defer` 参数是在注册时求值而非执行时求值'],
          questions: ['Q11', 'Q12', 'Q13', 'Q14'],
        },
        {
          id: 'go-07',
          code: 'GO-07',
          title: '用一张表验证泛型函数',
          problem: '怎样用一份查找逻辑，同时检查订单号和状态？',
          summary: '`T` 代表一组输入所用的类型，`comparable` 保证能用 `==` 比较。编译器从参数推断本次比较的是数字还是文字。表里每行用 `got` 保存实际结果，用 `want` 记录预期，循环逐行核对。',
          proficiency: '熟悉',
          contexts: ['项目常见'],
          pitfall: '表里既要有能找到的值，也要有找不到的值。否则即使把函数改成始终返回真，测试也可能全过。',
          codeExample: {
            language: 'go',
            caption: 'Go 1.18+ · 两个用例共用一个函数',
            code: `package main

import "fmt"

func has[T comparable](items []T, target T) bool {
    for _, value := range items {
        if value == target {
            return true
        }
    }
    return false
}

func main() {
    tests := []struct{ got, want bool }{
        {has([]int{41, 42}, 42), true},
        {has([]string{"paid"}, "new"), false},
    }
    for _, test := range tests {
        fmt.Println(test.got == test.want)
    }
}`,
            output: 'true\ntrue',
          },
          videoLinks: [videoPart('go', 27, '单元测试')],
          exercise: '把第二行用例的 `false` 改成 `true`，哪行会失败？',
          answer: '第二行打印 `false`。实际结果仍然是找不到，改错的是预期值。放进测试文件时，可以用 `t.Errorf` 报告具体失败的用例。',
          tasks: ['读懂一个使用 `tests := []struct{...}` 的表驱动测试', '了解泛型仅用于减少真正重复的类型抽象，避免过度泛型化'],
          questions: ['Q15', 'Q16'],
        },
      ],
    },
    {
      id: 'go-mod-2',
      title: '模块二 · 启动、等待和取消任务',
      focus: '从启动一个后台任务开始，依次处理结果传递、同时写入和用户取消请求。',
      checkpoint: {
        title: '并发任务如何结束',
        criteria: [
          '能指出谁创建任务，谁等待完成，谁负责关闭通道。',
          '能说明给计数器加锁和等待所有任务结束分别解决什么问题。',
          '能画出正常返回和取消请求时的两条执行路径。',
        ],
      },
      topics: [
        {
          id: 'go-08',
          code: 'GO-08',
          title: '等待 goroutine 完成',
          problem: '后台刚开始查单，主程序就退出了怎么办？',
          summary: '`go` 让匿名函数独立运行。主函数执行到 `<-done` 时会等在那里，直到后台任务打印完并关闭通道。因此两条日志的顺序有了保证，机器快慢不会影响这个顺序。',
          proficiency: '必会',
          contexts: ['面试常问', '项目常见', '深入追问'],
          pitfall: '随意 `go func(){...}()` 却没有取消信号或等待机制，请求结束后 goroutine 仍阻塞在 channel 或 I/O 上造成内存泄漏。',
          codeExample: {
            language: 'go',
            caption: '用完成信号安排先后',
            code: `package main

import "fmt"

func main() {
    done := make(chan struct{})
    go func() {
        fmt.Println("order 42")
        close(done)
    }()
    <-done
    fmt.Println("finished")
}`,
            output: 'order 42\nfinished',
          },
          videoLinks: [videoPart('goDetail', 27, '创建 goroutine')],
          exercise: '删掉单独一行的 `<-done`，第一行还能保证出现吗？',
          answer: '不能。`main` 返回时程序就结束，后台任务可能还没来得及打印。固定等一秒也无法保证它完成。',
          tasks: ['画出一个请求派生并发子任务后的正常返回与超时退出路径', '检查 goroutine 内部是否需要 `recover` 防止未捕获 panic 拖垮整个进程'],
          questions: ['Q17', 'Q18'],
        },
        {
          id: 'go-09',
          code: 'GO-09',
          title: '用 select 等待结果或取消',
          problem: '查单结果和取消信号，先等哪一个？',
          summary: '`select` 同时观察两个通道。此处结果通道已经收到一条消息，取消信号还没发出，只有第一个分支能走。容量 1 让这条消息在接收之前就能放进去。实际请求里，两条消息常常由不同任务发出。',
          trace: {
            columns: ['结果已到', '取消已发出', '会走哪个分支'],
            rows: [
              ['是', '否', '接收结果'],
              ['否', '是', '处理取消'],
              ['是', '是', '任选其一'],
              ['否', '否', '继续等待'],
            ],
          },
          proficiency: '必会',
          contexts: ['面试常问', '项目常见', '深入追问'],
          pitfall: '重复关闭 channel 或向已关闭 channel 发送会 panic；向 `nil` channel 发送或接收会永久阻塞。',
          codeExample: {
            language: 'go',
            caption: '让一个通道先就绪',
            code: `package main

import (
    "context"
    "fmt"
)

func main() {
    ctx, cancel := context.WithCancel(context.Background())
    defer cancel()
    ch := make(chan string, 1)
    ch <- "order-42:paid"

    select {
    case result := <-ch:
        fmt.Println(result)
    case <-ctx.Done():
        fmt.Println(ctx.Err())
    }
}`,
            output: 'order-42:paid',
          },
          videoLinks: [
            videoPart('goDetail', 28, '通道'),
            videoPart('goDetail', 32, 'select'),
          ],
          exercise: '用 `cancel()` 替换发送结果的那一行，哪一个分支会执行？',
          answer: '第二个分支会打印 `context canceled`。如果既发送结果又发出取消，两个分支都就绪，不能依赖书写顺序预测选择。',
          tasks: ['用 `select` 组合结果通道与 `ctx.Done()`', '依次读出已关闭 channel 的缓冲值，观察何时出现 `ok == false`。再对照打开且没有发送者的空 channel'],
          questions: ['Q19', 'Q20'],
        },
        {
          id: 'go-10',
          code: 'GO-10',
          title: '等到结束与互斥写入',
          problem: '两个任务都给计数器加一，怎样确保最后看到 2？',
          summary: '启动前，`wg.Add(2)` 记录要等两个任务。每个任务先拿到锁，再读写计数器。每次只有一个任务能进入这段代码。`defer` 按登记的逆序执行，先解锁，再报告完成。`Wait` 等到两次完成信号都收到才打印。',
          proficiency: '熟悉',
          contexts: ['面试常问', '项目常见'],
          pitfall: '把 `wg.Add(1)` 写在 goroutine 内部导致 `wg.Wait()` 抢先返回；持锁期间执行慢 HTTP 调用拖死吞吐。',
          codeExample: {
            language: 'go',
            caption: '分别保护写入和读取的时机',
            code: `package main

import (
    "fmt"
    "sync"
)

func main() {
    var mu sync.Mutex
    var wg sync.WaitGroup
    count := 0
    wg.Add(2)
    for i := 0; i < 2; i++ {
        go func() {
            defer wg.Done()
            mu.Lock()
            defer mu.Unlock()
            count++
        }()
    }
    wg.Wait()
    fmt.Println(count)
}`,
            output: '2',
          },
          videoLinks: [videoPart('go', 25, '并发同步与锁')],
          exercise: '只删除 `wg.Wait()`，保留两次加锁，最后的读取还安全吗？',
          answer: '不安全。主函数可能在写入之前或写入时就读了计数器。锁保护两个写入者，等待则保证最后一次读取发生在两个任务完成之后。',
          tasks: ['确认 `defer mu.Unlock()` 与 `wg.Add(1)` 的正确放置位置', '在测试里理解 `go test -race` 能抓到什么、不能抓到什么（如未覆盖的分支）'],
          questions: ['Q21', 'Q22'],
        },
        {
          id: 'go-11',
          code: 'GO-11',
          title: '沿调用链传递取消信号',
          problem: '用户关掉页面，下游怎样知道查单可以停了？',
          summary: '把一次请求的上下文传给下游。调用 `cancel()` 后，上下文的 `Done()` 通道会关闭，等待它的代码就能继续并从 `Err()` 读出原因。这里用主动取消模拟请求结束。实际工作需要下游检查信号或调用支持上下文的函数。',
          proficiency: '必会',
          contexts: ['面试常问', '项目常见', '深入追问'],
          pitfall: '忘记调用 `defer cancel()` 导致定时器/子节点泄漏；把业务必选参数塞进 `WithValue` 破坏类型安全。',
          codeExample: {
            language: 'go',
            caption: '观察取消前后的状态',
            code: `package main

import (
    "context"
    "fmt"
)

func main() {
    ctx, cancel := context.WithCancel(context.Background())
    fmt.Println(ctx.Err())
    cancel()
    <-ctx.Done()
    fmt.Println(ctx.Err())
}`,
            output: '<nil>\ncontext canceled',
          },
          videoLinks: [videoPart('goContext', 2, '用 WithCancel 取消任务')],
          exercise: '把 `cancel()` 改成 `defer cancel()`，程序能走到最后一行吗？',
          answer: '这个例子会卡在接收处并因死锁退出。唯一能取消的代码要等函数返回，函数却在等待取消。实际项目中可以由上游取消，或设置超时。',
          tasks: ['追踪一个 HTTP 请求的 `r.Context()` 如何传入 Service、DB 与下游 HTTP Client', '识别什么时候不该直接透传请求 `ctx`（例如需独立收尾的异步审计写入）'],
          questions: ['Q23', 'Q24'],
        },
      ],
    },
    {
      id: 'go-mod-3',
      title: '模块三 · 用标准库 `net/http` 查订单',
      focus: '分别扮演服务器和调用方，观察编号怎么从网址进入处理函数，结果又怎么变回订单数据。',
      checkpoint: {
        title: '请求从发出到返回',
        criteria: [
          '能用 Go 1.22 或更新版本注册带有订单编号的路由。',
          '能在中间件中指出开始计时和写入日志的两处位置。',
          '能找到客户端设置超时、检查状态和关闭响应体的代码。',
        ],
      },
      topics: [
        {
          id: 'go-12',
          code: 'GO-12',
          title: '用标准库读一条查询路由',
          problem: '网址最后写 42、99 或 abc，为什么会得到三种响应？',
          summary: '先按请求方法和路径找到处理函数。`PathValue("id")` 取出的是文字，`Atoi` 尝试把它变成整数。转换失败就返回 400。能转换但查不到时返回 404。只有 42 会走到最后，写入订单的 JSON。',
          proficiency: '必会',
          contexts: ['项目常见', '面试常问'],
          pitfall: '因为请求并发跑在不同 goroutine 中，挂载在 Handler 结构体上的可变状态必须保证并发安全。',
          codeExample: {
            language: 'go',
            caption: 'Go 1.22+ · 注册 net/http 路由',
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
})`,
            effect: 'GET /orders/42 返回 200 和已付款订单。改成 /99 返回 404，改成 /abc 返回 400。',
          },
          videoLinks: [videoPart('goHttp', 169, '用标准库搭建 HTTP 服务')],
          exercise: '访问 `/orders/042` 会走到哪个分支？',
          answer: '返回 200。`Atoi` 按十进制把字符串 `042` 转成整数 42，通过了两次判断。',
          tasks: ['写出一个最小 `http.Handler` 并注册到自定义 `http.NewServeMux()`', '了解 Go 1.22+ `ServeMux` 支持方法与路径参数模式（需留意项目 `go.mod` 版本）'],
          questions: ['Q25', 'Q26'],
        },
        {
          id: 'go-13',
          code: 'GO-13',
          title: '让中间件包住一次请求',
          problem: '日志为什么能记录业务处理用掉的时间？',
          summary: '`logging` 接收一个处理器，再返回一个新的处理器。请求先记下开始时刻，在 `next.ServeHTTP` 进入查单逻辑，等它返回才执行日志。看见嵌套时，把调用 `next` 的那行当作分界点，分别读它之前和之后发生的事。',
          proficiency: '必会',
          contexts: ['项目常见'],
          pitfall: '鉴权失败写入 401 响应后忘记 `return`，导致继续调用 `next.ServeHTTP` 产生重复写入或越权执行。',
          codeExample: {
            language: 'go',
            caption: '给上一节的 mux 套上 logging(mux)',
            code: `func logging(next http.Handler) http.Handler {
    return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
        start := time.Now()
        next.ServeHTTP(w, r)
        log.Printf("%s %s %s", r.Method, r.URL.Path, time.Since(start))
    })
}`,
            effect: '请求正常返回后，会出现类似 GET /orders/42 2ms 的记录。耗时由本次请求决定。',
          },
          videoLinks: [videoPart('gin', 18, '在 Gin 中看中间件的执行顺序')],
          exercise: '把打印移到调用 `next` 之前，日志还能反映实际查单耗时吗？',
          answer: '不能。此时计时只包含前面的准备工作，真正查单的代码还没有开始执行。',
          tasks: ['手动串联两个中间件并画出请求进出顺序', '检查 `w.WriteHeader` 调用顺序（响应头必须在写状态码之前设置）'],
          questions: ['Q26'],
        },
        {
          id: 'go-14',
          code: 'GO-14',
          title: '给 HTTP 请求设定边界',
          problem: '服务返回了响应，为什么还要检查状态码再读 JSON？',
          summary: '复用同一个客户端，`Timeout` 限制一次请求花费的总时间。网络失败时直接返回错误。只要拿到了响应，就登记关闭响应体。404 也属于一次成功到达服务器的 HTTP 交换，所以要先判断状态码，最后才按订单结构解码。',
          proficiency: '必会',
          contexts: ['面试常问', '项目常见', '深入追问'],
          pitfall: '读取和关闭响应体是两件事。需要复用 HTTP/1.x 连接时，通常要把响应体读到末尾并关闭。',
          codeExample: {
            language: 'go',
            caption: '请求上一节的订单服务',
            code: `var client = &http.Client{Timeout: 3 * time.Second}

func status(url string) (string, error) {
    resp, err := client.Get(url)
    if err != nil {
        return "", err
    }
    defer resp.Body.Close()
    if resp.StatusCode != http.StatusOK {
        return "", fmt.Errorf("HTTP %d", resp.StatusCode)
    }
    var order struct {
        Status string \`json:"status"\`
    }
    err = json.NewDecoder(resp.Body).Decode(&order)
    return order.Status, err
}`,
            effect: '传入完整的 42 号订单地址时得到 paid。99 号订单得到 HTTP 404 错误，不会把错误页当订单解析。',
          },
          videoLinks: [
            videoPart('goHttp', 172, '响应体关闭与 EOF'),
            videoPart('goDetail', 25, '结构体标签与 JSON'),
          ],
          exercise: '服务返回 200，但正文是 `{"status":123}`，会在哪里发现问题？',
          answer: '解码时会返回类型错误。数字不能直接写进字符串字段。调用方先看错误，再决定能否使用状态。',
          tasks: ['排查项目是否显式设置了 `ReadHeaderTimeout`、`ReadTimeout`、`WriteTimeout`、`IdleTimeout`', '追踪进程收到 `SIGTERM` 后如何调用 `srv.Shutdown(ctx)`'],
          questions: ['Q27', 'Q28'],
        },
      ],
    },
    {
      id: 'go-mod-4',
      title: '模块四 · 用 Gin 处理订单请求',
      focus: '用 Gin 重写同一条路由，接收提交的数量，并从三条日志判断哪一步最慢。',
      checkpoint: {
        title: '从路由读到日志',
        criteria: [
          '能找到路径参数，区别格式错误和订单不存在。',
          '能解释后台任务为何只需要一份路径副本，并验证数量为 0 时的响应。',
          '能从三层耗时中算出每一层新增的开销。',
        ],
      },
      topics: [
        {
          id: 'go-15',
          code: 'GO-15',
          title: '在 Gin 里找回同一条路由',
          problem: '换成 Gin，怎样找到取编号、查订单、发响应的三行？',
          summary: '`r.GET` 将路径交给处理函数，`:id` 表示路径中的可变部分。`c.Param("id")` 对应第 12 节的 `r.PathValue("id")`，拿到的仍是文字。两次判断沿用之前的规则，最后由 `c.JSON` 一次写出状态码和数据。',
          proficiency: '必会',
          contexts: ['项目常见', '面试常问'],
          pitfall: '`c.Abort()` 会跳过剩余处理器，当前函数仍继续执行。拒绝请求后若要立即退出，还要写 `return`。',
          codeExample: {
            language: 'go',
            caption: 'Gin · 注册订单查询',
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
})`,
            effect: '请求 /orders/42、/orders/99、/orders/abc，状态码依次是 200、404、400。',
          },
          videoLinks: [
            videoPart('gin', 17, '路由与路由组'),
            videoPart('gin', 18, '中间件'),
          ],
          exercise: '把路由参数改成 `:orderID`，却仍取 `c.Param("id")`，会走到哪里？',
          answer: '读不到同名参数，取到空字符串。`Atoi` 转换失败，返回 400。改名时要同时改注册和取值两处。',
          tasks: ['在项目中查找 `r.Group("/api/v1")` 并列出该组挂载的全部中间件', '对比 `gin.Default()` 默认附带的 Logger 与 Recovery 中间件'],
          questions: ['Q29', 'Q30'],
        },
        {
          id: 'go-16',
          code: 'GO-16',
          title: '请求结束后还要写日志',
          problem: '响应已经发出，后台任务还能用原来的 `gin.Context` 吗？',
          summary: 'Gin 会复用处理请求的上下文。这里在启动后台任务之前调用 `Copy()`，让它能从只读副本取出这一次的路径。若只用到路径，提前取出一个字符串再传给任务更简单。',
          proficiency: '必会',
          contexts: ['面试常问', '项目常见', '深入追问'],
          pitfall: '副本只用于读。不能在后台任务里用它补写响应，也不能据此假设原请求的取消信号失效。',
          codeExample: {
            language: 'go',
            caption: '在请求处理函数中记录审计路径',
            code: `cCp := c.Copy() // 只读副本，可在请求返回后安全读取
go func() {
    log.Println("audit path:", cCp.Request.URL.Path)
}()`,
            effect: '访问 /orders/42 后，后台日志记录 audit path: /orders/42。它可能晚于客户端收到响应的时刻。',
          },
          videoLinks: [videoPart('go', 23, 'goroutine 的启动和传参')],
          exercise: '只需要路径，怎样让后台函数完全不接触 Gin 上下文？',
          answer: '先取 `path := c.Request.URL.Path`，再写 `go log.Println("audit path:", path)`。启动时已确定要传给日志的字符串。',
          tasks: ['检查项目中有无异步 goroutine 捕获原始 `c *gin.Context`（正确做法是 `c.Copy()` 或提前提取纯数据）', '查看 `c.Next()` 前后代码如何构成洋葱调用链'],
          questions: ['Q31'],
        },
        {
          id: 'go-17',
          code: 'GO-17',
          title: '校验提交的数据',
          problem: '提交数量为 0 的订单，在哪一步拦住它？',
          summary: '`json` 标签把请求里的 `quantity` 对应到字段 `Quantity`。`ShouldBindJSON` 先读入整数，再按 `min=1` 检查下限。如果格式不对或数量小于 1，就写入 400 并立即退出，下面的成功响应不会再执行。',
          proficiency: '熟悉',
          contexts: ['项目常见'],
          pitfall: '`BindJSON` 失败会自动写 400 并 abort，混用自定义响应逻辑容易写出重复状态码或响应体。',
          codeExample: {
            language: 'go',
            caption: 'Gin · 检查购买数量',
            code: `type Input struct {
    Quantity int \`json:"quantity" binding:"min=1"\`
}

func preview(c *gin.Context) {
    var in Input
    if err := c.ShouldBindJSON(&in); err != nil {
        c.JSON(400, gin.H{"error": "invalid quantity"})
        return
    }
    c.JSON(200, gin.H{"quantity": in.Quantity})
}`,
            effect: '提交 {"quantity":0} 得到 400，提交 {"quantity":2} 得到 200 和数量 2。',
          },
          videoLinks: [videoPart('gin', 14, '参数绑定')],
          exercise: '如果请求是空对象 `{}`，整数没有赋值，会进入哪个分支？',
          answer: '`Quantity` 保持整数零值 0，仍然不满足下限，返回 400。需要分别提示缺失和 0 时，可以用指针字段再分别判断。',
          tasks: ['追踪一条写请求从 `ShouldBindJSON` 校验到 Service 返回错误再转为 JSON 的全路径', '检查是否屏蔽了内部 SQL/堆栈细节避免泄露给客户端'],
          questions: ['Q32'],
        },
        {
          id: 'go-18',
          code: 'GO-18',
          title: '顺着一笔慢请求找原因',
          problem: '同一次查单，三行耗时相加为什么比用户等待的时间还长？',
          summary: '从入口的处理函数读到业务层，再读到存取订单的数据层。每一层都在等下一层返回，因此外层耗时已经包含内层。先用请求编号把日志对应起来，再看每一层比它调用的下一层多花了多久。',
          proficiency: '熟悉',
          contexts: ['项目常见', '深入追问'],
          pitfall: '有并行调用时，多个子任务的耗时可能重叠。先核实调用顺序，再用相减的办法估算。',
          codeExample: {
            language: 'text',
            caption: '模拟日志 · 同一次请求，三层串行调用',
            code: `request=42  repository.Find  82ms
request=42  service.Get      90ms
request=42  handler.Show     96ms`,
            effect: '总计 96 ms。数据层占 82 ms，业务层另用 8 ms，入口层另用 6 ms。',
          },
          videoLinks: [videoPart('gin', 27, '项目结构拆分')],
          exercise: '如果只把数据层从 82 ms 降到 22 ms，其他开销不变，入口的耗时大约是多少？',
          answer: '约 36 ms。串行路径内省下的 60 ms 会体现在两层上游的日志里，但用户只少等一次 60 ms。',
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
      followUp: '假设有 `shop/internal/order/store.go`，那么 `shop/cmd/server` 和同级目录 `otherapp/api` 这两个包谁能导入它、谁会编译报错？决定这个边界的是哪一级目录？',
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
      prompt: '如何看出一个类型是否满足某个 Go 接口？',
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
      followUp: '调用 `os.Open` 后把返回的 `err` 直接用 `_` 忽略，编译器会报错吗？若把 `defer f.Close()` 写在了 `if err != nil` 前面会有什么风险？',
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
    { label: '▶ 刘丹冰：Go 核心教程', url: GO_MAIN_VIDEO_URL },
    { label: '▶ 七米老师：Go Web 与 Gin', url: GO_GIN_VIDEO_URL },
    { label: 'Go 官方 Gin 教程 ↗', url: 'https://go.dev/doc/tutorial/web-service-gin' },
    { label: 'net/http 官方文档 ↗', url: 'https://pkg.go.dev/net/http' },
  ],
  sidebarVideoNote: '按“语言核心 → net/http → Gin”顺序阅读，旧版工程配置请以当前 Go Modules 与 `-race` 实测为准。',
};

export const goCourse: LearningCourse = applyCourseEnrichment(baseGoCourse, {
  setup: goSetup,
  moduleLabs: {
    'go-mod-1': goMod1Lab,
    'go-mod-2': goMod2Lab,
    'go-mod-3': goMod3Lab,
    'go-mod-4': goMod4Lab,
  },
  topics: {
    ...goMod1Enrich,
    ...goMod2Enrich,
    ...goMod3Enrich,
    ...goMod4Enrich,
  },
});

import type { TopicEnrichment } from '../enrich';
import type { ModuleProjectLab } from '../types';

export const goMod1Lab: ModuleProjectLab = {
  title: '实验：构建订单编解码与测试最小模块',
  scenario:
    '把本模块七节的模块初始化、导出字段与 JSON 标签、指针接收者、`slices.Clone` 隔离、map `comma-ok`、避免 typed-nil、`errors.Is` 与表驱动测试合进同一个本地 Go 模块并完成验收。',
  steps: [
    '新建目录 `orderlab/`，执行 `go mod init orderlab` 生成 `go.mod`，再创建 `internal/order/` 存放仅本模块可导入的订单业务包。',
    '在 `internal/order/order.go` 定义 `Order`（含 `ID int`、`Status string`、`Coupon string`、`Tags []string` 的 JSON 标签与未导出 `secret string`），实现 `func (o *Order) MarkPaid()` 和用 `slices.Clone` 返回副本的 `func (o Order) TagsCopy() []string`。',
    '定义哨兵错误 `var ErrNotFound = errors.New("order not found")` 和使用 `make` 初始化 map 的 `Store`，实现 `Lookup(id int) (Order, error)`：用 `o, ok := s.orders[id]` 区分存在性，未命中返回 `fmt.Errorf("id=%d: %w", id, ErrNotFound)`，成功时显式返回 `o, nil`。',
    '实现 `Encode` 与 `Decode` 函数：空标签切片初始化为 `[]string{}` 以输出 `[]` 而非 `null`，确认未导出字段 `secret` 不出现在 JSON 输出中。',
    '编写 `internal/order/order_test.go`，用 `tests := []struct{...}` 与 `t.Run` 同时覆盖正反例：验证 JSON 往返、修改 `TagsCopy()` 不影响原订单、`errors.Is(err, ErrNotFound)` 匹配包装错误，以及成功路径 `err == nil` 且 `fmt.Sprintf("%T", err) == "<nil>"`。',
    '在 `orderlab/` 目录执行 `go test -v ./...` 与 `go vet ./...`，确认全部子测试通过且无标签或接收者误用告警。',
  ],
  verify:
    '`go test -v ./...` 全部子测试输出 `PASS` 且覆盖正反例，`go vet ./...` 退出码为 0；改写 `TagsCopy()` 不影响原订单 `Tags`；`Encode` 不含 `secret` 且空切片输出 `[]`；未命中查单可用 `errors.Is` 识别，成功路径 `err == nil` 为真。',
};

export const goMod1Enrich: Readonly<Record<string, TopicEnrichment>> = {
  'go-01': {
    goal: '掌握包内可见性、`internal/` 目录边界、导出字段与 JSON 结构体标签（`omitempty`、`json:"-"`）的协作规则。',
    deepExplanation: [
      'Go 按目录划分包，同一目录下的非测试 `.go` 文件共享包内作用域。跨包可见性只取决于标识符首字母大小写：大写导出，小写仅本包可见。仓库常把内部实现放进 `internal/` 目录，编译器强制禁止模块树外代码导入其中的包。',
      '`encoding/json` 位于标准库独立包中，它通过反射读写字段，同样受导出规则约束，因此看不见 `note` 这类小写字段。结构体标签（如 `json:"id"`）只改变已导出字段的 JSON 键名，不能绕过未导出限制，也避免无意间把私有信息暴露给调用方。',
      '常用标签选项有 `omitempty`（零值时省略键）和 `-`（完全忽略该字段，适合密钥或内部字段）。反序列化 `json.Unmarshal` 时，目标字段也必须导出，并且传入结构体指针以便回写；标签冒号后不能多写空格，否则标签会静默失效。',
    ],
    syntaxNotes: [
      {
        label: '首字母导出与 internal/',
        detail: '首字母大写才可跨包访问；`internal/` 下的包只允许其父目录及子目录内的代码导入。',
      },
      {
        label: '`json:"id,omitempty"`',
        detail: '第一段指定 JSON 键名，逗号后的 `omitempty` 在字段为空串、0、false 或 nil/空切片时省略输出。',
      },
      {
        label: '`json:"-"`',
        detail: '显式跳过序列化与反序列化；若键名本身需要叫 `-`，写成 `json:"-,"`。',
      },
    ],
    variants: [
      {
        title: '用 omitempty 省略空值并隐藏敏感字段',
        scenario: '对外返回订单时省略未填写的优惠码，同时彻底屏蔽密钥字段。',
        code: `package main

import (
	"encoding/json"
	"fmt"
)

type Order struct {
	ID     int    \`json:"id"\`
	Coupon string \`json:"coupon,omitempty"\`
	Secret string \`json:"-"\`
}

func main() {
	o := Order{ID: 42, Secret: "tok-secret"}
	b, err := json.Marshal(o)
	if err != nil {
		fmt.Println(err)
		return
	}
	fmt.Println(string(b))
}`,
        output: '{"id":42}',
        explanation: [
          '`Coupon` 为零值 `""` 且带 `omitempty`，键被省略；`Secret` 虽已导出但标为 `json:"-"`，同样不输出。',
        ],
        takeaway: '对外契约优先用导出字段加标签精确控制，敏感字段显式标 `json:"-"`。',
      },
      {
        title: '反序列化只写入导出字段',
        scenario: '结构体同时存在导出字段 `Note` 与未导出字段 `note`，观察 `json.Unmarshal` 的写入结果。',
        code: `package main

import (
	"encoding/json"
	"fmt"
)

type Order struct {
	ID   int    \`json:"id"\`
	Note string \`json:"note"\`
	note string
}

func main() {
	raw := []byte(\`{"id":42,"note":"gift"}\`)
	var o Order
	if err := json.Unmarshal(raw, &o); err != nil {
		fmt.Println(err)
		return
	}
	fmt.Printf("ID=%d Note=%q note=%q\\n", o.ID, o.Note, o.note)
}`,
        output: 'ID=42 Note="gift" note=""',
        explanation: [
          '`json.Unmarshal` 只把 `"gift"` 写入已导出且匹配标签的 `Note`，包内私有字段 `note` 保持零值。',
        ],
      },
    ],
    commonErrors: [
      {
        title: '给未导出字段加 JSON 标签',
        wrongCode: `type Order struct {
	ID   int    \`json:"id"\`
	note string \`json:"note"\`
}`,
        errorOrResult: '编译无报错，但 `json.Marshal` 仅输出 `{"id":42}`，`note` 被静默忽略。',
        why: '`encoding/json` 跨包反射无法访问首字母小写字段，标签不能突破可见性边界。',
        fixCode: `type Order struct {
	ID   int    \`json:"id"\`
	Note string \`json:"note"\`
}`,
        fixNote: '确认该字段允许暴露给调用方后改为大写导出，再用标签映射成小写键名。',
      },
      {
        title: '标签冒号后多写空格',
        wrongCode: `type Order struct {
	ID int \`json: "id"\`
}`,
        errorOrResult: '输出 `{"ID":42}`，标签未生效；`go vet` 会报告结构体标签格式不兼容。',
        why: 'Go 的 `reflect.StructTag` 要求 `key:"value"` 之间紧贴无空格，多空格会被判定为无效标签。',
        fixCode: `type Order struct {
	ID int \`json:"id"\`
}`,
        fixNote: '删掉冒号后的空格，日常把 `go vet ./...` 放进验证步骤提前拦截。',
      },
    ],
    checks: [
      {
        id: 'go-adv-01-1',
        kind: 'choice',
        prompt: '导出字段 `Token string` 想在 JSON 输出中完全隐藏，应加哪个标签？',
        options: ['`json:"token,omitempty"`', '`json:"-"`', '`json:""`', '`json:"hidden"`'],
        answer: '`json:"-"`',
        explain: '`json:"-"` 会跳过序列化和反序列化；`omitempty` 在 `Token` 非空时仍会输出。',
      },
      {
        id: 'go-adv-01-2',
        kind: 'predict',
        prompt: '`Order{ID: 42, Coupon: ""}` 中 `Coupon` 标为 `json:"coupon,omitempty"`，输出包含 `"coupon"` 吗？',
        answer: '不包含，只输出 `{"id":42}`。',
        explain: '空字符串是 `string` 的零值，`omitempty` 会把零值字段从 JSON 对象中省略。',
      },
    ],
    practices: [
      {
        level: '读码预测',
        prompt: '结构体包含 `ID int`（`json:"id"`）、`Status string`（`json:"status,omitempty"`）、`note string`（`json:"note"`）与 `Secret string`（`json:"-"`）。编码 `Order{ID: 7, Status: "", note: "hi", Secret: "k"}` 会输出什么？',
        answer: '`{"id":7}`。`Status` 为零值被省略，`note` 未导出被忽略，`Secret` 标为 `-` 被跳过。',
      },
      {
        level: '动手编写',
        prompt: '定义 `Receipt` 结构体并完成一次 `Marshal` 与 `Unmarshal`：将 `ID` 输出为 `receipt_id`，零值 `Memo` 自动省略，私有 `cost` 不导出。',
        starterCode: `type Receipt struct {
	// 补充字段与标签
}`,
        hint: '分别为 `ID`、`Memo` 使用 `json:"receipt_id"` 与 `json:"memo,omitempty"`，保持 `cost` 首字母小写。',
        solutionCode: `package main

import (
	"encoding/json"
	"fmt"
)

type Receipt struct {
	ID   int    \`json:"receipt_id"\`
	Memo string \`json:"memo,omitempty"\`
	cost int
}

func main() {
	b, _ := json.Marshal(Receipt{ID: 9, cost: 100})
	var r Receipt
	_ = json.Unmarshal(b, &r)
	fmt.Printf("%s id=%d\\n", b, r.ID)
}`,
        answer: '输出 `{"receipt_id":9} id=9`，确认内部 `cost` 未泄露且往返解析成功。',
        verifyCriteria: ['输出不含 `cost` 和 `memo`', '`Unmarshal` 时传入 `&r`'],
      },
    ],
    verifyCommand: 'go run main.go && go vet ./...',
  },

  'go-02': {
    goal: '理解 Go 零值可用设计，区分值接收者与指针接收者的方法集以及可寻址性对接口实现的影响。',
    deepExplanation: [
      'Go 声明变量时会自动清零：数值为 `0`、布尔为 `false`、字符串为 `""`、引用类型为 `nil`。标准库常把类型设计成零值即可直接使用，例如 `var buf bytes.Buffer` 或 `var mu sync.Mutex`，调用方不用先执行构造函数就能安全写入或加锁。',
      '方法集决定类型能否满足接口。值类型 `T` 的方法集只含值接收者方法；指针类型 `*T` 的方法集同时包含值接收者和指针接收者方法。因此只要接口包含一个指针接收者方法，就只有 `*Order` 满足该接口，`Order` 值本身无法赋给该接口。',
      '对可寻址变量 `o` 调用 `o.MarkPaid()` 能编译，是编译器自动改写为 `(&o).MarkPaid()`。但结构体字面量 `Order{}` 与 `map` 元素 `m[42]` 都不可寻址，既不能直接调指针接收者方法，也不能直接给字段赋值。',
    ],
    syntaxNotes: [
      {
        label: '零值可用',
        detail: '设计结构体时尽量让零值代表合法初始状态，减少强制 `NewXxx` 构造开销。',
      },
      {
        label: '方法集规则',
        detail: '`T` 仅含 `(T)` 方法，`*T` 含 `(T)` 与 `(*T)` 全部方法；同一类型尽量保持接收者风格一致。',
      },
      {
        label: '不可寻址值',
        detail: '字面量、函数返回值和 `map[k]` 均不可取地址，需先存入局部变量或将 map 值改为指针。',
      },
    ],
    variants: [
      {
        title: '零值 Buffer 与自动取地址',
        scenario: '不调用构造函数直接使用 `bytes.Buffer`，并对局部订单变量调用指针接收者方法。',
        code: `package main

import (
	"bytes"
	"fmt"
)

type Order struct {
	ID     int
	Status string
}

func (o *Order) MarkPaid() { o.Status = "paid" }

func main() {
	var buf bytes.Buffer
	o := Order{ID: 42}
	o.MarkPaid()
	fmt.Fprintf(&buf, "order:%d=%s", o.ID, o.Status)
	fmt.Println(buf.String())
}`,
        output: 'order:42=paid',
        explanation: [
          '`o` 是可寻址局部变量，编译器将 `o.MarkPaid()` 自动改为 `(&o).MarkPaid()`；`buf` 以零值直接接收写入。',
        ],
        takeaway: '需要原地修改状态时用指针接收者，零值可用让 API 更简洁。',
      },
      {
        title: '值接收者返回新值',
        scenario: '用值接收者实现无副作用状态转换，保留原订单不被修改。',
        code: `package main

import "fmt"

type Order struct {
	ID     int
	Status string
}

func (o Order) WithStatus(s string) Order {
	o.Status = s
	return o
}

func main() {
	orig := Order{ID: 42, Status: "new"}
	next := orig.WithStatus("paid")
	fmt.Println(orig.Status, next.Status)
}`,
        output: 'new paid',
        explanation: [
          '值接收者拿到结构体副本，修改后返回新值，`orig.Status` 仍保持 `"new"`。',
        ],
      },
    ],
    commonErrors: [
      {
        title: '用值满足含指针接收者方法的接口',
        wrongCode: `type Payer interface{ MarkPaid() }
type Order struct{ Status string }
func (o *Order) MarkPaid() { o.Status = "paid" }
var _ Payer = Order{}`,
        errorOrResult: '编译报错：`Order does not implement Payer (method MarkPaid has pointer receiver)`。',
        why: '接口赋值严格核对方法集，值类型 `Order` 不包含指针接收者方法。',
        fixCode: `var _ Payer = &Order{}`,
        fixNote: '传入 `&Order{}`，或在无需修改原结构体时改用值接收者。',
      },
      {
        title: '直接修改 map 中的结构体字段',
        wrongCode: `m := map[int]Order{42: {Status: "new"}}
m[42].Status = "paid"`,
        errorOrResult: '编译报错：`cannot assign to struct field m[42].Status in map`。',
        why: 'map 扩容时可能搬移元素，地址不稳定，Go 禁止直接取址或原地修改其字段。',
        fixCode: `o := m[42]
o.Status = "paid"
m[42] = o`,
        fixNote: '取出副本修改后再写回，或者把 map 声明为 `map[int]*Order`（并发时配合锁）。',
      },
    ],
    checks: [
      {
        id: 'go-adv-02-1',
        kind: 'choice',
        prompt: '已知 `func (o *Order) MarkPaid()` 和 `type Payer interface{ MarkPaid() }`，哪一行无法编译？',
        options: ['`o := Order{}; o.MarkPaid()`', '`var p Payer = &Order{}`', '`var p Payer = Order{}`', '`p := &Order{}; p.MarkPaid()`'],
        answer: '`var p Payer = Order{}`',
        explain: '值类型 `Order` 的方法集不含指针接收者方法，不能满足 `Payer`。',
      },
      {
        id: 'go-adv-02-2',
        kind: 'predict',
        prompt: '声明 `var buf bytes.Buffer` 后未调用初始化函数，直接 `buf.WriteString("ok")` 会 panic 吗？',
        answer: '不会，能正常写入并输出 `ok`。',
        explain: '`bytes.Buffer` 是零值可用类型，零值就是可直接使用的空缓冲区。',
      },
    ],
    practices: [
      {
        level: '改错调试',
        prompt: '修复下方 `map[int]Order` 原地修改字段的编译错误，打印更新后的状态 `"paid"`。',
        starterCode: `m := map[int]Order{42: {Status: "new"}}
m[42].Status = "paid"
fmt.Println(m[42].Status)`,
        hint: '先用局部变量接住 `m[42]`，改完再赋回 `m[42]`。',
        solutionCode: `m := map[int]Order{42: {Status: "new"}}
o := m[42]
o.Status = "paid"
m[42] = o
fmt.Println(m[42].Status)`,
        answer: '取出副本改完写回即可通过编译并打印 `paid`。',
      },
      {
        level: '动手编写',
        prompt: '给 `Order` 实现指针接收者 `MarkPaid()` 和值接收者 `Summary() string`，并用 `var _ interface{ MarkPaid() } = &Order{}` 做编译期验证。',
        answer: '确认 `*Order` 同时拥有两个方法，且值变量调用 `MarkPaid()` 后字段确实更新为 `"paid"`。',
        verifyCriteria: ['包含 `var _ interface{ MarkPaid() } = &Order{}`', '调用前后打印 `Status` 变化'],
      },
    ],
    verifyCommand: 'go run main.go',
  },

  'go-03': {
    goal: '建立切片三字段头的内存模型，掌握三索引切片、`slices.Clone`、容量预分配与 `nil`/空切片的 JSON 差异。',
    deepExplanation: [
      '切片不是数组本身，而是由三字段组成的头：底层数组指针 `ptr`、长度 `len` 与容量 `cap`。函数传参或切片表达式 `base[:2]` 都只复制这三个字段，新旧切片头仍指向同一块底层数组。',
      '当 `len < cap` 时，`append` 直接把新元素写进原底层数组后面的空位，可能覆盖原切片可见的元素；一旦 `len == cap`，运行时才分配新数组并搬迁元素。三索引 `base[:2:2]` 把容量截断为 2，逼迫后续 `append` 换到新数组，但追加前写 `sub[0]` 仍会改到 `base`。',
      '需要彻底隔离元素修改时应使用标准库 `slices.Clone`，不过元素内含指针时仍是浅拷贝。另外 `var s []string`（nil）与 `[]string{}`（空切片）的 `len` 都是 0，但 `json.Marshal` 分别产出 `null` 与 `[]`，接口契约要求数组时需显式初始化为空切片。',
    ],
    syntaxNotes: [
      {
        label: 'base[low:high:max]',
        detail: '三索引同时限制长度 `high-low` 和容量 `max-low`，防止 `append` 越界改写原数组尾巴。',
      },
      {
        label: 'make([]T, 0, n)',
        detail: '预分配容量 `n` 且初始长度为 `0`，既避免多出 `n` 个零值，也减少扩容拷贝次数。',
      },
      {
        label: 'nil 切片 vs 空切片',
        detail: '二者 `len` 均为 `0`；JSON 序列化时 `nil` 输出 `null`，`[]T{}` 输出 `[]`。',
      },
    ],
    variants: [
      {
        title: '三索引切片与 slices.Clone 隔离',
        scenario: '分别用 `base[:2:2]` 追加元素、用 `slices.Clone` 改写首元素，观察原切片 `base` 是否变化。',
        code: `package main

import (
	"fmt"
	"slices"
)

func main() {
	base := []int{1, 2, 3, 4}
	capped := base[:2:2]
	capped = append(capped, 99)
	cloned := slices.Clone(base[:2])
	cloned[0] = 77
	fmt.Println(base, capped, cloned)
}`,
        output: '[1 2 3 4] [1 2 99] [77 2]',
        explanation: [
          '`capped` 容量为 2，追加 `99` 时触发新数组分配；`cloned` 是独立副本，改写下标 0 不影响 `base`。',
        ],
        takeaway: '只防 `append` 覆盖可用三索引；连原地下标写都要隔离就用 `slices.Clone`。',
      },
      {
        title: 'nil 切片与空切片的 JSON 输出',
        scenario: '核对两种零长度切片在 `json.Marshal` 下的序列化结果。',
        code: `package main

import (
	"encoding/json"
	"fmt"
)

func main() {
	var nilSlice []string
	emptySlice := []string{}
	a, _ := json.Marshal(nilSlice)
	b, _ := json.Marshal(emptySlice)
	fmt.Println(len(nilSlice), len(emptySlice), string(a), string(b))
}`,
        output: '0 0 null []',
        explanation: [
          '虽然二者长度均为 0，但对外 JSON 契约往往期望 `[]` 而不是 `null`。',
        ],
      },
    ],
    commonErrors: [
      {
        title: 'make([]int, 4) 后直接 append',
        wrongCode: `ids := make([]int, 4)
ids = append(ids, 42)
fmt.Println(ids)`,
        errorOrResult: '输出 `[0 0 0 0 42]`，长度变成 5 而非 1。',
        why: '`make` 的第二参数是初始长度 `len`，前 4 个槽位已填入零值，`append` 从末尾继续添加。',
        fixCode: `ids := make([]int, 0, 4)
ids = append(ids, 42)
fmt.Println(len(ids), cap(ids), ids)`,
        fixNote: '预分配容量时传入三参数 `make([]T, 0, cap)`，保持初始长度为 0。',
      },
      {
        title: '误以为三索引能隔离下标修改',
        wrongCode: `sub := base[:2:2]
sub[0] = 99`,
        errorOrResult: '`base[0]` 同步被改成 `99`。',
        why: '三索引只限制 `cap` 让 `append` 提前扩容，未扩容前的下标赋值仍写入同一底层数组。',
        fixCode: `sub := slices.Clone(base[:2])
sub[0] = 99`,
        fixNote: '两个切片需各自修改元素时，直接调用 `slices.Clone` 复制。',
      },
    ],
    checks: [
      {
        id: 'go-adv-03-1',
        kind: 'choice',
        prompt: '`base := []int{10, 20, 30, 40}`，`sub := base[1:3:3]` 的 `len(sub)` 和 `cap(sub)` 分别是多少？',
        options: ['`2 和 3`', '`2 和 2`', '`3 和 3`', '`2 和 4`'],
        answer: '`2 和 2`',
        explain: '长度为 `3 - 1 = 2`，容量由第三索引限制为 `3 - 1 = 2`。',
      },
      {
        id: 'go-adv-03-2',
        kind: 'predict',
        prompt: '响应结构体字段 `Tags []string` 未赋值时，`json.Marshal` 会输出 `"tags":[]` 还是 `"tags":null`？',
        answer: '`"tags":null`。',
        explain: '未赋值的切片零值是 `nil`，序列化为 JSON `null`。',
      },
    ],
    practices: [
      {
        level: '读码预测',
        prompt: '分析 `a := []int{1, 2, 3, 4}; b := a[:2]; b = append(b, 8); b[0] = 9` 后 `a` 的值。',
        answer: '`[9 2 8 4]`。`b` 的容量是 4，追加 8 和写 `b[0]` 都落在 `a` 的原底层数组上。',
      },
      {
        level: '动手编写',
        prompt: '实现 `func CloneNonNil(in []string) []string`：当 `in` 为空或 `nil` 时返回 `[]string{}`，否则返回独立副本，保证序列化始终输出 JSON 数组。',
        hint: '判断 `if len(in) == 0 { return []string{} }`，其余返回 `slices.Clone(in)`。',
        solutionCode: `func CloneNonNil(in []string) []string {
	if len(in) == 0 {
		return []string{}
	}
	return slices.Clone(in)
}`,
        answer: '修改返回切片不影响 `in`，且输入 `nil` 时 `json.Marshal` 输出 `[]`。',
        verifyCriteria: ['`nil` 输入序列化为 `[]`', '改写副本不影响原切片'],
      },
    ],
    verifyCommand: 'go run main.go',
  },

  'go-04': {
    goal: '用 `comma-ok` 区分零值与键缺失，避开 `nil` map 写入 panic，并掌握并发 map 的致命报错与加锁方案。',
    deepExplanation: [
      '`map` 是引用类型，零值为 `nil`。读取 `nil` map 只会返回零值，对 `nil` map 或缺失键调用 `delete` 也是安全的无操作；但向 `nil` map 写入会立刻触发运行时 `panic: assignment to entry in nil map`。因此写入前必须用 `make` 或字面量完成初始化。',
      '单值查询 `v := orders[id]` 无法区分“键存在且值为空串”和“键根本不存在”。使用双返回值 `v, ok := orders[id]`，先依据布尔值 `ok` 判定键是否存在，再决定是否消费 `v`，这是处理空字符串、0、false 等业务零值的标准写法。',
      '普通 `map` 不支持无同步并发读写。一旦多个 goroutine 同时写或边读边写，运行时会抛出不可被 `recover()` 捕获的 `fatal error: concurrent map ...` 并直接终止进程。共享 `map` 应使用 `sync.RWMutex` 保护，或在合适场景换用 `sync.Map`。',
    ],
    syntaxNotes: [
      {
        label: 'v, ok := m[k]',
        detail: '第一个值是值（缺失时为零值），`ok` 明确指出键是否存在，不要靠零值猜存在性。',
      },
      {
        label: 'delete(m, k)',
        detail: '删除缺失键或对 `nil` map 调用均不报错，无需先做存在性判断。',
      },
      {
        label: '遍历与并发安全',
        detail: '`range` 遍历顺序随机，需要稳定输出须先排键；并发读写必须加 `sync.RWMutex` 并配合 `-race` 检查。',
      },
    ],
    variants: [
      {
        title: 'nil map 安全读取、make 写入与 delete',
        scenario: '验证 `nil` map 可读但不可写，并用 `comma-ok` 区分空字符串值与缺失键。',
        code: `package main

import "fmt"

func main() {
	var orders map[int]string
	status, ok := orders[42]
	fmt.Println(status == "", ok)

	orders = make(map[int]string)
	orders[42] = ""
	delete(orders, 99)
	_, exists := orders[42]
	fmt.Println(exists, len(orders))
}`,
        output: 'true false\ntrue 1',
        explanation: [
          '首次查 `nil` map 得到零值 `""` 且 `ok=false`；初始化并写入空串后，`exists=true` 可明确区分存在性。',
        ],
        takeaway: '读与删容忍 `nil` map，写之前务必初始化，判断存在性一律用 `comma-ok`。',
      },
      {
        title: '用 sync.RWMutex 保护并发读写',
        scenario: '一个 goroutine 写入订单状态，另一个并发读取，全程保持数据竞争为零。',
        code: `package main

import (
	"fmt"
	"sync"
)

func main() {
	var (
		mu     sync.RWMutex
		orders = map[int]string{42: "new"}
		wg     sync.WaitGroup
	)
	wg.Add(2)
	go func() {
		defer wg.Done()
		mu.Lock()
		orders[42] = "paid"
		orders[43] = "new"
		mu.Unlock()
	}()
	go func() {
		defer wg.Done()
		mu.RLock()
		_ = orders[42]
		mu.RUnlock()
	}()
	wg.Wait()
	mu.RLock()
	fmt.Println(orders[42], len(orders))
	mu.RUnlock()
}`,
        output: 'paid 2',
        explanation: [
          '写操作持独占锁 `Lock`，读操作持共享锁 `RLock`，在 `go run -race` 下不会触发竞态告警。',
        ],
      },
    ],
    commonErrors: [
      {
        title: '向 nil map 直接写入',
        wrongCode: `var m map[int]string
m[42] = "paid"`,
        errorOrResult: '运行时 panic：`assignment to entry in nil map`。',
        why: '仅声明未初始化的 `map` 变量为 `nil`，底层尚未分配哈希桶。',
        fixCode: `m := make(map[int]string)
m[42] = "paid"`,
        fixNote: '使用 `make` 或字面量 `map[int]string{}` 初始化后再写入。',
      },
      {
        title: '靠零值判断键是否存在',
        wrongCode: `if orders[42] == "" {
	fmt.Println("missing")
}`,
        errorOrResult: '订单 42 存在且状态为空串 `""` 时，被误判为 `missing`。',
        why: '缺失与零值都会返回 `""`，单返回值丢掉了是否存在的信息。',
        fixCode: `if _, ok := orders[42]; !ok {
	fmt.Println("missing")
}`,
        fixNote: '先用 `ok` 判定存在性，再处理空字符串对应的业务含义。',
      },
    ],
    checks: [
      {
        id: 'go-adv-04-1',
        kind: 'choice',
        prompt: '多个 goroutine 无锁并发读写普通 `map` 会发生什么？',
        options: ['自动加锁保证安全', '抛出可 `recover()` 捕获的 panic', '触发不可 `recover()` 的 fatal error 并退出进程', '只丢失最后一次写入'],
        answer: '触发不可 `recover()` 的 fatal error 并退出进程',
        explain: '运行时检测到并发读写普通 `map` 会直接抛出 fatal error 终止进程，`defer recover()` 无法拦截。',
      },
      {
        id: 'go-adv-04-2',
        kind: 'predict',
        prompt: '对值为 `nil` 的 `var m map[string]int` 执行 `v := m["a"]; delete(m, "a")`，会 panic 吗？',
        answer: '不会，得到 `v = 0` 且 `delete` 为空操作。',
        explain: '只有向 `nil` map 写入才会 panic，读取和删除都是安全的。',
      },
    ],
    practices: [
      {
        level: '改错调试',
        prompt: '下面并发代码存在竞态且可能触发 fatal，请补充 `sync.RWMutex` 并用 `go run -race` 验证。',
        starterCode: `orders := map[int]string{}
go func() { orders[1] = "paid" }()
_ = orders[1]`,
        hint: '写前 `mu.Lock()` / 写后 `mu.Unlock()`，读前 `mu.RLock()` / 读后 `mu.RUnlock()`，并用 `sync.WaitGroup` 等待。',
        solutionCode: `var (
	mu     sync.RWMutex
	orders = map[int]string{}
	wg     sync.WaitGroup
)
wg.Add(1)
go func() {
	defer wg.Done()
	mu.Lock()
	orders[1] = "paid"
	mu.Unlock()
}()
mu.RLock()
_ = orders[1]
mu.RUnlock()
wg.Wait()`,
        answer: '读写分别持锁且等待 goroutine 结束，`-race` 无告警。',
      },
      {
        level: '动手编写',
        prompt: '封装一个带 `sync.RWMutex` 的 `OrderCache`（含 `Set(id int, status string)` 与 `Get(id int) (string, bool)`），同时顺手对比 `len("订单42")` 与 `utf8.RuneCountInString("订单42")`。',
        answer: '`len("订单42")` 为 8（字节数），`utf8.RuneCountInString("订单42")` 为 4（字符数）；缓存读写全程加锁。',
        verifyCriteria: ['`Get` 返回 `(string, bool)`', '使用 `go run -race` 通过'],
      },
    ],
    verifyCommand: 'go run -race main.go',
  },

  'go-05': {
    goal: '拆解接口底层的 `(type, value)` 二元组，避免 typed-nil 陷阱，掌握消费方小接口与安全类型断言。',
    deepExplanation: [
      'Go 的非空接口值在底层保存了一对 `(type, value)`：动态类型与动态值。只有这两者都为空时，接口才等于 `nil`。把 `*MyError` 类型的空指针赋给 `error` 后，接口内部存的是 `(*MyError, nil)`，动态类型非空，因此 `err == nil` 为 `false`。',
      '只要函数签名返回 `error`，成功路径就必须显式 `return nil`，绝不能返回类型为 `*MyError` 的空变量。排查这类隐蔽问题时，用 `fmt.Printf("%T %v", err, err)` 查看动态类型和值，比只看错误文本可靠得多。',
      '设计依赖边界时，Go 提倡在消费方包定义只含必要方法的小接口，让实现方隐式满足。若需要编译期确认某个类型实现了接口，可写 `var _ OrderStore = (*memStore)(nil)`；从接口取回具体类型时一律用 `v, ok := x.(T)` 安全断言。',
    ],
    syntaxNotes: [
      {
        label: '(type, value)',
        detail: '接口为 `nil` 要求动态类型和动态值同时为空，仅值指针为 `nil` 不算真 `nil` 接口。',
      },
      {
        label: 'var _ I = (*T)(nil)',
        detail: '无运行时开销的编译期断言，确认 `*T` 始终满足接口 `I`。',
      },
      {
        label: 'v, ok := x.(T)',
        detail: '安全类型断言；不带 `ok` 的裸断言遇到类型不匹配会直接 panic。',
      },
    ],
    variants: [
      {
        title: '对比 typed-nil 与显式返回 nil',
        scenario: '分别打印两种写法的动态类型 `%T` 与 `== nil` 判断结果。',
        code: `package main

import "fmt"

type MyError struct{ Msg string }

func (e *MyError) Error() string { return e.Msg }

func badCheck() error {
	var err *MyError
	return err
}

func goodCheck() error {
	return nil
}

func main() {
	a, b := badCheck(), goodCheck()
	fmt.Printf("bad:  type=%T nil=%t\\n", a, a == nil)
	fmt.Printf("good: type=%T nil=%t\\n", b, b == nil)
}`,
        output: 'bad:  type=*main.MyError nil=false\ngood: type=<nil> nil=true',
        explanation: [
          '`badCheck` 返回时把 `(*MyError, nil)` 装进 `error`，导致 `a == nil` 为 `false`；`goodCheck` 返回真 `nil`。',
        ],
        takeaway: '返回接口的函数在成功分支一律直接 `return nil`。',
      },
      {
        title: '在消费方定义小接口',
        scenario: '`show` 只依赖单方法 `StatusReader`，用编译期断言确保 `memStore` 满足契约。',
        code: `package main

import "fmt"

type StatusReader interface{ Status(id int) string }

type memStore map[int]string

func (m memStore) Status(id int) string { return m[id] }

var _ StatusReader = memStore(nil)

func show(r StatusReader, id int) {
	fmt.Println(r.Status(id))
}

func main() {
	show(memStore{42: "paid"}, 42)
}`,
        output: 'paid',
        explanation: [
          '`memStore` 无需声明实现关系即满足 `StatusReader`，`var _` 行把签名漂移拦截在编译阶段。',
        ],
      },
    ],
    commonErrors: [
      {
        title: '返回 typed-nil 自定义错误指针',
        wrongCode: `func check() error {
	var e *MyError
	return e
}`,
        errorOrResult: '调用方 `if err != nil` 误判失败，打印 `%T` 为 `*main.MyError`。',
        why: '返回值转为 `error` 接口时携带了具体类型 `*MyError`，接口二元组不再为空。',
        fixCode: `func check() error {
	return nil
}`,
        fixNote: '不要提前声明具体错误指针变量并在成功分支返回它，直接 `return nil`。',
      },
      {
        title: '使用不带 ok 的裸类型断言',
        wrongCode: `var x any = 42
s := x.(string)`,
        errorOrResult: '运行时 panic：`interface conversion: interface {} is int, not string`。',
        why: '裸断言无法表达类型不匹配的结果，只能在运行时 panic。',
        fixCode: `s, ok := x.(string)
if !ok {
	fmt.Println("not string")
}`,
        fixNote: '统一用 `comma-ok` 形式断言，或用 `switch v := x.(type)` 枚举分支。',
      },
    ],
    checks: [
      {
        id: 'go-adv-05-1',
        kind: 'choice',
        prompt: '已知 `var p *MyError; var err error = p`，下面哪个表达式为 `true`？',
        options: ['`err == nil`', '`p == nil`', '`err == nil && p == nil`', '两者都为 `false`'],
        answer: '`p == nil`',
        explain: '指针 `p` 自身为空，但装进接口 `err` 后带有动态类型 `*MyError`，因此 `err == nil` 为 `false`。',
      },
      {
        id: 'go-adv-05-2',
        kind: 'predict',
        prompt: '`fmt.Printf("%T", err)` 遇到真 `nil` 接口和 typed-nil 错误指针分别打印什么？',
        answer: '真 `nil` 打印 `<nil>`；typed-nil 打印具体指针类型（如 `*main.MyError`）。',
        explain: '`%T` 直接输出接口里记录的动态类型，是排查 typed-nil 最快的手段。',
      },
    ],
    practices: [
      {
        level: '改错调试',
        prompt: '修复下面 `validateOrder` 的 typed-nil 缺陷，使 `id > 0` 时调用方 `err == nil` 为真。',
        starterCode: `func validateOrder(id int) error {
	var e *MyError
	if id <= 0 {
		e = &MyError{Msg: "invalid id"}
	}
	return e
}`,
        hint: '在 `if id <= 0` 分支直接返回 `&MyError{...}`，函数末尾 `return nil`。',
        solutionCode: `func validateOrder(id int) error {
	if id <= 0 {
		return &MyError{Msg: "invalid id"}
	}
	return nil
}`,
        answer: '去掉多余的 `var e *MyError` 并在成功路径显式 `return nil`。',
      },
      {
        level: '动手编写',
        prompt: '定义单方法接口 `OrderLookup`，用 `var _ OrderLookup = (*fakeLookup)(nil)` 验证实现，并对 `any` 参数用安全类型断言提取字符串订单号。',
        answer: '编译期断言通过，非字符串参数不会触发 panic。',
        verifyCriteria: ['接口只含必需方法', '使用 `v, ok := x.(string)`'],
      },
    ],
    verifyCommand: 'go run main.go',
  },

  'go-06': {
    goal: '用 `%w` 构造可追踪错误链，掌握 `errors.Is`/`errors.As`、`defer` 的 LIFO 顺序及参数注册时求值时机。',
    deepExplanation: [
      '业务分层返回错误时，常用 `fmt.Errorf("load order %d: %w", id, err)` 补充上下文同时保留底层错误链。上层不能再用 `==` 判等，而应使用 `errors.Is` 判断链中是否命中哨兵错误，用 `errors.As` 提取链中的自定义结构化错误。',
      '`defer` 把调用压入当前函数的专属栈中，在函数返回前按后进先出（LIFO）执行。关键细节是：`defer` 的接收者与参数在注册那一刻立刻求值，而非等到函数返回时才取变量最新值。',
      '另一个高频事故是在 `for` 循环体内直接写 `defer f.Close()`。由于 `defer` 绑定外层函数而非循环块，所有文件句柄都会堆到整个外层函数返回才释放。把单轮处理抽成小函数，就能在每轮结束时及时关闭资源。',
    ],
    syntaxNotes: [
      {
        label: '%w vs %v',
        detail: '`%w` 保留底层错误链供 `errors.Is`/`errors.As` 匹配；`%v` 只拼文本并切断错误链。',
      },
      {
        label: 'errors.As(err, &target)',
        detail: '第二参数必须是目标错误变量指针，匹配成功时会把首个对应错误赋值给 `target`。',
      },
      {
        label: 'defer 求值时机',
        detail: '直接传参在注册时拷贝值；`defer func() { ... }()` 闭包则在执行时读取变量当前值。',
      },
    ],
    variants: [
      {
        title: 'defer 的 LIFO 顺序与参数求值时机',
        scenario: '验证先注册的 `defer` 后执行，且 `id` 参数在注册时刻就已固定为 `1`。',
        code: `package main

import "fmt"

func run() {
	id := 1
	defer fmt.Println("arg:", id)
	defer fmt.Println("second")
	id = 2
	fmt.Println("body:", id)
}

func main() {
	run()
}`,
        output: 'body: 2\nsecond\narg: 1',
        explanation: [
          '函数体先打印 `body: 2`，随后依次弹出后注册的 `"second"` 和注册时锁定 `id=1` 的 `"arg: 1"`。',
        ],
        takeaway: '记住两条：执行顺序后进先出，参数值注册即定格。',
      },
      {
        title: 'errors.As 提取包装链里的结构化错误',
        scenario: '外层补齐上下文后，顶层仍能取出原始 `*OrderError` 的订单号与错误码。',
        code: `package main

import (
	"errors"
	"fmt"
)

type OrderError struct {
	ID   int
	Code string
}

func (e *OrderError) Error() string { return fmt.Sprintf("%s(%d)", e.Code, e.ID) }

func main() {
	err := fmt.Errorf("checkout: %w", &OrderError{ID: 42, Code: "LOCKED"})
	var oe *OrderError
	if errors.As(err, &oe) {
		fmt.Println(oe.ID, oe.Code)
	}
}`,
        output: '42 LOCKED',
        explanation: [
          '`errors.As` 沿包装链找到 `*OrderError` 并写入 `oe`，避免靠脆弱的字符串解析取字段。',
        ],
      },
    ],
    commonErrors: [
      {
        title: '用 == 判断被 %w 包装的错误',
        wrongCode: `if err == ErrNotFound {
	fmt.Println("not found")
}`,
        errorOrResult: '条件为 `false`，漏掉未找到分支。',
        why: '`%w` 返回的是包装后的新错误对象，与原哨兵错误并不相等。',
        fixCode: `if errors.Is(err, ErrNotFound) {
	fmt.Println("not found")
}`,
        fixNote: '`errors.Is` 会沿 `Unwrap()` 链逐层比对目标错误。',
      },
      {
        title: '在 for 循环内直接 defer f.Close()',
        wrongCode: `for _, p := range paths {
	f, err := os.Open(p)
	if err != nil {
		return err
	}
	defer f.Close()
}`,
        errorOrResult: '所有文件句柄一直占用到外层函数返回才释放，文件多时可能耗尽句柄。',
        why: '`defer` 绑定函数作用域而非 `for` 代码块。',
        fixCode: `for _, p := range paths {
	if err := processFile(p); err != nil {
		return err
	}
} // 在 processFile 内 defer f.Close()`,
        fixNote: '把单次打开、处理和延迟关闭收口到辅助函数内，每轮返回即释放。',
      },
    ],
    checks: [
      {
        id: 'go-adv-06-1',
        kind: 'predict',
        prompt: '执行 `x := 1; defer fmt.Print(x); defer fmt.Print(2); x = 9` 后输出什么？',
        answer: '`21`。',
        explain: '先打印后注册的 `2`，再弹出注册时锁定为 `1` 的 `x`。',
      },
      {
        id: 'go-adv-06-2',
        kind: 'choice',
        prompt: '想从 `%w` 包装链里取出 `*OrderError` 的 `Code` 字段，应使用？',
        options: ['`err == &OrderError{}`', '`errors.Is(err, &OrderError{})`', '`errors.As(err, &oe)`', '`strings.Contains(err.Error(), "LOCKED")`'],
        answer: '`errors.As(err, &oe)`',
        explain: '`errors.As` 专门用于按类型沿着错误链匹配并赋值到目标指针变量。',
      },
    ],
    practices: [
      {
        level: '改错调试',
        prompt: '下面代码用 `%v` 包装并用 `==` 比较，导致识别不到 `ErrNotFound`。请两处一起修复。',
        starterCode: `err := fmt.Errorf("id=%d: %v", 99, ErrNotFound)
if err == ErrNotFound {
	fmt.Println("missing")
}`,
        hint: '格式化占位符改为 `%w`，判断条件改为 `errors.Is(err, ErrNotFound)`。',
        solutionCode: `err := fmt.Errorf("id=%d: %w", 99, ErrNotFound)
if errors.Is(err, ErrNotFound) {
	fmt.Println("missing")
}`,
        answer: '两处修复后可准确打印 `missing`。',
      },
      {
        level: '动手编写',
        prompt: '实现返回包装 `*OrderError` 的 `loadOrder(id int) error`，在 `main` 中用 `errors.As` 提取字段并用两个 `defer` 验证 LIFO 顺序。',
        answer: '确认既能打印业务字段 `ID`/`Code`，也能观察到 `defer` 后进先出输出。',
        verifyCriteria: ['使用 `%w` 包装错误', '用 `errors.As` 而非裸类型断言'],
      },
    ],
    verifyCommand: 'go run main.go',
  },

  'go-07': {
    goal: '理解泛型 `comparable` 约束与标准库 `slices` 包的取舍，并写出带正反例与 `t.Run` 的表驱动单元测试。',
    deepExplanation: [
      '泛型函数通过方括号声明类型参数，例如 `func has[T comparable](items []T, target T) bool`。内建约束 `comparable` 保证类型支持 `==` 与 `!=`（数字、字符串、指针和可比较结构体均满足），切片、map 和函数则不满足。',
      '泛型应只用于消除真正重复的类型无关逻辑，避免给简单业务套上多层抽象。日常判断切片是否包含元素时优先直接复用标准库 `slices.Contains`；若元素是切片等不可比较类型，可改用接收比较谓词的 `slices.ContainsFunc`。',
      '表驱动测试把用例放进匿名结构体切片，循环中用 `t.Run(tc.name, func(t *testing.T) { ... })` 启动独立子测试。表内必须同时包含正例、反例和空输入边界，失败时打印 `got` 和 `want`，还能用 `go test -run` 精确复跑单行用例。',
    ],
    syntaxNotes: [
      {
        label: 'comparable',
        detail: '允许使用 `==` / `!=` 的内建约束，同样适用于 map 键；切片、map、函数不满足。',
      },
      {
        label: 'slices.Contains / ContainsFunc',
        detail: '标准库现成的泛型查找工具，遇到不可比较元素时用 `ContainsFunc` 传入相等判断。',
      },
      {
        label: 't.Run(tc.name, ...)',
        detail: '为每行数据命名独立子测试，失败互不掩盖且支持 `-run TestFunc/case` 过滤。',
      },
    ],
    variants: [
      {
        title: 'comparable 函数与标准库 slices.Contains 对照',
        scenario: '在同张表里同时覆盖命中、未命中与空切片三类用例。',
        code: `package main

import (
	"fmt"
	"slices"
)

func has[T comparable](items []T, target T) bool {
	for _, v := range items {
		if v == target {
			return true
		}
	}
	return false
}

func main() {
	cases := []struct {
		name string
		got  bool
		want bool
	}{
		{"hit int", has([]int{41, 42}, 42) && slices.Contains([]int{41, 42}, 42), true},
		{"miss str", has([]string{"paid"}, "new") || slices.Contains([]string{"paid"}, "new"), false},
		{"empty", has([]int{}, 1), false},
	}
	for _, tc := range cases {
		fmt.Printf("%s: %t\\n", tc.name, tc.got == tc.want)
	}
}`,
        output: 'hit int: true\nmiss str: true\nempty: true',
        explanation: [
          '三组用例均与 `want` 一致；业务代码中若只需包含检查，直接调用 `slices.Contains` 即可。',
        ],
        takeaway: '先找标准库 `slices` 现成函数，确实缺少抽象再写泛型。',
      },
      {
        title: '用 t.Run 编写表驱动测试文件',
        scenario: '放进 `order_test.go`，配合 `go test -v ./...` 获得可筛选的子测试报告。',
        code: `package order

import (
	"slices"
	"testing"
)

func TestHasStatus(t *testing.T) {
	tests := []struct {
		name   string
		items  []string
		target string
		want   bool
	}{
		{name: "found", items: []string{"new", "paid"}, target: "paid", want: true},
		{name: "missing", items: []string{"new"}, target: "paid", want: false},
		{name: "empty", items: nil, target: "paid", want: false},
	}
	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			if got := slices.Contains(tc.items, tc.target); got != tc.want {
				t.Fatalf("got %t, want %t", got, tc.want)
			}
		})
	}
}`,
        effect: '执行 `go test -v ./...` 会依次运行 `found`、`missing`、`empty` 三个子测试；加 `-run TestHasStatus/missing` 可单独复跑未命中用例。',
        explanation: [
          '表项带清晰 `name` 字段，失败消息同时给出 `got` 与 `want`，排查无需反复打断点。',
        ],
      },
    ],
    commonErrors: [
      {
        title: '向 comparable 泛型传入切片元素',
        wrongCode: `has([][]int{{1}}, []int{1})`,
        errorOrResult: '编译报错：`[]int does not satisfy comparable`。',
        why: '切片只能和 `nil` 比较，不能直接用 `==` 比较内容，不满足 `comparable` 约束。',
        fixCode: `slices.ContainsFunc([][]int{{1}}, func(x []int) bool {
	return slices.Equal(x, []int{1})
})`,
        fixNote: '不可比较类型改用 `slices.ContainsFunc` 搭配 `slices.Equal`。',
      },
      {
        title: '测试表只放正例不放反例',
        wrongCode: `tests := []struct{ got, want bool }{
	{has([]int{42}, 42), true},
}`,
        errorOrResult: '即使把 `has` 改成恒返回 `true`，测试仍然全过。',
        why: '缺少未命中与空切片边界，测试无法区分正确实现和恒真缺陷。',
        fixCode: `tests := []struct{ name string; items []int; target int; want bool }{
	{"hit", []int{42}, 42, true},
	{"miss", []int{42}, 99, false},
	{"empty", nil, 42, false},
}`,
        fixNote: '每组判定都至少配齐命中、未命中与空输入三类用例。',
      },
    ],
    checks: [
      {
        id: 'go-adv-07-1',
        kind: 'choice',
        prompt: '下列哪个类型不能传给要求 `T comparable` 的泛型函数？',
        options: ['`int`', '`string`', '`[]int`', '`struct{ ID int }`'],
        answer: '`[]int`',
        explain: '切片不支持 `==` 值比较，不满足 `comparable` 约束。',
      },
      {
        id: 'go-adv-07-2',
        kind: 'predict',
        prompt: '想用 `go test -v ./...` 只执行 `TestHasStatus` 表中的 `missing` 子测试，应加什么参数？',
        answer: '`-run TestHasStatus/missing`（即 `go test -v -run TestHasStatus/missing ./...`）。',
        explain: '`-run` 使用 `/` 分隔父测试与 `t.Run` 子测试名称进行正则匹配。',
      },
    ],
    practices: [
      {
        level: '读码预测',
        prompt: '若 `has` 在空切片上返回 `false`，但表驱动用例写成 `{name: "empty", items: nil, target: 1, want: true}` 且断言写为 `t.Fatalf("want %t, got %t", got, tc.want)`，报错会有什么误导？',
        answer: '会把实际值 `false` 打印在 `want` 位置、把预期 `true` 打印在 `got` 位置，导致排查方向写反。',
      },
      {
        level: '动手编写',
        prompt: '在 `order_test.go` 中给 `func Unique[T comparable](items []T) []T` 编写 `t.Run` 表驱动测试，覆盖含重复、无重复、空切片与 `nil` 切片。',
        hint: '保序去重可用 `seen := make(map[T]struct{}, len(items))`，对比结果用 `slices.Equal`。',
        answer: '运行 `go test -v ./...` 确认四个子测试全部通过，且返回结果保持原首次出现顺序。',
        verifyCriteria: ['包含 `nil` 与重复元素用例', '使用 `t.Run` 与 `slices.Equal` 断言'],
      },
    ],
    verifyCommand: 'go test -v ./...',
  },
};

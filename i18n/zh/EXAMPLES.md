# 示例 — Lab 06：DRC 违规（violation 标记）

**目标。** 一次签核 DRC 运行执行整个**规则 deck**并在一个**标记列表**中报告每个违规，
每条记录都携带产生它的 deck 规则的 `rule_id`。Lab 05 一次运行一种规则类型；这个 lab 把它们收集起来。每种类型的语义来自 Labs 03–05 —— 宽度 `thin = min(w,h) < limit`（Lab 03），间距在相对边上 `gap < limit`
（Lab 04），包含边距在 containing 外层内部 `>= limit`（Lab 05）—— 这里每条只用一行提及，从不重新讲解。新的是**编排**：固定的收集顺序、
以 `rule_id` 为键的统一列表、计数基准答案，以及布尔排除的陷阱。

在标准实例（`examples/tiny_drc.json`，自 Lab 02 起加载）上，收集后的列表
恰好是 **3 条记录**，顺序为：**W.M1** 作用于 D（thin 1 < 3）、**S.M1** 作用于 [A,B]（gap 1 < 2）、
**E.VIA_M2** 作用于 V（detail null —— 没有 M2 图形包含 V）。deck 的布尔规则也击中 V，
但布尔命中**不是**几何违规，从不被收集 —— 计数保持 3，不是 4。

下面所有内容都由检查程序生成；你自己运行：

```bash
python3 examples/violation_markers_check.py --show        # every table, with full detail
python3 examples/violation_markers_check.py --vs-node     # + 0-DELTA parity vs the JS core
```

## API（要实现的内容）

```python
def collect_violations(data) -> {"violations": [...], "count": int}:
    """The whole deck -> ONE list: width ++ space ++ enclosure, in that order."""

# optional (Labs 03-05 functions; checked when present, SKIP otherwise):
def check_width(data) -> {"violations": [...], "count": int}
def check_spacing(data) -> {"violations": [...], "count": int}
def check_enclosure(data) -> {"violations": [...], "count": int}
def check_boolean(data) -> {"hits": [...], "count": int}
```

`data` 是实例字典 `{"chip", "layers", "shapes", "deck"}`：图形是
`{"id", "layer", "x0", "y0", "x1", "y1"}`，坐标为**整数**（检查程序拒绝
非整数输入 —— 保证 Python 和 JS 两个副本值相等的浮点策略），deck
规则携带 `"id"`、`"type"` 及其类型专属键。用
`python3 examples/violation_markers_check.py --impl my_impl.py` 检查你的文件；缺失函数报告 `SKIP`。

## 精确规则

1. **有序连接，不是集合并集。** `collect_violations(data)` = 宽度违规
   `++` 间距违规 `++` 包含违规，**顺序固定**（先宽度，然后间距，最后包含 —— 两个副本一致）。
   不去重，不重新排序：列表顺序是基准答案的一部分。
   deck 顺序**不**决定列表顺序（见 `ex_collect_order.json`）。
2. **每条记录都携带 `rule_id`** —— 产生它的 deck 规则的 id（`W.M1`、
   `S.M1`、`E.VIA_M2`，…）。收集后的列表**异构，以 `rule_id` 为键**：
   宽度/间距记录有 `{rule_id, type, layer, shapes, value, limit}`；包含记录
   改为有 `{rule_id, type, shapes, inner, outer_layer, inner_layer, limit, detail}` ——
   没有 `value`/`layer` 键。方案差异**在收集后保留**。
3. **宽度子顺序**（Lab 03，一行）：按**deck 顺序**遍历每个宽度规则，按**输入顺序**遍历该规则层上的每个图形；
   当 `thin = min(w, h) < limit` 时违规（严格 ——
   相等通过）。
4. **间距子顺序**（Lab 04，一行）：按 deck 顺序遍历每个间距规则，同层对按**输入顺序**
   （`i<j`）；y 投影必须**严格**重叠（y-touching 不构成对）；
   当 `gap < limit` 时违规（严格 —— 相等通过；x-touching 或 x-overlapping
   给出 gap 0，当 limit > 0 时**违规**）；标记图形按 x0 排序 **[左, 右]**
   （x0 相等：第一个输入图形是“左”）。
5. **包含子顺序**（Lab 05，一行）：按 deck 顺序遍历每个包含规则，按输入顺序遍历每个 inner
   图形；当任何 containing 外层的四条边距都
   `>= limit` 时 inner**通过**（相等通过）；否则每个 inner **一条**违规，`detail` = 第一个
   containing 外层（输入顺序）边距失败的 —— 当没有任何外层
   包含 inner 时为 **null**。
6. **布尔排除（本 lab 的陷阱）。** 布尔命中（deck 的 `and_not` 规则 ——
   Lab 08 负责该规则类型）**不是**几何违规，**从不**被收集。
   在 tiny_drc 上布尔规则击中 V，然而 `violation_count` 保持 **3**，不是 4。
7. **计数基准答案。** 在 tiny_drc 上列表恰好是上面的 3 条记录，每条都有非空 `rule_id`
   且存在于 deck 中。
8. **整数坐标。** 非整数输入从一开始就被拒绝（检查程序的规则 8）。

## Pseudocode

```text
collect_violations(data):
    width_v   = check_width(data)      # Lab 03 semantics, deck order x input order
    space_v   = check_spacing(data)    # Lab 04 semantics, pairs in input order (i<j)
    encl_v    = check_enclosure(data)  # Lab 05 semantics, one record per failing inner
    return width_v ++ space_v ++ encl_v      # ORDERED concatenation — not a union,
                                             # not deck order; boolean hits excluded
```

## 基准答案表（粘贴自 `python3 examples/violation_markers_check.py --show`）

标准芯片（`tiny_drc.json`）：A M1 (2,2)-(10,6) · B M1 (11,2)-(15,5) · D M1 (18,2)-(19,8) ·
C M2 (4,8)-(14,12) · V VIA (5,3)-(7,5)；deck：W.M1/W.M2/W.VIA（宽度 3/3/2）、S.M1/S.M2
（间距 2/2）、E.VIA_M1/E.VIA_M2（包含 1/1）、B.VIA_M1_not_M2（布尔 and_not）。

tiny_drc 上的收集列表（检查程序 `collect/canonical`）：

| # | rule_id | type | shapes | value / detail | limit |
|---|---|---|---|---|---|
| 1 | `W.M1` | width | [D] | value 1 (thin = min(1,6)) | 3 |
| 2 | `S.M1` | space | [A, B]（按 x0 左优先）| value 1（gap）| 2 |
| 3 | `E.VIA_M2` | enclosure | [V] | detail **null**（没有 M2 图形包含 V）| 1 |

`E.VIA_M1` 通过：V 位于 M1 A 内，边距左 3 / 右 3 / 下 1 / 上 1，都
`>= 1`（检查程序 `func/canonical_enclosure`）。布尔规则击中 V（1 次命中，检查程序
`func/canonical_boolean`），但**完全不**出现在上面的列表中。

逐测量跟踪（来自 `--json` → `measurements`，每条都由课程引擎重新验证）：

| 测量 | Value | Limit | 判定 |
|---|---|---|---|
| width A | 4 | 3 | 通过 |
| width B | 3 | 3 | 通过（相等） |
| width D | 1 | 3 | **违规** |
| width C（M2） | 4 | 3 | 通过 |
| width V（VIA） | 2 | 2 | 通过（相等） |
| space A–B | 1 | 2 | **违规** |
| space A–D | 8 | 2 | 通过 |
| space B–D | 3 | 2 | 通过 |

所有基准答案表（16 个 collect 表 + 6 个 per-type func 表 + 8 个 quiz 重新计算 ——
**50 PASS，0 FAIL**；加 `--vs-node`：在 16 个 collect probe +
4 个 per-type probe + 3 个 hardcoded-copy guard 上 **73 PASS，0 FAIL，0 DELTA**）：

| 表 | 预期 | 原因 |
|---|---|---|
| `collect/canonical` | 上面的 3 条记录，按该顺序 | 计数基准答案；布尔命中被排除 |
| `collect/canonical_reversed` | 同 3 条记录 | 输入反转在这里没有变化（per-shape 规则；唯一的一对仍按 x0 为 [A,B]）|
| `collect/p1_collect_order` | [W.M1 作用于 Q，S.M1 作用于 [P,Q]，E.VIA_M2 作用于 R] | deck 把**间距**规则列在第一 —— 收集顺序按**类型**，R 上的布尔命中被排除 |
| `collect/p2_boolean_excluded` | `[]`（计数 0）| 布尔命中存在，零几何违规 —— collect 报告 0，不是 1 |
| `collect/p3_equal_limit` | `[]` | thin 3 == 3，gap 2 == 2，边距 1 == 1：三种类型相等都通过 |
| `collect/p4_touching` | 1 条记录：S.M1 作用于 [T1,T2]，value **0** | x-touching 给出 gap 0 < 2 且**违规**；y-touching 不形成对 |
| `collect/p5_enclosure_detail` | 2 条记录：V2（detail = Oa，边距 1/4/1/4），V3（detail null）| V1 经第二个外层通过（任意通过优先）；V2 的 detail 是**第一个**失败的外层；V3 没有 containing 外层 |
| `collect/p6_pair_order` | [S.M1 [A,B] v1，S.M1 [B,C] v1] | 对按输入顺序形成（i<j）|
| `collect/p6_pair_order_reversed` | [S.M1 [B,C] v1，S.M1 [A,B] v1] | 输入反转反转对的顺序 —— 顺序是基准答案的一部分 |
| `collect/p7_equal_x0_tie` | [S.M1 [T1,T2] v0] | x0 相等 → **第一个输入**图形是“左”(<=) |
| `collect/p7_equal_x0_tie_reversed` | [S.M1 [T2,T1] v0] | 输入反转翻转该平局 —— 固定 <= 规则 |
| `collect/ex_*`（5 个文件）| 见下表 | 每个文件恰好翻转一个概念 |

额外示例文件（每个恰好翻转一个概念；都在 `examples/`）：

| 文件 | 概念 | 检查程序结果 |
|---|---|---|
| `ex_boolean_excluded.json` | 布尔命中存在，零几何违规 | 计数 **0**，不是 1（A 宽度 thin 8 ≥ 3 通过；无 M1 对；V 在 A 内边距 2/4/2/4 ≥ 1；布尔命中 V）|
| `ex_collect_order.json` | deck 把 S.M1 **第一**列出 | 列表仍是 [宽度 Q，间距 [P,Q]，包含 R] —— 类型顺序胜过 deck 顺序；R 上的布尔命中被排除 |
| `ex_equal_limit.json` | 三种类型都恰好达到 limit（M2/VIA 变体）| 计数 **0**（thin 3 == 3，gap 2 == 2，边距 1 == 1）|
| `ex_enclosure_detail.json` | 任意通过优先 + 第一个失败的 detail + null | 2 条记录：V2（detail Oa，边距 0/5/0/5），V3（detail null）；V1 经 Ob 通过 |
| `ex_touching.json` | x-touching 对 y-touching | 1 条记录：S.M1 作用于 [T1,T2]，value **0**；T1–T3 y-touching 不形成对 |

## pattern 场景数据（`--json`）

`python3 examples/violation_markers_check.py --json` **exact** 输出 lesson-animator
pattern-scene 数据 shape（storyboard.md “Pattern scene”）：`chip`、`layers`、`colors`、
`shapes`、`rules`、`markers`、`measurements`。`rules` 映射**从 deck 派生**：
`min_width {M1:3, M2:3, VIA:2}`、`min_space {M1:2, M2:2}`、`min_enclosure {VIA_in_M1:1、
VIA_in_M2:1}`（与 `pattern-matching-core.js` RULES 相同；布尔规则没有场景表示）。`markers` 按收集顺序列出收集后的**宽度 + 间距**记录，
映射到场景 schema `{type, layer, shapes, value, limit}` —— **没有 `rule_id`**（场景
marker schema 没有）和**没有包含 marker**（场景没有包含 overlay；引擎以两种方式拒绝任何不被图形+rules 隐含的宽度/间距文件 marker）。
端到端验证：用 `--data <该 --json>` 构建的 proof 课程通过
`check_lesson.py`，**0 错误，0 警告** —— “12 marker(s)/measurement(s) 由引擎重新计算，全部相等”
，claims 3/3。对故事板的后果：tiny_drc 上引擎可验证的 marker 计数是 **2**
（`{"markers": 2}` 通过；`{"markers": 3}` 失败 —— 实测）；第三条收集的违规（E.VIA_M2 作用于 V）和每个 `rule_id`
都在** overlay 文本和 lab UI 标记表**中传递，从不在场景 marker 对象中。

## 试一试

```bash
# full self-check with every table in detail
python3 examples/violation_markers_check.py --show

# check your own implementation (SKIP = function not written yet)
python3 examples/violation_markers_check.py --impl my_impl.py

# 0-DELTA parity with the browser lab's JavaScript core (node required)
python3 examples/violation_markers_check.py --vs-node

# the lesson-animator pattern-scene data file (Stage 5b --data input)
python3 examples/violation_markers_check.py --json > /tmp/drc-data.json
python3 examples/violation_markers_check.py --json --data examples/ex_collect_order.json

# proof the tables bite: each wrong/ file must FAIL (exit code 1)
python3 examples/violation_markers_check.py --impl examples/wrong/wrong_includes_boolean.py
python3 examples/violation_markers_check.py --impl examples/wrong/wrong_constant_answer.py
```

`examples/wrong/` 画廊 —— 每个文件恰好破坏一条规则，检查程序捕获它
（FAIL 计数通过在每个文件上运行 `--impl` 实测；每个文件 exit 1）：

| 错误文件 | 缺陷 | 捕获方式（实测）|
|---|---|---|
| `wrong_includes_boolean.py` | 布尔命中追加到收集列表 | 10 FAIL：`collect/canonical`、`canonical_reversed`、`p1`、`p2`、`ex_boolean_excluded`、`ex_collect_order` + quiz q1、q2、q4、q6（canonical 计数 4 而不是 3）|
| `wrong_deck_order.py` | 按 deck 顺序迭代而不是按类型顺序连接 | 3 FAIL：`collect/p1_collect_order`、`collect/ex_collect_order`、quiz q7 —— **通过 `collect/canonical`，因为 canonical deck 把宽度规则列在第一；这就是陷阱** |
| `wrong_constant_answer.py` | 记住 canonical 基准答案，忽略输入 | 15 FAIL：所有 14 个非 canonical collect 表 + quiz q6 —— **按构造通过 `collect/canonical`；这就是陷阱** |
| `wrong_missing_rule_id.py` | 记录不携带 `rule_id` | 20 FAIL：12 个有记录的 collect 表 + 全部 6 func 表 + quiz q3、q8 |
| `wrong_mutates_input.py` | 排序调用者的 shapes 并原地重写 deck | 8 FAIL：在每次变异实际上改变其输入的表上进行输入完整性检查 —— 一个改变状态的检查不是检查 |
| `wrong_equal_fails.py` | 宽度/间距用 `<=`，包含边距用 `>`（相等失败）| 9 FAIL：`collect/canonical`、`canonical_reversed`、`p3_equal_limit`、`ex_equal_limit`、`func/canonical_width`、`func/canonical_enclosure` + quiz q1、q2、q5 |

## 起始提示（问 *为什么*）

- 用一句话解释：为什么 tiny_drc 上的收集列表有 3 条记录，尽管 deck
  有 8 条规则而且布尔规则也击中 V。
- 为什么是收集顺序 宽度 → 间距 → 包含 而不是 deck 顺序？如果你按写好的顺序迭代 deck，`ex_collect_order.json` 上什么会坏？
- 为什么 `ex_boolean_excluded.json` 报告 0 个违规而它的布尔规则却击中？
- 在 `ex_enclosure_detail.json` 上，为什么 V1 不产生记录尽管外层 Oa 使其失败 ——
  以及为什么 V2 的 `detail` 名字是 Oa 而不是 Ob？
- 为什么 x-touching（gap 0）违规而 y-touching 完全不形成对？
- 如果宽度使用 `<=` 而不是 `<`，tiny_drc 上什么会改变？哪些图形会翻转？

## 下一个 lab

收集列表混合单层规则（`W.M1`、`S.M1`）和跨层规则
（`E.VIA_M2`）。deck 中哪些规则真正跨层？**Lab 07 对
deck 分类。**

# 年轮 · 数据规范（M2 定稿，M5 扩展先秦）

- 版本：v0.3（2026-12-31，对应 `meta.dataVersion = 0.3.0-m5`；M5 前推至前 841 年，v0.2 为 M2 全量口径，v0.1 为 M0 样板口径）
- 关联文档：[PRD.md](./PRD.md) §5 数据设计、§6.4 数据校验

本文档记录 M0 期间落定的数据字段约定、录入规则与校验方式，是 M2 全量录入的执行依据。

---

## 1. 范围与当前覆盖

- 最终目标范围：公元前 841 年（共和元年，确切纪年起点）—1949 年（PRD §3.1）。
- 当前覆盖（`meta.coveredRanges`）：单段 `前 841—1949`（label「全段（前841—1949）」）。

| 时期（dynasty.period） | 年代 | 纪年条目 |
|---|---|---|
| 先秦 | 前 844—前 256（主范围自前 841） | 60 |
| 秦汉 | 前 221—220 | 88 |
| 三国两晋南北朝 | 220—589 | 261 |
| 隋唐五代 | 581—979 | 130 |
| 宋辽金西夏 | 960—1234 | 132 |
| 元 | 1206—1368 | 16 |
| 明清 | 1368—1911 | 38 |
| 民国 | 1912—1949 | 2 |

- 条目统计：dynasties 26 / regimes 74 / rulers 390 / eras 727（年号 654、帝王纪年 72、民国 1）；别名索引 845 个检索词（M5 新增 82 个：60 个纪年名 + 19 个 opencc 繁体别名 + 3 个手写别名 `周僖王` / `秦宪公` / `秦缪公`）。
- 重名年号：`meta.allowedAmbiguousNames` 共登记 119 个检索词（简繁各一份，对应同一批重名年号），解析时返回 `ambiguous` 候选列表。
- 覆盖检查：前 841—1949 **无缺口年份**（每年至少有一条纪年覆盖）。
- 先秦口径（M5）：
  - **周王室**（dynasty/regime `zhou`，先秦王室，main）：共和行政—周赧王共 28 条 `ruler` 纪年，前 841—前 256 逐年连续；共和行政 ruler 名「共和行政」，era 名「共和」（`共和元年 = 前 841`）。周敬王卒年取前 476（元王元年前 475）；景王与敬王同音，id 分别 `zhou-jingwang` / `zhou-jingwang2`。
  - **秦国君**（dynasty/regime `qin-guo`，main）：秦仲—秦庄襄王共 32 条 `ruler` 纪年，前 844—前 247 逐年连续；秦仲元年前 844，故前 842—前 844 早于主覆盖范围仍可查（与旧有秦王政前 246—前 222 同理），前 841 年为周共和元年并列秦仲四年。
  - **秦王政**（前 246—前 222）归属不变：仍在 regime `qin`（秦）名下，作为秦始皇纪年的前置条目衔接「秦国」末代庄襄王三年（前 247）。
  - **未收**：春秋战国诸侯国纪年（鲁、齐、晋、楚、燕、宋、卫、陈、蔡、曹、郑、吴、越、田齐、韩、赵、魏等）；西周共和（前 841）以前周王纪年。
- 已存在但**无年号可录**的政权只建 regime、不建 era（note 说明）：大理、荆南（南平）、楚；北元、西辽及十国中沿用他朝年号者未单列 era。

## 2. ID 约定

- 全部小写拼音；多音节用连字符分隔：`ming-main`、`nanming`、`houjin`、`qing-main`、`minguo`。
- 年号 id 取年号拼音：`chongzhen`、`jianan`、`wanli`。
- **同音/重名加后缀消歧**：
  - 同拼音不同年号：`yuanfeng`（元封，武帝）/ `yuanfeng-zhao`（元凤，昭帝，加朝代号）；`heping`（河平，成帝）/ `heping-huan`（和平，桓帝）；`yuanshou`（元狩）/ `yuanshou-ai`（元寿，哀帝）。
  - 帝王纪年带前缀：`qin-zhengwang`、`qin-shihuang`、`qin-ershi`、`han-gaozu`…
  - 大西政权年号「大顺」：`daxi-dashun`（与李自成国号区分）。
- 帝王 id 取姓名拼音：`zhuyoujian`、`liubang`、`huangtaiji`；重名加后缀数字（如 `liuying` / 后续若遇重名另议）。
- 先秦 `ruler` 与 `ruler` 型 era 一一对应，ruler id 与 era id 同串（如 `zhou-pingwang`、`qin-xiaogong`）；共和行政 id 为 `gonghe`（era 名「共和」）。
- 同音/重名消歧（M5 新增）：周景王 `zhou-jingwang` / 周敬王 `zhou-jingwang2`；周釐王 `zhou-xiwang`（又名僖王）；秦厉共公 `qin-ligonggong`、秦灵公 `qin-linggong`；秦后惠公 `qin-houhuigong`、秦出公 `qin-chugong`。
- 五张表各自内部 id 唯一；`regime.id` 与 `dynasty.id` 允许同名（分别建索引，互不引用）。

## 3. 字段细则（在 PRD §5.2 之上的补充约定）

### eras.json

| 约定 | 说明 |
|---|---|
| `kind` | `era` 年号；`ruler` 无年号时期的帝王纪年；`republic` 民国纪年（视同年号型，年次 = 年份 − firstYear + 1） |
| `countBaseYear` | 仅 `ruler` 类型必填。年次计数基准年 ≠ `firstYear` 时使用：秦始皇沿用秦王政计数（基准 前 246），使 `秦始皇二十六年 = 前 221`。因此 **秦王政与秦始皇拆为两条** `ruler` 记录，各自 `firstYear/lastYear` 为称谓生效区间，`countBaseYear` 同为 前 246 |
| `firstYear` / `lastYear` | 该称谓/年号**有效年次区间**对应的公元年；对 `ruler` 类型必须 ≥ `firstYear - countBaseYear + 1` 的年次范围自洽（`countBaseYear ≤ firstYear`） |
| 年次公式 | `n = year − (countBaseYear ?? firstYear) + 1`；合法年次 `n ∈ [firstYear − base + 1, lastYear − base + 1]` |
| `aliases` | 繁体、异体、常见误写（`崇祯 → 崇禎/崇桢`、`万历 → 萬曆/万歴`）。繁体别名由 `npm run build:aliases`（`scripts/build-aliases.mts`，opencc-js cn→tw）构建期展开并写回 `eras.json`，幂等、手写别名保留 |
| `note` | 改元时间（「建武三十二年（56年）四月改元建武中元」）、边界说明（「泰昌元年仅含 1620 年八月至十二月」）、争议/沿革（「台郑沿用永历纪年至 1683 年」「靖难后曾革除建文年号」） |
| `source` | 来源简称，当前统一「中国历史纪年表」；不同来源时填具体工具书简称 |

### regimes.json

- `legitimacy`：`main` 主体王朝/政权（含后金、清、明、民国）；`regime` 并存/割据（南明、玄汉）；`rebel` 民变/短命政权（大顺、大西）。
- 一个归组只放一条政权的 `dynastyId` 归属：后金归 `qing`（清前身），南明归 `ming`。
- 存续年份取「纪年实际起止」而非名义建国日：`xihan` 起于前 206（汉元年），`qing` 起于 1616（后金建立），`ming` 止于 1662（含南明）。

### rulers.json

- `rulerId` 与 era 的对应：皇太极跨后金/清两政权（天聪→后金、崇德→清），`rulers.regimeId` 填主政权 `qing-main`，校验器不强制 `era.regimeId === ruler.regimeId`。
- 两度在位（明英宗正统+天顺）记为同一位 ruler，`reignStart/reignEnd` 取首末。
- `personalName` 可省略（李自成、张献忠无另名）。

### dynasties.json

- `startYear/endYear` 取该朝代下所有 regime 的并集跨度，`note` 写明包含关系（如「明 含南明」）。
- `order` 按历史时序留出间隔（10、11、12、13），便于 M2 插入。

### meta.json

- `coveredRanges`：校验脚本只在此范围内检查「无缺口」，M2 每补一段就加一段。
- `allowedAmbiguousNames`：登记确属重名的年号名（如 M2 的「建元」「天祐」），否则别名重复直接判错。
- `range`：产品最终目标范围（前 221—1949），不随样板段变化。

## 4. 关键规则

1. **无公元 0 年**：内部整数，公元前用负数（前 221 = `-221`，前 1 = `-1`，公元 1 = `1`）。所有年份字段（含 `countBaseYear`、`reignStart` 等）禁止 0。
2. **时序相邻**：`nextChrono(-1) = 1`，其余 `y + 1`。用于判断改元是否无缝。
3. **改元当年边界重叠允许**：同政权年号排序后，后一年号 `firstYear` 必须 `≥ 前一年号 lastYear`；相等即「同年改元」（如 `始元 -86..-80` → `元凤 -80..-75`、`建初 76..84` → `元和 84..87`、`天启 1627` → `崇祯 1628` 不重叠；`中平 184..189` → `光熹 189` → `昭宁 189` → `永汉 189` 同年三改元）。若 `firstYear < prev.lastYear` 判**重叠错误**。
4. **断档只告警**：`cur.firstYear > nextChrono(prev.lastYear)` 输出 `[gap]` 警告并在报告中列出，不阻断（如政权更替年无该政权纪年属正常）。
5. **年号名唯一性**：所有 `name + aliases` 的检索词全局不得指向多个纪年，除非登记在 `meta.allowedAmbiguousNames`。
6. **帝王纪年不跨称谓**：同一帝王不同称谓（秦王政/秦始皇）或不同年号制度分开建条；一个年号多次使用的（如汉「后元」仅武帝一次）照实录入。
7. **并入正朔的改元**：如王莽居摄、初始归西汉孺子婴名下（`regimeId: xihan`），新朝从 `始建国` 起。
8. **不收无纪年区间**：如秦王子婴（前 206）无纪年，不建条；该年由汉高祖元年覆盖。
9. **判定「年」的粒度**：只到年，不拆月日；改元月份写入 `note`。年号首年若跨公历年（如崇祯元年始于 1628 年正月初一前后），仍按「年号元年 = 1628 年」整年对应。

## 5. 断言表（fixtures/assertions.json）

- 每条：`{ id, query, expect }`。`query` 为**用户原始输入文本**，即产品验收口径；`expect.type` 六种：

| expect.type | 字段 | 含义 |
|---|---|---|
| `ad-year` | `year`, `ganzhi`, `zodiac`, `eras[{eraId,n}]` | 公元年 → 干支/生肖 + 该年**全部**并列纪年（集合比较） |
| `era-year` | `eraId`, `n`, `year` | 历史纪年 → 公元年 |
| `era` | `eraId`, `firstYear`, `lastYear`, `totalYears` | 仅年号名 → 年号详情 |
| `out-of-range` | `eraId`, `min`, `max` | 年次越界（如「崇祯二十年」max 17；「秦始皇元年」min 26） |
| `ganzhi` | `ganzhi`, `containsYears`, `excludesYears` | 干支查询，只校验成员而不锁死全表（避免样板段范围变化时频繁改断言） |
| `ambiguous` | `n`, `candidates[{eraId,year}]`（严格）或 `has[{eraId,year}]`（子集） | 重名年号消歧：候选集合与各候选换算结果（越界候选 year 为 null） |
| `invalid` | — | 0、零年、乱码、非法写法 |

- 当前 230 条全过（M0 127 + M2 76 + M5 27）；M2 起真实数据已含重名年号，`amb-*` 断言直接覆盖 `parse` 的候选消歧；M5 新增 8 条 `ad-year`、17 条 `era-year`、2 条 `out-of-range`（覆盖前 841、前 771、前 520、前 441、前 256、前 250、前 247、前 230 及共和/周王/秦君纪年）。

## 6. 校验脚本

- 位置：`scripts/validate-data.mts`（主入口）、`scripts/assertions.mts`（断言执行，已改为调用 M1 的 `src/lib/parse.ts` / `src/lib/convert.ts`，M0 的最小解析器已移除）。
- 运行：`npm run validate:data`；别名展开：`npm run build:aliases`；类型检查：`npm run typecheck`；单测：`npm test`。
- 检查项：zod schema → id 唯一 → 引用完整性 → 规则（ruler 必有 countBaseYear、非 ruler 不得有）→ 区间合法性 → 同政权重叠/断档 → 别名唯一 → 覆盖缺口 → 断言表 → 统计报告。
- M0 已用注入错误做负面验证：重叠年号、别名冲突、非法 countBaseYear、改错末年/元年，均被拦截并给出定位信息。

## 7. 录入注意（易错点）

- 前/后年份：`建初/元和/章和` 是公元后 76—88 年，勿误录为负数。
- 干支跨公元前无 0 年：`astro = year < 0 ? year + 1 : year`，`干支位 = (astro − 4) mod 60`；壬申在前 221—220 内是 `-169, -109, -49, 12, 72…`。
- 开国前沿用前朝年号不单列：顺治起 1644（1643—1644 沿用崇德）、康熙起 1662（1661 沿用顺治）、雍正起 1723、乾隆起 1736、顺治同理。
- 同年多次改元（189 年光熹/昭宁/永汉）：逐条建 era 并在 note 说明。
- 重名年号：简繁全部检索词登记在 `meta.allowedAmbiguousNames`（119 个），消歧断言见 `fixtures/assertions.json` 的 `amb-*`。
- 同 id 不同年号须加后缀：`huangchu`（魏）/`huangchu-qin`（后秦）、`taihe-wei`/`taihe-jin`/`taihe-jurchen`、`dading-zhou`/`dading-jin`、`zhenyuan`/`zhenyuan-jin`、`zhide-chen`/`zhide`、`tianbao-tang`/`tianbao-wuyue`、`tianfu-tang`/`tianfu-houjin` 等；繁体别名由脚本自动生成，勿手改。
- 同政权不重叠：并行年号须拆独立 regime —— `beiwei-lang`（北魏安定王，汉中兴 531—532）、`sui-gong`（隋恭帝，义宁 617—618）、`yin`（殷，王延政，天德 943—945）。
- 武周并入 `tang`（618—907 连续，武则天 rulers 与年号在唐内）。
- 无年号区间用 `kind: 'ruler'` 补覆盖：西魏废帝/恭帝、北周孝闵帝/明帝等。
- 三处 `[gap]` 告警属史实断档（已在 era.note 说明）：西秦 400—409（灭于后秦后复国）、南凉 404—408（去年号）、吴越 912—924（改用后梁/后唐年号）。
- 先秦（M5）：
  - 周王纪年逐年连续，其中改元交界同年/重叠均为规则允许边界：景王末年 = 悼王元年（前 520）、贞定王末年 = 哀王/思王元年（前 441，哀王、思王同年各 1 年）。
  - 秦君纪年：秦宁公（史记作宁公）别名 `秦宪公`；秦穆公别名 `秦缪公`（繁体由脚本展开为 `秦繆公`）；周釐王别名 `周僖王`。
  - 两位秦惠公不重名：春秋秦惠公（`qin-huigong`，前 500—前 492，名「秦惠公」）与战国秦后惠公（`qin-houhuigong`，前 399—前 387，名「秦后惠公」，note 说明）。两位出子/出公：`qin-chuzi`（秦出子，前 703—前 698）与 `qin-chugong`（秦出公，前 386—前 385，note 注明亦称秦出子）。
  - 秦仲元年为前 844（早于主覆盖范围 3 年），覆盖检查不要求前 844—前 842，但这 3 年可查到秦仲纪年。

## 8. M2 完成情况与遗留（历史记录）

已完成：
1. 补齐「三国两晋南北朝、隋唐五代、宋辽金西夏、元」各段，`coveredRanges` 扩为前 221—1949 全段（24 朝代 / 72 政权 / 330 帝王 / 667 纪年）。
2. `scripts/build-aliases.mts` + `npm run build:aliases`：opencc-js 展开繁体别名写回 `eras.json`（新增 260 个，幂等；opencc 将「咸」误转「鹹」已还原）。
3. 重名年号消歧清单（`allowedAmbiguousNames` 119）与断言：断言表 203/203 全过（新增 M2 断言 76 条，含 `ambiguous` 类型；`scripts/assertions.mts` 已支持 `ambiguous` 比较）。

遗留（不阻塞 M2）：
- 诸侯国纪年（春秋战国）与大理、荆南、楚等无年号政权的年号细目留待后续（M5 已收周王室与秦国君，诸侯国仍未收）。
- `npm run build` 全链路（build-aliases → validate → tsc → vite build）在 M3 接入前端时落地，当前只有 `validate:data` / `build:aliases` / `typecheck` / `test`。

## 9. M5 完成情况（前推至前 841）

已完成（2026-12-31）：
1. 新增时期「先秦」：dynasty/regime `zhou`（周，前 841—前 256）与 `qin-guo`（秦国，前 844—前 247）；`dynasty.order` 分别 -10、-5，排在秦汉之前。
2. 新增 60 位 ruler / 60 条 `ruler` 型纪年（`countBaseYear = firstYear`，`source: 中国历史纪年表`）：周王室 28 条（共和行政至周赧王）、秦国君 32 条（秦仲至秦庄襄王）；`meta.range.startYear = -841`，`coveredRanges` 改为前 841—1949，`dataVersion = 0.3.0-m5`。
3. `npm run build:aliases` 新增繁体别名 19 个；`npm run validate:data` 无缺口、无别名冲突、断言表 230/230；单测 87/87、`tsc --noEmit`、`npm run build` 通过。
4. 同步：`fixtures/assertions.json`（+27 条）、`src/lib/lookup.test.ts`、`AboutPage`/`YearPage`/`HomePage`/`ResolutionPanel` 范围文案、PRD §3.1/§6.6/§8.1/§9/§10/§11、本文件。

遗留：
- 春秋战国诸侯国纪年（鲁、齐、晋、楚、燕、宋、卫、陈、蔡、曹、郑、吴、越、田齐、韩、赵、魏等）未收录，建议作为下一阶段。
- 西周共和（前 841）以前的周王纪年（厉王及更早）未收。
- 首屏 JS gzip 已达 148.7KB（预算 150KB），后续扩充数据需拆分数据包或按需加载。

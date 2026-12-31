# 年轮（nianlun）产品需求文档（PRD）

- 版本：v0.1（草案）
- 日期：2026-12-31
- 状态：待评审

---

## 1. 产品概述

### 1.1 一句话定位

**年轮**是一个中国历史纪年与公元纪年的双向换算工具：输入公元年份，查看当年中国各政权的历史纪年；输入历史纪年（年号纪年、帝王纪年、民国纪年、干支），查看对应公元年份。

### 1.2 背景与问题

- 读史、看古装剧、查族谱/地方志时，经常遇到「崇祯五年」「康熙元年」这类纪年，需要换算成公元年份。
- 已有工具（网页年表、百科条目）多为单向、静态表格，检索体验差，且难以处理**分裂时期多政权并存**（如 1632 年同时存在明崇祯五年、后金天聪六年）。
- 历史纪年数据需要严谨：年号重名、改元于年中、公元无 0 年、一年多种纪年并存，都是容易出错的点，普通通用计算器无法处理。

### 1.3 目标用户

| 用户 | 场景 |
|---|---|
| 历史爱好者 / 学生 | 阅读史书时快速换算纪年 |
| 内容创作者（历史类自媒体、编剧） | 核对剧情年份、确认同期政权纪年 |
| 家族史 / 地方志研究者 | 将族谱、碑刻上的年号换算为公元年 |
| 普通大众 | 看到影视剧、新闻中的年号产生好奇 |

### 1.4 产品目标

1. **双向换算准确、秒出结果**：核心年份换算准确率 100%（以收录数据为准），本地查询响应 < 50ms。
2. **覆盖完整**：公元前 841 年（共和元年）—1949 年主要政权纪年全覆盖（具体范围见 §3.1）。
3. **可并行查看**：分裂时期同一公元年并列展示全部政权纪年。
4. **可浏览可探索**：除搜索外，能按朝代 → 政权 → 年号逐级翻阅。

### 1.5 非目标（v1 明确不做）

- 不处理月、日粒度换算（不涉及农历公历互转、闰月、节气分界）。
- 不收录外国年号（日本、朝鲜、越南等）。
- 不做用户账号、收藏同步、后台编辑系统、开放 API、原生 App。
- 不做繁简双语界面（但**检索时支持繁体输入**，见 §5.2）。

---

## 2. 核心概念与规则

理解以下规则是数据建模和换算逻辑的基础，也是本产品区别于普通年份计算器的核心。

### 2.1 年份表示

- 公元纪年内部统一用**整数**表示：正数 = 公元后，负数 = 公元前，**不使用 0 年**（公元前 1 年记为 `-1`，公元 1 年记为 `1`）。
- 换算：公元前 N 年 ⇔ `-N`；展示时 `≤ -1` 显示「公元前 N 年」，`≥ 1` 显示「公元 N 年」（公元后 1—1000 年显示「公元」，更晚可省略「公元」为展示细节）。

### 2.2 历史纪年的四种类型

| 类型 | 示例 | 说明 |
|---|---|---|
| 年号纪年 | 崇祯五年 = 1632 年 | 主体形态，一条年号覆盖其起止年，年次 = 公元年 − 元年 + 1 |
| 帝王纪年（无年号） | 共和元年 = 前 841 年；秦王政元年 = 前 246 年；秦始皇二十六年 = 前 221 年 | 用于年号出现之前及先秦。注意秦始皇纪年延续秦王政的计数（二十六年 = 前 221），需要单独的计数基准年 |
| 民国纪年 | 民国元年 = 1912 年 | 元年 = 1912，年次 = 公元年 − 1912 + 1 |
| 干支纪年 | 壬申年（1632 年） | 60 年循环，**必须依附于公元年份**展示；干支以正月初一/立春为界存在争议，本产品按"该年干支"整年展示，并注明仅作参考 |

### 2.3 多政权并存

同一年份可能对应多条历史纪年，必须**并列展示**，不得互相覆盖。典型时期：春秋战国、三国、东晋十六国、南北朝、五代十国、辽宋金西夏、明清之际（明/后金/南明/张献忠大西/李自成大顺）。

### 2.4 收录口径

每条纪年记录带 `legitimacy` 标签：

- `main`：正统/主体王朝（如明、清）
- `regime`：并存政权/割据政权（如辽、金、西夏、南明、后金、吴三桂周）
- `rebel`：民变/农民政权及短命帝制（如李自成大顺、张献忠大西、太平天国、洪宪）

默认全部按「主次分组」展示，`rebel` 组可折叠，避免喧宾夺主。

### 2.5 年号边界规则

- 年号记录 `firstYear`（元年对应的公元年）与 `lastYear`（末年对应的公元年），年次 = `year - firstYear + 1`。
- 年中改元：只记录「元年 = 哪一年」，不拆分月日；在 `note` 中注明改元时间（如「崇祯：天启七年八月即位，次年改元」）。
- 超界输入（如「崇祯二十年」）：**不报错冷处理**，提示「崇祯仅有 17 年（1628—1644）」，并给出末年换算与相近建议。
- 年次为 0 或负数（如「崇祯零年」「崇祯前三年」）：提示该写法无效。

### 2.6 干支与生肖计算

- 干支、生肖以**天文纪年**计算：`astro = year < 0 ? year + 1 : year`（消除无 0 年）。
- 天干 = `(astro - 4) mod 10`（甲=0…癸=9）；地支 = `(astro - 4) mod 12`（子=0…亥=11）。
- 校验：1632 = 壬申（猴）；前 221 = 庚辰（龙）；1 = 辛酉。

---

## 3. 功能范围

### 3.1 数据覆盖范围

**时间范围：公元前 841 年（共和元年，确切纪年起点）至 1949 年（中华人民共和国成立）**；1949 年后仅提供公元年份展示并标注「无年号纪年」。

| 阶段 | 覆盖内容 |
|---|---|
| 先秦 | 周王室（共和元年—赧王五十九年，前 841—前 256）与秦国君（秦仲—庄襄王，前 844—前 247）帝王纪年；诸侯国纪年未收 |
| 秦—汉 | 秦、西汉、新、东汉（含帝王纪年与年号混用，前 140 建元为第一个年号） |
| 三国两晋南北朝 | 魏蜀吴、两晋、十六国主要政权、南北朝各朝 |
| 隋唐五代 | 隋、唐、五代、十国 |
| 宋辽金西夏 | 宋（北宋/南宋）、辽、金、西夏、大理等 |
| 元明清 | 元、北元（可选）、明、后金/清、南明、大顺、大西 |
| 近现代 | 中华民国（1912—1949） |

**当前规模**：26 个朝代 / 时期、74 个政权、390 位帝王、727 条纪年（年号 654、帝王纪年 72、民国 1），覆盖前 841—1949 无缺口。

> 西周共和（前 841 起）已纳入：收周王室纪年与秦国君纪年；春秋战国诸侯国纪年（鲁、齐、晋、楚、燕等）暂未收录，见 §10 待确认事项与 §12。

### 3.2 数据来源与质量

- 以权威工具书为基准：《中国历史纪年表》（方诗铭）、《中国历代纪元表》，辅以公开百科交叉校对。
- 每条纪年记录携带 `source` 字段（来源简称），争议/存疑条目写入 `note`。
- 构建期自动校验（详见 §6.4）：年份连续性、年次有效性、同政权年号不重叠、干支抽检。
- 目标：随机抽检 50 条关键换算（含帝王纪年、改元、并存政权）100% 正确。

---

## 4. 页面与交互设计

### 4.1 信息架构

```
首页（时间轴 · 公元纪年滚动浏览）      /（`/timeline` 为别名）
├── 搜索（双向搜索）                  /search
│   └── 搜索结果 / 公元年份页          /year/:year
│       └── 年号详情页                /era/:eraId
├── 朝代浏览                          /dynasty/:id → /regime/:id → /era/:eraId
├── 年表总览（按朝代分组的年号列表）  /browse
└── 关于与数据说明                    /about
```

### 4.2 搜索页（`/search`）：双向搜索

- 页面主体为**单一输入框**，自动识别输入类型，无需用户选择方向。
- 输入框下方给出示例 chips 可点击（如「崇祯五年」「1632」「康熙元年」「民国二十年」「庚午年」）。
- 输入过程实时解析（防抖 150ms），回车/点击跳转结果页。

**输入识别规则**：

| 输入形态 | 识别为 | 示例 |
|---|---|---|
| 纯数字 / 带「年」「公元」「AD」「BC」/ 带「前」或负号 | 公元年份 | `1632` `1632年` `公元1632年` `前221` `公元前221年` `-221` `BC 221` |
| 年号/帝王名 + 数字（支持中文数字与阿拉伯数字） | 年次换算 | `崇祯五年` `崇祯5年` `康熙元年` `秦始皇二十六年` `民国二十年` |
| 仅年号名 | 进入该年号详情（逐年列表） | `崇祯` |
| 仅干支（如 `壬申`、`壬申年`） | 干支查询（见下） | `壬申年` |

**解析细节**：
- 归一化：去空格、全角转半角、繁转简（`萬曆`→`万历`）、`元年` 视为 `1`。
- 年号别名表：支持异体与常见写法（如 `万歴`、`崇禎`）。
- 重名年号消歧：多个政权使用过年号名（如「建元」「天祐」「太平」），展示候选列表（年号 + 政权 + 公元纪年），由用户点选。
- 容错：错别字（如 `崇桢`）用编辑距离/拼音给出「你是不是要找：崇祯」。
- 干支查询：返回 60 年周期内**本数据范围（前 841—1949）**的所有对应公元年列表（壬申 → 前 209、前 149 … 1632 … 1932）。

**非法输入反馈**：无法识别时提示示例；年次超界/为 0 时按 §2.5 提示。

### 4.3 结果展示

**A. 历史纪年 → 公元（`/year/:year` 的定位态）**

```
崇祯五年  →  公元 1632 年 · 壬申年（猴）

┌ 明 · 崇祯五年 ────────── 明思宗 朱由检 ┐
│ 崇祯元年 = 1628 年，共 17 年（1628—1644）│
└────────────────────────────────────────┘
← 1631 年（崇祯四年）        1633 年（崇祯六年） →
```

**B. 公元 → 历史纪年（`/year/:year`）**

```
公元 1632 年 · 壬申年（猴）

[主体政权]
  明            崇祯五年      明思宗 朱由检
  后金          天聪六年      皇太极
[割据/民变政权（可折叠）]
  （如有）
```

- 每条结果可点击进入对应年号详情页。
- 上一年 / 下一年快捷切换；支持 URL 直达与分享（`/year/1632`）。
- 边界说明文案：纪年按农历年对应到公元年，不精确到月日。

### 4.4 年号详情页（`/era/:eraId`）

- 头部：年号名、政权、帝王、在位起止、总年数、元年/末年公元年、简介（`note`）。
- 逐年列表：年次 ↔ 公元年 ↔ 干支，当前查看年份高亮。
- 同一政权相邻年号可互相跳转。

### 4.5 浏览页（`/browse` 及朝代/政权层级）

- 按历史时期分组（先秦秦汉、三国两晋南北朝、隋唐五代、宋辽金西夏、元明清、民国）列出朝代/政权卡片。
- 进入朝代 → 政权 → 帝王 → 年号列表，点击进入年号详情。
- 年表总览支持按年号名筛选（复用解析器的名字索引）。

### 4.6 时间轴首页（`/`，`/timeline` 为别名）

- 以公元纪年为纵轴（时间自上而下：前 841 在上、1949 在下）的连续时间轴：范围取 `meta.coveredRanges`（当前前 841—1949），按「无 0 年序数」线性等距；中心指针固定，内容在指针下滚动。
- 结构：桌面端左右两栏（`lg:grid-cols-[minmax(0,1fr)_minmax(0,280px)]`）——左栏为当前年信息卡；右栏卡片内竖向主朝代带与右侧刻度栏（自适应步长、跳过 0 年、标注公元前/公元后分界）、最右侧的竖向全段缩略索引条（点击/拖动定位）并排，下方是缩放与年份跳转控件；窄屏退化为单列（轴在上、信息卡在下）。
- 交互：滚轮/触控板滚动、拖拽平移、点击定位、键盘（↑/↓ 逐年，←/→ 同效；Shift ±10、PageUp/PageDown ±100、Home/End、+ / − 缩放）；视窗跨度档位 100—1000 年等差 100（默认 300）；轴视窗固定高度 420px（`sm` 起 480px）。
- 当前年信息卡：年份 + 干支生肖、主朝代与主政权链接、并存政权、当年全部纪年（复用 `yearEntries` / `groupByLegitimacy`，民变默认折叠）、`查看该年详情 →`。
- 深链：`/?year=1632`（`/timeline?year=1632` 等效）；当前年变化约 200ms 后以 `history.replaceState` 写回；非法 `year` 回退 1044（不 404）；`canonical` 固定站点根路径 `/`。
- 细节方案与实现记录见 [timeline-prd.md](./timeline-prd.md)。

### 4.7 关于与数据说明页（`/about`）

- 数据范围、来源、精度说明（年粒度、干支边界约定）、收录口径（正统/割据/民变）。
- 已知争议条目说明、纠错反馈方式（邮箱/Issue 链接）。

### 4.8 视觉与体验方向（简述，细节留给设计阶段）

- 「年轮」意象：以树木年轮/时间轴为主视觉元素，宋体/衬线标题 + 现代无衬线正文，纸墨质感、克制的配色。
- 移动端优先，单列布局；桌面端结果卡片居中，最大宽度约 960px。
- 键盘可用：输入框自动聚焦，结果列表可方向键切换。

---

## 5. 数据设计

### 5.1 文件组织

本地 JSON 存于 `src/data/`，构建时静态打包（数据量小，无需接口）：

```
src/data/
├── meta.json          # 数据版本、范围、来源说明
├── dynasties.json     # 朝代/时期分组
├── regimes.json       # 政权（并行展示的最小单位）
├── rulers.json        # 帝王
└── eras.json          # 纪年条目（年号 / 帝王纪年 / 民国）
```

### 5.2 实体定义

**dynasties.json**

| 字段 | 类型 | 说明 |
|---|---|---|
| id | string | 如 `ming` |
| name | string | 如 `明` |
| fullName | string | 如 `大明` |
| period | string | 时期分组，如 `元明清` |
| startYear / endYear | int | 公元，负数表示公元前 |
| order | int | 排序 |

**regimes.json**（政权）

| 字段 | 类型 | 说明 |
|---|---|---|
| id | string | 如 `ming-main`、`later-jin`、`nanming` |
| name | string | 如 `明`、`后金`、`南明` |
| dynastyId | string | 所属朝代/时期分组 |
| startYear / endYear | int | 存续年份 |
| legitimacy | `main` \| `regime` \| `rebel` | 展示分组 |
| note | string? | 备注 |

**rulers.json**（帝王）

| 字段 | 类型 | 说明 |
|---|---|---|
| id | string | 如 `zhuyoujian` |
| name | string | 常用称谓，如 `明思宗` / `崇祯帝` |
| personalName | string | 本名，如 `朱由检` |
| regimeId | string | 所属政权 |
| reignStart / reignEnd | int | 在位年份（公元） |

**eras.json**（纪年条目，核心表）

| 字段 | 类型 | 说明 |
|---|---|---|
| id | string | 如 `chongzhen`、`qing-shihuang-26`；重名时加政权前缀 |
| name | string | 年号名，如 `崇祯`；帝王纪年填帝王称法如 `秦始皇` |
| kind | `era` \| `ruler` \| `republic` | 年号 / 帝王纪年 / 民国纪年 |
| aliases | string[]? | 别名、异体写法 |
| regimeId | string | 所属政权 |
| rulerId | string? | 所属帝王（民国等可空） |
| firstYear / lastYear | int | 元年 / 末年公元年；对 `ruler` 类型指该纪年名称生效区间 |
| countBaseYear | int? | 仅 `ruler` 类型：年次计数基准年（如秦始皇纪年基准 = 前 246，使前 221 = 二十六年） |
| note | string? | 改元说明、争议注记 |
| source | string | 来源简称 |

**年次计算统一公式**：`年次 = year − (countBaseYear ?? firstYear) + 1`

### 5.3 示例记录

```json
{
  "id": "chongzhen",
  "name": "崇祯",
  "kind": "era",
  "aliases": ["崇禎", "崇桢"],
  "regimeId": "ming-main",
  "rulerId": "zhuyoujian",
  "firstYear": 1628,
  "lastYear": 1644,
  "note": "明思宗朱由检年号，天启七年八月即位，次年改元。",
  "source": "中国历史纪年表"
}
```

```json
{
  "id": "qin-shihuang",
  "name": "秦始皇",
  "kind": "ruler",
  "aliases": ["秦王政"],
  "regimeId": "qin",
  "rulerId": "yingzheng",
  "firstYear": -221,
  "lastYear": -210,
  "countBaseYear": -246,
  "note": "沿用秦王政纪年计数，二十六年 = 前 221 年。",
  "source": "中国历史纪年表"
}
```

### 5.4 索引（运行时构建，内存中）

- `eraByAlias: Map<string, eraId[]>`：归一化后的名称/别名 → 纪年条目（支持消歧）。
- `erasByYear`：年份区间 → 条目，用于公元 → 历史纪年查询（数据量小，二分/遍历即可）。
- 干支索引：由公式实时计算，无需存储。

---

## 6. 技术架构

整体为**纯前端静态 SPA**：React 19 + Vite + TypeScript + Tailwind CSS v4 + React Router v7，数据以本地 JSON 静态打包，无后端、无网络请求；构建期做数据校验与繁简别名预展开，运行时只做内存索引与纯函数换算。

### 6.1 技术选型

| 层面 | 选型 | 说明 |
|---|---|---|
| 框架 | React 19 + Vite（最新稳定版）+ TypeScript 5（strict） | 用户指定；`moduleResolution: bundler`，路径别名 `@/` → `src/` |
| 路由 | React Router v7（library 模式，`createBrowserRouter`） | 支持 `/year/:year`、`/era/:id` 等可分享 URL；v1 不开 SSR |
| 样式 | **Tailwind CSS v4**（`@tailwindcss/vite` 插件，CSS-first 配置） | 不写 `tailwind.config.js`，设计 token 定义在 `src/styles/theme.css` 的 `@theme` 块；配合 `clsx` + `tailwind-merge` 组合类名 |
| 数据 | 本地 JSON（`src/data/`），静态 `import` 打包 | 数据量小（gzip 后 < 60KB），随包发布：首屏即可查询、无请求、可离线 |
| 状态管理 | 不引入全局状态库 | 页面状态由 URL（路由参数 + `?q=`）驱动；数据为只读索引，`useMemo` 计算即可 |
| 中文数字转换 | 自研轻量表（0—99） | 年次不超 99，逻辑简单可控 |
| 繁简归一化 | **构建期**用 `opencc-js`（devDependency）脚本把繁体写法展开进 `aliases` | 运行时零依赖、不打包转换库 |
| 数据校验 | Node 脚本 + zod schema | `npm run validate:data`，纳入 CI |
| 测试 | Vitest + @testing-library/react | 换算/解析单测为主，关键交互组件测试为辅 |
| 代码质量 | ESLint 9（flat config + typescript-eslint）+ Prettier（+ prettier-plugin-tailwindcss） | 统一格式，类名自动排序 |
| 部署 | 纯静态托管（GitHub Pages / Cloudflare Pages） | `base` 由环境变量配置；GitHub Actions 自动发布 |

**兼容性基线**：Tailwind v4 与 React 19 均面向现代浏览器，要求 Chrome/Edge ≥ 111、Safari ≥ 16.4、Firefox ≥ 128；不支持 IE。

**选型理由（关键决策）**

- **为什么 Tailwind v4 而不是 CSS Modules / UI 库**：页面形态少（搜索、结果卡片、列表、时间轴），自研组件为主，不需要重型组件库；v4 的 CSS-first `@theme` 可直接把「纸墨/年轮」色板、衬线字体做成 token，`.tsx` 内联样式约束可读性好，且无需维护 `content` 扫描配置。
- **为什么数据静态打包而不是 `fetch` JSON**：全量数据体积小，打包后无加载态、无竞态、天然可缓存；数据更新即随版本发布，避免缓存不一致。
- **为什么不需要状态库**：所有查询结果都是「路由参数 → 纯函数 → 数据」的派生值，URL 即状态，天然支持刷新、分享、前进后退。

### 6.2 工程目录结构

```
nianlun/
├── docs/PRD.md
├── docs/data-spec.md
├── public/
│   └── _redirects              # Cloudflare Pages / Netlify SPA 回退
├── .github/workflows/
│   └── deploy.yml              # CI（typecheck / test / build）+ GitHub Pages 部署
├── scripts/
│   ├── validate-data.mts       # 数据校验（§6.4）
│   ├── build-aliases.mts       # 构建期：繁简别名展开（opencc-js）写回 eras.json
│   ├── assertions.mts          # 断言表执行（读取 fixtures/assertions.json）
│   └── postbuild.mjs           # 产物后处理：404.html、.nojekyll、robots.txt、sitemap.xml
├── fixtures/
│   └── assertions.json         # 核心换算断言（§8.1 用例的机读版）
├── src/
│   ├── main.tsx                # 入口（StrictMode + RouterProvider）
│   ├── router.tsx              # 路由表（createBrowserRouter）
│   ├── data/                   # JSON 数据（§5.1）+ index.ts 内存索引
│   ├── lib/
│   │   ├── convert.ts          # 年次↔公元、干支/生肖、覆盖范围
│   │   ├── parse.ts            # 输入归一化、双向解析、消歧、容错建议
│   │   ├── chineseNumber.ts    # 中文数字 ↔ 阿拉伯数字（0—99）
│   │   ├── format.ts           # 展示层格式化（公元前/公元、年号+年次、年份区间）
│   │   ├── lookup.ts           # 某年并列纪年、分组排序、相邻年号、上/下一年
│   │   ├── timeline.ts         # 时间轴坐标模型（无 0 年序数、像素映射、主朝代段、刻度、跳转解析）
│   │   ├── periodColor.ts      # 时间轴时期配色（@theme token → CSS 变量）
│   │   ├── search.ts           # 建议列表、跳转目标、越界文案、浏览页筛选
│   │   ├── meta.ts             # 标题/描述/OG/Twitter/canonical 注入
│   │   ├── cn.ts               # clsx 类名拼接
│   │   └── index.ts            # 内存索引（buildIndex / chronicleIndex）
│   ├── hooks/
│   │   ├── useDebouncedValue.ts
│   │   ├── useSearch.ts        # 输入防抖 + 解析结果与建议
│   │   └── usePageMeta.ts      # 页面标题与描述注入
│   ├── pages/                  # Home / Year / Era / Browse / Dynasty / Regime / Timeline / About / NotFound
│   ├── components/
│   │   ├── Layout.tsx          # 页头（导航 + 站内搜索）/ 页脚（Suspense 包裹 Outlet）
│   │   ├── RouteError.tsx      # 路由级错误边界（errorElement）
│   │   ├── SearchBox.tsx       # 搜索框（建议下拉、键盘操作、回车跳转）
│   │   ├── ResolutionPanel.tsx # 首页 ?q= 原地结果（重名候选/干支/越界/纠错/无效）
│   │   ├── ResultCard.tsx      # 单条纪年结果卡
│   │   ├── RegimeGroup.tsx     # 主次分组（main / regime / rebel 折叠）
│   │   ├── YearNav.tsx         # 上一年/下一年切换
│   │   ├── EraYearList.tsx     # 年号逐年列表
│   │   ├── PeriodSection.tsx   # 浏览页时期分组
│   │   ├── TimelineAxis.tsx    # 时间轴主带（滚轮/拖拽/点击/键盘、刻度、中心指针、悬停提示）
│   │   ├── TimelineOverview.tsx# 全段缩略索引条（视窗框、点击/拖动定位）
│   │   ├── TimelineControls.tsx# 缩放档位与年份跳转
│   │   ├── TimelineDetail.tsx  # 当前年信息卡（主朝代、并存政权、当年纪年）
│   │   ├── ShareButton.tsx     # 分享本页（Web Share / 复制链接）
│   │   ├── EmptyState.tsx
│   │   └── ui.tsx              # RingMark / 徽标 / Card / ToggleButton 等原子组件
│   ├── styles/
│   │   ├── index.css           # @import "tailwindcss"; 全局基础样式
│   │   └── theme.css           # @theme 设计 token
│   └── test/setup.ts           # 测试 setup（单测与源码同目录，*.test.ts(x)）
├── index.html
├── vite.config.ts
├── tsconfig.json
├── package.json
└── package-lock.json
```

### 6.3 前端架构

**路由表**

| 路径 | 页面 | 说明 |
|---|---|---|
| `/` | Home | 搜索框；带 `?q=` 时原地展示解析结果 |
| `/year/:year` | YearPage | 公元年份页（含 `?era=chongzhen` 高亮定位到某条纪年） |
| `/era/:eraId` | EraPage | 年号/帝王纪年详情与逐年列表 |
| `/browse` | BrowsePage | 按时期分组的朝代/政权总览 |
| `/dynasty/:dynastyId` | DynastyPage | 朝代下的政权与帝王列表 |
| `/regime/:regimeId` | RegimePage | 政权详情：帝王、年号时间线 |
| `/about` | AboutPage | 数据范围、来源、口径说明 |
| `*` | NotFound | 含返回搜索入口 |

- `year` 参数解析：`/year/-221` 表示公元前 221 年；非法值（0、非整数、超出合理范围）渲染 NotFound 并在提示中给出修正建议（如 `/year/1632` 误写为 `/year/16o2` 不猜测，直接 404）。
- 导航统一用 `<Link>`；页面跳转后 `useEffect` 聚焦标题（`h1`）以服务可访问性与读屏。

**数据流（单向）**

```
键盘输入 / URL 参数
      │
      ▼
normalize(text)                 去空白、全角→半角、去「公元/年」修饰
      │
      ▼
parse(text, index) ──► Resolution（判别联合类型）
      │
      ├─ { type: 'ad-year', year }              → navigate(`/year/${year}`)
      ├─ { type: 'era-year', eraId, n, year }   → navigate(`/year/${year}?era=${eraId}`)
      ├─ { type: 'era', eraId }                 → navigate(`/era/${eraId}`)
      ├─ { type: 'ganzhi', ganzhi, years[] }    → 干支结果列表（Home 原地或 /year 子视图）
      ├─ { type: 'ambiguous', candidates[] }    → 候选列表（消歧）
      ├─ { type: 'out-of-range', eraId, max }   → 越界提示 + 末年快捷入口
      └─ { type: 'invalid' | 'fuzzy', suggest? }→ 提示 / 「是不是要找：崇祯」
```

- `parse`、`convert`、`chineseNumber` 为**纯函数**，不依赖 React，便于单测与断言表复用。
- `src/data/index.ts` 在模块初始化时构建只读索引（memoize 单例）：`eraByAlias`、`erasByYear`（按年份区间排序的数组 + 二分查找）、`eraById`、`regimeById` 等。
- hooks 只负责「取数 + 防抖 + 格式化」，不含业务分支；页面组件只做布局与展示。
- 搜索输入用 `useDeferredValue` + 150ms 防抖，解析与渲染不阻塞输入。

**样式体系（Tailwind v4）**

- 入口 `src/styles/index.css` 仅 `@import "tailwindcss";` 与少量 `@layer base` 基础样式；不生成未使用的类（v4 自动内容检测）。
- 设计 token 收敛在 `theme.css` 的 `@theme`，组件内只用 token 对应的工具类，禁止散落魔法色值：

```css
@theme {
  --font-serif: "Noto Serif SC", "Songti SC", "STSong", serif;
  --font-sans: "PingFang SC", "Noto Sans SC", system-ui, sans-serif;
  --color-paper: #f6f1e7;      /* 纸色背景 */
  --color-ink: #1f1b16;        /* 墨色正文 */
  --color-ink-muted: #6b6157;  /* 次要文字 */
  --color-ring: #8a5a2b;       /* 年轮棕（主强调色） */
  --color-ring-soft: #e8dcc8;  /* 年轮浅底 */
  --radius-card: 0.75rem;
}
```

- 字体：v1 用系统字体栈（macOS 宋体 `Songti SC`、Windows 回退 `SimSun`/系统衬线），**不引入外链字体**；M4 可选以 `cn-font-split` 生成按年号用字裁剪的 `Noto Serif SC` 子集自托管。
- 响应式：移动端优先；内容容器 `mx-auto max-w-[960px] px-4`，断点只用 `sm:` / `md:` 两档（时间轴页在 `lg:` 起分左右两栏）。
- 暗色模式列为 v1.1；token 命名已为其预留（届时仅追加 `@media (prefers-color-scheme: dark)` 下的变量覆盖）。
- 交互组件（SearchBox 建议列表）使用原生 `<input role="combobox">` + `<ul role="listbox">` 语义，支持 ↑↓ 选择、Enter 确认、Esc 关闭。

**依赖清单**

| 类型 | 包 | 用途 |
|---|---|---|
| dependencies | `react` `react-dom` ^19 | UI 框架 |
| dependencies | `react-router` ^7 | 路由（library 模式） |
| dependencies | `clsx` `tailwind-merge` | 条件类名与冲突合并 |
| devDependencies | `vite` `@vitejs/plugin-react` `typescript` | 构建与类型 |
| devDependencies | `tailwindcss` `@tailwindcss/vite` | 样式体系 |
| devDependencies | `zod` | 数据 schema 校验（仅脚本使用，不打入运行时） |
| devDependencies | `opencc-js` | 构建期繁简别名展开（仅脚本使用） |
| devDependencies | `vitest` `@testing-library/react` `@testing-library/jest-dom` `jsdom` | 测试 |
| devDependencies | `eslint` `typescript-eslint` `prettier` `prettier-plugin-tailwindcss` | 代码质量 |
| devDependencies | `tsx` | 运行 `.mts` 脚本 |

**vite.config.ts 要点**

```ts
export default defineConfig({
  base: process.env.BASE_PATH ?? '/',
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  build: { target: 'es2022' },
});
```

**npm scripts**

| 脚本 | 作用 |
|---|---|
| `dev` | 启动开发服务器 |
| `build` | `build-aliases` → `validate:data` → `tsc --noEmit` → `vite build`（校验不通过则构建失败） |
| `preview` | 本地预览产物 |
| `test` | Vitest 单测（含断言表执行） |
| `validate:data` | 数据校验脚本（§6.4） |
| `lint` / `format` | ESLint / Prettier |
| `typecheck` | `tsc --noEmit` |

### 6.4 数据校验脚本（构建期 + CI）

1. Schema 校验（zod）：字段类型、必填、枚举值。
2. 引用完整性：`regimeId` / `dynastyId` / `rulerId` 存在。
3. 区间合法性：`firstYear ≤ lastYear`，且不跨 0 年（不允许出现 0）。
4. 同政权年号不重叠（帝王纪年与年号可重叠时通过 `kind` 区分允许）。
5. 别名全局唯一或仅允许登记在案的消歧清单内重复。
6. 抽检断言表（`fixtures/assertions.json`）：至少 50 条硬编码「输入 → 期望输出」，如 `崇祯五年 → 1632`，由 `npm test` 执行、CI 必过。
7. 输出构建报告：各表条目数、按时期分布、未覆盖年份检测（前 841—1949 内「无任何纪年」的年份清单，应为空或仅在数据说明中登记）。

### 6.5 工具链与 CI（GitHub Actions）

- 单一 workflow（`.github/workflows/deploy.yml`）：`push`（main）+ `pull_request` 触发，Node 22，步骤依次为 `npm ci` → `typecheck` → `test` → `build`（内含数据校验与 postbuild）；`lint` 待引入 ESLint/Prettier 后接入。
- `main` 分支通过后自动部署静态产物到 GitHub Pages（`BASE_PATH=/<repo>/`、`SITE_URL=https://<owner>.github.io/<repo>` 注入构建）；Cloudflare Pages 可直接使用 `public/_redirects` 回退，最终托管平台仍待 §10 确认。
- 托管平台需配置 SPA 回退（所有未匹配路径回退 `index.html`，以支持 `/year/1632` 直达与刷新）。
- 依赖版本锁定（`package-lock.json` 入库）；Renovate/Dependabot 可选。

### 6.6 性能与体积

- 数据 JSON 全量 gzip 后目标 < 60KB（实测 35.4KB）；首屏 JS gzip 目标 < 150KB（实测 148.9KB：React 19 + React Router 8 + 全量数据；原 120KB 目标在保留 React Router 与首屏即查的数据包前提下不可达，M4 评估后调整；M5 新增先秦数据、M6 加入时间轴入口后逼近上限，后续再扩数据需按路由/数据分片拆包）。
- 查询为纯内存计算，无网络请求；路由级代码分割（`React.lazy`）用于 Era/Browse/Dynasty/Regime/About（各 1.0–2.8KB gzip）与 Timeline（6.3KB gzip），首页与年份页打进首包。
- SEO：默认 SPA，`index.html` 提供站点级 title/description/OG/Twitter 信息；各页面运行时注入 title/description/`og:*`/Twitter/`canonical`；设置 `SITE_URL` 构建时生成 `sitemap.xml`（3621 条 URL，含时间轴首页 `/` 与 `/search`）与 `robots.txt`；静态预渲染仍为可选项。

---

## 7. 非功能需求

| 类别 | 要求 |
|---|---|
| 准确性 | 换算逻辑有单测覆盖；数据抽检 100% 通过断言表 |
| 性能 | 输入到结果 < 100ms（含防抖后渲染）；首屏 LCP < 1.5s（4G） |
| 可访问性 | 语义化标签、输入框 label、对比度达标、键盘可完成全流程 |
| 兼容性 | 最近两个大版本 Chrome / Safari / Firefox / Edge；iOS Safari、Android Chrome 移动端 |
| SEO | 结果页支持标题/描述注入；预渲染为可选项（见里程碑 M4） |
| 隐私 | 无账号、无埋点或仅匿名统计（默认无）、纯前端运行 |
| 可用性 | 静态部署，无需后端；离线可用列为可选（PWA，v1.1） |

---

## 8. 验收标准

### 8.1 核心换算用例（必过）

| 输入 | 期望输出 |
|---|---|
| 崇祯五年 | 公元 1632 年，壬申年 |
| 崇祯 5 年 / 崇禎五年 / 崇祯五年 | 同上（繁简、数字形态兼容） |
| 1632 | 明·崇祯五年；后金·天聪六年；壬申年 |
| 康熙元年 | 公元 1662 年 |
| 康熙六十一年 | 公元 1722 年（末年） |
| 民国元年 | 公元 1912 年 |
| 民国二十年 | 公元 1931 年 |
| 秦始皇二十六年 | 公元前 221 年，庚辰年 |
| 秦始皇帝二十六年（别名/异体） | 同上级（如纳入别名） |
| 共和元年 | 公元前 841 年，庚申年 |
| 周宣王元年 / 周赧王五十九年 | 公元前 827 年 / 公元前 256 年 |
| 秦仲四年 / 秦孝公元年 / 秦庄襄王三年 | 公元前 841 年 / 公元前 361 年 / 公元前 247 年 |
| 洪武三十一年 | 公元 1398 年 |
| 公元前 221 年 / 前221 / -221 | 秦始皇二十六年 |
| 公元前 841 年 / 前841 | 周·共和元年；秦国·秦仲四年 |
| 壬申年 | 前 841—1949 范围内全部壬申年列表，含 1632 |
| 崇祯 | 进入崇祯年号详情（1628—1644，17 年逐年列表） |
| 崇祯二十年 | 提示「崇祯仅有 17 年（1628—1644）」，不输出错误换算 |
| 崇桢五年 | 提示「是不是要找：崇祯五年」，点选后给出 1632 |
| 建元（重名） | 候选列表：汉武帝建元、前秦苻坚建元等，各自给公元对应 |
| 2025 | 公元 2025 年，标注「无年号纪年」 |
| 0 / 崇祯零年 | 明确提示无效 |
| 乱码 / 空输入 | 提示示例，不崩溃 |

### 8.2 页面验收

- 首页单输入框即可完成双向查询，无需切换方向。
- `/year/1632`、`/era/chongzhen` 可直达、可分享、刷新不 404。
- 分裂年份（如 208、534、951、1127、1644）结果并列展示多个政权，且主次分组正确。
- 年号详情页逐年列表与换算一致，总数 = `lastYear − firstYear + 1`。
- 时间轴首页（`/`）默认定位 1044 年（宋·庆历四年）；`?year=` 深链、滚轮/拖拽/键盘均可改年；当前年信息卡与 `/year/:year` 口径一致；轴上不出现 0 年。
- 移动端 375px 宽度无横向滚动、无遮挡。

---

## 9. 里程碑

| 阶段 | 内容 | 产出 |
|---|---|---|
| M0 数据盘点 | 确定数据范围、口径、目录结构；录入秦—汉 + 明清两段样板数据（约 100 条），跑通校验脚本 | ✅ 已完成（2026-12-31）：8 朝代/12 政权/63 帝王/124 纪年，断言 124/124，无覆盖缺口，详见 [data-spec.md](./data-spec.md) |
| M1 换算内核 | `convert.ts` / `chineseNumber.ts` / `parse.ts` 及单测，覆盖 §8.1 用例 | ✅ 已完成（2026-12-31）：`convert`/`chineseNumber`/`format`/`parse`/`index` + 36 个单测全绿；断言表 127/127（含 fuzzy 错别字与干支非法断言）；`tsc --noEmit` 无错 |
| M2 全量数据 | 补齐前 221—1949 全部政权纪年，过校验与断言表 | ✅ 已完成（2026-12-31）：24 朝代/72 政权/330 帝王/667 纪年（前 221—1949 无缺口）；`build:aliases` 展开繁体别名 260 个；重名登记 119 个；断言表 203/203、单测 36/36、`tsc --noEmit` 无错，3 处 `[gap]` 为史实断档告警 |
| M3 页面与交互 | 首页搜索、结果页、年号详情、浏览页、关于页 | ✅ 已完成（2026-12-31）：首页搜索（建议下拉/回车跳转/`?q=` 原地消歧）、`/year/:year`、`/era/:id`、`/browse`、`/dynasty/:id`、`/regime/:id`、`/about`、404；单测 79/79（新增 lookup 16 + 页面交互 24），`tsc --noEmit` 无错，`npm run build` 通过（首屏 JS gzip 156.9KB，数据 gzip 30.2KB）；首屏 JS 压到 < 120KB 的按路由拆包列入 M4 |
| M4 打磨发布 | 移动端适配、空状态/错误态、分享 URL、SEO 元信息、静态部署 | ✅ 已完成（代码与配置，2026-12-31）：路由懒加载（Era/Browse/Dynasty/Regime/About 独立 chunk）并移除 tailwind-merge，首屏 JS gzip 156.9→145.1KB、数据 30.2KB；各页运行时 title/description/OG/Twitter/canonical 注入 + `index.html` 站点级元信息；年份/年号/朝代/政权页「分享本页」（Web Share / 复制链接）；路由错误边界 `errorElement`；375px 窄屏布局复查（补 flex-wrap、标题换行）；GitHub Pages 工作流 + `404.html`/`_redirects`/`.nojekyll` + `SITE_URL` 生成 sitemap（2936 URL）；单测 84/84、`tsc --noEmit` 无错、`npm run build` 通过、子路径 `base=/nianlun/` 预览冒烟通过；未在真实浏览器/CI 中验证，最终托管平台与域名待 §10 确认（默认 GitHub Pages） |
| M5 前推至共和元年 | 数据覆盖前推至前 841 年（周王室 + 秦国君纪年），同步测试、文案与文档 | ✅ 已完成（2026-12-31）：新增「先秦」时期（周 -841—-256、秦国 -844—-247），新增 2 朝代/2 政权/60 帝王/60 帝王纪年（周王室 28 条：共和行政至周赧王；秦国君 32 条：秦仲至秦庄襄王），总数 26/74/390/727；`dataVersion = 0.3.0-m5`，`coveredRanges` 前 841—1949 无缺口；别名索引 845（新增 82）；断言表 230/230、单测 87/87、`tsc --noEmit` 无错、`npm run build` 通过（首屏 JS gzip 148.7KB、数据 gzip 35.4KB）；春秋战国诸侯国纪年仍未收录 |
| M6 时间轴 | 以公元纪年为基准的时间轴页（`/timeline`）：滚动定位到某年并展示对应朝代与当年纪年 | ✅ 已完成（2026-12-31）：`src/lib/timeline.ts`（无 0 年序数、像素映射、主朝代段、刻度、跳转解析）+ `TimelinePage`/`TimelineAxis`/`TimelineOverview`/`TimelineControls`/`TimelineDetail`；路由懒加载、导航「时间轴」、年份页「在时间轴上查看」互链、`theme.css` 时期色 token、`meta.ts` 支持 canonical 覆盖、sitemap 增 `/timeline`；单测 120/120（新增 timeline 16 + 页面 17）、断言表 230/230、`tsc --noEmit` 无错、`npm run build` 通过（首屏 JS gzip 148.9KB，Timeline chunk gzip 6.3KB，sitemap 3621 URL）；未在真实浏览器/移动端目测，方案与实现记录见 [timeline-prd.md](./timeline-prd.md)。同日按用户要求改为垂直布局（时间自上而下、竖向缩略索引条、桌面端左信息卡右时间轴两栏）并把页面容器宽度由 720px 放宽到 960px，修订见 timeline-prd §12；复测单测 120/120、首屏 JS gzip 148.87KB、Timeline chunk gzip 6.44KB |

---

## 10. 待确认事项

1. **时间下限**（已采纳前推方案）：起点已前推至前 841 年（共和元年，M5）；当前先收周王室（共和—赧王）与秦国君（秦仲—庄襄王）纪年，春秋战国诸侯国纪年（鲁、齐、晋、楚、燕、宋、卫等）是否补充仍待定，建议列入 v1.1。
2. **收录口径默认展示**：`rebel`（民变/短命帝制，如大顺、太平天国、洪宪）默认折叠还是默认全部展示？
3. **1861—1949 的清末年号与民国并行**、以及满洲国（大同/康德）、汪伪政权等是否收录？建议：清末正常收录；民国时期仅收民国纪年，伪政权不收录（仅于 about 说明）。
4. **部署目标**：GitHub Pages / Cloudflare Pages / 自有服务器？影响 `base` 路径与域名配置。
5. **界面语言**：v1 仅简体中文界面（检索兼容繁体输入），是否可接受？
6. **重名消歧交互**：重名年号是弹候选让用户选，还是直接把所有候选结果平铺展示？建议平铺展示（少一次点击）。

---

## 11. 风险与应对

| 风险 | 影响 | 应对 |
|---|---|---|
| 年号数据录入错误 | 核心价值受损 | 权威工具书为基准 + 断言表 + 构建期校验 + 抽检复核 |
| 年中改元/并存政权导致的纪年边界争议 | 个别年份结果有歧义 | 只到年粒度；争议写入 `note`；about 页公开口径 |
| 重名年号、异体字导致解析歧义 | 搜索体验差 | 候选列表消歧 + 别名表 + 容错建议 |
| 数据范围膨胀（诸侯国、周边政权） | 工期失控 | 严格按 §3.1 范围（先秦仅周王室与秦国君），诸侯国与周边政权进 v1.1 |
| 参考工具书内容版权 | 法律风险 | 仅使用「事实性数据」（年份对应关系），不复制原文表述 |

---

## 12. 后续迭代（v1.1+ 候选）

- 春秋战国诸侯纪年、周边政权（日本/朝鲜/越南年号对照）。
- 精确到月/日的农历-公历换算（需引入历法库）。
- PWA 离线、深色模式、繁简双语界面。
- 时间轴增强：并存政权多泳道、双指捏合缩放、点击色块直达朝代/政权页（基础时间轴已在 M6 实现，见 [timeline-prd.md](./timeline-prd.md)）。
- 数据自助纠错入口与版本化数据仓库。

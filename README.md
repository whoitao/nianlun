# 年轮（nianlun）

以时间之轴 · 见文明之流

中国历史纪年 ↔ 公元纪年的双向换算工具。输入公元年份，查看当年各政权并行的年号纪年、帝王纪年与干支；输入历史纪年（年号、帝王纪年、民国纪年、干支），换算回公元年份。

- 收录范围：公元前 841 年（共和元年）— 公元 1949 年，逐年至少一条纪年
- 数据规模：26 个朝代 / 时期 · 74 个政权 · 390 位帝王 · 727 条纪年
- 纯前端静态站点：无后端、无账号，换算全部在浏览器本地完成

## 功能

### 时间轴（`/`、`/timeline`）

以公元纪年为纵轴的连续时间轴，默认定位 1044 年。

- 滚轮、拖拽浏览；方向键 ±1 年、`Shift` + 方向键 ±10 年、`PageUp` / `PageDown` ±100 年、`Home` / `End` 到两端
- 视窗跨度 100—1000 年共 10 档（默认 300 年），可用「－ / ＋」或 `+` / `-` 切换
- 输入年份直接定位（如 `1632`、`前841`）
- 右侧概览条可拖拽 / 点击跳转；左栏展示当年朝代、并存政权与全部纪年
- 当前年份同步到 `?year=`，链接可直接分享；定位动画遵循 `prefers-reduced-motion`

### 搜索（`/search`）

| 输入类型    | 示例                                    |
| ------- | ------------------------------------- |
| 公元年     | `1632`、`前841`、`公元前221`、`-221`、`1632年` |
| 年号 + 年次 | `崇祯五年`、`康熙元年`                         |
| 帝王纪年    | `共和元年`、`秦始皇二十六年`                      |
| 民国纪年    | `民国二十年`                               |
| 干支      | `壬申年`                                 |
| 仅年号     | `建元`                                  |

- 年次可用中文数字或阿拉伯数字；输入会做全角 → 半角归一化并忽略空白
- 支持繁体输入（如 `崇禎五年`），繁体别名在构建期由 OpenCC 展开
- 重名年号列出候选消歧；写错一字给出建议；年次超出该年号范围时提示实际起止
- 输入防抖 150ms，查询词同步到 `?q=`

### 年份页（`/year/:year`）

- 当年全部纪年按 主体 / 并存 / 民变 分组，标注所属政权与帝王
- 干支与生肖；`?era=` 高亮命中的那条纪年；上一年 / 下一年导航
- 分享按钮：优先调用系统分享，否则复制链接
- 收录范围外的年份仍可访问，仅展示公元年份与干支

### 纪年 / 朝代 / 政权页

- `/era/:eraId`：该纪年的起止与逐年列表
- `/dynasty/:dynastyId`：朝代下的政权列表
- `/regime/:regimeId`：政权的帝王列表与纪年时间线

### 浏览（`/browse`）

按朝代 → 政权 → 年号逐级翻阅；可按年号、别名、政权或朝代名筛选。

### 甲子（`/ganzhi`）

天干、地支两个下拉（地支带生肖）。选定一侧后，与之不构成合法干支的另一侧选项自动禁用；选定后列出范围内该干支对应的全部公元年份。

### 关于（`/about`）

数据来源、收录口径与已知局限。

## 数据

- `src/data/meta.json`：`dataVersion = 0.3.0-m5`，范围 `-841`—`1949`，`coveredRanges` 为单段「全段（前841—1949）」
- 来源：方诗铭《中国历史纪年表》、《中国历代纪元表》
- 条目：dynasties 26 / regimes 74 / rulers 390 / eras 727（年号 654、帝王纪年 72、民国 1）
- 检索：别名索引 845 个检索词；`allowedAmbiguousNames` 登记 119 个重名检索词
- 纪年类型 `kind`：`era` 年号 / `ruler` 帝王纪年 / `republic` 民国纪年
- 政权标签 `legitimacy`：`main` 主体 / `regime` 并存 / `rebel` 民变
- 帝王纪年可带独立计数基准年（`countBaseYear`），如「秦始皇二十六年 = 前 221」

`npm run validate:data` 会校验 zod schema、引用完整性、区间与重叠、别名唯一性、覆盖报告与断言表；`fixtures/assertions.json` 的 230 条「输入 → 期望结果」断言由校验脚本与 Vitest 共用。

## 口径与局限

- 只到年粒度，不处理月日、农历公历互转、闰月与节气分界
- 无公元 0 年：公元前 N 年内部记为 `-N`
- 干支按「该年干支」整年展示；正月初一 / 立春分界存在争议，仅作参考
- 不收录外国年号；未收春秋战国诸侯国纪年与西周共和以前的周王纪年
- 界面仅简体中文，检索支持繁体
- 不做账号、收藏同步、后台编辑、开放 API

## 技术栈

React 19.3 · react-router 8.5（低频页面按路由懒加载）· Vite 8.4 · TypeScript 5.7（strict）· Tailwind CSS 4.3（`@theme` 设计 token）· clsx · zod（数据校验）· Vitest + jsdom + Testing Library · tsx · opencc-js（繁体别名）

## 本地开发

要求 Node.js ≥ 22.22（react-router 8.5 的 engines 声明；CI 使用 Node 22）与 npm。

```bash
npm install
npm run dev        # 本地开发
npm run typecheck  # tsc --noEmit
npm test           # vitest run，当前 8 个测试文件 / 120 个用例
npm run build      # 见下方脚本说明
npm run preview    # 预览 dist
```

### 脚本

| 命令              | 作用                                                                                |
| --------------- | --------------------------------------------------------------------------------- |
| `dev`           | 启动 Vite 开发服务器                                                                     |
| `build`         | 依次执行 `build:aliases` → `validate:data` → `typecheck` → `vite build` → `postbuild` |
| `build:aliases` | 用 OpenCC 展开 `src/data/eras.json` 的繁体别名并写回（幂等）                                     |
| `validate:data` | 数据校验，失败时退出码为 1                                                                    |
| `typecheck`     | `tsc --noEmit`                                                                    |
| `test`          | `vitest run`                                                                      |
| `preview`       | 预览构建产物                                                                            |

### 环境变量

| 变量          | 作用                                                                  |
| ----------- | ------------------------------------------------------------------- |
| `BASE_PATH` | 站点基础路径，默认 `/`；GitHub Pages 项目站点设为 `/<repo>/`                        |
| `SITE_URL`  | 站点完整地址；设置后 `postbuild` 生成 `sitemap.xml` 与带 `Sitemap` 的 `robots.txt` |

## 目录结构

```
src/
  pages/        路由页面：时间轴、搜索、年份、纪年、朝代、政权、浏览、甲子、关于、404
  components/   时间轴、搜索框、结果面板、纪年列表等 UI 组件
  lib/          换算与检索内核（parse / convert / lookup / search / timeline / format 等）
  data/         数据 JSON（dynasties / regimes / rulers / eras / meta）与索引构建
  hooks/        useSearch、useDebouncedValue、usePageMeta
  styles/       Tailwind 入口与 @theme 设计 token
scripts/        数据校验、繁体别名展开、构建后处理
fixtures/       断言表 assertions.json
docs/           产品与数据文档
```

## 文档

- [docs/PRD.md](docs/PRD.md)：产品需求文档
- [docs/data-spec.md](docs/data-spec.md)：数据规范（字段约定、录入规则、校验方式）
- [docs/timeline-prd.md](docs/timeline-prd.md)：时间轴特性 PRD

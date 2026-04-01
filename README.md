# MarketPulse · 财经热点聚合

个人用财经新闻聚合网页，极简苹果风，零后端依赖，双击即用。

---

## 📂 文件结构

```
financial-news/
├── index.html          ← 主页面（双击打开）
├── js/
│   ├── config.js       ← 所有可配置项（来源、板块规则、停用词）
│   ├── data-sources.js ← RSS/HTML 抓取与解析
│   ├── theme-analyzer.js ← 主题分析与热度计算
│   ├── volume-data.js  ← Yahoo Finance 交易量数据
│   └── main.js         ← 应用入口、渲染逻辑
├── tailwind.config.js  ← Tailwind CLI 配置（CDN 用户忽略）
├── vercel.json         ← Vercel 部署配置
└── README.md           ← 本文件
```

---

## 🚀 快速开始

### 本地使用（最简单）

1. 直接双击 `index.html`，浏览器打开
2. 点击右上角「**刷新**」按钮，等待 15–30 秒
3. 数据加载完成，热点主题和交易量表格自动更新

> **注意**：首次打开时部分浏览器（Safari）可能因安全策略限制本地文件的 fetch，
> 推荐用 Chrome 或 Firefox，或用下方 `npx serve` 方式。

### 本地服务器（解决 file:// 限制）

```bash
# 需要 Node.js
npx serve /path/to/financial-news
# 访问 http://localhost:3000
```

---

## 🌐 Vercel 一键部署（发给同事）

1. 把整个文件夹上传到 GitHub（新建一个仓库）
2. 登录 [vercel.com](https://vercel.com) → Import Project → 选择该仓库
3. Framework: **Other** → Deploy
4. 每天北京时间早 9 点（UTC 1:00）自动触发刷新（`vercel.json` cron 配置）

> Vercel 免费版支持每天 cron 触发，静态页面无限带宽。

---

## ⚙️ 常见调整（只需改 `js/config.js`）

### 新增/删除数据来源

在 `SOURCES` 数组中添加或注释掉条目：

```javascript
{
  id: 'my_source',
  name: '我的来源',
  shortName: 'MY',
  description: '简短描述',
  website: 'https://example.com',
  feedUrl: 'https://example.com/rss.xml',   // RSS 地址
  feedType: 'rss',                           // 'rss' 或 'html'
  lang: 'en',
  logoText: 'MY',
  logoColor: '#333333',
  logoBg: '#F0F0F0',
},
```

### 新增板块或细主题

在 `SECTORS` 对象中添加：

```javascript
'我的板块': {
  icon: '🆕',
  bg: 'bg-pink-50', text: 'text-pink-700', badge: 'bg-pink-100 text-pink-700',
  keywords: ['keyword1', 'keyword2'],     // 匹配到这些词 → 归入此板块
  subTopics: {
    '细主题A': ['term1', 'term2'],
    '细主题B': ['term3'],
  },
},
```

### 调整布局（只改 Tailwind class）

在 `index.html` 里找到：

```html
<!-- 改这里: 10 列网格，左 3 右 7 -->
<div class="grid grid-cols-10 gap-5">

  <!-- 改 col-span-3 可以调宽度 -->
  <aside class="col-span-10 md:col-span-3 lg:col-span-3">

  <!-- 改 col-span-7 -->
  <section class="col-span-10 md:col-span-7 lg:col-span-7">
```

把 `col-span-3` 改成 `col-span-4` 可以让左侧更宽。

### 关闭翻译（节省 API 配额）

```javascript
// config.js
TRANSLATE_ENABLED: false,
```

### 更换 CORS 代理

```javascript
// config.js - 默认用 corsproxy.io，备选：
CORS_PROXY: 'https://api.allorigins.win/raw?url=',
// 或
CORS_PROXY: 'https://api.codetabs.com/v1/proxy?quest=',
```

---

## 📡 数据来源说明

| 来源 | 类型 | 抓取方式 | 成功率 |
|------|------|---------|--------|
| CNBC Markets | 财经媒体 | RSS | ✅ 稳定 |
| Reuters Business | 财经媒体 | RSS | ✅ 稳定 |
| MarketWatch | 财经媒体 | RSS | ✅ 稳定 |
| Yahoo Finance | 财经媒体 | RSS | ✅ 稳定 |
| Investing.com | 财经媒体 | RSS | ✅ 稳定 |
| Seeking Alpha | 投资社区 | RSS | ⚠️ 偶有限速 |
| 富途资讯 | 券商 | HTML | ⚠️ 视反爬策略 |
| 长桥研究 | 券商 | HTML | ⚠️ 视反爬策略 |
| Tiger Brokers | 券商 | HTML | ⚠️ 视反爬策略 |
| Yahoo Finance 交易量 | 量化数据 | HTML/API | ✅ 大多可用 |

> **HTML 抓取来源**（富途、长桥、老虎）若持续失败，说明该网站有反爬机制。
> 可以手动将其 RSS（如有）更新到 `config.js`，或暂时删除该来源。

---

## 🔄 定时刷新方式

### 方式一：Vercel Cron（部署后自动）

`vercel.json` 已配置 `"schedule": "0 1 * * *"`（UTC 1:00 = 北京时间 9:00）。

### 方式二：cron-job.org（免费）

1. 注册 [cron-job.org](https://cron-job.org)
2. 新建任务 → URL 填你的 Vercel 地址
3. 执行时间：每天 09:00（Asia/Shanghai）

### 方式三：前端自动检测（已内置）

`main.js` 每分钟检查一次当前时间，若是早 9 点整自动刷新。
适合全天挂着此网页的场景。

---

## 🐞 常见问题

**Q: 点刷新后一直转圈不出数据？**
A: 大概率是 CORS 代理限速或 RSS 地址失效。尝试更换 `CORS_PROXY`（见上方配置），或稍等几分钟再试。

**Q: 翻译很慢？**
A: MyMemory 免费版每天 5000 字符，超限后返回原文。可设置 `TRANSLATE_ENABLED: false` 关闭翻译。

**Q: 交易量数据显示空？**
A: Yahoo Finance 偶尔更改页面结构导致解析失败。此时会自动 fallback 到预设的常用标的报价。

**Q: 如何在本地每天定时运行？**
A: 用 macOS 的 `launchd` 或 Windows 任务计划程序，设置每天 8:55 打开浏览器访问本页即可。

---

*MarketPulse · 个人使用 · 数据来自公开渠道 · 非投资建议*

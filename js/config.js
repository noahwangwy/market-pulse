// ============================================================
// config.js — 所有可配置项集中在这里
// 改 RSS URL、新增来源、调整板块关键词，只需编辑此文件
// ============================================================

const CONFIG = {

  // ── CORS 代理 ─────────────────────────────────────────────
  // 浏览器直接请求外部 RSS 会被 CORS 拦截，需要代理
  // 备选: 'https://api.allorigins.win/raw?url='
  CORS_PROXY: 'https://corsproxy.io/?',

  // ── 翻译 API (免费，无需 Key，每天 ~5000 字符限额) ──────────
  TRANSLATE_API: 'https://api.mymemory.translated.net/get',
  TRANSLATE_ENABLED: true,        // 设为 false 可关闭翻译（节省配额）
  TRANSLATE_MAX_TITLES: 30,       // 每次最多翻译几条标题

  // ── 缓存设置 ───────────────────────────────────────────────
  CACHE_TTL_MS: 60 * 60 * 1000,  // 新闻缓存有效期 1 小时
  CACHE_KEY_NEWS: 'mp_news_cache',
  CACHE_KEY_VOLUME: 'mp_volume_cache',
  CACHE_KEY_TRANSLATE: 'mp_translate_cache',

  // ── 抓取设置 ───────────────────────────────────────────────
  MAX_ARTICLES_PER_SOURCE: 30,
  FETCH_TIMEOUT_MS: 12000,

  // ── 自动刷新（每天早 9 点）────────────────────────────────
  AUTO_REFRESH_HOUR: 9,

  // ── 热点主题展示 ────────────────────────────────────────────
  TOP_THEMES_COUNT: 20,
  MIN_HEAT_TO_SHOW: 1,  // 至少被几家来源提到才显示

  // ──────────────────────────────────────────────────────────
  // 数据来源配置
  // feedType: 'rss' | 'html'
  // feedUrl:  RSS 地址 或 HTML 页面地址
  // ──────────────────────────────────────────────────────────
  SOURCES: [
    {
      id: 'cnbc',
      name: 'CNBC Markets',
      shortName: 'CNBC',
      description: '美国最具影响力的财经电视网',
      website: 'https://www.cnbc.com/markets/',
      feedUrl: 'https://www.cnbc.com/id/100727362/device/rss/rss.html',
      feedType: 'rss',
      lang: 'en',
      logoText: 'CNBC',
      logoColor: '#0033A0',
      logoBg: '#E8EEFF',
    },
    {
      id: 'yahoo',
      name: 'Yahoo Finance',
      shortName: 'Yahoo',
      description: '全球访问量最大的财经资讯平台',
      website: 'https://finance.yahoo.com/news/',
      feedUrl: 'https://finance.yahoo.com/news/rssindex',
      feedType: 'rss',
      lang: 'en',
      logoText: 'Y!',
      logoColor: '#6001D2',
      logoBg: '#F3E8FF',
    },
    {
      id: 'marketwatch',
      name: 'MarketWatch',
      shortName: 'MktWatch',
      description: '道琼斯旗下专业市场行情媒体',
      website: 'https://www.marketwatch.com/',
      feedUrl: 'https://feeds.content.dowjones.io/public/rss/mw_topstories',
      feedType: 'rss',
      lang: 'en',
      logoText: 'MW',
      logoColor: '#222222',
      logoBg: '#F2F2F2',
    },
    {
      id: 'wsj',
      name: 'WSJ Markets',
      shortName: 'WSJ',
      description: '华尔街日报市场板块',
      website: 'https://www.wsj.com/news/markets',
      feedUrl: 'https://feeds.a.dj.com/rss/RSSMarketsMain.xml',
      feedType: 'rss',
      lang: 'en',
      logoText: 'WSJ',
      logoColor: '#004A98',
      logoBg: '#E8F0FF',
    },
    {
      id: 'ft',
      name: 'Financial Times',
      shortName: 'FT',
      description: '英国金融时报，全球财经权威媒体',
      website: 'https://www.ft.com/markets',
      feedUrl: 'https://www.ft.com/markets?format=rss',
      feedType: 'rss',
      lang: 'en',
      logoText: 'FT',
      logoColor: '#FFF1E0',
      logoBg: '#990F3D',
    },
    {
      id: 'bbc',
      name: 'BBC Business',
      shortName: 'BBC',
      description: '英国广播公司商业财经频道',
      website: 'https://www.bbc.com/news/business',
      feedUrl: 'https://feeds.bbci.co.uk/news/business/rss.xml',
      feedType: 'rss',
      lang: 'en',
      logoText: 'BBC',
      logoColor: '#FFFFFF',
      logoBg: '#BB1919',
    },
    {
      id: 'economist',
      name: 'The Economist',
      shortName: 'Econ',
      description: '经济学人金融与经济板块',
      website: 'https://www.economist.com/finance-and-economics',
      feedUrl: 'https://www.economist.com/finance-and-economics/rss.xml',
      feedType: 'rss',
      lang: 'en',
      logoText: 'TE',
      logoColor: '#FFFFFF',
      logoBg: '#E3120B',
    },
    {
      id: 'businessinsider',
      name: 'Business Insider',
      shortName: 'BI',
      description: '商业内幕，科技与金融新闻',
      website: 'https://www.businessinsider.com/finance',
      feedUrl: 'https://feeds.businessinsider.com/custom/all',
      feedType: 'rss',
      lang: 'en',
      logoText: 'BI',
      logoColor: '#FFFFFF',
      logoBg: '#1D1D1D',
    },
    {
      id: 'abf',
      name: 'Asian Banking & Finance',
      shortName: 'ABF',
      description: '亚太区银行金融资讯（含港资讯）',
      website: 'https://asianbankingandfinance.net',
      feedUrl: 'https://asianbankingandfinance.net/rss.xml',
      feedType: 'rss',
      lang: 'en',
      logoText: 'ABF',
      logoColor: '#0066CC',
      logoBg: '#E8F4FF',
    },
    {
      id: 'hkfp',
      name: 'HK Free Press',
      shortName: 'HKFP',
      description: '香港自由新闻，本地财经与商业资讯',
      website: 'https://hongkongfp.com',
      feedUrl: 'https://hongkongfp.com/feed/',
      feedType: 'rss',
      lang: 'en',
      logoText: 'HK',
      logoColor: '#C8102E',
      logoBg: '#FFEEF0',
    },
    {
      id: 'futu',
      name: '富途资讯',
      shortName: 'Futu',
      description: '富途证券港美股实时市场资讯',
      website: 'https://news.futunn.com/en/main',
      feedUrl: 'https://news.futunn.com/en/main',
      feedType: 'html',
      lang: 'en',
      logoText: 'FT',
      logoColor: '#F5A623',
      logoBg: '#FFF8E8',
    },
    {
      id: 'longbridge',
      name: '长桥海豚研究',
      shortName: 'Dolphin',
      description: '长桥深度研报与行情深度分析',
      website: 'https://longbridge.global/en-US',
      feedUrl: 'https://longbridge.global/en-US/topics/market-news',
      feedType: 'html',
      lang: 'en',
      logoText: 'LB',
      logoColor: '#1890FF',
      logoBg: '#E8F4FF',
    },
  ],

  // ──────────────────────────────────────────────────────────
  // 板块分类规则
  // keywords:  匹配到这些词 → 归入该板块
  // subTopics: 细主题 → 关键词映射
  // ──────────────────────────────────────────────────────────
  SECTORS: {
    '宏观政策': {
      icon: '🌐',
      bg: 'bg-violet-50', text: 'text-violet-700', badge: 'bg-violet-100 text-violet-700',
      keywords: [
        'macro','policy','inflation','gdp','recession','fiscal','monetary','central bank',
        'treasury','cpi','ppi','unemployment','employment','trade war','tariff','sanction',
        'debt ceiling','stimulus','rate cut','rate hike','rate hold','interest rate',
        'economic growth','economic data','consumer spending','retail sales',
      ],
      subTopics: {
        '美联储 (Fed)':    ['fed','federal reserve','fomc','powell','rate cut','rate hike','rate hold','dot plot','quantitative tightening','quantitative easing','minutes'],
        '通胀 / CPI':      ['inflation','cpi','ppi','consumer price index','producer price','core inflation','deflation','disinflation'],
        '就业 / 非农':     ['nonfarm payroll','jobs report','unemployment rate','jobless claims','labor market','adp'],
        '关税 / 贸易战':   ['tariff','trade war','trade deal','import duty','export ban','sanction','trade deficit'],
        '美国经济':        ['us economy','us gdp','us recession','american economy','us consumer'],
        '中国经济':        ['china economy','china gdp','pboc','chinese economy','china growth','china slowdown'],
      },
    },
    'AI / 科技': {
      icon: '💻',
      bg: 'bg-blue-50', text: 'text-blue-700', badge: 'bg-blue-100 text-blue-700',
      keywords: [
        'ai','artificial intelligence','technology','semiconductor','chip','software',
        'cloud computing','data center','machine learning','large language model','llm',
        'generative ai','robotics','autonomous driving','5g','quantum computing',
      ],
      subTopics: {
        'NVDA (英伟达)':       ['nvidia','nvda','jensen huang','blackwell','hopper','h100','h200','gb200','cuda','nemo'],
        'OpenAI / ChatGPT':    ['openai','chatgpt','gpt-4','gpt-5','sam altman','sora','o1','o3','claude'],
        'AAPL (苹果)':         ['apple','aapl','iphone','mac','tim cook','apple intelligence','vision pro','app store'],
        'MSFT (微软)':         ['microsoft','msft','azure','copilot','satya nadella','teams','bing'],
        'GOOGL (谷歌)':        ['google','alphabet','googl','goog','gemini','waymo','deepmind'],
        'META (Meta)':         ['meta','facebook','instagram','llama','zuckerberg','whatsapp','threads'],
        'TSLA (特斯拉)':       ['tesla','tsla','elon musk','autopilot','full self-driving','cybertruck','optimus'],
        'AMD':                 ['amd','advanced micro','ryzen','instinct mi','lisa su'],
        'INTC (英特尔)':       ['intel','intc','intel foundry','gaudi','pat gelsinger'],
      },
    },
    '原油 / 能源': {
      icon: '⛽',
      bg: 'bg-orange-50', text: 'text-orange-700', badge: 'bg-orange-100 text-orange-700',
      keywords: [
        'oil','crude','energy','petroleum','opec','natural gas','lng','wti','brent',
        'pipeline','refinery','fossil fuel','exxon','chevron','bp','shell','halliburton',
      ],
      subTopics: {
        'WTI 原油':   ['wti','west texas intermediate','us crude oil','crude oil price'],
        'Brent 原油': ['brent crude','north sea crude','brent oil','brent price'],
        'OPEC+':      ['opec','opec+','saudi arabia','aramco','production cut','oil output quota'],
        '天然气':     ['natural gas','lng','natgas','henry hub','gas price'],
        '新能源':     ['renewable energy','solar power','wind energy','ev battery','green energy','clean energy'],
      },
    },
    '黄金 / 贵金属': {
      icon: '🥇',
      bg: 'bg-yellow-50', text: 'text-yellow-700', badge: 'bg-yellow-100 text-yellow-700',
      keywords: ['gold','silver','precious metal','bullion','xau','xag','copper','platinum','palladium','gold price','gold futures'],
      subTopics: {
        '黄金 (XAU)':  ['gold price','gold futures','xau','gld etf','bullion','gold rally','gold record','gold all-time high'],
        '白银 (XAG)':  ['silver price','xag','slv','silver futures'],
        '铜':          ['copper price','copper futures','comex copper','base metal'],
      },
    },
    '外汇 / 汇率': {
      icon: '💱',
      bg: 'bg-emerald-50', text: 'text-emerald-700', badge: 'bg-emerald-100 text-emerald-700',
      keywords: ['forex','currency','exchange rate','usd','dollar','euro','yen','pound','yuan','renminbi','rmb','cny','cnh','dxy','dollar index'],
      subTopics: {
        '美元指数 (DXY)': ['dxy','dollar index','us dollar strength','dollar rally','dollar weakness'],
        '日元 (JPY)':     ['jpy','japanese yen','usd/jpy','boj intervention','yen depreciation','bank of japan'],
        '欧元 (EUR)':     ['eur','euro','eur/usd','ecb','european central bank'],
        '人民币 (CNY)':   ['cny','yuan','renminbi','rmb','pboc','offshore yuan','cnh','usd/cny'],
        '英镑 (GBP)':     ['gbp','pound sterling','bank of england','boe'],
      },
    },
    '美股行情': {
      icon: '🏛️',
      bg: 'bg-sky-50', text: 'text-sky-700', badge: 'bg-sky-100 text-sky-700',
      keywords: [
        'nasdaq','s&p 500','dow jones','wall street','nyse','earnings','ipo','buyback',
        'dividend','spx','djia','russell 2000','stock market rally','stock market sell-off',
        'market volatility','vix','short squeeze','options expiration',
      ],
      subTopics: {
        'S&P 500 (SPY)':    ['s&p 500','spx','spy','standard poor','s&p record','s&p rally'],
        '纳斯达克 (QQQ)':   ['nasdaq','qqq','ndx','composite','nasdaq rally'],
        '道琼斯 (DIA)':     ['dow jones','djia','dia','dow industrial'],
        '财报季':           ['earnings season','quarterly earnings','eps beat','revenue beat','guidance','q1 earnings','q2 earnings'],
        'VIX / 波动率':     ['vix','volatility index','market volatility','fear index'],
      },
    },
    '港股 / 中概股': {
      icon: '🇭🇰',
      bg: 'bg-red-50', text: 'text-red-700', badge: 'bg-red-100 text-red-700',
      keywords: ['hong kong','hkex','hang seng','hsi','hk market','china tech','chinese stock','adr','dual listing'],
      subTopics: {
        '恒生指数':         ['hang seng index','hsi','hkex','hong kong market','hk stocks'],
        '腾讯 (00700)':     ['tencent','00700','wechat','weixin','tencent games','tencent cloud'],
        '阿里巴巴 (09988)': ['alibaba','baba','09988','taobao','tmall','ant group','aliyun'],
        '美团 (03690)':     ['meituan','03690','food delivery'],
        '小米 (01810)':     ['xiaomi','01810','mi phone','xiaomi ev'],
        '中概股 ADR':       ['chinese adr','vies','sec audit','delisting risk','us-listed china'],
      },
    },
    '债券 / 利率': {
      icon: '📈',
      bg: 'bg-indigo-50', text: 'text-indigo-700', badge: 'bg-indigo-100 text-indigo-700',
      keywords: ['bond','treasury','yield','credit','debt','maturity','bond market','yield curve','10-year yield','2-year yield','junk bond','high yield'],
      subTopics: {
        '美债 / 国债':  ['us treasury','10-year yield','2-year yield','treasury bill','t-bill','tlt'],
        '收益率曲线':   ['yield curve','inverted yield','yield spread','10y-2y spread'],
        '企业债':       ['corporate bond','junk bond','high yield bond','investment grade','credit spread'],
      },
    },
    '加密货币': {
      icon: '₿',
      bg: 'bg-amber-50', text: 'text-amber-700', badge: 'bg-amber-100 text-amber-700',
      keywords: ['crypto','bitcoin','ethereum','blockchain','defi','nft','btc','eth','stablecoin','usdt','usdc','binance','coinbase','solana','xrp','cryptocurrency'],
      subTopics: {
        'Bitcoin (BTC)':    ['bitcoin','btc','bitcoin etf','spot bitcoin','bitcoin price','bitcoin rally','bitcoin halving','satoshi'],
        'Ethereum (ETH)':   ['ethereum','eth','ether','defi protocol','smart contract','eth staking'],
        '监管 / 合规':      ['sec crypto','crypto regulation','crypto ban','cbdc','crypto law','crypto enforcement'],
      },
    },
    'ETF / 基金': {
      icon: '📊',
      bg: 'bg-teal-50', text: 'text-teal-700', badge: 'bg-teal-100 text-teal-700',
      keywords: ['etf','exchange traded fund','index fund','mutual fund','inflow','outflow','aum','blackrock','vanguard','ishares','invesco','state street'],
      subTopics: {
        '股票 ETF': ['spy','qqq','voo','ivv','schb','stock etf','equity etf'],
        '债券 ETF': ['tlt','ief','shy','agg','bnd','bond etf','treasury etf'],
        '商品 ETF': ['gld','slv','uso','commodity etf','gold etf','oil etf'],
        '资金流向':  ['etf inflow','etf outflow','fund flow','record inflow','record outflow'],
      },
    },
  },

  // ── 英文停用词 ──────────────────────────────────────────────
  STOP_WORDS: new Set([
    'the','a','an','and','or','but','in','on','at','to','for','of','with','by','from','as',
    'is','was','are','were','be','been','being','have','has','had','do','does','did','will',
    'would','could','should','may','might','can','its','it','this','that','these','those',
    'i','we','you','he','she','they','not','no','up','out','about','over','after','into',
    'than','more','so','what','how','when','where','who','which','says','said','report',
    'reports','amid','before','while','since','if','then','now','just','also','here','there',
    'their','them','our','your','his','her','own','all','each','some','any','such','off',
    'down','back','through','during','under','again','between','why','other','both','few',
    'same','only','most','first','last','week','year','day','time','make','say','get','set',
    'see','use','even','still','way','take','come','go','know','think','look','want','give',
    'need','ask','seem','feel','try','call','keep','let','show','hear','run','move','believe',
    'hold','bring','happen','write','provide','include','continue','raise','according','told',
    'following','month','percent','quarter','billion','million','per','like','share','shares',
    'stock','stocks','market','markets','price','prices','rate','rates','news','open','close',
    'higher','lower','rise','fall','gain','loss','trade','trading','investor','investors',
    'company','companies','global','data','expected','shows','showed','versus','vs','latest',
    'amid','against','despite','new','top','key','major','big','high','low','strong','weak',
    'record','reuters','marketwatch','cnbc','bloomberg','yahoo','seeking','alpha',
  ]),
};

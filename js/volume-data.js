// ============================================================
// volume-data.js — 交易量热点数据（Yahoo Finance + AAStocks）
// ============================================================

const VolumeData = (() => {

  // ── Yahoo Finance 最活跃美股（HTML 解析）─────────────────────
  async function fetchMostActiveUS() {
    const url = 'https://finance.yahoo.com/markets/stocks/most-active/';
    try {
      const html = await fetchViaCorsProxy(url);
      const rows = parseYahooActiveTable(html, 'US');
      if (rows.length) return rows;
      throw new Error('解析结果为空');
    } catch (e) {
      console.warn('美股 most-active HTML 失败，回退 API:', e.message);
      return getFallbackUS();
    }
  }

  // ── 港股：优先 AAStocks，失败回退 Yahoo Finance 报价 API ────
  async function fetchMostActiveHK() {
    // 先尝试 AAStocks 最活跃榜
    try {
      const rows = await fetchAAStocksTopRank();
      if (rows.length >= 5) return rows;
    } catch (e) {
      console.warn('AAStocks 解析失败:', e.message);
    }
    // 回退：Yahoo Finance 直接报价（已知港股 tickers）
    console.log('港股回退至 Yahoo Finance 报价 API');
    return getFallbackHK();
  }

  // ── AAStocks 港股成交量排行 ──────────────────────────────────
  async function fetchAAStocksTopRank() {
    // AAStocks 最活跃股 JSON API（移动版接口，反爬较少）
    const url = 'https://www.aastocks.com/en/stocks/market/top-rank/most-active.aspx';
    const html = await fetchViaCorsProxy(url);
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');
    const results = [];

    // AAStocks 表格选择器（可能随版本变化）
    const rows = doc.querySelectorAll(
      'table.sortable tr, #tbRank tr, .stock-list tr, table tr'
    );

    rows.forEach((row, idx) => {
      if (idx === 0) return; // 跳过表头
      if (results.length >= 20) return;
      const cells = row.querySelectorAll('td');
      if (cells.length < 4) return;

      // 列顺序：Code | Name | Price | Change | Change% | Volume | Turnover
      const rawCode = cells[0]?.textContent?.trim() || '';
      const name    = cells[1]?.textContent?.trim() || '';
      const price   = cells[2]?.textContent?.trim() || '';
      const change  = cells[3]?.textContent?.trim() || '';
      const changePct = cells[4]?.textContent?.trim() || '';
      const volume  = cells[5]?.textContent?.trim() || '';

      if (!rawCode || !/^\d{4,5}$/.test(rawCode.replace(/\D/g, ''))) return;

      const code = rawCode.replace(/\D/g, '').padStart(4, '0');
      const changeNum = parseFloat(changePct?.replace(/[+%]/g, '') || '0');

      results.push({
        rank: results.length + 1,
        ticker: code,
        name: name || code,
        price,
        change,
        changePct: changePct || change,
        changeNum,
        volume,
        region: 'HK',
        url: `https://www.aastocks.com/en/stocks/analysis/stock-aafundamental.aspx?symbol=${code}`,
        source: 'AAStocks',
      });
    });

    return results;
  }

  // ── Yahoo Finance 量能急升股 ─────────────────────────────────
  async function fetchVolumeSurge() {
    const url = 'https://finance.yahoo.com/markets/stocks/volume-surge/';
    try {
      const html = await fetchViaCorsProxy(url);
      return parseYahooActiveTable(html, 'SURGE');
    } catch (e) {
      console.warn('量能急升抓取失败:', e.message);
      return [];
    }
  }

  // ── 解析 Yahoo Finance 活跃股表格 ──────────────────────────────
  function parseYahooActiveTable(html, region) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');
    const rows = doc.querySelectorAll('tbody tr, table tr');
    const results = [];

    rows.forEach((row, idx) => {
      if (idx >= 25) return;
      const cells = row.querySelectorAll('td');
      if (cells.length < 4) return;

      const ticker    = cells[0]?.textContent?.trim() || '';
      const name      = cells[1]?.textContent?.trim() || '';
      const price     = cells[2]?.textContent?.trim() || '';
      const change    = cells[3]?.textContent?.trim() || '';
      const changePct = cells[4]?.textContent?.trim() || '';
      const volume    = cells[5]?.textContent?.trim() || '';

      if (!ticker || ticker.length > 10) return;
      const changeNum = parseFloat(changePct?.replace('%', '') || '0');

      results.push({
        rank: results.length + 1,
        ticker,
        name: name || ticker,
        price,
        change,
        changePct: changePct || change,
        changeNum,
        volume,
        region,
        url: `https://finance.yahoo.com/quote/${encodeURIComponent(ticker)}`,
        source: 'Yahoo Finance',
      });
    });

    return results;
  }

  // ── Yahoo Finance Quote API（兜底）────────────────────────────
  async function fetchQuotes(tickers) {
    if (!tickers.length) return [];
    const symbols = tickers.join(',');
    // v8/spark 无需登录，通过 allorigins 代理可用
    const url = `https://query1.finance.yahoo.com/v8/finance/spark?symbols=${symbols}&range=1d&interval=1d`;
    try {
      const text = await fetchViaCorsProxy(url);
      const json = JSON.parse(text);
      const results = json?.spark?.result || [];
      return results.map((item, idx) => {
        const meta = item?.response?.[0]?.meta || {};
        const prev = meta.chartPreviousClose || meta.previousClose || 0;
        const cur  = meta.regularMarketPrice || 0;
        const changeNum = prev ? ((cur - prev) / prev * 100) : 0;
        return {
          rank: idx + 1,
          ticker: item.symbol,
          name: meta.shortName || item.symbol,
          price: cur ? cur.toFixed(2) : '-',
          change: (changeNum >= 0 ? '+' : '') + changeNum.toFixed(2) + '%',
          changePct: (changeNum >= 0 ? '+' : '') + changeNum.toFixed(2) + '%',
          changeNum,
          volume: formatVolume(meta.regularMarketVolume || 0),
          region: detectRegion(item.symbol),
          url: `https://finance.yahoo.com/quote/${item.symbol}`,
          source: 'Yahoo Finance',
        };
      }).filter(q => q.price !== '-');
    } catch (e) {
      console.warn('Yahoo Finance spark API 失败:', e.message);
      return [];
    }
  }

  // ── 兜底：常用美股标的 ──────────────────────────────────────
  function getFallbackUS() {
    const tickers = ['SPY','QQQ','AAPL','MSFT','NVDA','TSLA','AMD','META','AMZN','GOOGL',
                     'NFLX','JPM','BAC','XOM','GLD','TLT','IWM','SOXL','PLTR','COIN'];
    return fetchQuotes(tickers);
  }

  // ── 兜底：常用港股标的（覆盖主要指数成分及流动性高标的）──────
  function getFallbackHK() {
    const tickers = [
      '0700.HK',  // 腾讯
      '9988.HK',  // 阿里巴巴
      '3690.HK',  // 美团
      '1810.HK',  // 小米
      '2318.HK',  // 中国平安
      '0941.HK',  // 中国移动
      '1299.HK',  // 友邦保险
      '0005.HK',  // 汇丰
      '0388.HK',  // 港交所
      '2269.HK',  // 药明生物
      '9618.HK',  // 京东
      '0175.HK',  // 吉利汽车
      '2382.HK',  // 舜宇光学
      '1024.HK',  // 快手
      '0020.HK',  // 澳博控股
    ];
    return fetchQuotes(tickers);
  }

  // ── 获取全部交易量数据 ────────────────────────────────────────
  async function fetchAllVolumeData() {
    try {
      const raw = localStorage.getItem(CONFIG.CACHE_KEY_VOLUME);
      if (raw) {
        const { data, ts } = JSON.parse(raw);
        if (Date.now() - ts < CONFIG.CACHE_TTL_MS) return data;
      }
    } catch {}

    const [us, hk, surge] = await Promise.all([
      fetchMostActiveUS(),
      fetchMostActiveHK(),
      fetchVolumeSurge(),
    ]);

    const data = { us, hk, surge, fetchedAt: new Date().toISOString() };
    try {
      localStorage.setItem(CONFIG.CACHE_KEY_VOLUME, JSON.stringify({ data, ts: Date.now() }));
    } catch {}

    return data;
  }

  // ── 格式化成交量 ──────────────────────────────────────────────
  function formatVolume(n) {
    if (n >= 1e9) return (n / 1e9).toFixed(1) + 'B';
    if (n >= 1e6) return (n / 1e6).toFixed(1) + 'M';
    if (n >= 1e3) return (n / 1e3).toFixed(1) + 'K';
    return String(n);
  }

  function detectRegion(symbol) {
    if (symbol.endsWith('.HK')) return 'HK';
    if (symbol.endsWith('.SS') || symbol.endsWith('.SZ')) return 'CN';
    return 'US';
  }

  // ── allorigins CORS 代理 ──────────────────────────────────────
  async function fetchViaCorsProxy(url) {
    const proxyUrl = `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), CONFIG.FETCH_TIMEOUT_MS);
    try {
      const res = await fetch(proxyUrl, { signal: controller.signal });
      clearTimeout(timer);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const text = await res.text();
      if (text.trimStart().startsWith('{"contents"')) {
        try { const j = JSON.parse(text); if (j.contents) return j.contents; } catch {}
      }
      return text;
    } catch (e) {
      clearTimeout(timer);
      throw e;
    }
  }

  return { fetchAllVolumeData, fetchQuotes, formatVolume };
})();

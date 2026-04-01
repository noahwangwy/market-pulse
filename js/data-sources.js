// ============================================================
// data-sources.js — RSS / HTML 抓取与解析
// ============================================================

const DataSources = (() => {

  // ── 带超时的原始 fetch ─────────────────────────────────────
  async function fetchWithTimeout(url, ms = CONFIG.FETCH_TIMEOUT_MS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), ms);
    try {
      const res = await fetch(url, { signal: controller.signal });
      clearTimeout(timer);
      return res;
    } catch (e) {
      clearTimeout(timer);
      throw e;
    }
  }

  // ── 方案一（主力）：rss2json.com 专用 RSS 代理 ─────────────
  // 专为浏览器调用 RSS 设计，CORS 完全开放，返回干净 JSON
  async function fetchRSSViaRss2Json(feedUrl, source) {
    const api = `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(feedUrl)}&count=${CONFIG.MAX_ARTICLES_PER_SOURCE}`;
    const res = await fetchWithTimeout(api, CONFIG.FETCH_TIMEOUT_MS);
    if (!res.ok) throw new Error(`rss2json HTTP ${res.status}`);
    const json = await res.json();
    if (json.status !== 'ok') throw new Error(`rss2json: ${json.message || json.status}`);

    return (json.items || []).map((item, idx) => {
      const cleanTitle = stripHtml(item.title || '').replace(/\s+/g, ' ').trim();
      const cleanSummary = stripHtml(item.description || '').replace(/\s+/g, ' ').trim().slice(0, 300);
      if (!cleanTitle || cleanTitle.length < 5) return null;
      return {
        id: `${source.id}_${idx}`,
        sourceId: source.id,
        sourceName: source.name,
        shortName: source.shortName,
        title: cleanTitle,
        titleZh: '',
        summary: cleanSummary,
        url: item.link || item.guid || source.website,
        publishedAt: item.pubDate ? new Date(item.pubDate) : new Date(),
        rawText: `${cleanTitle} ${cleanSummary}`.toLowerCase(),
      };
    }).filter(Boolean);
  }

  // ── 方案二（备用）：allorigins 通用代理 + XML 解析 ─────────
  async function fetchViaAllorigins(url) {
    const proxyUrl = `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`;
    const res = await fetchWithTimeout(proxyUrl, CONFIG.FETCH_TIMEOUT_MS);
    if (!res.ok) throw new Error(`allorigins HTTP ${res.status}`);
    const text = await res.text();

    // allorigins 有时返回 JSON 包裹
    if (text.trimStart().startsWith('{"contents"')) {
      try {
        const j = JSON.parse(text);
        if (j.contents) return j.contents;
      } catch {}
    }
    if (text.length < 100) throw new Error('allorigins 响应内容过短');
    return text;
  }

  // ── 解析 RSS/Atom XML（allorigins 回退时使用）────────────────
  function parseRSS(xmlText, source) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(xmlText, 'text/xml');
    if (doc.querySelector('parsererror')) throw new Error('XML parse error');

    const rssItems = doc.querySelectorAll('channel > item');
    const atomEntries = doc.querySelectorAll('feed > entry');
    const items = rssItems.length > 0 ? rssItems : atomEntries;

    const articles = [];
    items.forEach((item, idx) => {
      if (idx >= CONFIG.MAX_ARTICLES_PER_SOURCE) return;
      const title =
        item.querySelector('title')?.textContent?.trim() || '';
      const link =
        item.querySelector('link')?.textContent?.trim() ||
        item.querySelector('link')?.getAttribute('href') || '';
      const summary =
        item.querySelector('description')?.textContent?.trim() ||
        item.querySelector('summary')?.textContent?.trim() || '';
      const pubDate =
        item.querySelector('pubDate')?.textContent ||
        item.querySelector('published')?.textContent || '';

      if (!title || title.length < 5) return;
      const cleanTitle = stripHtml(title).replace(/\s+/g, ' ').trim();
      const cleanSummary = stripHtml(summary).replace(/\s+/g, ' ').trim().slice(0, 300);
      articles.push({
        id: `${source.id}_${idx}`,
        sourceId: source.id,
        sourceName: source.name,
        shortName: source.shortName,
        title: cleanTitle,
        titleZh: '',
        summary: cleanSummary,
        url: link,
        publishedAt: pubDate ? new Date(pubDate) : new Date(),
        rawText: `${cleanTitle} ${cleanSummary}`.toLowerCase(),
      });
    });
    return articles;
  }

  // ── 解析富途 HTML ───────────────────────────────────────────
  function parseFutuHTML(html, source) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');
    const articles = [];
    const items = doc.querySelectorAll(
      '.news-list-item, .news-item, article, [class*="news-item"], [class*="newsItem"]'
    );
    items.forEach((item, idx) => {
      if (idx >= CONFIG.MAX_ARTICLES_PER_SOURCE) return;
      const titleEl = item.querySelector('h1,h2,h3,h4,a[href*="/news/"],a[href*="/article/"]');
      const title = titleEl?.textContent?.trim() || '';
      const link = titleEl?.closest('a')?.href || titleEl?.href || source.website;
      const summary = item.querySelector('p,span.summary,.desc')?.textContent?.trim() || '';
      if (!title || title.length < 5) return;
      articles.push({
        id: `${source.id}_${idx}`,
        sourceId: source.id,
        sourceName: source.name,
        shortName: source.shortName,
        title: stripHtml(title).trim(),
        titleZh: '',
        summary: stripHtml(summary).slice(0, 300),
        url: link,
        publishedAt: new Date(),
        rawText: `${title} ${summary}`.toLowerCase(),
      });
    });
    return articles;
  }

  // ── 通用 HTML 解析（长桥、老虎等）────────────────────────────
  function parseGenericHTML(html, source) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');
    const articles = [];
    const seen = new Set();
    const navWords = ['home','menu','login','signup','contact','about','privacy','terms','cookie'];

    doc.querySelectorAll('a[href]').forEach((a) => {
      if (articles.length >= CONFIG.MAX_ARTICLES_PER_SOURCE) return;
      const title = a.textContent?.trim();
      const href = a.href || a.getAttribute('href') || '';
      if (!title || title.length < 15) return;
      if (seen.has(title)) return;
      if (!/https?:\/\//.test(href) && !href.startsWith('/')) return;
      if (navWords.some(w => title.toLowerCase().includes(w) && title.length < 20)) return;
      seen.add(title);
      const fullUrl = href.startsWith('http') ? href : new URL(href, source.website).href;
      articles.push({
        id: `${source.id}_${articles.length}`,
        sourceId: source.id,
        sourceName: source.name,
        shortName: source.shortName,
        title: stripHtml(title).trim(),
        titleZh: '',
        summary: '',
        url: fullUrl,
        publishedAt: new Date(),
        rawText: title.toLowerCase(),
      });
    });
    return articles;
  }

  // ── 辅助：去除 HTML 标签 ─────────────────────────────────────
  function stripHtml(html) {
    const div = document.createElement('div');
    div.innerHTML = html;
    return div.textContent || div.innerText || '';
  }

  // ── 抓取单个来源 ─────────────────────────────────────────────
  async function fetchSource(source) {
    try {
      let articles = [];

      if (source.feedType === 'rss') {
        // 主力：rss2json（专用 RSS 代理，CORS 无问题）
        try {
          articles = await fetchRSSViaRss2Json(source.feedUrl, source);
          console.log(`✅ ${source.name} [rss2json]: ${articles.length} 条`);
        } catch (e1) {
          console.warn(`⚠️ ${source.name} rss2json 失败(${e1.message})，回退 allorigins…`);
          // 回退：allorigins + XML 解析
          const xml = await fetchViaAllorigins(source.feedUrl);
          articles = parseRSS(xml, source);
          console.log(`✅ ${source.name} [allorigins]: ${articles.length} 条`);
        }
      } else {
        // HTML 来源（富途、长桥、老虎）
        const html = await fetchViaAllorigins(source.feedUrl);
        if (source.id === 'futu') {
          articles = parseFutuHTML(html, source);
          if (!articles.length) articles = parseGenericHTML(html, source);
        } else {
          articles = parseGenericHTML(html, source);
        }
        console.log(`✅ ${source.name} [html]: ${articles.length} 条`);
      }

      return { source, articles, error: null };
    } catch (err) {
      console.warn(`❌ ${source.name}: ${err.message}`);
      return { source, articles: [], error: err.message };
    }
  }

  // ── 并发抓取所有来源（每批 3 个）────────────────────────────
  async function fetchAllSources(onProgress) {
    const cached = loadCache();
    if (cached) {
      console.log('📦 使用缓存数据');
      return cached;
    }

    const results = [];
    let completed = 0;
    const sources = CONFIG.SOURCES;

    for (let i = 0; i < sources.length; i += 3) {
      const batch = sources.slice(i, i + 3);
      const batchResults = await Promise.all(batch.map(fetchSource));
      results.push(...batchResults);
      completed += batch.length;
      if (onProgress) onProgress(completed, sources.length);
    }

    const allArticles = [];
    const sourceStatus = {};
    results.forEach(({ source, articles, error }) => {
      allArticles.push(...articles);
      sourceStatus[source.id] = { ok: !error, count: articles.length, error };
    });

    const data = { articles: allArticles, sourceStatus, fetchedAt: new Date().toISOString() };
    saveCache(data);
    return data;
  }

  // ── localStorage 缓存 ────────────────────────────────────────
  function loadCache() {
    try {
      const raw = localStorage.getItem(CONFIG.CACHE_KEY_NEWS);
      if (!raw) return null;
      const { data, ts } = JSON.parse(raw);
      if (Date.now() - ts > CONFIG.CACHE_TTL_MS) return null;
      return data;
    } catch { return null; }
  }

  function saveCache(data) {
    try {
      localStorage.setItem(CONFIG.CACHE_KEY_NEWS, JSON.stringify({ data, ts: Date.now() }));
    } catch { console.warn('缓存写入失败'); }
  }

  function clearCache() {
    localStorage.removeItem(CONFIG.CACHE_KEY_NEWS);
    localStorage.removeItem(CONFIG.CACHE_KEY_VOLUME);
  }

  return { fetchAllSources, clearCache };
})();

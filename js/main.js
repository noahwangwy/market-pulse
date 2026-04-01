// ============================================================
// main.js — 应用入口：数据协调、翻译、渲染
// ============================================================

const App = (() => {

  let _lastRefreshTime = null;
  let _scheduledRefresh = null;

  // ══════════════════════════════════════════════════════════
  // 初始化
  // ══════════════════════════════════════════════════════════
  async function init() {
    renderSourceCards();
    await refresh();
    scheduleNextRefresh();
  }

  // ══════════════════════════════════════════════════════════
  // 主刷新流程
  // ══════════════════════════════════════════════════════════
  async function refresh(forceRefetch = false) {
    if (forceRefetch) DataSources.clearCache();

    setLoadingState(true);
    updateStatus('正在抓取新闻数据…');

    try {
      // 1. 并发：抓取新闻 + 交易量数据
      const [newsData, volumeData] = await Promise.all([
        DataSources.fetchAllSources((done, total) => {
          updateStatus(`正在抓取… ${done}/${total} 个来源`);
        }),
        VolumeData.fetchAllVolumeData(),
      ]);

      updateStatus('正在分析热点主题…');

      // 2. 主题分析
      const themes = ThemeAnalyzer.analyzeThemes(newsData.articles);
      const grouped = ThemeAnalyzer.groupBySector(themes);

      // 3. 翻译（仅英文标题，限量，带缓存）
      if (CONFIG.TRANSLATE_ENABLED) {
        updateStatus('正在翻译标题…');
        await translateArticlesInThemes(grouped);
      }

      // 4. 更新来源状态卡片
      updateSourceStatus(newsData.sourceStatus);

      // 5. 渲染
      renderHotTopics(grouped);
      renderVolumeData(volumeData);

      _lastRefreshTime = new Date();
      updateStatus(null);  // 清空 loading 状态
      setLastUpdated(_lastRefreshTime);

    } catch (err) {
      console.error('刷新失败:', err);
      updateStatus(`抓取出错: ${err.message}`, true);
    } finally {
      setLoadingState(false);
    }
  }

  // ══════════════════════════════════════════════════════════
  // 翻译（MyMemory，带 localStorage 缓存）
  // ══════════════════════════════════════════════════════════
  function loadTranslateCache() {
    try { return JSON.parse(localStorage.getItem(CONFIG.CACHE_KEY_TRANSLATE) || '{}'); }
    catch { return {}; }
  }
  function saveTranslateCache(cache) {
    try { localStorage.setItem(CONFIG.CACHE_KEY_TRANSLATE, JSON.stringify(cache)); }
    catch {}
  }

  async function translateText(text, cache) {
    if (!text || /[\u4e00-\u9fff]/.test(text)) return text;  // 已是中文
    if (cache[text]) return cache[text];

    try {
      const url = `${CONFIG.TRANSLATE_API}?q=${encodeURIComponent(text.slice(0, 200))}&langpair=en|zh`;
      const res = await fetch(url);
      const json = await res.json();
      const translated = json?.responseData?.translatedText || text;
      cache[text] = translated;
      return translated;
    } catch {
      return text;
    }
  }

  async function translateArticlesInThemes(grouped) {
    const cache = loadTranslateCache();
    let count = 0;

    // 收集需要翻译的标题（去重，最多 MAX 条）
    const toTranslate = [];
    grouped.forEach(({ items }) => {
      items.forEach(theme => {
        theme.articles.forEach(a => {
          if (!a.titleZh && a.title && count < CONFIG.TRANSLATE_MAX_TITLES) {
            toTranslate.push(a);
            count++;
          }
        });
      });
    });

    // 顺序翻译（避免 API 限速）
    for (const article of toTranslate) {
      article.titleZh = await translateText(article.title, cache);
      await sleep(150); // 节流，避免 429
    }

    saveTranslateCache(cache);
  }

  // ══════════════════════════════════════════════════════════
  // 渲染：来源卡片（左侧）
  // ══════════════════════════════════════════════════════════
  function renderSourceCards() {
    const container = document.getElementById('source-cards');
    if (!container) return;

    container.innerHTML = CONFIG.SOURCES.map(src => `
      <a href="${src.website}" target="_blank" rel="noopener"
         class="source-card flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50
                border border-gray-100 transition-all hover:border-gray-200 group"
         id="card-${src.id}">
        <div class="w-9 h-9 rounded-lg flex items-center justify-center text-xs font-bold flex-shrink-0 transition-transform group-hover:scale-105"
             style="background:${src.logoBg};color:${src.logoColor}">
          ${src.logoText}
        </div>
        <div class="min-w-0">
          <div class="text-sm font-semibold text-gray-800 truncate">${src.name}</div>
          <div class="text-xs text-gray-400 truncate leading-tight mt-0.5">${src.description}</div>
        </div>
        <div class="ml-auto flex-shrink-0 status-dot w-2 h-2 rounded-full bg-gray-200"
             id="status-${src.id}" title="未获取"></div>
      </a>
    `).join('');
  }

  function updateSourceStatus(statusMap) {
    if (!statusMap) return;
    Object.entries(statusMap).forEach(([id, { ok, count }]) => {
      const dot = document.getElementById(`status-${id}`);
      if (!dot) return;
      dot.className = `ml-auto flex-shrink-0 status-dot w-2 h-2 rounded-full ${ok && count > 0 ? 'bg-green-400' : ok ? 'bg-yellow-400' : 'bg-red-300'}`;
      dot.title = ok ? `${count} 条新闻` : '获取失败';
    });
  }

  // ══════════════════════════════════════════════════════════
  // 渲染：热点主题表格（右侧上半）
  // ══════════════════════════════════════════════════════════
  function renderHotTopics(grouped) {
    const container = document.getElementById('hot-topics');
    if (!container) return;

    if (!grouped.length) {
      container.innerHTML = emptyState('暂无热点主题', '请先点击右上角「刷新」按钮抓取数据');
      return;
    }

    container.innerHTML = grouped.map(group => `
      <div class="sector-group mb-6">
        <!-- 板块标题 -->
        <div class="flex items-center gap-2 mb-2 sticky top-0 bg-white/95 backdrop-blur-sm py-1 z-10">
          <span class="text-base">${group.icon}</span>
          <h3 class="text-sm font-semibold text-gray-700">${group.sector}</h3>
          <span class="text-xs text-gray-400">最高热度 ${group.maxHeat}</span>
        </div>

        <!-- 细主题行 -->
        <div class="rounded-xl border border-gray-100 overflow-hidden">
          <table class="w-full text-xs">
            <thead>
              <tr class="bg-gray-50/80 text-gray-500 text-left">
                <th class="px-3 py-2 font-medium w-28">主题</th>
                <th class="px-3 py-2 font-medium w-16 text-center">热度</th>
                <th class="px-3 py-2 font-medium w-32">涉及来源</th>
                <th class="px-3 py-2 font-medium">代表新闻（英文 / 中文）</th>
              </tr>
            </thead>
            <tbody>
              ${group.items.map((theme, idx) => `
                <tr class="border-t border-gray-50 hover:bg-blue-50/30 transition-colors">
                  <!-- 主题名 -->
                  <td class="px-3 py-2.5 align-top">
                    <span class="inline-block px-2 py-0.5 rounded-full text-xs font-medium ${theme.sectorBadge}">
                      ${theme.topic.replace(/\s*\(.*?\)/, '')}
                    </span>
                  </td>

                  <!-- 热度条 -->
                  <td class="px-3 py-2.5 align-top text-center">
                    <div class="flex items-center justify-center gap-1">
                      <span class="font-bold text-gray-800">${theme.heat}</span>
                      <div class="flex gap-0.5">
                        ${Array.from({length: Math.min(theme.heat, 6)}, () =>
                          `<div class="w-1 h-3 rounded-full bg-blue-400 opacity-80"></div>`
                        ).join('')}
                      </div>
                    </div>
                  </td>

                  <!-- 来源 -->
                  <td class="px-3 py-2.5 align-top">
                    <div class="flex flex-wrap gap-1">
                      ${theme.sourceNames.map(n =>
                        `<span class="px-1.5 py-0.5 bg-gray-100 text-gray-600 rounded text-xs">${n}</span>`
                      ).join('')}
                    </div>
                  </td>

                  <!-- 代表新闻 -->
                  <td class="px-3 py-2.5 align-top">
                    <div class="space-y-1.5">
                      ${theme.articles.slice(0, 2).map(a => `
                        <div>
                          <a href="${a.url}" target="_blank" rel="noopener"
                             class="text-blue-600 hover:text-blue-800 hover:underline leading-tight block">
                            ${escHtml(a.title.slice(0, 90))}${a.title.length > 90 ? '…' : ''}
                          </a>
                          ${a.titleZh && a.titleZh !== a.title ? `
                            <span class="text-gray-400 text-xs block leading-tight mt-0.5">
                              ${escHtml(a.titleZh.slice(0, 80))}
                            </span>` : ''}
                          <span class="text-gray-300 text-xs">${a.sourceName}</span>
                        </div>
                      `).join('')}
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `).join('');
  }

  // ══════════════════════════════════════════════════════════
  // 渲染：交易量热点表格（右侧下半）
  // ══════════════════════════════════════════════════════════
  function renderVolumeData(volumeData) {
    renderVolumeTab('vol-us', volumeData.us, '美股 Top Active');
    renderVolumeTab('vol-hk', volumeData.hk, '港股 Top Active');
    renderVolumeTab('vol-surge', volumeData.surge, '量能急升');
  }

  function renderVolumeTab(containerId, stocks, label) {
    const container = document.getElementById(containerId);
    if (!container) return;

    if (!stocks || !stocks.length) {
      container.innerHTML = `<div class="text-xs text-gray-400 text-center py-6">暂无数据（Yahoo Finance 限制或网络问题）</div>`;
      return;
    }

    container.innerHTML = `
      <div class="rounded-xl border border-gray-100 overflow-hidden">
        <table class="w-full text-xs">
          <thead>
            <tr class="bg-gray-50/80 text-gray-500 text-left">
              <th class="px-3 py-2 font-medium w-8">#</th>
              <th class="px-3 py-2 font-medium">代码 / 名称</th>
              <th class="px-3 py-2 font-medium text-right">现价</th>
              <th class="px-3 py-2 font-medium text-right">涨跌幅</th>
              <th class="px-3 py-2 font-medium text-right">24h 成交量</th>
            </tr>
          </thead>
          <tbody>
            ${stocks.slice(0, 20).map(s => {
              const up = s.changeNum >= 0;
              return `
                <tr class="border-t border-gray-50 hover:bg-blue-50/20 transition-colors">
                  <td class="px-3 py-2 text-gray-400">${s.rank}</td>
                  <td class="px-3 py-2">
                    <a href="${s.url}" target="_blank" rel="noopener"
                       class="font-semibold text-gray-800 hover:text-blue-600 transition-colors">
                      ${escHtml(s.ticker)}
                    </a>
                    <span class="text-gray-400 ml-1 truncate">${escHtml(s.name?.slice(0,22) || '')}</span>
                  </td>
                  <td class="px-3 py-2 text-right text-gray-700 font-mono">${s.price}</td>
                  <td class="px-3 py-2 text-right font-mono font-medium ${up ? 'text-emerald-600' : 'text-red-500'}">
                    ${s.changePct}
                  </td>
                  <td class="px-3 py-2 text-right text-gray-500 font-mono">${s.volume}</td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  // ══════════════════════════════════════════════════════════
  // UI 辅助
  // ══════════════════════════════════════════════════════════
  function setLoadingState(loading) {
    const btn = document.getElementById('refresh-btn');
    const spinner = document.getElementById('spinner');
    if (btn) btn.disabled = loading;
    if (spinner) spinner.classList.toggle('hidden', !loading);
  }

  function updateStatus(msg, isError = false) {
    const el = document.getElementById('status-msg');
    if (!el) return;
    if (!msg) { el.textContent = ''; el.className = ''; return; }
    el.textContent = msg;
    el.className = isError
      ? 'text-xs text-red-500 px-2'
      : 'text-xs text-gray-400 px-2';
  }

  function setLastUpdated(date) {
    const el = document.getElementById('last-updated');
    if (!el) return;
    const d = date instanceof Date ? date : new Date(date);
    el.textContent = `更新于 ${d.toLocaleString('zh-CN', { month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit' })}`;
  }

  function emptyState(title, sub) {
    return `
      <div class="flex flex-col items-center justify-center py-16 text-center">
        <div class="text-4xl mb-3">📰</div>
        <p class="text-gray-600 font-medium">${title}</p>
        <p class="text-gray-400 text-sm mt-1">${sub}</p>
      </div>`;
  }

  function escHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

  // ══════════════════════════════════════════════════════════
  // 每天早 9 点自动刷新（setInterval 轮询）
  // ══════════════════════════════════════════════════════════
  function scheduleNextRefresh() {
    if (_scheduledRefresh) clearInterval(_scheduledRefresh);

    _scheduledRefresh = setInterval(() => {
      const now = new Date();
      if (now.getHours() === CONFIG.AUTO_REFRESH_HOUR && now.getMinutes() === 0) {
        console.log('⏰ 定时刷新触发');
        refresh(true);
      }
    }, 60 * 1000);  // 每分钟检查一次
  }

  // ══════════════════════════════════════════════════════════
  // 交易量标签页切换
  // ══════════════════════════════════════════════════════════
  function initVolumeTabs() {
    const tabs = document.querySelectorAll('[data-vol-tab]');
    const panels = document.querySelectorAll('[data-vol-panel]');

    tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        const target = tab.dataset.volTab;

        tabs.forEach(t => {
          const active = t.dataset.volTab === target;
          t.className = active
            ? 'vol-tab px-4 py-1.5 text-sm font-medium text-blue-600 border-b-2 border-blue-500 transition-all'
            : 'vol-tab px-4 py-1.5 text-sm font-medium text-gray-500 border-b-2 border-transparent hover:text-gray-700 transition-all';
        });

        panels.forEach(p => {
          p.classList.toggle('hidden', p.dataset.volPanel !== target);
        });
      });
    });
  }

  return { init, refresh, initVolumeTabs };
})();

// ── DOM 加载完成后启动 ─────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  App.initVolumeTabs();
  App.init();

  // 绑定刷新按钮
  document.getElementById('refresh-btn')?.addEventListener('click', () => App.refresh(true));
});

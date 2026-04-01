// ============================================================
// theme-analyzer.js — 主题分析与热度计算
// ============================================================

const ThemeAnalyzer = (() => {

  // ── 文本预处理：分词 + 去停用词 ──────────────────────────────
  function tokenize(text) {
    if (!text) return [];
    return text
      .toLowerCase()
      .replace(/[^\w\s'-]/g, ' ')   // 保留字母、数字、连字符、撇号
      .split(/\s+/)
      .filter(w => w.length > 2 && !CONFIG.STOP_WORDS.has(w));
  }

  // ── 检查文本是否匹配关键词数组（支持短语匹配）────────────────
  function matchesAny(text, keywords) {
    const lower = text.toLowerCase();
    return keywords.some(kw => lower.includes(kw.toLowerCase()));
  }

  // ── 对单篇文章进行板块+细主题分类 ────────────────────────────
  function classifyArticle(article) {
    const text = article.rawText || `${article.title} ${article.summary}`.toLowerCase();
    const results = [];

    for (const [sectorName, sector] of Object.entries(CONFIG.SECTORS)) {
      if (!matchesAny(text, sector.keywords)) continue;

      // 匹配到板块，再细化子主题
      const matchedSubTopics = [];
      for (const [subName, subKws] of Object.entries(sector.subTopics)) {
        if (matchesAny(text, subKws)) {
          matchedSubTopics.push(subName);
        }
      }

      results.push({
        sector: sectorName,
        sectorIcon: sector.icon,
        sectorBg: sector.bg,
        sectorText: sector.text,
        sectorBadge: sector.badge,
        subTopics: matchedSubTopics,
      });
    }

    return results;
  }

  // ── 主分析函数：输入全部文章，输出热点主题列表 ────────────────
  function analyzeThemes(articles) {
    // topicKey → { sector, topic, articles: [], sources: Set }
    const topicMap = new Map();

    articles.forEach(article => {
      const classifications = classifyArticle(article);

      classifications.forEach(({ sector, sectorIcon, sectorBg, sectorText, sectorBadge, subTopics }) => {
        // 板块级别（无细主题时也计入）
        const topics = subTopics.length > 0 ? subTopics : [`${sector} (综合)`];

        topics.forEach(topic => {
          const key = `${sector}|||${topic}`;
          if (!topicMap.has(key)) {
            topicMap.set(key, {
              sector,
              sectorIcon,
              sectorBg,
              sectorText,
              sectorBadge,
              topic,
              articles: [],
              sources: new Set(),
            });
          }
          const entry = topicMap.get(key);
          entry.sources.add(article.sourceId);
          if (entry.articles.length < 3) {
            entry.articles.push(article);
          }
        });
      });
    });

    // 转为数组并计算热度
    const themes = Array.from(topicMap.values())
      .map(entry => ({
        ...entry,
        heat: entry.sources.size,
        sourceNames: Array.from(entry.sources).map(id => {
          const src = CONFIG.SOURCES.find(s => s.id === id);
          return src ? src.shortName : id;
        }),
        sources: undefined,  // 序列化前转换完
      }))
      .filter(t => t.heat >= CONFIG.MIN_HEAT_TO_SHOW)
      .sort((a, b) => {
        // 先按热度降序，再按板块名升序（分组显示更美观）
        if (b.heat !== a.heat) return b.heat - a.heat;
        return a.sector.localeCompare(b.sector);
      })
      .slice(0, CONFIG.TOP_THEMES_COUNT);

    return themes;
  }

  // ── 按板块分组（用于渲染）─────────────────────────────────────
  function groupBySector(themes) {
    const grouped = new Map();
    themes.forEach(theme => {
      if (!grouped.has(theme.sector)) {
        grouped.set(theme.sector, []);
      }
      grouped.get(theme.sector).push(theme);
    });

    // 按该板块最高热度排序板块本身
    return Array.from(grouped.entries())
      .map(([sector, items]) => ({
        sector,
        icon: items[0].sectorIcon,
        bg: items[0].sectorBg,
        text: items[0].sectorText,
        badge: items[0].sectorBadge,
        maxHeat: Math.max(...items.map(t => t.heat)),
        items,
      }))
      .sort((a, b) => b.maxHeat - a.maxHeat);
  }

  return { analyzeThemes, groupBySector, classifyArticle };
})();

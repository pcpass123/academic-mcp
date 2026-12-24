/**
 * 按文稿标题给出「去哪查」推荐：相关文稿 / 最新方向 / 学者。
 * 仅拼外站检索 URL，不抓取、不生成虚假文献列表。
 */

export type ResearchDiscipline =
  | "general"
  | "cs"
  | "biomed"
  | "engineering"
  | "social"
  | "humanities";

export interface TopicResearchInput {
  title: string;
  discipline: ResearchDiscipline;
}

export type ResearchGoal = "related" | "trend" | "scholar";

export interface TopicRouteItem {
  id: string;
  name: string;
  goal: ResearchGoal;
  blurb: string;
  howTo: string;
  /** 适合的学科；空表示通用 */
  disciplines?: ResearchDiscipline[];
  /** 标题偏中文时优先 */
  preferChinese?: boolean;
  /** 标题偏英文时优先 */
  preferEnglish?: boolean;
  buildUrl: (title: string) => string;
}

function enc(s: string): string {
  return encodeURIComponent(s.trim());
}

export function isMostlyChineseTitle(title: string): boolean {
  const cn = (title.match(/[\u4E00-\u9FFF]/g) || []).length;
  const en = (title.match(/[a-zA-Z]/g) || []).length;
  if (cn + en === 0) return true;
  return cn >= en;
}

export const DISCIPLINE_OPTIONS: { value: ResearchDiscipline; label: string }[] = [
  { value: "general", label: "未指定 / 综合" },
  { value: "cs", label: "计算机 / AI / 软件" },
  { value: "biomed", label: "医学 / 生命科学" },
  { value: "engineering", label: "理工 / 工程" },
  { value: "social", label: "经管 / 社科" },
  { value: "humanities", label: "人文 / 法学 / 教育" },
];

export const TOPIC_RESEARCH_ROUTES: TopicRouteItem[] = [
  // —— 相关文稿 ——
  {
    id: "cnki-related",
    name: "知网 · 题名/主题检索",
    goal: "related",
    blurb: "中文相关文献、学位论文、期刊主题扩展",
    howTo: "打开后用题名关键词检索，再点「主题」「被引」看相关篇。",
    preferChinese: true,
    buildUrl: (title) =>
      `https://kns.cnki.net/kns8s/defaultresult/index?dbcode=CFLS&korder=SU&kw=${enc(title)}`,
  },
  {
    id: "wanfang-home",
    name: "万方数据",
    goal: "related",
    blurb: "中文期刊与学位论文补充库",
    howTo: "已按题名预填检索词，打开即出结果，对照知网漏检篇。",
    preferChinese: true,
    buildUrl: (title) => `https://s.wanfangdata.com.cn/paper?q=${enc(title)}`,
  },
  {
    id: "scholar-related",
    name: "Google Scholar · 相关文献",
    goal: "related",
    blurb: "英文/中英混排题名的相关与「被引用」",
    howTo: "搜到目标篇后点「相关文章」「被引用次数」扩展。",
    buildUrl: (title) => `https://scholar.google.com/scholar?q=${enc(title)}`,
  },
  {
    id: "semantic-related",
    name: "Semantic Scholar",
    goal: "related",
    blurb: "语义相似文稿、影响力与摘要",
    howTo: "打开结果页看 Highly Influential Citations、TLDR。",
    preferEnglish: true,
    disciplines: ["general", "cs", "biomed", "engineering"],
    buildUrl: (title) =>
      `https://www.semanticscholar.org/search?q=${enc(title)}`,
  },
  {
    id: "connected-papers",
    name: "Connected Papers",
    goal: "related",
    blurb: "以一篇核心文稿画相关图谱（需先定位该篇）",
    howTo: "先在 Scholar 找到 DOI/题名，再粘贴到 Connected Papers 建图。",
    preferEnglish: true,
    buildUrl: () => "https://www.connectedpapers.com/",
  },
  {
    id: "ieee-related",
    name: "IEEE Xplore",
    goal: "related",
    blurb: "电类 / 计算机会议与期刊",
    howTo: "用题名关键词检索后看 Authors、References。",
    disciplines: ["cs", "engineering"],
    preferEnglish: true,
    buildUrl: (title) =>
      `https://ieeexplore.ieee.org/search/searchresult.jsp?queryText=${enc(title)}`,
  },
  {
    id: "pubmed-related",
    name: "PubMed",
    goal: "related",
    blurb: "生物医学相关与 MeSH 扩展",
    howTo: "检索后点 Similar articles、Cited by。",
    disciplines: ["biomed"],
    preferEnglish: true,
    buildUrl: (title) =>
      `https://pubmed.ncbi.nlm.nih.gov/?term=${enc(title)}`,
  },

  // —— 最新研究方向 ——
  {
    id: "cnki-review",
    name: "知网 · 加「综述/进展」",
    goal: "trend",
    blurb: "中文领域综述、研究现状类文章",
    howTo: "检索词已自动加上「综述」，缩小到动态梳理文。",
    preferChinese: true,
    buildUrl: (title) =>
      `https://kns.cnki.net/kns8s/defaultresult/index?dbcode=CFLS&korder=SU&kw=${enc(`${title} 综述`)}`,
  },
  {
    id: "scholar-review",
    name: "Scholar · review / survey（近 3 年）",
    goal: "trend",
    blurb: "英文综述与 survey，已自动过滤近 3 年",
    howTo: "URL 已带 as_ylo 年份过滤；想放宽到 5 年可手动去掉参数。",
    preferEnglish: true,
    buildUrl: (title) =>
      `https://scholar.google.com/scholar?q=${enc(`${title} review OR survey`)}&as_ylo=2023`,
  },
  {
    id: "arxiv-trend",
    name: "arXiv（按提交时间排序）",
    goal: "trend",
    blurb: "预印本，跟踪尚未正式刊出的新方向",
    howTo: "已按提交日期倒序排列，最新预印本在最前。",
    disciplines: ["cs", "engineering", "biomed", "general"],
    preferEnglish: true,
    buildUrl: (title) =>
      `https://arxiv.org/search/?query=${enc(title)}&searchtype=all&sortBy=submittedDate&sortOrder=descending`,
  },
  {
    id: "semantic-trend",
    name: "Semantic Scholar · 新文",
    goal: "trend",
    blurb: "按相关性浏览近年高影响力工作",
    howTo: "结果页用 Year 筛选最近年份，看 Field of Study。",
    preferEnglish: true,
    buildUrl: (title) =>
      `https://www.semanticscholar.org/search?q=${enc(title)}&sort=influence`,
  },
  {
    id: "crossref-trend",
    name: "Crossref 元数据检索",
    goal: "trend",
    blurb: "用题名/关键词找 DOI 与出版信息",
    howTo: "适合确认正式出版信息与资助字段。",
    buildUrl: (title) => `https://search.crossref.org/?q=${enc(title)}`,
  },

  // —— 学者 ——
  {
    id: "scholar-authors",
    name: "Google Scholar · 找作者主页",
    goal: "scholar",
    blurb: "从命中文稿点进作者主页，看高被引与研究方向",
    howTo: "先搜题名 → 打开文稿 → 点作者名进入 Scholar Profile。",
    buildUrl: (title) => `https://scholar.google.com/scholar?q=${enc(title)}`,
  },
  {
    id: "semantic-authors",
    name: "Semantic Scholar · 作者",
    goal: "scholar",
    blurb: "作者页有合作网络与研究主题标签",
    howTo: "打开文稿详情后点 Authors，再跟进其近期产出。",
    preferEnglish: true,
    buildUrl: (title) =>
      `https://www.semanticscholar.org/search?q=${enc(title)}`,
  },
  {
    id: "cnki-authors",
    name: "知网 · 作者发文",
    goal: "scholar",
    blurb: "中文作者发文量、被引与单位信息",
    howTo: "搜到文稿后点作者名，或用「作者发文检索」。",
    preferChinese: true,
    buildUrl: (title) =>
      `https://kns.cnki.net/kns8s/defaultresult/index?dbcode=CFLS&korder=SU&kw=${enc(title)}`,
  },
  {
    id: "orcid",
    name: "ORCID 学者标识",
    goal: "scholar",
    blurb: "用姓名/机构核对同一学者的正式产出列表",
    howTo: "知悉作者英文名后到 ORCID 搜索；本页先用题名定位作者名。",
    preferEnglish: true,
    buildUrl: () => "https://orcid.org/",
  },
  {
    id: "researchgate",
    name: "ResearchGate",
    goal: "scholar",
    blurb: "部分学者主页、问答与全文申请",
    howTo: "用题名找到文稿后关注作者；注意与正式库交叉验证。",
    preferEnglish: true,
    buildUrl: (title) =>
      `https://www.researchgate.net/search/publication?q=${enc(title)}`,
  },
];

export function filterTopicRoutes(
  input: TopicResearchInput,
): Record<ResearchGoal, TopicRouteItem[]> {
  const title = input.title.trim();
  const chinese = isMostlyChineseTitle(title);
  const disc = input.discipline;

  const match = (item: TopicRouteItem): boolean => {
    if (!item.disciplines || item.disciplines.length === 0) return true;
    if (disc === "general") return true;
    return item.disciplines.includes(disc);
  };

  const score = (item: TopicRouteItem): number => {
    let s = 0;
    if (item.preferChinese && chinese) s += 3;
    if (item.preferEnglish && !chinese) s += 3;
    if (item.preferChinese && !chinese) s -= 1;
    if (item.preferEnglish && chinese) s -= 1;
    if (item.disciplines?.includes(disc)) s += 4;
    if (!item.disciplines || item.disciplines.includes("general")) s += 1;
    return s;
  };

  const byGoal = (goal: ResearchGoal) =>
    TOPIC_RESEARCH_ROUTES.filter((r) => r.goal === goal && match(r))
      .map((r) => ({ r, s: score(r) }))
      .sort((a, b) => b.s - a.s)
      .map(({ r }) => r);

  return {
    related: byGoal("related"),
    trend: byGoal("trend"),
    scholar: byGoal("scholar"),
  };
}

export const GOAL_LABELS: Record<ResearchGoal, { title: string; subtitle: string }> = {
  related: {
    title: "相关论文去哪查",
    subtitle: "扩展同主题文献、被引与相似篇，搭综述骨架。",
  },
  trend: {
    title: "最新研究方向去哪看",
    subtitle: "综述、预印本与近年高影响力工作，避免只盯旧文。",
  },
  scholar: {
    title: "相关学者怎么找",
    subtitle: "从论文点进作者主页，再跟其近期产出与合作网络。",
  },
};

/**
 * 外站文献检索 URL 拼装。
 * 仅生成官方检索入口链接；不抓取、不缓存文稿正文。
 *
 * 设计原则：每个站点按自己的搜索语法定制拼接（不共用自由文本），
 * 保证"点了真的能搜"而不是跳个首页。
 */

export interface LiteratureQueryFields {
  title: string;
  author: string;
  keywords: string;
  doi: string;
  year: string;
  note: string;
}

export interface LiteratureSearchTarget {
  id: string;
  name: string;
  region: "cn" | "intl";
  blurb: string;
  /** 展示在按钮下的小字说明：需要什么字段 */
  hint: string;
  /** 是否需要 DOI 才优先展示 */
  prefersDoi?: boolean;
  buildUrl: (q: LiteratureQueryFields) => string | null;
}

function enc(s: string): string {
  return encodeURIComponent(s.trim());
}

function cleanDoi(doi: string): string {
  return doi
    .trim()
    .replace(/^https?:\/\/(dx\.)?doi\.org\//i, "")
    .replace(/^doi:\s*/i, "");
}

/** 通用搜索词：标题 + 关键词（空格分隔，多数站点按 AND 理解） */
function titleKeywords(q: LiteratureQueryFields): string {
  const parts: string[] = [];
  if (q.title.trim()) parts.push(q.title.trim());
  if (q.keywords.trim()) parts.push(q.keywords.trim());
  return parts.join(" ").trim();
}

/** 完整检索串：标题 + 作者 + 关键词 + 年份（适合 Scholar/Crossref 等） */
function fullTerm(q: LiteratureQueryFields): string {
  const parts: string[] = [];
  if (q.title.trim()) parts.push(q.title.trim());
  if (q.keywords.trim()) parts.push(q.keywords.trim());
  if (q.author.trim()) parts.push(q.author.trim());
  if (q.year.trim()) parts.push(q.year.trim());
  return parts.join(" ").trim();
}

/** 拼通用检索串（展示用 + 复制用） */
export function buildFreeText(q: LiteratureQueryFields): string {
  const parts: string[] = [];
  if (q.title.trim()) parts.push(q.title.trim());
  if (q.author.trim()) parts.push(q.author.trim());
  if (q.keywords.trim()) parts.push(q.keywords.trim());
  if (q.year.trim()) parts.push(q.year.trim());
  const doi = cleanDoi(q.doi);
  if (doi) parts.push(doi);
  return parts.join(" ").trim();
}

export const LITERATURE_SEARCH_TARGETS: LiteratureSearchTarget[] = [
  {
    id: "cnki-kns",
    name: "知网检索",
    region: "cn",
    blurb: "知网总库（kns.cnki.net）",
    hint: "用题名或关键词；校外需校园网/VPN",
    buildUrl: (q) => {
      const term = titleKeywords(q);
      return term
        ? // dbcode=CFLS 中文总库；korder=SU 按主题检索；kw 为检索词（空格=AND）
          `https://kns.cnki.net/kns8s/defaultresult/index?dbcode=CFLS&korder=SU&kw=${enc(term)}`
        : "https://kns.cnki.net/kns8s/";
    },
  },
  {
    id: "cnki-search",
    name: "知网搜索",
    region: "cn",
    blurb: "知网搜索结果页（search.cnki.com.cn）",
    hint: "轻量版知网，无需登录也可浏览题录",
    buildUrl: (q) => {
      const term = titleKeywords(q);
      return term
        ? `https://search.cnki.com.cn/Search/Result?keyword=${enc(term)}`
        : "https://www.cnki.net/";
    },
  },
  {
    id: "baidu-xueshu",
    name: "百度学术",
    region: "cn",
    blurb: "百度学术：题录、引用、免费 PDF 线索",
    hint: "用题名或关键词，支持直接复制引用格式",
    buildUrl: (q) => {
      const term = titleKeywords(q);
      return term
        ? `https://xueshu.baidu.com/s?wd=${enc(term)}`
        : "https://xueshu.baidu.com/";
    },
  },
  {
    id: "wanfang",
    name: "万方数据",
    region: "cn",
    blurb: "万方数据检索",
    hint: "用题名或关键词直接进检索结果",
    buildUrl: (q) => {
      const term = titleKeywords(q);
      return term
        ? `https://s.wanfangdata.com.cn/paper?q=${enc(term)}`
        : "https://www.wanfangdata.com.cn/";
    },
  },
  {
    id: "cqvip",
    name: "维普网",
    region: "cn",
    blurb: "维普期刊检索",
    hint: "用题名或关键词直接进检索结果",
    buildUrl: (q) => {
      const term = titleKeywords(q);
      return term
        ? `https://qikan.cqvip.com/Qikan/Search/Index?key=${enc(term)}`
        : "https://www.cqvip.com/";
    },
  },
  {
    id: "doi",
    name: "DOI 解析",
    region: "intl",
    blurb: "跳转 doi.org 看出版商页面 / 摘要入口",
    hint: "只需 DOI，如 10.1016/j.xxx",
    prefersDoi: true,
    buildUrl: (q) => {
      const doi = cleanDoi(q.doi);
      if (!doi) return null;
      // doi.org 路径需保留斜杠：10.xxxx/yyyy
      return `https://doi.org/${doi
        .split("/")
        .map((seg) => encodeURIComponent(seg))
        .join("/")}`;
    },
  },
  {
    id: "crossref",
    name: "Crossref",
    region: "intl",
    blurb: "查 DOI、题录元数据",
    hint: "有 DOI 优先；没有则用题名",
    buildUrl: (q) => {
      const doi = cleanDoi(q.doi);
      const term = doi || titleKeywords(q);
      return term
        ? `https://search.crossref.org/?q=${enc(term)}`
        : "https://search.crossref.org/";
    },
  },
  {
    id: "scholar",
    name: "Google Scholar",
    region: "intl",
    blurb: "谷歌学术：引用、相关文献、PDF 线索",
    hint: "题名+作者+年份组合更准",
    buildUrl: (q) => {
      const term = fullTerm(q);
      return term
        ? `https://scholar.google.com/scholar?q=${enc(term)}`
        : "https://scholar.google.com/";
    },
  },
  {
    id: "semantic",
    name: "Semantic Scholar",
    region: "intl",
    blurb: "语义检索、摘要与引用关系",
    hint: "题名或关键词即可",
    buildUrl: (q) => {
      const term = titleKeywords(q);
      return term
        ? `https://www.semanticscholar.org/search?q=${enc(term)}`
        : "https://www.semanticscholar.org/";
    },
  },
  {
    id: "pubmed",
    name: "PubMed",
    region: "intl",
    blurb: "生物医学文献（NCBI）",
    hint: "建议用英文关键词；MeSH 主题词更准",
    buildUrl: (q) => {
      const term = fullTerm(q);
      return term
        ? `https://pubmed.ncbi.nlm.nih.gov/?term=${enc(term)}`
        : "https://pubmed.ncbi.nlm.nih.gov/";
    },
  },
  {
    id: "arxiv",
    name: "arXiv",
    region: "intl",
    blurb: "预印本检索",
    hint: "题名或关键词；支持 arXiv ID 片段",
    buildUrl: (q) => {
      const term = titleKeywords(q);
      return term
        ? `https://arxiv.org/search/?query=${enc(term)}&searchtype=all`
        : "https://arxiv.org/";
    },
  },
  {
    id: "ieee",
    name: "IEEE Xplore",
    region: "intl",
    blurb: "IEEE 文稿与会议检索",
    hint: "题名或关键词；部分全文需机构权限",
    buildUrl: (q) => {
      const term = titleKeywords(q);
      return term
        ? `https://ieeexplore.ieee.org/search/searchresult.jsp?queryText=${enc(term)}`
        : "https://ieeexplore.ieee.org/";
    },
  },
];

export function emptyLiteratureQuery(): LiteratureQueryFields {
  return {
    title: "",
    author: "",
    keywords: "",
    doi: "",
    year: "",
    note: "",
  };
}

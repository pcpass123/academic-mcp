/**
 * 表单 / Crossref → CSL-JSON，供 citeproc 渲染。
 */

import {
  getKindOption,
  type CitationFormState,
  type CitationKind,
} from "./citation-types.js";

export interface CslName {
  family?: string;
  given?: string;
  literal?: string;
}

export interface CslDate {
  "date-parts"?: number[][];
  raw?: string;
}

export interface CslItem {
  id: string;
  type: string;
  title?: string;
  author?: CslName[];
  editor?: CslName[];
  issued?: CslDate;
  accessed?: CslDate;
  "container-title"?: string;
  volume?: string;
  issue?: string;
  page?: string;
  publisher?: string;
  "publisher-place"?: string;
  edition?: string;
  number?: string;
  DOI?: string;
  URL?: string;
  language?: string;
  note?: string;
  ISBN?: string;
  [key: string]: unknown;
}

/** 解析作者行：支持「张三」「Smith, J.」「Smith J」 */
export function parseAuthorLine(line: string): CslName | null {
  const raw = line.trim();
  if (!raw) return null;

  if (/[\u4E00-\u9FFF]/.test(raw)) {
    return { family: raw.replace(/[，,;；]/g, "").trim() };
  }

  if (raw.includes(",")) {
    const [family, ...rest] = raw.split(",");
    const given = rest.join(",").trim();
    return { family: family!.trim(), given: given || undefined };
  }

  const parts = raw.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return { family: parts[0] };
  const family = parts[parts.length - 1]!;
  const given = parts.slice(0, -1).join(" ");
  return { family, given };
}

export function parseAuthors(text: string): CslName[] {
  const lines = text
    .split(/[\n;；]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const names: CslName[] = [];
  for (const line of lines) {
    // 同行用顿号/逗号分隔的中文作者
    if (/[\u4E00-\u9FFF]/.test(line) && /[、,，]/.test(line) && !line.includes(".")) {
      for (const part of line.split(/[、,，]+/)) {
        const n = parseAuthorLine(part);
        if (n) names.push(n);
      }
      continue;
    }
    const n = parseAuthorLine(line);
    if (n) names.push(n);
  }
  return names;
}

function parseYearDate(year: string, extra?: string): CslDate | undefined {
  const y = year.trim();
  const ex = (extra ?? "").trim();
  if (/^\d{4}-\d{1,2}-\d{1,2}$/.test(ex)) {
    const [Y, M, D] = ex.split("-").map((x) => Number(x));
    return { "date-parts": [[Y!, M!, D!]] };
  }
  if (/^\d{4}$/.test(y)) return { "date-parts": [[Number(y)]] };
  if (/^\d{4}-\d{1,2}-\d{1,2}$/.test(y)) {
    const [Y, M, D] = y.split("-").map((x) => Number(x));
    return { "date-parts": [[Y!, M!, D!]] };
  }
  if (ex) return { raw: ex };
  if (y) return { raw: y };
  return undefined;
}

function detectLanguage(form: CitationFormState): string {
  const sample = `${form.title}${form.authors}${form.containerTitle}`;
  const cn = (sample.match(/[\u4E00-\u9FFF]/g) || []).length;
  const en = (sample.match(/[a-zA-Z]/g) || []).length;
  return cn >= en ? "zh" : "en";
}

export function formToCslItem(form: CitationFormState, id: string): CslItem {
  const opt = getKindOption(form.kind);
  const authors = parseAuthors(form.authors);
  const item: CslItem = {
    id,
    type: opt.cslType,
    title: form.title.trim() || undefined,
    language: detectLanguage(form),
  };

  if (authors.length) item.author = authors;

  if (form.containerTitle.trim()) item["container-title"] = form.containerTitle.trim();
  if (form.volume.trim()) item.volume = form.volume.trim();
  if (form.issue.trim()) item.issue = form.issue.trim();
  if (form.page.trim()) item.page = form.page.trim();
  if (form.publisher.trim()) item.publisher = form.publisher.trim();
  if (form.publisherPlace.trim()) item["publisher-place"] = form.publisherPlace.trim();
  if (form.edition.trim()) item.edition = form.edition.trim();
  if (form.number.trim()) item.number = form.number.trim();
  if (form.url.trim()) item.URL = form.url.trim();
  if (form.doi.trim()) {
    item.DOI = form.doi.trim().replace(/^https?:\/\/(dx\.)?doi\.org\//i, "");
  }
  if (form.note.trim()) item.note = form.note.trim();

  const issued = parseYearDate(form.year, form.editionExtra);
  if (issued) item.issued = issued;

  if (form.accessed.trim()) {
    item.accessed = parseYearDate(form.accessed) ?? { raw: form.accessed.trim() };
  }

  // 标准：常把标准号放 number，题名放 title
  if (form.kind === "standard" && form.number.trim() && !item.title) {
    item.title = form.number.trim();
  }

  return item;
}

export function cslItemToForm(item: CslItem, kindHint?: CitationKind): CitationFormState {
  const kind =
    kindHint ??
    (CITATION_KIND_FROM_CSL[item.type] as CitationKind | undefined) ??
    "journal";

  const authors = (item.author ?? [])
    .map((a) => {
      if (a.literal) return a.literal;
      if (a.given) return `${a.family}, ${a.given}`;
      return a.family ?? "";
    })
    .filter(Boolean)
    .join("\n");

  const parts = item.issued?.["date-parts"]?.[0];
  let year = "";
  let editionExtra = "";
  if (parts && parts.length >= 3) {
    year = String(parts[0]);
    editionExtra = `${parts[0]}-${String(parts[1]).padStart(2, "0")}-${String(parts[2]).padStart(2, "0")}`;
  } else if (parts?.[0]) {
    year = String(parts[0]);
  } else if (item.issued?.raw) {
    year = item.issued.raw;
  }

  const accessedParts = item.accessed?.["date-parts"]?.[0];
  let accessed = "";
  if (accessedParts && accessedParts.length >= 3) {
    accessed = `${accessedParts[0]}-${String(accessedParts[1]).padStart(2, "0")}-${String(accessedParts[2]).padStart(2, "0")}`;
  } else if (item.accessed?.raw) {
    accessed = item.accessed.raw;
  }

  return {
    kind,
    authors,
    title: String(item.title ?? ""),
    containerTitle: String(item["container-title"] ?? ""),
    year,
    volume: String(item.volume ?? ""),
    issue: String(item.issue ?? ""),
    page: String(item.page ?? ""),
    publisher: String(item.publisher ?? ""),
    publisherPlace: String(item["publisher-place"] ?? ""),
    edition: String(item.edition ?? ""),
    number: String(item.number ?? ""),
    editionExtra,
    url: String(item.URL ?? ""),
    accessed,
    doi: String(item.DOI ?? ""),
    note: String(item.note ?? ""),
  };
}

const CITATION_KIND_FROM_CSL: Record<string, CitationKind> = {
  "article-journal": "journal",
  book: "book",
  thesis: "thesis",
  "paper-conference": "conference",
  report: "report",
  standard: "standard",
  patent: "patent",
  "article-newspaper": "newspaper",
  webpage: "webpage",
};

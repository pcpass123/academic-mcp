/**
 * Crossref DOI → 表单字段（浏览器直调，CORS 开放）。
 */

import { cslItemToForm, type CslItem } from "./citation-form-to-csl.js";
import { emptyCitationForm, type CitationFormState } from "./citation-types.js";

interface CrossrefWork {
  title?: string[];
  author?: { family?: string; given?: string; name?: string }[];
  "container-title"?: string[];
  issued?: { "date-parts"?: number[][] };
  volume?: string;
  issue?: string;
  page?: string;
  DOI?: string;
  URL?: string;
  publisher?: string;
  type?: string;
  "publisher-location"?: string;
}

const CROSSREF_TYPE: Record<string, CslItem["type"]> = {
  "journal-article": "article-journal",
  "book-chapter": "chapter",
  book: "book",
  monograph: "book",
  dissertation: "thesis",
  thesis: "thesis",
  "proceedings-article": "paper-conference",
  report: "report",
  standard: "standard",
  patent: "patent",
  "posted-content": "article",
};

export async function fetchCrossrefByDoi(doi: string): Promise<CitationFormState> {
  const clean = doi.trim().replace(/^https?:\/\/(dx\.)?doi\.org\//i, "");
  const url = `https://api.crossref.org/works/${encodeURIComponent(clean)}`;
  const res = await fetch(url, {
    headers: { Accept: "application/json" },
  });
  if (!res.ok) {
    throw new Error(`Crossref 请求失败（${res.status}）`);
  }
  const json = (await res.json()) as { message?: CrossrefWork };
  const work = json.message;
  if (!work) throw new Error("Crossref 未返回文献数据");

  const cslType = CROSSREF_TYPE[work.type ?? ""] ?? "article-journal";
  const item: CslItem = {
    id: "crossref",
    type: cslType,
    title: work.title?.[0],
    author: (work.author ?? []).map((a) =>
      a.name ? { literal: a.name } : { family: a.family, given: a.given },
    ),
    "container-title": work["container-title"]?.[0],
    issued: work.issued?.["date-parts"]
      ? { "date-parts": work.issued["date-parts"] }
      : undefined,
    volume: work.volume,
    issue: work.issue,
    page: work.page,
    DOI: work.DOI ?? clean,
    URL: work.URL,
    publisher: work.publisher,
    "publisher-place": work["publisher-location"],
  };

  const form = cslItemToForm(item);
  if (!form.title) {
    return { ...emptyCitationForm("journal"), doi: clean };
  }
  form.doi = clean;
  return form;
}

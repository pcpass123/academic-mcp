/**
 * 引文格式化：文献类型、表单字段与 CSL type 映射（GB/T 7714）。
 */

export type CitationKind =
  | "journal" // [J]
  | "book" // [M]
  | "thesis" // [D]
  | "conference" // [C]
  | "report" // [R]
  | "standard" // [S]
  | "patent" // [P]
  | "newspaper" // [N]
  | "webpage"; // [EB/OL]

export interface CitationKindOption {
  kind: CitationKind;
  label: string;
  marker: string;
  cslType: string;
}

export const CITATION_KINDS: CitationKindOption[] = [
  { kind: "journal", label: "期刊文章", marker: "[J]", cslType: "article-journal" },
  { kind: "book", label: "专著", marker: "[M]", cslType: "book" },
  { kind: "thesis", label: "学位论文", marker: "[D]", cslType: "thesis" },
  { kind: "conference", label: "会议论文", marker: "[C]", cslType: "paper-conference" },
  { kind: "report", label: "科技报告", marker: "[R]", cslType: "report" },
  { kind: "standard", label: "标准", marker: "[S]", cslType: "standard" },
  { kind: "patent", label: "专利", marker: "[P]", cslType: "patent" },
  { kind: "newspaper", label: "报纸", marker: "[N]", cslType: "article-newspaper" },
  { kind: "webpage", label: "电子资源", marker: "[EB/OL]", cslType: "webpage" },
];

export function getKindOption(kind: CitationKind): CitationKindOption {
  return CITATION_KINDS.find((k) => k.kind === kind) ?? CITATION_KINDS[0]!;
}

export function kindFromMarker(marker: string): CitationKind | null {
  const m = marker.trim().toUpperCase().replace(/\s+/g, "");
  const hit = CITATION_KINDS.find(
    (k) => k.marker.replace(/\s+/g, "").toUpperCase() === m || k.marker.slice(1, -1) === m.replace(/[\[\]]/g, ""),
  );
  return hit?.kind ?? null;
}

/** 表单状态（扁平字符串，便于绑定 Input） */
export interface CitationFormState {
  kind: CitationKind;
  /** 每行一个作者 */
  authors: string;
  title: string;
  containerTitle: string;
  year: string;
  volume: string;
  issue: string;
  page: string;
  publisher: string;
  publisherPlace: string;
  edition: string;
  /** 标准号 / 专利号 */
  number: string;
  /** 报纸版次 / 日期补充 */
  editionExtra: string;
  url: string;
  accessed: string;
  doi: string;
  note: string;
}

export function emptyCitationForm(kind: CitationKind = "journal"): CitationFormState {
  return {
    kind,
    authors: "",
    title: "",
    containerTitle: "",
    year: "",
    volume: "",
    issue: "",
    page: "",
    publisher: "",
    publisherPlace: "",
    edition: "",
    number: "",
    editionExtra: "",
    url: "",
    accessed: "",
    doi: "",
    note: "",
  };
}

export type FieldKey = keyof Omit<CitationFormState, "kind">;

export interface FieldDef {
  key: FieldKey;
  label: string;
  placeholder?: string;
  required?: boolean;
  inputMode?: "text" | "numeric" | "url";
  rows?: number;
}

/** 各类型显示字段（必填标 required） */
export const FIELDS_BY_KIND: Record<CitationKind, FieldDef[]> = {
  journal: [
    { key: "authors", label: "作者", placeholder: "每行一个，如：张三", required: true, rows: 3 },
    { key: "title", label: "题名", required: true },
    { key: "containerTitle", label: "期刊名", required: true },
    { key: "year", label: "年份", required: true, inputMode: "numeric" },
    { key: "volume", label: "卷", inputMode: "numeric" },
    { key: "issue", label: "期", inputMode: "numeric" },
    { key: "page", label: "页码", placeholder: "如 123-128", inputMode: "numeric" },
    { key: "doi", label: "DOI", placeholder: "可选" },
  ],
  book: [
    { key: "authors", label: "作者 / 编者", required: true, rows: 3 },
    { key: "title", label: "书名", required: true },
    { key: "publisherPlace", label: "出版地", required: true },
    { key: "publisher", label: "出版社", required: true },
    { key: "year", label: "年份", required: true, inputMode: "numeric" },
    { key: "edition", label: "版次", placeholder: "可选，如 2" },
    { key: "page", label: "页码", placeholder: "可选" },
  ],
  thesis: [
    { key: "authors", label: "作者", required: true, rows: 2 },
    { key: "title", label: "题名", required: true },
    { key: "publisherPlace", label: "保存地", required: true },
    { key: "publisher", label: "保存单位", required: true, placeholder: "如 XX 大学" },
    { key: "year", label: "年份", required: true, inputMode: "numeric" },
  ],
  conference: [
    { key: "authors", label: "作者", required: true, rows: 3 },
    { key: "title", label: "题名", required: true },
    { key: "containerTitle", label: "会议名", required: true },
    { key: "publisherPlace", label: "会议地" },
    { key: "year", label: "年份", required: true, inputMode: "numeric" },
    { key: "page", label: "页码" },
  ],
  report: [
    { key: "authors", label: "作者", required: true, rows: 2 },
    { key: "title", label: "报告题名", required: true },
    { key: "publisherPlace", label: "出版地" },
    { key: "publisher", label: "出版者" },
    { key: "year", label: "年份", required: true, inputMode: "numeric" },
    { key: "number", label: "报告号" },
  ],
  standard: [
    { key: "number", label: "标准号", required: true, placeholder: "如 GB/T 7714-2025" },
    { key: "title", label: "标准名", required: true },
    { key: "publisher", label: "发布机构" },
    { key: "year", label: "年份", inputMode: "numeric" },
  ],
  patent: [
    { key: "authors", label: "发明人", required: true, rows: 2 },
    { key: "title", label: "专利名", required: true },
    { key: "number", label: "专利号", required: true },
    { key: "year", label: "公告年", required: true, inputMode: "numeric" },
    { key: "editionExtra", label: "公告日期", placeholder: "如 2024-05-01" },
  ],
  newspaper: [
    { key: "authors", label: "作者", rows: 2 },
    { key: "title", label: "题名", required: true },
    { key: "containerTitle", label: "报纸名", required: true },
    { key: "editionExtra", label: "日期", required: true, placeholder: "如 2024-03-15" },
    { key: "edition", label: "版次", placeholder: "如 05" },
  ],
  webpage: [
    { key: "authors", label: "作者", rows: 2 },
    { key: "title", label: "题名", required: true },
    { key: "containerTitle", label: "网站 / 来源" },
    { key: "url", label: "URL", required: true, inputMode: "url" },
    { key: "accessed", label: "引用日期", required: true, placeholder: "如 2024-06-01" },
    { key: "year", label: "发布年", inputMode: "numeric" },
  ],
};

export function validateCitationForm(form: CitationFormState): string | null {
  if (!form.title.trim() && form.kind !== "standard") {
    // standard 也有 title required
  }
  const fields = FIELDS_BY_KIND[form.kind];
  for (const f of fields) {
    if (!f.required) continue;
    const v = form[f.key];
    if (!String(v ?? "").trim()) return `请填写「${f.label}」`;
  }
  if (form.kind !== "standard" && form.kind !== "newspaper" && form.kind !== "webpage") {
    if (!form.authors.trim() && FIELDS_BY_KIND[form.kind].some((f) => f.key === "authors" && f.required)) {
      return "请填写作者";
    }
  }
  return null;
}

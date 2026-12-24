/**
 * 按 GB/T 7714 生成引文；可用 citeproc 样式与 locale。DOI 拉取默认关闭，打开后会访问 Crossref。
 */
import {
  emptyCitationForm,
  validateCitationForm,
  type CitationFormState,
} from "../lib/citation-types.js";
import { formToCslItem } from "../lib/citation-form-to-csl.js";
import {
  CITATION_STYLE_LABELS,
  formatBibliography,
  type CitationStyleId,
} from "../lib/citation-engine.js";
import { fetchCrossrefByDoi } from "../lib/citation-crossref.js";

export async function formatCitationGbt7714(
  form: Partial<CitationFormState>,
  style: CitationStyleId = "gbt-2025",
  fetchDoi = false,
) {
  const base = emptyCitationForm(form.kind ?? "journal");
  let used: CitationFormState = { ...base, ...form };

  let metadataFromCrossref = false;
  if (fetchDoi && used.doi.trim()) {
    used = await fetchCrossrefByDoi(used.doi);
    metadataFromCrossref = true;
  }

  const validationError = validateCitationForm(used);
  if (validationError) throw new Error(validationError);

  const csl = formToCslItem(used, "reference-1");
  const [reference] = await formatBibliography([csl], style);
  if (!reference) throw new Error("格式化失败：请检查文献字段。");

  return {
    style,
    styleLabel: CITATION_STYLE_LABELS[style],
    reference,
    metadataFromCrossref,
    notice:
      "按 PCPASS 官网引文格式工具的 GB/T 7714 样式生成；请按学校模板复核，文献真实性请以原文和数据库为准。" +
      (fetchDoi
        ? " 本次请求了 Crossref 读取 DOI 元数据，DOI 值本身不包含文稿正文。"
        : ""),
  };
}

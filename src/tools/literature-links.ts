/**
 * 生成知网 / Google Scholar / Crossref 等检索链接；只拼 URL，不抓取、不回传全文。
 */
import {
  LITERATURE_SEARCH_TARGETS,
  buildFreeText,
  emptyLiteratureQuery,
  type LiteratureQueryFields,
} from "../lib/literature-search-targets.js";

export function buildSearchLinks(input: Partial<LiteratureQueryFields>) {
  const fields: LiteratureQueryFields = { ...emptyLiteratureQuery(), ...input };
  const query = buildFreeText(fields);
  return {
    query,
    notice: "下面只是外站检索入口，本工具不会抓取或上传全文；部分数据库需要校园网或机构权限。",
    targets: LITERATURE_SEARCH_TARGETS.map((target) => ({
      id: target.id,
      name: target.name,
      region: target.region,
      blurb: target.blurb,
      hint: target.hint,
      prefersDoi: target.prefersDoi ?? false,
      url: target.buildUrl(fields),
    })),
  };
}

/**
 * citeproc-js 引擎封装：GB/T 7714 顺序编码制。
 * 支持 2025 新版（默认，2026-07-01 起实施）与 2015 旧版（兼容旧模板）。
 * 动态 import citeproc，避免拖慢首屏。
 */

import type { CslItem } from "./citation-form-to-csl.js";

/** 参考文献格式版本 */
export type CitationStyleId = "gbt-2025" | "gbt-2015";

export const CITATION_STYLE_LABELS: Record<CitationStyleId, string> = {
  "gbt-2025": "GB/T 7714-2025（新版，推荐）",
  "gbt-2015": "GB/T 7714-2015（旧版，兼容旧模板）",
};

type CiteprocEngine = {
  setOutputFormat: (fmt: string) => void;
  updateItems: (ids: string[]) => void;
  makeBibliography: () => [Record<string, unknown>, string[]] | false;
};

type CiteprocCtor = new (
  sys: {
    retrieveLocale: (lang: string) => string;
    retrieveItem: (id: string) => CslItem;
  },
  style: string,
) => CiteprocEngine;

let CiteprocEngineClass: CiteprocCtor | null = null;
const styleCache = new Map<CitationStyleId, string>();
const localeCache = new Map<string, string>();

/** 各版本的样式 XML 模块（懒加载） */
const STYLE_MODULES: Record<CitationStyleId, () => Promise<string>> = {
  "gbt-2015": async () => (await import("./csl/style-xml.js")).GBT7714_STYLE_XML,
  "gbt-2025": async () => (await import("./csl/style-2025.js")).GBT7714_2025_STYLE_XML,
};

async function loadAssets(styleId: CitationStyleId): Promise<{ style: string; locale: string; Engine: CiteprocCtor }> {
  if (!CiteprocEngineClass) {
    const mod = await import("citeproc");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const root = mod as any;
    CiteprocEngineClass = (root.Engine ?? root.default?.Engine ?? root.default) as CiteprocCtor;
    if (typeof CiteprocEngineClass !== "function") {
      throw new Error("citeproc Engine 加载失败");
    }
  }
  if (!styleCache.has(styleId)) {
    styleCache.set(styleId, await STYLE_MODULES[styleId]());
  }
  if (!localeCache.has("zh-CN")) {
    const { LOCALE_ZH_CN_XML } = await import("./csl/locale-zh-CN.js");
    localeCache.set("zh-CN", LOCALE_ZH_CN_XML);
  }
  return { style: styleCache.get(styleId)!, locale: localeCache.get("zh-CN")!, Engine: CiteprocEngineClass };
}

/** 去掉 citeproc 可能残留的编号前缀，由 UI 自行编号 */
export function stripBibNumber(text: string): string {
  return text
    .replace(/^\s*\[\d+\]\s*/u, "")
    .replace(/\n+$/u, "")
    .trim();
}

/** 将一条或多条 CSL-JSON 渲染为纯文本条目（不含可靠编号，需 UI 重编号） */
export async function formatBibliography(
  items: CslItem[],
  styleId: CitationStyleId = "gbt-2025",
): Promise<string[]> {
  if (!items.length) return [];
  const { style, locale, Engine } = await loadAssets(styleId);
  const map: Record<string, CslItem> = {};
  for (const it of items) map[it.id] = it;

  const sys = {
    retrieveLocale: () => locale,
    retrieveItem: (id: string) => map[id]!,
  };
  const engine = new Engine(sys, style);
  engine.setOutputFormat("text");
  engine.updateItems(items.map((i) => i.id));
  const result = engine.makeBibliography();
  if (!result) return items.map(() => "");
  return result[1].map((s) => stripBibNumber(s));
}

export async function formatOne(item: CslItem): Promise<string> {
  const [text] = await formatBibliography([item]);
  return text ?? "";
}

import { afterEach, describe, expect, it, vi } from "vitest";
import { formatCitationGbt7714 } from "../src/tools/citation.js";

const journal = {
  kind: "journal" as const,
  authors: "张三",
  title: "人工智能辅助写作研究",
  containerTitle: "计算机学报",
  year: "2025",
  volume: "48",
  issue: "2",
  page: "1-10",
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("format_citation_gbt7714（与官网 citation-engine 同输入同输出）", () => {
  it("默认 GB/T 7714-2025 渲染期刊条目", async () => {
    const result = await formatCitationGbt7714(journal);
    expect(result.style).toBe("gbt-2025");
    expect(result.reference).toBe(
      "张三. 人工智能辅助写作研究[J]. 计算机学报，2025，48（2）：1-10.",
    );
    expect(result.metadataFromCrossref).toBe(false);
  });

  it("可切换 2015 兼容样式（标点不同）", async () => {
    const result = await formatCitationGbt7714(journal, "gbt-2015");
    expect(result.style).toBe("gbt-2015");
    expect(result.reference).toBe(
      "张三. 人工智能辅助写作研究[J]. 计算机学报, 2025, 48(2): 1-10.",
    );
  });

  it("专著版次与学位论文类型", async () => {
    const book = await formatCitationGbt7714({
      kind: "book",
      authors: "李四",
      title: "学术写作方法",
      publisherPlace: "北京",
      publisher: "科学出版社",
      year: "2024",
      edition: "2",
    });
    expect(book.reference).toBe("李四. 学术写作方法[M]. 2 版. 北京：科学出版社，2024.");

    const thesis = await formatCitationGbt7714({
      kind: "thesis",
      authors: "王五",
      title: "生成式人工智能的学术使用规范研究",
      publisherPlace: "上海",
      publisher: "华东师范大学",
      year: "2025",
    });
    expect(thesis.reference).toBe(
      "王五. 生成式人工智能的学术使用规范研究[D]. 上海：华东师范大学，2025.",
    );
  });

  it("默认不联网：fetchDoi=false 时即使有 DOI 也不调 fetch", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const result = await formatCitationGbt7714({ ...journal, doi: "10.1000/xyz123" });
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(result.metadataFromCrossref).toBe(false);
  });

  it("fetchDoi=true 时才访问 Crossref，并用返回元数据生成条目", async () => {
    const fetchSpy = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        message: {
          title: ["A Study of AI Writing"],
          author: [{ family: "Zhang", given: "San" }],
          "container-title": ["Journal of Test"],
          issued: { "date-parts": [[2025]] },
          volume: "10",
          issue: "2",
          page: "20-30",
          DOI: "10.1000/xyz123",
          type: "journal-article",
          URL: "https://doi.org/10.1000/xyz123",
          publisher: "Test Press",
        },
      }),
    });
    vi.stubGlobal("fetch", fetchSpy);

    const result = await formatCitationGbt7714(
      { kind: "journal", doi: "10.1000/xyz123" },
      "gbt-2025",
      true,
    );
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(String(fetchSpy.mock.calls[0]?.[0])).toBe(
      "https://api.crossref.org/works/10.1000%2Fxyz123",
    );
    expect(result.metadataFromCrossref).toBe(true);
    expect(result.reference).toContain("Zhang S. A Study of AI Writing[J/OL]");
    expect(result.reference).toContain("20-30");
    expect(result.notice).toContain("Crossref");
  });

  it("缺少题名时给出和官网表单一致的提示", async () => {
    await expect(formatCitationGbt7714({ kind: "journal", authors: "张三" })).rejects.toThrow(
      "请填写「题名」",
    );
  });
});

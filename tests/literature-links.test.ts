import { describe, expect, it } from "vitest";
import { buildSearchLinks } from "../src/tools/literature-links.js";

describe("build_search_links（与官网 literature-search-targets.ts 同输入同输出）", () => {
  it("标题 / 作者 / 关键词 / DOI / 年份 生成检索词与链接", () => {
    const result = buildSearchLinks({
      title: "人工智能 辅助写作",
      author: "张三",
      keywords: "AIGC",
      doi: "https://doi.org/10.1000/xyz123",
      year: "2025",
    });
    expect(result.query).toBe("人工智能 辅助写作 张三 AIGC 2025 10.1000/xyz123");
    expect(result.targets).toHaveLength(12);
    expect(result.targets.find((t) => t.id === "cnki-kns")?.url).toBe(
      "https://kns.cnki.net/kns8s/defaultresult/index?dbcode=CFLS&korder=SU&kw=%E4%BA%BA%E5%B7%A5%E6%99%BA%E8%83%BD%20%E8%BE%85%E5%8A%A9%E5%86%99%E4%BD%9C%20AIGC",
    );
  });

  it("空查询回各站默认入口，不拼接无效参数", () => {
    const result = buildSearchLinks({});
    expect(result.query).toBe("");
    expect(result.targets.find((t) => t.id === "cnki-kns")?.url).toBe("https://kns.cnki.net/kns8s/");
    expect(result.targets.find((t) => t.id === "cnki-search")?.url).toBe("https://www.cnki.net/");
    expect(result.targets.every((t) => typeof t.url === "string" || t.url === null)).toBe(true);
  });

  it("DOI 归一化并交给 DOI 专用目标；特殊字符编码", () => {
    const doi = buildSearchLinks({ doi: "doi: 10.1000/ABC_1" });
    expect(doi.query).toBe("10.1000/ABC_1");
    expect(doi.targets.find((t) => t.id === "doi")?.url).toBe("https://doi.org/10.1000/ABC_1");

    const encoded = buildSearchLinks({ title: "AI & 写作", year: "2025" });
    expect(encoded.query).toBe("AI & 写作 2025");
    expect(encoded.targets.find((t) => t.id === "cnki-kns")?.url).toContain(
      "kw=AI%20%26%20%E5%86%99%E4%BD%9C",
    );
  });

  it("返回字段与服务说明标记（只拼链接，不抓取）", () => {
    const result = buildSearchLinks({ title: "AIGC 检测" });
    expect(result.notice).toContain("不会抓取或上传全文");
    expect(result.targets[0]).toMatchObject({
      id: "cnki-kns",
      region: "cn",
      prefersDoi: false,
    });
  });
});

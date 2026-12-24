import { describe, expect, it } from "vitest";
import { estimateCheckCost } from "../src/tools/estimate-cost.js";

describe("estimate_check_cost 费用估算", () => {
  it("3 万字：知网查重 45、AIGC 60、双查合计 105", () => {
    const result = estimateCheckCost(30000);
    expect(result.characters).toBe(30000);
    expect(result.feeRatesUpdated).toBe("2026-08");
    expect(result.items.find((i) => i.id === "cnki-plagiarism")).toMatchObject({
      lowYuan: 45,
      highYuan: 45,
      rateLabel: "1.5 元/千字符",
      officialUrl: "https://cx.cnki.net/",
    });
    expect(result.items.find((i) => i.id === "cnki-aigc")).toMatchObject({
      lowYuan: 60,
      highYuan: 60,
    });
    expect(result.cnkiDoubleCheckYuan).toBe(105);
    expect(result.notice).toContain("以各平台官网当期公示");
  });

  it("0 字与非法输入不产生费用", () => {
    expect(estimateCheckCost(0)).toMatchObject({
      characters: 0,
      cnkiDoubleCheckYuan: 0,
    });
    expect(estimateCheckCost(-10).items.every((i) => i.lowYuan === 0 && i.highYuan === 0)).toBe(true);
    expect(estimateCheckCost(Number.NaN).characters).toBe(0);
  });

  it("不足千字向上取整；区间费率给出上下界", () => {
    const result = estimateCheckCost(1234);
    expect(result.items.find((i) => i.id === "cnki-plagiarism")?.lowYuan).toBe(3);
    expect(result.items.find((i) => i.id === "cnki-aigc")?.lowYuan).toBe(4);
    expect(result.items.find((i) => i.id === "vip-plagiarism")).toMatchObject({
      lowYuan: 2,
      highYuan: 4,
      rateLabel: "1～2 元/千字符",
    });
    expect(result.cnkiDoubleCheckYuan).toBe(7);
  });

  it("每行都带费率说明和官方入口", () => {
    const result = estimateCheckCost(50000);
    expect(result.items).toHaveLength(4);
    for (const item of result.items) {
      expect(item.note.length).toBeGreaterThan(0);
      expect(item.officialUrl).toMatch(/^https:\/\//);
    }
  });
});

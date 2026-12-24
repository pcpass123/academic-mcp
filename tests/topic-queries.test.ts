import { describe, expect, it } from "vitest";
import { suggestTopicQueries } from "../src/tools/topic-queries.js";

describe("suggest_topic_queries（与官网 topic-research-routes.ts 同输入同输出）", () => {
  it("中文题目 + 计算机学科给出三组检索入口", () => {
    const result = suggestTopicQueries("人工智能辅助写作", "cs");
    expect(result.title).toBe("人工智能辅助写作");
    expect(result.discipline).toBe("cs");
    expect(Object.keys(result.groups)).toEqual(["related", "trend", "scholar"]);
    expect(result.groups.related[0]?.id).toBe("cnki-related");
    expect(result.groups.related[0]?.url).toContain(
      "kw=%E4%BA%BA%E5%B7%A5%E6%99%BA%E8%83%BD%E8%BE%85%E5%8A%A9%E5%86%99%E4%BD%9C",
    );
  });

  it("英文题目 + 综合学科优先英文目标", () => {
    const result = suggestTopicQueries("AI writing assistance", "general");
    expect(result.groups.related[0]?.id).toBe("semantic-related");
    expect(result.groups.related.map((r) => r.id)).toContain("ieee-related");
  });

  it("学科筛选生效且每组仍按目标分组", () => {
    const general = suggestTopicQueries("生成式人工智能的学术规范", "general");
    const biomed = suggestTopicQueries("论文润色", "biomed");
    expect(general.groups.related.length).toBeGreaterThanOrEqual(biomed.groups.related.length);
    for (const goal of ["related", "trend", "scholar"] as const) {
      expect(biomed.groups[goal].length).toBeGreaterThan(0);
      for (const item of general.groups[goal]) expect(item.id).toBeTruthy();
    }
  });

  it("题目 trim，且说明不承诺虚构文献 / 抓取", () => {
    const result = suggestTopicQueries("  论文格式体检  ", "general");
    expect(result.title).toBe("论文格式体检");
    expect(result.notice).toContain("不抓取全文、不虚构文献");
    expect(result.goalLabels.related.title).toBe("相关论文去哪查");
  });
});

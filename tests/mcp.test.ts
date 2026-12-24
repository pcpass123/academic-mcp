import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { createAcademicMcpServer } from "../src/server.js";

let client: Client;
let server: ReturnType<typeof createAcademicMcpServer>;

beforeAll(async () => {
  server = createAcademicMcpServer();
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await server.connect(serverTransport);
  client = new Client({ name: "academic-mcp-test", version: "0.1.0" });
  await client.connect(clientTransport);
});

afterAll(async () => {
  await client.close();
  await server.close();
});

describe("MCP 协议（tools/list 与 tools/call）", () => {
  it("tools/list 只列 5 个本地工具，不含 check_ai_wording", async () => {
    const result = await client.listTools();
    const names = result.tools.map((tool) => tool.name).sort();
    expect(names).toEqual(
      [
        "build_search_links",
        "count_words",
        "estimate_check_cost",
        "format_citation_gbt7714",
        "suggest_topic_queries",
      ].sort(),
    );
    expect(names).not.toContain("check_ai_wording");
    const countTool = result.tools.find((tool) => tool.name === "count_words");
    expect(countTool?.description).toContain("不上传");
    expect(countTool?.inputSchema.required).toContain("text");
  });

  it("tools/call count_words 返回与官网一致的统计", async () => {
    const result = await client.callTool({
      name: "count_words",
      arguments: { text: "论文 AI 检测 2026." },
    });
    expect(result.isError).not.toBe(true);
    const block = Array.isArray(result.content) ? result.content[0] : undefined;
    expect(block?.type).toBe("text");
    const payload = JSON.parse((block as { text: string }).text);
    expect(payload).toMatchObject({
      charsWithSpaces: 14,
      billingCount: 10,
      chineseCharCount: 4,
      englishWordCount: 1,
    });
  });

  it("tools/call estimate_check_cost 与 format_citation_gbt7714 正常返回", async () => {
    const cost = await client.callTool({
      name: "estimate_check_cost",
      arguments: { characters: 30000 },
    });
    const costText = (cost.content as Array<{ text: string }>)[0]!.text;
    expect(JSON.parse(costText)).toMatchObject({ cnkiDoubleCheckYuan: 105, feeRatesUpdated: "2026-08" });

    const citation = await client.callTool({
      name: "format_citation_gbt7714",
      arguments: {
        form: {
          kind: "journal",
          authors: "张三",
          title: "人工智能辅助写作研究",
          containerTitle: "计算机学报",
          year: "2025",
          volume: "48",
          issue: "2",
          page: "1-10",
        },
      },
    });
    expect(citation.isError).not.toBe(true);
    const citationText = (citation.content as Array<{ text: string }>)[0]!.text;
    expect(JSON.parse(citationText).reference).toBe(
      "张三. 人工智能辅助写作研究[J]. 计算机学报，2025，48（2）：1-10.",
    );
  });

  it("参数校验失败时返回错误，不执行工具", async () => {
    const result = await client.callTool({
      name: "count_words",
      arguments: { text: "" },
    });
    expect(result.isError).toBe(true);
  });
});

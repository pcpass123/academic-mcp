import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { countWords } from "./tools/count-words.js";
import { estimateCheckCost } from "./tools/estimate-cost.js";
import { buildSearchLinks } from "./tools/literature-links.js";
import { suggestTopicQueries } from "./tools/topic-queries.js";
import { formatCitationGbt7714 } from "./tools/citation.js";
import type { ResearchDiscipline } from "./lib/topic-research-routes.js";

const SERVER_NAME = "pcpass-academic";
const SERVER_VERSION = "0.1.0";

const jsonText = (data: unknown) => JSON.stringify(data, null, 2);

const ok = (data: unknown) => ({
  content: [{ type: "text" as const, text: jsonText(data) }],
});

const fail = (error: unknown) => ({
  isError: true,
  content: [
    {
      type: "text" as const,
      text: error instanceof Error ? error.message : String(error),
    },
  ],
});

const citationKindSchema = z.enum([
  "journal",
  "book",
  "thesis",
  "conference",
  "report",
  "standard",
  "patent",
  "newspaper",
  "webpage",
]);

const optionalText = z.string().optional();

/**
 * 建 MCP server 实例。测试用 InMemoryTransport 连接它；bin 用 stdio 连接它。
 * 五个工具都只调用本地纯函数；只有 format_citation_gbt7714 的 fetchDoi=true 会访问 Crossref。
 */
export function createAcademicMcpServer(): McpServer {
  const server = new McpServer({
    name: SERVER_NAME,
    version: SERVER_VERSION,
  });

  server.registerTool(
    "count_words",
    {
      title: "统计文稿字数",
      description:
        "统计文稿的字符数、汉字、英文词、句子、段落、计费字数与预估阅读时间。纯本机计算，不上传文本。口径与 PCPASS 官网文稿字数统计一致。",
      inputSchema: {
        text: z.string().min(1).describe("要统计的文稿正文（文本）"),
      },
    },
    async ({ text }) => {
      try {
        return ok(countWords(text));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.registerTool(
    "format_citation_gbt7714",
    {
      title: "生成 GB/T 7714 参考文献条目",
      description:
        "把一条文献表单渲染成 GB/T 7714 参考文献（默认 2025 版，可切换 2015 兼容版）。默认在本机渲染；只有 fetchDoi=true 且填写 DOI 时会请求 api.crossref.org 拉取元数据。只生成条目，不生成正文；提交前请按学校模板复核。",
      inputSchema: {
        form: z
          .object({
            kind: citationKindSchema.optional().describe("文献类型：journal 期刊、book 专著、thesis 学位论文、conference 会议、report 报告、standard 标准、patent 专利、newspaper 报纸、webpage 电子资源"),
            authors: optionalText.describe("作者，每行一位；不同文献类型的必填项见 PCPASS 网页工具中的引文表单"),
            title: optionalText.describe("题名"),
            containerTitle: optionalText.describe("期刊名 / 会议名 / 网站来源"),
            year: optionalText.describe("年份"),
            volume: optionalText.describe("卷"),
            issue: optionalText.describe("期"),
            page: optionalText.describe("页码，如 123-128"),
            publisher: optionalText.describe("出版社 / 保存单位 / 发布机构"),
            publisherPlace: optionalText.describe("出版地 / 保存地"),
            edition: optionalText.describe("版次"),
            number: optionalText.describe("标准号 / 专利号 / 报告号"),
            editionExtra: optionalText.describe("报纸日期 / 专利公告日期等补充版次信息"),
            url: optionalText.describe("电子资源 URL（webpage 类型必填）"),
            accessed: optionalText.describe("引用日期，如 2024-06-01"),
            doi: optionalText.describe("DOI（可选）"),
            note: optionalText.describe("备注（可选）"),
          })
          .describe("文献表单；严格字段和必填要求与 PCPASS 官网引文格式工具一致"),
        style: z
          .enum(["gbt-2025", "gbt-2015"])
          .optional()
          .describe("GB/T 7714 版本；默认 gbt-2025（新版推荐），gbt-2015 为兼容旧模板"),
        fetchDoi: z
          .boolean()
          .optional()
          .describe("是否用 DOI 请求 Crossref 拉取元数据；默认 false，不联网"),
      },
    },
    async ({ form, style, fetchDoi }) => {
      try {
        return ok(await formatCitationGbt7714(form, style ?? "gbt-2025", fetchDoi ?? false));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.registerTool(
    "build_search_links",
    {
      title: "生成文献检索入口链接",
      description:
        "由题名、作者、关键词、DOI 或年份生成知网、Google Scholar、Crossref、PubMed 等外站检索链接。只拼 URL，不发起请求、不抓取全文。",
      inputSchema: {
        title: z.string().optional().describe("文献题名"),
        author: z.string().optional().describe("作者"),
        keywords: z.string().optional().describe("关键词"),
        doi: z.string().optional().describe("DOI"),
        year: z.string().optional().describe("年份"),
        note: z.string().optional().describe("备注（可选）"),
      },
    },
    async (input) => {
      try {
        return ok(buildSearchLinks(input));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.registerTool(
    "suggest_topic_queries",
    {
      title: "生成开题文献检索式",
      description:
        "按论文题目和学科生成「相关论文 / 最新方向 / 相关学者」三组外站检索入口。只拼检索链接，不抓取全文、不虚构文献。",
      inputSchema: {
        title: z.string().min(1).describe("论文题目或研究题目"),
        discipline: z
          .enum(["general", "cs", "biomed", "engineering", "social", "humanities"])
          .optional()
          .describe("学科：general 综合（默认）、cs 计算机、biomed 医学、engineering 理工、social 经管社科、humanities 人文法学教育"),
      },
    },
    async ({ title, discipline }) => {
      try {
        return ok(suggestTopicQueries(title, (discipline ?? "general") as ResearchDiscipline));
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.registerTool(
    "estimate_check_cost",
    {
      title: "估算查重与 AIGC 检测费用",
      description:
        "按文稿计费字数估算知网、维普、万方等检测服务的费用区间。单价来自 PCPASS 官网当前核价配置，返回会带核对日期与「以各平台当期公示为准」提示。纯本机计算。",
      inputSchema: {
        characters: z
          .number()
          .int()
          .min(0)
          .max(10_000_000)
          .describe("文稿计费字数；可先用 count_words 得到 billingCount"),
      },
    },
    async ({ characters }) => {
      try {
        return ok(estimateCheckCost(characters));
      } catch (error) {
        return fail(error);
      }
    },
  );

  return server;
}

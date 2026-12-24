// 真实 stdio 冒烟：启动 dist/index.js，走 MCP 客户端协议跑 tools/list + tools/call。
// 用法：npm run build && npm run smoke
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const transport = new StdioClientTransport({
  command: process.execPath,
  args: [path.join(root, "dist", "index.js")],
  cwd: root,
});
const client = new Client({ name: "academic-mcp-smoke", version: "0.1.0" });

try {
  await client.connect(transport);
  const tools = await client.listTools();
  console.log("tools/list:", tools.tools.map((tool) => tool.name).join(", "));

  const result = await client.callTool({
    name: "count_words",
    arguments: { text: "论文 AI 检测 2026." },
  });
  if (result.isError) throw new Error("tools/call count_words returned isError");
  const payload = JSON.parse(result.content[0].text);
  console.log("tools/call count_words:", JSON.stringify({ billingCount: payload.billingCount, words: payload.words }));
} finally {
  await client.close();
}

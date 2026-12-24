# PCPASS 学术工具 MCP

`@pcpass123/academic-mcp` 是 PCPASS 的本机学术小工具 MCP：字数统计、GB/T 7714 引文、文献检索入口、开题检索式与查重费用估算。Server 名 `pcpass-academic`，通过 stdio 在本机运行，不需要 PCPASS 账号，也不连接 PCPASS 服务器。

> 当前版本 0.1.3。已在 npm 公开发布，包名 `@pcpass123/academic-mcp`，可直接用下面的 `npx` 命令运行。

## 包含的工具

| 工具名 | 做什么 | 读取的内容 |
|---|---|---|
| `count_words` | 字符、汉字、英文词、句子、段落、计费字数、阅读时间 | 文稿正文（本机） |
| `format_citation_gbt7714` | 按 GB/T 7714-2025 或 2015 渲染一条参考文献 | 文献信息（本机；可选 DOI 查询） |
| `build_search_links` | 生成知网 / Google Scholar / Crossref / PubMed 等检索入口 | 标题、作者、关键词、DOI、年份 |
| `suggest_topic_queries` | 按论文题目与学科生成相关论文 / 趋势 / 学者检索入口 | 题目、学科 |
| `estimate_check_cost` | 按计费字数估算知网、维普、万方等检测费用区间 | 计费字数 |

`check_ai_wording` 不在本包中；当前只提供上面 5 个本机工具。

## 安装与运行

需要 Node.js 20 或更高版本。在支持 stdio MCP 的客户端里加入下面的配置即可：

```json
{
  "mcpServers": {
    "pcpass-academic": {
      "command": "npx",
      "args": ["-y", "@pcpass123/academic-mcp"]
    }
  }
}
```

各客户端的具体界面和配置方法以其官方文档为准。

也可以在本仓库本地运行：

```bash
npm install
npm run build
node dist/index.js
```

这是 stdio MCP server，不会自己输出网页。运行起来后，由 MCP 客户端通过标准输入输出与它通信。

## 隐私与边界

- `count_words`、`build_search_links`、`suggest_topic_queries`、`estimate_check_cost` 的计算完全在本机完成，不发起网络请求。
- `format_citation_gbt7714` 默认 `fetchDoi=false`，不联网；只有显式传 `fetchDoi=true` 且提供 DOI 时，才会用该 DOI 请求 `https://api.crossref.org/works/<doi>` 取元数据，不会上传文稿正文。
- 不要把论文正文、个人身份信息等放进 `doi` / 检索字段；MCP 客户端自身的对话记录由客户端负责。
- 引文格式按 GB/T 7714 样式生成，但请按学校模板复核。工具不判断 AI 率、不代写正文、不保证通过检测。
- `estimate_check_cost` 的单价核对日期为 `2026-08`，结果不是报价，以各平台官网当期公示为准。

## 许可证

本仓库代码按 MIT 许可证发布，见 [LICENSE](./LICENSE)。第三方依赖、CSL 样式与 locale 的许可见 [THIRD_PARTY_NOTICES.md](./THIRD_PARTY_NOTICES.md)。

## 开发与检查

```bash
npm install
npm test        # vitest：每个工具至少 3 个用例 + MCP tools/list & tools/call
npm run build
```

测试同时通过 `InMemoryTransport` 走 MCP 协议验证 `tools/list` 与一次 `tools/call`。

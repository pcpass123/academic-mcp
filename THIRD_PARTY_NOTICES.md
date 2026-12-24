# 第三方依赖与样式许可

本包自身代码按 MIT 发布（见 [LICENSE](./LICENSE)）。依赖与内嵌样式按各自的许可提供：

- **citeproc**（`citeproc`，npm 实际安装 2.5.0）：`CPAL-1.0 OR AGPL-1.0`。请安装后在 `node_modules/citeproc/LICENSE` 查看原文；使用 / 分发本包时须一并遵守其许可。它用于按 CSL XML 渲染 GB/T 7714 引文，不是 PCPASS 自研代码。
- **CSL 样式与 zh-CN locale**：基于 Zotero CSL 样式仓库的 GB/T 7714-2015 numeric、GB/T 7714-2025 numeric 与 locales-zh-CN.xml，XML 内标注 `Creative Commons Attribution-ShareAlike 3.0 (CC BY-SA 3.0)`；源文件头与 `src/lib/csl/*.ts` 的 `rights` 字段保留署名。
- **@modelcontextprotocol/sdk**：MIT；**zod**：MIT。

以上许可信息以依赖包与源文件内的 LICENSE / rights 原文为准；升级依赖时请同步复核。

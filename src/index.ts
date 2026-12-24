#!/usr/bin/env node
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createAcademicMcpServer } from "./server.js";

const server = createAcademicMcpServer();
await server.connect(new StdioServerTransport());

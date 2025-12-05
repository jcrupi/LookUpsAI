#!/usr/bin/env node
import { LinearClient } from "@linear/sdk";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { loadEnvConfig } from "../config.js";
import { buildKanbanTree } from "../linear/kanbanTree.js";
import { renderTree } from "../render/treeRenderer.js";
import { persistSnapshot } from "../persistence/snapshots.js";
const toolInputSchema = z.object({
    projects: z.number().int().positive().max(100).optional(),
    includeCompletedMilestones: z.boolean().optional(),
    includeCompletedIssues: z.boolean().optional(),
});
const main = async () => {
    const config = loadEnvConfig();
    const client = new LinearClient({
        apiKey: config.linearApiKey,
    });
    const server = new McpServer({
        name: "lookupsai-linear",
        version: "0.1.0",
    }, {
        capabilities: {
            tools: {},
        },
        instructions: "Use the linear-kanban-tree tool to retrieve the current Linear project tree as both ASCII and JSON representations.",
    });
    server.registerTool("linear-kanban-tree", {
        title: "Linear Kanban Tree",
        description: "Fetches the Linear Kanban tree and returns both JSON and ASCII renderings.",
        inputSchema: toolInputSchema,
    }, async (input) => {
        const options = {
            projectLimit: input?.projects,
            includeCompletedMilestones: input?.includeCompletedMilestones,
            includeCompletedIssues: input?.includeCompletedIssues,
        };
        const nodes = await buildKanbanTree(client, options);
        const asciiTree = renderTree(nodes);
        const snapshot = nodes.length
            ? await persistSnapshot(nodes, asciiTree || "")
            : undefined;
        return {
            content: [
                {
                    type: "text",
                    text: asciiTree || "No active projects found.",
                },
            ],
            structuredContent: buildJsonPayload(nodes, snapshot),
        };
    });
    const transport = new StdioServerTransport();
    await server.connect(transport);
};
const buildJsonPayload = (nodes, snapshot) => ({
    generatedAt: new Date().toISOString(),
    nodes,
    snapshot,
});
main().catch((error) => {
    console.error("Failed to start LookUpsAI Linear MCP server");
    console.error(error);
    process.exit(1);
});
//# sourceMappingURL=server.js.map
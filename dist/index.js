#!/usr/bin/env node
import { LinearClient } from "@linear/sdk";
import { loadEnvConfig } from "./config.js";
import { buildKanbanTree } from "./linear/kanbanTree.js";
import { renderTree } from "./render/treeRenderer.js";
import { persistSnapshot } from "./persistence/snapshots.js";
const parseCliOptions = (args) => {
    const options = {};
    args.forEach((arg) => {
        if (arg.startsWith("--projects=")) {
            options.projectLimit = Number(arg.split("=")[1]) || undefined;
        }
        if (arg === "--include-completed-milestones") {
            options.includeCompletedMilestones = true;
        }
        if (arg === "--include-completed-issues") {
            options.includeCompletedIssues = true;
        }
    });
    return options;
};
const main = async () => {
    const config = loadEnvConfig();
    const cliOptions = parseCliOptions(process.argv.slice(2));
    const client = new LinearClient({
        apiKey: config.linearApiKey,
    });
    const tree = await buildKanbanTree(client, cliOptions);
    const output = renderTree(tree);
    console.log(output || "No active projects found.");
    if (tree.length) {
        const snapshot = await persistSnapshot(tree, output || "");
        console.log(`\nSnapshot saved to:\n- ${snapshot.jsonPath}\n- ${snapshot.textPath}`);
    }
};
main().catch((error) => {
    console.error("Failed to render Linear Kanban tree");
    console.error(error);
    process.exit(1);
});
//# sourceMappingURL=index.js.map
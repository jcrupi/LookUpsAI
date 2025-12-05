import { promises as fs } from "fs";
import path from "path";
const DEFAULT_DIRECTORY = "snapshots";
export const persistSnapshot = async (nodes, asciiTree, options = {}) => {
    const directory = path.resolve(process.cwd(), options.directory ?? DEFAULT_DIRECTORY);
    const timestamp = options.timestamp ?? new Date().toISOString().replace(/[:.]/g, "-");
    await fs.mkdir(directory, { recursive: true });
    const jsonPath = path.join(directory, `${timestamp}.kanban.json`);
    const textPath = path.join(directory, `${timestamp}.kanban.txt`);
    const latestJsonPath = path.join(directory, "latest.json");
    const latestTextPath = path.join(directory, "latest.txt");
    const payload = {
        generatedAt: new Date().toISOString(),
        nodes,
    };
    const jsonContent = JSON.stringify(payload, null, 2);
    await Promise.all([
        fs.writeFile(jsonPath, jsonContent, "utf-8"),
        fs.writeFile(textPath, asciiTree, "utf-8"),
        fs.writeFile(latestJsonPath, jsonContent, "utf-8"),
        fs.writeFile(latestTextPath, asciiTree, "utf-8"),
    ]);
    return { jsonPath, textPath, timestamp };
};
//# sourceMappingURL=snapshots.js.map
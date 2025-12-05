export const renderTree = (nodes) => {
    const lines = nodes.flatMap((node, index) => renderNode(node, "", index === nodes.length - 1));
    return lines.join("\n");
};
const renderNode = (node, prefix, isLast) => {
    const connector = prefix ? (isLast ? "└─ " : "├─ ") : "";
    const nextPrefix = prefix + (prefix ? (isLast ? "   " : "│  ") : "");
    const currentLine = `${prefix}${connector}${formatLabel(node)}`;
    if (!node.children?.length) {
        return [currentLine];
    }
    const childLines = node.children.flatMap((child, index) => renderNode(child, nextPrefix, index === node.children.length - 1));
    return [currentLine, ...childLines];
};
const formatLabel = (node) => {
    const meta = [];
    if (node.status) {
        meta.push(node.status);
    }
    if (typeof node.progress === "number") {
        meta.push(`${Math.round(node.progress * 100)}%`);
    }
    if (node.dueDate) {
        meta.push(`due ${formatDate(node.dueDate)}`);
    }
    if (meta.length === 0) {
        return node.label;
    }
    return `${node.label} [${meta.join(" | ")}]`;
};
const formatDate = (value) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
        return value;
    }
    return date.toISOString().split("T")[0];
};
//# sourceMappingURL=treeRenderer.js.map
const DEFAULT_PROJECT_LIMIT = 10;
const ISSUE_PAGE_SIZE = 25;
const MILESTONE_PAGE_SIZE = 25;
export const buildKanbanTree = async (client, options = {}) => {
    const context = {
        options: {
            includeCompletedIssues: options.includeCompletedIssues ?? false,
            includeCompletedMilestones: options.includeCompletedMilestones ?? false,
            projectLimit: options.projectLimit,
        },
    };
    const projectConnection = await client.projects({
        first: context.options.projectLimit ?? DEFAULT_PROJECT_LIMIT,
    });
    const projectNodes = [];
    for (const project of projectConnection.nodes) {
        if (!project || project.archivedAt) {
            continue;
        }
        const milestoneChildren = await buildMilestoneNodes(project, context);
        const backlogChildren = await buildBacklogNode(project, context);
        const children = [...milestoneChildren, ...backlogChildren].filter((node) => node.children && node.children.length > 0);
        const normalizedState = (project.state ?? "").toString().toLowerCase();
        projectNodes.push({
            id: project.id,
            label: project.name,
            type: "project",
            status: project.state ?? undefined,
            completed: normalizedState === "completed" || Boolean(project.completedAt),
            progress: project.progress ?? undefined,
            dueDate: project.targetDate ?? null,
            children,
        });
    }
    return projectNodes;
};
const buildMilestoneNodes = async (project, context) => {
    const milestoneNodes = [];
    const milestones = await collectConnectionNodes(project?.projectMilestones ? (variables) => project.projectMilestones(variables) : undefined, MILESTONE_PAGE_SIZE);
    for (const milestone of milestones) {
        const milestoneCompletedAt = getMilestoneCompletedAt(milestone);
        if (!context.options.includeCompletedMilestones && milestoneCompletedAt) {
            continue;
        }
        const milestoneIssues = await collectConnectionNodes(milestone.issues ? (variables) => milestone.issues(variables) : undefined, ISSUE_PAGE_SIZE);
        const issueNodes = await mapIssuesToNodes(milestoneIssues, context);
        const milestoneComplete = Boolean(milestoneCompletedAt) ||
            (issueNodes.length > 0 && issueNodes.every((node) => node.completed));
        milestoneNodes.push({
            id: milestone.id,
            label: milestone.name,
            type: "milestone",
            status: milestoneComplete ? "completed" : "active",
            completed: milestoneComplete,
            dueDate: milestone.targetDate ?? null,
            progress: computeProgress(issueNodes),
            children: issueNodes,
        });
    }
    return milestoneNodes;
};
const buildBacklogNode = async (project, context) => {
    const backlogFetcher = project?.issues &&
        ((variables) => project.issues({
            ...variables,
            filter: {
                projectMilestone: { null: true },
            },
        }));
    const backlogIssueModels = await collectConnectionNodes(backlogFetcher ?? undefined, ISSUE_PAGE_SIZE);
    const backlogIssues = await mapIssuesToNodes(backlogIssueModels, context);
    if (!backlogIssues.length) {
        return [];
    }
    return [
        {
            id: `${project?.id ?? "project"}-backlog`,
            label: "Unscheduled Tasks",
            type: "milestone",
            status: "backlog",
            completed: false,
            children: backlogIssues,
        },
    ];
};
const mapIssuesToNodes = async (issues, context) => {
    const nodes = await Promise.all(issues.map((issue) => mapIssueNode(issue, context)));
    return nodes.filter((node) => Boolean(node));
};
const mapIssueNode = async (issue, context) => {
    const state = issue.state ? await issue.state : undefined;
    const completed = Boolean(issue.completedAt || state?.type === "completed");
    if (completed && !context.options.includeCompletedIssues) {
        return null;
    }
    return {
        id: issue.id,
        label: `[#${issue.identifier}] ${issue.title}`,
        type: "issue",
        status: state?.name ?? state?.type ?? (completed ? "completed" : "active"),
        completed,
        dueDate: issue.dueDate ?? null,
    };
};
const computeProgress = (nodes) => {
    if (!nodes.length) {
        return undefined;
    }
    const completed = nodes.filter((node) => node.completed).length;
    return Number((completed / nodes.length).toFixed(2));
};
const collectConnectionNodes = async (fetcher, pageSize) => {
    if (!fetcher) {
        return [];
    }
    const collected = [];
    let after;
    while (true) {
        const page = await fetcher({ first: pageSize, after });
        if (!page) {
            break;
        }
        for (const node of page.nodes ?? []) {
            if (node) {
                collected.push(node);
            }
        }
        if (!page.pageInfo?.hasNextPage || !page.pageInfo.endCursor) {
            break;
        }
        after = page.pageInfo.endCursor ?? undefined;
    }
    return collected;
};
const getMilestoneCompletedAt = (milestone) => {
    return milestone.completedAt ?? undefined;
};
//# sourceMappingURL=kanbanTree.js.map
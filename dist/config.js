import "dotenv/config";
export const loadEnvConfig = () => {
    const linearApiKey = process.env.LINEAR_API_KEY;
    if (!linearApiKey) {
        throw new Error("Missing LINEAR_API_KEY. Provide it via .env or environment variables.");
    }
    return { linearApiKey };
};
//# sourceMappingURL=config.js.map
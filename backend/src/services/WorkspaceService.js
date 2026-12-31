
const fs = require("node:fs/promises");
const path = require("node:path");

class WorkspaceService {
    constructor() {
        this.dataPath = path.join(
            __dirname,
            "../../data/workspace.json"
        );

        this.data = {
            positions: {},
            edges: []
        };

        this.initialized = false;
    }

    async initialize() {
        if (this.initialized) return;

        await fs.mkdir(path.dirname(this.dataPath), {
            recursive: true
        });

        try {
            const content = await fs.readFile(
                this.dataPath,
                "utf8"
            );

            const parsed = JSON.parse(content);

            this.data = {
                positions:
                    parsed.positions &&
                    typeof parsed.positions === "object"
                        ? parsed.positions
                        : {},
                edges: Array.isArray(parsed.edges)
                    ? parsed.edges
                    : []
            };
        } catch (error) {
            if (error.code !== "ENOENT") throw error;
            await this.save();
        }

        this.initialized = true;
    }

    async save() {
        const content = JSON.stringify(
            this.data,
            null,
            4
        );

        const tempPath = `${this.dataPath}.tmp`;

        await fs.writeFile(tempPath, content, "utf8");
        await fs.rename(tempPath, this.dataPath);
    }

    async get() {
        await this.initialize();

        return this.data;
    }

    async update(data) {
        await this.initialize();

        this.data = {
            positions:
                data.positions &&
                typeof data.positions === "object"
                    ? data.positions
                    : {},
            edges: Array.isArray(data.edges)
                ? data.edges
                : []
        };

        await this.save();

        return this.data;
    }
}

module.exports = WorkspaceService;

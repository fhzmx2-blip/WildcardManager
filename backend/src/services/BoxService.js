
const fs = require("node:fs/promises");
const path = require("node:path");
const { randomUUID } = require("node:crypto");

class BoxService {
    constructor() {
        this.dataPath = path.join(
            __dirname,
            "../../data/boxes.json"
        );

        this.boxes = [];
        this.initialized = false;
    }

    async initialize() {
        if (this.initialized) {
            return;
        }

        await fs.mkdir(path.dirname(this.dataPath), {
            recursive: true
        });

        try {
            const content = await fs.readFile(
                this.dataPath,
                "utf8"
            );

            const data = JSON.parse(content);

            this.boxes = Array.isArray(data.boxes)
                ? data.boxes.map((box) => ({
                    probability: 100,
                    ...box
                }))
                : [];

        } catch (error) {
            if (error.code !== "ENOENT") {
                throw error;
            }

            this.boxes = [];
            await this.save();
        }

        this.initialized = true;
    }

    async save() {
        const content = JSON.stringify(
            { boxes: this.boxes },
            null,
            4
        );

        const tempPath = `${this.dataPath}.tmp`;

        await fs.writeFile(tempPath, content, "utf8");
        await fs.rename(tempPath, this.dataPath);
    }

    async getAll() {
        await this.initialize();
        return this.boxes;
    }

    async getById(id) {
        await this.initialize();

        const box = this.boxes.find(
            (item) => item.id === id
        );

        if (!box) {
            throw new Error("Box를 찾을 수 없습니다.");
        }

        return box;
    }

    async create(name = "새 Box") {
        await this.initialize();

        const box = {
            id: randomUUID(),
            name,
            enabled: true,
            probability: 100,
            units: [],
            blacklistTags: []
        };

        this.boxes.push(box);
        await this.save();

        return box;
    }

    async update(id, updates) {
        await this.initialize();

        const index = this.boxes.findIndex(
            (item) => item.id === id
        );

        if (index === -1) {
            throw new Error("Box를 찾을 수 없습니다.");
        }

        const currentBox = this.boxes[index];

        const allowedFields = [
            "name",
            "enabled",
            "probability",
            "units",
            "blacklistTags"
        ];

        const updatedBox = { ...currentBox };

        for (const field of allowedFields) {
            if (Object.hasOwn(updates, field)) {
                updatedBox[field] = updates[field];
            }
        }

        if (
            !Number.isInteger(updatedBox.probability) ||
            updatedBox.probability < 0 ||
            updatedBox.probability > 100
        ) {
            throw new Error("박스 확률은 0~100 사이의 정수여야 합니다.");
        }

        updatedBox.id = currentBox.id;

        this.boxes[index] = updatedBox;
        await this.save();

        return updatedBox;
    }

    async addFile(id, relativePath) {
        await this.initialize();

        const box = await this.getById(id);

        if (
            typeof relativePath !== "string" ||
            !relativePath.trim() ||
            path.extname(relativePath).toLowerCase() !== ".txt"
        ) {
            throw new Error("올바른 TXT 파일 경로가 아닙니다.");
        }

        const normalizedPath = relativePath
            .replace(/\\/g, "/");

        const unit = {
            id: randomUUID(),
            type: "file",
            fileName: path.posix.basename(normalizedPath),
            relativePath: normalizedPath,
            enabled: true,
            probability: 100,
            extraTags: ""
        };

        box.units.push(unit);

        await this.save();

        return unit;
    }

    async delete(id) {
        await this.initialize();

        const index = this.boxes.findIndex(
            (item) => item.id === id
        );

        if (index === -1) {
            throw new Error("Box를 찾을 수 없습니다.");
        }

        const [deletedBox] = this.boxes.splice(index, 1);

        await this.save();

        return deletedBox;
    }
}

module.exports = BoxService;

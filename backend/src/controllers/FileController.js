class FileController {
    constructor(fileService) {
        this.fileService = fileService;

        this.selectFolder = this.selectFolder.bind(this);
        this.listEntries = this.listEntries.bind(this);
        this.readText = this.readText.bind(this);
    }

    async selectFolder(req, res, next) {
        try {
            const result = await this.fileService.selectFolder();

            if (!result) {
                return res.json({ cancelled: true });
            }

            res.json({
                cancelled: false,
                ...result
            });
        } catch (error) {
            next(error);
        }
    }

    async listEntries(req, res, next) {
        try {
            const result = await this.fileService.listEntries(
                req.query.path || ""
            );

            res.json(result);
        } catch (error) {
            next(error);
        }
    }

    async readText(req, res, next) {
        try {
            const result = await this.fileService.readText(
                req.query.path || ""
            );

            res.json(result);
        } catch (error) {
            next(error);
        }
    }
}

module.exports = FileController;
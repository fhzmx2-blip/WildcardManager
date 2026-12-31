
class BoxController {
    constructor(boxService) {
        this.boxService = boxService;
    }

    getAll = async (req, res, next) => {
        try {
            const boxes = await this.boxService.getAll();
            res.json(boxes);
        } catch (error) {
            next(error);
        }
    };

    getById = async (req, res, next) => {
        try {
            const box = await this.boxService.getById(
                req.params.id
            );

            res.json(box);
        } catch (error) {
            next(error);
        }
    };

    create = async (req, res, next) => {
        try {
            const name = req.body.name || "새 Box";

            const box = await this.boxService.create(name);

            res.status(201).json(box);
        } catch (error) {
            next(error);
        }
    };

    update = async (req, res, next) => {
        try {
            const box = await this.boxService.update(
                req.params.id,
                req.body
            );

            res.json(box);
        } catch (error) {
            next(error);
        }
    };


    addFile = async (req, res, next) => {
        try {
            const unit = await this.boxService.addFile(
                req.params.id,
                req.body.relativePath
            );

            res.status(201).json(unit);
        } catch (error) {
            next(error);
        }
    };


    delete = async (req, res, next) => {
        try {
            const box = await this.boxService.delete(
                req.params.id
            );

            res.json({
                success: true,
                deletedId: box.id
            });
        } catch (error) {
            next(error);
        }
    };
}

module.exports = BoxController;


class WorkspaceController {
    constructor(workspaceService) {
        this.workspaceService = workspaceService;
    }

    get = async (req, res, next) => {
        try {
            const workspace = await this.workspaceService.get();
            res.json(workspace);
        } catch (error) {
            next(error);
        }
    };

    update = async (req, res, next) => {
        try {
            const workspace = await this.workspaceService.update(
                req.body
            );

            res.json(workspace);
        } catch (error) {
            next(error);
        }
    };
}

module.exports = WorkspaceController;

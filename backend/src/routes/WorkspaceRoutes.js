
const express = require("express");

function createWorkspaceRoutes(workspaceController) {
    const router = express.Router();

    router.get("/", workspaceController.get);
    router.put("/", workspaceController.update);

    return router;
}

module.exports = createWorkspaceRoutes;

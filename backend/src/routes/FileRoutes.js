const express = require("express");

function createFileRoutes(fileController) {
    const router = express.Router();

    router.post("/select-folder", fileController.selectFolder);
    router.get("/entries", fileController.listEntries);
    router.get("/content", fileController.readText);

    return router;
}

module.exports = createFileRoutes;
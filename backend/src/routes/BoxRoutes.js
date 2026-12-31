
const express = require("express");

function createBoxRoutes(boxController) {
    const router = express.Router();

    router.get("/", boxController.getAll);
    router.get("/:id", boxController.getById);
    router.post("/", boxController.create);
    router.patch("/:id", boxController.update);
    router.post("/:id/files", boxController.addFile);
    router.delete("/:id", boxController.delete);

    return router;
}

module.exports = createBoxRoutes;

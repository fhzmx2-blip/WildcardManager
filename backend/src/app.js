
const express = require("express");
const cors = require("cors");

const FileService = require("./services/FileService");
const FileController = require("./controllers/FileController");
const createFileRoutes = require("./routes/FileRoutes");

const BoxService = require("./services/BoxService");
const BoxController = require("./controllers/BoxController");
const createBoxRoutes = require("./routes/BoxRoutes");

const WorkspaceService = require("./services/WorkspaceService");
const WorkspaceController = require("./controllers/WorkspaceController");
const createWorkspaceRoutes = require("./routes/WorkspaceRoutes");

const app = express();

app.use(cors({
    origin: "http://localhost:5173"
}));

app.use(express.json());

const fileService = new FileService();
const fileController = new FileController(fileService);

const boxService = new BoxService();
const boxController = new BoxController(boxService);

const workspaceService = new WorkspaceService();
const workspaceController = new WorkspaceController(workspaceService);

app.use("/api/files", createFileRoutes(fileController));
app.use("/api/boxes", createBoxRoutes(boxController));
app.use("/api/workspace", createWorkspaceRoutes(workspaceController));

app.use((error, req, res, next) => {
    console.error(error);

    res.status(500).json({
        error: error.message || "서버 내부 오류가 발생했습니다."
    });
});

module.exports = app;

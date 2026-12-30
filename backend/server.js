const express = require("express");
const cors = require("cors");

const app = express();
const PORT = 3000;

app.use(cors({
    origin: "http://localhost:5173"
}));

app.use(express.json());

app.get("/", (req, res) => {
    res.send("WildcardManager3.0 Backend is running.");
});

app.listen(PORT, () => {
    console.log(`Backend server is running at http://localhost:${PORT}`);
});
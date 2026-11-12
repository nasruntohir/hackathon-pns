const express = require("express");
const cors = require("cors");
const db = require("./config/database");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
    res.json({
        success: true,
        message: "Welcome to OrderFit API"
    });
});

app.get("/api/test-db", async (req, res) => {
    try {
        await db.query("SELECT 1");

        res.json({
            success: true,
            message: "MySQL OrderFit berhasil terhubung!"
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Koneksi database gagal",
            error: error.message
        });
    }
});

module.exports = app;

require('dotenv').config(); // Load .env

const fileUpload = require("express-fileupload");
const express = require("express");
const path = require("path");
const {extractCardDetailsFromBuffer} = require("./ocr");
const userRouter = require("./routes/userRouter")

const {pool} = require("./connection");
var cookieParser = require('cookie-parser');
const app = express();
app.use(express.static("public"));
app.use(express.urlencoded({extended: true}));
app.use(express.json());
app.use(cookieParser());

// Keep files in memory (no temp files). You can tune limits here.
app.use(fileUpload({
    useTempFiles: false,
    parseNested: true,
    limits: {fileSize: 5 * 1024 * 1024} // 5 MB, adjust as needed
}));

app.use('/users', userRouter);

app.set("view engine", "ejs");





const PORT = process.env.PORT || 5001;
async function startServer() {
    try {
        // Ensure both database pools are initialized before starting the server
        const connection1 = await pool.getConnection();
        connection1.release();
        console.log('Database Connected Successfully!');
        app.listen(PORT, () => {
            console.log(`Server is running on port ${PORT}`);
        });
    } catch (err) {
        console.error('Failed to start server:', err);
        process.exit(1);
    }
}

startServer();
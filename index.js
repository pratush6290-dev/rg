const express = require('express');
const axios = require('axios');
const fs = require('fs-extra');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'courses.json');
const SOURCE_API = 'https://rgmaxx-api.vercel.app/api';

// 1. Data ko Local Save karne ka function
const syncData = async () => {
    try {
        console.log("Fetching latest data from source...");
        const response = await axios.get(SOURCE_API);
        
        // Data ko file me save karna (Persistence)
        await fs.writeJson(DATA_FILE, response.data);
        console.log("Data successfully synced and saved to courses.json");
        return response.data;
    } catch (error) {
        console.error("Sync Failed:", error.message);
        return null;
    }
};

// 2. Route: Sabhi courses dekhne ke liye
app.get('/api/courses', async (req, res) => {
    try {
        // Pehle local file check karein (Agar original band ho jaye to ye kaam aayega)
        if (await fs.pathExists(DATA_FILE)) {
            const localData = await fs.readJson(DATA_FILE);
            return res.json({
                status: "success",
                source: "Local Backup (Safe Mode)",
                data: localData
            });
        } else {
            // Agar file nahi hai, to pehli baar fetch karein
            const freshData = await syncData();
            if (freshData) return res.json({ status: "success", source: "Fresh Sync", data: freshData });
            throw new Error("No data available");
        }
    } catch (error) {
        res.status(500).json({ error: "Data fetch nahi ho saka. Original API shayad band hai." });
    }
});

// 3. Route: Manual Sync karne ke liye (Taki aap data update kar sakein)
app.get('/api/sync-now', async (req, res) => {
    const result = await syncData();
    if (result) {
        res.json({ message: "Data Transfer Successful!", total_courses: result.length || "Check data object" });
    } else {
        res.status(500).json({ message: "Transfer Failed. Check Source API." });
    }
});

// Default Home route
app.get('/', (req, res) => {
    res.send("<h1>Course API Mirror is Running</h1><p>Use <b>/api/courses</b> to get data.</p>");
});

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
    // Server start hote hi ek baar sync ki koshish karein
    syncData();
});

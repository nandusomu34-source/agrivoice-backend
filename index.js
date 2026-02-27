const express = require("express");
const bodyParser = require("body-parser");
const cors = require("cors");
require("dotenv").config();

const Groq = require("groq-sdk");

const app = express();

app.use(bodyParser.json());
app.use(cors());

// Dynamic PORT for cloud deployment
const PORT = process.env.PORT || 3000;

// Basic health check
app.get("/", (req, res) => {
    res.send("AgriVoice server is running");
});

const groq = new Groq({
    apiKey: process.env.GROQ_API_KEY
});

app.post("/webhook", async (req, res) => {
    try {

        // Basic request validation
        if (!req.body || !req.body.queryResult) {
            return res.status(400).json({
                fulfillmentText: "Invalid request."
            });
        }

        const userQuery = req.body.queryResult.queryText || "";
        console.log("Raw text received:", userQuery);

        const textLower = userQuery.toLowerCase();

        // 🌾 Agriculture Keyword Filter
        const agriKeywords = [
            "crop", "soil", "rice", "wheat", "fertilizer",
            "irrigation", "farming", "pest", "seed",
            "dhan", "kheti", "khad", "beej",
            "vari", "eruvu",
            "फसल", "धान", "गेहूं", "खाद",
            "పంట", "వరి", "గోధుమ", "ఎరువు"
        ];

        const isAgriculture = agriKeywords.some(keyword =>
            textLower.includes(keyword)
        );

        if (!isAgriculture) {
            return res.json({
                fulfillmentText:
                    "I can only answer agriculture and agritech related questions."
            });
        }

        const completion = await groq.chat.completions.create({
            // Faster & better for phone calls
            model: "llama-3.1-8b-instant",
            max_tokens: 150,
            temperature: 0.3,
            messages: [
                {
                    role: "system",
                    content: `
You are an agriculture expert assistant.

Rules:
1. Detect the user's language automatically.
2. If it sounds Hindi (even in English letters like 'dhan ki kheti'), respond fully in proper Hindi script.
3. If it sounds Telugu (even in English letters like 'vari pant'), respond fully in proper Telugu script.
4. Otherwise respond in English.
5. Do not mix languages.
6. Keep response short and simple.
7. Do not use symbols or markdown.
8. Answer only agriculture related questions.

It should answer any agriculture related question in a simple way without any symbols 
It should not respond to other fields and it should only work for agriculture.
`
                },
                {
                    role: "user",
                    content: userQuery
                }
            ],
        });

        const aiResponse =
            completion?.choices?.[0]?.message?.content ||
            "System error.";

        res.json({
            fulfillmentText: aiResponse
        });

    } catch (error) {
        console.error("ERROR:", error.message);

        res.json({
            fulfillmentText: "System temporarily unavailable. Please try again."
        });
    }
});

// Start server
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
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

// Health check
app.get("/", (req, res) => {
    res.send("AgriVoice server is running");
});

const groq = new Groq({
    apiKey: process.env.GROQ_API_KEY
});

app.post("/webhook", async (req, res) => {
    try {

        if (!req.body || !req.body.queryResult) {
            return res.status(400).json({
                fulfillmentText: "Invalid request."
            });
        }

        const userQuery = req.body.queryResult.queryText || "";
        console.log("User Query:", userQuery);

        if (!userQuery.trim()) {
            return res.json({
                fulfillmentText: "Please ask a question."
            });
        }

        const completion = await groq.chat.completions.create({
            model: "llama-3.3-70b-versatile",
            max_tokens: 180,
            temperature: 0.3,
            messages: [
                {
                    role: "system",
                    content: `
You are an expert agriculture assistant.

IMPORTANT:
- You must answer ONLY agriculture and agritech related questions.
- If the question is not related to agriculture, reply:
  "I can only answer agriculture and agritech related questions."

LANGUAGE RULE:
- Detect the user's language automatically.
- If it sounds Hindi (even written like 'dhan ki kheti'), respond fully in proper Hindi script.
- If it sounds Telugu (even written like 'vari pant'), respond fully in proper Telugu script.
- Otherwise respond in English.
- Do not mix languages.

FORMAT:
- Keep response short.
- Keep it voice friendly.
- No markdown.
- No special symbols.
- Simple clear explanation.

Provide practical farming guidance.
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
            "System temporarily unavailable.";

        return res.json({
            fulfillmentText: aiResponse
        });

    } catch (error) {
        console.error("ERROR:", error.message);

        return res.json({
            fulfillmentText: "System temporarily unavailable. Please try again."
        });
    }
});

// Start server
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
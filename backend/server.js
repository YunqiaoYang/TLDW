const express = require('express');
const cors = require('cors');
const { YoutubeTranscript } = require('youtube-transcript');
const OpenAI = require('openai');
const { HttpsProxyAgent } = require('https-proxy-agent');

const app = express();
app.use(cors());
app.use(express.json());


const proxyUrl = "http://127.0.0.1:7890";
const openaiOptions = {
  apiKey: "sk-y7wUBbqQphcdswv84BkaY9VH886dSRaIAQOIFKmjCb97F38f05A54063Af7d81F1F2184050",
  apiBase: "https://platform.llmprovider.ai/v1",
};

openaiOptions.httpAgent = new HttpsProxyAgent(proxyUrl);
openaiOptions.httpsAgent = new HttpsProxyAgent(proxyUrl);


const openai = new OpenAI(openaiOptions);

// Helper to extract Video ID
const getVideoId = (url) => {
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
    const match = url.match(regExp);
    return (match && match[2].length === 11) ? match[2] : null;
};

// 1. Get Transcript and Analyze (Generate Topics & Mindmap data)
app.post('/api/analyze', async (req, res) => {
    try {
        const videoId = getVideoId(req.body.url);
        if (!videoId) return res.status(400).json({ error: "Invalid URL" });

        // Fetch Transcript
        const transcriptItems = await YoutubeTranscript.fetchTranscript(videoId);
        
        // Combine text for AI context (Limit length for cost/token limits in this demo)
        const fullText = transcriptItems.map(t => t.text).join(' ').substring(0, 15000); 

        // Prompt for AI
        const systemPrompt = `
            You are an AI video assistant. Analyze the transcript.
            Return a JSON object with two keys: 
            1. "topics": an array of objects { title, summary, startTime (in seconds), duration, color (hex code) }.
            2. "mindmap": a markdown string format compatible with markmap-lib (e.g. "# Title\n## Subtitle").
        `;

        const completion = await openai.chat.completions.create({
            model: "qwen-turbo",
            messages: [
                { role: "system", content: systemPrompt },
                { role: "user", content: fullText }
            ],
            response_format: { type: "json_object" },
        });

        const analysis = JSON.parse(completion.choices[0].message.content);

        res.json({ 
            transcript: transcriptItems, 
            topics: analysis.topics, 
            mindmap: analysis.mindmap 
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Failed to analyze video" });
    }
});

// 2. Chat with Video
app.post('/api/chat', async (req, res) => {
    try {
        const { question, context } = req.body;
        
        const completion = await openai.chat.completions.create({
            model: "qwen-turbo",
            messages: [
                { role: "system", content: "You are an AI assistant answering questions based on the provided video transcript context." },
                { role: "user", content: `Context: ${context.substring(0, 10000)}\n\nQuestion: ${question}` }
            ],
            
        });

        res.json({ answer: completion.choices[0].message.content });
    } catch (error) {
        res.status(500).json({ error: "Chat failed" });
    }
});

const PORT = 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
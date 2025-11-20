const express = require('express');
const cors = require('cors');
const { YoutubeTranscript } = require('youtube-transcript');
const OpenAI = require('openai');
const { HttpsProxyAgent } = require('https-proxy-agent');
const axios = require('axios');
const send = require('send');

const app = express();
app.use(cors());
app.use(express.json());



async function sendToProxy(messages) {
    const response = await axios.post('http://localhost:8001/message', {
        messages: messages
    });
    return response.data.content;
}

async function getTranscript(url) {
    const response = await axios.post('http://localhost:8001/transcript', {
        url: url
    });
    return response.data.transcript;
}

// Helper to extract Video ID
const getVideoId = (url) => {
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
    const match = url.match(regExp);
    return (match && match[2].length === 11) ? match[2] : null;
};

// 1. Get Transcript and Analyze (Generate Topics & Mindmap data)
app.post('/api/analyze', async (req, res) => {
    try {
        console.log('Starting analysis process...');
        const videoUrl = req.body.url || "https://www.youtube.com/watch?v=EsaUQNx59vA";

        console.log('Received videoUrl:', videoUrl);

        const transcriptItems = await getTranscript(videoUrl);
        const fullText = transcriptItems;
        
        const systemPrompt = `
            You are an AI video assistant. Analyze the transcript.
            Return a JSON object with two keys: 
            1. "topics": an array of objects { title, summary, startTime (in seconds), duration, color (hex code) }.
            2. "mindmap": a markdown string format compatible with markmap-lib (e.g. "# Title\n## Subtitle").
        `;
        const completion = await sendToProxy({"messages": [{ "role": "system", "content": systemPrompt }, { "role": "user", "content": fullText }]});
        
        const analysis = JSON.parse(completion);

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
        
        const completion = await sendToProxy({"messages": [
                { "role": "system", "content": "You are an AI assistant answering questions based on the provided video transcript context. Output in json format." },
                { "role": "user", "content": `Context: ${context.substring(0, 10000)}\n\nQuestion: ${question}` }
            ]
    });
        res.json({ answer: completion });
    } catch (error) {
        res.status(500).json({ error: "Chat failed" });
    }
});

const PORT = 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
const express = require('express');
const cors = require('cors');
const OpenAI = require('openai');
const { HttpsProxyAgent } = require('https-proxy-agent');
const axios = require('axios');
const send = require('send');
const fs = require('fs');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());

const HISTORY_FILE = path.join(__dirname, 'history.json');

// Helper to read history
function readHistory() {
    if (!fs.existsSync(HISTORY_FILE)) {
        return [];
    }
    try {
        const data = fs.readFileSync(HISTORY_FILE, 'utf8');
        return JSON.parse(data);
    } catch (err) {
        console.error("Error reading history file:", err);
        return [];
    }
}

// Helper to write history
function saveHistory(history) {
    try {
        fs.writeFileSync(HISTORY_FILE, JSON.stringify(history, null, 2));
    } catch (err) {
        console.error("Error writing history file:", err);
    }
}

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
        
        
        const systemPrompt = `
            You are an AI video assistant. Analyze the transcript.
            Return a JSON object with two keys: 
            1. "topics": an array of objects { title, summary, startTime (in seconds), duration, color (hex code) }.
            2. "mindmap": a markdown string format compatible with markmap-lib (e.g. "# Title\n## Subtitle"). Try to generate a tree structure.
        `;
        const completion = await sendToProxy({"messages": [{ "role": "system", "content": systemPrompt }, { "role": "user", "content": transcriptItems.snippets }], "json_object": true });
        
        const analysis = JSON.parse(completion);

        const result = { 
            transcript: transcriptItems, 
            topics: analysis.topics, 
            mindmap: analysis.mindmap 
        };

        // Save to history
        const history = readHistory();
        const newRecord = {
            id: Date.now().toString(),
            date: new Date().toISOString(),
            videoId: getVideoId(videoUrl),
            videoUrl: videoUrl,
            title: analysis.topics[0]?.title || "Untitled Analysis", // Use first topic as title or fallback
            ...result
        };
        history.unshift(newRecord); // Add to beginning
        saveHistory(history);

        res.json({ ...result, id: newRecord.id });

    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Failed to analyze video" });
    }
});

// 2. Chat with Video
app.post('/api/chat', async (req, res) => {
    try {
        const { question, context, historyId } = req.body || {};
        if (!question) return res.status(400).json({ error: 'Missing question' });

        console.log('Chat question received:', question);
        console.log('History ID received:', historyId);
        const contextStr = typeof context === 'string' ? context : (Array.isArray(context) ? context.map(c => c.text || String(c)).join(' ') : String(context || ''));
        console.log('Context length:', contextStr.length);

        const completion = await sendToProxy({ "messages": [
                { "role": "system", "content": "You are an AI assistant answering questions based on the provided video transcript context. Output in natural language with a positive attitude." },
                { "role": "user", "content": `Context: ${contextStr.substring(0, 10000)}\n\nQuestion: ${question}` }
            ],
            "json_object": false
        });

        if (historyId) {
            const history = readHistory();
            const item = history.find(h => String(h.id) === String(historyId));
            if (item) {
                console.log('Found history item, saving chat...');
                if (!item.chatHistory) item.chatHistory = [];
                item.chatHistory.push({ role: 'user', text: question });
                item.chatHistory.push({ role: 'bot', text: completion });
                saveHistory(history);
            } else {
                console.log('History item not found for ID:', historyId);
            }
        } else {
            console.log('No historyId provided, chat not saved.');
        }

        res.json({ 'answer': completion});
    } catch (error) {
        console.error('Chat error:', error);
        res.status(500).json({ error: "Chat failed" });
    }
});

// 3. Get History List
app.get('/api/history', (req, res) => {
    const history = readHistory();
    // Return only metadata
    const list = history.map(item => ({
        id: item.id,
        date: item.date,
        videoId: item.videoId,
        videoUrl: item.videoUrl,
        title: item.title,
        summary: item.topics[0]?.summary || ""
    }));
    res.json(list);
});

// 4. Get Specific History Item
app.get('/api/history/:id', (req, res) => {
    const history = readHistory();
    const item = history.find(h => h.id === req.params.id);
    if (item) {
        res.json(item);
    } else {
        res.status(404).json({ error: "History item not found" });
    }
});

// 5. Delete Specific History Item
app.delete('/api/history/:id', (req, res) => {
    const history = readHistory();
    const newHistory = history.filter(h => h.id !== req.params.id);
    if (history.length !== newHistory.length) {
        saveHistory(newHistory);
        res.json({ success: true });
    } else {
        res.status(404).json({ error: "History item not found" });
    }
});

// 6. Delete All History
app.delete('/api/history', (req, res) => {
    saveHistory([]);
    res.json({ success: true });
});

const PORT = 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
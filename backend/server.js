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


// const proxyUrl = "http://127.0.0.1:7890";
// const openaiOptions = {
//   apiKey: "sk-y7wUBbqQphcdswv84BkaY9VH886dSRaIAQOIFKmjCb97F38f05A54063Af7d81F1F2184050",
//   apiBase: "https://platform.llmprovider.ai/v1",
// };

// openaiOptions.httpAgent = new HttpsProxyAgent(proxyUrl);
// openaiOptions.httpsAgent = new HttpsProxyAgent(proxyUrl);


// const openai = new OpenAI(openaiOptions);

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
        // const videoId = getVideoId(req.body.url);
        // const transcriptItems = await YoutubeTranscript.fetchTranscript(videoId);
        // console.log('Fetched transcript items length:', transcriptItems?.length, 'for videoId:', videoId);
        // console.log('First few items:', transcriptItems?.slice(0, 3));

        // if (!Array.isArray(transcriptItems) || transcriptItems.length === 0) {
        // return res.status(400).json({ error: "No transcript available for this video" });
        // }

        // // Combine text for AI context
        // const fullText = transcriptItems
        // .map(t => t.text || '')
        // .join(' ')
        // .trim()
        // .substring(0, 15000);

        // if (!fullText) {
        // return res.status(400).json({ error: "Transcript text is empty" });
        // }

        // console.log('fullText length:', fullText.length);
        
        // console.log(fullText)
        const videoUrl = "https://www.youtube.com/watch?v=EsaUQNx59vA";

        console.log('Received videoUrl:', videoUrl);

        const transcriptItems = await getTranscript(videoUrl);
        const fullText = transcriptItems;
        

        const completion = await sendToProxy({"messages": [{ "role": "system", "content": "test" }, { "role": "user", "content": fullText }]});
        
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
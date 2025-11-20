<script setup lang="ts">
import { ref, provide } from 'vue';
import axios from 'axios';
import VideoPlayer from './components/VideoPlayer.vue';
import ChatSidebar from './components/ChatSidebar.vue';
import MindMap from './components/MindMap.vue';

// Interfaces for type safety
interface Topic {
  title: string;
  summary: string;
  startTime: number;
  duration: number;
  color: string;
}

interface TranscriptItem {
  text: string;
  offset: number;
  duration: number;
}

interface AnalysisData {
  transcript: TranscriptItem[];
  topics: Topic[];
  mindmap: string;
}

const videoUrl = ref('');
const isLoading = ref(false);
const analysisData = ref<AnalysisData | null>(null);
const videoId = ref('');
const playerRef = ref<any>(null); 

const analyzeVideo = async () => {
  if (!videoUrl.value) return;
  isLoading.value = true;
  
  try {
    // Extract ID
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
    const match = videoUrl.value.match(regExp);
    videoId.value = (match && match[2].length === 11) ? match[2] : '';

    // Call Backend (Ensure your backend is running on port 3000)
    const res = await axios.post('http://localhost:3000/api/analyze', { url: videoUrl.value });
    analysisData.value = res.data;
  } catch (e) {
    alert('Error analyzing video. Make sure Backend is running!');
    console.error(e);
  } finally {
    isLoading.value = false;
  }
};

const seekTo = (seconds: number) => {
  if(playerRef.value) playerRef.value.seekTo(seconds);
};

provide('seekTo', seekTo);
</script>

<template>
  <div class="app-container">
    <!-- Header -->
    <header>
      <div class="logo">📺 VideoAI</div>
      <input v-model="videoUrl" placeholder="Paste YouTube URL here (e.g. https://www.youtube.com/watch?v=...)" />
      <button @click="analyzeVideo" :disabled="isLoading">
        {{ isLoading ? 'Analyzing...' : 'Analyze Video' }}
      </button>
    </header>

    <main v-if="analysisData" class="main-content">
      <!-- Left Panel -->
      <div class="left-panel">
        <VideoPlayer 
          ref="playerRef"
          :videoId="videoId" 
          :topics="analysisData.topics"
        />
        
        <!-- Highlights -->
        <div class="topics-list">
          <h3>📌 Key Highlights</h3>
          <div 
            v-for="(topic, index) in analysisData.topics" 
            :key="index" 
            class="topic-card"
            @click="seekTo(topic.startTime)"
            :style="{ borderLeft: `4px solid ${topic.color || '#ccc'}` }"
          >
            <div class="time-badge">{{ new Date(topic.startTime * 1000).toISOString().substr(14, 5) }}</div>
            <div class="info">
              <h4>{{ topic.title }}</h4>
              <p>{{ topic.summary }}</p>
            </div>
          </div>
        </div>

        <!-- Mind Map -->
        <div class="mindmap-container">
          <h3>🧠 Mind Map</h3>
          <MindMap :markdown="analysisData.mindmap" />
        </div>
      </div>

      <!-- Right Panel -->
      <div class="right-panel">
        <ChatSidebar :transcript="analysisData.transcript" />
      </div>
    </main>
    
    <div v-else class="placeholder">
      <div class="placeholder-content">
        <h2>Ready to learn?</h2>
        <p>Paste a YouTube URL above to extract insights, mind maps, and chat with the video.</p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.app-container { font-family: 'Inter', sans-serif; height: 100vh; display: flex; flex-direction: column; background: #f0f2f5; }
header { padding: 1rem 2rem; background: white; border-bottom: 1px solid #e4e4e4; display: flex; gap: 15px; align-items: center; height: 70px; }
.logo { font-weight: 700; font-size: 1.2rem; margin-right: 10px; }
header input { flex: 1; padding: 10px; border: 1px solid #ddd; border-radius: 8px; outline: none; transition: border 0.2s; }
header input:focus { border-color: #333; }
header button { padding: 10px 20px; background: #222; color: white; border: none; border-radius: 8px; font-weight: 600; cursor: pointer; }
header button:hover { background: #444; }

.main-content { display: grid; grid-template-columns: 65% 35%; gap: 20px; padding: 20px; height: calc(100vh - 70px); overflow: hidden; box-sizing: border-box; }
.left-panel { overflow-y: auto; padding-right: 10px; display: flex; flex-direction: column; gap: 20px; }

.topics-list { display: flex; flex-direction: column; gap: 12px; }
.topic-card { background: white; padding: 15px; border-radius: 12px; cursor: pointer; display: flex; gap: 15px; transition: all 0.2s; box-shadow: 0 2px 4px rgba(0,0,0,0.05); border: 1px solid transparent; }
.topic-card:hover { transform: translateY(-2px); box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
.time-badge { background: #f4f4f4; padding: 4px 8px; border-radius: 6px; font-size: 0.85rem; font-weight: 600; height: fit-content; white-space: nowrap; }
.info h4 { margin: 0 0 5px 0; font-size: 1rem; color: #333; }
.info p { margin: 0; font-size: 0.9rem; color: #666; line-height: 1.4; }

.right-panel { background: white; border-radius: 16px; box-shadow: 0 4px 20px rgba(0,0,0,0.08); overflow: hidden; display: flex; flex-direction: column; height: 100%; }

.mindmap-container { background: white; padding: 20px; border-radius: 12px; height: 400px; box-shadow: 0 2px 4px rgba(0,0,0,0.05); }

.placeholder { display: flex; justify-content: center; align-items: center; height: 100%; color: #888; text-align: center; }
.placeholder-content h2 { color: #333; margin-bottom: 10px; }
</style>
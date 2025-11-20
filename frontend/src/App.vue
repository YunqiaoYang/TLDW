<script setup lang="ts">
import { ref, provide } from 'vue';
import axios from 'axios';
import VideoPlayer from './components/VideoPlayer.vue';
import ChatSidebar from './components/ChatSidebar.vue';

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
const currentTime = ref(0);

const analyzeVideo = async () => {
  if (!videoUrl.value) return;
  isLoading.value = true;
  
  try {
    // Extract ID
    // Support various YouTube URL formats
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/;
    const match = videoUrl.value.match(regExp);
    // Relaxed check: ID is usually 11 chars, but allow if it's at least 11
    videoId.value = (match && match[2].length >= 11) ? match[2] : '';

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

const onTimeUpdate = (time: number) => {
  currentTime.value = time;
};

provide('seekTo', seekTo);
</script>

<template>
  <div class="app-container">
    
    <!-- Content Page -->
    <main v-if="analysisData" class="main-content">
      <header class="content-header">
        <div class="logo" @click="analysisData = null">📺 VideoAI</div>
        <button class="new-search-btn" @click="analysisData = null">Analyze Another Video</button>
      </header>

      <div class="content-grid">
        <!-- Left Panel -->
        <div class="left-panel">
          <VideoPlayer 
            ref="playerRef"
            :videoId="videoId" 
            :topics="analysisData.topics"
            @timeUpdate="onTimeUpdate"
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
        </div>

        <!-- Right Panel -->
        <div class="right-panel">
          <ChatSidebar 
            :transcript="analysisData.transcript" 
            :mindmap="analysisData.mindmap"
            :currentTime="currentTime"
          />
        </div>
      </div>
    </main>
    
    <!-- Homepage -->
    <div v-else class="homepage">
      <div class="hero-content">
        <div class="logo-large">📺 VideoAI</div>
        <h2>Turn YouTube Videos into Insights</h2>
        <p>Paste a URL to get summaries, mind maps, and an AI chat assistant.</p>
        
        <div class="search-box">
          <input 
            v-model="videoUrl" 
            placeholder="Paste YouTube URL here (e.g. https://www.youtube.com/watch?v=...)" 
            @keyup.enter="analyzeVideo"
          />
          <button @click="analyzeVideo" :disabled="isLoading">
            {{ isLoading ? 'Analyzing...' : 'Analyze Video' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.app-container { font-family: 'Inter', sans-serif; height: 100vh; display: flex; flex-direction: column; background: #f0f2f5; }

/* Content Page Styles */
.main-content { display: flex; flex-direction: column; height: 100vh; }
.content-header { padding: 0 2rem; background: white; border-bottom: 1px solid #e4e4e4; display: flex; justify-content: space-between; align-items: center; height: 60px; flex-shrink: 0; }
.logo { font-weight: 700; font-size: 1.2rem; cursor: pointer; }
.new-search-btn { padding: 8px 16px; background: transparent; border: 1px solid #ddd; border-radius: 6px; cursor: pointer; font-size: 0.9rem; color: #666; }
.new-search-btn:hover { background: #f5f5f5; color: #333; }

.content-grid { display: grid; grid-template-columns: 60% 40%; gap: 20px; padding: 20px; flex: 1; overflow: hidden; box-sizing: border-box; }
.left-panel { overflow-y: auto; padding-right: 10px; display: flex; flex-direction: column; gap: 20px; }

.topics-list { display: flex; flex-direction: column; gap: 12px; }
.topic-card { background: white; padding: 15px; border-radius: 12px; cursor: pointer; display: flex; gap: 15px; transition: all 0.2s; box-shadow: 0 2px 4px rgba(0,0,0,0.05); border: 1px solid transparent; }
.topic-card:hover { transform: translateY(-2px); box-shadow: 0 4px 12px rgba(0,0,0,0.1); }
.time-badge { background: #f4f4f4; padding: 4px 8px; border-radius: 6px; font-size: 0.85rem; font-weight: 600; height: fit-content; white-space: nowrap; }
.info h4 { margin: 0 0 5px 0; font-size: 1rem; color: #333; }
.info p { margin: 0; font-size: 0.9rem; color: #666; line-height: 1.4; }

.right-panel { background: white; border-radius: 16px; box-shadow: 0 4px 20px rgba(0,0,0,0.08); overflow: hidden; display: flex; flex-direction: column; height: 100%; }

/* Homepage Styles */
.homepage { display: flex; justify-content: center; align-items: center; height: 100%; background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%); }
.hero-content { text-align: center; background: white; padding: 40px 60px; border-radius: 24px; box-shadow: 0 10px 40px rgba(0,0,0,0.1); max-width: 600px; width: 90%; }
.logo-large { font-size: 2.5rem; font-weight: 800; margin-bottom: 10px; color: #222; }
.hero-content h2 { margin: 0 0 10px 0; color: #333; font-size: 1.5rem; }
.hero-content p { color: #666; margin-bottom: 30px; font-size: 1.1rem; }

.search-box { display: flex; gap: 10px; flex-direction: column; }
.search-box input { padding: 15px; border: 2px solid #eee; border-radius: 12px; font-size: 1rem; outline: none; transition: border 0.2s; }
.search-box input:focus { border-color: #333; }
.search-box button { padding: 15px; background: #222; color: white; border: none; border-radius: 12px; font-weight: 600; font-size: 1rem; cursor: pointer; transition: background 0.2s; }
.search-box button:hover { background: #444; }
.search-box button:disabled { background: #ccc; cursor: not-allowed; }
</style>
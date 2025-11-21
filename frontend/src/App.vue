<script setup lang="ts">
import { ref, provide } from 'vue';
import axios from 'axios';
import VideoPlayer from './components/VideoPlayer.vue';
import ChatSidebar from './components/ChatSidebar.vue';
import HistoryPage from './components/HistoryPage.vue';
import bgImage from './assets/background.jpg';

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
  chatHistory?: { role: string, text: string }[];
  id?: string;
}

const videoUrl = ref('');
const isLoading = ref(false);
const analysisData = ref<AnalysisData | null>(null);
const videoId = ref('');
const playerRef = ref<any>(null); 
const currentTime = ref(0);
const currentView = ref<'home' | 'analysis' | 'history'>('home');
const currentAnalysisId = ref('');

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
    currentAnalysisId.value = res.data.id || '';
    currentView.value = 'analysis';
  } catch (e) {
    alert('Error analyzing video. Make sure Backend is running!');
    console.error(e);
  } finally {
    isLoading.value = false;
  }
};

const loadHistoryItem = async (id: string) => {
  isLoading.value = true;
  try {
    const res = await axios.get(`http://localhost:3000/api/history/${id}`);
    analysisData.value = res.data;
    videoId.value = res.data.videoId;
    videoUrl.value = res.data.videoUrl;
    currentAnalysisId.value = id;
    currentView.value = 'analysis';
  } catch (e) {
    console.error("Failed to load history item", e);
    alert("Failed to load history item");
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

const updateChatHistory = (newHistory: { role: string, text: string }[]) => {
  if (analysisData.value) {
    analysisData.value.chatHistory = newHistory;
  }
};

provide('seekTo', seekTo);
</script>

<template>
  <div class="app-container" :style="{ backgroundImage: `url(${bgImage})` }">
    <div class="background-overlay"></div>
    
    <!-- Decorative Stars -->
    <div class="star-shape star-1"></div>
    <div class="star-shape star-2"></div>
    <div class="star-shape star-3"></div>

    <!-- Content Page -->
    <main v-if="currentView === 'analysis' && analysisData" class="main-content">
      <header class="content-header">
        <div class="logo" @click="currentView = 'home'">
          <svg class="header-book-svg" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 6.042A8.967 8.967 0 0 0 6 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 0 1 6 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 0 1 6-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0 0 18 18a8.967 8.967 0 0 0-6 2.292m0-14.25v14.25" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
          Stellearn
        </div>
        <button class="new-search-btn" @click="currentView = 'home'">Analyze Another Video</button>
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
            :chatHistory="analysisData.chatHistory"
            :analysisId="currentAnalysisId"
            @update-chat="updateChatHistory"
          />
        </div>
      </div>
    </main>

    <!-- History Page -->
    <HistoryPage 
      v-else-if="currentView === 'history'" 
      @loadAnalysis="loadHistoryItem"
      @back="currentView = 'home'"
    />
    
    <!-- Homepage -->
    <div v-else class="homepage stellearn-home">
      <div class="content-wrapper">
        <div class="brand-container">
          <div class="logo-icon-wrapper">
            <svg class="book-svg" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 6.042A8.967 8.967 0 0 0 6 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 0 1 6 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 0 1 6-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0 0 18 18a8.967 8.967 0 0 0-6 2.292m0-14.25v14.25" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
            <div class="star-svg">⭐</div>
          </div>
          <h1 class="app-title">Stellearn</h1>
          <p class="slogan">Light up your learning path.</p>
        </div>
        
        <div class="action-card">
          <div class="card-section">
            <h3>Paste video link</h3>
            <div class="input-wrapper">
              <input 
                v-model="videoUrl" 
                placeholder="Paste video link..." 
                @keyup.enter="analyzeVideo"
              />
              <button class="enter-btn" @click="analyzeVideo" :disabled="isLoading">
                 {{ isLoading ? '...' : '➔' }}
              </button>
            </div>
          </div>
          <div class="divider"></div>
          <div class="card-section">
            <h3>Upload local file</h3>
            <button class="upload-btn">Upload local file</button>
          </div>
        </div>
      </div>

      <nav class="bottom-nav">
        <a href="#" class="nav-item active" @click.prevent="currentView = 'home'">Home</a>
        <a href="#" class="nav-item">Analysis</a>
        <a href="#" class="nav-item" @click.prevent="currentView = 'history'">Analysis History</a>
        <a href="#" class="nav-item">Language</a>
        <a href="#" class="nav-item">Settings</a>
      </nav>
    </div>
  </div>
</template>

<style scoped>
.app-container { 
  font-family: 'Inter', sans-serif; 
  height: 100vh; 
  display: flex; 
  flex-direction: column; 
  background-color: #090A0F; /* Fallback */
  background-size: cover;
  background-position: center;
  background-repeat: no-repeat;
  position: relative;
  overflow: hidden;
}

/* Content Page Styles */
.main-content { 
  display: flex; 
  flex-direction: column; 
  height: 100vh; 
  position: relative;
  z-index: 10;
}

.content-header { 
  padding: 0 2rem; 
  background: rgba(16, 24, 45, 0.6);
  backdrop-filter: blur(10px);
  border-bottom: 1px solid rgba(255,255,255,0.1); 
  display: flex; 
  justify-content: space-between; 
  align-items: center; 
  height: 60px; 
  flex-shrink: 0; 
}

.logo { 
  font-weight: 700; 
  font-size: 1.2rem; 
  cursor: pointer; 
  color: white;
  display: flex;
  align-items: center;
  gap: 10px;
}

.header-book-svg {
  width: 24px;
  height: 24px;
}

.new-search-btn { 
  padding: 8px 16px; 
  background: rgba(255,255,255,0.1); 
  border: 1px solid rgba(255,255,255,0.2); 
  border-radius: 6px; 
  cursor: pointer; 
  font-size: 0.9rem; 
  color: white; 
  transition: all 0.2s;
}
.new-search-btn:hover { background: rgba(255,255,255,0.2); }

.content-grid { 
  display: grid; 
  grid-template-columns: 60% 40%; 
  gap: 20px; 
  padding: 20px; 
  flex: 1; 
  overflow: hidden; 
  box-sizing: border-box; 
}

.left-panel { 
  overflow-y: auto; 
  padding-right: 10px; 
  display: flex; 
  flex-direction: column; 
  gap: 20px; 
}

.topics-list { display: flex; flex-direction: column; gap: 12px; }
.topics-list h3 { color: white; margin-bottom: 10px; }

.topic-card { 
  background: rgba(16, 24, 45, 0.6);
  backdrop-filter: blur(10px);
  padding: 15px; 
  border-radius: 12px; 
  cursor: pointer; 
  display: flex; 
  gap: 15px; 
  transition: all 0.2s; 
  box-shadow: 0 4px 20px rgba(0,0,0,0.2); 
  border: 1px solid rgba(255,255,255,0.05); 
}
.topic-card:hover { transform: translateY(-2px); background: rgba(16, 24, 45, 0.8); }

.time-badge { 
  background: rgba(255,255,255,0.1); 
  color: #a0a0ff;
  padding: 4px 8px; 
  border-radius: 6px; 
  font-size: 0.85rem; 
  font-weight: 600; 
  height: fit-content; 
  white-space: nowrap; 
}

.info h4 { margin: 0 0 5px 0; font-size: 1rem; color: white; }
.info p { margin: 0; font-size: 0.9rem; color: rgba(255,255,255,0.7); line-height: 1.4; }

.right-panel { 
  background: rgba(16, 24, 45, 0.6);
  backdrop-filter: blur(10px);
  border-radius: 16px; 
  box-shadow: 0 4px 20px rgba(0,0,0,0.2); 
  overflow: hidden; 
  display: flex; 
  flex-direction: column; 
  height: 100%; 
  border: 1px solid rgba(255,255,255,0.05);
}

/* Homepage Styles */
.homepage.stellearn-home {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  height: 100%;
  width: 100%;
  /* background removed, handled by container */
  color: white;
  z-index: 10;
}

.background-overlay {
  position: absolute;
  top: 0; left: 0; right: 0; bottom: 0;
  background: linear-gradient(to bottom, rgba(0,0,0,0) 0%, rgba(0,10,30,0.4) 100%);
  z-index: 1;
}

.content-wrapper {
  position: relative;
  z-index: 10;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 50px;
  width: 100%;
  max-width: 900px;
  padding: 20px;
}

.brand-container {
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
}

.logo-icon-wrapper {
  position: relative;
  width: 80px;
  height: 80px;
  margin-bottom: 10px;
}

.book-svg {
  width: 100%;
  height: 100%;
  filter: drop-shadow(0 0 10px rgba(255,255,255,0.5));
}

.star-svg {
  position: absolute;
  top: -15px;
  right: -10px;
  font-size: 2.5rem;
  filter: drop-shadow(0 0 10px #ffd700);
  animation: float 3s ease-in-out infinite;
}

.app-title {
  font-size: 3.5rem;
  font-weight: 800;
  margin: 0;
  background: linear-gradient(to bottom, #fff, #e0e0e0);
  background-clip: text;
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  text-shadow: 0 0 30px rgba(255,255,255,0.3);
  letter-spacing: -1px;
}

.slogan {
  font-size: 1.2rem;
  color: rgba(255,255,255,0.8);
  margin-top: 10px;
  font-weight: 300;
  letter-spacing: 1px;
}

.action-card {
  display: flex;
  background: rgba(16, 24, 45, 0.7);
  backdrop-filter: blur(20px);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 24px;
  padding: 40px;
  width: 100%;
  box-shadow: 0 20px 60px rgba(0,0,0,0.4), inset 0 0 0 1px rgba(255,255,255,0.05);
  align-items: stretch;
}

.card-section {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 20px;
  padding: 10px 20px;
}

.card-section h3 {
  font-size: 1.1rem;
  font-weight: 500;
  color: #a0a0ff;
  margin: 0;
  opacity: 0.8;
}

.divider {
  width: 1px;
  background: linear-gradient(to bottom, transparent, rgba(255,255,255,0.2), transparent);
  margin: 0 10px;
}

.input-wrapper {
  width: 100%;
  position: relative;
  display: flex;
  align-items: center;
}

.input-wrapper input {
  width: 100%;
  padding: 16px 24px;
  padding-right: 50px;
  border-radius: 16px;
  border: 1px solid rgba(50, 150, 255, 0.3);
  background: rgba(30, 50, 90, 0.5);
  color: white;
  font-size: 1rem;
  outline: none;
  transition: all 0.3s;
}

.input-wrapper input::placeholder {
  color: rgba(255,255,255,0.4);
}

.input-wrapper input:focus {
  background: rgba(30, 50, 90, 0.8);
  border-color: #4facfe;
  box-shadow: 0 0 20px rgba(79, 172, 254, 0.3);
}

.enter-btn {
  position: absolute;
  right: 10px;
  background: transparent;
  border: none;
  color: #4facfe;
  font-size: 1.2rem;
  cursor: pointer;
  padding: 5px 10px;
}

.enter-btn:hover {
  color: white;
}

.upload-btn {
  width: 100%;
  padding: 16px 24px;
  border-radius: 16px;
  border: none;
  background: linear-gradient(135deg, #00c6ff 0%, #0072ff 100%);
  color: white;
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s;
  box-shadow: 0 4px 15px rgba(0, 114, 255, 0.3);
}

.upload-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 25px rgba(0, 114, 255, 0.5);
}

.bottom-nav {
  position: absolute;
  bottom: 40px;
  z-index: 10;
  display: flex;
  gap: 50px;
}

.nav-item {
  color: rgba(255,255,255,0.5);
  text-decoration: none;
  font-size: 0.95rem;
  font-weight: 500;
  transition: all 0.3s;
  position: relative;
}

.nav-item:hover, .nav-item.active {
  color: white;
  text-shadow: 0 0 10px rgba(255,255,255,0.5);
}

.nav-item.active::after {
  content: '';
  position: absolute;
  bottom: -8px;
  left: 50%;
  transform: translateX(-50%);
  width: 4px;
  height: 4px;
  background: #00c6ff;
  border-radius: 50%;
  box-shadow: 0 0 10px #00c6ff;
}

/* Decorative Stars */
.star-shape {
  position: absolute;
  background: white;
  border-radius: 50%;
  box-shadow: 0 0 20px white;
  animation: twinkle 3s infinite alternate;
  z-index: 2;
}

.star-1 { 
  top: 15%; left: 10%; width: 4px; height: 4px; 
  box-shadow: 0 0 15px 2px rgba(255, 255, 255, 0.8);
}
.star-1::before, .star-1::after {
  content: ''; position: absolute; top: 50%; left: 50%; background: white;
  transform: translate(-50%, -50%);
}
.star-1::before { width: 20px; height: 2px; border-radius: 50%; }
.star-1::after { width: 2px; height: 20px; border-radius: 50%; }

.star-2 { 
  top: 25%; right: 15%; width: 3px; height: 3px; 
  animation-delay: 1s;
  box-shadow: 0 0 10px 1px rgba(255, 200, 100, 0.8);
}
.star-2::before, .star-2::after {
  content: ''; position: absolute; top: 50%; left: 50%; background: #ffeebb;
  transform: translate(-50%, -50%);
}
.star-2::before { width: 14px; height: 1px; }
.star-2::after { width: 1px; height: 14px; }

.star-3 { 
  bottom: 30%; left: 20%; width: 2px; height: 2px; 
  animation-delay: 2s;
}

@keyframes float {
  0%, 100% { transform: translateY(0) rotate(0deg); }
  50% { transform: translateY(-10px) rotate(5deg); }
}

@keyframes twinkle {
  0% { opacity: 0.4; transform: scale(0.8); }
  100% { opacity: 1; transform: scale(1.2); }
}
</style>
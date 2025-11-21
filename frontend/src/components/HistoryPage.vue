<script setup lang="ts">
import { ref, onMounted } from 'vue';
import axios from 'axios';

const emit = defineEmits(['loadAnalysis', 'back']);
const history = ref<any[]>([]);
const isLoading = ref(true);

onMounted(async () => {
  try {
    const res = await axios.get('http://localhost:3000/api/history');
    history.value = res.data;
  } catch (e) {
    console.error("Failed to load history", e);
  } finally {
    isLoading.value = false;
  }
});

const formatDate = (isoString: string) => {
  return new Date(isoString).toLocaleDateString(undefined, {
    year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
  });
};

const deleteHistoryItem = async (id: string, event: Event) => {
  event.stopPropagation();
  if (!confirm('Are you sure you want to delete this analysis?')) return;
  
  try {
    await axios.delete(`http://localhost:3000/api/history/${id}`);
    history.value = history.value.filter(item => item.id !== id);
  } catch (e) {
    console.error("Failed to delete item", e);
    alert("Failed to delete item");
  }
};

const clearAllHistory = async () => {
  if (!confirm('Are you sure you want to delete ALL history? This cannot be undone.')) return;
  
  try {
    await axios.delete('http://localhost:3000/api/history');
    history.value = [];
  } catch (e) {
    console.error("Failed to clear history", e);
    alert("Failed to clear history");
  }
};
</script>

<template>
  <div class="history-container">
    <header class="history-header">
      <div class="header-left">
        <button class="back-btn" @click="emit('back')">← Back</button>
        <h2>Analysis History</h2>
      </div>
      <button v-if="history.length > 0" class="clear-btn" @click="clearAllHistory">Clear All</button>
    </header>

    <div v-if="isLoading" class="loading">Loading history...</div>
    
    <div v-else-if="history.length === 0" class="empty-state">
      <p>No analysis history found.</p>
    </div>

    <div v-else class="history-grid">
      <div v-for="item in history" :key="item.id" class="history-card" @click="emit('loadAnalysis', item.id)">
        <div class="delete-btn" @click="(e) => deleteHistoryItem(item.id, e)" title="Delete">×</div>
        <div class="thumbnail">
          <img :src="`https://img.youtube.com/vi/${item.videoId}/mqdefault.jpg`" alt="Video Thumbnail" />
          <div class="play-overlay">▶</div>
        </div>
        <div class="card-content">
          <h3>{{ item.title }}</h3>
          <div class="meta">
            <span class="date">{{ formatDate(item.date) }}</span>
          </div>
          <p class="summary">{{ item.summary }}</p>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.history-container {
  padding: 20px 40px;
  height: 100%;
  display: flex;
  flex-direction: column;
  color: white;
  overflow: hidden;
  position: relative;
  z-index: 10;
}

.history-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 30px;
  flex-shrink: 0;
}

.header-left {
  display: flex;
  align-items: center;
  gap: 20px;
}

.history-header h2 {
  margin: 0;
  font-size: 1.8rem;
  font-weight: 700;
  background: linear-gradient(to right, #fff, #a0a0ff);
  background-clip: text;
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
}

.back-btn {
  background: rgba(255,255,255,0.1);
  border: 1px solid rgba(255,255,255,0.2);
  color: white;
  padding: 8px 16px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
}
.back-btn:hover {
  background: rgba(255,255,255,0.2);
}

.clear-btn {
  background: rgba(255, 50, 50, 0.2);
  border: 1px solid rgba(255, 50, 50, 0.4);
  color: #ff6b6b;
  padding: 8px 16px;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.2s;
  font-size: 0.9rem;
}
.clear-btn:hover {
  background: rgba(255, 50, 50, 0.3);
}

.loading, .empty-state {
  flex: 1;
  display: flex;
  justify-content: center;
  align-items: center;
  font-size: 1.2rem;
  color: rgba(255,255,255,0.5);
}

.history-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 25px;
  overflow-y: auto;
  padding-bottom: 20px;
}

.history-card {
  background: rgba(16, 24, 45, 0.6);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255,255,255,0.1);
  border-radius: 16px;
  overflow: hidden;
  cursor: pointer;
  transition: all 0.3s;
  display: flex;
  flex-direction: column;
  position: relative;
}

.delete-btn {
  position: absolute;
  top: 10px;
  right: 10px;
  width: 30px;
  height: 30px;
  background: rgba(0, 0, 0, 0.6);
  color: white;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.2rem;
  line-height: 1;
  cursor: pointer;
  z-index: 20;
  opacity: 0.7;
  transition: all 0.2s;
  border: 1px solid rgba(255,255,255,0.2);
}

.history-card:hover .delete-btn {
  opacity: 1;
  background: #ff4757;
  border-color: #ff4757;
}

.delete-btn:hover {
  transform: scale(1.1);
}

.history-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 10px 30px rgba(0,0,0,0.3);
  border-color: rgba(255,255,255,0.3);
}

.thumbnail {
  position: relative;
  width: 100%;
  padding-top: 56.25%; /* 16:9 Aspect Ratio */
  background: #000;
  overflow: hidden;
}

.thumbnail img {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  opacity: 0.8;
  transition: opacity 0.3s;
}

.history-card:hover .thumbnail img {
  opacity: 1;
}

.play-overlay {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  font-size: 2rem;
  color: white;
  opacity: 0;
  transition: all 0.3s;
  text-shadow: 0 0 10px rgba(0,0,0,0.5);
}

.history-card:hover .play-overlay {
  opacity: 1;
  transform: translate(-50%, -50%) scale(1.1);
}

.card-content {
  padding: 20px;
  flex: 1;
  display: flex;
  flex-direction: column;
}

.card-content h3 {
  margin: 0 0 10px 0;
  font-size: 1.1rem;
  line-height: 1.4;
  color: white;
  display: -webkit-box;
  line-clamp: 2;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.meta {
  font-size: 0.85rem;
  color: rgba(255,255,255,0.5);
  margin-bottom: 12px;
}

.summary {
  font-size: 0.9rem;
  color: rgba(255,255,255,0.7);
  margin: 0;
  display: -webkit-box;
  line-clamp: 3;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
  line-height: 1.5;
}
</style>
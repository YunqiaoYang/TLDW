<script setup lang="ts">
import { ref, nextTick, watch, inject } from 'vue';
import axios from 'axios';
import MindMap from './MindMap.vue';

const props = defineProps<{ transcript?: any, mindmap?: string, currentTime?: number }>();
const activeTab = ref('mindmap');
const messages = ref([{ role: 'bot', text: 'Hello! Ask me anything about this video.' }]);
const userInput = ref('');
const isLoading = ref(false);
const messagesContainer = ref<HTMLElement | null>(null);
const transcriptContainer = ref<HTMLElement | null>(null);
const seekTo = inject('seekTo') as (time: number) => void;

const scrollToBottom = () => {
    nextTick(() => {
        if(messagesContainer.value) {
            messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight;
        }
    });
};

watch(() => props.currentTime, (newTime) => {
  if (activeTab.value === 'transcript' && newTime && transcriptContainer.value) {
    nextTick(() => {
      const activeEl = transcriptContainer.value?.querySelector('.line.active');
      if (activeEl) {
        activeEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    });
  }
});

// Normalize various possible transcript shapes into an array of segments


const sendMessage = async () => {
  if (!userInput.value.trim()) return;
  
  const question = userInput.value;
  messages.value.push({ role: 'user', text: question });
  userInput.value = '';
  isLoading.value = true;
  scrollToBottom();

  try {
    console.warn("transcripts:", props.transcript);
    const mergedText = props.transcript.snippets.map((item: any) => item.text).join(" ");
    
    console.warn("contextText:", mergedText);
    // Ensure backend URL is correct
    const res = await axios.post('http://localhost:3000/api/chat', {
      question,
      context: mergedText
    });
    messages.value.push({ role: 'bot', text: res.data.answer });
  } catch (e) {
    console.error(e);
    messages.value.push({ role: 'bot', text: "Sorry, I couldn't process that request. Is the backend running?" });
  } finally {
    isLoading.value = false;
    scrollToBottom();
  }
};
</script>

<template>
  <div class="sidebar">
    <div class="tabs">
      <button :class="{ active: activeTab === 'mindmap' }" @click="activeTab = 'mindmap'">🧠 Mind Map</button>
      <button :class="{ active: activeTab === 'transcript' }" @click="activeTab = 'transcript'">📄 Transcript</button>
      <button :class="{ active: activeTab === 'chat' }" @click="activeTab = 'chat'">🤖 AI Chat</button>
    </div>

    <!-- Mind Map View -->
    <div v-if="activeTab === 'mindmap'" class="mindmap-container">
       <MindMap :markdown="props.mindmap" />
    </div>

    <!-- Transcript View -->
    <div v-else-if="activeTab === 'transcript'" class="transcript-container" ref="transcriptContainer">
      <div 
        v-for="(line, i) in props.transcript.snippets" 
        :key="i" 
        class="line"
        :class="{ active: props.currentTime && line.start <= props.currentTime && (line.start + line.duration) > props.currentTime }"
        @click="seekTo(line.start)"
      >
        <span class="ts">{{ Math.floor(line.start) }}s</span> {{ line.text }}
      </div>
    </div>

  
    <!-- Chat View -->
    <div v-else-if="activeTab === 'chat'" class="chat-container">
      <div class="messages" ref="messagesContainer">
        <div v-for="(msg, i) in messages" :key="i" :class="['msg', msg.role]">
          {{ msg.text }}
        </div>
        <div v-if="isLoading" class="msg bot loading">Thinking...</div>
      </div>
      <div class="input-area">
        <input 
          v-model="userInput" 
          @keyup.enter="sendMessage" 
          placeholder="Ask a question..." 
          :disabled="isLoading"
        />
        <button @click="sendMessage" :disabled="isLoading">Send</button>
      </div>
    </div>

  </div>
</template>

<style scoped>
.sidebar { display: flex; flex-direction: column; height: 100%; }
.tabs { display: flex; border-bottom: 1px solid #eee; background: #f9f9f9; }
.tabs button { flex: 1; padding: 15px; border: none; background: none; cursor: pointer; font-weight: 600; color: #888; transition: all 0.2s; }
.tabs button.active { color: #000; border-bottom: 3px solid #000; background: white; }
.tabs button:hover { background: #f0f0f0; }

.chat-container { flex: 1; display: flex; flex-direction: column; overflow: hidden; position: relative; }
.messages { flex: 1; overflow-y: auto; padding: 20px; display: flex; flex-direction: column; gap: 12px; background: #fff; }
.msg { padding: 10px 14px; border-radius: 10px; max-width: 85%; font-size: 0.95rem; line-height: 1.4; }
.msg.bot { background: #f0f2f5; align-self: flex-start; color: #333; }
.msg.user { background: #000; color: white; align-self: flex-end; }
.msg.loading { font-style: italic; color: #888; }

.input-area { padding: 15px; border-top: 1px solid #eee; display: flex; gap: 10px; background: white; }
.input-area input { flex: 1; padding: 10px 14px; border: 1px solid #ddd; border-radius: 20px; outline: none; }
.input-area button { padding: 8px 16px; border-radius: 20px; font-size: 0.9rem; }

.transcript-container { flex: 1; overflow-y: auto; padding: 20px; background: #fff; }
.transcript-container .line { margin-bottom: 12px; font-size: 0.9rem; color: #444; display: flex; gap: 10px; cursor: pointer; padding: 4px; border-radius: 4px; transition: background 0.2s; }
.transcript-container .line:hover { background: #f5f5f5; }
.transcript-container .line.active { background: #e6f7ff; border-left: 3px solid #1890ff; }
.transcript-container .ts { color: #888; font-family: monospace; font-size: 0.8rem; min-width: 40px; padding-top: 2px; }

.mindmap-container { flex: 1; overflow: hidden; padding: 0; background: #fff; }
</style>
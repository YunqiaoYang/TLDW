<script setup lang="ts">
import { ref, nextTick } from 'vue';
import axios from 'axios';

const props = defineProps<{ transcript?: any }>();
const activeTab = ref('chat');
const messages = ref([{ role: 'bot', text: 'Hello! Ask me anything about this video.' }]);
const userInput = ref('');
const isLoading = ref(false);
const messagesContainer = ref<HTMLElement | null>(null);

const scrollToBottom = () => {
    nextTick(() => {
        if(messagesContainer.value) {
            messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight;
        }
    });
};

// Normalize various possible transcript shapes into an array of segments
const normalizeTranscript = (transcript: any): Array<any> => {
  if (!transcript) return [];
  if (Array.isArray(transcript)) return transcript;
  if (typeof transcript === 'string') return [{ text: transcript }];
  if (typeof transcript === 'object') {
    // Common possible shapes: { segments: [...] }, { results: [...] }, { text: '...' }
    if (Array.isArray(transcript.segments)) return transcript.segments;
    if (Array.isArray(transcript.results)) return transcript.results;
    if (typeof transcript.text === 'string') return [{ text: transcript.text }];
    // Fallback: collect object values that look like segment objects
    const vals = Object.values(transcript).filter((v: any) => v && (typeof v.text === 'string' || typeof v === 'string'));
    if (vals.length) return vals as any[];
  }
  return [];
};

const sendMessage = async () => {
  if (!userInput.value.trim()) return;
  
  const question = userInput.value;
  messages.value.push({ role: 'user', text: question });
  userInput.value = '';
  isLoading.value = true;
  scrollToBottom();

  try {
    const segments = normalizeTranscript(props.transcript);
    const contextText = segments
      .map((t: any) => {
        if (!t) return '';
        if (typeof t === 'string') return t;
        return t.text ?? t.content ?? '';
      })
      .filter(Boolean)
      .join(' ');
    // Ensure backend URL is correct
    const res = await axios.post('http://localhost:3000/api/chat', {
      question,
      context: contextText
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
      <button :class="{ active: activeTab === 'chat' }" @click="activeTab = 'chat'">🤖 AI Chat</button>
      <button :class="{ active: activeTab === 'transcript' }" @click="activeTab = 'transcript'">📄 Transcript</button>
    </div>

    <!-- Chat View -->
    <div v-if="activeTab === 'chat'" class="chat-container">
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

    <!-- Transcript View -->
    <div v-else class="transcript-container">
      <div v-for="(line, i) in transcript" :key="i" class="line">
        <span class="ts">{{ Math.floor(line.offset) }}s</span> {{ line.text }}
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
.transcript-container .line { margin-bottom: 12px; font-size: 0.9rem; color: #444; display: flex; gap: 10px; }
.transcript-container .ts { color: #888; font-family: monospace; font-size: 0.8rem; min-width: 40px; padding-top: 2px; }
</style>
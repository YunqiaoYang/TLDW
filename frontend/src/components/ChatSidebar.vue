<script setup lang="ts">
import { ref, nextTick, watch, inject } from 'vue';
import axios from 'axios';
import MindMap from './MindMap.vue';

const props = defineProps<{ 
  transcript?: any, 
  mindmap?: string, 
  currentTime?: number,
  chatHistory?: { role: string, text: string }[],
  analysisId?: string
}>();
const activeTab = ref('mindmap');
const messages = ref<{ role: string, text: string }[]>([{ role: 'bot', text: 'Hello! Ask me anything about this video.' }]);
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

// Initialize chat history if available
const initChat = () => {
  if (props.chatHistory && props.chatHistory.length > 0) {
    messages.value = [...props.chatHistory];
  } else {
    messages.value = [{ role: 'bot', text: 'Hello! Ask me anything about this video.' }];
  }
  scrollToBottom();
};

watch(() => props.chatHistory, initChat, { immediate: true });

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


const emit = defineEmits(['update-chat']);

const sendMessage = async () => {
  if (!userInput.value.trim()) return;
  
  const question = userInput.value;
  const userMsg = { role: 'user', text: question };
  messages.value.push(userMsg);
  emit('update-chat', [...messages.value]); // Emit updated history
  
  userInput.value = '';
  isLoading.value = true;
  scrollToBottom();

  try {
    console.log("Sending message with historyId:", props.analysisId);
    const mergedText = props.transcript.snippets.map((item: any) => item.text).join(" ");
    
    // Ensure backend URL is correct
    const res = await axios.post('http://localhost:3000/api/chat', {
      question,
      context: mergedText,
      historyId: props.analysisId
    });
    const botMsg = { role: 'bot', text: res.data.answer };
    messages.value.push(botMsg);
    emit('update-chat', [...messages.value]); // Emit updated history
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
.tabs { display: flex; border-bottom: 1px solid rgba(255,255,255,0.1); background: rgba(0,0,0,0.2); }
.tabs button { flex: 1; padding: 15px; border: none; background: none; cursor: pointer; font-weight: 600; color: rgba(255,255,255,0.5); transition: all 0.2s; }
.tabs button.active { color: white; border-bottom: 3px solid #00c6ff; background: rgba(255,255,255,0.05); }
.tabs button:hover { background: rgba(255,255,255,0.1); color: white; }

.chat-container { flex: 1; display: flex; flex-direction: column; overflow: hidden; position: relative; }
.messages { flex: 1; overflow-y: auto; padding: 20px; display: flex; flex-direction: column; gap: 12px; background: transparent; }
.msg { padding: 10px 14px; border-radius: 10px; max-width: 85%; font-size: 0.95rem; line-height: 1.4; }
.msg.bot { background: rgba(255,255,255,0.1); align-self: flex-start; color: white; }
.msg.user { background: linear-gradient(135deg, #00c6ff 0%, #0072ff 100%); color: white; align-self: flex-end; }
.msg.loading { font-style: italic; color: rgba(255,255,255,0.5); }

.input-area { padding: 15px; border-top: 1px solid rgba(255,255,255,0.1); display: flex; gap: 10px; background: transparent; }
.input-area input { flex: 1; padding: 10px 14px; border: 1px solid rgba(255,255,255,0.2); background: rgba(0,0,0,0.3); color: white; border-radius: 20px; outline: none; }
.input-area input:focus { border-color: #00c6ff; }
.input-area button { padding: 8px 16px; border-radius: 20px; font-size: 0.9rem; background: #00c6ff; color: white; border: none; cursor: pointer; }
.input-area button:hover { background: #0072ff; }

.transcript-container { flex: 1; overflow-y: auto; padding: 20px; background: transparent; }
.transcript-container .line { margin-bottom: 12px; font-size: 0.9rem; color: rgba(255,255,255,0.8); display: flex; gap: 10px; cursor: pointer; padding: 4px; border-radius: 4px; transition: background 0.2s; }
.transcript-container .line:hover { background: rgba(255,255,255,0.05); }
.transcript-container .line.active { background: rgba(0, 198, 255, 0.15); border-left: 3px solid #00c6ff; }
.transcript-container .ts { color: #a0a0ff; font-family: monospace; font-size: 0.8rem; min-width: 40px; padding-top: 2px; }

.mindmap-container { flex: 1; overflow: hidden; padding: 0; background: transparent; }
</style>
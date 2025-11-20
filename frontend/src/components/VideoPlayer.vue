<script setup lang="ts">
import { onMounted, ref, watch, computed } from 'vue';

const props = defineProps(['videoId', 'topics']);
const player = ref<any>(null);
const playerContainer = ref<HTMLElement | null>(null);

const totalDuration = computed(() => {
  if (!props.topics || props.topics.length === 0) return 1;
  const lastTopic = props.topics[props.topics.length - 1];
  return lastTopic.startTime + lastTopic.duration;
});

onMounted(() => {
  if (!(window as any).YT) {
    const tag = document.createElement('script');
    tag.src = "https://www.youtube.com/iframe_api";
    const firstScriptTag = document.getElementsByTagName('script')[0];
    if(firstScriptTag && firstScriptTag.parentNode) {
        firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);
    }
  }

  (window as any).onYouTubeIframeAPIReady = () => loadPlayer();
  // If API is already loaded
  if((window as any).YT && (window as any).YT.Player) loadPlayer();
});

watch(() => props.videoId, () => {
  if(player.value && typeof player.value.loadVideoById === 'function') {
    player.value.loadVideoById(props.videoId);
  } else {
    loadPlayer();
  }
});

const loadPlayer = () => {
  if(!props.videoId || !(window as any).YT || !playerContainer.value) return;
  
  // Destroy existing to prevent duplicates
  if(player.value) {
      try { player.value.destroy(); } catch(e) { console.warn(e); }
  }

  player.value = new (window as any).YT.Player(playerContainer.value, {
    height: '100%',
    width: '100%',
    videoId: props.videoId,
    playerVars: { 'playsinline': 1 },
  });
};

const seekTo = (seconds: number) => {
  if(player.value && typeof player.value.seekTo === 'function') {
    player.value.seekTo(seconds, true);
  }
};

defineExpose({ seekTo });
</script>

<template>
  <div class="video-wrapper">
    <div class="player-container">
      <div ref="playerContainer"></div>
    </div>
    <!-- Timeline Visualization -->
    <div class="timeline-viz" v-if="topics && topics.length">
      <div class="timeline-track">
        <div 
          v-for="topic in topics" 
          :key="topic.title"
          class="marker"
          :style="{ 
            left: (topic.startTime / totalDuration) * 100 + '%', 
            width: (topic.duration / totalDuration) * 100 + '%',
            backgroundColor: topic.color 
          }"
          :title="topic.title"
          @click.stop="seekTo(topic.startTime)"
        ></div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.video-wrapper { 
  width: 100%; 
  background: #000; 
  border-radius: 12px; 
  overflow: hidden; 
  display: flex;
  flex-direction: column;
}

.player-container {
  width: 100%;
  aspect-ratio: 16/9;
  position: relative;
}

.timeline-viz { 
  background: #eee; 
  height: 16px; 
  width: 100%; 
  position: relative; 
  cursor: pointer;
  border-top: 1px solid #444;
}

.timeline-track { 
  position: relative; 
  width: 100%; 
  height: 100%; 
}

.marker { 
  position: absolute; 
  height: 100%; 
  top: 0; 
  cursor: pointer; 
  opacity: 0.7; 
  transition: all 0.2s; 
}

.marker:hover { 
  opacity: 1; 
  z-index: 10; 
  box-shadow: 0 0 4px rgba(0,0,0,0.3); 
  transform: scaleY(1.1);
}
</style>
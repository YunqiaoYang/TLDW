<script setup lang="ts">
import { onMounted, ref, watch } from 'vue';

const props = defineProps(['videoId', 'topics']);
const player = ref<any>(null);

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
  if(!props.videoId || !(window as any).YT) return;
  
  // Destroy existing to prevent duplicates
  if(player.value) {
      try { player.value.destroy(); } catch(e) { console.warn(e); }
  }

  player.value = new (window as any).YT.Player('yt-player', {
    height: '400',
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
    <div id="yt-player"></div>
    <!-- Timeline Visualization -->
    <div class="timeline-viz" v-if="topics && topics.length">
      <div class="timeline-track">
        <div 
          v-for="topic in topics" 
          :key="topic.title"
          class="marker"
          :style="{ 
            left: (topic.startTime / (topics[topics.length-1].startTime + topics[topics.length-1].duration + 60)) * 100 + '%', 
            backgroundColor: topic.color 
          }"
          :title="topic.title"
        ></div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.video-wrapper { width: 100%; background: #000; border-radius: 12px; overflow: hidden; position: relative; }
.timeline-viz { background: #ddd; height: 8px; width: 100%; position: relative; margin-top: -4px; z-index: 2; }
.timeline-track { position: relative; width: 100%; height: 100%; }
.marker { position: absolute; width: 6px; height: 8px; top: 0; cursor: pointer; opacity: 0.8; transition: opacity 0.2s; }
.marker:hover { opacity: 1; transform: scaleY(1.5); }
</style>
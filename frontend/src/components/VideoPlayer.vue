<script setup lang="ts">
import { onMounted, ref, watch, computed, onBeforeUnmount, nextTick } from 'vue';

const props = defineProps(['videoId', 'topics']);
const emit = defineEmits(['timeUpdate']);
const player = ref<any>(null);
let timeInterval: any = null;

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

  // Store the previous callback if it exists
  const previousCallback = (window as any).onYouTubeIframeAPIReady;
  (window as any).onYouTubeIframeAPIReady = () => {
    if (previousCallback) previousCallback();
    loadPlayer();
  };

  // If API is already loaded
  if((window as any).YT && (window as any).YT.Player) loadPlayer();
});

onBeforeUnmount(() => {
  if (timeInterval) clearInterval(timeInterval);
  if (player.value && typeof player.value.destroy === 'function') {
    player.value.destroy();
  }
});

watch(() => props.videoId, async () => {
  if (timeInterval) clearInterval(timeInterval);
  await nextTick();
  if(player.value && typeof player.value.loadVideoById === 'function') {
    player.value.loadVideoById(props.videoId);
  } else {
    loadPlayer();
  }
});

const onPlayerStateChange = (event: any) => {
  if (event.data === (window as any).YT.PlayerState.PLAYING) {
    startTimer();
  } else {
    stopTimer();
  }
};

const startTimer = () => {
  stopTimer();
  timeInterval = setInterval(() => {
    if (player.value && typeof player.value.getCurrentTime === 'function') {
      const time = player.value.getCurrentTime();
      emit('timeUpdate', time);
    }
  }, 1000);
};

const stopTimer = () => {
  if (timeInterval) {
    clearInterval(timeInterval);
    timeInterval = null;
  }
};

const loadPlayer = () => {
  if(!props.videoId || !(window as any).YT) return;
  
  // If player already exists, just load the video
  if(player.value) {
      if (typeof player.value.loadVideoById === 'function') {
          player.value.loadVideoById(props.videoId);
          return;
      } else {
          // If player instance is broken, destroy it
          try { player.value.destroy(); } catch(e) { console.warn(e); }
      }
  }

  // Create a new player attached to the iframe
  // We need to ensure the element exists
  const iframe = document.getElementById('youtube-player');
  if (!iframe) return;

  player.value = new (window as any).YT.Player('youtube-player', {
    events: {
      'onReady': () => { console.log('Player ready'); },
      'onStateChange': onPlayerStateChange
    }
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
      <iframe 
        id="youtube-player"
        class="video-iframe"
        :src="videoId ? `https://www.youtube.com/embed/${videoId}?enablejsapi=1` : ''"
        frameborder="0" 
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" 
        referrerpolicy="strict-origin-when-cross-origin" 
        allowfullscreen
      ></iframe>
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
  flex-shrink: 0; /* Prevent shrinking in flex container */
}

.player-container {
  width: 100%;
  position: relative;
  background-color: #000;
  aspect-ratio: 16/9; /* Modern aspect ratio */
  min-height: 200px; /* Fallback height */
}

.video-iframe {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
}

.timeline-viz { 
  background: rgba(255,255,255,0.1); 
  height: 30px; 
  width: 100%; 
  position: relative; 
  cursor: pointer;
  border-top: 1px solid rgba(255,255,255,0.1);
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
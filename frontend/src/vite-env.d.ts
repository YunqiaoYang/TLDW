/// <reference types="vite/client" />

declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent<{}, {}, any>
  export default component
}

// Add types for YouTube Iframe API if you want strict typing later
interface Window {
  onYouTubeIframeAPIReady: () => void;
  YT: any;
}
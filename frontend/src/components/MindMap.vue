<script setup lang="ts">
import { ref, onMounted, watch } from 'vue';
import { Transformer } from 'markmap-lib';
import { Markmap } from 'markmap-view';

const props = defineProps(['markdown']);
const svgRef = ref<SVGElement | null>(null);
const transformer = new Transformer();
let mm: Markmap | null = null;

const renderMap = () => {
  if (!props.markdown || !svgRef.value) return;
  
  // Clear previous
  svgRef.value.innerHTML = '';
  
  const { root } = transformer.transform(props.markdown);
  
  if(mm) {
      mm.setData(root);
      mm.fit();
  } else {
      mm = Markmap.create(svgRef.value, undefined, root);
  }
};

watch(() => props.markdown, renderMap);
onMounted(renderMap);
</script>

<template>
  <div class="mm-wrapper">
    <svg ref="svgRef"></svg>
  </div>
</template>

<style scoped>
.mm-wrapper { width: 100%; height: 100%; overflow: hidden; }
svg { width: 100%; height: 100%; }

/* Dark mode styles for Markmap */
:deep(.markmap-node text) {
  fill: white !important;
}
:deep(.markmap-foreign) {
  color: white !important;
}
:deep(.markmap-foreign div) {
  color: white !important;
}
:deep(.markmap-link) {
  stroke: rgba(255,255,255,0.6) !important;
}
:deep(.markmap-node circle) {
  stroke: white !important;
  fill: #090A0F !important;
}
</style>
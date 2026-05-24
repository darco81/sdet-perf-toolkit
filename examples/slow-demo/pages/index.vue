<!--
  SYNTHETIC fixture page — every "issue" below is intentional and invented.
  Used to exercise the toolkit's deterministic checks + AI specialists.
-->
<template>
  <main>
    <!-- ANTI-PATTERN: eager hero image, no width/height (CLS), no loading hint -->
    <img src="/hero.jpg" alt="Hero" />

    <!-- ANTI-PATTERN: inline :style object literal inside v-for → props instability -->
    <ul>
      <li
        v-for="card in cards"
        :key="card.id"
        :style="{ padding: '8px', border: '1px solid #ccc' }"
      >
        {{ card.title }}
      </li>
    </ul>
  </main>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';

interface Card {
  id: number;
  title: string;
}

const cards = ref<Card[]>([]);
const filters = ref({ category: 'all', sort: 'asc', tags: [] as string[] });

// ANTI-PATTERN: deep watcher over a large reactive object.
watch(
  filters,
  () => {
    // recompute everything
  },
  { deep: true },
);

// ANTI-PATTERN: sequential awaits where the calls are independent → waterfall.
async function loadEverything() {
  const nav = await $fetch('/api/navigation'); // no `includes` → multi-MB tree
  const products = await $fetch('/api/products');
  const reviews = await $fetch('/api/reviews');
  return { nav, products, reviews };
}

void loadEverything;
</script>

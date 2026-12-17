<script setup lang="ts">
defineProps<{ ticker: string }>()
</script>

<template>
  <!-- O ativo inicial também tem marca quando a fonte externa está offline. -->
  <img v-if="ticker === 'ITUB4'" class="cai" src="/icons/logo-itau.webp" width="26" height="26" alt="">
  <NuAssetLogo v-else :key="ticker" class="cai" :ticker="ticker" decorativo
    :letter="ticker.charAt(0)" tile-bg="var(--nu-cream-2)" tile-fg="var(--nu-ink)" :size="26" :radius="7" />
</template>

<style scoped>
.cai { border-radius: 7px; flex: none; object-fit: cover; align-self: center; }
</style>

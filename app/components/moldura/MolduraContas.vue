<script setup lang="ts">
// "Contas" na lateral de quem assina (ZHomeLogada): as bolinhas dos bancos
// conectados pelo Open Finance (GET /pluggy/connections, o useContasConectadas
// que a /carteira já usa), a hora da última atualização e o "+" para conectar
// outra. Tudo leva à /carteira, onde as contas se gerenciam. Carregando é
// esqueleto; erro ou nenhuma conta deixa só o "+".
import { quandoAtualizaramAsContas, siglaDaInstituicao } from '~/utils/moldura'

const { connections, loading, ensure } = useContasConectadas()
onMounted(ensure)

const agora = ref<Date | null>(null)
onMounted(() => { agora.value = new Date() })

const contas = computed(() => connections.value.slice(0, 5))
const ultima = computed(() => {
  if (!agora.value) return null
  const ts = connections.value.map((c) => c.last_synced_at).filter((x): x is string => !!x).sort()
  return quandoAtualizaramAsContas(ts[ts.length - 1] ?? null, agora.value)
})
function dica(c: { institution_name: string; last_synced_at: string | null }) {
  const q = agora.value ? quandoAtualizaramAsContas(c.last_synced_at, agora.value) : null
  return q ? `${c.institution_name}, atualizada ${q.toLowerCase()}` : c.institution_name
}
</script>

<template>
  <div class="mct">
    <NuxtLink to="/carteira" class="mct__cab">
      <span class="mct__titulo">Contas</span>
      <span v-if="ultima" class="mct__quando">{{ ultima }}</span>
    </NuxtLink>
    <div class="mct__bolas">
      <template v-if="loading && !contas.length">
        <NuSkeleton v-for="k in 3" :key="k" variant="circle" width="32px" height="32px" radius="pill" aria-hidden="true" />
      </template>
      <template v-else>
        <NuxtLink
          v-for="(c, i) in contas" :key="c.id" to="/carteira" class="mct__bola" :class="`mct__bola--${i % 3}`"
          :title="dica(c)" :aria-label="dica(c)"
        >{{ siglaDaInstituicao(c.institution_name) }}</NuxtLink>
      </template>
      <NuxtLink to="/carteira" class="mct__bola mct__bola--mais" aria-label="Conectar outra conta" title="Conectar outra conta">
        <MolduraIcone nome="mais" :tamanho="14" />
      </NuxtLink>
    </div>
  </div>
</template>

<style scoped>
.mct { display: flex; flex-direction: column; gap: 10px; padding: 0 8px; }
.mct__cab { display: flex; align-items: center; justify-content: space-between; border-radius: var(--nu-r-tag); color: var(--nu-ink); }
.mct__cab:hover .mct__titulo { color: var(--nu-blue-text); }
.mct__cab:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 3px; }
.mct__titulo { font-size: 14px; font-weight: var(--nu-w-medio); transition: color var(--nu-dur-media) var(--nu-ease-cor); }
.mct__quando { font-size: 13px; color: var(--nu-lateral-texto); }
.mct__bolas { display: flex; align-items: center; gap: 6px; }
.mct__bola {
  width: 32px; height: 32px; flex: none; border-radius: 50%; display: flex; align-items: center; justify-content: center;
  font-size: 12px; font-weight: var(--nu-w-medio); text-transform: lowercase;
  transition: transform var(--nu-dur-media) var(--nu-ease-saida), box-shadow var(--nu-dur-media) var(--nu-ease-cor);
}
.mct__bola:hover { transform: translateY(-1px); }
.mct__bola:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 2px; }
.mct__bola--0, .mct__bola--0:hover { background: var(--nu-ink); color: var(--nu-white); }
.mct__bola--1, .mct__bola--1:hover { background: var(--nu-lateral-kbd); color: var(--nu-ink); box-shadow: 0 0 0 1px var(--nu-lateral-fio); }
.mct__bola--2, .mct__bola--2:hover { background: var(--nu-blue-pale); color: var(--nu-ink); }
.mct__bola--mais { border: 1px dashed var(--nu-line); color: var(--nu-lateral-texto); }
.mct__bola--mais:hover { color: var(--nu-ink); background: var(--nu-white); }
@media (prefers-reduced-motion: reduce) { .mct__bola { transition: none; } .mct__bola:hover { transform: none; } }
</style>

<script setup lang="ts">
// "Conversas" na lateral de quem assina (ZHomeLogada): as três mais recentes
// do GET /sessions do chat (useNuChat, a mesma lista do histórico do painel) e
// o "+" da nova conversa. Clicar leva à Conversa em tela cheia (/conversa
// reabre a de ?sessao=<id>; sem ela, começa uma nova). Carregando é esqueleto;
// sem conversa, uma linha que diz o próximo passo.
const chat = useNuChat()
// até a primeira lista chegar é esqueleto (o "nenhuma conversa" só depois de saber)
const sabe = ref(false)
onMounted(async () => {
  if (!chat.sessions.value.length) await chat.loadSessions()
  sabe.value = true
})

const recentes = computed(() => chat.sessions.value.slice(0, 3))
function titulo(t: string | null) { return (t ?? '').trim() || 'Conversa sem título' }
const route = useRoute()
const linkDa = (id: string) => ({ path: '/conversa', query: { sessao: id } })
// a /conversa lê ?sessao= ao montar; quem já está nela troca de conversa aqui
// mesmo (o link só muda a query, a página não remonta)
function naConversa(id: string | null) {
  if (route.path !== '/conversa') return
  if (id) void chat.openSession(id)
  else chat.newConversation()
}
</script>

<template>
  <section class="mcs" aria-labelledby="mcs-titulo">
    <div class="mcs__cab">
      <p id="mcs-titulo" class="mcs__titulo">Conversas</p>
      <NuxtLink to="/conversa" class="mcs__nova" aria-label="Nova conversa" title="Nova conversa" @click="naConversa(null)">
        <MolduraIcone nome="mais" :tamanho="16" />
      </NuxtLink>
    </div>
    <div v-if="!recentes.length && (!sabe || chat.sessionsLoading.value)" class="mcs__esq" aria-hidden="true">
      <NuSkeleton v-for="k in 3" :key="k" :width="k === 2 ? '70%' : '86%'" height="12px" radius="pill" />
    </div>
    <p v-else-if="!recentes.length" class="mcs__vazio">A primeira pergunta abre uma conversa.</p>
    <ul v-else class="mcs__lista">
      <li v-for="s in recentes" :key="s.id">
        <NuxtLink :to="linkDa(s.id)" class="mcs__item" :title="titulo(s.title)" @click="naConversa(s.id)">{{ titulo(s.title) }}</NuxtLink>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.mcs { display: flex; flex-direction: column; gap: 4px; padding: 0 4px; }
.mcs__cab { display: flex; align-items: center; justify-content: space-between; padding: 0 8px 4px; }
.mcs__titulo { margin: 0; font-size: 14px; font-weight: var(--nu-w-medio); letter-spacing: 0; }
.mcs__nova {
  width: 28px; height: 28px; margin-right: -4px; border: 0; border-radius: 50%; padding: 0; background: transparent; color: var(--nu-lateral-texto);
  display: grid; place-items: center; cursor: pointer; transition: background-color var(--nu-dur-media) var(--nu-ease-cor), color var(--nu-dur-media) var(--nu-ease-cor);
}
.mcs__nova:hover { background: var(--nu-white); color: var(--nu-ink); }
.mcs__nova:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: 0; }
.mcs__lista { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; }
.mcs__item {
  display: block; width: 100%; padding: 6px 8px; border: 0; border-radius: var(--nu-r-chip); background: transparent; cursor: pointer; text-align: left;
  font: inherit; font-size: 13px; line-height: 1.35; color: var(--nu-lateral-texto);
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
  transition: background-color var(--nu-dur-media) var(--nu-ease-cor), color var(--nu-dur-media) var(--nu-ease-cor);
}
.mcs__item:hover { background: color-mix(in srgb, var(--nu-white) 60%, transparent); color: var(--nu-ink); }
.mcs__item:focus-visible { outline: 3px solid var(--nu-blue); outline-offset: -2px; }
.mcs__esq { display: flex; flex-direction: column; gap: 12px; padding: 6px 8px; }
.mcs__vazio { margin: 0; padding: 4px 8px; font-size: 13px; line-height: 1.4; color: var(--nu-lateral-texto); }
</style>

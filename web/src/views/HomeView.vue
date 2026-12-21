<script setup lang="ts">
import { onMounted, ref } from "vue";
import { apiFetch, type PublicEvent } from "../api";

const events = ref<PublicEvent[]>([]);
const error = ref("");

onMounted(async () => {
  const { response, body } = await apiFetch("/api/events");
  if (!response.ok) {
    error.value = "não foi possível carregar a vitrine";
    return;
  }
  events.value = body.events ?? [];
});
</script>

<template>
  <section>
    <h2>Vitrine de eventos</h2>
    <p v-if="error">{{ error }}</p>
    <p v-else-if="events.length === 0">Nenhum evento à venda.</p>
    <ul v-else>
      <li v-for="event in events" :key="event.id">
        <strong>{{ event.name }}</strong>
        — {{ event.location }} —
        {{ new Date(event.startsAt).toLocaleString("pt-BR") }} —
        R$ {{ (event.priceCents / 100).toFixed(2) }}
      </li>
    </ul>
  </section>
</template>

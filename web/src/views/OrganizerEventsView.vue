<script setup lang="ts">
import { onMounted, ref } from "vue";
import { apiFetch, type OrganizerEvent } from "../api";

const events = ref<OrganizerEvent[]>([]);
const error = ref("");
const name = ref("");
const startsAt = ref("");
const location = ref("");
const capacity = ref(10);
const price = ref(25);

async function load() {
  const { response, body } = await apiFetch("/api/organizer/events");
  if (!response.ok) {
    error.value = "acesso recusado";
    events.value = [];
    return;
  }
  events.value = body.events ?? [];
}

async function create() {
  error.value = "";
  const { response, body } = await apiFetch("/api/organizer/events", {
    method: "POST",
    body: JSON.stringify({
      name: name.value,
      startsAt: new Date(startsAt.value).toISOString(),
      location: location.value,
      capacity: Number(capacity.value),
      price: Number(price.value),
    }),
  });
  if (!response.ok) {
    error.value = body?.error ?? "não foi possível criar";
    return;
  }
  name.value = "";
  await load();
}

onMounted(load);
</script>

<template>
  <section>
    <h2>Meus eventos</h2>
    <form @submit.prevent="create">
      <label>Nome <input v-model="name" required /></label>
      <label>Início <input v-model="startsAt" type="datetime-local" required /></label>
      <label>Local <input v-model="location" required /></label>
      <label>Lotação <input v-model.number="capacity" type="number" min="1" required /></label>
      <label>Preço (R$) <input v-model.number="price" type="number" min="0.01" step="0.01" required /></label>
      <button type="submit">Criar rascunho</button>
    </form>
    <p v-if="error">{{ error }}</p>
    <ul>
      <li v-for="event in events" :key="event.id">
        <router-link :to="`/organizer/events/${event.id}`">{{ event.name }}</router-link>
        — {{ event.status }}
      </li>
    </ul>
  </section>
</template>

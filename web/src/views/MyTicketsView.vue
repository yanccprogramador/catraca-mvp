<script setup lang="ts">
import { onMounted, ref } from "vue";
import { apiFetch } from "../api";

type Ticket = {
  id: string;
  eventName: string;
  status: string;
  code: string;
};

const tickets = ref<Ticket[]>([]);
const error = ref("");

onMounted(async () => {
  const { response, body } = await apiFetch("/api/me/tickets");
  if (!response.ok) {
    error.value = "não foi possível carregar os ingressos";
    return;
  }
  tickets.value = body.tickets ?? [];
});
</script>

<template>
  <section>
    <h2>Meus ingressos</h2>
    <p v-if="error">{{ error }}</p>
    <p v-else-if="tickets.length === 0">Nenhum ingresso.</p>
    <ul v-else>
      <li v-for="ticket in tickets" :key="ticket.id">
        {{ ticket.eventName }} — {{ ticket.status }} — {{ ticket.code }}
      </li>
    </ul>
  </section>
</template>

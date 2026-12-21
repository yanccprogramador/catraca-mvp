<script setup lang="ts">
import { onMounted, ref } from "vue";
import { apiFetch, fetchMe, type PublicEvent, type PublicUser } from "../api";

const events = ref<PublicEvent[]>([]);
const user = ref<PublicUser | null>(null);
const error = ref("");
const cardNumber = ref("4111111111110001");
const message = ref("");

async function load() {
  const { response, body } = await apiFetch("/api/events");
  if (!response.ok) {
    error.value = "não foi possível carregar a vitrine";
    return;
  }
  events.value = body.events ?? [];
}

async function buy(event: PublicEvent) {
  message.value = "";
  const { response, body } = await apiFetch(`/api/events/${event.id}/purchases`, {
    method: "POST",
    body: JSON.stringify({ cardNumber: cardNumber.value }),
  });
  if (response.status === 409) {
    message.value = "Ingressos esgotados";
    await load();
    return;
  }
  if (!response.ok) {
    message.value = body?.error ?? "não foi possível comprar";
    return;
  }
  message.value = `Compra pendente. Código ${body.ticket.code}`;
  await load();
}

onMounted(async () => {
  user.value = await fetchMe();
  await load();
});
</script>

<template>
  <section>
    <h2>Vitrine de eventos</h2>
    <p v-if="error">{{ error }}</p>
    <p v-else-if="events.length === 0">Nenhum evento à venda.</p>
    <label v-if="user?.role === 'participant'">
      Cartão
      <input v-model="cardNumber" maxlength="16" />
    </label>
    <p v-if="message">{{ message }}</p>
    <ul v-if="events.length">
      <li v-for="event in events" :key="event.id">
        <strong>{{ event.name }}</strong>
        — {{ event.location }} —
        {{ new Date(event.startsAt).toLocaleString("pt-BR") }} —
        R$ {{ (event.priceCents / 100).toFixed(2) }} —
        {{ event.availableSeats }} vagas
        <button
          v-if="user?.role === 'participant'"
          type="button"
          @click="buy(event)"
        >
          Comprar
        </button>
      </li>
    </ul>
  </section>
</template>

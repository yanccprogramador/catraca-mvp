<script setup lang="ts">
import { computed, onMounted, ref } from "vue";
import { useRoute } from "vue-router";
import { apiFetch, type CheckInResponse, type EventDashboard, type OrganizerEvent } from "../api";

const route = useRoute();
const event = ref<OrganizerEvent | null>(null);
const dashboard = ref<EventDashboard | null>(null);
const error = ref("");
const name = ref("");
const startsAt = ref("");
const location = ref("");
const capacity = ref(1);
const price = ref(1);
const checkInCode = ref("");
const checkInMessage = ref("");
const checkInAllowed = ref(false);
const cancelling = ref(false);
const cancellationSummary = ref("");
const isCancelled = computed(() => event.value?.status === "cancelled");

function toLocalInput(iso: string) {
  const date = new Date(iso);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function formatBrl(cents: number) {
  return (cents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

async function loadDashboard() {
  const { response, body } = await apiFetch(`/api/organizer/events/${route.params.id}/dashboard`);
  if (response.ok) {
    dashboard.value = body as EventDashboard;
  }
}

async function load() {
  error.value = "";
  event.value = null;
  dashboard.value = null;
  const { response, body } = await apiFetch(`/api/organizer/events/${route.params.id}`);
  if (!response.ok) {
    error.value = "evento indisponível";
    return;
  }
  event.value = body.event;
  name.value = body.event.name;
  startsAt.value = toLocalInput(body.event.startsAt);
  location.value = body.event.location;
  capacity.value = body.event.capacity;
  price.value = body.event.priceCents / 100;
  await loadDashboard();
}

async function save() {
  const { response, body } = await apiFetch(`/api/organizer/events/${route.params.id}`, {
    method: "PATCH",
    body: JSON.stringify({
      name: name.value,
      startsAt: new Date(startsAt.value).toISOString(),
      location: location.value,
      capacity: Number(capacity.value),
      price: Number(price.value),
    }),
  });
  if (!response.ok) {
    error.value = body?.error ?? "não foi possível editar";
    return;
  }
  await load();
}

async function publish() {
  const { response, body } = await apiFetch(`/api/organizer/events/${route.params.id}/publish`, {
    method: "POST",
  });
  if (!response.ok) {
    error.value = body?.error ?? "não foi possível publicar";
    return;
  }
  await load();
}

async function checkIn() {
  checkInMessage.value = "";
  const { response, body } = await apiFetch(`/api/organizer/events/${route.params.id}/check-in`, {
    method: "POST",
    body: JSON.stringify({ code: checkInCode.value }),
  });
  if (!response.ok) {
    checkInMessage.value = "não foi possível fazer o check-in";
    return;
  }
  const result = body as CheckInResponse;
  checkInMessage.value = result.message;
  checkInAllowed.value = result.allowed;
  if (result.allowed) {
    checkInCode.value = "";
    await loadDashboard();
  }
}

async function cancelEvent() {
  if (!window.confirm("Cancelar o evento? Esta ação é irreversível e estorna os ingressos confirmados.")) {
    return;
  }
  cancelling.value = true;
  const { response, body } = await apiFetch(`/api/organizer/events/${route.params.id}/cancel`, {
    method: "POST",
  });
  cancelling.value = false;
  if (!response.ok) {
    error.value = body?.error ?? "não foi possível cancelar";
    return;
  }
  cancellationSummary.value = `Evento cancelado: ${body.refundedTickets} ingresso(s) estornado(s) e ${body.cancelledTickets} cancelado(s).`;
  await load();
}

onMounted(load);
</script>

<template>
  <section>
    <p v-if="error">{{ error }}</p>
    <template v-else-if="event">
      <h2>Gestão: {{ event.name }}</h2>
      <p>Estado: {{ event.status }}</p>
      <form @submit.prevent="save">
        <fieldset :disabled="isCancelled">
          <label>Nome <input v-model="name" required /></label>
          <label>Início <input v-model="startsAt" type="datetime-local" required /></label>
          <label>Local <input v-model="location" required /></label>
          <label>Lotação <input v-model.number="capacity" type="number" min="1" required /></label>
          <label>Preço (R$) <input v-model.number="price" type="number" min="0.01" step="0.01" required /></label>
          <button type="submit">Salvar</button>
        </fieldset>
      </form>
      <button v-if="event.status === 'draft'" type="button" @click="publish">Publicar</button>
      <section>
        <h3>Cancelar</h3>
        <template v-if="isCancelled">
          <p>Evento cancelado. Edição e publicação estão bloqueadas.</p>
          <p v-if="cancellationSummary">{{ cancellationSummary }}</p>
        </template>
        <button
          v-else-if="event.status === 'published'"
          type="button"
          :disabled="cancelling"
          @click="cancelEvent"
        >
          Cancelar evento
        </button>
        <p v-else>Só eventos publicados podem ser cancelados.</p>
      </section>
      <section>
        <h3>Check-in</h3>
        <p v-if="event.status === 'cancelled'" role="status">Evento cancelado</p>
        <form v-else @submit.prevent="checkIn">
          <label>Código do ingresso <input v-model="checkInCode" required autocomplete="off" /></label>
          <button type="submit">Validar entrada</button>
        </form>
        <p
          v-if="checkInMessage"
          role="status"
          :data-allowed="checkInAllowed"
          :style="{ color: checkInAllowed ? 'green' : 'crimson' }"
        >
          {{ checkInMessage }}
        </p>
      </section>
      <section>
        <h3>Painel</h3>
        <dl v-if="dashboard">
          <dt>Confirmados</dt>
          <dd>{{ dashboard.confirmed }}</dd>
          <dt>Pendentes</dt>
          <dd>{{ dashboard.pending }}</dd>
          <dt>Check-ins</dt>
          <dd>{{ dashboard.checkedIn }}</dd>
          <dt>Vagas disponíveis</dt>
          <dd>{{ dashboard.availableSeats }}</dd>
          <dt>Receita</dt>
          <dd>{{ formatBrl(dashboard.revenueCents) }}</dd>
          <dt>Estornados</dt>
          <dd>{{ dashboard.refunded }}</dd>
        </dl>
        <p v-else>Carregando painel...</p>
      </section>
    </template>
  </section>
</template>

<script setup lang="ts">
import { onMounted, ref } from "vue";
import { useRoute } from "vue-router";
import { apiFetch, type CheckInResponse, type OrganizerEvent } from "../api";

const route = useRoute();
const event = ref<OrganizerEvent | null>(null);
const error = ref("");
const name = ref("");
const startsAt = ref("");
const location = ref("");
const capacity = ref(1);
const price = ref(1);
const checkInCode = ref("");
const checkInMessage = ref("");
const checkInAllowed = ref(false);

function toLocalInput(iso: string) {
  const date = new Date(iso);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

async function load() {
  error.value = "";
  event.value = null;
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
  }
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
        <label>Nome <input v-model="name" required /></label>
        <label>Início <input v-model="startsAt" type="datetime-local" required /></label>
        <label>Local <input v-model="location" required /></label>
        <label>Lotação <input v-model.number="capacity" type="number" min="1" required /></label>
        <label>Preço (R$) <input v-model.number="price" type="number" min="0.01" step="0.01" required /></label>
        <button type="submit">Salvar</button>
      </form>
      <button v-if="event.status === 'draft'" type="button" @click="publish">Publicar</button>
      <section>
        <h3>Cancelar</h3>
        <p>O cancelamento entra na feature seguinte.</p>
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
        <p>O painel entra na feature seguinte.</p>
      </section>
    </template>
  </section>
</template>

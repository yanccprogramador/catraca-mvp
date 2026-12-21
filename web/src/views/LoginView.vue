<script setup lang="ts">
import { ref } from "vue";
import { useRouter } from "vue-router";
import { apiFetch } from "../api";

const router = useRouter();
const email = ref("");
const password = ref("");
const error = ref("");

async function submit() {
  error.value = "";
  const { response, body } = await apiFetch("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({
      email: email.value,
      password: password.value,
    }),
  });
  if (!response.ok) {
    error.value = body?.error ?? "não foi possível entrar";
    return;
  }
  const user = body.user ?? body;
  await router.push(user.role === "organizer" ? "/organizer/events" : "/");
}
</script>

<template>
  <section>
    <h2>Entrar</h2>
    <form @submit.prevent="submit">
      <label>
        E-mail
        <input v-model="email" name="email" type="email" autocomplete="username" required />
      </label>
      <label>
        Senha
        <input v-model="password" name="password" type="password" autocomplete="current-password" required />
      </label>
      <button type="submit">Entrar</button>
    </form>
    <p v-if="error">{{ error }}</p>
  </section>
</template>

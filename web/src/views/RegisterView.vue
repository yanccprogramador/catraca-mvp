<script setup lang="ts">
import { ref } from "vue";
import { useRouter } from "vue-router";
import { apiFetch } from "../api";

const router = useRouter();
const name = ref("");
const email = ref("");
const password = ref("");
const error = ref("");

async function submit() {
  error.value = "";
  const { response, body } = await apiFetch("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({
      name: name.value,
      email: email.value,
      password: password.value,
    }),
  });
  if (!response.ok) {
    error.value = body?.error ?? "não foi possível cadastrar";
    return;
  }
  await router.push("/login");
}
</script>

<template>
  <section>
    <h2>Cadastro de participante</h2>
    <form @submit.prevent="submit">
      <label>
        Nome
        <input v-model="name" name="name" autocomplete="name" required />
      </label>
      <label>
        E-mail
        <input v-model="email" name="email" type="email" autocomplete="email" required />
      </label>
      <label>
        Senha
        <input v-model="password" name="password" type="password" autocomplete="new-password" required />
      </label>
      <button type="submit">Cadastrar</button>
    </form>
    <p v-if="error">{{ error }}</p>
  </section>
</template>

<script setup lang="ts">
import { onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import { apiFetch } from "../api";

const router = useRouter();
const message = ref("Saindo...");

onMounted(async () => {
  await apiFetch("/api/auth/logout", { method: "POST" });
  message.value = "Sessão encerrada.";
  await router.push("/");
});
</script>

<template>
  <section>
    <p>{{ message }}</p>
  </section>
</template>

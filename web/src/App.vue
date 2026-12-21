<script setup lang="ts">
import { onMounted, ref, watch } from "vue";
import { useRoute } from "vue-router";
import { fetchMe, type SessionUser } from "./api";

const route = useRoute();
const user = ref<SessionUser | null>(null);

async function refresh() {
  user.value = await fetchMe();
}

onMounted(refresh);
watch(() => route.fullPath, refresh);
</script>

<template>
  <main>
    <h1>Catraca</h1>
    <nav>
      <router-link to="/">Vitrine</router-link>
      <router-link v-if="!user" to="/login">Entrar</router-link>
      <router-link v-if="user?.role === 'organizer'" to="/organizer/events">Meus eventos</router-link>
      <span v-if="user">{{ user.name }}</span>
    </nav>
    <router-view />
  </main>
</template>

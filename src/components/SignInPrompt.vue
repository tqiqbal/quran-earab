<script setup>
// Asks guests who have started learning to sign in, so their progress is kept on every device.
// Nothing is locked: "Not now" hides the card for a week.
import { computed, ref } from 'vue';
import { RouterLink } from 'vue-router';
import { NAlert, NButton, NSpace } from 'naive-ui';
import { auth, accountsEnabled, progress } from '../store/progress.js';

const KEY = 'bayanSignInPrompt';
const WEEK = 7 * 24 * 60 * 60 * 1000;

function readHidden() {
    try {
        return Number(localStorage.getItem(KEY)) > Date.now();
    } catch {
        return false;
    }
}

const hidden = ref(readHidden());
const started = computed(() => Object.values(progress.lessons).some(lesson => lesson.done));
const show = computed(() => accountsEnabled && auth.ready && !auth.user && started.value && !hidden.value);

function later() {
    hidden.value = true;
    try {
        localStorage.setItem(KEY, String(Date.now() + WEEK));
    } catch {
        // Hidden for this visit only.
    }
}
</script>

<template>
    <n-alert v-if="show" type="info" title="Keep your progress" class="sign-in-prompt">
        Your progress is saved in this browser only. Sign in to keep it safe and carry on from any device.
        <n-space class="actions" :size="8">
            <router-link to="/account"><n-button size="small" type="primary">Sign in or create an account</n-button></router-link>
            <n-button size="small" quaternary @click="later">Not now</n-button>
        </n-space>
    </n-alert>
</template>

<style scoped>
.sign-in-prompt { margin: 1rem 0; }
.actions { margin-top: 0.75rem; }
</style>

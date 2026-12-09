<script setup>
import { computed, ref } from 'vue';
import { RouterLink } from 'vue-router';
import { NCard, NForm, NFormItem, NInput, NButton, NSpace, NAlert, NStatistic, NTabs, NTab, NDivider, NSpin } from 'naive-ui';
import { auth, authRedirect, accountsEnabled, googleSignIn, displayName, streak, progress } from '../store/progress.js';

const tab = ref('signin');
const form = ref({ name: '', email: '', password: '' });
const busy = ref(false);
const notice = ref(null);
const newPassword = ref('');

const done = computed(() => Object.values(progress.lessons).filter(lesson => lesson.done).length);

// Browser network errors are not meaningful to learners.
const friendly = error => /fetch|network/i.test(error.message)
    ? 'The account service could not be reached. Check your connection and try again.'
    : error.message;

// A reset link sets auth.recovering; a sign-in link that failed (expired, or opened in another browser) sets auth.error.
const recovering = computed({ get: () => auth.recovering, set: value => { auth.recovering = value; } });
if (auth.error) {
    notice.value = { type: 'error', text: `${auth.error}. Sign in again, or ask for a new link.` };
    auth.error = null;
}

async function submit() {
    const { name, email, password } = form.value;
    if (!email || password.length < 8 || (tab.value === 'signup' && !name.trim())) {
        notice.value = { type: 'warning', text: 'Fill in every field. Passwords need at least 8 characters.' };
        return;
    }
    busy.value = true;
    notice.value = null;
    const client = auth.client;
    const { data, error } = tab.value === 'signup'
        ? await client.auth.signUp({ email, password, options: { data: { display_name: name.trim() }, emailRedirectTo: authRedirect('/account') } })
        : await client.auth.signInWithPassword({ email, password });
    busy.value = false;
    if (error) notice.value = { type: 'error', text: friendly(error) };
    else if (tab.value === 'signup' && !data.session) {
        tab.value = 'signin';
        notice.value = { type: 'success', text: 'Check your email to confirm your account, then sign in.' };
    }
}

async function reset() {
    if (!form.value.email) {
        notice.value = { type: 'warning', text: 'Enter your email first, then choose “Forgot password?”.' };
        return;
    }
    const { error } = await auth.client.auth.resetPasswordForEmail(form.value.email, { redirectTo: authRedirect('/account') });
    notice.value = error ? { type: 'error', text: friendly(error) } : { type: 'success', text: 'If that address has an account, a reset link is on its way.' };
}

async function savePassword() {
    if (newPassword.value.length < 8) return;
    const { error } = await auth.client.auth.updateUser({ password: newPassword.value });
    if (error) notice.value = { type: 'error', text: friendly(error) };
    else {
        recovering.value = false;
        notice.value = { type: 'success', text: 'Password updated.' };
    }
}

const google = () => auth.client.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: authRedirect('/account') } });
const signOut = () => auth.client.auth.signOut();
</script>

<template>
    <div class="account">
        <header class="page-head">
            <p class="kicker">Account</p>
            <h1>{{ auth.user ? `Assalāmu ʿalaykum, ${displayName}` : 'Your account' }}</h1>
        </header>

        <n-card>
            <n-space size="large" class="summary">
                <n-statistic label="Lessons completed" :value="done" />
                <n-statistic label="Day streak" :value="streak" />
                <n-statistic label="Ayahs studied" :value="Object.keys(progress.ayahs).length" />
            </n-space>
            <n-divider />

            <n-alert v-if="notice" :type="notice.type" style="margin-bottom: 1rem" closable @close="notice = null">{{ notice.text }}</n-alert>

            <template v-if="!accountsEnabled">
                <p>You are studying as a guest. Your progress is saved in this browser on this device.</p>
                <p class="muted small">Accounts are not switched on for this copy of Bayān.</p>
            </template>

            <n-spin v-else-if="!auth.ready" style="width: 100%"><div style="height: 120px" /></n-spin>

            <template v-else-if="!auth.client">
                <p>Accounts could not be reached just now. Your progress is still saved in this browser and will sync when you next sign in.</p>
            </template>

            <template v-else-if="recovering">
                <n-form @submit.prevent="savePassword">
                    <n-form-item label="New password">
                        <n-input v-model:value="newPassword" type="password" show-password-on="click" :input-props="{ autocomplete: 'new-password' }" placeholder="At least 8 characters" />
                    </n-form-item>
                    <n-button type="primary" attr-type="submit" :disabled="newPassword.length < 8">Save password</n-button>
                </n-form>
            </template>

            <template v-else-if="auth.user">
                <p>Signed in as <strong>{{ auth.user.email }}</strong>. Your progress syncs to every device where you sign in.</p>
                <n-space style="margin-top: 1rem">
                    <router-link to="/learn"><n-button type="primary">Continue learning</n-button></router-link>
                    <n-button @click="signOut">Sign out</n-button>
                </n-space>
            </template>

            <template v-else>
                <p class="muted">Sign in to keep your progress on every device. Progress made as a guest on this device is added to your account.</p>
                <n-tabs v-model:value="tab" type="segment" style="margin-top: 1rem; max-width: 26rem">
                    <n-tab name="signin">Sign in</n-tab>
                    <n-tab name="signup">Create account</n-tab>
                </n-tabs>
                <n-form class="account-form" @submit.prevent="submit">
                    <n-form-item v-if="tab === 'signup'" label="Name">
                        <n-input v-model:value="form.name" placeholder="Your name" :input-props="{ autocomplete: 'name' }" />
                    </n-form-item>
                    <n-form-item label="Email">
                        <n-input v-model:value="form.email" placeholder="you@example.com" :input-props="{ type: 'email', autocomplete: 'email' }" />
                    </n-form-item>
                    <n-form-item label="Password">
                        <n-input v-model:value="form.password" type="password" show-password-on="click" placeholder="At least 8 characters"
                            :input-props="{ autocomplete: tab === 'signup' ? 'new-password' : 'current-password' }" />
                    </n-form-item>
                    <n-space>
                        <n-button type="primary" attr-type="submit" :loading="busy">{{ tab === 'signup' ? 'Create account' : 'Sign in' }}</n-button>
                        <n-button v-if="googleSignIn" @click="google">Continue with Google</n-button>
                        <n-button v-if="tab === 'signin'" text @click="reset">Forgot password?</n-button>
                    </n-space>
                </n-form>
            </template>
        </n-card>
    </div>
</template>

<style scoped>
.account { max-width: 40rem; }
.account-form { margin-top: 1rem; max-width: 26rem; }
.small { font-size: .875rem; margin-top: .4rem; }
</style>

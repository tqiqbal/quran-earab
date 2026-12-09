<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import { RouterLink } from 'vue-router';
import { NCard, NForm, NFormItem, NInput, NButton, NSpace, NAlert, NStatistic, NTabs, NTab, NDivider, NSpin, NIcon, useDialog } from 'naive-ui';
import { CloudDoneOutline, CloudOfflineOutline, CloudUploadOutline, SyncOutline, DownloadOutline, PushOutline, KeyOutline, MailOutline, ArrowBackOutline } from '@vicons/ionicons5';
import { auth, sync, syncNow, deleteAccount, exportProgress, importProgress, authRedirect, accountsEnabled, googleSignIn, displayName, streak, progress } from '../store/progress.js';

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
    notice.value = { type: 'error', text: /expired|invalid/i.test(auth.error)
        ? 'That link has expired or was already used. Links work once, for an hour, in the browser that asked for them. Sign in, or ask for a new link.'
        : `${auth.error}. Sign in again, or ask for a new link.` };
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

// Forgot password: 'form' is sign in / create account, 'reset' asks for the email, 'sent' says what to do next.
const mode = ref('form');
const sentTo = ref('');
const cooldown = ref(0);
let cooldownTimer = null;
function startCooldown() {
    cooldown.value = 60;
    clearInterval(cooldownTimer);
    cooldownTimer = setInterval(() => {
        if (--cooldown.value <= 0) clearInterval(cooldownTimer);
    }, 1000);
}
watch(() => auth.user, user => {
    if (user) mode.value = 'form';
});
function forgot() {
    notice.value = null;
    mode.value = 'reset';
}
function backToSignIn() {
    notice.value = null;
    tab.value = 'signin';
    mode.value = 'form';
}

async function sendReset() {
    const email = form.value.email.trim();
    if (!/^\S+@\S+\.\S+$/.test(email)) {
        notice.value = { type: 'warning', text: 'Enter the email address you signed up with.' };
        return;
    }
    busy.value = true;
    notice.value = null;
    const { error } = await auth.client.auth.resetPasswordForEmail(email, { redirectTo: authRedirect('/account') });
    busy.value = false;
    if (error) {
        notice.value = { type: 'error', text: /rate|seconds/i.test(error.message)
            ? 'A link was sent a moment ago. Wait a minute before asking for another.'
            : friendly(error) };
        return;
    }
    sentTo.value = email;
    mode.value = 'sent';
    startCooldown();
}

const confirmPassword = ref('');
const mismatch = computed(() => confirmPassword.value.length > 0 && confirmPassword.value !== newPassword.value);
const canSave = computed(() => newPassword.value.length >= 8 && confirmPassword.value === newPassword.value);
async function savePassword() {
    if (!canSave.value) return;
    busy.value = true;
    const { error } = await auth.client.auth.updateUser({ password: newPassword.value });
    busy.value = false;
    if (error) {
        notice.value = { type: 'error', text: /different from the old/i.test(error.message)
            ? 'That is your current password. Choose a different one, or keep it and skip this step.'
            : friendly(error) };
        return;
    }
    recovering.value = false;
    newPassword.value = confirmPassword.value = '';
    notice.value = { type: 'success', text: 'Your password has been changed. You are signed in.' };
}
function keepPassword() {
    recovering.value = false;
    newPassword.value = confirmPassword.value = '';
    notice.value = null;
}

const leaving = ref(false);
async function google() {
    leaving.value = true;
    const { error } = await auth.client.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: authRedirect('/account') } });
    if (error) {
        leaving.value = false;
        notice.value = { type: 'error', text: friendly(error) };
    }
}
const heading = computed(() => {
    if (recovering.value) return 'Reset your password';
    return auth.user ? `Assalāmu ʿalaykum, ${displayName.value}` : 'Your account';
});
const avatar = computed(() => auth.user?.user_metadata?.avatar_url || '');

// "Synced 3 minutes ago", refreshed each half minute.
const now = ref(Date.now());
const clock = setInterval(() => { now.value = Date.now(); }, 30000);
onBeforeUnmount(() => {
    clearInterval(clock);
    clearInterval(cooldownTimer);
});
function ago(iso) {
    const seconds = Math.max(0, (now.value - new Date(iso)) / 1000);
    if (seconds < 60) return 'just now';
    const minutes = Math.round(seconds / 60);
    if (minutes < 60) return `${minutes} minute${minutes === 1 ? '' : 's'} ago`;
    const hours = Math.round(minutes / 60);
    if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
    return `on ${new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}`;
}
const syncLine = computed(() => {
    switch (sync.status) {
        case 'syncing': return 'Syncing…';
        case 'pending': return 'Saving your latest changes…';
        case 'offline': return 'Offline. Saved here, and will sync when you reconnect.';
        case 'error': return `Could not sync: ${sync.error}`;
        default: return sync.syncedAt ? `Synced ${ago(sync.syncedAt)}` : 'Not synced yet';
    }
});

const dialog = useDialog();
const picker = ref(null);
async function restore(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
        const gained = await importProgress(file);
        notice.value = { type: 'success', text: gained
            ? `Backup added: ${gained} more completed lesson${gained === 1 ? '' : 's'}.`
            : 'Backup added. Nothing in it was new, so your progress is unchanged.' };
    } catch (error) {
        notice.value = { type: 'error', text: error.message };
    }
}
const removeAccount = () => dialog.warning({
    title: 'Delete your account?',
    content: 'This permanently deletes your Bayān account and the progress saved with it, and clears progress in this browser. It cannot be undone. Download a backup first if you want to keep a copy.',
    positiveText: 'Delete account',
    negativeText: 'Cancel',
    positiveButtonProps: { type: 'error' },
    onPositiveClick: async () => {
        try {
            await deleteAccount();
            notice.value = { type: 'success', text: 'Your account and its progress have been deleted.' };
        } catch (error) {
            notice.value = { type: 'error', text: friendly(error) };
        }
    }
});

const chooseBackup = () => dialog.info({
    title: 'Add progress from a backup?',
    content: 'The backup is combined with the progress you have now. Completed lessons and best scores are kept from both, so nothing is lost.',
    positiveText: 'Choose file',
    negativeText: 'Cancel',
    onPositiveClick: () => picker.value?.click()
});
const signOut = () => auth.client.auth.signOut();
</script>

<template>
    <div class="account">
        <header class="page-head">
            <p class="kicker">Account</p>
            <h1>{{ heading }}</h1>
        </header>

        <n-card>
            <template v-if="!recovering && mode === 'form'">
            <n-space size="large" class="summary">
                <n-statistic label="Lessons completed" :value="done" />
                <n-statistic label="Day streak" :value="streak" />
                <n-statistic label="Ayahs studied" :value="Object.keys(progress.ayahs).length" />
            </n-space>
            <n-divider />
            </template>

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
                <div class="account-form step">
                    <n-icon size="32" class="step-icon" aria-hidden="true"><key-outline /></n-icon>
                    <h2>Choose a new password</h2>
                    <p class="muted">You opened a password reset link<template v-if="auth.user?.email"> for <strong>{{ auth.user.email }}</strong></template>. Enter a new password to finish.</p>
                    <n-form class="email-form" @submit.prevent="savePassword">
                        <!-- Lets password managers save the new password against the right account. -->
                        <input type="email" name="email" autocomplete="username" :value="auth.user?.email || ''" hidden readonly>
                        <n-form-item label="New password" :feedback="newPassword && newPassword.length < 8 ? 'At least 8 characters' : ''" :validation-status="newPassword && newPassword.length < 8 ? 'warning' : undefined">
                            <n-input v-model:value="newPassword" type="password" show-password-on="click" :input-props="{ autocomplete: 'new-password' }" placeholder="At least 8 characters" />
                        </n-form-item>
                        <n-form-item label="Confirm new password" :feedback="mismatch ? 'The passwords do not match' : ''" :validation-status="mismatch ? 'error' : undefined">
                            <n-input v-model:value="confirmPassword" type="password" show-password-on="click" :input-props="{ autocomplete: 'new-password' }" placeholder="Type it again" />
                        </n-form-item>
                        <n-button block size="large" type="primary" attr-type="submit" :disabled="!canSave" :loading="busy">Save new password</n-button>
                    </n-form>
                    <n-button text size="small" class="step-back" @click="keepPassword">Skip and keep my current password</n-button>
                </div>
            </template>

            <template v-else-if="!auth.user && mode === 'reset'">
                <div class="account-form step">
                    <n-icon size="32" class="step-icon" aria-hidden="true"><key-outline /></n-icon>
                    <h2>Reset your password</h2>
                    <p class="muted">Enter the email you signed up with and we'll send you a link to choose a new password.</p>
                    <n-form class="email-form" @submit.prevent="sendReset">
                        <n-form-item label="Email">
                            <n-input v-model:value="form.email" placeholder="you@example.com" :input-props="{ type: 'email', autocomplete: 'email', autofocus: true }" />
                        </n-form-item>
                        <n-button block size="large" type="primary" attr-type="submit" :loading="busy">Send reset link</n-button>
                    </n-form>
                    <n-button text size="small" class="step-back" @click="backToSignIn">
                        <template #icon><n-icon><arrow-back-outline /></n-icon></template>
                        Back to sign in
                    </n-button>
                </div>
            </template>

            <template v-else-if="!auth.user && mode === 'sent'">
                <div class="account-form step">
                    <n-icon size="32" class="step-icon" aria-hidden="true"><mail-outline /></n-icon>
                    <h2>Check your email</h2>
                    <p>If <strong>{{ sentTo }}</strong> has a Bayān account, a reset link is on its way.</p>
                    <ol class="steps muted">
                        <li>Open the password reset email. It comes from Supabase Auth, the service Bayān uses for sign-in.</li>
                        <li>Choose its <em>Reset Password</em> link, in this browser. The link works once, for about an hour.</li>
                        <li>You'll come back here to choose a new password.</li>
                    </ol>
                    <p class="muted small">No email after a few minutes? Check your spam folder, or send it again.</p>
                    <n-space vertical :size="12" style="margin-top: 1rem">
                        <n-button block :disabled="cooldown > 0" :loading="busy" @click="sendReset">{{ cooldown > 0 ? `Send again in ${cooldown}s` : 'Send again' }}</n-button>
                        <n-button text size="small" class="step-back" @click="backToSignIn">
                            <template #icon><n-icon><arrow-back-outline /></n-icon></template>
                            Back to sign in
                        </n-button>
                    </n-space>
                </div>
            </template>

            <template v-else-if="auth.user">
                <div class="signed-in">
                    <img v-if="avatar" :src="avatar" alt="" class="avatar" referrerpolicy="no-referrer">
                    <span v-else class="avatar initial" aria-hidden="true">{{ displayName.charAt(0).toUpperCase() }}</span>
                    <div>
                        <strong>{{ displayName }}</strong>
                        <p class="muted small">{{ auth.user.email }}</p>
                    </div>
                </div>
                <div class="sync-row" :class="sync.status" role="status">
                    <n-icon size="18" aria-hidden="true">
                        <sync-outline v-if="sync.status === 'syncing' || sync.status === 'pending'" class="spin" />
                        <cloud-offline-outline v-else-if="sync.status === 'offline' || sync.status === 'error'" />
                        <cloud-done-outline v-else-if="sync.syncedAt" />
                        <cloud-upload-outline v-else />
                    </n-icon>
                    <span>{{ syncLine }}</span>
                    <n-button v-if="!['syncing', 'pending'].includes(sync.status)" text size="small" class="sync-now" @click="syncNow">Sync now</n-button>
                </div>
                <p class="muted small">Your progress syncs to every device where you sign in.</p>
                <n-space style="margin-top: 1rem">
                    <router-link to="/learn"><n-button type="primary">Continue learning</n-button></router-link>
                    <n-button @click="signOut">Sign out</n-button>
                </n-space>
            </template>

            <template v-else>
                <p class="muted">Sign in to keep your progress on every device. Progress made as a guest on this device is added to your account.</p>
                <div class="account-form">
                <template v-if="googleSignIn">
                    <n-button block size="large" class="google" :loading="leaving" @click="google">
                        <template #icon>
                            <svg viewBox="0 0 48 48" aria-hidden="true">
                                <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                                <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                                <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                                <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                            </svg>
                        </template>
                        Continue with Google
                    </n-button>
                    <div class="or" role="separator"><span>or use email</span></div>
                </template>
                <n-tabs v-model:value="tab" type="segment">
                    <n-tab name="signin">Sign in</n-tab>
                    <n-tab name="signup">Create account</n-tab>
                </n-tabs>
                <n-form class="email-form" @submit.prevent="submit">
                    <n-form-item v-if="tab === 'signup'" label="Name">
                        <n-input v-model:value="form.name" placeholder="Your name" :input-props="{ autocomplete: 'name' }" />
                    </n-form-item>
                    <n-form-item label="Email">
                        <n-input v-model:value="form.email" placeholder="you@example.com" :input-props="{ type: 'email', autocomplete: 'email' }" />
                    </n-form-item>
                    <n-form-item label="Password" :show-feedback="tab !== 'signin'">
                        <n-input v-model:value="form.password" type="password" show-password-on="click" placeholder="At least 8 characters"
                            :input-props="{ autocomplete: tab === 'signup' ? 'new-password' : 'current-password' }" />
                    </n-form-item>
                    <div v-if="tab === 'signin'" class="forgot">
                        <n-button text size="small" @click="forgot">Forgot password?</n-button>
                    </div>
                    <n-button block size="large" type="primary" attr-type="submit" :loading="busy">{{ tab === 'signup' ? 'Create account' : 'Sign in with email' }}</n-button>
                </n-form>
                </div>
            </template>
        </n-card>

        <n-card v-if="!recovering && mode === 'form'" title="Backup" class="backup">
            <p class="muted">Download your progress as a file to keep a copy, or to move it to a browser where you don't sign in. Adding a backup combines it with your current progress.</p>
            <n-space style="margin-top: .75rem">
                <n-button @click="exportProgress">
                    <template #icon><n-icon><download-outline /></n-icon></template>
                    Download backup
                </n-button>
                <n-button @click="chooseBackup">
                    <template #icon><n-icon><push-outline /></n-icon></template>
                    Add from backup
                </n-button>
            </n-space>
            <input ref="picker" type="file" accept="application/json,.json" hidden @change="restore">
        </n-card>

        <n-card v-if="auth.user && !recovering" title="Delete account" class="danger">
            <p class="muted">Permanently delete your account and the progress saved with it. See the <router-link to="/privacy">privacy policy</router-link> for what is stored.</p>
            <n-button type="error" ghost style="margin-top: .75rem" @click="removeAccount">Delete account</n-button>
        </n-card>
        <p v-else-if="accountsEnabled && !recovering" class="muted small policy">Signing in stores your email and progress. Read the <router-link to="/privacy">privacy policy</router-link>.</p>
    </div>
</template>

<style scoped>
.account { max-width: 40rem; }
.account-form { margin-top: 1.25rem; max-width: 24rem; }
.email-form { margin-top: 1rem; }
.google :deep(svg) { width: 18px; height: 18px; }
.or { display: flex; align-items: center; gap: .75rem; margin: 1.25rem 0 1rem; color: var(--ink-3); font-size: .8125rem; }
.or::before, .or::after { content: ''; flex: 1; border-top: 1px solid var(--line); }
.forgot { display: flex; justify-content: flex-end; margin: .35rem 0 1rem; }
.signed-in { display: flex; align-items: center; gap: .85rem; margin-bottom: .75rem; }
.signed-in .small { margin: 0; }
.sync-row { display: flex; align-items: center; gap: .5rem; flex-wrap: wrap; padding: .6rem .8rem; border-radius: 8px; background: var(--surface-2); color: var(--ink-2); font-size: .9rem; }
.sync-row.synced .n-icon, .sync-row.idle .n-icon { color: var(--right); }
.sync-row.offline .n-icon, .sync-row.error .n-icon { color: var(--accent); }
.sync-now { margin-left: auto; }
.spin { animation: spin 1.2s linear infinite; }
@keyframes spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .spin { animation: none; } }
.backup, .danger { margin-top: 1rem; }
.policy { margin-top: 1rem; }
.avatar { width: 44px; height: 44px; border-radius: 50%; object-fit: cover; flex: none; }
.avatar.initial { display: grid; place-items: center; background: var(--brand-soft); color: var(--brand); font-weight: 600; font-size: 1.1rem; }
.small { font-size: .875rem; margin-top: .4rem; }
.step h2 { font-size: 1.35rem; margin: .5rem 0 .35rem; }
.step-icon { color: var(--brand); }
.step-back { margin-top: 1rem; }
.steps { padding-left: 1.25rem; margin: .75rem 0; line-height: 1.6; }
</style>

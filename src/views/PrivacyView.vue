<script setup>
import { RouterLink } from 'vue-router';
import { NCard } from 'naive-ui';

const UPDATED = '9 December 2026';
const CONTACT = 'tanveer.iqbal92@gmail.com';
</script>

<template>
    <div class="privacy">
        <header class="page-head">
            <p class="kicker">Privacy</p>
            <h1>Privacy policy</h1>
            <p>Bayān is a free study site. It collects as little as it can: no advertising, no analytics and no tracking cookies. Last updated {{ UPDATED }}.</p>
        </header>

        <n-card title="Without an account" class="section">
            <p>Everything you do is saved in your own browser and never leaves it. That covers completed lessons, quiz scores, your review queue, drill results, ayahs you have studied, daily activity and your theme. You can remove it at any time from <router-link to="/progress">Progress</router-link> (Reset) or by clearing this site's data in your browser.</p>
        </n-card>

        <n-card title="With an account" class="section">
            <p>Accounts are optional. If you create one, Bayān keeps:</p>
            <ul>
                <li><strong>Sign-in details:</strong> your email address, and a password stored only as a secure hash. If you sign in with Google, Google shares your name, email address and profile photo; Bayān does not see your Google password or anything else in your Google account.</li>
                <li><strong>Your study progress:</strong> the same progress described above, so it can follow you between devices.</li>
            </ul>
            <p>This is used only to sign you in and sync your progress. It is never sold, shared for marketing or used to contact you, apart from the emails needed to confirm your address or reset your password.</p>
            <p>Accounts and progress are stored with <a href="https://supabase.com/privacy" target="_blank" rel="noopener">Supabase</a>, a hosted database service. Security rules let each learner read and change only their own progress.</p>
        </n-card>

        <n-card title="Deleting your data" class="section">
            <p>Signed in, open <router-link to="/account">Account</router-link> and choose <strong>Delete account</strong>. This removes your account and the progress stored with it straight away and cannot be undone. Download a backup first if you want to keep a copy. You can also ask by email and it will be done for you.</p>
        </n-card>

        <n-card title="Other services the site contacts" class="section">
            <p>Some features load content from other sites, which receive your IP address and browser details as part of any web request:</p>
            <ul>
                <li><strong>GitHub Pages</strong> hosts the site itself.</li>
                <li><strong>Google Fonts</strong> serves the typefaces.</li>
                <li><strong>Quran.com</strong> provides word meanings in Ayah Study.</li>
                <li><strong>Google</strong>, only if you choose Continue with Google.</li>
                <li>If a stored Iʿrab page is missing, Ayah Study may fetch it from surahquran.com through a public relay (allorigins.win, corsproxy.io or codetabs.com).</li>
            </ul>
            <p>Each of these has its own privacy policy. Bayān sends them no account or progress data.</p>
        </n-card>

        <n-card title="Children" class="section">
            <p>Bayān is suitable for all ages. Learners under 13 should study without an account, or with an account a parent or guardian sets up and manages.</p>
        </n-card>

        <n-card title="Contact and changes" class="section">
            <p>Questions or requests about your data: <a :href="`mailto:${CONTACT}`">{{ CONTACT }}</a>. If this policy changes, the date at the top will change with it.</p>
        </n-card>
    </div>
</template>

<style scoped>
.privacy { max-width: 52rem; }
.section { margin-top: 1rem; }
ul { padding-inline-start: 1.2rem; line-height: 1.7; margin: .5rem 0; }
p + p { margin-top: .75rem; }
</style>

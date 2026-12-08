<script setup>
import { computed } from 'vue';
import { RouterLink } from 'vue-router';
import { NButton, NCard, NStatistic, NProgress, NGrid, NGi, NIcon, NTag, NSkeleton, NSpace } from 'naive-ui';
import { SchoolOutline, BarbellOutline, BookOutline, StatsChartOutline, ArrowForward, RefreshOutline } from '@vicons/ionicons5';
import { useCourse } from '../lib/useCourse.js';
import { levelName } from '../lib/course.js';
import { progress, streak, xp, lastAyah, auth, accountsEnabled, review as reviewQueue } from '../store/progress.js';

const { tracks, lessons, doneCount, next, started, loaded } = useCourse();
const review = computed(() => reviewQueue.value.due.length);
const reviewLater = computed(() => reviewQueue.value.later);
const ayahsStudied = computed(() => Object.keys(progress.ayahs).length);
const resume = computed(() => lastAyah());
const percent = computed(() => lessons.value.length ? Math.round(doneCount.value / lessons.value.length * 100) : 0);

const features = [
    { icon: SchoolOutline, title: 'A complete course', text: 'Separate studies of Nahw, Sarf and Balāghah, each following its book, from the alphabet to full Iʿrab.', to: '/learn' },
    { icon: BarbellOutline, title: 'Quizzes and drills', text: 'Check every lesson, write conjugations by hand, and bring back what you missed on a schedule.', to: '/practice' },
    { icon: BookOutline, title: 'Ayah Study', text: 'Any ayah word by word, with roots, grammatical roles and the classical Iʿrab.', to: '/ayah' },
    { icon: StatsChartOutline, title: 'Track your progress', text: 'Streaks, an activity calendar, scores and what to study next.', to: '/progress' }
];
</script>

<template>
    <div>
        <section class="hero">
            <div>
                <p class="kicker">Quranic Arabic, step by step</p>
                <h1 v-if="!started">Understand the Arabic <em>of the Quran</em></h1>
                <h1 v-else>Welcome back</h1>
                <p class="hero-text">
                    {{ started
                        ? 'Pick up where you left off, or review what you missed.'
                        : 'Start from the alphabet and work up, lesson by lesson, to analysing the grammar of any ayah.' }}
                </p>
                <n-space style="margin-top: 1.4rem">
                    <router-link :to="next ? `/learn/${next.id}` : '/learn'">
                        <n-button type="primary" size="large">
                            {{ !next ? 'Open the course' : started ? `Continue: ${next.title}` : 'Start learning' }}
                            <template #icon><n-icon><arrow-forward /></n-icon></template>
                        </n-button>
                    </router-link>
                    <router-link to="/ayah"><n-button size="large" secondary>Open Ayah Study</n-button></router-link>
                </n-space>
            </div>
            <router-link to="/ayah/1/5?word=4" class="hero-word" aria-label="Study the word nastaʿīn in Al-Fātiḥah 1:5">
                <span lang="ar" dir="rtl">نَسْتَعِينُ</span>
                <em>We ask for help</em>
                <small>Study this word in Al-Fātiḥah 1:5</small>
            </router-link>
        </section>

        <template v-if="started">
            <n-grid cols="2 s:4" responsive="screen" :x-gap="12" :y-gap="12" class="stats">
                <n-gi><n-card size="small"><n-statistic label="Lessons completed" :value="doneCount"><template #suffix>/ {{ lessons.length }}</template></n-statistic></n-card></n-gi>
                <n-gi><n-card size="small"><n-statistic label="Day streak" :value="streak" /></n-card></n-gi>
                <n-gi><n-card size="small"><n-statistic label="XP" :value="xp" /></n-card></n-gi>
                <n-gi><n-card size="small"><n-statistic label="Ayahs studied" :value="ayahsStudied" /></n-card></n-gi>
            </n-grid>

            <div class="grid-auto continue-row">
                <n-card title="Course progress" size="small">
                    <n-progress type="line" :percentage="percent" indicator-placement="inside" :height="18" />
                    <p class="muted small">Next: {{ next ? `${next.title} · ${levelName(next.level)}` : 'You have completed every lesson.' }}</p>
                </n-card>
                <router-link to="/practice" class="card-link">
                    <n-card size="small" title="Review">
                        <template #header-extra><n-icon><refresh-outline /></n-icon></template>
                        <p v-if="review"><n-tag type="warning" round :bordered="false">{{ review }}</n-tag> due today</p>
                        <p v-else-if="reviewLater" class="muted">Nothing due today. {{ reviewLater }} scheduled for later.</p>
                        <p v-else class="muted">Nothing to review. Questions and drills you miss will come back here.</p>
                    </n-card>
                </router-link>
                <router-link v-if="resume" :to="`/ayah/${resume[0]}/${resume[1]}`" class="card-link">
                    <n-card size="small" title="Resume Ayah Study">
                        <p>Continue at {{ resume[0] }}:{{ resume[1] }}</p>
                    </n-card>
                </router-link>
            </div>
            <p v-if="accountsEnabled && !auth.user" class="muted small sync-note">
                <router-link to="/account">Sign in</router-link> to keep your progress on every device.
            </p>
        </template>

        <h2 class="section-title">Five studies</h2>
        <div v-if="!loaded" class="grid-auto"><n-skeleton v-for="i in 5" :key="i" height="140px" :sharp="false" /></div>
        <div v-else class="grid-auto">
            <router-link v-for="track in tracks" :key="track.id" :to="`/learn?track=${track.id}`" class="card-link">
                <n-card size="small" class="level-card">
                    <div class="level-top">
                        <span class="kicker">{{ track.levels.length }} level{{ track.levels.length === 1 ? '' : 's' }} · {{ track.total }} lessons</span>
                        <span class="level-ar" lang="ar" dir="rtl">{{ track.arabic }}</span>
                    </div>
                    <h3>{{ track.name }}</h3>
                    <p class="muted small">{{ track.summary }}</p>
                    <n-progress v-if="track.done" type="line" :percentage="track.percent" :height="6" :show-indicator="false" style="margin-top: .6rem" />
                </n-card>
            </router-link>
        </div>

        <template v-if="!started">
            <h2 class="section-title">Everything in one place</h2>
            <div class="grid-auto">
                <router-link v-for="feature in features" :key="feature.title" :to="feature.to" class="card-link">
                    <n-card size="small">
                        <n-icon size="26" class="feature-icon"><component :is="feature.icon" /></n-icon>
                        <h3>{{ feature.title }}</h3>
                        <p class="muted small">{{ feature.text }}</p>
                    </n-card>
                </router-link>
            </div>
        </template>
    </div>
</template>

<style scoped>
.hero {
    display: grid;
    grid-template-columns: minmax(0, 1.5fr) minmax(16rem, 1fr);
    gap: 2rem;
    align-items: center;
    margin-bottom: 1.75rem;
}
.hero h1 { font-size: clamp(2.2rem, 5vw, 3.6rem); line-height: 1.08; margin-top: .4rem; }
.hero h1 em { color: var(--brand); }
.hero-text { margin-top: .9rem; font-size: 1.1rem; color: var(--ink-2); max-width: 34rem; line-height: 1.65; }
.hero a { text-decoration: none; }
.hero-word {
    display: grid;
    justify-items: center;
    gap: .2rem;
    padding: 2rem 1.5rem;
    border-radius: 18px;
    background: linear-gradient(160deg, #284b40, #1d3a30);
    color: #f2eee0 !important;
    text-align: center;
}
.hero-word span { font: 3.4rem/1.5 var(--font-quran); }
.hero-word em { font: italic 1.25rem var(--font-display); }
.hero-word small { opacity: .8; margin-top: .4rem; }
.hero-word:hover small { text-decoration: underline; }
.stats { margin-bottom: 1rem; }
.continue-row { margin-bottom: .5rem; }
.small { font-size: .875rem; margin-top: .5rem; }
.sync-note { margin-top: .5rem; }
.level-top { display: flex; justify-content: space-between; align-items: center; }
.level-ar { color: var(--accent); font: 1.35rem var(--font-ar); }
.level-card h3 { font: 500 1.2rem var(--font-display); margin-top: .2rem; }
.feature-icon { color: var(--brand); margin-bottom: .4rem; }
.card-link h3 { font: 500 1.15rem var(--font-display); }
@media (max-width: 800px) {
    .hero { grid-template-columns: 1fr; }
    .hero-word { padding: 1.1rem; }
    .hero-word span { font-size: 2.6rem; }
}
</style>

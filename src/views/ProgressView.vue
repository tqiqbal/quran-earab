<script setup>
import { computed, h } from 'vue';
import { RouterLink } from 'vue-router';
import { NCard, NGrid, NGi, NStatistic, NProgress, NHeatmap, NDataTable, NButton, NEmpty, NSpace, NTag, useDialog, useMessage } from 'naive-ui';
import { useCourse } from '../lib/useCourse.js';
import SignInPrompt from '../components/SignInPrompt.vue';
import { drillKind, hasCheckpoint, curriculum } from '../lib/course.js';
import { progress, streak, longestStreak, xp, resetProgress, auth, review } from '../store/progress.js';

const { tracks, lessons, doneCount } = useCourse();
const dialog = useDialog();
const message = useMessage();

const day = 86400000;
const heatmap = computed(() => {
    const end = new Date();
    end.setHours(12, 0, 0, 0);
    return Array.from({ length: 364 }, (_, i) => {
        const date = new Date(end.getTime() - (363 - i) * day);
        return { timestamp: date.getTime(), value: progress.activity[date.toLocaleDateString('en-CA')] || 0 };
    });
});

const activeDays = computed(() => Object.keys(progress.activity).length);
const ayahs = computed(() => Object.keys(progress.ayahs).length);
const quizzesTaken = computed(() => progress.attempts.length);
const checkpointLevels = computed(() => (curriculum.value?.levels || []).filter(hasCheckpoint).length);
const mastered = computed(() => (curriculum.value?.levels || []).filter(level => hasCheckpoint(level) && progress.levels[level.id]?.passed).length);
const average = computed(() => progress.attempts.length
    ? Math.round(progress.attempts.reduce((sum, attempt) => sum + attempt.score, 0) / progress.attempts.length * 100) : 0);
const accuracy = entries => {
    const right = entries.reduce((sum, entry) => sum + entry.right, 0);
    const total = right + entries.reduce((sum, entry) => sum + entry.wrong, 0);
    return { right, total, accuracy: total ? Math.round(right / total * 100) : 0 };
};
const drillEntries = kind => Object.entries(progress.drills).filter(([id]) => drillKind(id) === kind).map(([, entry]) => entry);
const drills = computed(() => accuracy(drillEntries('sarf')));
const roleDrills = computed(() => accuracy(drillEntries('nahw')));
const spotDrills = computed(() => accuracy(drillEntries('balaghah')));
const termCards = computed(() => accuracy(drillEntries('term')));
const parseDrills = computed(() => accuracy(drillEntries('parse')));
const titles = computed(() => Object.fromEntries(lessons.value.map(lesson => [lesson.id, lesson.title])));

const columns = [
    { title: 'Lesson', key: 'lesson', render: row => h(RouterLink, { to: `/learn/${row.lesson}` }, { default: () => titles.value[row.lesson] || row.lesson }) },
    {
        title: 'Score', key: 'score', width: 110,
        render: row => h(NTag, { size: 'small', round: true, bordered: false, type: row.score >= 0.8 ? 'success' : 'warning' }, { default: () => `${Math.round(row.score * 100)}%` })
    },
    { title: 'When', key: 'at', width: 180, render: row => new Date(row.at).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' }) }
];

function confirmReset() {
    dialog.warning({
        title: 'Reset all progress?',
        content: auth.user
            ? 'This clears completed lessons, scores, streaks and review lists on this device and in your account. It cannot be undone.'
            : 'This clears completed lessons, scores, streaks and review lists in this browser. It cannot be undone.',
        positiveText: 'Reset progress',
        negativeText: 'Cancel',
        onPositiveClick: () => {
            resetProgress();
            message.success('Progress reset');
        }
    });
}
</script>

<template>
    <div>
        <header class="page-head">
            <p class="kicker">Progress</p>
            <h1>Your progress</h1>
            <p>Everything you complete is saved {{ auth.user ? 'to your account and synced across devices' : 'in this browser' }}.</p>
        </header>

        <sign-in-prompt />

        <n-grid cols="2 s:3 l:6" responsive="screen" :x-gap="12" :y-gap="12">
            <n-gi><n-card size="small"><n-statistic label="Lessons" :value="doneCount"><template #suffix>/ {{ lessons.length }}</template></n-statistic></n-card></n-gi>
            <n-gi><n-card size="small"><n-statistic label="Current streak" :value="streak"><template #suffix>&nbsp;days</template></n-statistic></n-card></n-gi>
            <n-gi><n-card size="small"><n-statistic label="Longest streak" :value="longestStreak"><template #suffix>&nbsp;days</template></n-statistic></n-card></n-gi>
            <n-gi><n-card size="small"><n-statistic label="XP" :value="xp" /></n-card></n-gi>
            <n-gi><n-card size="small"><n-statistic label="Ayahs studied" :value="ayahs" /></n-card></n-gi>
            <n-gi><n-card size="small"><n-statistic label="Quiz average" :value="average"><template #suffix>%</template></n-statistic></n-card></n-gi>
        </n-grid>

        <n-card title="Activity" class="section">
            <template #header-extra><span class="muted small">{{ activeDays }} days of study</span></template>
            <div class="heatmap-scroll">
                <n-heatmap :data="heatmap" :first-day-of-week="1" size="small" :tooltip="true">
                    <template #tooltip="{ timestamp, value }">
                        {{ new Date(timestamp).toLocaleDateString(undefined, { dateStyle: 'medium' }) }} · {{ value || 'no' }} activit{{ value === 1 ? 'y' : 'ies' }}
                    </template>
                </n-heatmap>
            </div>
        </n-card>

        <div class="two-col">
            <n-card title="By study" class="section">
                <div v-for="track in tracks" :key="track.id" class="track-block">
                    <router-link :to="`/learn?track=${track.id}`" class="track-name">{{ track.name }} · {{ track.done }}/{{ track.total }}</router-link>
                    <div v-for="level in track.levels" :key="level.id" class="level-row">
                        <router-link :to="`/learn?level=${level.id}`">Level {{ level.number }} · {{ level.title }}<n-tag v-if="progress.levels[level.id]?.passed" type="success" size="tiny" round :bordered="false" class="mastered">Mastered</n-tag></router-link>
                        <n-progress type="line" :percentage="level.percent" :height="10" indicator-placement="outside">
                            {{ level.done }}/{{ level.total }}
                        </n-progress>
                    </div>
                </div>
            </n-card>

            <n-card title="Practice" class="section">
                <n-space vertical size="large">
                    <n-statistic label="Sarf drill accuracy" :value="drills.accuracy"><template #suffix>% of {{ drills.total }} answers</template></n-statistic>
                    <n-statistic label="Nahw drill accuracy" :value="roleDrills.accuracy"><template #suffix>% of {{ roleDrills.total }} answers</template></n-statistic>
                    <n-statistic label="Balāghah drill accuracy" :value="spotDrills.accuracy"><template #suffix>% of {{ spotDrills.total }} answers</template></n-statistic>
                    <n-statistic label="Iʿrab parsing accuracy" :value="parseDrills.accuracy"><template #suffix>% of {{ parseDrills.total }} parts</template></n-statistic>
                    <n-statistic label="Glossary term accuracy" :value="termCards.accuracy"><template #suffix>% of {{ termCards.total }} answers</template></n-statistic>
                    <n-statistic label="Quizzes taken" :value="quizzesTaken" />
                    <n-statistic label="Levels mastered" :value="mastered"><template #suffix>of {{ checkpointLevels }}</template></n-statistic>
                    <div>
                        <n-statistic label="Due for review" :value="review.due.length"><template #suffix>of {{ review.total }} in review</template></n-statistic>
                        <router-link to="/practice"><n-button size="small" secondary type="primary" style="margin-top: .5rem">Open review</n-button></router-link>
                    </div>
                </n-space>
            </n-card>
        </div>

        <n-card title="Recent quizzes" class="section">
            <n-data-table v-if="progress.attempts.length" :columns="columns" :data="progress.attempts.slice(0, 50)" :pagination="{ pageSize: 10 }" size="small" :bordered="false" />
            <n-empty v-else description="Your lesson checks will appear here." />
        </n-card>

        <n-space justify="end" class="section">
            <n-button tertiary type="error" @click="confirmReset">Reset progress</n-button>
        </n-space>
    </div>
</template>

<style scoped>
.track-block + .track-block { margin-top: 1.1rem; }
.track-name { display: block; font: 500 1.05rem var(--font-display); margin-bottom: .35rem; }
.section { margin-top: 1rem; }
.small { font-size: .85rem; }
.heatmap-scroll { overflow-x: auto; width: 0; min-width: 100%; }
.two-col { display: grid; grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr); gap: 1rem; }
.level-row + .level-row { margin-top: .8rem; }
.mastered { margin-inline-start: .5rem; vertical-align: 1px; }
.level-row a { display: block; margin-bottom: .2rem; color: var(--ink); text-decoration: none; font-weight: 600; font-size: .9rem; }
@media (max-width: 800px) { .two-col { grid-template-columns: minmax(0, 1fr); } }
</style>

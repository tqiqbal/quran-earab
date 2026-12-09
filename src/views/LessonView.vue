<script setup>
import { computed, ref, watch } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';
import {
    NCard, NBreadcrumb, NBreadcrumbItem, NButton, NSpace, NTag, NResult, NSkeleton, NCollapse, NCollapseItem,
    NIcon, NTabs, NTabPane, NAlert, NProgress, useMessage
} from 'naive-ui';
import { ArrowBack, ArrowForward, CheckmarkCircle, EllipseOutline, OpenOutline } from '@vicons/ionicons5';
import { loadCurriculum, findLesson, loadLessonContent, loadDrills, loadSpotDrills, loadParseDrills, spotQuestion, spotSetOf, SPOT_SETS, shuffle, rich, label, levelName, trackOf, hasCheckpoint } from '../lib/course.js';
import { progress, recordQuiz, recordDrill, setLessonDone, PASS_MARK } from '../store/progress.js';
import LessonBlocks from '../components/LessonBlocks.vue';
import QuizRunner from '../components/QuizRunner.vue';
import DrillRunner from '../components/DrillRunner.vue';
import SignInPrompt from '../components/SignInPrompt.vue';

const route = useRoute();
const router = useRouter();
const message = useMessage();

const lesson = ref(null);
const content = ref(null);
const drills = ref(null);
const spot = ref([]);
const spotRound = ref(0);
let spotData = null;
const spotSet = ref(null);
const failed = ref(false);
const parseAyahs = ref([]);
const tab = ref('quiz');
const result = ref(null);

async function load() {
    failed.value = false;
    content.value = null;
    result.value = null;
    try {
        await loadCurriculum();
        lesson.value = findLesson(route.params.id);
        if (!lesson.value) return router.replace('/learn');
        content.value = await loadLessonContent(lesson.value);
        document.title = `${lesson.value.title} | Bayān`;
        if (content.value.drills) {
            const all = await loadDrills();
            drills.value = { topics: all.topics, items: all.drills.filter(drill => content.value.drills.includes(drill.topic)) };
            tab.value = 'drills';
        } else {
            drills.value = null;
            tab.value = 'quiz';
        }
        spot.value = [];
        // The parse buttons are extra: the passage still opens if their file cannot load.
        parseAyahs.value = content.value.passage
            ? (await loadParseDrills().catch(() => ({ ayahs: [] }))).ayahs.filter(ayah => ayah.lesson === lesson.value.id) : [];
        spotSet.value = spotSetOf(lesson.value.level.track) || null;
        if (spotSet.value) {
            spotData = await loadSpotDrills(spotSet.value);
            newSpot();
        }
    } catch {
        failed.value = true;
    }
}
watch(() => route.params.id, load, { immediate: true });

const siblings = computed(() => lesson.value?.level.lessons || []);
const position = computed(() => siblings.value.findIndex(item => item.id === lesson.value?.id));
const record = computed(() => progress.lessons[lesson.value?.id] || {});
// Once every lesson in the level is complete, point to the level checkpoint until it is passed.
const checkpointReady = computed(() => lesson.value && hasCheckpoint(lesson.value.level)
    && !progress.levels[lesson.value.level.id]?.passed
    && lesson.value.level.lessons.every(item => progress.lessons[item.id]?.done));

const previousLesson = ref(null);
const nextLesson = ref(null);
watch(lesson, value => {
    if (!value) return;
    loadCurriculum().then(curriculum => {
        const flat = curriculum.levels.filter(level => level.track === value.level.track).flatMap(level => level.lessons);
        const index = flat.findIndex(item => item.id === value.id);
        previousLesson.value = flat[index - 1] || null;
        nextLesson.value = flat[index + 1] || null;
    });
});

/* ---------- spot drills for this lesson's Nahw roles or Balāghah devices ---------- */
function newSpot() {
    const items = spotData.drills.filter(item => spotData.labels[item.label].lessons.includes(lesson.value.id));
    spot.value = shuffle(items).map(item => spotQuestion(item, spotData, spotSet.value));
    spotRound.value += 1;
}

/* ---------- passages (Iʿrab level) ---------- */
const passageAyahs = computed(() => {
    const passage = content.value?.passage;
    if (!passage) return [];
    const [surah, from, to] = passage;
    return Array.from({ length: to - from + 1 }, (_, i) => ({ surah, ayah: from + i, studied: Boolean(progress.ayahs[`${surah}:${from + i}`]) }));
});
const passageDone = computed(() => passageAyahs.value.filter(item => item.studied).length);
watch(passageDone, count => {
    if (passageAyahs.value.length && count === passageAyahs.value.length && !record.value.done) {
        setLessonDone(lesson.value.id, true);
        message.success('Passage complete');
    }
}, { immediate: true });

function finishQuiz(answers) {
    const outcome = recordQuiz(lesson.value.id, answers);
    const score = answers.filter(answer => answer.right).length / answers.length;
    result.value = { score, right: answers.filter(answer => answer.right).length, total: answers.length, passed: score >= PASS_MARK, done: outcome.done };
    if (score >= PASS_MARK) message.success('Lesson complete');
}

const ayahLink = item => `/ayah/${item.surah}/${item.ayah}` + (item.word ? `?word=${item.word}` : '');
</script>

<template>
    <div v-if="failed">
        <n-result status="warning" title="This lesson could not load" description="Check your connection and try again.">
            <template #footer><n-button @click="load">Retry</n-button></template>
        </n-result>
    </div>
    <div v-else-if="!content" class="stack">
        <n-skeleton text style="width: 40%" />
        <n-skeleton height="48px" style="width: 70%" />
        <n-skeleton text :repeat="6" />
    </div>
    <div v-else class="lesson-layout">
        <div class="lesson-main">
            <n-breadcrumb class="crumbs">
                <n-breadcrumb-item><router-link :to="`/learn?track=${trackOf(lesson.level)?.id || ''}`">{{ lesson.level.track }}</router-link></n-breadcrumb-item>
                <n-breadcrumb-item><router-link :to="`/learn?level=${lesson.level.id}`">Level {{ lesson.level.number ?? lesson.level.id }}: {{ lesson.level.title }}</router-link></n-breadcrumb-item>
            </n-breadcrumb>

            <header class="page-head">
                <p class="kicker">Lesson {{ position + 1 }} of {{ siblings.length }}</p>
                <h1 v-html="label(lesson.title)" />
                <n-space style="margin-top: .6rem" align="center">
                    <n-tag v-if="record.done" type="success" round :bordered="false">
                        <template #icon><n-icon><checkmark-circle /></n-icon></template>Completed
                    </n-tag>
                    <n-tag v-if="record.best !== undefined" round :bordered="false">Best score {{ Math.round(record.best * 100) }}%</n-tag>
                    <span class="muted" v-html="label(lesson.summary)" />
                </n-space>
            </header>

            <n-card class="lesson-card">
                <lesson-blocks :blocks="content.blocks" />
            </n-card>

            <!-- Iʿrab passage -->
            <n-card v-if="content.passage" class="section-card" title="Study each ayah">
                <template #header-extra><span class="muted">{{ passageDone }} of {{ passageAyahs.length }} studied</span></template>
                <n-progress type="line" :percentage="Math.round(passageDone / passageAyahs.length * 100)" :height="8" :show-indicator="false" />
                <p class="muted note">Open each ayah, read its word meanings and roles, then work through the full Iʿrab. The passage completes when every ayah has been studied.</p>
                <div class="ayah-chips">
                    <router-link v-for="item in passageAyahs" :key="item.ayah" :to="ayahLink(item)">
                        <n-button :type="item.studied ? 'primary' : 'default'" :secondary="item.studied">
                            <template #icon><n-icon><checkmark-circle v-if="item.studied" /><ellipse-outline v-else /></n-icon></template>
                            {{ item.surah }}:{{ item.ayah }}
                        </n-button>
                    </router-link>
                </div>
                <template v-if="parseAyahs.length">
                    <p class="muted note parse-note">Then test yourself: parse {{ parseAyahs.length === 1 ? 'this ayah' : 'these ayahs' }} word by word, naming each role and status.</p>
                    <div class="ayah-chips">
                        <router-link v-for="item in parseAyahs" :key="item.id" :to="`/practice?tab=parse&ayah=${item.id}`">
                            <n-button secondary type="primary">Parse {{ item.surah }}:{{ item.ayah }}</n-button>
                        </router-link>
                    </div>
                </template>
            </n-card>

            <!-- Quranic practice -->
            <n-card v-if="content.practice?.length" class="section-card" title="Quranic practice">
                <p class="muted note">Say your answer before opening each question.</p>
                <n-collapse>
                    <n-collapse-item v-for="(item, i) in content.practice" :key="i" :name="i">
                        <template #header><span class="practice-q" v-html="item.rich ? rich(item.q) : item.q" /></template>
                        <div class="lesson-content"><p v-html="item.rich ? rich(item.a) : item.a" /></div>
                        <router-link :to="ayahLink(item)" class="practice-link">
                            <n-button size="small" secondary type="primary">
                                {{ item.word ? 'Open word' : 'Open ayah' }} in Ayah Study
                                <template #icon><n-icon><open-outline /></n-icon></template>
                            </n-button>
                        </router-link>
                    </n-collapse-item>
                </n-collapse>
            </n-card>

            <!-- Practice: drills and quiz -->
            <n-card v-if="content.quiz" class="section-card" id="check">
                <n-tabs v-model:value="tab" type="line" animated>
                    <n-tab-pane v-if="drills?.items.length" name="drills" :tab="`Writing drills (${drills.items.length})`">
                        <drill-runner :drills="drills.items" :topics="drills.topics" />
                    </n-tab-pane>
                    <n-tab-pane v-if="spot.length" name="spot" :tab="`${SPOT_SETS[spotSet].tab} (${spot.length})`">
                        <quiz-runner :key="spotRound" :questions="spot" @answer="answer => recordDrill(answer.ref, answer.right)">
                            <template #result="{ answers }">
                                <n-result :status="answers.every(a => a.right) ? 'success' : 'info'" :title="`${answers.filter(a => a.right).length} of ${answers.length} correct`"
                                    description="More ayahs from every chapter are in Practice.">
                                    <template #footer>
                                        <n-space justify="center">
                                            <n-button @click="newSpot">Try again</n-button>
                                            <router-link :to="`/practice?tab=spot&study=${spotSet}`"><n-button type="primary" secondary>Practise them all</n-button></router-link>
                                        </n-space>
                                    </template>
                                </n-result>
                            </template>
                        </quiz-runner>
                    </n-tab-pane>
                    <n-tab-pane name="quiz" tab="Lesson check">
                        <quiz-runner :questions="content.quiz" @finish="finishQuiz">
                            <template #result="{ restart }">
                                <n-result
                                    :status="result?.passed ? 'success' : 'warning'"
                                    :title="`You answered ${result?.right} of ${result?.total} correctly`"
                                    :description="result?.passed ? 'Well done. This lesson is complete.' : result?.done ? 'This lesson is already complete from an earlier attempt.' : `You need ${PASS_MARK * 100}% to complete it. Review the lesson and try again.`"
                                >
                                    <template #footer>
                                        <n-space justify="center">
                                            <router-link v-if="checkpointReady" :to="`/checkpoint/${lesson.level.id}`">
                                                <n-button type="primary">Take the level checkpoint</n-button>
                                            </router-link>
                                            <router-link v-if="result?.done && nextLesson" :to="`/learn/${nextLesson.id}`">
                                                <n-button :type="checkpointReady ? 'default' : 'primary'">Next: {{ nextLesson.title }}</n-button>
                                            </router-link>
                                            <n-button :type="result?.done ? 'default' : 'primary'" @click="restart(); result = null">Try again</n-button>
                                        </n-space>
                                    </template>
                                </n-result>
                            </template>
                        </quiz-runner>
                    </n-tab-pane>
                </n-tabs>
            </n-card>

            <sign-in-prompt v-if="record.done" />

            <nav class="lesson-nav">
                <router-link v-if="previousLesson" :to="`/learn/${previousLesson.id}`">
                    <n-button quaternary><template #icon><n-icon><arrow-back /></n-icon></template>{{ previousLesson.title }}</n-button>
                </router-link>
                <span v-else />
                <router-link v-if="nextLesson" :to="`/learn/${nextLesson.id}`">
                    <n-button quaternary icon-placement="right"><template #icon><n-icon><arrow-forward /></n-icon></template>{{ nextLesson.title }}</n-button>
                </router-link>
            </nav>
        </div>

        <aside class="lesson-aside">
            <n-card size="small" :title="levelName(lesson.level)">
                <ol class="aside-list">
                    <li v-for="item in siblings" :key="item.id">
                        <router-link :to="`/learn/${item.id}`" :class="{ current: item.id === lesson.id }">
                            <n-icon :class="{ ok: progress.lessons[item.id]?.done }">
                                <checkmark-circle v-if="progress.lessons[item.id]?.done" /><ellipse-outline v-else />
                            </n-icon>
                            <span v-html="label(item.title)" />
                        </router-link>
                    </li>
                </ol>
            </n-card>
        </aside>
    </div>
</template>

<style scoped>
.lesson-layout { display: grid; grid-template-columns: minmax(0, 1fr) 17rem; gap: 1.5rem; align-items: start; }
.crumbs { margin-bottom: 1rem; }
.crumbs a { color: inherit; text-decoration: none; }
.section-card { margin-top: 1.25rem; }
.note { margin: .6rem 0 .9rem; font-size: .9rem; }
.parse-note { margin-top: 1.25rem; }
.ayah-chips { display: flex; flex-wrap: wrap; gap: .5rem; }
.practice-q :deep(bdi) { font-family: var(--font-ar); font-size: 1.25em; }
.practice-link { display: inline-block; margin-top: .75rem; }
.lesson-nav { display: flex; justify-content: space-between; gap: 1rem; margin-top: 1.5rem; }
.lesson-nav a { text-decoration: none; }
.lesson-aside { position: sticky; top: 80px; }
.aside-list { list-style: none; margin: 0; padding: 0; }
.aside-list a { display: flex; align-items: center; gap: .5rem; padding: .4rem .3rem; border-radius: 8px; color: var(--ink-2); text-decoration: none; font-size: .9rem; line-height: 1.35; }
.aside-list a:hover { background: var(--surface-2); }
.aside-list a.current { background: var(--brand-soft); color: var(--ink); font-weight: 600; }
.aside-list .n-icon { flex: none; color: var(--ink-3); }
.aside-list .n-icon.ok { color: var(--right); }
@media (max-width: 1000px) {
    .lesson-layout { grid-template-columns: minmax(0, 1fr); }
    .lesson-aside { position: static; }
}
</style>

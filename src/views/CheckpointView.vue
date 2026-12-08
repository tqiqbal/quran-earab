<script setup>
import { computed, ref, watch } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';
import { NCard, NButton, NResult, NSkeleton, NAlert, NSpace, NTag, NIcon } from 'naive-ui';
import { TrophyOutline, ArrowBack } from '@vicons/ionicons5';
import { loadCurriculum, curriculum, buildCheckpoint, hasCheckpoint, levelName, label } from '../lib/course.js';
import { progress, recordCheckpoint, PASS_MARK } from '../store/progress.js';
import QuizRunner from '../components/QuizRunner.vue';

const route = useRoute();
const router = useRouter();
const questions = ref([]);
const started = ref(false);
const failed = ref(false);
const round = ref(0);
const outcome = ref(null);

const level = computed(() => curriculum.value?.levels.find(item => item.id === Number(route.params.level)));
const record = computed(() => progress.levels[level.value?.id] || null);
const lessonsDone = computed(() => level.value ? level.value.lessons.filter(lesson => progress.lessons[lesson.id]?.done).length : 0);
const titles = computed(() => Object.fromEntries((level.value?.lessons || []).map(lesson => [lesson.id, lesson.title])));
const passPercent = Math.round(PASS_MARK * 100);
const needed = computed(() => Math.ceil(questions.value.length * PASS_MARK));
const dateText = iso => new Date(iso).toLocaleDateString(undefined, { dateStyle: 'medium' });

async function load() {
    failed.value = false;
    try {
        await loadCurriculum();
        if (!level.value || !hasCheckpoint(level.value)) return router.replace('/learn');
        document.title = `${levelName(level.value)} checkpoint | Bayān`;
        questions.value = await buildCheckpoint(level.value);
    } catch {
        failed.value = true;
    }
}
watch(() => route.params.level, () => { started.value = false; outcome.value = null; load(); }, { immediate: true });

async function start() {
    if (outcome.value) questions.value = await buildCheckpoint(level.value);
    outcome.value = null;
    started.value = true;
    round.value += 1;
    window.scrollTo({ top: 0 });
}

function finish(answers) {
    const right = answers.filter(answer => answer.right).length;
    const firstPass = !record.value?.passed;
    const saved = recordCheckpoint(level.value.id, answers);
    // Lessons behind the missed questions, most missed first.
    const misses = {};
    for (const answer of answers) if (!answer.right) misses[questions.value[answer.index].lesson] = (misses[questions.value[answer.index].lesson] || 0) + 1;
    outcome.value = {
        right,
        total: answers.length,
        passed: right / answers.length >= PASS_MARK,
        newlyMastered: firstPass && saved.passed,
        revisit: Object.entries(misses).sort((a, b) => b[1] - a[1]).map(([id, count]) => ({ id, count }))
    };
}
</script>

<template>
    <div>
        <n-result v-if="failed" status="warning" title="The checkpoint could not load" description="Check your connection and try again.">
            <template #footer><n-button @click="load">Retry</n-button></template>
        </n-result>
        <n-skeleton v-else-if="!level || !questions.length" height="320px" :sharp="false" />

        <template v-else>
            <router-link :to="`/learn?level=${level.id}`" class="back">
                <n-button quaternary size="small"><template #icon><n-icon><arrow-back /></n-icon></template>{{ levelName(level) }}</n-button>
            </router-link>
            <header class="page-head">
                <p class="kicker">Level checkpoint</p>
                <h1 v-html="label(level.title)" />
                <p>{{ questions.length }} questions drawn from all {{ level.lessons.length }} lessons of {{ levelName(level) }}. Score {{ passPercent }}% ({{ needed }} of {{ questions.length }}) to master the level. Each attempt draws a new set.</p>
            </header>

            <n-card v-if="!started">
                <n-space vertical size="large">
                    <div v-if="record?.passed" class="mastered">
                        <n-icon size="28"><trophy-outline /></n-icon>
                        <div>
                            <strong>Mastered</strong> on {{ dateText(record.at) }}
                            <div class="muted">Best score {{ Math.round(record.best * 100) }}% over {{ record.tries }} attempt{{ record.tries === 1 ? '' : 's' }}. You can take it again for practice.</div>
                        </div>
                    </div>
                    <p v-else-if="record" class="muted">Best so far {{ Math.round(record.best * 100) }}% over {{ record.tries }} attempt{{ record.tries === 1 ? '' : 's' }}.</p>
                    <n-alert v-if="lessonsDone < level.lessons.length" type="info" :show-icon="true">
                        You have completed {{ lessonsDone }} of {{ level.lessons.length }} lessons in this level. You can take the test now, but it covers every lesson.
                    </n-alert>
                    <div>
                        <n-button type="primary" size="large" @click="start">{{ record ? 'Take it again' : 'Start the checkpoint' }}</n-button>
                    </div>
                    <p class="muted small">Questions you miss join your review list.</p>
                </n-space>
            </n-card>

            <n-card v-else>
                <quiz-runner :key="round" :questions="questions" @finish="finish">
                    <template #result>
                        <n-result v-if="outcome" :status="outcome.passed ? 'success' : 'info'"
                            :title="`${outcome.right} of ${outcome.total} correct`"
                            :description="outcome.newlyMastered ? `Level mastered. ${levelName(level)} is complete.` : outcome.passed ? 'Passed again.' : `${needed} are needed to master the level. Revisit the lessons below and try again.`">
                            <template v-if="outcome.newlyMastered" #icon><n-icon size="72" class="trophy"><trophy-outline /></n-icon></template>
                            <template #footer>
                                <div v-if="outcome.revisit.length" class="revisit">
                                    <p class="muted">Missed questions came from:</p>
                                    <router-link v-for="item in outcome.revisit" :key="item.id" :to="`/learn/${item.id}`" class="revisit-row">
                                        <span v-html="label(titles[item.id])" />
                                        <n-tag size="small" round :bordered="false" type="warning">{{ item.count }} missed</n-tag>
                                    </router-link>
                                </div>
                                <n-space justify="center">
                                    <n-button type="primary" @click="start">Try a new set</n-button>
                                    <router-link :to="`/learn?level=${level.id}`"><n-button>Back to the course</n-button></router-link>
                                </n-space>
                            </template>
                        </n-result>
                    </template>
                </quiz-runner>
            </n-card>
        </template>
    </div>
</template>

<style scoped>
.back { display: inline-block; margin-bottom: .5rem; }
.mastered { display: flex; align-items: center; gap: .85rem; padding: .85rem 1rem; border-radius: 12px; background: var(--brand-soft); color: var(--ink); }
.mastered .n-icon { color: var(--brand); flex: none; }
.small { font-size: .85rem; margin: 0; }
.trophy { color: var(--brand); }
.revisit { max-width: 28rem; margin: 0 auto 1.25rem; text-align: left; }
.revisit-row { display: flex; justify-content: space-between; align-items: center; gap: .75rem; padding: .55rem .25rem; border-top: 1px solid var(--line); color: var(--ink); text-decoration: none; }
.revisit-row:hover { color: var(--brand); }
</style>

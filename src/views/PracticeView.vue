<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import { RouterLink, useRoute } from 'vue-router';
import { NCard, NTabs, NTabPane, NButton, NSpace, NResult, NSelect, NEmpty, NSkeleton, NRadioGroup, NRadioButton, NTag } from 'naive-ui';
import { loadAllContent, loadDrills, loadSpotDrills, loadGlossary, spotQuestion, termQuestion, termKey, shuffle, curriculum, SPOT_SETS, TERM_PREFIX, drillKind } from '../lib/course.js';
import { progress, recordReview, recordDrill, review, REVIEW_DAYS } from '../store/progress.js';
import QuizRunner from '../components/QuizRunner.vue';
import DrillRunner from '../components/DrillRunner.vue';

const content = ref(null);
const drillData = ref(null);
const spotData = ref({});
const glossary = ref([]);
const failed = ref(false);
const route = useRoute();
const tab = ref(['review', 'mixed', 'terms', 'spot', 'drills'].includes(route.query.tab) ? route.query.tab : 'review');

async function load() {
    failed.value = false;
    try {
        let nahw, balaghah, terms, all;
        [all, drillData.value, nahw, balaghah, terms] = await Promise.all([loadAllContent(), loadDrills(), loadSpotDrills('nahw'), loadSpotDrills('balaghah'), loadGlossary()]);
        spotData.value = { nahw, balaghah };
        glossary.value = terms;
        content.value = all;
    } catch {
        failed.value = true;
    }
}
onMounted(load);

const titles = computed(() => Object.fromEntries((curriculum.value?.levels || []).flatMap(level => level.lessons.map(lesson => [lesson.id, lesson.title]))));
const levelOf = computed(() => Object.fromEntries((curriculum.value?.levels || []).flatMap(level => level.lessons.map(lesson => [lesson.id, level.id]))));

const question = key => {
    if (key.startsWith(TERM_PREFIX)) {
        const term = glossary.value.find(item => termKey(item) === key);
        return term && termQuestion(term, glossary.value, Math.random() < 0.5 ? 'ar' : 'en');
    }
    const set = Object.keys(SPOT_SETS).find(name => key.startsWith(SPOT_SETS[name].prefix));
    if (set) {
        const data = spotData.value[set];
        const item = data?.drills.find(drill => SPOT_SETS[set].prefix + drill.id === key);
        return item && spotQuestion(item, data, set);
    }
    const [lesson, index] = key.split('#');
    const item = content.value?.[lesson]?.quiz?.[Number(index)];
    return item && { ...item, ref: key, lesson };
};

/* ---------- spaced review: questions and spot drills that are due ---------- */
const reviewSet = ref([]);
const reviewRound = ref(0);
const dueCount = computed(() => review.value.due.length);
const dateLabel = day => new Date(`${day}T12:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
const laterText = computed(() => review.value.later
    ? `${review.value.later} more scheduled, the next on ${dateLabel(review.value.next)}.`
    : '');
const gaps = REVIEW_DAYS.join(', ');
function startReview() {
    reviewSet.value = shuffle(review.value.due.map(question).filter(Boolean)).slice(0, 10);
    reviewRound.value += 1;
}
// Once every lesson and drill file has loaded, drop review keys whose question no longer exists in the course.
watch(content, value => {
    if (!value) return;
    for (const key of Object.keys(progress.missed)) if (!question(key)) delete progress.missed[key];
    startReview();
});

/* ---------- mixed quiz ---------- */
const scope = ref('done');
const mixedLevel = ref(null);
const mixedSet = ref([]);
const levelOptions = computed(() => (curriculum.value?.levels || []).filter(level => level.track !== 'Iʿrab').map(level => ({ label: `${level.track} ${level.number ?? level.id}: ${level.title}`, value: level.id })));
const mixedPool = computed(() => {
    if (!content.value) return [];
    return Object.entries(content.value).filter(([id, lesson]) => {
        if (!lesson.quiz) return false;
        if (scope.value === 'done') return progress.lessons[id]?.done;
        if (scope.value === 'level') return levelOf.value[id] === mixedLevel.value;
        return true;
    }).flatMap(([id, lesson]) => lesson.quiz.map((_, index) => `${id}#${index}`));
});
function startMixed() {
    mixedSet.value = shuffle(mixedPool.value).slice(0, 10).map(question);
}

/* ---------- drills ---------- */
const drillTopic = ref('all');
const topicOptions = computed(() => [
    { label: 'All topics', value: 'all' },
    { label: 'Weak verbs only', value: 'weak' },
    ...Object.entries(drillData.value?.topics || {}).map(([value, label]) => ({ label, value }))
]);
const drillItems = computed(() => {
    const all = drillData.value?.drills || [];
    if (drillTopic.value === 'all') return all;
    if (drillTopic.value === 'weak') return all.filter(drill => ['initial', 'hollow', 'final', 'double'].includes(drill.topic));
    return all.filter(drill => drill.topic === drillTopic.value);
});
const drillStats = computed(() => {
    const entries = Object.entries(progress.drills).filter(([id]) => drillKind(id) === 'sarf').map(([, entry]) => entry);
    return { tried: entries.length, mastered: entries.filter(entry => entry.last).length };
});

/* ---------- glossary term cards ---------- */
const termScope = ref(route.query.area ? 'all' : 'done');
const termArea = ref(route.query.area || 'all');
const termDirection = ref('ar');
const termSet = ref([]);
const termRound = ref(0);
const areaOptions = computed(() => [
    { label: 'All areas', value: 'all' },
    ...[...new Set(glossary.value.map(term => term.area))].map(area => ({ label: area, value: area }))
]);
const termPool = computed(() => glossary.value.filter(term =>
    (termScope.value === 'all' || progress.lessons[term.lesson]?.done) &&
    (termArea.value === 'all' || term.area === termArea.value)));
function startTerms() {
    termSet.value = shuffle(termPool.value).slice(0, 10).map(term =>
        termQuestion(term, glossary.value, termDirection.value === 'mixed' ? (Math.random() < 0.5 ? 'ar' : 'en') : termDirection.value));
    termRound.value += 1;
}
watch([glossary, termScope, termArea, termDirection], startTerms);

/* ---------- spot drills: Nahw roles and Balāghah devices ---------- */
const spotStudy = ref(SPOT_SETS[route.query.study] ? route.query.study : 'nahw');
const spotBranch = ref('all');
const spotCurrent = computed(() => spotData.value[spotStudy.value]);
const spotSet = ref([]);
const spotRound = ref(0);
const branchOptions = computed(() => [
    { label: 'All three branches', value: 'all' },
    ...Object.entries(spotCurrent.value?.branches || {}).map(([value, label]) => ({ label, value }))
]);
const spotItems = computed(() => (spotCurrent.value?.drills || [])
    .filter(item => spotBranch.value === 'all' || spotCurrent.value.labels[item.label].branch === spotBranch.value));
function startSpot() {
    spotSet.value = shuffle(spotItems.value).slice(0, 10).map(item => spotQuestion(item, spotCurrent.value, spotStudy.value));
    spotRound.value += 1;
}
watch(spotStudy, () => { spotBranch.value = 'all'; });
watch([spotCurrent, spotBranch], () => { if (spotCurrent.value) startSpot(); });

</script>

<template>
    <div>
        <header class="page-head">
            <p class="kicker">Practice</p>
            <h1>Practise and review</h1>
            <p>Questions, terms and spot drills you miss come back here on a schedule, until you know them. Mix questions from across the course, test yourself on the glossary terms, spot roles and devices in ayahs, or write Sarf forms by hand.</p>
        </header>

        <n-result v-if="failed" status="warning" title="Practice could not load">
            <template #footer><n-button @click="load">Retry</n-button></template>
        </n-result>
        <n-skeleton v-else-if="!content" height="320px" :sharp="false" />

        <n-card v-else>
            <n-tabs v-model:value="tab" type="line" animated>
                <n-tab-pane name="review">
                    <template #tab>Review <n-tag v-if="dueCount" size="small" round type="warning" :bordered="false" style="margin-inline-start: .4rem">{{ dueCount }}</n-tag></template>
                    <n-empty v-if="!reviewSet.length" :description="review.total ? `Nothing due today. ${laterText}` : 'Nothing to review. Questions, terms and spot drills you miss will collect here.'" style="padding: 2rem 0">
                        <template #extra><router-link to="/learn"><n-button>Go to the course</n-button></router-link></template>
                    </n-empty>
                    <template v-else>
                        <p class="muted hint">{{ dueCount }} due today. {{ laterText }} Answer correctly and a question comes back after {{ gaps }} days, then it is retired; a miss starts it over.</p>
                        <quiz-runner :key="reviewRound" :questions="reviewSet" @answer="answer => recordReview(answer.ref, answer.right)">
                            <template #result="{ answers }">
                                <n-result status="success" :title="`${answers.filter(a => a.right).length} of ${answers.length} correct`"
                                    :description="dueCount ? `${dueCount} still due today.` : `Nothing else is due today. ${laterText}`">
                                    <template #footer>
                                        <n-button v-if="dueCount" type="primary" @click="startReview">Review more</n-button>
                                    </template>
                                </n-result>
                            </template>
                        </quiz-runner>
                    </template>
                </n-tab-pane>

                <n-tab-pane name="mixed" tab="Mixed quiz">
                    <template v-if="!mixedSet.length">
                        <p class="muted hint">Ten questions drawn at random.</p>
                        <n-space vertical>
                            <n-radio-group v-model:value="scope">
                                <n-radio-button value="done">Completed lessons</n-radio-button>
                                <n-radio-button value="level">One level</n-radio-button>
                                <n-radio-button value="all">Whole course</n-radio-button>
                            </n-radio-group>
                            <n-select v-if="scope === 'level'" v-model:value="mixedLevel" :options="levelOptions" placeholder="Choose a level" style="max-width: 22rem" />
                            <p class="muted">{{ mixedPool.length }} questions available</p>
                            <n-button type="primary" :disabled="!mixedPool.length" @click="startMixed">Start quiz</n-button>
                        </n-space>
                    </template>
                    <quiz-runner v-else :questions="mixedSet" @answer="answer => !answer.right && recordReview(answer.ref, false)">
                        <template #result="{ answers }">
                            <n-result :status="answers.filter(a => a.right).length >= 8 ? 'success' : 'info'" :title="`${answers.filter(a => a.right).length} of ${answers.length} correct`"
                                description="Questions you missed were added to your review list.">
                                <template #footer>
                                    <n-space justify="center">
                                        <n-button type="primary" @click="startMixed">Another round</n-button>
                                        <n-button @click="mixedSet = []">Change scope</n-button>
                                    </n-space>
                                </template>
                            </n-result>
                        </template>
                    </quiz-runner>
                </n-tab-pane>

                <n-tab-pane name="terms" tab="Terms">
                    <n-space vertical class="drill-bar">
                        <n-space align="center" size="small">
                            <span class="muted">Answer with</span>
                            <n-radio-group v-model:value="termDirection">
                                <n-radio-button value="ar">Meaning</n-radio-button>
                                <n-radio-button value="en">Arabic term</n-radio-button>
                                <n-radio-button value="mixed">Both</n-radio-button>
                            </n-radio-group>
                        </n-space>
                        <n-radio-group v-model:value="termScope">
                            <n-radio-button value="done">From completed lessons</n-radio-button>
                            <n-radio-button value="all">All terms</n-radio-button>
                        </n-radio-group>
                        <n-space align="center" justify="space-between">
                            <n-select v-model:value="termArea" :options="areaOptions" style="width: 18rem; max-width: 100%" />
                            <span class="muted">{{ termPool.length }} term{{ termPool.length === 1 ? '' : 's' }}</span>
                        </n-space>
                    </n-space>
                    <n-empty v-if="!termSet.length" :description="termScope === 'done' ? 'No terms yet from the lessons you have completed. Choose All terms, or finish a lesson first.' : 'No terms in this area.'" style="padding: 2rem 0">
                        <template #extra><n-button v-if="termScope === 'done'" @click="termScope = 'all'">Show all terms</n-button></template>
                    </n-empty>
                    <template v-else>
                        <p class="muted hint">Ten glossary terms at a time. Terms you miss join your review list.</p>
                        <quiz-runner :key="termRound" :questions="termSet" @answer="answer => recordDrill(answer.ref, answer.right)">
                            <template #result="{ answers }">
                                <n-result :status="answers.filter(a => a.right).length >= 8 ? 'success' : 'info'" :title="`${answers.filter(a => a.right).length} of ${answers.length} correct`"
                                    :description="answers.some(a => !a.right) ? 'The terms you missed are in Review, due today.' : 'Every term right.'">
                                    <template #footer>
                                        <n-space justify="center">
                                            <n-button type="primary" @click="startTerms">Another round</n-button>
                                            <router-link to="/glossary"><n-button>Open the glossary</n-button></router-link>
                                        </n-space>
                                    </template>
                                </n-result>
                            </template>
                        </quiz-runner>
                    </template>
                </n-tab-pane>

                <n-tab-pane name="spot" tab="Spot drills">
                    <n-radio-group v-model:value="spotStudy" class="drill-bar">
                        <n-radio-button v-for="(set, key) in SPOT_SETS" :key="key" :value="key">{{ set.name }}</n-radio-button>
                    </n-radio-group>
                    <n-space align="center" justify="space-between" class="drill-bar">
                        <n-select v-model:value="spotBranch" :options="branchOptions" style="width: 18rem; max-width: 100%" />
                        <span class="muted">{{ spotItems.length }} ayahs</span>
                    </n-space>
                    <p class="muted hint">{{ spotStudy === 'nahw' ? 'Name the role of the marked word.' : 'Read the ayah and name the Balāghah device.' }} The choices come from the same branch.</p>
                    <quiz-runner :key="spotRound" :questions="spotSet" @answer="answer => recordDrill(answer.ref, answer.right)">
                        <template #result="{ answers }">
                            <n-result :status="answers.filter(a => a.right).length >= 8 ? 'success' : 'info'" :title="`${answers.filter(a => a.right).length} of ${answers.length} correct`"
                                :description="`Each answer counts towards your ${SPOT_SETS[spotStudy].track} drill accuracy.`">
                                <template #footer><n-button type="primary" @click="startSpot">Another round</n-button></template>
                            </n-result>
                        </template>
                    </quiz-runner>
                </n-tab-pane>

                <n-tab-pane name="drills" tab="Sarf drills">
                    <n-space align="center" justify="space-between" class="drill-bar">
                        <n-select v-model:value="drillTopic" :options="topicOptions" style="width: 16rem" />
                        <span class="muted">{{ drillStats.mastered }} of {{ drillData.drills.length }} forms answered correctly last time</span>
                    </n-space>
                    <drill-runner :key="drillTopic" :drills="drillItems" :topics="drillData.topics" />
                </n-tab-pane>
            </n-tabs>
        </n-card>
    </div>
</template>

<style scoped>
.hint { margin: .25rem 0 1rem; font-size: .9rem; }
.drill-bar { margin-bottom: 1rem; }
</style>

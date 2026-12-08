<script setup>
import { computed, ref, watch } from 'vue';
import { RouterLink, useRoute, useRouter } from 'vue-router';
import { NCollapse, NCollapseItem, NProgress, NIcon, NTag, NButton, NResult, NSkeleton, NTabs, NTabPane } from 'naive-ui';
import { CheckmarkCircle, EllipseOutline, PlayCircleOutline, TrophyOutline, RibbonOutline } from '@vicons/ionicons5';
import { useCourse } from '../lib/useCourse.js';
import { label, hasCheckpoint, CHECKPOINT_SIZE } from '../lib/course.js';
import { progress } from '../store/progress.js';

const route = useRoute();
const router = useRouter();
const { tracks, levels, lessons, doneCount, next, error, reload, loaded } = useCourse();
const expanded = ref([]);
const active = ref('reading');

// The tab comes from ?track=, else from ?level=, else from where the learner is up to.
watch([loaded, () => route.query.track, () => route.query.level], () => {
    if (!loaded.value) return;
    const wanted = Number(route.query.level);
    const level = levels.value.find(item => item.id === wanted);
    const fromQuery = tracks.value.find(track => track.id === route.query.track);
    const track = fromQuery || tracks.value.find(item => item.name === level?.track)
        || tracks.value.find(item => item.name === next.value?.level.track) || tracks.value[0];
    if (!track) return;
    active.value = track.id;
    const open = level && level.track === track.name ? level.id : track.next?.level.id || track.levels[0]?.id;
    expanded.value = [open];
    if (level) setTimeout(() => document.getElementById(`level-${wanted}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
}, { immediate: true });

const choose = id => router.replace({ query: { track: id } });
const percent = computed(() => lessons.value.length ? Math.round(doneCount.value / lessons.value.length * 100) : 0);
</script>

<template>
    <div>
        <header class="page-head course-head">
            <div>
                <p class="kicker">Course</p>
                <h1>From the alphabet to Iʿrab</h1>
                <p>Five separate studies: Reading, then Nahw, Sarf and Balāghah, each following its own book chapter by chapter, and Iʿrab to put them together. Every lesson ends with a five-question check; score 80% to complete it. Many lessons add Quranic practice questions, Sarf lessons add writing drills, Iʿrab passages are completed by studying each ayah, and each level ends with a checkpoint test that marks it mastered.</p>
            </div>
            <div class="course-ring">
                <n-progress type="circle" :percentage="percent" :stroke-width="9" style="width: 110px" />
                <span class="muted">{{ doneCount }} of {{ lessons.length }} lessons</span>
            </div>
        </header>

        <n-result v-if="error" status="warning" title="The course could not load" description="Check your connection and try again.">
            <template #footer><n-button @click="reload">Retry</n-button></template>
        </n-result>
        <div v-else-if="!loaded"><n-skeleton v-for="i in 4" :key="i" height="88px" style="margin-bottom: 12px" :sharp="false" /></div>

        <n-tabs v-else :value="active" type="line" size="large" animated class="tracks" @update:value="choose">
            <n-tab-pane v-for="track in tracks" :key="track.id" :name="track.id" :tab="track.name" display-directive="show">
                <div class="track-head">
                    <div>
                        <h2>{{ track.name }} <span class="track-ar" lang="ar" dir="rtl">{{ track.arabic }}</span></h2>
                        <p class="level-summary">{{ track.summary }}</p>
                    </div>
                    <div class="track-meta">
                        <span class="muted">{{ track.levels.length }} level{{ track.levels.length === 1 ? '' : 's' }} · {{ track.done }}/{{ track.total }} lessons</span>
                        <n-progress type="line" :percentage="track.percent" :height="6" :show-indicator="false" />
                    </div>
                </div>

                <n-collapse v-model:expanded-names="expanded" display-directive="show" class="levels">
                    <n-collapse-item v-for="level in track.levels" :id="`level-${level.id}`" :key="level.id" :name="level.id" class="level">
                        <template #header>
                            <div class="level-header">
                                <span class="level-num">{{ level.number }}</span>
                                <div>
                                    <div class="level-title">{{ level.title }}</div>
                                    <n-progress type="line" :percentage="level.percent" :height="5" :show-indicator="false" class="level-bar" />
                                </div>
                            </div>
                        </template>
                        <template #header-extra>
                            <n-tag v-if="progress.levels[level.id]?.passed" type="success" size="small" round :bordered="false" class="mastered-tag" title="Level mastered">
                                <template #icon><n-icon><trophy-outline /></n-icon></template><span class="mastered-text">Mastered</span>
                            </n-tag>
                            <span class="level-ar" lang="ar" dir="rtl">{{ level.arabic }}</span>
                            <span class="muted level-count">{{ level.done }}/{{ level.total }}</span>
                        </template>
                        <p class="level-summary" v-html="label(level.summary)" />
                        <ol class="lesson-list">
                            <li v-for="(lesson, index) in level.lessons" :key="lesson.id">
                                <router-link :to="`/learn/${lesson.id}`" class="lesson-row" :class="{ done: lesson.done, next: track.next?.id === lesson.id }">
                                    <n-icon size="24" class="status">
                                        <checkmark-circle v-if="lesson.done" />
                                        <play-circle-outline v-else-if="track.next?.id === lesson.id" />
                                        <ellipse-outline v-else />
                                    </n-icon>
                                    <span class="lesson-main">
                                        <span class="lesson-title" v-html="`${index + 1}. ${label(lesson.title)}`" />
                                        <span class="lesson-summary" v-html="label(lesson.summary)" />
                                    </span>
                                    <span class="lesson-meta">
                                        <template v-if="lesson.best !== undefined">Best {{ Math.round(lesson.best * 100) }}%</template>
                                        <n-tag v-else-if="track.next?.id === lesson.id" type="primary" size="small" round>Up next</n-tag>
                                    </span>
                                </router-link>
                            </li>
                        </ol>
                        <router-link v-if="hasCheckpoint(level)" :to="`/checkpoint/${level.id}`" class="lesson-row checkpoint-row"
                            :class="{ done: progress.levels[level.id]?.passed, next: level.done === level.total && !progress.levels[level.id]?.passed }">
                            <n-icon size="24" class="status">
                                <trophy-outline v-if="progress.levels[level.id]?.passed" />
                                <ribbon-outline v-else />
                            </n-icon>
                            <span class="lesson-main">
                                <span class="lesson-title">Level checkpoint</span>
                                <span class="lesson-summary">{{ CHECKPOINT_SIZE }} questions from the whole level. Score 80% to master it.</span>
                            </span>
                            <span class="lesson-meta">
                                <template v-if="progress.levels[level.id]">Best {{ Math.round(progress.levels[level.id].best * 100) }}%</template>
                                <n-tag v-else-if="level.done === level.total" type="primary" size="small" round>Ready</n-tag>
                            </span>
                        </router-link>
                    </n-collapse-item>
                </n-collapse>
            </n-tab-pane>
        </n-tabs>
    </div>
</template>

<style scoped>
.tracks :deep(.n-tabs-nav) { margin-bottom: 1rem; }
.track-head { display: flex; justify-content: space-between; gap: 1.5rem; align-items: flex-end; margin-bottom: 1rem; }
.track-head h2 { font: 500 1.5rem var(--font-display); margin: 0; display: flex; align-items: baseline; gap: .75rem; flex-wrap: wrap; }
.track-ar { font-family: var(--font-ar); font-size: 1.3rem; color: var(--ink-2); }
.track-meta { display: grid; gap: .35rem; min-width: 12rem; font-size: .85rem; }
@media (max-width: 800px) { .track-head { flex-direction: column; align-items: stretch; } .track-meta { min-width: 0; } }
.course-head { display: flex; justify-content: space-between; gap: 2rem; align-items: center; }
.course-ring { display: grid; justify-items: center; gap: .4rem; font-size: .85rem; flex: none; }
.levels :deep(.n-collapse-item) { margin: 0 0 .85rem !important; padding: .9rem 1.1rem; border: 1px solid var(--line); border-radius: 14px; background: var(--surface); }
.levels :deep(.n-collapse-item__header) { padding-top: 0 !important; }
.level-header { display: flex; align-items: center; gap: .9rem; min-width: 0; }
.level-num { display: grid; place-items: center; flex: none; width: 2.3rem; height: 2.3rem; border-radius: 50%; background: var(--brand-soft); color: var(--brand); font-weight: 700; }
.level-title { display: flex; align-items: center; gap: .5rem; font: 500 1.2rem var(--font-display); color: var(--ink); }
.level-bar { width: min(14rem, 40vw); margin-top: .35rem; }
.level-ar { color: var(--accent); font: 1.3rem var(--font-ar); margin-right: .8rem; }
.level-count { font-size: .85rem; white-space: nowrap; }
.level-summary { color: var(--ink-2); margin: .25rem 0 .75rem; max-width: 48rem; line-height: 1.6; }
.lesson-list { list-style: none; margin: 0; padding: 0; }
.lesson-row {
    display: flex;
    align-items: center;
    gap: .85rem;
    padding: .7rem .6rem;
    border-radius: 10px;
    color: inherit;
    text-decoration: none;
}
.lesson-row:hover { background: var(--surface-2); }
.lesson-row.next { background: var(--brand-soft); }
.status { color: var(--ink-3); flex: none; }
.done .status { color: var(--right); }
.next .status { color: var(--brand); }
.lesson-main { display: grid; flex: 1; min-width: 0; }
.lesson-title { font-weight: 600; color: var(--ink); }
.lesson-summary { color: var(--ink-3); font-size: .875rem; }
.lesson-meta { flex: none; color: var(--ink-3); font-size: .85rem; }
.checkpoint-row { margin-top: .35rem; border-top: 1px dashed var(--line); border-radius: 0 0 10px 10px; }
.mastered-tag { margin-right: .6rem; }
@media (max-width: 800px) {
    .course-head { flex-direction: column; align-items: flex-start; }
    .course-ring { display: none; }
    .level-ar { display: none; }
    .mastered-tag { margin-right: .3rem; }
    .mastered-text { display: none; }
}
</style>

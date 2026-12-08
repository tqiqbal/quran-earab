<script setup>
/* Typed conjugation drills: the learner writes the Arabic form. */
import { computed, nextTick, ref, watch } from 'vue';
import { NInput, NButton, NSpace, NAlert, NResult, NTag, NProgress } from 'naive-ui';
import { spelling, shuffle, rich } from '../lib/course.js';
import { recordDrill } from '../store/progress.js';
import ArabicKeyboard from './ArabicKeyboard.vue';

const props = defineProps({ drills: { type: Array, required: true }, topics: { type: Object, default: () => ({}) } });

const queue = ref([]);
const position = ref(0);
const draft = ref('');
const state = ref('ask'); // ask | right | wrong | revealed
const results = ref([]);
const input = ref(null);
const showKeys = ref(false);

const current = computed(() => queue.value[position.value]);
const done = computed(() => position.value >= queue.value.length);
const score = computed(() => results.value.filter(Boolean).length);

function start(items = props.drills) {
    queue.value = shuffle(items);
    position.value = 0;
    results.value = [];
    reset();
}

function reset() {
    draft.value = '';
    state.value = 'ask';
    // Focus without jumping the page to the drill.
    nextTick(() => input.value?.$el?.querySelector('input')?.focus({ preventScroll: true }));
}

function check() {
    if (state.value !== 'ask' && state.value !== 'wrong') return;
    if (!draft.value.trim()) return;
    const right = spelling(draft.value) === spelling(current.value.answer);
    if (state.value === 'ask') {
        recordDrill(current.value.id, right);
        results.value[position.value] = right;
    }
    state.value = right ? 'right' : 'wrong';
}

function reveal() {
    if (results.value[position.value] === undefined) {
        recordDrill(current.value.id, false);
        results.value[position.value] = false;
    }
    state.value = 'revealed';
}

function next() {
    position.value += 1;
    reset();
}

function retryMissed() {
    start(queue.value.filter((_, index) => !results.value[index]));
}

watch(() => props.drills, () => start(), { immediate: true });
</script>

<template>
    <div class="drill">
        <template v-if="!done && current">
            <div class="drill-meta">
                <n-tag size="small" round :bordered="false">{{ topics[current.topic] || current.topic }}</n-tag>
                <span class="muted">{{ position + 1 }} / {{ queue.length }}</span>
            </div>
            <n-progress type="line" :percentage="Math.round(position / queue.length * 100)" :show-indicator="false" :height="5" />
            <p class="drill-stem ar-big" lang="ar" dir="rtl">{{ current.stem }}</p>
            <p class="drill-prompt">{{ current.prompt }}</p>
            <form @submit.prevent="state === 'right' || state === 'revealed' ? next() : check()">
                <n-input
                    ref="input"
                    v-model:value="draft"
                    size="large"
                    placeholder="اكتب الجواب"
                    :input-props="{ lang: 'ar', dir: 'rtl', autocomplete: 'off', spellcheck: false, 'aria-label': 'Your answer in Arabic' }"
                    :disabled="state === 'right' || state === 'revealed'"
                    class="drill-input"
                />
                <n-button text size="small" class="keys-toggle" @click="showKeys = !showKeys">
                    {{ showKeys ? 'Hide' : 'Show' }} Arabic keyboard
                </n-button>
                <arabic-keyboard v-if="showKeys" v-model="draft" />
                <n-alert v-if="state === 'wrong'" type="warning" style="margin-top: .75rem">
                    Not yet. Check which letters this form keeps, drops or adds, then try again.
                </n-alert>
                <n-alert v-else-if="state === 'right' || state === 'revealed'" :type="state === 'right' ? 'success' : 'info'" style="margin-top: .75rem"
                    :title="state === 'right' ? 'Correct' : 'Answer'">
                    <p class="ar-big" lang="ar" dir="rtl" style="margin: 0">{{ current.answer }}</p>
                    <p v-html="rich(current.why)" />
                </n-alert>
                <n-space style="margin-top: .9rem">
                    <template v-if="state === 'ask' || state === 'wrong'">
                        <n-button type="primary" attr-type="submit" :disabled="!draft.trim()">Check</n-button>
                        <n-button @click="reveal">Show answer</n-button>
                    </template>
                    <n-button v-else type="primary" attr-type="submit">{{ position === queue.length - 1 ? 'Finish' : 'Next' }}</n-button>
                </n-space>
            </form>
        </template>
        <n-result v-else :status="score === queue.length ? 'success' : 'info'"
            :title="`${score} of ${queue.length} right first time`"
            :description="score === queue.length ? 'Every form correct.' : 'Practise the ones you missed until they stick.'">
            <template #footer>
                <n-space justify="center">
                    <n-button v-if="score < queue.length" type="primary" @click="retryMissed">Retry missed</n-button>
                    <n-button @click="start()">New round</n-button>
                </n-space>
            </template>
        </n-result>
    </div>
</template>

<style scoped>
.drill-meta { display: flex; justify-content: space-between; align-items: center; margin-bottom: .5rem; font-size: .875rem; }
.drill-stem { margin-top: 1rem; text-align: center; color: var(--ink); }
.drill-prompt { margin: .25rem 0 1rem; text-align: center; font-weight: 600; color: var(--ink); }
.drill-input :deep(input) { font: 1.6rem/1.6 var(--font-ar); text-align: center; }
.keys-toggle { margin-top: .4rem; }
</style>

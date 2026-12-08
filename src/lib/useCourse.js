import { computed, onMounted, ref } from 'vue';
import { curriculum, loadCurriculum, allLessons } from './course.js';
import { progress } from '../store/progress.js';

/** Course structure with each learner's progress attached. */
export function useCourse() {
    const error = ref(null);
    const load = () => loadCurriculum().then(() => { error.value = null; }).catch(problem => { error.value = problem; });
    onMounted(load);

    const levels = computed(() => (curriculum.value?.levels || []).map(level => {
        const lessons = level.lessons.map(lesson => ({
            ...lesson,
            done: Boolean(progress.lessons[lesson.id]?.done),
            best: progress.lessons[lesson.id]?.best,
            tries: progress.lessons[lesson.id]?.tries || 0
        }));
        const done = lessons.filter(lesson => lesson.done).length;
        return { ...level, lessons, done, total: lessons.length, percent: Math.round(done / lessons.length * 100) };
    }));

    const lessons = computed(() => levels.value.flatMap(level => level.lessons.map(lesson => ({ ...lesson, level }))));
    const doneCount = computed(() => lessons.value.filter(lesson => lesson.done).length);
    const next = computed(() => lessons.value.find(lesson => !lesson.done));
    const tracks = computed(() => (curriculum.value?.tracks || []).map(track => {
        const trackLevels = levels.value.filter(level => level.track === track.name);
        const trackLessons = lessons.value.filter(lesson => lesson.level.track === track.name);
        const done = trackLessons.filter(lesson => lesson.done).length;
        return { ...track, levels: trackLevels, done, total: trackLessons.length, percent: trackLessons.length ? Math.round(done / trackLessons.length * 100) : 0, next: trackLessons.find(lesson => !lesson.done) };
    }));
    const started = computed(() => doneCount.value > 0 || Object.keys(progress.lessons).length > 0);

    return { tracks, levels, lessons, doneCount, next, started, error, reload: load, loaded: computed(() => Boolean(curriculum.value)) };
}

export { allLessons };

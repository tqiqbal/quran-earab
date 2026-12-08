/* Course data: curriculum, lesson content, drills, and text formatting. */
import { ref } from 'vue';

const cache = new Map();

async function getJSON(path) {
    if (!cache.has(path)) {
        cache.set(path, fetch(path).then(response => {
            if (!response.ok) throw new Error(`${path} returned HTTP ${response.status}`);
            return response.json();
        }).catch(error => {
            cache.delete(path);
            throw error;
        }));
    }
    return cache.get(path);
}

export const curriculum = ref(null);

export async function loadCurriculum() {
    curriculum.value ??= await getJSON('course/curriculum.json');
    return curriculum.value;
}

export const allLessons = () => (curriculum.value?.levels || [])
    .flatMap(level => level.lessons.map((lesson, index) => ({ ...lesson, level, index })));

export const findLesson = id => allLessons().find(lesson => lesson.id === id);

export async function loadLessonContent(lesson) {
    const file = await getJSON(lesson.level.file);
    return file.lessons[lesson.id];
}

export async function loadAllContent() {
    await loadCurriculum();
    const files = await Promise.all(curriculum.value.levels.map(level => getJSON(level.file)));
    return Object.assign({}, ...files.map(file => file.lessons));
}

export const loadDrills = () => getJSON('course/drills.json');

const escapeHTML = text => String(text).replace(/[&<>"]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[char]);

// Lesson text marks Arabic as [[...]] and emphasis as **...**.
export const rich = text => escapeHTML(text)
    .replace(/\[\[(.+?)\]\]/g, '<bdi class="ar" lang="ar" dir="rtl" translate="no">$1</bdi>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');

// Compare Arabic answers by their letters, ignoring vowel marks and spacing.
export const spelling = text => text.normalize('NFKC').trim()
    .replace(/ٱ/g, 'ا')
    .replace(/[ـً-ْٰ]/gu, '')
    .replace(/\s+/g, ' ');

export function shuffle(items) {
    const copy = [...items];
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
}

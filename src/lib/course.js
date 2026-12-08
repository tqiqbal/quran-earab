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

// Each study (Reading, Nahw, Sarf, Balāghah, Iʿrab) numbers its levels on its own.
export const levelName = level => `${level.track} level ${level.number ?? level.id}`;
export const trackOf = level => curriculum.value?.tracks?.find(track => track.name === level?.track);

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

// Balāghah "spot the device" drills, shown as quiz questions. The three wrong options come from the same branch.
export const loadSpotDrills = () => getJSON('course/balaghah-drills.json');
export const SPOT_PREFIX = 'spot:';
export function spotQuestion(item, data) {
    const device = data.devices[item.device];
    const others = shuffle(Object.keys(data.devices).filter(key => key !== item.device && data.devices[key].branch === device.branch)).slice(0, 3);
    const span = item.to ? `${item.surah}:${item.ayah}–${item.to}` : `${item.surah}:${item.ayah}`;
    return {
        q: `Which device is at work in ${item.look}? (${span})`,
        ar: item.ar,
        options: [item.device, ...others].map(key => data.devices[key].name),
        a: 0,
        why: item.why,
        ref: SPOT_PREFIX + item.id
    };
}

const escapeHTML = text => String(text).replace(/[&<>"]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[char]);

// Lesson text marks Arabic as [[...]] and emphasis as **...**.
// Plain text with any Arabic runs isolated and set in the Arabic font (titles, summaries).
const ARABIC_RUN = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]+(?:\s+[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]+)*/g;
export const label = text => escapeHTML(text).replace(ARABIC_RUN, run => `<bdi class="ar-inline" lang="ar" dir="rtl">${run}</bdi>`);

export const rich = text => escapeHTML(text)
    .replace(/\[\[(.+?)\]\]/g, '<bdi class="ar" lang="ar" dir="rtl" translate="no">$1</bdi>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');

// Compare Arabic answers by their letters, ignoring vowel marks and spacing; alif maqṣūrah counts as yāʾ.
export const spelling = text => text.normalize('NFKC').trim()
    .replace(/ٱ/g, 'ا')
    .replace(/ى/g, 'ي')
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

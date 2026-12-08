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

// Spot drills, shown as quiz questions: name the Nahw role of a marked word, or the Balāghah device in an ayah.
// The three wrong options always come from the same branch. Answers are stored in progress.drills under `prefix + id`.
export const SPOT_SETS = {
    nahw: { track: 'Nahw', name: 'Nahw roles', file: 'course/nahw-drills.json', prefix: 'role:', tab: 'Spot the role' },
    balaghah: { track: 'Balāghah', name: 'Balāghah devices', file: 'course/balaghah-drills.json', prefix: 'spot:', tab: 'Spot the device' }
};
export const loadSpotDrills = set => getJSON(SPOT_SETS[set].file);
export const spotSetOf = track => Object.keys(SPOT_SETS).find(key => SPOT_SETS[key].track === track);
export const TERM_PREFIX = 'term:';
export const drillKind = id => id.startsWith(TERM_PREFIX) ? 'term'
    : Object.keys(SPOT_SETS).find(key => id.startsWith(SPOT_SETS[key].prefix)) || 'sarf';

// Glossary term cards. A few terms appear twice (once in Nahw, once in Sarf or "Beyond the book"),
// so a card is keyed by its transliteration and lesson. The wrong options come from the same area when it has enough terms.
export const loadGlossary = () => getJSON('course/glossary.json');
export const termKey = term => `${TERM_PREFIX}${term.tr}@${term.lesson}`;
export function termQuestion(term, all, direction) {
    const pool = all.filter(other => other.ar !== term.ar && other.tr !== term.tr && other.en !== term.en);
    const near = shuffle(pool.filter(other => other.area === term.area));
    const others = [...near, ...shuffle(pool.filter(other => other.area !== term.area))].slice(0, 3);
    const toArabic = direction === 'en';
    return {
        q: toArabic ? `Which term means “${term.en.replace(/\.$/, '')}”?` : `What does [[${term.ar}]] (${term.tr}) mean?`,
        options: [term, ...others].map(item => toArabic ? `[[${item.ar}]]` : item.en),
        a: 0,
        why: `[[${term.ar}]] (${term.tr}): ${term.en}`,
        lesson: term.lesson,
        ref: termKey(term)
    };
}
export function spotQuestion(item, data, set) {
    const label = data.labels[item.label];
    const others = shuffle(Object.keys(data.labels).filter(key => key !== item.label && data.labels[key].branch === label.branch)).slice(0, 3);
    const span = item.to ? `${item.surah}:${item.ayah}–${item.to}` : `${item.surah}:${item.ayah}`;
    const marked = item.mark === undefined ? null : item.ar.split(' ')[item.mark];
    return {
        q: marked ? `What is the role of the marked word, [[${marked}]]? (${span})` : `Which device is at work in ${item.look}? (${span})`,
        ar: item.ar,
        mark: item.mark,
        options: [item.label, ...others].map(key => data.labels[key].name),
        a: 0,
        why: item.why,
        ref: SPOT_SETS[set].prefix + item.id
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

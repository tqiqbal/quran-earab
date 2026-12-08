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

// Level checkpoints: one test per level, drawn evenly from its lessons' checks. Iʿrab passages have no checks,
// and a level of one lesson would only repeat that lesson's check.
export const CHECKPOINT_SIZE = 15;
export const hasCheckpoint = level => level.track !== 'Iʿrab' && level.lessons.length >= 2;
export async function buildCheckpoint(level) {
    const file = await getJSON(level.file);
    // Shuffle each lesson's questions, then take one from each lesson in turn until the test is full.
    const pools = shuffle(level.lessons).map(lesson => shuffle((file.lessons[lesson.id]?.quiz || [])
        .map((item, index) => ({ ...item, ref: `${lesson.id}#${index}`, lesson: lesson.id }))));
    const picked = [];
    while (picked.length < CHECKPOINT_SIZE && pools.some(pool => pool.length)) {
        for (const pool of pools) if (pool.length && picked.length < CHECKPOINT_SIZE) picked.push(pool.pop());
    }
    return shuffle(picked);
}

// Spot drills, shown as quiz questions: name the Nahw role of a marked word, or the Balāghah device in an ayah.
// The three wrong options always come from the same branch. Answers are stored in progress.drills under `prefix + id`.
export const SPOT_SETS = {
    nahw: { track: 'Nahw', name: 'Nahw roles', file: 'course/nahw-drills.json', prefix: 'role:', tab: 'Spot the role' },
    balaghah: { track: 'Balāghah', name: 'Balāghah devices', file: 'course/balaghah-drills.json', prefix: 'spot:', tab: 'Spot the device' }
};
export const loadSpotDrills = set => getJSON(SPOT_SETS[set].file);
export const spotSetOf = track => Object.keys(SPOT_SETS).find(key => SPOT_SETS[key].track === track);
export const TERM_PREFIX = 'term:';
export const PARSE_PREFIX = 'parse:';
export const drillKind = id => id.startsWith(TERM_PREFIX) ? 'term' : id.startsWith(PARSE_PREFIX) ? 'parse'
    : Object.keys(SPOT_SETS).find(key => id.startsWith(SPOT_SETS[key].prefix)) || 'sarf';

// Whole-ayah parsing: one question per part of a word, asked in reading order. Ism roles come from the Nahw drill labels,
// afʿāl and ḥurūf from irab-drills.json. A part with a status asks for role and status together.
export const loadParseDrills = () => getJSON('course/irab-drills.json');
export const parseLabels = (data, roles) => ({ ...roles.labels, ...data.labels });
// The status a wrong role is shown with: its usual one, or for followers the same as the answer's.
const ROLE_STATUS = { mubtada: 'raf', khabar: 'raf', fail: 'raf', naib: 'raf', ismKana: 'raf', khabarKana: 'nasb', ismInna: 'nasb', mudafIlayh: 'jarr', majrur: 'jarr', munada: 'nasb' };
export function parseName(data, roles, key, status) {
    const name = parseLabels(data, roles)[key].name;
    return status ? `${name} · ${data.statuses[status]}` : name;
}
export function parseQuestion(ayah, n, data, roles) {
    const labels = parseLabels(data, roles);
    const part = ayah.parts[n];
    const word = ayah.ar.split(' ')[part.at];
    const name = (key, status) => parseName(data, roles, key, status);
    const peers = shuffle(Object.keys(labels).filter(key => key !== part.label && labels[key].branch === labels[part.label].branch));
    let options;
    if (!part.status) {
        options = [name(part.label), ...peers.slice(0, 3).map(key => name(key))];
    } else if (labels[part.label].branch === 'words') {
        // A muḍāriʿ: its three statuses, and one ḥarf.
        options = [name(part.label, part.status), ...['raf', 'nasb', 'jazm'].filter(s => s !== part.status).map(s => name(part.label, s)), name(peers[0])];
    } else {
        const other = shuffle(['raf', 'nasb', 'jarr'].filter(s => s !== part.status))[0];
        const usual = key => ROLE_STATUS[key] || (labels[key].branch === 'mansub' ? 'nasb' : part.status);
        options = [name(part.label, part.status), name(part.label, other), ...peers.slice(0, 2).map(key => name(key, usual(key)))];
    }
    const shown = part.part ? `[[${part.part}]] in [[${word}]]` : `[[${word}]]`;
    return {
        q: `${part.status ? 'Role and status of' : 'What is'} ${shown}? (${ayah.surah}:${ayah.ayah})`,
        ar: ayah.ar,
        mark: part.at,
        options,
        a: 0,
        why: `**${name(part.label, part.status)}.** ${part.why}`,
        ref: `${PARSE_PREFIX}${ayah.id}.${n}`
    };
}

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

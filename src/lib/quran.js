/* Quran data for Ayah Study: surahs, translations, Iʿrab, word meanings and word analysis. */

const jsonCache = new Map();

async function getJSON(url, { timeout = 10000, keep = true } = {}) {
    if (keep && jsonCache.has(url)) return jsonCache.get(url);
    const request = (async () => {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeout);
        try {
            const response = await fetch(url, { signal: controller.signal });
            if (!response.ok) throw new Error(`${url} returned HTTP ${response.status}`);
            return await response.json();
        } finally {
            clearTimeout(timer);
        }
    })();
    if (keep) {
        jsonCache.set(url, request);
        request.catch(() => jsonCache.delete(url));
    }
    return request;
}

/* ---------- surahs and search ---------- */

export const loadSurahs = () => getJSON('surah.json');

const asciiDigits = value => value.replace(/[٠-٩۰-۹]/g, digit => String(digit.charCodeAt(0) & 15));

const searchKey = value => value.toLowerCase().normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .replace(/[ٱآأإ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/[^\p{L}\p{N}]/gu, '');

const fold = value => value.replace(/([aeiou])\1+/g, '$1').replace(/ah$/, 'a');

/** Parses "2:255", "٢:٢٥٥" or "112" into a reference. */
export function parseReference(input) {
    const text = asciiDigits(input.trim());
    const match = text.match(/^(\d+)\s*[:：.]\s*(\d+)$/);
    if (match) return { surah: Number(match[1]), ayah: Number(match[2]) };
    if (/^\d+$/.test(text)) return { surah: Number(text) };
    return null;
}

export function surahMatches(surah, number, query) {
    const text = asciiDigits(query.trim());
    if (!text) return true;
    const reference = parseReference(text);
    if (reference) return reference.surah === number;
    const key = searchKey(text);
    const folded = fold(key);
    return [surah.surahName, surah.surahNameArabic, surah.surahNameArabicLong, surah.surahNameTranslation]
        .map(searchKey)
        .some(name => name.includes(key) || fold(name).includes(folded));
}

/* ---------- ayah text, translations and Iʿrab ---------- */

const ALLOWED = new Set(['H2', 'H3', 'P', 'SPAN', 'BR', 'DIV', 'A', 'OL', 'UL', 'LI', 'STRONG', 'B', 'EM']);

// Iʿrab comes from scraped third-party HTML: keep only plain text structure.
export function sanitize(html) {
    const doc = new DOMParser().parseFromString(`<div>${html}</div>`, 'text/html');
    const root = doc.body.firstElementChild;
    root.querySelectorAll('.blog-pagination, nav, script, style, iframe, form, img').forEach(node => node.remove());
    // Clean bottom-up so children of unwrapped elements are cleaned too.
    const clean = node => {
        for (const child of [...node.children]) {
            clean(child);
            if (!ALLOWED.has(child.tagName)) {
                child.replaceWith(...child.childNodes);
                continue;
            }
            const href = child.getAttribute('href');
            const accent = child.tagName === 'SPAN' && /color/.test(child.getAttribute('style') || '');
            for (const attribute of [...child.attributes]) child.removeAttribute(attribute.name);
            if (child.tagName === 'A') {
                if (href && /^https:\/\//.test(href)) {
                    child.setAttribute('href', href);
                    child.setAttribute('target', '_blank');
                    child.setAttribute('rel', 'noopener');
                } else {
                    child.replaceWith(...child.childNodes);
                    continue;
                }
            }
            if (accent) child.className = 'irab-term';
        }
    };
    clean(root);
    return root.innerHTML;
}

async function fetchWithProxy(url) {
    const proxies = [
        `https://api.allorigins.win/get?url=${encodeURIComponent(url)}`,
        `https://corsproxy.io/?${encodeURIComponent(url)}`,
        `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(url)}`
    ];
    for (const proxy of proxies) {
        try {
            const controller = new AbortController();
            const timer = setTimeout(() => controller.abort(), 10000);
            const response = await fetch(proxy, { signal: controller.signal });
            clearTimeout(timer);
            if (!response.ok) continue;
            const text = await response.text();
            if (proxy.includes('allorigins')) return JSON.parse(text).contents;
            if (text.length > 100) return text;
        } catch {
            // Try the next proxy.
        }
    }
    throw new Error('All proxies failed');
}

const irabSource = (surah, ayah) => `https://surahquran.com/quran-search/e3rab-aya-${ayah}-sora-${surah}.html`;

export async function loadAyah(surah, ayah) {
    try {
        const data = await getJSON(`data/surah-${surah}.json`, { timeout: 20000 });
        const entry = data.ayahs.find(item => item.ayahNo === ayah);
        if (!entry) throw new Error('Ayah not in local data');
        return {
            arabic: entry.arabic,
            english: entry.english,
            urdu: entry.urdu,
            irab: sanitize((entry.earab.title_html || '') + (entry.earab.cards_html || []).join('')),
            source: entry.earab.source_url || irabSource(surah, ayah)
        };
    } catch {
        const translation = await getJSON(`https://quranapi.pages.dev/api/${surah}/${ayah}.json`, { keep: false });
        let irab = '';
        try {
            const doc = new DOMParser().parseFromString(await fetchWithProxy(irabSource(surah, ayah)), 'text/html');
            const title = doc.querySelector('#e3rab');
            const cards = [...doc.querySelectorAll('.card.mt-3')].slice(0, 2);
            irab = sanitize((title ? `<h2>${title.textContent}</h2>` : '') + cards.map(card => card.outerHTML).join(''));
        } catch {
            // Translation can still be shown without Iʿrab.
        }
        return {
            arabic: translation.arabic1 || translation.arabic2 || '',
            english: translation.english,
            urdu: translation.urdu,
            irab,
            source: irabSource(surah, ayah)
        };
    }
}

/* ---------- word meanings ---------- */

export async function loadWords(surah, ayah) {
    const key = `${surah}:${ayah}`;
    const url = `https://api.quran.com/api/v4/verses/by_key/${key}?words=true&language=en&word_fields=text_uthmani`;
    const { verse } = await getJSON(url, { timeout: 8000 });
    const words = verse?.words?.filter(word => word.char_type_name === 'word') ?? [];
    if (verse?.verse_key !== key || !words.length || words.some(word => !word.text_uthmani)) {
        throw new Error('Incomplete word data');
    }
    return words.map(word => ({
        arabic: word.text_uthmani,
        meaning: word.translation?.text?.trim() || 'Meaning unavailable',
        transliteration: word.transliteration?.text || ''
    }));
}

/* ---------- word analysis ---------- */

export const roleLabels = {
    ACC_SPECIF: 'Specification (tamyīz)', ACRON: 'Disjoint letters', ADJ: 'Adjective',
    ADV_PLCE: 'Adverb of place', ADV_TIME: 'Adverb of time', AGNT: 'Subject of the verb (fāʿil)',
    ANNUL_PART: 'Case-governing particle', APPOS: 'Apposition', CERT_PART: 'Particle of certainty',
    CIRCUM: 'Circumstantial qualifier (ḥāl)', COGN: 'Cognate accusative', COMIT: 'Comitative object',
    COMPL: 'Complement', CONJ: 'Conjunction', CONJ_N: 'Coordinated word', CV: 'Imperative verb',
    CV_COP: 'Imperative copula', EXCP: 'Excepted term', EXPLET: 'Expletive',
    GEN_CONS: 'Second term of an iḍāfa (muḍāf ilayh)', INTENCIF: 'Intensifier',
    INTERJ_CV: 'Imperative interjection', INTERJ_IV: 'Imperfect interjection', INTERJ_PV: 'Perfect interjection',
    IV: 'Imperfect verb', IV_COP: 'Imperfect copula', IV_PASS: 'Passive imperfect verb', NEG: 'Negation',
    NEG_CAT: 'Categorical negation', NEG_MAA: 'Negating particle mā', NEG_PROH: 'Prohibitive negation',
    NON_INFLECT: 'Indeclinable element', NOUN_CONS: 'Construct-state noun', NUM_COMP: 'Compound number',
    OBJ: 'Direct object (mafʿūl bihi)', PART_CONDITION: 'Conditional particle',
    PART_COP_PRED: 'Predicate of a copular particle', PART_EXCEPT: 'Exception particle',
    PART_INHIB: 'Prohibitive particle', PART_INTERROG: 'Interrogative particle', PART_JUSSIVE: 'Jussive particle',
    PART_PREV: 'Preventive particle', PASS_SUBJ: 'Subject of a passive verb (nāʾib al-fāʿil)',
    PRED: 'Predicate (khabar)', PREP: 'Preposition', PREP_OBJ: 'Object of a preposition',
    PURP: 'Purpose or reason adjunct', PV: 'Perfect (past) verb', SUBJ: 'Subject of a nominal clause (mubtadaʾ)',
    SUBJ_COP_PART: 'Subject of a copular particle', SUBJ_COP_V: 'Subject of a copular verb',
    SUBJ_DELA: 'Delayed subject', SUBJ_NEG_CAT: 'Subject of categorical negation',
    SUBJUNC_PART: 'Subjunctive particle', SUBOR_ANN_CONJ: 'Case-governing subordinating conjunction',
    SUBOR_CONJ: 'Subordinating conjunction', SUBS_COG_ACC: 'Substitute for a cognate accusative',
    VOC: 'Vocative (person addressed)', VOC_PART: 'Vocative particle', V_COP_PRED: 'Predicate of a copular verb'
};

const comparable = word => word.normalize('NFKC')
    .replace(/ـٔ/g, 'ء')
    .replace(/[ٱأإآ]/g, 'ا')
    .replace(/[ىئ]/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/[^ء-غف-ي]/g, '');

const coursePlurals = new Set(['أَشْهُرٌ', 'أَعْمَالٌ', 'رُسُلٌ', 'شِدَادٌ', 'صَوَاعِقُ', 'مُؤْمِنُونَ', 'مُؤْمِنِينَ',
    'مُؤْمِنَاتٌ', 'الْمُؤْمِنُونَ', 'الْمُؤْمِنِينَ', 'الْمُؤْمِنَاتُ'].map(comparable));

function sarfLessonFor(entries) {
    for (const [word, root, form] of entries) {
        if (/\bverb$/i.test(form)) {
            if (root.length === 4) return ['sarf-quadriliterals', 'Four-letter verbs'];
            if (root.length === 3 && /[ويى]/.test(root)) return ['sarf-weak-verbs', 'Weak verbs'];
            // The corpus records root hamza as bare alif, as in سال.
            if (root.length === 3 && (/[اءأإؤئ]/.test(root) || root[1] === root[2])) return ['sarf-hamza-doubling', 'Hamza and doubling'];
            if (/^Form (II|III|IV|V|VI|VII|VIII|IX|X) ·/.test(form)) return ['sarf-families', 'Verb families'];
            return ['sarf-members', 'Conjugating a family'];
        }
        if (coursePlurals.has(comparable(word))) return ['sarf-plurals', 'Plural patterns'];
        if (/participle|verbal noun/i.test(form)) return ['sarf-derived-nouns', 'Derived nouns in use'];
        if (root) return ['sarf-roots', 'Roots and patterns'];
    }
    return null;
}

// Match the selected spelling in context. Corpus offsets can differ when a
// corpus joins two words, so offsets alone are never enough.
function matchAnnotations(displayWords, position, entries = []) {
    const display = displayWords.map(comparable);
    const source = entries.map(([word]) => comparable(word));
    const selected = display[position];
    if (!selected) return [];

    if (display.length === source.length) {
        const candidate = source[position];
        const consonants = selected.replace(/[اويء]/g, '');
        if (candidate === selected || (consonants && candidate.replace(/[اويء]/g, '') === consonants)) return [entries[position]];
        return [];
    }

    let prefix = 0;
    while (prefix < Math.min(display.length, source.length) && display[prefix] === source[prefix]) {
        if (prefix === position) return [entries[prefix]];
        prefix += 1;
    }
    for (let offset = 1; offset <= Math.min(display.length, source.length) - prefix; offset += 1) {
        if (display.at(-offset) !== source.at(-offset)) break;
        if (display.length - offset === position) return [entries.at(-offset)];
    }
    if (display.join('') !== source.join('')) return [];
    const start = display.slice(0, position).join('').length;
    const end = start + selected.length;
    let offset = 0;
    const matching = entries.filter((_, index) => {
        const tokenStart = offset;
        offset += source[index].length;
        return tokenStart >= start && offset <= end && offset > tokenStart;
    });
    return matching.map(([word]) => comparable(word)).join('') === selected ? matching : [];
}

export async function analyseWord(key, words, position) {
    const [morphology, syntax] = await Promise.allSettled([
        getJSON('data/word-morphology.json', { timeout: 30000 }),
        getJSON('data/word-syntax.json', { timeout: 30000 })
    ]);
    const arabic = words.map(word => word.arabic);
    const morph = matchAnnotations(arabic, position, morphology.value?.[key]);
    const roots = [...new Set(morph.map(([, root]) => root === 'سال' ? 'سأل' : root).filter(Boolean))];
    const forms = [...new Set(morph.map(([, , form]) => form).filter(Boolean))];
    const segments = matchAnnotations(arabic, position, syntax.value?.[key]).flatMap(([, parts]) => parts);

    let roles = segments.map(([segment, role]) => ({ segment, role: roleLabels[role] || role }));
    let roleNote = '';
    if (!roles.length) {
        const verb = forms.find(form => /(?:^| · )(perfect|imperfect|imperative) verb$/i.test(form));
        roleNote = verb
            ? `${verb.split(' · ').at(-1).replace(/^./, c => c.toUpperCase())} according to the Quranic Arabic Corpus. No separate role in MASAQ.`
            : 'No matching role in MASAQ.';
    }
    if (roles.length === 1) roles = [{ segment: '', role: roles[0].role }];

    return {
        roots: roots.map(root => [...root].join(' ')),
        noRoot: morph.length ? 'No root listed' : 'Unavailable',
        forms,
        roles,
        roleNote,
        lesson: sarfLessonFor(morph),
        partial: morphology.status === 'rejected' || syntax.status === 'rejected'
    };
}

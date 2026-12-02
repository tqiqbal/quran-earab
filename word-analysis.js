const wordAnalysisDialog = document.getElementById('word-analysis');
const wordAnalysisTitle = document.getElementById('word-analysis-title');
const wordAnalysisLocation = document.getElementById('word-analysis-location');
const wordAnalysisMeaning = document.getElementById('word-analysis-meaning');
const wordAnalysisRoot = document.getElementById('word-analysis-root');
const wordAnalysisForm = document.getElementById('word-analysis-form');
const wordAnalysisRole = document.getElementById('word-analysis-role');
const wordAnalysisStatus = document.getElementById('word-analysis-status');
const wordAnalysisCorpus = document.getElementById('word-analysis-corpus');
const wordAnalysisLesson = document.getElementById('word-analysis-lesson');
const wordAnalysisPrevious = document.getElementById('word-analysis-previous');
const wordAnalysisNext = document.getElementById('word-analysis-next');
const wordAnalysisIndexes = new Map();
let activeWordAnalysis;

const syntacticRoles = {
    ACC_SPECIF: 'Specification (tamyīz)',
    ACRON: 'Disjoint letters',
    ADJ: 'Adjective',
    ADV_PLCE: 'Adverb of place',
    ADV_TIME: 'Adverb of time',
    AGNT: 'Subject of the verb (fāʿil)',
    ANNUL_PART: 'Case-governing particle',
    APPOS: 'Apposition',
    CERT_PART: 'Particle of certainty',
    CIRCUM: 'Circumstantial qualifier (ḥāl)',
    COGN: 'Cognate accusative',
    COMIT: 'Comitative object',
    COMPL: 'Complement',
    CONJ: 'Conjunction',
    CONJ_N: 'Coordinated word',
    CV: 'Imperative verb',
    CV_COP: 'Imperative copula',
    EXCP: 'Excepted term',
    EXPLET: 'Expletive',
    GEN_CONS: 'Second term of an iḍāfa (muḍāf ilayh)',
    INTENCIF: 'Intensifier',
    INTERJ_CV: 'Imperative interjection',
    INTERJ_IV: 'Imperfect interjection',
    INTERJ_PV: 'Perfect interjection',
    IV: 'Imperfect verb',
    IV_COP: 'Imperfect copula',
    IV_PASS: 'Passive imperfect verb',
    NEG: 'Negation',
    NEG_CAT: 'Categorical negation',
    NEG_MAA: 'Negating particle mā',
    NEG_PROH: 'Prohibitive negation',
    NON_INFLECT: 'Indeclinable element',
    NOUN_CONS: 'Construct-state noun',
    NUM_COMP: 'Compound number',
    OBJ: 'Direct object (mafʿūl bihi)',
    PART_CONDITION: 'Conditional particle',
    PART_COP_PRED: 'Predicate of a copular particle',
    PART_EXCEPT: 'Exception particle',
    PART_INHIB: 'Prohibitive particle',
    PART_INTERROG: 'Interrogative particle',
    PART_JUSSIVE: 'Jussive particle',
    PART_PREV: 'Preventive particle',
    PASS_SUBJ: 'Subject of a passive verb (nāʾib al-fāʿil)',
    PRED: 'Predicate (khabar)',
    PREP: 'Preposition',
    PREP_OBJ: 'Object of a preposition',
    PURP: 'Purpose or reason adjunct',
    PV: 'Perfect (past) verb',
    SUBJ: 'Subject of a nominal clause (mubtadaʾ)',
    SUBJ_COP_PART: 'Subject of a copular particle',
    SUBJ_COP_V: 'Subject of a copular verb',
    SUBJ_DELA: 'Delayed subject',
    SUBJ_NEG_CAT: 'Subject of categorical negation',
    SUBJUNC_PART: 'Subjunctive particle',
    SUBOR_ANN_CONJ: 'Case-governing subordinating conjunction',
    SUBOR_CONJ: 'Subordinating conjunction',
    SUBS_COG_ACC: 'Substitute for a cognate accusative',
    VOC: 'Vocative (person addressed)',
    VOC_PART: 'Vocative particle',
    V_COP_PRED: 'Predicate of a copular verb',
};

function loadWordAnalysisIndex(file) {
    if (!wordAnalysisIndexes.has(file)) {
        const request = fetch(`data/${file}.json`).then(response => {
            if (!response.ok) throw new Error(`Word analysis returned HTTP ${response.status}`);
            return response.json();
        }).catch(error => {
            wordAnalysisIndexes.delete(file);
            throw error;
        });
        wordAnalysisIndexes.set(file, request);
    }
    return wordAnalysisIndexes.get(file);
}

function comparableArabic(word) {
    return word.normalize('NFKC')
        .replace(/ـٔ/g, 'ء')
        .replace(/[ٱأإآ]/g, 'ا')
        .replace(/[ىئ]/g, 'ي')
        .replace(/ؤ/g, 'و')
        .replace(/[^ء-غف-ي]/g, '');
}

const coursePlurals = new Set([
    'أَشْهُرٌ', 'أَعْمَالٌ', 'رُسُلٌ', 'شِدَادٌ', 'صَوَاعِقُ',
    'مُؤْمِنُونَ', 'مُؤْمِنِينَ', 'مُؤْمِنَاتٌ', 'الْمُؤْمِنُونَ', 'الْمُؤْمِنِينَ', 'الْمُؤْمِنَاتُ'
].map(comparableArabic));

function sarfLessonFor(entries) {
    for (const [word, root, form] of entries) {
        if (/\bverb$/i.test(form)) {
            if (root.length === 4) return ['quadriliterals', 'Four-letter verbs'];
            if (root.length === 3 && /[ويى]/.test(root)) return ['weak-verbs', 'Weak verbs'];
            // The corpus also records root hamza as bare alif, as in سال.
            if (root.length === 3 && (/[اءأإؤئ]/.test(root) || root[1] === root[2])) {
                return ['hamza-doubling', 'Hamza and doubling'];
            }
            if (/^Form (II|III|IV|V|VI|VII|VIII|IX|X) ·/.test(form)) return ['families', 'Verb families'];
            return ['members', 'Conjugating a family'];
        }
        if (coursePlurals.has(comparableArabic(word))) return ['plurals', 'Plural patterns'];
        if (/participle|verbal noun/i.test(form)) return ['derived-nouns', 'Derived nouns in use'];
        if (root) return ['roots', 'Roots and patterns'];
    }
}

function clearLinkedWord() {
    const url = new URL(location.href);
    if (url.searchParams.has('word')) {
        url.searchParams.delete('word');
        history.replaceState(history.state, '', url);
    }
}

// Match the selected spelling in context. Record offsets can differ when a
// corpus joins two words, so offsets alone are never enough.
function matchWordAnnotations(displayWords, position, entries = []) {
    const display = displayWords.map(comparableArabic);
    const source = entries.map(([word]) => comparableArabic(word));
    const selected = display[position];
    if (!selected) return [];

    if (display.length === source.length) {
        const candidate = source[position];
        // The two orthographies can spell weak letters and hamza differently.
        const consonants = selected.replace(/[اويء]/g, '');
        if (candidate === selected || (consonants && candidate.replace(/[اويء]/g, '') === consonants)) {
            return [entries[position]];
        }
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
    return matching.map(([word]) => comparableArabic(word)).join('') === selected ? matching : [];
}

function renderWordRoles(entries, forms) {
    const roles = entries.flatMap(([, segments]) => segments);
    if (!roles.length) {
        const verb = forms.find(form => /(?:^| · )(perfect|imperfect|imperative) verb$/i.test(form));
        if (verb) {
            const verbType = verb.split(' · ').at(-1);
            wordAnalysisRole.textContent = `${verbType[0].toUpperCase()}${verbType.slice(1)} according to the Quranic Arabic Corpus. No separate role in MASAQ.`;
        } else {
            wordAnalysisRole.textContent = 'No matching role in MASAQ.';
        }
        return;
    }

    if (roles.length === 1) {
        const [, role] = roles[0];
        wordAnalysisRole.textContent = syntacticRoles[role] || role;
        return;
    }

    const rows = roles.map(([segment, role]) => {
        const row = document.createElement('div');
        const label = document.createElement('span');
        label.className = 'arabic-text';
        label.lang = 'ar';
        label.dir = 'rtl';
        label.textContent = segment;
        row.append(label, syntacticRoles[role] || role);
        return row;
    });
    wordAnalysisRole.replaceChildren(...rows);
}

async function openWordAnalysis(key, words, position) {
    const previous = activeWordAnalysis;
    previous?.words[previous.position].button.removeAttribute('aria-current');
    const selection = { key, words, position };
    activeWordAnalysis = selection;
    words[position].button.setAttribute('aria-current', 'true');
    wordAnalysisTitle.textContent = words[position].arabic;
    wordAnalysisLocation.textContent = `${key} · Word ${position + 1} of ${words.length}`;
    wordAnalysisMeaning.textContent = words[position].meaning;
    const focusedButton = document.activeElement;
    wordAnalysisPrevious.disabled = position === 0;
    wordAnalysisNext.disabled = position === words.length - 1;
    if (focusedButton === wordAnalysisPrevious && wordAnalysisPrevious.disabled) {
        wordAnalysisNext.focus();
    } else if (focusedButton === wordAnalysisNext && wordAnalysisNext.disabled) {
        wordAnalysisPrevious.focus();
    }
    const [surah, ayah] = key.split(':');
    wordAnalysisCorpus.href = `https://corpus.quran.com/wordbyword.jsp?chapter=${surah}&verse=${ayah}`;
    wordAnalysisRoot.textContent = '—';
    wordAnalysisForm.textContent = '—';
    wordAnalysisRole.textContent = '—';
    wordAnalysisLesson.hidden = true;
    wordAnalysisStatus.textContent = 'Loading word analysis…';
    if (!wordAnalysisDialog.open) wordAnalysisDialog.showModal();

    const [morphology, syntax] = await Promise.allSettled([
        loadWordAnalysisIndex('word-morphology'),
        loadWordAnalysisIndex('word-syntax'),
    ]);
    if (!wordAnalysisDialog.open || activeWordAnalysis !== selection) return;

    const arabicWords = words.map(word => word.arabic);
    const morphEntries = matchWordAnnotations(arabicWords, position, morphology.value?.[key]);
    // The corpus writes the hamza of سأل as bare alif in the root field.
    const roots = [...new Set(morphEntries.map(([, root]) => root === 'سال' ? 'سأل' : root).filter(Boolean))];
    const forms = [...new Set(morphEntries.map(([, , form]) => form).filter(Boolean))];
    if (roots.length) {
        const arabic = document.createElement('bdi');
        arabic.className = 'arabic-text';
        arabic.lang = 'ar';
        arabic.dir = 'rtl';
        arabic.textContent = roots.map(root => [...root].join(' ')).join(' / ');
        wordAnalysisRoot.replaceChildren(arabic);
    } else {
        wordAnalysisRoot.textContent = morphEntries.length ? 'No root listed' : 'Unavailable';
    }
    wordAnalysisForm.textContent = forms.join(' / ') || 'No form listed';
    const lesson = sarfLessonFor(morphEntries);
    if (lesson) {
        const [slug, title] = lesson;
        wordAnalysisLesson.href = 'sarf-learn.html#' + slug;
        wordAnalysisLesson.textContent = 'Study in Sarf · ' + title;
        wordAnalysisLesson.hidden = false;
    }
    renderWordRoles(matchWordAnnotations(arabicWords, position, syntax.value?.[key]), forms);
    wordAnalysisStatus.textContent = morphology.status === 'rejected' || syntax.status === 'rejected'
        ? 'Some annotations could not load. Close and reopen the word to retry.'
        : '';
}

function moveWordAnalysis(offset) {
    if (!wordAnalysisDialog.open) return;
    const { key, words, position } = activeWordAnalysis;
    const nextPosition = position + offset;
    if (nextPosition >= 0 && nextPosition < words.length) {
        openWordAnalysis(key, words, nextPosition);
    }
}

wordAnalysisPrevious.addEventListener('click', () => moveWordAnalysis(-1));
wordAnalysisNext.addEventListener('click', () => moveWordAnalysis(1));
wordAnalysisDialog.addEventListener('close', () => {
    if (wordAnalysisDialog.open || !activeWordAnalysis) return;
    clearLinkedWord();
    const { words, position } = activeWordAnalysis;
    words[position].button.focus();
});

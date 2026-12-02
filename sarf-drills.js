/* Practice paradigms adapted from the Sarf course references. */
const weakTopics = ['initial', 'hollow', 'final', 'double'];

const drills = [
    ['initial', 'وَعَدَ', 'Write the imperfect for “he promises.”', 'يَعِدُ',
        'The initial wāw of the root drops in this imperfect. The initial yā is the imperfect prefix.', 'promise-imperfect'],
    ['initial', 'وَعَدَ', 'Write “Promise!” to one male addressee.', 'عِدْ',
        'The root wāw was already absent from the imperfect. The command begins directly with ʿayn.', 'promise-command'],
    ['initial', 'وَصَلَ', 'Write the Form VIII past for “he connected.”', 'اِتَّصَلَ',
        'The initial wāw of the root assimilates to the Form VIII tā. The shadda marks the resulting doubled tā.', 'connect-viii'],
    ['hollow', 'قَالَ', 'Write the imperfect for “he says.”', 'يَقُولُ',
        'The imperfect has long ū and makes the weak middle wāw visible.', 'say-imperfect'],
    ['hollow', 'قَالَ', 'Write the first-person singular past, “I said.”', 'قُلْتُ',
        'Before the suffix -tu, the long vowel shortens to ḍamma and the alif is absent.', 'say-first-person'],
    ['hollow', 'قَالَ', 'Write “Say!” to one male addressee.', 'قُلْ',
        'The long ū of the imperfect shortens to ḍamma in the singular command.', 'say-command'],
    ['hollow', 'بَاعَ', 'Write the imperfect for “he sells.”', 'يَبِيعُ',
        'The imperfect has long ī and makes the weak middle yā visible.', 'sell-imperfect'],
    ['hollow', 'خَافَ', 'Write “Be afraid!” to one male addressee.', 'خَفْ',
        'The long ā of the imperfect shortens to fatḥa in the singular command.', 'fear-command'],
    ['hollow', 'اِسْتَعَانَ', 'Write the imperfect for “he seeks help.”', 'يَسْتَعِينُ',
        'This is Form X from a middle-wāw root. The imperfect has long ī where the past has long ā.', 'seek-help-imperfect'],
    ['final', 'دَعَا', 'Write the imperfect for “he calls.”', 'يَدْعُو',
        'The final weak consonant is a wāw, visible in the imperfect.', 'call-imperfect'],
    ['final', 'دَعَا', 'Write the first-person singular past, “I called.”', 'دَعَوْتُ',
        'Before the suffix -tu, the final alif is replaced by the root wāw.', 'call-first-person'],
    ['final', 'دَعَا', 'Write the imperfect verb alone as it appears after lam (لَمْ) in “he did not call.”', 'يَدْعُ',
        'The jussive drops the final wāw and retains the preceding ḍamma.', 'call-jussive'],
    ['final', 'رَمَى', 'Write “Throw!” to one male addressee.', 'اِرْمِ',
        'The final yā drops in the singular command, leaving the kasra on mīm.', 'throw-command'],
    ['final', 'أَعْطَى', 'Write “Give!” to one male addressee.', 'أَعْطِ',
        'This Form IV command keeps the initial hamza and drops the final weak letter.', 'give-command'],
    ['double', 'وَقَى', 'Write the imperfect for “he protects.”', 'يَقِي',
        'This root is weak in positions one and three. The initial wāw drops and final yā remains in this imperfect.', 'protect-imperfect'],
    ['double', 'وَقَى', 'Write “Protect!” to one male addressee.', 'قِ',
        'The weak initial wāw and final yā are both absent from the command. Qāf is the only consonant left.', 'protect-command'],
    ['double', 'لَوَى', 'Write the imperfect for “he twists.”', 'يَلْوِي',
        'The root has two adjacent weak consonants. Both the middle wāw and final yā appear in this imperfect.', 'twist-imperfect'],
    ['hamza', 'أَكَلَ', 'Write “Eat!” to one male addressee.', 'كُلْ',
        'This common command loses the hamza that begins its root.', 'eat-command'],
    ['hamza', 'سَأَلَ', 'Write the imperfect for “he asks.”', 'يَسْأَلُ',
        'The root has a middle hamza. Keep it on the alif seat in this imperfect.', 'ask-imperfect'],
    ['doubled', 'مَدَّ', 'Write the first-person singular past, “I extended.”', 'مَدَدْتُ',
        'Write the two root dāls separately before the first-person suffix -tu.', 'extend-first-person'],
    ['doubled', 'غَضَّ', 'Write the separated command for “Lower!” to one male addressee, as in 31:19. Leave out “and.”', 'اُغْضُضْ',
        'The separated command spells out both copies of ḍād.', 'lower-command'],
    ['four', 'وَسْوَسَ', 'Write the imperfect for “she whispers,” as in 50:16.', 'تُوَسْوِسُ',
        'Add the feminine singular imperfect prefix to the four-consonant stem.', 'whisper-imperfect'],
    ['four', 'دَحْرَجَ', 'Write the augmented past for “it rolled.”', 'تَدَحْرَجَ',
        'The augmented pattern adds an initial tā before the four root consonants.', 'roll-augmented'],
    ['roots', 'ع ل م', 'Put these root letters into the pattern تَفَعَّلَ to write “he learned.”', 'تَعَلَّمَ',
        'The initial tā comes from the pattern. The shadda doubles lām, the second root consonant.', 'learn-pattern'],
    ['roots', 'اِسْتَغْفَرَ', 'Write the three root letters in order, without spaces.', 'غفر',
        'The root is ghayn, fāʾ, rāʾ. The opening alif, sīn, and tāʾ belong to the Form X pattern.', 'forgiveness-root'],
    ['families', 'فَتَحَ', 'Write the Form I imperfect for “he opens.”', 'يَفْتَحُ',
        'The imperfect follows يَفْعَلُ, with a fatḥa on the middle root consonant.', 'open-imperfect'],
    ['families', 'غ ف ر', 'Write the Form X past for “he sought forgiveness.”', 'اِسْتَغْفَرَ',
        'The root letters fill the three root positions of اِسْتَفْعَلَ.', 'forgiveness-past'],
    ['members', 'نَصَرَ', 'Write “Help!” to one male addressee.', 'اُنْصُرْ',
        'The command follows اُفْعُلْ, with a ḍamma before the final root consonant.', 'help-command'],
    ['members', 'عَلَّمَ', 'Write “Do not teach!” to one male addressee.', 'لَا تُعَلِّمْ',
        'The prohibition uses lā followed by the jussive imperfect for “you.”', 'teach-prohibition'],
    ['derived-nouns', 'عَلَّمَ', 'Write the Form II verbal noun meaning “teaching.”', 'تَعْلِيمٌ',
        'The verbal noun follows تَفْعِيل, with an initial tāʾ and a long ī.', 'teaching-verbal-noun'],
    ['derived-nouns', 'نَصَرَ', 'Write the Form I active participle meaning “one who helps.”', 'نَاصِرٌ',
        'The active participle follows فَاعِل, with a long ā after the first root consonant.', 'help-participle'],
    ['plurals', 'رَسُولٌ', 'Write the broken plural of “messenger.”', 'رُسُلٌ',
        'The plural follows فُعُل. The singular’s wāw is absent.', 'messenger-plural'],
    ['plurals', 'مُؤْمِنٌ', 'Write the nominative sound masculine plural of “believer.”', 'مُؤْمِنُونَ',
        'The singular stem stays intact and takes the nominative ending ـُونَ.', 'believer-plural']
];

const drillGroups = {
    weak: weakTopics,
    'weak-verbs': weakTopics,
    'hamza-doubling': ['hamza', 'doubled'],
    quadriliterals: ['four']
};

const workspace = document.getElementById('drill-workspace');
const topic = document.getElementById('drill-topic');
const progress = document.getElementById('drill-progress');
const form = document.getElementById('drill-question');
const stem = document.getElementById('drill-stem');
const promptLabel = document.getElementById('drill-prompt');
const answer = document.getElementById('drill-answer');
const check = document.getElementById('drill-check');
const reveal = document.getElementById('drill-reveal');
const next = document.getElementById('drill-next');
const results = document.getElementById('drill-results');
const retry = document.getElementById('drill-retry');
const restart = document.getElementById('drill-restart');
const feedback = document.getElementById('drill-feedback');

const courseDrills = document.getElementById('course-drills');
const drillFilter = topic.closest('.drill-filter');
const drillById = new Map(drills.map(question => [question[5], question]));
const lastDrillKey = 'lastSarfDrill';
const generalTopicKey = 'lastSarfDrillTopic';
const roundKeyPrefix = 'sarfDrillRound:v1:';
const feedbackMessages = {
    empty: 'Enter an Arabic answer, or choose Show answer.',
    incorrect: 'Try again. Check which letters the requested form keeps, drops, or adds.'
};

let drillLesson = '';
let activeRoundKey;
let round;

function readDrillStorage(key) {
    try {
        return JSON.parse(localStorage.getItem(key));
    } catch {
        return null;
    }
}

function writeDrillStorage(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
    } catch {
        // The current round can still be used while this page stays open.
    }
}

function updateDrillResume() {
    const saved = readDrillStorage(lastDrillKey);
    const hasRound = saved && typeof saved.key === 'string' && saved.key.startsWith(roundKeyPrefix)
        && readDrillStorage(saved.key);
    const validRoute = hasRound && typeof saved.href === 'string' && /^#drills(?:\/[a-z-]+)?$/.test(saved.href);
    courseDrills.href = validRoute ? saved.href : '#drills';
    courseDrills.textContent = validRoute ? 'Resume drills' : 'Go to drills';
}

function saveRound() {
    writeDrillStorage(activeRoundKey, round);
    if (!drillLesson) writeDrillStorage(generalTopicKey, topic.value);
    writeDrillStorage(lastDrillKey, {
        key: activeRoundKey,
        href: drillLesson ? '#drills/' + drillLesson : '#drills'
    });
}

function spelling(text) {
    return text.normalize('NFKC').trim().replace(/ٱ/g, 'ا').replace(/[ـ\u064b-\u0652\u0670]/gu, '');
}

function missedQuestions() {
    return round.ids.filter((id, i) => round.outcomes[i] === false);
}

function showResults() {
    const missedCount = missedQuestions().length;
    const total = round.ids.length;
    progress.textContent = round.retry ? 'Retry complete' : 'Round complete';
    feedback.textContent = `You answered ${total - missedCount} of ${total} correctly before revealing the answers.`;
    form.hidden = true;
    retry.hidden = missedCount === 0;
    results.hidden = false;
}

function showQuestion() {
    if (round.index === round.ids.length) {
        showResults();
        return;
    }
    const [, lemma, prompt, solution, explanation] = drillById.get(round.ids[round.index]);
    const outcome = round.outcomes[round.index];
    const finished = outcome !== undefined;
    const questionPosition = `Question ${round.index + 1} of ${round.ids.length}`;
    progress.textContent = round.retry ? 'Retry · ' + questionPosition : questionPosition;
    stem.textContent = lemma;
    promptLabel.textContent = prompt;
    form.hidden = false;
    answer.value = round.draft;
    answer.readOnly = finished;
    check.hidden = finished;
    reveal.hidden = finished;
    next.hidden = !finished;
    next.textContent = round.index + 1 === round.ids.length ? 'See results' : 'Next question';
    results.hidden = true;

    if (finished) {
        const vocalized = document.createElement('bdi');
        vocalized.lang = 'ar';
        vocalized.dir = 'rtl';
        vocalized.className = 'drill-solution';
        vocalized.textContent = solution;
        feedback.replaceChildren(outcome ? 'Correct. ' : 'Answer: ', vocalized, ' ' + explanation);
    } else {
        feedback.textContent = feedbackMessages[round.feedback] || '';
    }
}

function questionsForTopic() {
    const selected = drillLesson || topic.value;
    const categories = drillGroups[selected] || [selected];
    return drills.filter(([category]) => selected === 'all' || categories.includes(category))
        .map(question => question[5]);
}

function newRound(ids, isRetry = false) {
    return { ids, index: 0, outcomes: [], retry: isRetry, draft: '', feedback: '' };
}

function loadRound() {
    const ids = questionsForTopic();
    const saved = readDrillStorage(activeRoundKey);
    const valid = saved && Array.isArray(saved.ids) && saved.ids.length > 0
        && new Set(saved.ids).size === saved.ids.length && saved.ids.every(id => ids.includes(id))
        && Number.isInteger(saved.index) && saved.index >= 0 && saved.index <= saved.ids.length
        && Array.isArray(saved.outcomes) && saved.outcomes.length >= saved.index
        && saved.outcomes.length <= Math.min(saved.index + 1, saved.ids.length)
        && saved.outcomes.every(outcome => typeof outcome === 'boolean')
        && typeof saved.retry === 'boolean' && typeof saved.draft === 'string'
        && ['', 'empty', 'incorrect'].includes(saved.feedback);
    round = valid ? saved : newRound(ids);
    showQuestion();
}

function openDrillLesson(lessonId, selectedTopic) {
    drillLesson = lessonId;
    drillFilter.hidden = Boolean(lessonId);
    if (!lessonId) {
        const savedTopic = selectedTopic ?? readDrillStorage(generalTopicKey);
        const knownTopic = Array.from(topic.options).some(option => option.value === savedTopic);
        if (knownTopic) topic.value = savedTopic;
    }
    const key = roundKeyPrefix + (lessonId ? 'lesson:' + lessonId : 'topic:' + topic.value);
    if (activeRoundKey !== key) {
        activeRoundKey = key;
        loadRound();
    }
    workspace.hidden = false;
}

function finishQuestion(isCorrect) {
    round.outcomes.push(isCorrect);
    saveRound();
    showQuestion();
    next.focus();
}

answer.addEventListener('input', () => {
    round.draft = answer.value;
    saveRound();
});

form.addEventListener('submit', event => {
    event.preventDefault();
    if (answer.readOnly) return;

    round.draft = answer.value;
    const attempt = spelling(round.draft);
    if (attempt && attempt === spelling(drillById.get(round.ids[round.index])[3])) {
        finishQuestion(true);
        return;
    }
    round.feedback = attempt ? 'incorrect' : 'empty';
    feedback.textContent = feedbackMessages[round.feedback];
    saveRound();
    answer.focus();
});

reveal.addEventListener('click', () => finishQuestion(false));

next.addEventListener('click', () => {
    round.index += 1;
    round.draft = '';
    round.feedback = '';
    saveRound();
    showQuestion();
    if (round.index === round.ids.length) {
        (retry.hidden ? restart : retry).focus();
    } else {
        answer.focus();
    }
});

topic.addEventListener('change', () => {
    openDrillLesson('', topic.value);
    saveRound();
});

retry.addEventListener('click', () => {
    round = newRound(missedQuestions(), true);
    saveRound();
    showQuestion();
    answer.focus();
});

restart.addEventListener('click', () => {
    round = newRound(questionsForTopic());
    saveRound();
    showQuestion();
    answer.focus();
});

window.addEventListener('storage', event => {
    if (activeRoundKey && (event.key === activeRoundKey || event.key === null)) loadRound();
    if (event.key === lastDrillKey || event.key === null) updateDrillResume();
});
window.addEventListener('pageshow', event => {
    if (event.persisted && activeRoundKey) loadRound();
    updateDrillResume();
});

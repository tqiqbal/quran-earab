const wordMeaningList = document.getElementById('word-meanings-list');
const wordMeaningHint = document.getElementById('word-meanings-hint');
const wordMeaningStatus = document.getElementById('word-meanings-status');
const wordMeaningCredit = document.getElementById('word-meanings-credit');
const wordMeaningRecovery = document.getElementById('word-meanings-recovery');
const wordMeaningRetry = document.getElementById('word-meanings-retry');
const wordMeaningFallback = document.getElementById('word-meanings-fallback');
let wordMeaningRequest;

function linkedWordPosition(surah, ayah) {
    const params = new URLSearchParams(location.search);
    if (Number(params.get('surah')) !== surah || Number(params.get('ayah')) !== ayah) return -1;
    const word = params.get('word');
    return word && /^[1-9][0-9]*$/.test(word) ? Number(word) - 1 : -1;
}

async function showWordMeanings(surah, ayah) {
    wordMeaningRequest?.abort();
    const request = new AbortController();
    wordMeaningRequest = request;
    const timeout = setTimeout(() => request.abort(), 8000);
    const key = `${surah}:${ayah}`;

    wordMeaningList.hidden = true;
    wordMeaningHint.hidden = true;
    wordMeaningList.replaceChildren();
    wordMeaningCredit.hidden = true;
    wordMeaningRecovery.hidden = true;
    wordMeaningStatus.textContent = 'Loading word meanings…';

    try {
        // The legacy Quran.com endpoint supports direct browser requests during migration.
        const url = `https://api.quran.com/api/v4/verses/by_key/${key}?words=true&language=en&word_fields=text_uthmani`;
        const response = await fetch(url, { signal: request.signal });
        if (!response.ok) throw new Error(`Word meanings returned HTTP ${response.status}`);

        const { verse } = await response.json();
        if (request !== wordMeaningRequest) return;

        const words = verse?.words?.filter(word => word.char_type_name === 'word') ?? [];
        if (verse?.verse_key !== key || !words.length || words.some(word => !word.text_uthmani)) {
            throw new Error('Incomplete Quran.com word data');
        }

        const items = document.createDocumentFragment();
        const displayWords = words.map(word => ({
            arabic: word.text_uthmani,
            meaning: word.translation?.text?.trim() || 'Meaning unavailable',
        }));
        displayWords.forEach((word, index) => {
            const item = document.createElement('li');
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'word-tile';
            button.setAttribute('aria-haspopup', 'dialog');
            word.button = button;
            const arabic = document.createElement('span');
            const meaning = document.createElement('span');
            arabic.className = 'word-arabic';
            arabic.lang = 'ar';
            arabic.dir = 'rtl';
            arabic.translate = false;
            arabic.textContent = word.arabic;
            meaning.className = 'word-english';
            meaning.dir = 'ltr';
            meaning.textContent = word.meaning;
            button.append(arabic, meaning);
            button.addEventListener('click', () => openWordAnalysis(key, displayWords, index));
            item.append(button);
            items.append(item);
        });
        wordMeaningList.append(items);
        wordMeaningList.hidden = false;
        wordMeaningHint.hidden = false;
        wordMeaningCredit.href = `https://quran.com/${surah}/${ayah}`;
        wordMeaningCredit.hidden = false;
        wordMeaningStatus.textContent = '';
        const linkedPosition = linkedWordPosition(surah, ayah);
        if (linkedPosition >= 0 && linkedPosition < displayWords.length) {
            openWordAnalysis(key, displayWords, linkedPosition);
        }
    } catch {
        if (request !== wordMeaningRequest) return;
        wordMeaningStatus.textContent = 'Word meanings are temporarily unavailable.';
        wordMeaningFallback.href = `https://corpus.quran.com/wordbyword.jsp?chapter=${surah}&verse=${ayah}`;
        wordMeaningRetry.onclick = () => showWordMeanings(surah, ayah);
        wordMeaningRecovery.hidden = false;
    } finally {
        clearTimeout(timeout);
    }
}

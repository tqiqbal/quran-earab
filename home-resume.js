const resumeStudy = document.getElementById('home-resume');
let resumeSurahs;
let resumeUpdate = 0;

async function showResumeStudy() {
    const update = ++resumeUpdate;
    let surah;
    let ayah;
    try {
        surah = Number(localStorage.getItem('lastSurah'));
        ayah = Number(localStorage.getItem('lastAyah'));
    } catch {
        return;
    }

    resumeStudy.hidden = true;
    if (!Number.isInteger(surah) || surah < 1 || surah > 114 || !Number.isInteger(ayah) || ayah < 1) return;

    try {
        resumeSurahs ??= fetch('surah.json').then(response => {
            if (!response.ok) throw new Error('Surah list unavailable');
            return response.json();
        }).catch(() => {
            resumeSurahs = undefined;
            return null;
        });
        const chapter = (await resumeSurahs)?.[surah - 1];
        if (update !== resumeUpdate || (chapter && ayah > chapter.totalAyah)) return;

        const reference = `${surah}:${ayah}`;
        resumeStudy.textContent = chapter ? `Resume ${chapter.surahName} ${reference}` : `Resume ${reference}`;
        resumeStudy.href = `nahw.html?surah=${surah}&ayah=${ayah}#word-meanings-title`;
        resumeStudy.hidden = false;
    } catch {
        // Resume is optional if the saved selection cannot be read.
    }
}

window.addEventListener('pageshow', showResumeStudy);
window.addEventListener('storage', event => {
    if (event.key === 'lastAyah' || event.key === 'lastSurah' || event.key === null) showResumeStudy();
});

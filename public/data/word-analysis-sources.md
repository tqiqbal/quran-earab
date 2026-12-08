# Quran word analysis sources

## Morphology

Quranic Arabic Corpus, morphology version 0.4. Copyright © 2011 Kais Dukes. The source gives the license as GNU General Public License and permits use of its annotations in applications with attribution and a link. The index extracts word locations, roots, and forms for display. The original corpus file is available with its full notice and license terms at [Quranic Arabic Corpus](https://corpus.quran.com/download/).

## Syntactic roles

Sawalha, Majdi, Sane Yagi, Faisal Alshargi, Bassam Hammo, and Abdallah Alshdaifat. 2024. *MASAQ: Morphologically-Analyzed and Syntactically-Annotated Quran Dataset*, version 6. [Mendeley Data](https://doi.org/10.17632/9yvrzxktmr.6), [CC BY-NC 3.0](https://creativecommons.org/licenses/by-nc/3.0/). The local index groups segments by ayah and word, removes duplicate annotations, and extracts role tags. The interface displays English labels for the tags.

Both upstream corpora build on verified Quran text distributed by [Tanzil](https://tanzil.net/). The clickable Arabic text and English glosses in the reader come from Quran.com.

To rebuild the indexes from the original morphology text and MASAQ CSV, run `python3 scraper/build_word_analysis.py <corpus.txt> <MASAQ.csv>`. Each index is keyed by surah and ayah. Entries remain in source order. Their word spellings are used to verify alignment with the reader.

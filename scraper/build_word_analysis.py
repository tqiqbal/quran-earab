"""Extract browser indexes from MASAQ v6 CSV and Quranic Arabic Corpus 0.4."""
import argparse
from collections import defaultdict
import csv
import json
from pathlib import Path
import re

BUCKWALTER = str.maketrans(dict(zip(
    "'|>&<}AbptvjHxd*rzs$SDTZEgfqklmnhwYyFNKaui~o`{",
    "ءآأؤإئابةتثجحخدذرزسشصضطظعغفقكلمنهوىيًٌٍَُِّْٰٱ",
    strict=True,
)))
FORM = re.compile(r"\(([IVX]+)\)")
DISPLAY_TYPES = {
    "N": "Noun", "PN": "Proper noun", "ADJ": "Adjective", "PRON": "Pronoun",
    "REL": "Relative pronoun", "DEM": "Demonstrative", "P": "Preposition",
    "CONJ": "Conjunction", "T": "Time adverb", "LOC": "Place adverb",
    "IMPN": "Imperative verbal noun", "V": "Verb",
}


def read_morphology(path):
    words = defaultdict(lambda: defaultdict(lambda: ["", "", ""]))
    for line in path.read_text(encoding="utf-8").splitlines():
        if not line.startswith("("):
            continue
        location, spelling, tag, features = line.split("\t")
        chapter, verse, position, _ = map(int, location.strip("()").split(":"))
        word = words[(chapter, verse)][position]
        word[0] += spelling.translate(BUCKWALTER)
        if not features.startswith("STEM|"):
            continue

        tags = features.split("|")
        root = next((feature[5:].translate(BUCKWALTER) for feature in tags if feature.startswith("ROOT:")), "")
        numbered_form = FORM.search(features)
        if "PCPL" in tags:
            label = "Passive participle" if "PASS" in tags else "Active participle"
        elif "VN" in tags:
            label = "Verbal noun"
        elif tag == "V":
            if "PERF" in tags:
                label = "Perfect verb"
            elif "IMPF" in tags:
                label = "Imperfect verb"
            elif "IMPV" in tags:
                label = "Imperative verb"
            else:
                label = "Verb"
        else:
            label = DISPLAY_TYPES.get(tag, "Particle")
        if numbered_form:
            label = f"Form {numbered_form[1]} · {label.lower()}"
        elif tag == "V" and len(root) == 3:
            label = f"Form I · {label.lower()}"
        word[1:] = [root, label]
    return words


def read_syntax(path):
    words = defaultdict(lambda: defaultdict(lambda: ["", []]))
    with path.open(encoding="utf-8-sig", newline="") as source:
        for row in csv.DictReader(source):
            verse = int(row["Sura_No"]), int(row["Verse_No"])
            position = int(row["Word_No"])
            word = words[verse][position]
            word[0] = row["Word"]
            role_code = row["Syntactic_Role"]
            # MASAQ records plain past verb predicates with a PV tag and no
            # separate syntax label. Keep explicit roles when supplied.
            if not role_code and row["Morph_Tag"] == "PV" and row["Morph_Type"] == "Stem":
                role_code = "PV"
            if role_code:
                role = [row["Segmented_Word"], role_code]
                if role not in word[1]:
                    word[1].append(role)
    return words


def write_index(path, verses):
    if len(verses) != 6236:
        raise ValueError(f"{path.name} has {len(verses)} ayahs instead of 6,236")
    with path.open("w", encoding="utf-8") as output:
        output.write("{\n")
        for index, ((chapter, verse), words) in enumerate(sorted(verses.items())):
            if index:
                output.write(",\n")
            records = [words[position] for position in sorted(words)]
            output.write(f'"{chapter}:{verse}":' + json.dumps(records, ensure_ascii=False, separators=(",", ":")))
        output.write("\n}\n")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("corpus", type=Path, help="Original Quranic Arabic Corpus 0.4 morphology text")
    parser.add_argument("masaq", type=Path, help="MASAQ v6 CSV")
    args = parser.parse_args()
    output = Path(__file__).resolve().parent.parent / "public" / "data"
    write_index(output / "word-morphology.json", read_morphology(args.corpus))
    write_index(output / "word-syntax.json", read_syntax(args.masaq))


if __name__ == "__main__":
    main()

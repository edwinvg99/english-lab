#!/usr/bin/env python3
"""
Construye public/dict-en-es.json (inglés → español) invirtiendo el diccionario
español → inglés de doozan/spanish_data (Wiktionary, CC BY 4.0).

Uso: python3 scripts/build-dictionary.py RUTA/spanish_data public/dict-en-es.json
"""
import csv, json, math, re, sys
from collections import defaultdict

src, out = sys.argv[1], sys.argv[2]

# Frecuencia de cada palabra en español: sirve para preferir la traducción más común.
freq = {}
with open(f"{src}/frequency.csv", encoding="utf-8") as f:
    for row in csv.DictReader(f):
        freq[row["spanish"]] = max(freq.get(row["spanish"], 0), int(row["count"]))

SKIP_POS = {"prop", "suffix", "prefix", "affix", "infix", "interfix", "abbrev", "symbol", "letter", "punct", "num", "character", "particle"}
SKIP_GLOSS = re.compile(
    r"form of|plural of|feminine of|masculine of|spelling of|abbreviation|initialism|acronym|alternative|misspelling|"
    r"diminutive|augmentative|superlative|clipping|synonym of|participle of|inflection of|obsolete|archaic|euphemis|eye dialect",
    re.I,
)
LOW_Q = re.compile(r"archaic|obsolete|rare|dated|vulgar|slang|derogatory|offensive|dialect|regional|colloquial|figurative", re.I)
TERM_OK = re.compile(r"^[a-z][a-z'\- ]*[a-z]$")

scores = defaultdict(lambda: defaultdict(float))


def add(es, pos, gloss, sense_idx, low):
    if SKIP_GLOSS.search(gloss):
        return
    clean = re.sub(r"\([^)]*\)|\[[^\]]*\]|\"|“|”", "", gloss)
    parts = [p.strip().lower() for p in re.split(r"[;,]", clean)]
    base = math.sqrt(freq.get(es, 0))
    if base == 0:
        return
    for ti, term in enumerate(parts):
        if pos == "v" and term.startswith("to "):
            term = term[3:]
        term = re.sub(r"^(a|an|the) ", "", term).strip()
        if not TERM_OK.match(term) or len(term.split()) > 3:
            continue
        s = base / (1 + sense_idx) * (1 if ti == 0 else 0.6) * (0.3 if low else 1)
        scores[term][es] = max(scores[term][es], s)


with open(f"{src}/es-en.data", encoding="utf-8") as f:
    blocks = f.read().split("_____\n")

for block in blocks:
    lines = block.split("\n")
    es = lines[0].strip()
    if not es or " " in es or not re.match(r"^[a-záéíóúüñ]+$", es):
        continue
    pos, sense, pending = None, 0, None
    for line in lines[1:]:
        if line.startswith("pos: "):
            if pending:
                add(es, *pending)
            pending = None
            pos = line[5:].strip()
            sense = 0
        elif line.startswith("  gloss: ") and pos not in SKIP_POS:
            if pending:
                add(es, *pending)
            pending = [pos, line[9:].strip(), sense, False]
            sense += 1
        elif line.startswith("    q: ") and pending and LOW_Q.search(line):
            pending[3] = True
    if pending:
        add(es, *pending)

# Correcciones a mano para palabras frecuentes donde la inversión automática no elige bien.
OVERRIDES = {
    "however": "sin embargo",
    "boss": "jefe",
    "realize": "darse cuenta",
    "eventually": "al final, finalmente",
    "still": "todavía, aún",
    "bug": "error (de software), bicho",
    "release": "versión, lanzar, soltar",
    "database": "base de datos",
    "branch": "rama, sucursal",
    "though": "aunque",
    "pull": "jalar, halar",
    "ship": "barco, entregar (lanzar)",
    "check": "revisar, comprobar",
    "issue": "problema, asunto",
    "standup": "reunión diaria (de pie)",
    "deadline": "fecha límite, plazo",
    "meanwhile": "mientras tanto",
    "actually": "en realidad",
    "anyway": "de todos modos",
    "maybe": "quizás, tal vez",
}

dictionary = {}
for term, options in scores.items():
    ranked = sorted(options.items(), key=lambda kv: -kv[1])
    top = ranked[0][1]
    keep = [es for es, s in ranked[:3] if s >= top * 0.15]
    dictionary[term] = ", ".join(keep)

dictionary.update(OVERRIDES)

with open(out, "w", encoding="utf-8") as f:
    json.dump(dict(sorted(dictionary.items())), f, ensure_ascii=False, separators=(",", ":"))
print(f"{len(dictionary)} entradas → {out}")
